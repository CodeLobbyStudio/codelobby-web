package oracle;

import com.intellij.codeInsight.CodeInsightSettings;
import com.intellij.codeInsight.completion.CompletionType;
import com.intellij.codeInsight.daemon.impl.HighlightInfo;
import com.intellij.codeInsight.lookup.Lookup;
import com.intellij.codeInsight.lookup.LookupElement;
import com.intellij.codeInsight.lookup.LookupElementPresentation;
import com.intellij.codeInsight.lookup.LookupManager;
import com.intellij.codeInsight.lookup.impl.LookupImpl;
import com.intellij.codeInsight.template.impl.LiveTemplateCompletionContributor;
import com.intellij.lang.annotation.HighlightSeverity;
import com.intellij.openapi.projectRoots.JavaSdk;
import com.intellij.openapi.projectRoots.Sdk;
import com.intellij.pom.java.LanguageLevel;
import com.intellij.psi.PsiElement;
import com.intellij.testFramework.IdeaTestUtil;
import com.intellij.testFramework.LightProjectDescriptor;
import com.intellij.testFramework.fixtures.DefaultLightProjectDescriptor;
import com.intellij.testFramework.fixtures.LightJavaCodeInsightFixtureTestCase;
import org.jetbrains.annotations.NotNull;

import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Runs IntelliJ's real Java completion and highlighting on cases from a file and writes
 * what it shows: the lookup list in display order (text, tail, type, bold) and the errors.
 *
 * Cases file: blocks starting with "=== id | complete[:N]" or "=== id | highlight",
 * followed by the Java file, with <caret> marking the cursor for completion.
 */
public class OracleTest extends LightJavaCodeInsightFixtureTestCase {
  private static final Pattern HEADER = Pattern.compile("^=== (\\S+) \\| (complete|highlight|insert)(?::(.+?))?\\s*$");

  @Override
  protected @NotNull LightProjectDescriptor getProjectDescriptor() {
    String jdk = System.getProperty("oracle.jdk");
    return new DefaultLightProjectDescriptor(() -> {
      Sdk sdk = JavaSdk.getInstance().createJdk("jdk21", jdk, false);
      return sdk;
    });
  }

  @Override
  protected void setUp() throws Exception {
    super.setUp();
    IdeaTestUtil.setModuleLanguageLevel(getModule(), LanguageLevel.JDK_21, getTestRootDisposable());
    LiveTemplateCompletionContributor.setShowTemplatesInTests(true, getTestRootDisposable());
    CodeInsightSettings settings = CodeInsightSettings.getInstance();
    settings.AUTOCOMPLETE_ON_CODE_COMPLETION = false;
    settings.AUTOCOMPLETE_ON_SMART_TYPE_COMPLETION = false;
  }

  public void testCases() throws Exception {
    String casesPath = System.getProperty("oracle.cases");
    String outPath = System.getProperty("oracle.out");
    List<String> lines = Files.readAllLines(Path.of(casesPath), StandardCharsets.UTF_8);
    StringBuilder out = new StringBuilder("[\n");
    String id = null;
    String mode = null;
    String argument = null;
    StringBuilder code = new StringBuilder();
    boolean first = true;
    int done = 0;
    for (int i = 0; i <= lines.size(); i++) {
      String line = i < lines.size() ? lines.get(i) : null;
      Matcher header = line == null ? null : HEADER.matcher(line);
      if (line == null || header.matches()) {
        if (id != null) {
          String result = run(id, mode, argument, code.toString());
          if (!first) out.append(",\n");
          out.append(result);
          first = false;
          if (++done % 100 == 0) {
            System.out.println("oracle progress " + done);
            Files.writeString(Path.of(outPath + ".partial"), out.toString() + "\n]\n", StandardCharsets.UTF_8);
          }
        }
        if (line == null) break;
        id = header.group(1);
        mode = header.group(2);
        argument = header.group(3);
        code.setLength(0);
      } else {
        code.append(line).append('\n');
      }
    }
    out.append("\n]\n");
    Files.writeString(Path.of(outPath), out.toString(), StandardCharsets.UTF_8);
  }

  private String fileName(String text) {
    Matcher m = Pattern.compile("public\\s+(?:final\\s+|abstract\\s+|sealed\\s+)*(?:class|interface|enum|record)\\s+(\\w+)").matcher(text);
    return (m.find() ? m.group(1) : "Solution") + ".java";
  }

  @Override
  protected void tearDown() throws Exception {
    CodeInsightSettings settings = CodeInsightSettings.getInstance();
    settings.AUTOCOMPLETE_ON_CODE_COMPLETION = true;
    settings.AUTOCOMPLETE_ON_SMART_TYPE_COMPLETION = true;
    super.tearDown();
  }

  private String run(String id, String mode, String argument, String text) {
    StringBuilder json = new StringBuilder();
    json.append("{\"id\":").append(str(id)).append(",\"mode\":").append(str(mode));
    try {
      myFixture.configureByText(fileName(text.replace("<caret>", "")), text);
      if (mode.equals("insert")) {
        myFixture.complete(CompletionType.BASIC, 1);
        LookupImpl lookup = (LookupImpl) LookupManager.getActiveLookup(myFixture.getEditor());
        LookupElement chosen = null;
        if (lookup != null) for (LookupElement e : lookup.getItems()) {
          String label = LookupElementPresentation.renderElement(e).getItemText() + (LookupElementPresentation.renderElement(e).getTailText() == null ? "" : LookupElementPresentation.renderElement(e).getTailText());
          if (e.getLookupString().equals(argument) || label.equals(argument)) { chosen = e; break; }
        }
        if (chosen != null) {
          lookup.setCurrentItem(chosen);
          myFixture.finishLookup(Lookup.NORMAL_SELECT_CHAR);
          json.append(",\"text\":").append(str(myFixture.getEditor().getDocument().getText()));
          json.append(",\"caret\":").append(myFixture.getCaretOffset());
        } else {
          json.append(",\"failure\":\"no item\"");
        }
        LookupManager.hideActiveLookup(getProject());
      } else if (mode.equals("complete")) {
        int invocation = argument == null ? 1 : Integer.parseInt(argument);
        LookupElement[] result = myFixture.complete(CompletionType.BASIC, invocation);
        LookupImpl lookup = (LookupImpl) LookupManager.getActiveLookup(myFixture.getEditor());
        List<LookupElement> items = lookup != null ? lookup.getItems() : (result == null ? List.of() : List.of(result));
        json.append(",\"selected\":").append(lookup == null ? -1 : lookup.getSelectedIndex());
        json.append(",\"items\":[");
        boolean firstItem = true;
        for (LookupElement element : items) {
          LookupElementPresentation p = LookupElementPresentation.renderElement(element);
          if (!firstItem) json.append(',');
          firstItem = false;
          PsiElement psi = element.getPsiElement();
          String kind = psi != null ? psi.getClass().getSimpleName() : element.getClass().getSimpleName();
          json.append("{\"l\":").append(str(element.getLookupString()))
            .append(",\"t\":").append(str(p.getItemText()))
            .append(",\"tail\":").append(str(p.getTailText()))
            .append(",\"type\":").append(str(p.getTypeText()))
            .append(",\"b\":").append(p.isItemTextBold())
            .append(",\"s\":").append(p.isStrikeout())
            .append(",\"k\":").append(str(kind)).append('}');
        }
        json.append(']');
        if (lookup == null && result == null) json.append(",\"text\":").append(str(myFixture.getEditor().getDocument().getText()));
        LookupManager.hideActiveLookup(getProject());
      } else {
        List<HighlightInfo> infos = myFixture.doHighlighting(HighlightSeverity.WARNING);
        json.append(",\"errors\":[");
        boolean firstInfo = true;
        String document = myFixture.getEditor().getDocument().getText();
        for (HighlightInfo info : infos) {
          if (info.getDescription() == null) continue;
          if (!firstInfo) json.append(',');
          firstInfo = false;
          json.append("{\"from\":").append(info.getStartOffset())
            .append(",\"to\":").append(info.getEndOffset())
            .append(",\"sev\":").append(str(info.getSeverity().getName()))
            .append(",\"text\":").append(str(document.substring(info.getStartOffset(), info.getEndOffset())))
            .append(",\"msg\":").append(str(info.getDescription())).append('}');
        }
        json.append(']');
      }
    } catch (Throwable e) {
      json.append(",\"failure\":").append(str(e.toString()));
    }
    return json.append('}').toString();
  }

  private static String str(String value) {
    if (value == null) return "null";
    StringBuilder b = new StringBuilder("\"");
    for (char c : value.toCharArray()) {
      switch (c) {
        case '"' -> b.append("\\\"");
        case '\\' -> b.append("\\\\");
        case '\n' -> b.append("\\n");
        case '\r' -> b.append("\\r");
        case '\t' -> b.append("\\t");
        default -> {
          if (c < 0x20) b.append(String.format("\\u%04x", (int) c));
          else b.append(c);
        }
      }
    }
    return b.append('"').toString();
  }
}
