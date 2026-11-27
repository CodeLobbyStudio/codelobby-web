import com.sun.source.tree.*;
import com.sun.source.util.JavacTask;
import com.sun.source.util.TreeScanner;

import javax.lang.model.element.Modifier;
import javax.tools.*;
import java.io.*;
import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.nio.file.*;
import java.util.*;
import java.util.zip.*;

/**
 * Reads the JDK's sources (lib/src.zip) and writes the public API of chosen packages in the
 * editor's line format: class headers, then indented members with parameter names.
 *   java Extract.java <src.zip> <out-api.txt> <out-names.txt>
 */
public class Extract {
  static com.sun.source.util.SourcePositions positions;
  static CompilationUnitTree currentUnit;
  static String currentText;
  static final List<String> FULL = List.of(
      "java/lang/", "java/util/", "java/util/function/", "java/util/stream/", "java/util/concurrent/",
      "java/util/concurrent/atomic/", "java/util/concurrent/locks/", "java/util/regex/", "java/math/",
      "java/util/random/", "java/io/", "java/time/", "java/time/chrono/", "java/time/format/",
      "java/time/temporal/", "java/text/", "java/nio/charset/", "java/nio/file/");

  public static void main(String[] args) throws Exception {
    Path zip = Path.of(args[0]);
    Map<String, String> sources = new TreeMap<>();
    Set<String> names = new TreeSet<>();
    try (ZipFile file = new ZipFile(zip.toFile())) {
      for (Enumeration<? extends ZipEntry> e = file.entries(); e.hasMoreElements(); ) {
        ZipEntry entry = e.nextElement();
        String name = entry.getName();
        if (!name.startsWith("java.base/") || !name.endsWith(".java") || name.endsWith("package-info.java") || name.endsWith("module-info.java")) continue;
        String path = name.substring("java.base/".length());
        String pkgDir = path.substring(0, path.lastIndexOf('/') + 1);
        if (!pkgDir.startsWith("java/") && !pkgDir.startsWith("javax/")) continue;
        String text = new String(file.getInputStream(entry).readAllBytes(), StandardCharsets.UTF_8);
        if (FULL.contains(pkgDir)) sources.put(path, text);
        else names.add("names:" + path);
        // names-only packages are parsed too, for their public type names
        if (!FULL.contains(pkgDir)) sources.put(path, text);
      }
    }
    JavaCompiler compiler = ToolProvider.getSystemJavaCompiler();
    List<JavaFileObject> units = new ArrayList<>();
    for (var entry : sources.entrySet()) {
      String text = entry.getValue();
      units.add(new SimpleJavaFileObject(URI.create("string:///" + entry.getKey()), JavaFileObject.Kind.SOURCE) {
        @Override public CharSequence getCharContent(boolean ignore) { return text; }
      });
    }
    JavacTask task = (JavacTask) compiler.getTask(null, null, d -> {}, List.of("-proc:none", "--release", "21"), null, units);
    StringBuilder api = new StringBuilder();
    StringBuilder typeNames = new StringBuilder();
    positions = com.sun.source.util.Trees.instance(task).getSourcePositions();
    for (CompilationUnitTree unit : task.parse()) {
      currentUnit = unit;
      currentText = unit.getSourceFile().getCharContent(true).toString();
      String path = unit.getSourceFile().toUri().getPath().substring(1);
      String pkgDir = path.substring(0, path.lastIndexOf('/') + 1);
      boolean full = FULL.contains(pkgDir);
      String pkg = unit.getPackageName() == null ? "" : unit.getPackageName().toString();
      for (Tree decl : unit.getTypeDecls()) {
        if (decl instanceof ClassTree cls) emit(cls, pkg, "", full, api, typeNames, false);
      }
    }
    Files.writeString(Path.of(args[1]), api.toString());
    Files.writeString(Path.of(args[2]), typeNames.toString());
  }

  static String kindOf(ClassTree cls) {
    return switch (cls.getKind()) {
      case INTERFACE -> "interface";
      case ENUM -> "enum";
      case RECORD -> "record";
      case ANNOTATION_TYPE -> "annotation";
      default -> "class";
    };
  }

  static boolean visible(ModifiersTree mods, boolean inInterface) {
    Set<Modifier> flags = mods.getFlags();
    if (flags.contains(Modifier.PRIVATE)) return false;
    return flags.contains(Modifier.PUBLIC) || flags.contains(Modifier.PROTECTED) || inInterface;
  }

  static boolean deprecated(ModifiersTree mods) {
    for (AnnotationTree a : mods.getAnnotations()) {
      String n = a.getAnnotationType().toString();
      if (n.equals("Deprecated") || n.equals("java.lang.Deprecated")) return true;
    }
    return false;
  }

  static String type(Tree tree) {
    if (tree == null) return "void";
    // Strip annotations on types.
    if (tree instanceof AnnotatedTypeTree a) return type(a.getUnderlyingType());
    if (tree instanceof ParameterizedTypeTree p) {
      StringBuilder b = new StringBuilder(type(p.getType())).append('<');
      for (int i = 0; i < p.getTypeArguments().size(); i++) {
        if (i > 0) b.append(", ");
        b.append(type(p.getTypeArguments().get(i)));
      }
      return b.append('>').toString();
    }
    if (tree instanceof ArrayTypeTree a) return type(a.getType()) + "[]";
    if (tree instanceof WildcardTree w) {
      return switch (w.getKind()) {
        case EXTENDS_WILDCARD -> "? extends " + type(w.getBound());
        case SUPER_WILDCARD -> "? super " + type(w.getBound());
        default -> "?";
      };
    }
    String text = tree.toString();
    // java.util.function.Function → keep qualified names as written
    return text.replaceAll("@[\\w.]+(\\([^)]*\\))?\\s+", "");
  }

  static String typeParams(List<? extends TypeParameterTree> params) {
    if (params.isEmpty()) return "";
    StringBuilder b = new StringBuilder("<");
    for (int i = 0; i < params.size(); i++) {
      TypeParameterTree p = params.get(i);
      if (i > 0) b.append(", ");
      b.append(p.getName());
      if (!p.getBounds().isEmpty()) {
        b.append(" extends ");
        for (int j = 0; j < p.getBounds().size(); j++) {
          if (j > 0) b.append(" & ");
          b.append(type(p.getBounds().get(j)));
        }
      }
    }
    return b.append("> ").toString();
  }

  /** A class with constructors, none public or protected, cannot be created with new. */
  static boolean hasAccessibleConstructor(ClassTree cls) {
    boolean any = false;
    for (Tree member : cls.getMembers()) {
      if (member instanceof MethodTree m && m.getName().contentEquals("<init>")) {
        any = true;
        Set<Modifier> f = m.getModifiers().getFlags();
        if (f.contains(Modifier.PUBLIC) || f.contains(Modifier.PROTECTED)) return true;
      }
    }
    return !any;
  }

  static void emit(ClassTree cls, String pkg, String outer, boolean full, StringBuilder api, StringBuilder typeNames, boolean parentInterface) {
    boolean hidden = outer.isEmpty() && !cls.getModifiers().getFlags().contains(Modifier.PUBLIC) && !cls.getModifiers().getFlags().contains(Modifier.PRIVATE);
    if (!hidden && !visible(cls.getModifiers(), parentInterface)) return;
    if (cls.getModifiers().getFlags().contains(Modifier.PROTECTED) && !outer.isEmpty()) return;
    String name = outer.isEmpty() ? cls.getSimpleName().toString() : outer + "." + cls.getSimpleName();
    String kind = kindOf(cls);
    Set<Modifier> flags = cls.getModifiers().getFlags();
    boolean isInterface = kind.equals("interface") || kind.equals("annotation");
    if (!hidden) typeNames.append(pkg).append('.').append(name).append(' ').append(kind)
        .append(flags.contains(Modifier.ABSTRACT) && kind.equals("class") ? " abstract" : "")
        .append(kind.equals("class") && !hasAccessibleConstructor(cls) ? " noctor" : "").append('\n');
    if (full) {
      StringBuilder header = new StringBuilder();
      if (hidden) header.append("hidden ");
      if (deprecated(cls.getModifiers())) header.append("deprecated ");
      if (flags.contains(Modifier.ABSTRACT) && !isInterface) header.append("abstract ");
      if (flags.contains(Modifier.FINAL)) header.append("final ");
      header.append(kind.equals("annotation") ? "annotation" : kind).append(' ').append(pkg).append('.').append(name);
      if (!cls.getTypeParameters().isEmpty()) header.append(typeParams(cls.getTypeParameters()).trim());
      List<String> supers = new ArrayList<>();
      if (cls.getExtendsClause() != null) supers.add(type(cls.getExtendsClause()));
      List<String> impls = new ArrayList<>();
      for (Tree t : cls.getImplementsClause()) impls.add(type(t));
      if (isInterface) {
        if (!impls.isEmpty()) header.append(" extends ").append(String.join(", ", impls));
      } else {
        if (!supers.isEmpty()) header.append(" extends ").append(supers.get(0));
        if (!impls.isEmpty()) header.append(" implements ").append(String.join(", ", impls));
      }
      api.append(header).append('\n');
      if (kind.equals("enum")) {
        for (Tree member : cls.getMembers()) {
          if (member instanceof VariableTree v && v.getInitializer() instanceof NewClassTree nc
              && nc.getIdentifier().toString().equals(cls.getSimpleName().toString())) {
            api.append("  ").append(v.getName()).append('\n');
          } else if (member instanceof VariableTree v && v.getType() == null) {
            api.append("  ").append(v.getName()).append('\n');
          }
        }
      }
      if (kind.equals("record")) {
        // record components become accessors
      }
      for (Tree member : cls.getMembers()) {
        if (member instanceof MethodTree m) {
          if (!visible(m.getModifiers(), isInterface)) continue;
          Set<Modifier> mf = m.getModifiers().getFlags();
          StringBuilder line = new StringBuilder("  ");
          if (deprecated(m.getModifiers())) line.append("deprecated ");
          if (mf.contains(Modifier.PROTECTED)) line.append("protected ");
          if (mf.contains(Modifier.STATIC)) line.append("static ");
          if (mf.contains(Modifier.DEFAULT)) line.append("default ");
          if (mf.contains(Modifier.ABSTRACT) || (isInterface && m.getBody() == null && !mf.contains(Modifier.STATIC) && !mf.contains(Modifier.DEFAULT) && !mf.contains(Modifier.PRIVATE))) line.append("abstract ");
          if (mf.contains(Modifier.FINAL)) line.append("final ");
          line.append(typeParams(m.getTypeParameters()));
          boolean ctor = m.getName().toString().equals("<init>");
          if (ctor) line.append("new");
          else line.append(type(m.getReturnType())).append(' ').append(m.getName());
          line.append('(');
          List<? extends VariableTree> ps = m.getParameters();
          for (int i = 0; i < ps.size(); i++) {
            VariableTree p = ps.get(i);
            if (i > 0) line.append(", ");
            String pt = type(p.getType());
            boolean varargs = (m.getModifiers().getFlags() != null) && i == ps.size() - 1 && p.toString().contains("...");
            if (varargs && pt.endsWith("[]")) pt = pt.substring(0, pt.length() - 2) + "...";
            line.append(pt).append(' ').append(p.getName());
          }
          line.append(')');
          if (!m.getThrows().isEmpty()) {
            line.append(" throws ");
            for (int i = 0; i < m.getThrows().size(); i++) {
              if (i > 0) line.append(", ");
              line.append(type(m.getThrows().get(i)));
            }
          }
          api.append(line).append('\n');
        } else if (member instanceof VariableTree v) {
          if (kind.equals("enum") && (v.getType() == null || (v.getInitializer() instanceof NewClassTree nc && nc.getIdentifier().toString().equals(cls.getSimpleName().toString())))) continue;
          if (!visible(v.getModifiers(), isInterface)) continue;
          Set<Modifier> vf = v.getModifiers().getFlags();
          StringBuilder line = new StringBuilder("  ");
          if (deprecated(v.getModifiers())) line.append("deprecated ");
          if (vf.contains(Modifier.PROTECTED)) line.append("protected ");
          if (vf.contains(Modifier.STATIC) || isInterface) line.append("static ");
          if (vf.contains(Modifier.FINAL) || isInterface) line.append("final ");
          line.append(type(v.getType())).append(' ').append(v.getName());
          boolean constant = (vf.contains(Modifier.STATIC) && vf.contains(Modifier.FINAL)) || isInterface;
          if (constant && v.getInitializer() != null) {
            long from = positions.getStartPosition(currentUnit, v.getInitializer());
            long to = positions.getEndPosition(currentUnit, v.getInitializer());
            if (from >= 0 && to > from) {
              String init = currentText.substring((int) from, (int) to).replaceAll("\\s+", " ").trim();
              if (init.length() <= 60 && !init.contains("`") && !init.contains("$") && (!init.contains("new ") || init.matches("new [\\w.]+(<[\\w.<>, ]*>)?\\(\\)")) && !init.matches(".*[\\w$]\\s*\\(.*") && !init.contains("{")) line.append(" = ").append(init);
            }
          }
          api.append(line).append('\n');
        }
      }
    }
    if (hidden) return;
    for (Tree member : cls.getMembers()) {
      if (member instanceof ClassTree nested) emit(nested, pkg, name, full, api, typeNames, isInterface);
    }
  }
}
