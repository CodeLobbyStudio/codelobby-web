// Generated from the JDK 21 sources (lib/src.zip) by the editor's JDK extractor: the public
// API of the packages algorithm tasks use, one declaration per line. Do not edit by hand.

/**
 * Class headers start a line ("[deprecated] [abstract|final] class|interface|enum|record|annotation
 * qualified.Name<T> extends … implements …"); members are indented ("[deprecated] [protected]
 * [static] [default] [abstract] [final] [<T>] Type name(Type param, …)", "new(…)" for
 * constructors, "Type NAME" for fields, a bare name for an enum constant).
 */
export const jdkSource = `
class java.io.BufferedInputStream extends FilterInputStream
  protected byte[] buf
  protected int count
  protected int pos
  protected int markpos
  protected int marklimit
  new(InputStream in)
  new(InputStream in, int size)
  int read() throws IOException
  int read(byte[] b, int off, int len) throws IOException
  long skip(long n) throws IOException
  int available() throws IOException
  void mark(int readlimit)
  void reset() throws IOException
  boolean markSupported()
  void close() throws IOException
  long transferTo(OutputStream out) throws IOException
class java.io.BufferedOutputStream extends FilterOutputStream
  protected byte[] buf
  protected int count
  new(OutputStream out)
  new(OutputStream out, int size)
  void write(int b) throws IOException
  void write(byte[] b, int off, int len) throws IOException
  void flush() throws IOException
class java.io.BufferedReader extends Reader
  new(Reader in, int sz)
  new(Reader in)
  int read() throws IOException
  int read(char[] cbuf, int off, int len) throws IOException
  String readLine() throws IOException
  long skip(long n) throws IOException
  boolean ready() throws IOException
  boolean markSupported()
  void mark(int readAheadLimit) throws IOException
  void reset() throws IOException
  void close() throws IOException
  Stream<String> lines()
class java.io.BufferedWriter extends Writer
  new(Writer out)
  new(Writer out, int sz)
  void write(int c) throws IOException
  void write(char[] cbuf, int off, int len) throws IOException
  void write(String s, int off, int len) throws IOException
  void newLine() throws IOException
  void flush() throws IOException
  void close() throws IOException
class java.io.ByteArrayInputStream extends InputStream
  protected byte[] buf
  protected int pos
  protected int mark
  protected int count
  new(byte[] buf)
  new(byte[] buf, int offset, int length)
  int read()
  int read(byte[] b, int off, int len)
  byte[] readAllBytes()
  int readNBytes(byte[] b, int off, int len)
  long transferTo(OutputStream out) throws IOException
  long skip(long n)
  int available()
  boolean markSupported()
  void mark(int readAheadLimit)
  void reset()
  void close() throws IOException
class java.io.ByteArrayOutputStream extends OutputStream
  protected byte[] buf
  protected int count
  new()
  new(int size)
  void write(int b)
  void write(byte[] b, int off, int len)
  void writeBytes(byte[] b)
  void writeTo(OutputStream out) throws IOException
  void reset()
  byte[] toByteArray()
  int size()
  String toString()
  String toString(String charsetName) throws UnsupportedEncodingException
  String toString(Charset charset)
  deprecated String toString(int hibyte)
  void close() throws IOException
class java.io.CharArrayReader extends Reader
  protected char[] buf
  protected int pos
  protected int markedPos
  protected int count
  new(char[] buf)
  new(char[] buf, int offset, int length)
  int read() throws IOException
  int read(char[] cbuf, int off, int len) throws IOException
  int read(CharBuffer target) throws IOException
  long skip(long n) throws IOException
  boolean ready() throws IOException
  boolean markSupported()
  void mark(int readAheadLimit) throws IOException
  void reset() throws IOException
  void close()
class java.io.CharArrayWriter extends Writer
  protected char[] buf
  protected int count
  new()
  new(int initialSize)
  void write(int c)
  void write(char[] c, int off, int len)
  void write(String str, int off, int len)
  void writeTo(Writer out) throws IOException
  CharArrayWriter append(CharSequence csq)
  CharArrayWriter append(CharSequence csq, int start, int end)
  CharArrayWriter append(char c)
  void reset()
  char[] toCharArray()
  int size()
  String toString()
  void flush()
  void close()
class java.io.CharConversionException extends java.io.IOException
  new()
  new(String s)
hidden abstract class java.io.ClassCache<T>
  protected abstract T computeValue(Class<?> cl)
  protected new()
interface java.io.Closeable extends AutoCloseable
  abstract void close() throws IOException
class java.io.Console implements Flushable
  PrintWriter writer()
  Reader reader()
  Console format(String fmt, Object... args)
  Console printf(String format, Object... args)
  String readLine(String fmt, Object... args)
  String readLine()
  char[] readPassword(String fmt, Object... args)
  char[] readPassword()
  void flush()
  Charset charset()
interface java.io.DataInput
  abstract void readFully(byte[] b) throws IOException
  abstract void readFully(byte[] b, int off, int len) throws IOException
  abstract int skipBytes(int n) throws IOException
  abstract boolean readBoolean() throws IOException
  abstract byte readByte() throws IOException
  abstract int readUnsignedByte() throws IOException
  abstract short readShort() throws IOException
  abstract int readUnsignedShort() throws IOException
  abstract char readChar() throws IOException
  abstract int readInt() throws IOException
  abstract long readLong() throws IOException
  abstract float readFloat() throws IOException
  abstract double readDouble() throws IOException
  abstract String readLine() throws IOException
  abstract String readUTF() throws IOException
class java.io.DataInputStream extends FilterInputStream implements DataInput
  new(InputStream in)
  final int read(byte[] b) throws IOException
  final int read(byte[] b, int off, int len) throws IOException
  final void readFully(byte[] b) throws IOException
  final void readFully(byte[] b, int off, int len) throws IOException
  final int skipBytes(int n) throws IOException
  final boolean readBoolean() throws IOException
  final byte readByte() throws IOException
  final int readUnsignedByte() throws IOException
  final short readShort() throws IOException
  final int readUnsignedShort() throws IOException
  final char readChar() throws IOException
  final int readInt() throws IOException
  final long readLong() throws IOException
  final float readFloat() throws IOException
  final double readDouble() throws IOException
  deprecated final String readLine() throws IOException
  final String readUTF() throws IOException
  static final String readUTF(DataInput in) throws IOException
interface java.io.DataOutput
  abstract void write(int b) throws IOException
  abstract void write(byte[] b) throws IOException
  abstract void write(byte[] b, int off, int len) throws IOException
  abstract void writeBoolean(boolean v) throws IOException
  abstract void writeByte(int v) throws IOException
  abstract void writeShort(int v) throws IOException
  abstract void writeChar(int v) throws IOException
  abstract void writeInt(int v) throws IOException
  abstract void writeLong(long v) throws IOException
  abstract void writeFloat(float v) throws IOException
  abstract void writeDouble(double v) throws IOException
  abstract void writeBytes(String s) throws IOException
  abstract void writeChars(String s) throws IOException
  abstract void writeUTF(String s) throws IOException
class java.io.DataOutputStream extends FilterOutputStream implements DataOutput
  protected int written
  new(OutputStream out)
  void write(int b) throws IOException
  void write(byte[] b, int off, int len) throws IOException
  void flush() throws IOException
  final void writeBoolean(boolean v) throws IOException
  final void writeByte(int v) throws IOException
  final void writeShort(int v) throws IOException
  final void writeChar(int v) throws IOException
  final void writeInt(int v) throws IOException
  final void writeLong(long v) throws IOException
  final void writeFloat(float v) throws IOException
  final void writeDouble(double v) throws IOException
  final void writeBytes(String s) throws IOException
  final void writeChars(String s) throws IOException
  final void writeUTF(String str) throws IOException
  final int size()
hidden final class java.io.DefaultFileSystem
  static FileSystem getFileSystem()
hidden class java.io.DeleteOnExitHook
class java.io.EOFException extends IOException
  new()
  new(String s)
interface java.io.Externalizable extends java.io.Serializable
  abstract void writeExternal(ObjectOutput out) throws IOException
  abstract void readExternal(ObjectInput in) throws IOException, ClassNotFoundException
class java.io.File implements Serializable, Comparable<File>
  static final char separatorChar
  static final String separator
  static final char pathSeparatorChar
  static final String pathSeparator
  new(String pathname)
  new(String parent, String child)
  new(File parent, String child)
  new(URI uri)
  String getName()
  String getParent()
  File getParentFile()
  String getPath()
  boolean isAbsolute()
  String getAbsolutePath()
  File getAbsoluteFile()
  String getCanonicalPath() throws IOException
  File getCanonicalFile() throws IOException
  deprecated URL toURL() throws MalformedURLException
  URI toURI()
  boolean canRead()
  boolean canWrite()
  boolean exists()
  boolean isDirectory()
  boolean isFile()
  boolean isHidden()
  long lastModified()
  long length()
  boolean createNewFile() throws IOException
  boolean delete()
  void deleteOnExit()
  String[] list()
  String[] list(FilenameFilter filter)
  File[] listFiles()
  File[] listFiles(FilenameFilter filter)
  File[] listFiles(FileFilter filter)
  boolean mkdir()
  boolean mkdirs()
  boolean renameTo(File dest)
  boolean setLastModified(long time)
  boolean setReadOnly()
  boolean setWritable(boolean writable, boolean ownerOnly)
  boolean setWritable(boolean writable)
  boolean setReadable(boolean readable, boolean ownerOnly)
  boolean setReadable(boolean readable)
  boolean setExecutable(boolean executable, boolean ownerOnly)
  boolean setExecutable(boolean executable)
  boolean canExecute()
  static File[] listRoots()
  long getTotalSpace()
  long getFreeSpace()
  long getUsableSpace()
  static File createTempFile(String prefix, String suffix, File directory) throws IOException
  static File createTempFile(String prefix, String suffix) throws IOException
  int compareTo(File pathname)
  boolean equals(Object obj)
  int hashCode()
  String toString()
  Path toPath()
hidden final class java.io.FileCleanable extends PhantomCleanable<FileDescriptor>
  protected void performCleanup()
final class java.io.FileDescriptor
  new()
  static final FileDescriptor in
  static final FileDescriptor out
  static final FileDescriptor err
  boolean valid()
  void sync() throws SyncFailedException
interface java.io.FileFilter
  abstract boolean accept(File pathname)
class java.io.FileInputStream extends InputStream
  new(String name) throws FileNotFoundException
  new(File file) throws FileNotFoundException
  new(FileDescriptor fdObj)
  int read() throws IOException
  int read(byte[] b) throws IOException
  int read(byte[] b, int off, int len) throws IOException
  byte[] readAllBytes() throws IOException
  byte[] readNBytes(int len) throws IOException
  long transferTo(OutputStream out) throws IOException
  long skip(long n) throws IOException
  int available() throws IOException
  void close() throws IOException
  final FileDescriptor getFD() throws IOException
  FileChannel getChannel()
class java.io.FileNotFoundException extends IOException
  new()
  new(String s)
class java.io.FileOutputStream extends OutputStream
  new(String name) throws FileNotFoundException
  new(String name, boolean append) throws FileNotFoundException
  new(File file) throws FileNotFoundException
  new(File file, boolean append) throws FileNotFoundException
  new(FileDescriptor fdObj)
  void write(int b) throws IOException
  void write(byte[] b) throws IOException
  void write(byte[] b, int off, int len) throws IOException
  void close() throws IOException
  final FileDescriptor getFD() throws IOException
  FileChannel getChannel()
final class java.io.FilePermission extends Permission implements Serializable
  new(String path, String actions)
  boolean implies(Permission p)
  boolean equals(Object obj)
  int hashCode()
  String getActions()
  PermissionCollection newPermissionCollection()
hidden final class java.io.FilePermissionCollection extends PermissionCollection implements Serializable
  new()
  void add(Permission permission)
  boolean implies(Permission permission)
  Enumeration<Permission> elements()
class java.io.FileReader extends InputStreamReader
  new(String fileName) throws FileNotFoundException
  new(File file) throws FileNotFoundException
  new(FileDescriptor fd)
  new(String fileName, Charset charset) throws IOException
  new(File file, Charset charset) throws IOException
hidden abstract class java.io.FileSystem
  abstract char getSeparator()
  abstract char getPathSeparator()
  abstract String normalize(String path)
  abstract int prefixLength(String path)
  abstract String resolve(String parent, String child)
  abstract String getDefaultParent()
  abstract String fromURIPath(String path)
  abstract boolean isAbsolute(File f)
  abstract boolean isInvalid(File f)
  abstract String resolve(File f)
  abstract String canonicalize(String path) throws IOException
  static final int BA_EXISTS = 0x01
  static final int BA_REGULAR = 0x02
  static final int BA_DIRECTORY = 0x04
  static final int BA_HIDDEN = 0x08
  abstract int getBooleanAttributes(File f)
  boolean hasBooleanAttributes(File f, int attributes)
  static final int ACCESS_READ = 0x04
  static final int ACCESS_WRITE = 0x02
  static final int ACCESS_EXECUTE = 0x01
  abstract boolean checkAccess(File f, int access)
  abstract boolean setPermission(File f, int access, boolean enable, boolean owneronly)
  abstract long getLastModifiedTime(File f)
  abstract long getLength(File f)
  abstract boolean createFileExclusively(String pathname) throws IOException
  abstract boolean delete(File f)
  abstract String[] list(File f)
  abstract boolean createDirectory(File f)
  abstract boolean rename(File f1, File f2)
  abstract boolean setLastModifiedTime(File f, long time)
  abstract boolean setReadOnly(File f)
  abstract File[] listRoots()
  static final int SPACE_TOTAL = 0
  static final int SPACE_FREE = 1
  static final int SPACE_USABLE = 2
  abstract long getSpace(File f, int t)
  abstract int getNameMax(String path)
  abstract int compare(File f1, File f2)
  abstract int hashCode(File f)
class java.io.FileWriter extends OutputStreamWriter
  new(String fileName) throws IOException
  new(String fileName, boolean append) throws IOException
  new(File file) throws IOException
  new(File file, boolean append) throws IOException
  new(FileDescriptor fd)
  new(String fileName, Charset charset) throws IOException
  new(String fileName, Charset charset, boolean append) throws IOException
  new(File file, Charset charset) throws IOException
  new(File file, Charset charset, boolean append) throws IOException
interface java.io.FilenameFilter
  abstract boolean accept(File dir, String name)
class java.io.FilterInputStream extends InputStream
  protected InputStream in
  protected new(InputStream in)
  int read() throws IOException
  int read(byte[] b) throws IOException
  int read(byte[] b, int off, int len) throws IOException
  long skip(long n) throws IOException
  int available() throws IOException
  void close() throws IOException
  void mark(int readlimit)
  void reset() throws IOException
  boolean markSupported()
class java.io.FilterOutputStream extends OutputStream
  protected OutputStream out
  new(OutputStream out)
  void write(int b) throws IOException
  void write(byte[] b) throws IOException
  void write(byte[] b, int off, int len) throws IOException
  void flush() throws IOException
  void close() throws IOException
abstract class java.io.FilterReader extends Reader
  protected Reader in
  protected new(Reader in)
  int read() throws IOException
  int read(char[] cbuf, int off, int len) throws IOException
  long skip(long n) throws IOException
  boolean ready() throws IOException
  boolean markSupported()
  void mark(int readAheadLimit) throws IOException
  void reset() throws IOException
  void close() throws IOException
abstract class java.io.FilterWriter extends Writer
  protected Writer out
  protected new(Writer out)
  void write(int c) throws IOException
  void write(char[] cbuf, int off, int len) throws IOException
  void write(String str, int off, int len) throws IOException
  void flush() throws IOException
  void close() throws IOException
interface java.io.Flushable
  abstract void flush() throws IOException
class java.io.IOError extends Error
  new(Throwable cause)
class java.io.IOException extends Exception
  new()
  new(String message)
  new(String message, Throwable cause)
  new(Throwable cause)
abstract class java.io.InputStream implements Closeable
  new()
  static InputStream nullInputStream()
  abstract int read() throws IOException
  int read(byte[] b) throws IOException
  int read(byte[] b, int off, int len) throws IOException
  byte[] readAllBytes() throws IOException
  byte[] readNBytes(int len) throws IOException
  int readNBytes(byte[] b, int off, int len) throws IOException
  long skip(long n) throws IOException
  void skipNBytes(long n) throws IOException
  int available() throws IOException
  void close() throws IOException
  void mark(int readlimit)
  void reset() throws IOException
  boolean markSupported()
  long transferTo(OutputStream out) throws IOException
class java.io.InputStreamReader extends Reader
  new(InputStream in)
  new(InputStream in, String charsetName) throws UnsupportedEncodingException
  new(InputStream in, Charset cs)
  new(InputStream in, CharsetDecoder dec)
  String getEncoding()
  int read(CharBuffer target) throws IOException
  int read() throws IOException
  int read(char[] cbuf, int off, int len) throws IOException
  boolean ready() throws IOException
  void close() throws IOException
class java.io.InterruptedIOException extends IOException
  new()
  new(String s)
  int bytesTransferred
class java.io.InvalidClassException extends ObjectStreamException
  String classname
  new(String reason)
  new(String cname, String reason)
  new(String reason, Throwable cause)
  new(String cname, String reason, Throwable cause)
  String getMessage()
class java.io.InvalidObjectException extends ObjectStreamException
  new(String reason)
  new(String reason, Throwable cause)
deprecated class java.io.LineNumberInputStream extends FilterInputStream
  new(InputStream in)
  int read() throws IOException
  int read(byte[] b, int off, int len) throws IOException
  long skip(long n) throws IOException
  void setLineNumber(int lineNumber)
  int getLineNumber()
  int available() throws IOException
  void mark(int readlimit)
  void reset() throws IOException
class java.io.LineNumberReader extends BufferedReader
  new(Reader in)
  new(Reader in, int sz)
  void setLineNumber(int lineNumber)
  int getLineNumber()
  int read() throws IOException
  int read(char[] cbuf, int off, int len) throws IOException
  String readLine() throws IOException
  long skip(long n) throws IOException
  void mark(int readAheadLimit) throws IOException
  void reset() throws IOException
class java.io.NotActiveException extends ObjectStreamException
  new(String reason)
  new()
class java.io.NotSerializableException extends ObjectStreamException
  new(String classname)
  new()
interface java.io.ObjectInput extends DataInput, AutoCloseable
  abstract Object readObject() throws ClassNotFoundException, IOException
  abstract int read() throws IOException
  abstract int read(byte[] b) throws IOException
  abstract int read(byte[] b, int off, int len) throws IOException
  abstract long skip(long n) throws IOException
  abstract int available() throws IOException
  abstract void close() throws IOException
interface java.io.ObjectInputFilter
  abstract Status checkInput(FilterInfo filterInfo)
  static ObjectInputFilter allowFilter(Predicate<Class<?>> predicate, Status otherStatus)
  static ObjectInputFilter rejectFilter(Predicate<Class<?>> predicate, Status otherStatus)
  static ObjectInputFilter merge(ObjectInputFilter filter, ObjectInputFilter anotherFilter)
  static ObjectInputFilter rejectUndecidedClass(ObjectInputFilter filter)
interface java.io.ObjectInputFilter.FilterInfo
  abstract Class<?> serialClass()
  abstract long arrayLength()
  abstract long depth()
  abstract long references()
  abstract long streamBytes()
enum java.io.ObjectInputFilter.Status
  UNDECIDED
  ALLOWED
  REJECTED
final class java.io.ObjectInputFilter.Config
  static ObjectInputFilter getSerialFilter()
  static void setSerialFilter(ObjectInputFilter filter)
  static BinaryOperator<ObjectInputFilter> getSerialFilterFactory()
  static void setSerialFilterFactory(BinaryOperator<ObjectInputFilter> filterFactory)
  static ObjectInputFilter createFilter(String pattern)
class java.io.ObjectInputStream extends InputStream implements ObjectInput, ObjectStreamConstants
  new(InputStream in) throws IOException
  protected new() throws IOException, SecurityException
  final Object readObject() throws IOException, ClassNotFoundException
  protected Object readObjectOverride() throws IOException, ClassNotFoundException
  Object readUnshared() throws IOException, ClassNotFoundException
  void defaultReadObject() throws IOException, ClassNotFoundException
  ObjectInputStream.GetField readFields() throws IOException, ClassNotFoundException
  void registerValidation(ObjectInputValidation obj, int prio) throws NotActiveException, InvalidObjectException
  protected Class<?> resolveClass(ObjectStreamClass desc) throws IOException, ClassNotFoundException
  protected Class<?> resolveProxyClass(String[] interfaces) throws IOException, ClassNotFoundException
  protected Object resolveObject(Object obj) throws IOException
  protected boolean enableResolveObject(boolean enable) throws SecurityException
  protected void readStreamHeader() throws IOException, StreamCorruptedException
  protected ObjectStreamClass readClassDescriptor() throws IOException, ClassNotFoundException
  int read() throws IOException
  int read(byte[] buf, int off, int len) throws IOException
  int available() throws IOException
  void close() throws IOException
  boolean readBoolean() throws IOException
  byte readByte() throws IOException
  int readUnsignedByte() throws IOException
  char readChar() throws IOException
  short readShort() throws IOException
  int readUnsignedShort() throws IOException
  int readInt() throws IOException
  long readLong() throws IOException
  float readFloat() throws IOException
  double readDouble() throws IOException
  void readFully(byte[] buf) throws IOException
  void readFully(byte[] buf, int off, int len) throws IOException
  int skipBytes(int len) throws IOException
  deprecated String readLine() throws IOException
  String readUTF() throws IOException
  final ObjectInputFilter getObjectInputFilter()
  final void setObjectInputFilter(ObjectInputFilter filter)
abstract class java.io.ObjectInputStream.GetField
  new()
  abstract ObjectStreamClass getObjectStreamClass()
  abstract boolean defaulted(String name) throws IOException
  abstract boolean get(String name, boolean val) throws IOException
  abstract byte get(String name, byte val) throws IOException
  abstract char get(String name, char val) throws IOException
  abstract short get(String name, short val) throws IOException
  abstract int get(String name, int val) throws IOException
  abstract long get(String name, long val) throws IOException
  abstract float get(String name, float val) throws IOException
  abstract double get(String name, double val) throws IOException
  abstract Object get(String name, Object val) throws IOException, ClassNotFoundException
interface java.io.ObjectInputValidation
  abstract void validateObject() throws InvalidObjectException
interface java.io.ObjectOutput extends DataOutput, AutoCloseable
  abstract void writeObject(Object obj) throws IOException
  abstract void write(int b) throws IOException
  abstract void write(byte[] b) throws IOException
  abstract void write(byte[] b, int off, int len) throws IOException
  abstract void flush() throws IOException
  abstract void close() throws IOException
class java.io.ObjectOutputStream extends OutputStream implements ObjectOutput, ObjectStreamConstants
  new(OutputStream out) throws IOException
  protected new() throws IOException, SecurityException
  void useProtocolVersion(int version) throws IOException
  final void writeObject(Object obj) throws IOException
  protected void writeObjectOverride(Object obj) throws IOException
  void writeUnshared(Object obj) throws IOException
  void defaultWriteObject() throws IOException
  ObjectOutputStream.PutField putFields() throws IOException
  void writeFields() throws IOException
  void reset() throws IOException
  protected void annotateClass(Class<?> cl) throws IOException
  protected void annotateProxyClass(Class<?> cl) throws IOException
  protected Object replaceObject(Object obj) throws IOException
  protected boolean enableReplaceObject(boolean enable) throws SecurityException
  protected void writeStreamHeader() throws IOException
  protected void writeClassDescriptor(ObjectStreamClass desc) throws IOException
  void write(int val) throws IOException
  void write(byte[] buf) throws IOException
  void write(byte[] buf, int off, int len) throws IOException
  void flush() throws IOException
  protected void drain() throws IOException
  void close() throws IOException
  void writeBoolean(boolean val) throws IOException
  void writeByte(int val) throws IOException
  void writeShort(int val) throws IOException
  void writeChar(int val) throws IOException
  void writeInt(int val) throws IOException
  void writeLong(long val) throws IOException
  void writeFloat(float val) throws IOException
  void writeDouble(double val) throws IOException
  void writeBytes(String str) throws IOException
  void writeChars(String str) throws IOException
  void writeUTF(String str) throws IOException
abstract class java.io.ObjectOutputStream.PutField
  new()
  abstract void put(String name, boolean val)
  abstract void put(String name, byte val)
  abstract void put(String name, char val)
  abstract void put(String name, short val)
  abstract void put(String name, int val)
  abstract void put(String name, long val)
  abstract void put(String name, float val)
  abstract void put(String name, double val)
  abstract void put(String name, Object val)
  deprecated abstract void write(ObjectOutput out) throws IOException
final class java.io.ObjectStreamClass implements Serializable
  static final ObjectStreamField[] NO_FIELDS
  static ObjectStreamClass lookup(Class<?> cl)
  static ObjectStreamClass lookupAny(Class<?> cl)
  String getName()
  long getSerialVersionUID()
  Class<?> forClass()
  ObjectStreamField[] getFields()
  ObjectStreamField getField(String name)
  String toString()
interface java.io.ObjectStreamConstants
  static final short STREAM_MAGIC = (short)0xaced
  static final short STREAM_VERSION = 5
  static final byte TC_BASE = 0x70
  static final byte TC_NULL = (byte)0x70
  static final byte TC_REFERENCE = (byte)0x71
  static final byte TC_CLASSDESC = (byte)0x72
  static final byte TC_OBJECT = (byte)0x73
  static final byte TC_STRING = (byte)0x74
  static final byte TC_ARRAY = (byte)0x75
  static final byte TC_CLASS = (byte)0x76
  static final byte TC_BLOCKDATA = (byte)0x77
  static final byte TC_ENDBLOCKDATA = (byte)0x78
  static final byte TC_RESET = (byte)0x79
  static final byte TC_BLOCKDATALONG = (byte)0x7A
  static final byte TC_EXCEPTION = (byte)0x7B
  static final byte TC_LONGSTRING = (byte)0x7C
  static final byte TC_PROXYCLASSDESC = (byte)0x7D
  static final byte TC_ENUM = (byte)0x7E
  static final byte TC_MAX = (byte)0x7E
  static final int baseWireHandle = 0x7e0000
  static final byte SC_WRITE_METHOD = 0x01
  static final byte SC_BLOCK_DATA = 0x08
  static final byte SC_SERIALIZABLE = 0x02
  static final byte SC_EXTERNALIZABLE = 0x04
  static final byte SC_ENUM = 0x10
  static final SerializablePermission SUBSTITUTION_PERMISSION
  static final SerializablePermission SUBCLASS_IMPLEMENTATION_PERMISSION
  static final SerializablePermission SERIAL_FILTER_PERMISSION
  static final int PROTOCOL_VERSION_1 = 1
  static final int PROTOCOL_VERSION_2 = 2
abstract class java.io.ObjectStreamException extends IOException
  protected new(String message)
  protected new(String message, Throwable cause)
  protected new()
  protected new(Throwable cause)
class java.io.ObjectStreamField implements Comparable<Object>
  new(String name, Class<?> type)
  new(String name, Class<?> type, boolean unshared)
  String getName()
  Class<?> getType()
  char getTypeCode()
  String getTypeString()
  int getOffset()
  protected void setOffset(int offset)
  boolean isPrimitive()
  boolean isUnshared()
  int compareTo(Object obj)
  String toString()
class java.io.OptionalDataException extends ObjectStreamException
  int length
  boolean eof
abstract class java.io.OutputStream implements Closeable, Flushable
  new()
  static OutputStream nullOutputStream()
  abstract void write(int b) throws IOException
  void write(byte[] b) throws IOException
  void write(byte[] b, int off, int len) throws IOException
  void flush() throws IOException
  void close() throws IOException
class java.io.OutputStreamWriter extends Writer
  new(OutputStream out, String charsetName) throws UnsupportedEncodingException
  new(OutputStream out)
  new(OutputStream out, Charset cs)
  new(OutputStream out, CharsetEncoder enc)
  String getEncoding()
  void write(int c) throws IOException
  void write(char[] cbuf, int off, int len) throws IOException
  void write(String str, int off, int len) throws IOException
  Writer append(CharSequence csq, int start, int end) throws IOException
  Writer append(CharSequence csq) throws IOException
  void flush() throws IOException
  void close() throws IOException
class java.io.PipedInputStream extends InputStream
  protected static final int PIPE_SIZE = DEFAULT_PIPE_SIZE
  protected byte[] buffer
  protected int in
  protected int out
  new(PipedOutputStream src) throws IOException
  new(PipedOutputStream src, int pipeSize) throws IOException
  new()
  new(int pipeSize)
  void connect(PipedOutputStream src) throws IOException
  protected void receive(int b) throws IOException
  int read() throws IOException
  int read(byte[] b, int off, int len) throws IOException
  int available() throws IOException
  void close() throws IOException
class java.io.PipedOutputStream extends OutputStream
  new(PipedInputStream snk) throws IOException
  new()
  void connect(PipedInputStream snk) throws IOException
  void write(int b) throws IOException
  void write(byte[] b, int off, int len) throws IOException
  void flush() throws IOException
  void close() throws IOException
class java.io.PipedReader extends Reader
  new(PipedWriter src) throws IOException
  new(PipedWriter src, int pipeSize) throws IOException
  new()
  new(int pipeSize)
  void connect(PipedWriter src) throws IOException
  int read() throws IOException
  int read(char[] cbuf, int off, int len) throws IOException
  boolean ready() throws IOException
  void close() throws IOException
class java.io.PipedWriter extends Writer
  new(PipedReader snk) throws IOException
  new()
  void connect(PipedReader snk) throws IOException
  void write(int c) throws IOException
  void write(char[] cbuf, int off, int len) throws IOException
  void flush() throws IOException
  void close() throws IOException
class java.io.PrintStream extends FilterOutputStream implements Appendable, Closeable
  new(OutputStream out)
  new(OutputStream out, boolean autoFlush)
  new(OutputStream out, boolean autoFlush, String encoding) throws UnsupportedEncodingException
  new(OutputStream out, boolean autoFlush, Charset charset)
  new(String fileName) throws FileNotFoundException
  new(String fileName, String csn) throws FileNotFoundException, UnsupportedEncodingException
  new(String fileName, Charset charset) throws IOException
  new(File file) throws FileNotFoundException
  new(File file, String csn) throws FileNotFoundException, UnsupportedEncodingException
  new(File file, Charset charset) throws IOException
  void flush()
  void close()
  boolean checkError()
  protected void setError()
  protected void clearError()
  void write(int b)
  void write(byte[] buf, int off, int len)
  void write(byte[] buf) throws IOException
  void writeBytes(byte[] buf)
  void print(boolean b)
  void print(char c)
  void print(int i)
  void print(long l)
  void print(float f)
  void print(double d)
  void print(char[] s)
  void print(String s)
  void print(Object obj)
  void println()
  void println(boolean x)
  void println(char x)
  void println(int x)
  void println(long x)
  void println(float x)
  void println(double x)
  void println(char[] x)
  void println(String x)
  void println(Object x)
  PrintStream printf(String format, Object... args)
  PrintStream printf(Locale l, String format, Object... args)
  PrintStream format(String format, Object... args)
  PrintStream format(Locale l, String format, Object... args)
  PrintStream append(CharSequence csq)
  PrintStream append(CharSequence csq, int start, int end)
  PrintStream append(char c)
  Charset charset()
class java.io.PrintWriter extends Writer
  protected Writer out
  new(Writer out)
  new(Writer out, boolean autoFlush)
  new(OutputStream out)
  new(OutputStream out, boolean autoFlush)
  new(OutputStream out, boolean autoFlush, Charset charset)
  new(String fileName) throws FileNotFoundException
  new(String fileName, String csn) throws FileNotFoundException, UnsupportedEncodingException
  new(String fileName, Charset charset) throws IOException
  new(File file) throws FileNotFoundException
  new(File file, String csn) throws FileNotFoundException, UnsupportedEncodingException
  new(File file, Charset charset) throws IOException
  void flush()
  void close()
  boolean checkError()
  protected void setError()
  protected void clearError()
  void write(int c)
  void write(char[] buf, int off, int len)
  void write(char[] buf)
  void write(String s, int off, int len)
  void write(String s)
  void print(boolean b)
  void print(char c)
  void print(int i)
  void print(long l)
  void print(float f)
  void print(double d)
  void print(char[] s)
  void print(String s)
  void print(Object obj)
  void println()
  void println(boolean x)
  void println(char x)
  void println(int x)
  void println(long x)
  void println(float x)
  void println(double x)
  void println(char[] x)
  void println(String x)
  void println(Object x)
  PrintWriter printf(String format, Object... args)
  PrintWriter printf(Locale l, String format, Object... args)
  PrintWriter format(String format, Object... args)
  PrintWriter format(Locale l, String format, Object... args)
  PrintWriter append(CharSequence csq)
  PrintWriter append(CharSequence csq, int start, int end)
  PrintWriter append(char c)
hidden final class java.io.ProxyingConsole extends Console
  PrintWriter writer()
  Reader reader()
  Console format(String fmt, Object... args)
  Console printf(String format, Object... args)
  String readLine(String fmt, Object... args)
  String readLine()
  char[] readPassword(String fmt, Object... args)
  char[] readPassword()
  void flush()
  Charset charset()
class java.io.PushbackInputStream extends FilterInputStream
  protected byte[] buf
  protected int pos
  new(InputStream in, int size)
  new(InputStream in)
  int read() throws IOException
  int read(byte[] b, int off, int len) throws IOException
  void unread(int b) throws IOException
  void unread(byte[] b, int off, int len) throws IOException
  void unread(byte[] b) throws IOException
  int available() throws IOException
  long skip(long n) throws IOException
  boolean markSupported()
  void mark(int readlimit)
  void reset() throws IOException
  void close() throws IOException
  long transferTo(OutputStream out) throws IOException
class java.io.PushbackReader extends FilterReader
  new(Reader in, int size)
  new(Reader in)
  int read() throws IOException
  int read(char[] cbuf, int off, int len) throws IOException
  void unread(int c) throws IOException
  void unread(char[] cbuf, int off, int len) throws IOException
  void unread(char[] cbuf) throws IOException
  boolean ready() throws IOException
  void mark(int readAheadLimit) throws IOException
  void reset() throws IOException
  boolean markSupported()
  void close() throws IOException
  long skip(long n) throws IOException
class java.io.RandomAccessFile implements DataOutput, DataInput, Closeable
  new(String name, String mode) throws FileNotFoundException
  new(File file, String mode) throws FileNotFoundException
  final FileDescriptor getFD() throws IOException
  final FileChannel getChannel()
  int read() throws IOException
  int read(byte[] b, int off, int len) throws IOException
  int read(byte[] b) throws IOException
  final void readFully(byte[] b) throws IOException
  final void readFully(byte[] b, int off, int len) throws IOException
  int skipBytes(int n) throws IOException
  void write(int b) throws IOException
  void write(byte[] b) throws IOException
  void write(byte[] b, int off, int len) throws IOException
  long getFilePointer() throws IOException
  void seek(long pos) throws IOException
  long length() throws IOException
  void setLength(long newLength) throws IOException
  void close() throws IOException
  final boolean readBoolean() throws IOException
  final byte readByte() throws IOException
  final int readUnsignedByte() throws IOException
  final short readShort() throws IOException
  final int readUnsignedShort() throws IOException
  final char readChar() throws IOException
  final int readInt() throws IOException
  final long readLong() throws IOException
  final float readFloat() throws IOException
  final double readDouble() throws IOException
  final String readLine() throws IOException
  final String readUTF() throws IOException
  final void writeBoolean(boolean v) throws IOException
  final void writeByte(int v) throws IOException
  final void writeShort(int v) throws IOException
  final void writeChar(int v) throws IOException
  final void writeInt(int v) throws IOException
  final void writeLong(long v) throws IOException
  final void writeFloat(float v) throws IOException
  final void writeDouble(double v) throws IOException
  final void writeBytes(String s) throws IOException
  final void writeChars(String s) throws IOException
  final void writeUTF(String str) throws IOException
abstract class java.io.Reader implements Readable, Closeable
  static Reader nullReader()
  protected Object lock
  protected new()
  protected new(Object lock)
  int read(CharBuffer target) throws IOException
  int read() throws IOException
  int read(char[] cbuf) throws IOException
  abstract int read(char[] cbuf, int off, int len) throws IOException
  long skip(long n) throws IOException
  boolean ready() throws IOException
  boolean markSupported()
  void mark(int readAheadLimit) throws IOException
  void reset() throws IOException
  abstract void close() throws IOException
  long transferTo(Writer out) throws IOException
class java.io.SequenceInputStream extends InputStream
  new(Enumeration<? extends InputStream> e)
  new(InputStream s1, InputStream s2)
  int available() throws IOException
  int read() throws IOException
  int read(byte[] b, int off, int len) throws IOException
  void close() throws IOException
  long transferTo(OutputStream out) throws IOException
annotation java.io.Serial
hidden final class java.io.SerialCallbackContext
interface java.io.Serializable
final class java.io.SerializablePermission extends BasicPermission
  new(String name)
  new(String name, String actions)
class java.io.StreamCorruptedException extends ObjectStreamException
  new(String reason)
  new()
class java.io.StreamTokenizer
  int ttype
  static final int TT_EOF = -1
  static final int TT_EOL = '\\n'
  static final int TT_NUMBER = -2
  static final int TT_WORD = -3
  String sval
  double nval
  deprecated new(InputStream is)
  new(Reader r)
  void resetSyntax()
  void wordChars(int low, int hi)
  void whitespaceChars(int low, int hi)
  void ordinaryChars(int low, int hi)
  void ordinaryChar(int ch)
  void commentChar(int ch)
  void quoteChar(int ch)
  void parseNumbers()
  void eolIsSignificant(boolean flag)
  void slashStarComments(boolean flag)
  void slashSlashComments(boolean flag)
  void lowerCaseMode(boolean fl)
  int nextToken() throws IOException
  void pushBack()
  int lineno()
  String toString()
deprecated class java.io.StringBufferInputStream extends InputStream
  protected String buffer
  protected int pos
  protected int count
  new(String s)
  int read()
  int read(byte[] b, int off, int len)
  long skip(long n)
  int available()
  void reset()
class java.io.StringReader extends Reader
  new(String s)
  int read() throws IOException
  int read(char[] cbuf, int off, int len) throws IOException
  long skip(long n) throws IOException
  boolean ready() throws IOException
  boolean markSupported()
  void mark(int readAheadLimit) throws IOException
  void reset() throws IOException
  void close()
class java.io.StringWriter extends Writer
  new()
  new(int initialSize)
  void write(int c)
  void write(char[] cbuf, int off, int len)
  void write(String str)
  void write(String str, int off, int len)
  StringWriter append(CharSequence csq)
  StringWriter append(CharSequence csq, int start, int end)
  StringWriter append(char c)
  String toString()
  StringBuffer getBuffer()
  void flush()
  void close() throws IOException
class java.io.SyncFailedException extends IOException
  new(String desc)
class java.io.UTFDataFormatException extends IOException
  new()
  new(String s)
class java.io.UncheckedIOException extends RuntimeException
  new(String message, IOException cause)
  new(IOException cause)
  IOException getCause()
class java.io.UnsupportedEncodingException extends IOException
  new()
  new(String s)
hidden final class java.io.WinNTFileSystem extends FileSystem
  char getSeparator()
  char getPathSeparator()
  String normalize(String path)
  int prefixLength(String path)
  String resolve(String parent, String child)
  String getDefaultParent()
  String fromURIPath(String path)
  boolean isAbsolute(File f)
  boolean isInvalid(File f)
  String resolve(File f)
  String canonicalize(String path) throws IOException
  int getBooleanAttributes(File f)
  boolean checkAccess(File f, int access)
  long getLastModifiedTime(File f)
  long getLength(File f)
  boolean setPermission(File f, int access, boolean enable, boolean owneronly)
  boolean createFileExclusively(String path) throws IOException
  String[] list(File f)
  boolean createDirectory(File f)
  boolean setLastModifiedTime(File f, long time)
  boolean setReadOnly(File f)
  boolean delete(File f)
  boolean rename(File f1, File f2)
  File[] listRoots()
  long getSpace(File f, int t)
  int getNameMax(String path)
  int compare(File f1, File f2)
  int hashCode(File f)
class java.io.WriteAbortedException extends ObjectStreamException
  deprecated Exception detail
  new(String s, Exception ex)
  String getMessage()
  Throwable getCause()
abstract class java.io.Writer implements Appendable, Closeable, Flushable
  static Writer nullWriter()
  protected Object lock
  protected new()
  protected new(Object lock)
  void write(int c) throws IOException
  void write(char[] cbuf) throws IOException
  abstract void write(char[] cbuf, int off, int len) throws IOException
  void write(String str) throws IOException
  void write(String str, int off, int len) throws IOException
  Writer append(CharSequence csq) throws IOException
  Writer append(CharSequence csq, int start, int end) throws IOException
  Writer append(char c) throws IOException
  abstract void flush() throws IOException
  abstract void close() throws IOException
class java.lang.AbstractMethodError extends IncompatibleClassChangeError
  new()
  new(String s)
hidden abstract class java.lang.AbstractStringBuilder implements Appendable, CharSequence
  int length()
  int capacity()
  void ensureCapacity(int minimumCapacity)
  void trimToSize()
  void setLength(int newLength)
  char charAt(int index)
  int codePointAt(int index)
  int codePointBefore(int index)
  int codePointCount(int beginIndex, int endIndex)
  int offsetByCodePoints(int index, int codePointOffset)
  void getChars(int srcBegin, int srcEnd, char[] dst, int dstBegin)
  void setCharAt(int index, char ch)
  AbstractStringBuilder append(Object obj)
  AbstractStringBuilder append(String str)
  AbstractStringBuilder append(StringBuffer sb)
  AbstractStringBuilder append(CharSequence s)
  AbstractStringBuilder append(CharSequence s, int start, int end)
  AbstractStringBuilder append(char[] str)
  AbstractStringBuilder append(char[] str, int offset, int len)
  AbstractStringBuilder append(boolean b)
  AbstractStringBuilder append(char c)
  AbstractStringBuilder append(int i)
  AbstractStringBuilder append(long l)
  AbstractStringBuilder append(float f)
  AbstractStringBuilder append(double d)
  AbstractStringBuilder delete(int start, int end)
  AbstractStringBuilder appendCodePoint(int codePoint)
  AbstractStringBuilder deleteCharAt(int index)
  AbstractStringBuilder replace(int start, int end, String str)
  String substring(int start)
  CharSequence subSequence(int start, int end)
  String substring(int start, int end)
  AbstractStringBuilder insert(int index, char[] str, int offset, int len)
  AbstractStringBuilder insert(int offset, Object obj)
  AbstractStringBuilder insert(int offset, String str)
  AbstractStringBuilder insert(int offset, char[] str)
  AbstractStringBuilder insert(int dstOffset, CharSequence s)
  AbstractStringBuilder insert(int dstOffset, CharSequence s, int start, int end)
  AbstractStringBuilder insert(int offset, boolean b)
  AbstractStringBuilder insert(int offset, char c)
  AbstractStringBuilder insert(int offset, int i)
  AbstractStringBuilder insert(int offset, long l)
  AbstractStringBuilder insert(int offset, float f)
  AbstractStringBuilder insert(int offset, double d)
  int indexOf(String str)
  int indexOf(String str, int fromIndex)
  int lastIndexOf(String str)
  int lastIndexOf(String str, int fromIndex)
  AbstractStringBuilder reverse()
  abstract String toString()
  IntStream chars()
  IntStream codePoints()
  AbstractStringBuilder repeat(int codePoint, int count)
  AbstractStringBuilder repeat(CharSequence cs, int count)
interface java.lang.Appendable
  abstract Appendable append(CharSequence csq) throws IOException
  abstract Appendable append(CharSequence csq, int start, int end) throws IOException
  abstract Appendable append(char c) throws IOException
hidden class java.lang.ApplicationShutdownHooks
class java.lang.ArithmeticException extends RuntimeException
  new()
  new(String s)
class java.lang.ArrayIndexOutOfBoundsException extends IndexOutOfBoundsException
  new()
  new(String s)
  new(int index)
class java.lang.ArrayStoreException extends RuntimeException
  new()
  new(String s)
class java.lang.AssertionError extends Error
  new()
  new(Object detailMessage)
  new(boolean detailMessage)
  new(char detailMessage)
  new(int detailMessage)
  new(long detailMessage)
  new(float detailMessage)
  new(double detailMessage)
  new(String message, Throwable cause)
hidden class java.lang.AssertionStatusDirectives
interface java.lang.AutoCloseable
  abstract void close() throws Exception
hidden abstract class java.lang.BaseVirtualThread extends Thread
final class java.lang.Boolean implements java.io.Serializable, Comparable<Boolean>, Constable
  static final Boolean TRUE
  static final Boolean FALSE
  static final Class<Boolean> TYPE
  deprecated new(boolean value)
  deprecated new(String s)
  static boolean parseBoolean(String s)
  boolean booleanValue()
  static Boolean valueOf(boolean b)
  static Boolean valueOf(String s)
  static String toString(boolean b)
  String toString()
  int hashCode()
  static int hashCode(boolean value)
  boolean equals(Object obj)
  static boolean getBoolean(String name)
  int compareTo(Boolean b)
  static int compare(boolean x, boolean y)
  static boolean logicalAnd(boolean a, boolean b)
  static boolean logicalOr(boolean a, boolean b)
  static boolean logicalXor(boolean a, boolean b)
  Optional<DynamicConstantDesc<Boolean>> describeConstable()
class java.lang.BootstrapMethodError extends LinkageError
  new()
  new(String s)
  new(String s, Throwable cause)
  new(Throwable cause)
final class java.lang.Byte extends Number implements Comparable<Byte>, Constable
  static final byte MIN_VALUE = -128
  static final byte MAX_VALUE = 127
  static final Class<Byte> TYPE
  static String toString(byte b)
  Optional<DynamicConstantDesc<Byte>> describeConstable()
  static Byte valueOf(byte b)
  static byte parseByte(String s, int radix) throws NumberFormatException
  static byte parseByte(String s) throws NumberFormatException
  static Byte valueOf(String s, int radix) throws NumberFormatException
  static Byte valueOf(String s) throws NumberFormatException
  static Byte decode(String nm) throws NumberFormatException
  deprecated new(byte value)
  deprecated new(String s) throws NumberFormatException
  byte byteValue()
  short shortValue()
  int intValue()
  long longValue()
  float floatValue()
  double doubleValue()
  String toString()
  int hashCode()
  static int hashCode(byte value)
  boolean equals(Object obj)
  int compareTo(Byte anotherByte)
  static int compare(byte x, byte y)
  static int compareUnsigned(byte x, byte y)
  static int toUnsignedInt(byte x)
  static long toUnsignedLong(byte x)
  static final int SIZE = 8
  static final int BYTES = SIZE / Byte.SIZE
interface java.lang.CharSequence
  abstract int length()
  abstract char charAt(int index)
  default boolean isEmpty()
  abstract CharSequence subSequence(int start, int end)
  abstract String toString()
  default IntStream chars()
  default IntStream codePoints()
  static int compare(CharSequence cs1, CharSequence cs2)
final class java.lang.Character implements java.io.Serializable, Comparable<Character>, Constable
  static final int MIN_RADIX = 2
  static final int MAX_RADIX = 36
  static final char MIN_VALUE = '\\u0000'
  static final char MAX_VALUE = '\\uFFFF'
  static final Class<Character> TYPE
  static final byte UNASSIGNED = 0
  static final byte UPPERCASE_LETTER = 1
  static final byte LOWERCASE_LETTER = 2
  static final byte TITLECASE_LETTER = 3
  static final byte MODIFIER_LETTER = 4
  static final byte OTHER_LETTER = 5
  static final byte NON_SPACING_MARK = 6
  static final byte ENCLOSING_MARK = 7
  static final byte COMBINING_SPACING_MARK = 8
  static final byte DECIMAL_DIGIT_NUMBER = 9
  static final byte LETTER_NUMBER = 10
  static final byte OTHER_NUMBER = 11
  static final byte SPACE_SEPARATOR = 12
  static final byte LINE_SEPARATOR = 13
  static final byte PARAGRAPH_SEPARATOR = 14
  static final byte CONTROL = 15
  static final byte FORMAT = 16
  static final byte PRIVATE_USE = 18
  static final byte SURROGATE = 19
  static final byte DASH_PUNCTUATION = 20
  static final byte START_PUNCTUATION = 21
  static final byte END_PUNCTUATION = 22
  static final byte CONNECTOR_PUNCTUATION = 23
  static final byte OTHER_PUNCTUATION = 24
  static final byte MATH_SYMBOL = 25
  static final byte CURRENCY_SYMBOL = 26
  static final byte MODIFIER_SYMBOL = 27
  static final byte OTHER_SYMBOL = 28
  static final byte INITIAL_QUOTE_PUNCTUATION = 29
  static final byte FINAL_QUOTE_PUNCTUATION = 30
  static final byte DIRECTIONALITY_UNDEFINED = -1
  static final byte DIRECTIONALITY_LEFT_TO_RIGHT = 0
  static final byte DIRECTIONALITY_RIGHT_TO_LEFT = 1
  static final byte DIRECTIONALITY_RIGHT_TO_LEFT_ARABIC = 2
  static final byte DIRECTIONALITY_EUROPEAN_NUMBER = 3
  static final byte DIRECTIONALITY_EUROPEAN_NUMBER_SEPARATOR = 4
  static final byte DIRECTIONALITY_EUROPEAN_NUMBER_TERMINATOR = 5
  static final byte DIRECTIONALITY_ARABIC_NUMBER = 6
  static final byte DIRECTIONALITY_COMMON_NUMBER_SEPARATOR = 7
  static final byte DIRECTIONALITY_NONSPACING_MARK = 8
  static final byte DIRECTIONALITY_BOUNDARY_NEUTRAL = 9
  static final byte DIRECTIONALITY_PARAGRAPH_SEPARATOR = 10
  static final byte DIRECTIONALITY_SEGMENT_SEPARATOR = 11
  static final byte DIRECTIONALITY_WHITESPACE = 12
  static final byte DIRECTIONALITY_OTHER_NEUTRALS = 13
  static final byte DIRECTIONALITY_LEFT_TO_RIGHT_EMBEDDING = 14
  static final byte DIRECTIONALITY_LEFT_TO_RIGHT_OVERRIDE = 15
  static final byte DIRECTIONALITY_RIGHT_TO_LEFT_EMBEDDING = 16
  static final byte DIRECTIONALITY_RIGHT_TO_LEFT_OVERRIDE = 17
  static final byte DIRECTIONALITY_POP_DIRECTIONAL_FORMAT = 18
  static final byte DIRECTIONALITY_LEFT_TO_RIGHT_ISOLATE = 19
  static final byte DIRECTIONALITY_RIGHT_TO_LEFT_ISOLATE = 20
  static final byte DIRECTIONALITY_FIRST_STRONG_ISOLATE = 21
  static final byte DIRECTIONALITY_POP_DIRECTIONAL_ISOLATE = 22
  static final char MIN_HIGH_SURROGATE = '\\uD800'
  static final char MAX_HIGH_SURROGATE = '\\uDBFF'
  static final char MIN_LOW_SURROGATE = '\\uDC00'
  static final char MAX_LOW_SURROGATE = '\\uDFFF'
  static final char MIN_SURROGATE = MIN_HIGH_SURROGATE
  static final char MAX_SURROGATE = MAX_LOW_SURROGATE
  static final int MIN_SUPPLEMENTARY_CODE_POINT = 0x010000
  static final int MIN_CODE_POINT = 0x000000
  static final int MAX_CODE_POINT = 0X10FFFF
  Optional<DynamicConstantDesc<Character>> describeConstable()
  deprecated new(char value)
  static Character valueOf(char c)
  char charValue()
  int hashCode()
  static int hashCode(char value)
  boolean equals(Object obj)
  String toString()
  static String toString(char c)
  static String toString(int codePoint)
  static boolean isValidCodePoint(int codePoint)
  static boolean isBmpCodePoint(int codePoint)
  static boolean isSupplementaryCodePoint(int codePoint)
  static boolean isHighSurrogate(char ch)
  static boolean isLowSurrogate(char ch)
  static boolean isSurrogate(char ch)
  static boolean isSurrogatePair(char high, char low)
  static int charCount(int codePoint)
  static int toCodePoint(char high, char low)
  static int codePointAt(CharSequence seq, int index)
  static int codePointAt(char[] a, int index)
  static int codePointAt(char[] a, int index, int limit)
  static int codePointBefore(CharSequence seq, int index)
  static int codePointBefore(char[] a, int index)
  static int codePointBefore(char[] a, int index, int start)
  static char highSurrogate(int codePoint)
  static char lowSurrogate(int codePoint)
  static int toChars(int codePoint, char[] dst, int dstIndex)
  static char[] toChars(int codePoint)
  static int codePointCount(CharSequence seq, int beginIndex, int endIndex)
  static int codePointCount(char[] a, int offset, int count)
  static int offsetByCodePoints(CharSequence seq, int index, int codePointOffset)
  static int offsetByCodePoints(char[] a, int start, int count, int index, int codePointOffset)
  static boolean isLowerCase(char ch)
  static boolean isLowerCase(int codePoint)
  static boolean isUpperCase(char ch)
  static boolean isUpperCase(int codePoint)
  static boolean isTitleCase(char ch)
  static boolean isTitleCase(int codePoint)
  static boolean isDigit(char ch)
  static boolean isDigit(int codePoint)
  static boolean isDefined(char ch)
  static boolean isDefined(int codePoint)
  static boolean isLetter(char ch)
  static boolean isLetter(int codePoint)
  static boolean isLetterOrDigit(char ch)
  static boolean isLetterOrDigit(int codePoint)
  deprecated static boolean isJavaLetter(char ch)
  deprecated static boolean isJavaLetterOrDigit(char ch)
  static boolean isAlphabetic(int codePoint)
  static boolean isIdeographic(int codePoint)
  static boolean isJavaIdentifierStart(char ch)
  static boolean isJavaIdentifierStart(int codePoint)
  static boolean isJavaIdentifierPart(char ch)
  static boolean isJavaIdentifierPart(int codePoint)
  static boolean isUnicodeIdentifierStart(char ch)
  static boolean isUnicodeIdentifierStart(int codePoint)
  static boolean isUnicodeIdentifierPart(char ch)
  static boolean isUnicodeIdentifierPart(int codePoint)
  static boolean isIdentifierIgnorable(char ch)
  static boolean isIdentifierIgnorable(int codePoint)
  static boolean isEmoji(int codePoint)
  static boolean isEmojiPresentation(int codePoint)
  static boolean isEmojiModifier(int codePoint)
  static boolean isEmojiModifierBase(int codePoint)
  static boolean isEmojiComponent(int codePoint)
  static boolean isExtendedPictographic(int codePoint)
  static char toLowerCase(char ch)
  static int toLowerCase(int codePoint)
  static char toUpperCase(char ch)
  static int toUpperCase(int codePoint)
  static char toTitleCase(char ch)
  static int toTitleCase(int codePoint)
  static int digit(char ch, int radix)
  static int digit(int codePoint, int radix)
  static int getNumericValue(char ch)
  static int getNumericValue(int codePoint)
  deprecated static boolean isSpace(char ch)
  static boolean isSpaceChar(char ch)
  static boolean isSpaceChar(int codePoint)
  static boolean isWhitespace(char ch)
  static boolean isWhitespace(int codePoint)
  static boolean isISOControl(char ch)
  static boolean isISOControl(int codePoint)
  static int getType(char ch)
  static int getType(int codePoint)
  static char forDigit(int digit, int radix)
  static byte getDirectionality(char ch)
  static byte getDirectionality(int codePoint)
  static boolean isMirrored(char ch)
  static boolean isMirrored(int codePoint)
  int compareTo(Character anotherCharacter)
  static int compare(char x, char y)
  static final int SIZE = 16
  static final int BYTES = SIZE / Byte.SIZE
  static char reverseBytes(char ch)
  static String getName(int codePoint)
  static int codePointOf(String name)
class java.lang.Character.Subset
  protected new(String name)
  final boolean equals(Object obj)
  final int hashCode()
  final String toString()
final class java.lang.Character.UnicodeBlock extends Subset
  static final UnicodeBlock BASIC_LATIN
  static final UnicodeBlock LATIN_1_SUPPLEMENT
  static final UnicodeBlock LATIN_EXTENDED_A
  static final UnicodeBlock LATIN_EXTENDED_B
  static final UnicodeBlock IPA_EXTENSIONS
  static final UnicodeBlock SPACING_MODIFIER_LETTERS
  static final UnicodeBlock COMBINING_DIACRITICAL_MARKS
  static final UnicodeBlock GREEK
  static final UnicodeBlock CYRILLIC
  static final UnicodeBlock ARMENIAN
  static final UnicodeBlock HEBREW
  static final UnicodeBlock ARABIC
  static final UnicodeBlock DEVANAGARI
  static final UnicodeBlock BENGALI
  static final UnicodeBlock GURMUKHI
  static final UnicodeBlock GUJARATI
  static final UnicodeBlock ORIYA
  static final UnicodeBlock TAMIL
  static final UnicodeBlock TELUGU
  static final UnicodeBlock KANNADA
  static final UnicodeBlock MALAYALAM
  static final UnicodeBlock THAI
  static final UnicodeBlock LAO
  static final UnicodeBlock TIBETAN
  static final UnicodeBlock GEORGIAN
  static final UnicodeBlock HANGUL_JAMO
  static final UnicodeBlock LATIN_EXTENDED_ADDITIONAL
  static final UnicodeBlock GREEK_EXTENDED
  static final UnicodeBlock GENERAL_PUNCTUATION
  static final UnicodeBlock SUPERSCRIPTS_AND_SUBSCRIPTS
  static final UnicodeBlock CURRENCY_SYMBOLS
  static final UnicodeBlock COMBINING_MARKS_FOR_SYMBOLS
  static final UnicodeBlock LETTERLIKE_SYMBOLS
  static final UnicodeBlock NUMBER_FORMS
  static final UnicodeBlock ARROWS
  static final UnicodeBlock MATHEMATICAL_OPERATORS
  static final UnicodeBlock MISCELLANEOUS_TECHNICAL
  static final UnicodeBlock CONTROL_PICTURES
  static final UnicodeBlock OPTICAL_CHARACTER_RECOGNITION
  static final UnicodeBlock ENCLOSED_ALPHANUMERICS
  static final UnicodeBlock BOX_DRAWING
  static final UnicodeBlock BLOCK_ELEMENTS
  static final UnicodeBlock GEOMETRIC_SHAPES
  static final UnicodeBlock MISCELLANEOUS_SYMBOLS
  static final UnicodeBlock DINGBATS
  static final UnicodeBlock CJK_SYMBOLS_AND_PUNCTUATION
  static final UnicodeBlock HIRAGANA
  static final UnicodeBlock KATAKANA
  static final UnicodeBlock BOPOMOFO
  static final UnicodeBlock HANGUL_COMPATIBILITY_JAMO
  static final UnicodeBlock KANBUN
  static final UnicodeBlock ENCLOSED_CJK_LETTERS_AND_MONTHS
  static final UnicodeBlock CJK_COMPATIBILITY
  static final UnicodeBlock CJK_UNIFIED_IDEOGRAPHS
  static final UnicodeBlock HANGUL_SYLLABLES
  static final UnicodeBlock PRIVATE_USE_AREA
  static final UnicodeBlock CJK_COMPATIBILITY_IDEOGRAPHS
  static final UnicodeBlock ALPHABETIC_PRESENTATION_FORMS
  static final UnicodeBlock ARABIC_PRESENTATION_FORMS_A
  static final UnicodeBlock COMBINING_HALF_MARKS
  static final UnicodeBlock CJK_COMPATIBILITY_FORMS
  static final UnicodeBlock SMALL_FORM_VARIANTS
  static final UnicodeBlock ARABIC_PRESENTATION_FORMS_B
  static final UnicodeBlock HALFWIDTH_AND_FULLWIDTH_FORMS
  static final UnicodeBlock SPECIALS
  deprecated static final UnicodeBlock SURROGATES_AREA
  static final UnicodeBlock SYRIAC
  static final UnicodeBlock THAANA
  static final UnicodeBlock SINHALA
  static final UnicodeBlock MYANMAR
  static final UnicodeBlock ETHIOPIC
  static final UnicodeBlock CHEROKEE
  static final UnicodeBlock UNIFIED_CANADIAN_ABORIGINAL_SYLLABICS
  static final UnicodeBlock OGHAM
  static final UnicodeBlock RUNIC
  static final UnicodeBlock KHMER
  static final UnicodeBlock MONGOLIAN
  static final UnicodeBlock BRAILLE_PATTERNS
  static final UnicodeBlock CJK_RADICALS_SUPPLEMENT
  static final UnicodeBlock KANGXI_RADICALS
  static final UnicodeBlock IDEOGRAPHIC_DESCRIPTION_CHARACTERS
  static final UnicodeBlock BOPOMOFO_EXTENDED
  static final UnicodeBlock CJK_UNIFIED_IDEOGRAPHS_EXTENSION_A
  static final UnicodeBlock YI_SYLLABLES
  static final UnicodeBlock YI_RADICALS
  static final UnicodeBlock CYRILLIC_SUPPLEMENTARY
  static final UnicodeBlock TAGALOG
  static final UnicodeBlock HANUNOO
  static final UnicodeBlock BUHID
  static final UnicodeBlock TAGBANWA
  static final UnicodeBlock LIMBU
  static final UnicodeBlock TAI_LE
  static final UnicodeBlock KHMER_SYMBOLS
  static final UnicodeBlock PHONETIC_EXTENSIONS
  static final UnicodeBlock MISCELLANEOUS_MATHEMATICAL_SYMBOLS_A
  static final UnicodeBlock SUPPLEMENTAL_ARROWS_A
  static final UnicodeBlock SUPPLEMENTAL_ARROWS_B
  static final UnicodeBlock MISCELLANEOUS_MATHEMATICAL_SYMBOLS_B
  static final UnicodeBlock SUPPLEMENTAL_MATHEMATICAL_OPERATORS
  static final UnicodeBlock MISCELLANEOUS_SYMBOLS_AND_ARROWS
  static final UnicodeBlock KATAKANA_PHONETIC_EXTENSIONS
  static final UnicodeBlock YIJING_HEXAGRAM_SYMBOLS
  static final UnicodeBlock VARIATION_SELECTORS
  static final UnicodeBlock LINEAR_B_SYLLABARY
  static final UnicodeBlock LINEAR_B_IDEOGRAMS
  static final UnicodeBlock AEGEAN_NUMBERS
  static final UnicodeBlock OLD_ITALIC
  static final UnicodeBlock GOTHIC
  static final UnicodeBlock UGARITIC
  static final UnicodeBlock DESERET
  static final UnicodeBlock SHAVIAN
  static final UnicodeBlock OSMANYA
  static final UnicodeBlock CYPRIOT_SYLLABARY
  static final UnicodeBlock BYZANTINE_MUSICAL_SYMBOLS
  static final UnicodeBlock MUSICAL_SYMBOLS
  static final UnicodeBlock TAI_XUAN_JING_SYMBOLS
  static final UnicodeBlock MATHEMATICAL_ALPHANUMERIC_SYMBOLS
  static final UnicodeBlock CJK_UNIFIED_IDEOGRAPHS_EXTENSION_B
  static final UnicodeBlock CJK_COMPATIBILITY_IDEOGRAPHS_SUPPLEMENT
  static final UnicodeBlock TAGS
  static final UnicodeBlock VARIATION_SELECTORS_SUPPLEMENT
  static final UnicodeBlock SUPPLEMENTARY_PRIVATE_USE_AREA_A
  static final UnicodeBlock SUPPLEMENTARY_PRIVATE_USE_AREA_B
  static final UnicodeBlock HIGH_SURROGATES
  static final UnicodeBlock HIGH_PRIVATE_USE_SURROGATES
  static final UnicodeBlock LOW_SURROGATES
  static final UnicodeBlock ARABIC_SUPPLEMENT
  static final UnicodeBlock NKO
  static final UnicodeBlock SAMARITAN
  static final UnicodeBlock MANDAIC
  static final UnicodeBlock ETHIOPIC_SUPPLEMENT
  static final UnicodeBlock UNIFIED_CANADIAN_ABORIGINAL_SYLLABICS_EXTENDED
  static final UnicodeBlock NEW_TAI_LUE
  static final UnicodeBlock BUGINESE
  static final UnicodeBlock TAI_THAM
  static final UnicodeBlock BALINESE
  static final UnicodeBlock SUNDANESE
  static final UnicodeBlock BATAK
  static final UnicodeBlock LEPCHA
  static final UnicodeBlock OL_CHIKI
  static final UnicodeBlock VEDIC_EXTENSIONS
  static final UnicodeBlock PHONETIC_EXTENSIONS_SUPPLEMENT
  static final UnicodeBlock COMBINING_DIACRITICAL_MARKS_SUPPLEMENT
  static final UnicodeBlock GLAGOLITIC
  static final UnicodeBlock LATIN_EXTENDED_C
  static final UnicodeBlock COPTIC
  static final UnicodeBlock GEORGIAN_SUPPLEMENT
  static final UnicodeBlock TIFINAGH
  static final UnicodeBlock ETHIOPIC_EXTENDED
  static final UnicodeBlock CYRILLIC_EXTENDED_A
  static final UnicodeBlock SUPPLEMENTAL_PUNCTUATION
  static final UnicodeBlock CJK_STROKES
  static final UnicodeBlock LISU
  static final UnicodeBlock VAI
  static final UnicodeBlock CYRILLIC_EXTENDED_B
  static final UnicodeBlock BAMUM
  static final UnicodeBlock MODIFIER_TONE_LETTERS
  static final UnicodeBlock LATIN_EXTENDED_D
  static final UnicodeBlock SYLOTI_NAGRI
  static final UnicodeBlock COMMON_INDIC_NUMBER_FORMS
  static final UnicodeBlock PHAGS_PA
  static final UnicodeBlock SAURASHTRA
  static final UnicodeBlock DEVANAGARI_EXTENDED
  static final UnicodeBlock KAYAH_LI
  static final UnicodeBlock REJANG
  static final UnicodeBlock HANGUL_JAMO_EXTENDED_A
  static final UnicodeBlock JAVANESE
  static final UnicodeBlock CHAM
  static final UnicodeBlock MYANMAR_EXTENDED_A
  static final UnicodeBlock TAI_VIET
  static final UnicodeBlock ETHIOPIC_EXTENDED_A
  static final UnicodeBlock MEETEI_MAYEK
  static final UnicodeBlock HANGUL_JAMO_EXTENDED_B
  static final UnicodeBlock VERTICAL_FORMS
  static final UnicodeBlock ANCIENT_GREEK_NUMBERS
  static final UnicodeBlock ANCIENT_SYMBOLS
  static final UnicodeBlock PHAISTOS_DISC
  static final UnicodeBlock LYCIAN
  static final UnicodeBlock CARIAN
  static final UnicodeBlock OLD_PERSIAN
  static final UnicodeBlock IMPERIAL_ARAMAIC
  static final UnicodeBlock PHOENICIAN
  static final UnicodeBlock LYDIAN
  static final UnicodeBlock KHAROSHTHI
  static final UnicodeBlock OLD_SOUTH_ARABIAN
  static final UnicodeBlock AVESTAN
  static final UnicodeBlock INSCRIPTIONAL_PARTHIAN
  static final UnicodeBlock INSCRIPTIONAL_PAHLAVI
  static final UnicodeBlock OLD_TURKIC
  static final UnicodeBlock RUMI_NUMERAL_SYMBOLS
  static final UnicodeBlock BRAHMI
  static final UnicodeBlock KAITHI
  static final UnicodeBlock CUNEIFORM
  static final UnicodeBlock CUNEIFORM_NUMBERS_AND_PUNCTUATION
  static final UnicodeBlock EGYPTIAN_HIEROGLYPHS
  static final UnicodeBlock BAMUM_SUPPLEMENT
  static final UnicodeBlock KANA_SUPPLEMENT
  static final UnicodeBlock ANCIENT_GREEK_MUSICAL_NOTATION
  static final UnicodeBlock COUNTING_ROD_NUMERALS
  static final UnicodeBlock MAHJONG_TILES
  static final UnicodeBlock DOMINO_TILES
  static final UnicodeBlock PLAYING_CARDS
  static final UnicodeBlock ENCLOSED_ALPHANUMERIC_SUPPLEMENT
  static final UnicodeBlock ENCLOSED_IDEOGRAPHIC_SUPPLEMENT
  static final UnicodeBlock MISCELLANEOUS_SYMBOLS_AND_PICTOGRAPHS
  static final UnicodeBlock EMOTICONS
  static final UnicodeBlock TRANSPORT_AND_MAP_SYMBOLS
  static final UnicodeBlock ALCHEMICAL_SYMBOLS
  static final UnicodeBlock CJK_UNIFIED_IDEOGRAPHS_EXTENSION_C
  static final UnicodeBlock CJK_UNIFIED_IDEOGRAPHS_EXTENSION_D
  static final UnicodeBlock ARABIC_EXTENDED_A
  static final UnicodeBlock SUNDANESE_SUPPLEMENT
  static final UnicodeBlock MEETEI_MAYEK_EXTENSIONS
  static final UnicodeBlock MEROITIC_HIEROGLYPHS
  static final UnicodeBlock MEROITIC_CURSIVE
  static final UnicodeBlock SORA_SOMPENG
  static final UnicodeBlock CHAKMA
  static final UnicodeBlock SHARADA
  static final UnicodeBlock TAKRI
  static final UnicodeBlock MIAO
  static final UnicodeBlock ARABIC_MATHEMATICAL_ALPHABETIC_SYMBOLS
  static final UnicodeBlock COMBINING_DIACRITICAL_MARKS_EXTENDED
  static final UnicodeBlock MYANMAR_EXTENDED_B
  static final UnicodeBlock LATIN_EXTENDED_E
  static final UnicodeBlock COPTIC_EPACT_NUMBERS
  static final UnicodeBlock OLD_PERMIC
  static final UnicodeBlock ELBASAN
  static final UnicodeBlock CAUCASIAN_ALBANIAN
  static final UnicodeBlock LINEAR_A
  static final UnicodeBlock PALMYRENE
  static final UnicodeBlock NABATAEAN
  static final UnicodeBlock OLD_NORTH_ARABIAN
  static final UnicodeBlock MANICHAEAN
  static final UnicodeBlock PSALTER_PAHLAVI
  static final UnicodeBlock MAHAJANI
  static final UnicodeBlock SINHALA_ARCHAIC_NUMBERS
  static final UnicodeBlock KHOJKI
  static final UnicodeBlock KHUDAWADI
  static final UnicodeBlock GRANTHA
  static final UnicodeBlock TIRHUTA
  static final UnicodeBlock SIDDHAM
  static final UnicodeBlock MODI
  static final UnicodeBlock WARANG_CITI
  static final UnicodeBlock PAU_CIN_HAU
  static final UnicodeBlock MRO
  static final UnicodeBlock BASSA_VAH
  static final UnicodeBlock PAHAWH_HMONG
  static final UnicodeBlock DUPLOYAN
  static final UnicodeBlock SHORTHAND_FORMAT_CONTROLS
  static final UnicodeBlock MENDE_KIKAKUI
  static final UnicodeBlock ORNAMENTAL_DINGBATS
  static final UnicodeBlock GEOMETRIC_SHAPES_EXTENDED
  static final UnicodeBlock SUPPLEMENTAL_ARROWS_C
  static final UnicodeBlock CHEROKEE_SUPPLEMENT
  static final UnicodeBlock HATRAN
  static final UnicodeBlock OLD_HUNGARIAN
  static final UnicodeBlock MULTANI
  static final UnicodeBlock AHOM
  static final UnicodeBlock EARLY_DYNASTIC_CUNEIFORM
  static final UnicodeBlock ANATOLIAN_HIEROGLYPHS
  static final UnicodeBlock SUTTON_SIGNWRITING
  static final UnicodeBlock SUPPLEMENTAL_SYMBOLS_AND_PICTOGRAPHS
  static final UnicodeBlock CJK_UNIFIED_IDEOGRAPHS_EXTENSION_E
  static final UnicodeBlock SYRIAC_SUPPLEMENT
  static final UnicodeBlock CYRILLIC_EXTENDED_C
  static final UnicodeBlock OSAGE
  static final UnicodeBlock NEWA
  static final UnicodeBlock MONGOLIAN_SUPPLEMENT
  static final UnicodeBlock MARCHEN
  static final UnicodeBlock IDEOGRAPHIC_SYMBOLS_AND_PUNCTUATION
  static final UnicodeBlock TANGUT
  static final UnicodeBlock TANGUT_COMPONENTS
  static final UnicodeBlock KANA_EXTENDED_A
  static final UnicodeBlock GLAGOLITIC_SUPPLEMENT
  static final UnicodeBlock ADLAM
  static final UnicodeBlock MASARAM_GONDI
  static final UnicodeBlock ZANABAZAR_SQUARE
  static final UnicodeBlock NUSHU
  static final UnicodeBlock SOYOMBO
  static final UnicodeBlock BHAIKSUKI
  static final UnicodeBlock CJK_UNIFIED_IDEOGRAPHS_EXTENSION_F
  static final UnicodeBlock GEORGIAN_EXTENDED
  static final UnicodeBlock HANIFI_ROHINGYA
  static final UnicodeBlock OLD_SOGDIAN
  static final UnicodeBlock SOGDIAN
  static final UnicodeBlock DOGRA
  static final UnicodeBlock GUNJALA_GONDI
  static final UnicodeBlock MAKASAR
  static final UnicodeBlock MEDEFAIDRIN
  static final UnicodeBlock MAYAN_NUMERALS
  static final UnicodeBlock INDIC_SIYAQ_NUMBERS
  static final UnicodeBlock CHESS_SYMBOLS
  static final UnicodeBlock ELYMAIC
  static final UnicodeBlock NANDINAGARI
  static final UnicodeBlock TAMIL_SUPPLEMENT
  static final UnicodeBlock EGYPTIAN_HIEROGLYPH_FORMAT_CONTROLS
  static final UnicodeBlock SMALL_KANA_EXTENSION
  static final UnicodeBlock NYIAKENG_PUACHUE_HMONG
  static final UnicodeBlock WANCHO
  static final UnicodeBlock OTTOMAN_SIYAQ_NUMBERS
  static final UnicodeBlock SYMBOLS_AND_PICTOGRAPHS_EXTENDED_A
  static final UnicodeBlock YEZIDI
  static final UnicodeBlock CHORASMIAN
  static final UnicodeBlock DIVES_AKURU
  static final UnicodeBlock LISU_SUPPLEMENT
  static final UnicodeBlock KHITAN_SMALL_SCRIPT
  static final UnicodeBlock TANGUT_SUPPLEMENT
  static final UnicodeBlock SYMBOLS_FOR_LEGACY_COMPUTING
  static final UnicodeBlock CJK_UNIFIED_IDEOGRAPHS_EXTENSION_G
  static final UnicodeBlock ARABIC_EXTENDED_B
  static final UnicodeBlock VITHKUQI
  static final UnicodeBlock LATIN_EXTENDED_F
  static final UnicodeBlock OLD_UYGHUR
  static final UnicodeBlock UNIFIED_CANADIAN_ABORIGINAL_SYLLABICS_EXTENDED_A
  static final UnicodeBlock CYPRO_MINOAN
  static final UnicodeBlock TANGSA
  static final UnicodeBlock KANA_EXTENDED_B
  static final UnicodeBlock ZNAMENNY_MUSICAL_NOTATION
  static final UnicodeBlock LATIN_EXTENDED_G
  static final UnicodeBlock TOTO
  static final UnicodeBlock ETHIOPIC_EXTENDED_B
  static final UnicodeBlock ARABIC_EXTENDED_C
  static final UnicodeBlock DEVANAGARI_EXTENDED_A
  static final UnicodeBlock KAWI
  static final UnicodeBlock KAKTOVIK_NUMERALS
  static final UnicodeBlock CYRILLIC_EXTENDED_D
  static final UnicodeBlock NAG_MUNDARI
  static final UnicodeBlock CJK_UNIFIED_IDEOGRAPHS_EXTENSION_H
  static UnicodeBlock of(char c)
  static UnicodeBlock of(int codePoint)
  static final UnicodeBlock forName(String blockName)
enum java.lang.Character.UnicodeScript
  COMMON
  LATIN
  GREEK
  CYRILLIC
  ARMENIAN
  HEBREW
  ARABIC
  SYRIAC
  THAANA
  DEVANAGARI
  BENGALI
  GURMUKHI
  GUJARATI
  ORIYA
  TAMIL
  TELUGU
  KANNADA
  MALAYALAM
  SINHALA
  THAI
  LAO
  TIBETAN
  MYANMAR
  GEORGIAN
  HANGUL
  ETHIOPIC
  CHEROKEE
  CANADIAN_ABORIGINAL
  OGHAM
  RUNIC
  KHMER
  MONGOLIAN
  HIRAGANA
  KATAKANA
  BOPOMOFO
  HAN
  YI
  OLD_ITALIC
  GOTHIC
  DESERET
  INHERITED
  TAGALOG
  HANUNOO
  BUHID
  TAGBANWA
  LIMBU
  TAI_LE
  LINEAR_B
  UGARITIC
  SHAVIAN
  OSMANYA
  CYPRIOT
  BRAILLE
  BUGINESE
  COPTIC
  NEW_TAI_LUE
  GLAGOLITIC
  TIFINAGH
  SYLOTI_NAGRI
  OLD_PERSIAN
  KHAROSHTHI
  BALINESE
  CUNEIFORM
  PHOENICIAN
  PHAGS_PA
  NKO
  SUNDANESE
  BATAK
  LEPCHA
  OL_CHIKI
  VAI
  SAURASHTRA
  KAYAH_LI
  REJANG
  LYCIAN
  CARIAN
  LYDIAN
  CHAM
  TAI_THAM
  TAI_VIET
  AVESTAN
  EGYPTIAN_HIEROGLYPHS
  SAMARITAN
  MANDAIC
  LISU
  BAMUM
  JAVANESE
  MEETEI_MAYEK
  IMPERIAL_ARAMAIC
  OLD_SOUTH_ARABIAN
  INSCRIPTIONAL_PARTHIAN
  INSCRIPTIONAL_PAHLAVI
  OLD_TURKIC
  BRAHMI
  KAITHI
  MEROITIC_HIEROGLYPHS
  MEROITIC_CURSIVE
  SORA_SOMPENG
  CHAKMA
  SHARADA
  TAKRI
  MIAO
  CAUCASIAN_ALBANIAN
  BASSA_VAH
  DUPLOYAN
  ELBASAN
  GRANTHA
  PAHAWH_HMONG
  KHOJKI
  LINEAR_A
  MAHAJANI
  MANICHAEAN
  MENDE_KIKAKUI
  MODI
  MRO
  OLD_NORTH_ARABIAN
  NABATAEAN
  PALMYRENE
  PAU_CIN_HAU
  OLD_PERMIC
  PSALTER_PAHLAVI
  SIDDHAM
  KHUDAWADI
  TIRHUTA
  WARANG_CITI
  AHOM
  ANATOLIAN_HIEROGLYPHS
  HATRAN
  MULTANI
  OLD_HUNGARIAN
  SIGNWRITING
  ADLAM
  BHAIKSUKI
  MARCHEN
  NEWA
  OSAGE
  TANGUT
  MASARAM_GONDI
  NUSHU
  SOYOMBO
  ZANABAZAR_SQUARE
  HANIFI_ROHINGYA
  OLD_SOGDIAN
  SOGDIAN
  DOGRA
  GUNJALA_GONDI
  MAKASAR
  MEDEFAIDRIN
  ELYMAIC
  NANDINAGARI
  NYIAKENG_PUACHUE_HMONG
  WANCHO
  YEZIDI
  CHORASMIAN
  DIVES_AKURU
  KHITAN_SMALL_SCRIPT
  VITHKUQI
  OLD_UYGHUR
  CYPRO_MINOAN
  TANGSA
  TOTO
  KAWI
  NAG_MUNDARI
  UNKNOWN
  static UnicodeScript of(int codePoint)
  static final UnicodeScript forName(String scriptName)
hidden abstract class java.lang.CharacterData
hidden class java.lang.CharacterData00 extends CharacterData
hidden class java.lang.CharacterData01 extends CharacterData
hidden class java.lang.CharacterData02 extends CharacterData
hidden class java.lang.CharacterData03 extends CharacterData
hidden class java.lang.CharacterData0E extends CharacterData
hidden class java.lang.CharacterDataLatin1 extends CharacterData
hidden class java.lang.CharacterDataPrivateUse extends CharacterData
hidden class java.lang.CharacterDataUndefined extends CharacterData
hidden class java.lang.CharacterName
  static CharacterName getInstance()
  String getName(int cp)
  int getCodePoint(String name)
final class java.lang.Class<T> implements java.io.Serializable, GenericDeclaration, Type, AnnotatedElement, TypeDescriptor.OfField<Class<?>>, Constable
  String toString()
  String toGenericString()
  static Class<?> forName(String className) throws ClassNotFoundException
  static Class<?> forName(String name, boolean initialize, ClassLoader loader) throws ClassNotFoundException
  static Class<?> forName(Module module, String name)
  deprecated T newInstance() throws InstantiationException, IllegalAccessException
  boolean isInstance(Object obj)
  boolean isAssignableFrom(Class<?> cls)
  boolean isInterface()
  boolean isArray()
  boolean isPrimitive()
  boolean isAnnotation()
  boolean isSynthetic()
  String getName()
  ClassLoader getClassLoader()
  Module getModule()
  TypeVariable<Class<T>>[] getTypeParameters()
  Class<? super T> getSuperclass()
  Type getGenericSuperclass()
  Package getPackage()
  String getPackageName()
  Class<?>[] getInterfaces()
  Type[] getGenericInterfaces()
  Class<?> getComponentType()
  int getModifiers()
  Set<AccessFlag> accessFlags()
  Object[] getSigners()
  Method getEnclosingMethod() throws SecurityException
  Constructor<?> getEnclosingConstructor() throws SecurityException
  Class<?> getDeclaringClass() throws SecurityException
  Class<?> getEnclosingClass() throws SecurityException
  String getSimpleName()
  String getTypeName()
  String getCanonicalName()
  boolean isUnnamedClass()
  boolean isAnonymousClass()
  boolean isLocalClass()
  boolean isMemberClass()
  Class<?>[] getClasses()
  Field[] getFields() throws SecurityException
  Method[] getMethods() throws SecurityException
  Constructor<?>[] getConstructors() throws SecurityException
  Field getField(String name) throws NoSuchFieldException, SecurityException
  Method getMethod(String name, Class<?>... parameterTypes) throws NoSuchMethodException, SecurityException
  Constructor<T> getConstructor(Class<?>... parameterTypes) throws NoSuchMethodException, SecurityException
  Class<?>[] getDeclaredClasses() throws SecurityException
  Field[] getDeclaredFields() throws SecurityException
  RecordComponent[] getRecordComponents()
  Method[] getDeclaredMethods() throws SecurityException
  Constructor<?>[] getDeclaredConstructors() throws SecurityException
  Field getDeclaredField(String name) throws NoSuchFieldException, SecurityException
  Method getDeclaredMethod(String name, Class<?>... parameterTypes) throws NoSuchMethodException, SecurityException
  Constructor<T> getDeclaredConstructor(Class<?>... parameterTypes) throws NoSuchMethodException, SecurityException
  InputStream getResourceAsStream(String name)
  URL getResource(String name)
  java.security.ProtectionDomain getProtectionDomain()
  boolean desiredAssertionStatus()
  boolean isEnum()
  boolean isRecord()
  T[] getEnumConstants()
  T cast(Object obj)
  <U> Class<? extends U> asSubclass(Class<U> clazz)
  <A extends Annotation> A getAnnotation(Class<A> annotationClass)
  boolean isAnnotationPresent(Class<? extends Annotation> annotationClass)
  <A extends Annotation> A[] getAnnotationsByType(Class<A> annotationClass)
  Annotation[] getAnnotations()
  <A extends Annotation> A getDeclaredAnnotation(Class<A> annotationClass)
  <A extends Annotation> A[] getDeclaredAnnotationsByType(Class<A> annotationClass)
  Annotation[] getDeclaredAnnotations()
  AnnotatedType getAnnotatedSuperclass()
  AnnotatedType[] getAnnotatedInterfaces()
  Class<?> getNestHost()
  boolean isNestmateOf(Class<?> c)
  Class<?>[] getNestMembers()
  String descriptorString()
  Class<?> componentType()
  Class<?> arrayType()
  Optional<ClassDesc> describeConstable()
  boolean isHidden()
  Class<?>[] getPermittedSubclasses()
  boolean isSealed()
class java.lang.ClassCastException extends RuntimeException
  new()
  new(String s)
class java.lang.ClassCircularityError extends LinkageError
  new()
  new(String s)
class java.lang.ClassFormatError extends LinkageError
  new()
  new(String s)
abstract class java.lang.ClassLoader
  protected new(String name, ClassLoader parent)
  protected new(ClassLoader parent)
  protected new()
  String getName()
  Class<?> loadClass(String name) throws ClassNotFoundException
  protected Class<?> loadClass(String name, boolean resolve) throws ClassNotFoundException
  protected Object getClassLoadingLock(String className)
  protected Class<?> findClass(String name) throws ClassNotFoundException
  protected Class<?> findClass(String moduleName, String name)
  deprecated protected final Class<?> defineClass(byte[] b, int off, int len) throws ClassFormatError
  protected final Class<?> defineClass(String name, byte[] b, int off, int len) throws ClassFormatError
  protected final Class<?> defineClass(String name, byte[] b, int off, int len, ProtectionDomain protectionDomain) throws ClassFormatError
  protected final Class<?> defineClass(String name, java.nio.ByteBuffer b, ProtectionDomain protectionDomain) throws ClassFormatError
  protected final void resolveClass(Class<?> c)
  protected final Class<?> findSystemClass(String name) throws ClassNotFoundException
  protected final Class<?> findLoadedClass(String name)
  protected final void setSigners(Class<?> c, Object[] signers)
  protected URL findResource(String moduleName, String name) throws IOException
  URL getResource(String name)
  Enumeration<URL> getResources(String name) throws IOException
  Stream<URL> resources(String name)
  protected URL findResource(String name)
  protected Enumeration<URL> findResources(String name) throws IOException
  protected static boolean registerAsParallelCapable()
  final boolean isRegisteredAsParallelCapable()
  static URL getSystemResource(String name)
  static Enumeration<URL> getSystemResources(String name) throws IOException
  InputStream getResourceAsStream(String name)
  static InputStream getSystemResourceAsStream(String name)
  final ClassLoader getParent()
  final Module getUnnamedModule()
  static ClassLoader getPlatformClassLoader()
  static ClassLoader getSystemClassLoader()
  protected Package definePackage(String name, String specTitle, String specVersion, String specVendor, String implTitle, String implVersion, String implVendor, URL sealBase)
  final Package getDefinedPackage(String name)
  final Package[] getDefinedPackages()
  deprecated protected Package getPackage(String name)
  protected Package[] getPackages()
  protected String findLibrary(String libname)
  void setDefaultAssertionStatus(boolean enabled)
  void setPackageAssertionStatus(String packageName, boolean enabled)
  void setClassAssertionStatus(String className, boolean enabled)
  void clearAssertionStatus()
hidden final class java.lang.CompoundEnumeration<E> implements Enumeration<E>
  new(Enumeration<E>[] enums)
  boolean hasMoreElements()
  E nextElement()
class java.lang.ClassNotFoundException extends ReflectiveOperationException
  new()
  new(String s)
  new(String s, Throwable ex)
  Throwable getException()
abstract class java.lang.ClassValue<T>
  protected new()
  protected abstract T computeValue(Class<?> type)
  T get(Class<?> type)
  void remove(Class<?> type)
class java.lang.CloneNotSupportedException extends Exception
  new()
  new(String s)
interface java.lang.Cloneable
interface java.lang.Comparable<T>
  abstract int compareTo(T o)
hidden final class java.lang.ConditionalSpecialCasing
annotation java.lang.Deprecated
  abstract String since()
  abstract boolean forRemoval()
final class java.lang.Double extends Number implements Comparable<Double>, Constable, ConstantDesc
  static final double POSITIVE_INFINITY = 1.0 / 0.0
  static final double NEGATIVE_INFINITY = -1.0 / 0.0
  static final double NaN = 0.0d / 0.0
  static final double MAX_VALUE = 0x1.fffffffffffffP+1023
  static final double MIN_NORMAL = 0x1.0p-1022
  static final double MIN_VALUE = 0x0.0000000000001P-1022
  static final int SIZE = 64
  static final int PRECISION = 53
  static final int MAX_EXPONENT = (1 << (SIZE - PRECISION - 1)) - 1
  static final int MIN_EXPONENT = 1 - MAX_EXPONENT
  static final int BYTES = SIZE / Byte.SIZE
  static final Class<Double> TYPE
  static String toString(double d)
  static String toHexString(double d)
  static Double valueOf(String s) throws NumberFormatException
  static Double valueOf(double d)
  static double parseDouble(String s) throws NumberFormatException
  static boolean isNaN(double v)
  static boolean isInfinite(double v)
  static boolean isFinite(double d)
  deprecated new(double value)
  deprecated new(String s) throws NumberFormatException
  boolean isNaN()
  boolean isInfinite()
  String toString()
  byte byteValue()
  short shortValue()
  int intValue()
  long longValue()
  float floatValue()
  double doubleValue()
  int hashCode()
  static int hashCode(double value)
  boolean equals(Object obj)
  static long doubleToLongBits(double value)
  static long doubleToRawLongBits(double value)
  static double longBitsToDouble(long bits)
  int compareTo(Double anotherDouble)
  static int compare(double d1, double d2)
  static double sum(double a, double b)
  static double max(double a, double b)
  static double min(double a, double b)
  Optional<Double> describeConstable()
  Double resolveConstantDesc(MethodHandles.Lookup lookup)
abstract class java.lang.Enum<E extends Enum<E>> implements Constable, Comparable<E>, Serializable
  final String name()
  final int ordinal()
  protected new(String name, int ordinal)
  String toString()
  final boolean equals(Object other)
  final int hashCode()
  protected final Object clone() throws CloneNotSupportedException
  final int compareTo(E o)
  final Class<E> getDeclaringClass()
  final Optional<EnumDesc<E>> describeConstable()
  static <T extends Enum<T>> T valueOf(Class<T> enumClass, String name)
  deprecated protected final void finalize()
final class java.lang.Enum.EnumDesc<E extends Enum<E>> extends DynamicConstantDesc<E>
  static <E extends Enum<E>> EnumDesc<E> of(ClassDesc enumClass, String constantName)
  E resolveConstantDesc(MethodHandles.Lookup lookup) throws ReflectiveOperationException
  String toString()
class java.lang.EnumConstantNotPresentException extends RuntimeException
  new(Class<? extends Enum> enumType, String constantName)
  Class<? extends Enum> enumType()
  String constantName()
class java.lang.Error extends Throwable
  new()
  new(String message)
  new(String message, Throwable cause)
  new(Throwable cause)
  protected new(String message, Throwable cause, boolean enableSuppression, boolean writableStackTrace)
class java.lang.Exception extends Throwable
  new()
  new(String message)
  new(String message, Throwable cause)
  new(Throwable cause)
  protected new(String message, Throwable cause, boolean enableSuppression, boolean writableStackTrace)
class java.lang.ExceptionInInitializerError extends LinkageError
  new()
  new(Throwable thrown)
  new(String s)
  Throwable getException()
hidden final class java.lang.FdLibm
final class java.lang.Float extends Number implements Comparable<Float>, Constable, ConstantDesc
  static final float POSITIVE_INFINITY = 1.0f / 0.0f
  static final float NEGATIVE_INFINITY = -1.0f / 0.0f
  static final float NaN = 0.0f / 0.0f
  static final float MAX_VALUE = 0x1.fffffeP+127f
  static final float MIN_NORMAL = 0x1.0p-126f
  static final float MIN_VALUE = 0x0.000002P-126f
  static final int SIZE = 32
  static final int PRECISION = 24
  static final int MAX_EXPONENT = (1 << (SIZE - PRECISION - 1)) - 1
  static final int MIN_EXPONENT = 1 - MAX_EXPONENT
  static final int BYTES = SIZE / Byte.SIZE
  static final Class<Float> TYPE
  static String toString(float f)
  static String toHexString(float f)
  static Float valueOf(String s) throws NumberFormatException
  static Float valueOf(float f)
  static float parseFloat(String s) throws NumberFormatException
  static boolean isNaN(float v)
  static boolean isInfinite(float v)
  static boolean isFinite(float f)
  deprecated new(float value)
  deprecated new(double value)
  deprecated new(String s) throws NumberFormatException
  boolean isNaN()
  boolean isInfinite()
  String toString()
  byte byteValue()
  short shortValue()
  int intValue()
  long longValue()
  float floatValue()
  double doubleValue()
  int hashCode()
  static int hashCode(float value)
  boolean equals(Object obj)
  static int floatToIntBits(float value)
  static int floatToRawIntBits(float value)
  static float intBitsToFloat(int bits)
  static float float16ToFloat(short floatBinary16)
  static short floatToFloat16(float f)
  int compareTo(Float anotherFloat)
  static int compare(float f1, float f2)
  static float sum(float a, float b)
  static float max(float a, float b)
  static float min(float a, float b)
  Optional<Float> describeConstable()
  Float resolveConstantDesc(MethodHandles.Lookup lookup)
annotation java.lang.FunctionalInterface
class java.lang.IllegalAccessError extends IncompatibleClassChangeError
  new()
  new(String s)
class java.lang.IllegalAccessException extends ReflectiveOperationException
  new()
  new(String s)
class java.lang.IllegalArgumentException extends RuntimeException
  new()
  new(String s)
  new(String message, Throwable cause)
  new(Throwable cause)
class java.lang.IllegalCallerException extends RuntimeException
  new()
  new(String s)
  new(String message, Throwable cause)
  new(Throwable cause)
class java.lang.IllegalMonitorStateException extends RuntimeException
  new()
  new(String s)
class java.lang.IllegalStateException extends RuntimeException
  new()
  new(String s)
  new(String message, Throwable cause)
  new(Throwable cause)
class java.lang.IllegalThreadStateException extends IllegalArgumentException
  new()
  new(String s)
class java.lang.IncompatibleClassChangeError extends LinkageError
  new()
  new(String s)
class java.lang.IndexOutOfBoundsException extends RuntimeException
  new()
  new(String s)
  new(int index)
  new(long index)
class java.lang.InheritableThreadLocal<T> extends ThreadLocal<T>
  new()
  protected T childValue(T parentValue)
class java.lang.InstantiationError extends IncompatibleClassChangeError
  new()
  new(String s)
class java.lang.InstantiationException extends ReflectiveOperationException
  new()
  new(String s)
final class java.lang.Integer extends Number implements Comparable<Integer>, Constable, ConstantDesc
  static final int MIN_VALUE = 0x80000000
  static final int MAX_VALUE = 0x7fffffff
  static final Class<Integer> TYPE
  static String toString(int i, int radix)
  static String toUnsignedString(int i, int radix)
  static String toHexString(int i)
  static String toOctalString(int i)
  static String toBinaryString(int i)
  static String toString(int i)
  static String toUnsignedString(int i)
  static int parseInt(String s, int radix) throws NumberFormatException
  static int parseInt(CharSequence s, int beginIndex, int endIndex, int radix) throws NumberFormatException
  static int parseInt(String s) throws NumberFormatException
  static int parseUnsignedInt(String s, int radix) throws NumberFormatException
  static int parseUnsignedInt(CharSequence s, int beginIndex, int endIndex, int radix) throws NumberFormatException
  static int parseUnsignedInt(String s) throws NumberFormatException
  static Integer valueOf(String s, int radix) throws NumberFormatException
  static Integer valueOf(String s) throws NumberFormatException
  static Integer valueOf(int i)
  deprecated new(int value)
  deprecated new(String s) throws NumberFormatException
  byte byteValue()
  short shortValue()
  int intValue()
  long longValue()
  float floatValue()
  double doubleValue()
  String toString()
  int hashCode()
  static int hashCode(int value)
  boolean equals(Object obj)
  static Integer getInteger(String nm)
  static Integer getInteger(String nm, int val)
  static Integer getInteger(String nm, Integer val)
  static Integer decode(String nm) throws NumberFormatException
  int compareTo(Integer anotherInteger)
  static int compare(int x, int y)
  static int compareUnsigned(int x, int y)
  static long toUnsignedLong(int x)
  static int divideUnsigned(int dividend, int divisor)
  static int remainderUnsigned(int dividend, int divisor)
  static final int SIZE = 32
  static final int BYTES = SIZE / Byte.SIZE
  static int highestOneBit(int i)
  static int lowestOneBit(int i)
  static int numberOfLeadingZeros(int i)
  static int numberOfTrailingZeros(int i)
  static int bitCount(int i)
  static int rotateLeft(int i, int distance)
  static int rotateRight(int i, int distance)
  static int reverse(int i)
  static int compress(int i, int mask)
  static int expand(int i, int mask)
  static int signum(int i)
  static int reverseBytes(int i)
  static int sum(int a, int b)
  static int max(int a, int b)
  static int min(int a, int b)
  Optional<Integer> describeConstable()
  Integer resolveConstantDesc(MethodHandles.Lookup lookup)
class java.lang.InternalError extends VirtualMachineError
  new()
  new(String message)
  new(String message, Throwable cause)
  new(Throwable cause)
class java.lang.InterruptedException extends Exception
  new()
  new(String s)
interface java.lang.Iterable<T>
  abstract Iterator<T> iterator()
  default void forEach(Consumer<? super T> action)
  default Spliterator<T> spliterator()
class java.lang.LayerInstantiationException extends RuntimeException
  new()
  new(String msg)
  new(Throwable cause)
  new(String msg, Throwable cause)
class java.lang.LinkageError extends Error
  new()
  new(String s)
  new(String s, Throwable cause)
hidden interface java.lang.LiveStackFrame extends StackFrame
  abstract Object[] getMonitors()
  abstract Object[] getLocals()
  abstract Object[] getStack()
  static StackWalker getStackWalker()
  static StackWalker getStackWalker(Set<StackWalker.Option> options)
  static StackWalker getStackWalker(Set<StackWalker.Option> options, ContinuationScope contScope)
  static StackWalker getStackWalker(Continuation continuation)
  static StackWalker getStackWalker(Set<StackWalker.Option> options, ContinuationScope contScope, Continuation continuation)
hidden final class java.lang.LiveStackFrameInfo extends StackFrameInfo implements LiveStackFrame
  Object[] getMonitors()
  Object[] getLocals()
  Object[] getStack()
  String toString()
final class java.lang.Long extends Number implements Comparable<Long>, Constable, ConstantDesc
  static final long MIN_VALUE = 0x8000000000000000L
  static final long MAX_VALUE = 0x7fffffffffffffffL
  static final Class<Long> TYPE
  static String toString(long i, int radix)
  static String toUnsignedString(long i, int radix)
  static String toHexString(long i)
  static String toOctalString(long i)
  static String toBinaryString(long i)
  static String toString(long i)
  static String toUnsignedString(long i)
  static long parseLong(String s, int radix) throws NumberFormatException
  static long parseLong(CharSequence s, int beginIndex, int endIndex, int radix) throws NumberFormatException
  static long parseLong(String s) throws NumberFormatException
  static long parseUnsignedLong(String s, int radix) throws NumberFormatException
  static long parseUnsignedLong(CharSequence s, int beginIndex, int endIndex, int radix) throws NumberFormatException
  static long parseUnsignedLong(String s) throws NumberFormatException
  static Long valueOf(String s, int radix) throws NumberFormatException
  static Long valueOf(String s) throws NumberFormatException
  static Long valueOf(long l)
  static Long decode(String nm) throws NumberFormatException
  deprecated new(long value)
  deprecated new(String s) throws NumberFormatException
  byte byteValue()
  short shortValue()
  int intValue()
  long longValue()
  float floatValue()
  double doubleValue()
  String toString()
  int hashCode()
  static int hashCode(long value)
  boolean equals(Object obj)
  static Long getLong(String nm)
  static Long getLong(String nm, long val)
  static Long getLong(String nm, Long val)
  int compareTo(Long anotherLong)
  static int compare(long x, long y)
  static int compareUnsigned(long x, long y)
  static long divideUnsigned(long dividend, long divisor)
  static long remainderUnsigned(long dividend, long divisor)
  static final int SIZE = 64
  static final int BYTES = SIZE / Byte.SIZE
  static long highestOneBit(long i)
  static long lowestOneBit(long i)
  static int numberOfLeadingZeros(long i)
  static int numberOfTrailingZeros(long i)
  static int bitCount(long i)
  static long rotateLeft(long i, int distance)
  static long rotateRight(long i, int distance)
  static long reverse(long i)
  static long compress(long i, long mask)
  static long expand(long i, long mask)
  static int signum(long i)
  static long reverseBytes(long i)
  static long sum(long a, long b)
  static long max(long a, long b)
  static long min(long a, long b)
  Optional<Long> describeConstable()
  Long resolveConstantDesc(MethodHandles.Lookup lookup)
final class java.lang.MatchException extends RuntimeException
  new(String message, Throwable cause)
final class java.lang.Math
  static final double E = 2.718281828459045
  static final double PI = 3.141592653589793
  static final double TAU = 2.0 * PI
  static double sin(double a)
  static double cos(double a)
  static double tan(double a)
  static double asin(double a)
  static double acos(double a)
  static double atan(double a)
  static double toRadians(double angdeg)
  static double toDegrees(double angrad)
  static double exp(double a)
  static double log(double a)
  static double log10(double a)
  static double sqrt(double a)
  static double cbrt(double a)
  static double IEEEremainder(double f1, double f2)
  static double ceil(double a)
  static double floor(double a)
  static double rint(double a)
  static double atan2(double y, double x)
  static double pow(double a, double b)
  static int round(float a)
  static long round(double a)
  static double random()
  static int addExact(int x, int y)
  static long addExact(long x, long y)
  static int subtractExact(int x, int y)
  static long subtractExact(long x, long y)
  static int multiplyExact(int x, int y)
  static long multiplyExact(long x, int y)
  static long multiplyExact(long x, long y)
  static int divideExact(int x, int y)
  static long divideExact(long x, long y)
  static int floorDivExact(int x, int y)
  static long floorDivExact(long x, long y)
  static int ceilDivExact(int x, int y)
  static long ceilDivExact(long x, long y)
  static int incrementExact(int a)
  static long incrementExact(long a)
  static int decrementExact(int a)
  static long decrementExact(long a)
  static int negateExact(int a)
  static long negateExact(long a)
  static int toIntExact(long value)
  static long multiplyFull(int x, int y)
  static long multiplyHigh(long x, long y)
  static long unsignedMultiplyHigh(long x, long y)
  static int floorDiv(int x, int y)
  static long floorDiv(long x, int y)
  static long floorDiv(long x, long y)
  static int floorMod(int x, int y)
  static int floorMod(long x, int y)
  static long floorMod(long x, long y)
  static int ceilDiv(int x, int y)
  static long ceilDiv(long x, int y)
  static long ceilDiv(long x, long y)
  static int ceilMod(int x, int y)
  static int ceilMod(long x, int y)
  static long ceilMod(long x, long y)
  static int abs(int a)
  static int absExact(int a)
  static long abs(long a)
  static long absExact(long a)
  static float abs(float a)
  static double abs(double a)
  static int max(int a, int b)
  static long max(long a, long b)
  static float max(float a, float b)
  static double max(double a, double b)
  static int min(int a, int b)
  static long min(long a, long b)
  static float min(float a, float b)
  static double min(double a, double b)
  static int clamp(long value, int min, int max)
  static long clamp(long value, long min, long max)
  static double clamp(double value, double min, double max)
  static float clamp(float value, float min, float max)
  static double fma(double a, double b, double c)
  static float fma(float a, float b, float c)
  static double ulp(double d)
  static float ulp(float f)
  static double signum(double d)
  static float signum(float f)
  static double sinh(double x)
  static double cosh(double x)
  static double tanh(double x)
  static double hypot(double x, double y)
  static double expm1(double x)
  static double log1p(double x)
  static double copySign(double magnitude, double sign)
  static float copySign(float magnitude, float sign)
  static int getExponent(float f)
  static int getExponent(double d)
  static double nextAfter(double start, double direction)
  static float nextAfter(float start, double direction)
  static double nextUp(double d)
  static float nextUp(float f)
  static double nextDown(double d)
  static float nextDown(float f)
  static double scalb(double d, int scaleFactor)
  static float scalb(float f, int scaleFactor)
final class java.lang.Module implements AnnotatedElement
  boolean isNamed()
  String getName()
  ClassLoader getClassLoader()
  ModuleDescriptor getDescriptor()
  ModuleLayer getLayer()
  boolean isNativeAccessEnabled()
  boolean canRead(Module other)
  Module addReads(Module other)
  boolean isExported(String pn, Module other)
  boolean isOpen(String pn, Module other)
  boolean isExported(String pn)
  boolean isOpen(String pn)
  Module addExports(String pn, Module other)
  Module addOpens(String pn, Module other)
  Module addUses(Class<?> service)
  boolean canUse(Class<?> service)
  Set<String> getPackages()
  <T extends Annotation> T getAnnotation(Class<T> annotationClass)
  Annotation[] getAnnotations()
  Annotation[] getDeclaredAnnotations()
  InputStream getResourceAsStream(String name) throws IOException
  String toString()
final class java.lang.ModuleLayer
  ModuleLayer defineModulesWithOneLoader(Configuration cf, ClassLoader parentLoader)
  ModuleLayer defineModulesWithManyLoaders(Configuration cf, ClassLoader parentLoader)
  ModuleLayer defineModules(Configuration cf, Function<String, ClassLoader> clf)
  static Controller defineModulesWithOneLoader(Configuration cf, List<ModuleLayer> parentLayers, ClassLoader parentLoader)
  static Controller defineModulesWithManyLoaders(Configuration cf, List<ModuleLayer> parentLayers, ClassLoader parentLoader)
  static Controller defineModules(Configuration cf, List<ModuleLayer> parentLayers, Function<String, ClassLoader> clf)
  Configuration configuration()
  List<ModuleLayer> parents()
  Set<Module> modules()
  Optional<Module> findModule(String name)
  ClassLoader findLoader(String name)
  String toString()
  static ModuleLayer empty()
  static ModuleLayer boot()
final class java.lang.ModuleLayer.Controller
  ModuleLayer layer()
  Controller addReads(Module source, Module target)
  Controller addExports(Module source, String pn, Module target)
  Controller addOpens(Module source, String pn, Module target)
  Controller enableNativeAccess(Module target)
hidden class java.lang.NamedPackage
class java.lang.NegativeArraySizeException extends RuntimeException
  new()
  new(String s)
class java.lang.NoClassDefFoundError extends LinkageError
  new()
  new(String s)
class java.lang.NoSuchFieldError extends IncompatibleClassChangeError
  new()
  new(String s)
class java.lang.NoSuchFieldException extends ReflectiveOperationException
  new()
  new(String s)
class java.lang.NoSuchMethodError extends IncompatibleClassChangeError
  new()
  new(String s)
class java.lang.NoSuchMethodException extends ReflectiveOperationException
  new()
  new(String s)
class java.lang.NullPointerException extends RuntimeException
  new()
  new(String s)
  Throwable fillInStackTrace()
  String getMessage()
abstract class java.lang.Number implements java.io.Serializable
  new()
  abstract int intValue()
  abstract long longValue()
  abstract float floatValue()
  abstract double doubleValue()
  byte byteValue()
  short shortValue()
class java.lang.NumberFormatException extends IllegalArgumentException
  new()
  new(String s)
class java.lang.Object
  new()
  final Class<?> getClass()
  int hashCode()
  boolean equals(Object obj)
  protected Object clone() throws CloneNotSupportedException
  String toString()
  final void notify()
  final void notifyAll()
  final void wait() throws InterruptedException
  final void wait(long timeoutMillis) throws InterruptedException
  final void wait(long timeoutMillis, int nanos) throws InterruptedException
  deprecated protected void finalize() throws Throwable
class java.lang.OutOfMemoryError extends VirtualMachineError
  new()
  new(String s)
annotation java.lang.Override
class java.lang.Package extends NamedPackage implements java.lang.reflect.AnnotatedElement
  String getName()
  String getSpecificationTitle()
  String getSpecificationVersion()
  String getSpecificationVendor()
  String getImplementationTitle()
  String getImplementationVersion()
  String getImplementationVendor()
  boolean isSealed()
  boolean isSealed(URL url)
  boolean isCompatibleWith(String desired) throws NumberFormatException
  deprecated static Package getPackage(String name)
  static Package[] getPackages()
  int hashCode()
  String toString()
  <A extends Annotation> A getAnnotation(Class<A> annotationClass)
  boolean isAnnotationPresent(Class<? extends Annotation> annotationClass)
  <A extends Annotation> A[] getAnnotationsByType(Class<A> annotationClass)
  Annotation[] getAnnotations()
  <A extends Annotation> A getDeclaredAnnotation(Class<A> annotationClass)
  <A extends Annotation> A[] getDeclaredAnnotationsByType(Class<A> annotationClass)
  Annotation[] getDeclaredAnnotations()
hidden class java.lang.PinnedThreadPrinter
abstract class java.lang.Process
  new()
  abstract OutputStream getOutputStream()
  abstract InputStream getInputStream()
  abstract InputStream getErrorStream()
  final BufferedReader inputReader()
  final BufferedReader inputReader(Charset charset)
  final BufferedReader errorReader()
  final BufferedReader errorReader(Charset charset)
  final BufferedWriter outputWriter()
  final BufferedWriter outputWriter(Charset charset)
  abstract int waitFor() throws InterruptedException
  boolean waitFor(long timeout, TimeUnit unit) throws InterruptedException
  abstract int exitValue()
  abstract void destroy()
  Process destroyForcibly()
  boolean supportsNormalTermination()
  boolean isAlive()
  long pid()
  CompletableFuture<Process> onExit()
  ProcessHandle toHandle()
  ProcessHandle.Info info()
  Stream<ProcessHandle> children()
  Stream<ProcessHandle> descendants()
final class java.lang.ProcessBuilder
  new(List<String> command)
  new(String... command)
  ProcessBuilder command(List<String> command)
  ProcessBuilder command(String... command)
  List<String> command()
  Map<String, String> environment()
  File directory()
  ProcessBuilder directory(File directory)
  ProcessBuilder redirectInput(Redirect source)
  ProcessBuilder redirectOutput(Redirect destination)
  ProcessBuilder redirectError(Redirect destination)
  ProcessBuilder redirectInput(File file)
  ProcessBuilder redirectOutput(File file)
  ProcessBuilder redirectError(File file)
  Redirect redirectInput()
  Redirect redirectOutput()
  Redirect redirectError()
  ProcessBuilder inheritIO()
  boolean redirectErrorStream()
  ProcessBuilder redirectErrorStream(boolean redirectErrorStream)
  Process start() throws IOException
  static List<Process> startPipeline(List<ProcessBuilder> builders) throws IOException
abstract class java.lang.ProcessBuilder.Redirect
  abstract Type type()
  static final Redirect PIPE
  static final Redirect INHERIT
  static final Redirect DISCARD
  File file()
  static Redirect from(File file)
  static Redirect to(File file)
  static Redirect appendTo(File file)
  boolean equals(Object obj)
  int hashCode()
enum java.lang.ProcessBuilder.Redirect.Type
  PIPE
  INHERIT
  READ
  WRITE
  APPEND
hidden final class java.lang.ProcessEnvironment extends HashMap<String, String>
  String put(String key, String value)
  String get(Object key)
  boolean containsKey(Object key)
  boolean containsValue(Object value)
  String remove(Object key)
  Set<String> keySet()
  Collection<String> values()
  Set<Map.Entry<String, String>> entrySet()
interface java.lang.ProcessHandle extends Comparable<ProcessHandle>
  abstract long pid()
  static Optional<ProcessHandle> of(long pid)
  static ProcessHandle current()
  abstract Optional<ProcessHandle> parent()
  abstract Stream<ProcessHandle> children()
  abstract Stream<ProcessHandle> descendants()
  static Stream<ProcessHandle> allProcesses()
  abstract Info info()
  abstract CompletableFuture<ProcessHandle> onExit()
  abstract boolean supportsNormalTermination()
  abstract boolean destroy()
  abstract boolean destroyForcibly()
  abstract boolean isAlive()
  abstract int hashCode()
  abstract boolean equals(Object other)
  abstract int compareTo(ProcessHandle other)
interface java.lang.ProcessHandle.Info
  abstract Optional<String> command()
  abstract Optional<String> commandLine()
  abstract Optional<String[]> arguments()
  abstract Optional<Instant> startInstant()
  abstract Optional<Duration> totalCpuDuration()
  abstract Optional<String> user()
hidden final class java.lang.ProcessHandleImpl implements ProcessHandle
  CompletableFuture<ProcessHandle> onExit()
  long pid()
  static ProcessHandleImpl current()
  Optional<ProcessHandle> parent()
  boolean destroy()
  boolean destroyForcibly()
  boolean supportsNormalTermination()
  boolean isAlive()
  Stream<ProcessHandle> children()
  Stream<ProcessHandle> descendants()
  ProcessHandle.Info info()
  int compareTo(ProcessHandle other)
  String toString()
  int hashCode()
  boolean equals(Object obj)
hidden final class java.lang.ProcessImpl extends Process
  OutputStream getOutputStream()
  InputStream getInputStream()
  InputStream getErrorStream()
  int exitValue()
  int waitFor() throws InterruptedException
  boolean waitFor(long timeout, TimeUnit unit) throws InterruptedException
  void destroy()
  CompletableFuture<Process> onExit()
  ProcessHandle toHandle()
  boolean supportsNormalTermination()
  Process destroyForcibly()
  long pid()
  boolean isAlive()
  String toString()
hidden final class java.lang.PublicMethods
interface java.lang.Readable
  abstract int read(java.nio.CharBuffer cb) throws IOException
abstract class java.lang.Record
  protected new()
  abstract boolean equals(Object obj)
  abstract int hashCode()
  abstract String toString()
class java.lang.ReflectiveOperationException extends Exception
  new()
  new(String message)
  new(String message, Throwable cause)
  new(Throwable cause)
interface java.lang.Runnable
  abstract void run()
class java.lang.Runtime
  static Runtime getRuntime()
  void exit(int status)
  void addShutdownHook(Thread hook)
  boolean removeShutdownHook(Thread hook)
  void halt(int status)
  deprecated Process exec(String command) throws IOException
  deprecated Process exec(String command, String[] envp) throws IOException
  deprecated Process exec(String command, String[] envp, File dir) throws IOException
  Process exec(String[] cmdarray) throws IOException
  Process exec(String[] cmdarray, String[] envp) throws IOException
  Process exec(String[] cmdarray, String[] envp, File dir) throws IOException
  int availableProcessors()
  long freeMemory()
  long totalMemory()
  long maxMemory()
  void gc()
  deprecated void runFinalization()
  void load(String filename)
  void loadLibrary(String libname)
  static Version version()
final class java.lang.Runtime.Version implements Comparable<Version>
  static Version parse(String s)
  int feature()
  int interim()
  int update()
  int patch()
  deprecated int major()
  deprecated int minor()
  deprecated int security()
  List<Integer> version()
  Optional<String> pre()
  Optional<Integer> build()
  Optional<String> optional()
  int compareTo(Version obj)
  int compareToIgnoreOptional(Version obj)
  String toString()
  boolean equals(Object obj)
  boolean equalsIgnoreOptional(Object obj)
  int hashCode()
class java.lang.RuntimeException extends Exception
  new()
  new(String message)
  new(String message, Throwable cause)
  new(Throwable cause)
  protected new(String message, Throwable cause, boolean enableSuppression, boolean writableStackTrace)
final class java.lang.RuntimePermission extends BasicPermission
  new(String name)
  new(String name, String actions)
annotation java.lang.SafeVarargs
final class java.lang.ScopedValue<T>
  int hashCode()
  static <T> Carrier where(ScopedValue<T> key, T value)
  static <T, R> R callWhere(ScopedValue<T> key, T value, Callable<? extends R> op) throws Exception
  static <T, R> R getWhere(ScopedValue<T> key, T value, Supplier<? extends R> op)
  static <T> void runWhere(ScopedValue<T> key, T value, Runnable op)
  static <T> ScopedValue<T> newInstance()
  T get()
  boolean isBound()
  T orElse(T other)
  <X extends Throwable> T orElseThrow(Supplier<? extends X> exceptionSupplier) throws X
final class java.lang.ScopedValue.Carrier
  <T> Carrier where(ScopedValue<T> key, T value)
  <T> T get(ScopedValue<T> key)
  <R> R call(Callable<? extends R> op) throws Exception
  <R> R get(Supplier<? extends R> op)
  void run(Runnable op)
class java.lang.SecurityException extends RuntimeException
  new()
  new(String s)
  new(String message, Throwable cause)
  new(Throwable cause)
deprecated class java.lang.SecurityManager
  new()
  protected Class<?>[] getClassContext()
  Object getSecurityContext()
  void checkPermission(Permission perm)
  void checkPermission(Permission perm, Object context)
  void checkCreateClassLoader()
  void checkAccess(Thread t)
  void checkAccess(ThreadGroup g)
  void checkExit(int status)
  void checkExec(String cmd)
  void checkLink(String lib)
  void checkRead(FileDescriptor fd)
  void checkRead(String file)
  void checkRead(String file, Object context)
  void checkWrite(FileDescriptor fd)
  void checkWrite(String file)
  void checkDelete(String file)
  void checkConnect(String host, int port)
  void checkConnect(String host, int port, Object context)
  void checkListen(int port)
  void checkAccept(String host, int port)
  void checkMulticast(InetAddress maddr)
  deprecated void checkMulticast(InetAddress maddr, byte ttl)
  void checkPropertiesAccess()
  void checkPropertyAccess(String key)
  void checkPrintJobAccess()
  void checkPackageAccess(String pkg)
  void checkPackageDefinition(String pkg)
  void checkSetFactory()
  void checkSecurityAccess(String target)
  ThreadGroup getThreadGroup()
final class java.lang.Short extends Number implements Comparable<Short>, Constable
  static final short MIN_VALUE = -32768
  static final short MAX_VALUE = 32767
  static final Class<Short> TYPE
  static String toString(short s)
  static short parseShort(String s, int radix) throws NumberFormatException
  static short parseShort(String s) throws NumberFormatException
  static Short valueOf(String s, int radix) throws NumberFormatException
  static Short valueOf(String s) throws NumberFormatException
  Optional<DynamicConstantDesc<Short>> describeConstable()
  static Short valueOf(short s)
  static Short decode(String nm) throws NumberFormatException
  deprecated new(short value)
  deprecated new(String s) throws NumberFormatException
  byte byteValue()
  short shortValue()
  int intValue()
  long longValue()
  float floatValue()
  double doubleValue()
  String toString()
  int hashCode()
  static int hashCode(short value)
  boolean equals(Object obj)
  int compareTo(Short anotherShort)
  static int compare(short x, short y)
  static int compareUnsigned(short x, short y)
  static final int SIZE = 16
  static final int BYTES = SIZE / Byte.SIZE
  static short reverseBytes(short i)
  static int toUnsignedInt(short x)
  static long toUnsignedLong(short x)
hidden class java.lang.Shutdown
hidden class java.lang.StackFrameInfo implements StackFrame
  String getClassName()
  Class<?> getDeclaringClass()
  String getMethodName()
  MethodType getMethodType()
  String getDescriptor()
  int getByteCodeIndex()
  String getFileName()
  int getLineNumber()
  boolean isNativeMethod()
  String toString()
  StackTraceElement toStackTraceElement()
class java.lang.StackOverflowError extends VirtualMachineError
  new()
  new(String s)
hidden final class java.lang.StackStreamFactory
final class java.lang.StackTraceElement implements java.io.Serializable
  new(String declaringClass, String methodName, String fileName, int lineNumber)
  new(String classLoaderName, String moduleName, String moduleVersion, String declaringClass, String methodName, String fileName, int lineNumber)
  String getFileName()
  int getLineNumber()
  String getModuleName()
  String getModuleVersion()
  String getClassLoaderName()
  String getClassName()
  String getMethodName()
  boolean isNativeMethod()
  String toString()
  boolean equals(Object obj)
  int hashCode()
final class java.lang.StackWalker
  static StackWalker getInstance()
  static StackWalker getInstance(Option option)
  static StackWalker getInstance(Set<Option> options)
  static StackWalker getInstance(Set<Option> options, int estimateDepth)
  <T> T walk(Function<? super Stream<StackFrame>, ? extends T> function)
  void forEach(Consumer<? super StackFrame> action)
  Class<?> getCallerClass()
interface java.lang.StackWalker.StackFrame
  abstract String getClassName()
  abstract String getMethodName()
  abstract Class<?> getDeclaringClass()
  default MethodType getMethodType()
  default String getDescriptor()
  abstract int getByteCodeIndex()
  abstract String getFileName()
  abstract int getLineNumber()
  abstract boolean isNativeMethod()
  abstract StackTraceElement toStackTraceElement()
enum java.lang.StackWalker.Option
  RETAIN_CLASS_REFERENCE
  SHOW_REFLECT_FRAMES
  SHOW_HIDDEN_FRAMES
final class java.lang.StrictMath
  static final double E = 2.718281828459045
  static final double PI = 3.141592653589793
  static final double TAU = 2.0 * PI
  static double sin(double a)
  static double cos(double a)
  static double tan(double a)
  static double asin(double a)
  static double acos(double a)
  static double atan(double a)
  static double toRadians(double angdeg)
  static double toDegrees(double angrad)
  static double exp(double a)
  static double log(double a)
  static double log10(double a)
  static double sqrt(double a)
  static double cbrt(double a)
  static double IEEEremainder(double f1, double f2)
  static double ceil(double a)
  static double floor(double a)
  static double rint(double a)
  static double atan2(double y, double x)
  static double pow(double a, double b)
  static int round(float a)
  static long round(double a)
  static double random()
  static int addExact(int x, int y)
  static long addExact(long x, long y)
  static int subtractExact(int x, int y)
  static long subtractExact(long x, long y)
  static int multiplyExact(int x, int y)
  static long multiplyExact(long x, int y)
  static long multiplyExact(long x, long y)
  static int divideExact(int x, int y)
  static long divideExact(long x, long y)
  static int floorDivExact(int x, int y)
  static long floorDivExact(long x, long y)
  static int ceilDivExact(int x, int y)
  static long ceilDivExact(long x, long y)
  static int incrementExact(int a)
  static long incrementExact(long a)
  static int decrementExact(int a)
  static long decrementExact(long a)
  static int negateExact(int a)
  static long negateExact(long a)
  static int toIntExact(long value)
  static long multiplyFull(int x, int y)
  static long multiplyHigh(long x, long y)
  static long unsignedMultiplyHigh(long x, long y)
  static int floorDiv(int x, int y)
  static long floorDiv(long x, int y)
  static long floorDiv(long x, long y)
  static int floorMod(int x, int y)
  static int floorMod(long x, int y)
  static long floorMod(long x, long y)
  static int ceilDiv(int x, int y)
  static long ceilDiv(long x, int y)
  static long ceilDiv(long x, long y)
  static int ceilMod(int x, int y)
  static int ceilMod(long x, int y)
  static long ceilMod(long x, long y)
  static int abs(int a)
  static int absExact(int a)
  static long abs(long a)
  static long absExact(long a)
  static float abs(float a)
  static double abs(double a)
  static int max(int a, int b)
  static long max(long a, long b)
  static float max(float a, float b)
  static double max(double a, double b)
  static int min(int a, int b)
  static long min(long a, long b)
  static float min(float a, float b)
  static double min(double a, double b)
  static int clamp(long value, int min, int max)
  static long clamp(long value, long min, long max)
  static double clamp(double value, double min, double max)
  static float clamp(float value, float min, float max)
  static double fma(double a, double b, double c)
  static float fma(float a, float b, float c)
  static double ulp(double d)
  static float ulp(float f)
  static double signum(double d)
  static float signum(float f)
  static double sinh(double x)
  static double cosh(double x)
  static double tanh(double x)
  static double hypot(double x, double y)
  static double expm1(double x)
  static double log1p(double x)
  static double copySign(double magnitude, double sign)
  static float copySign(float magnitude, float sign)
  static int getExponent(float f)
  static int getExponent(double d)
  static double nextAfter(double start, double direction)
  static float nextAfter(float start, double direction)
  static double nextUp(double d)
  static float nextUp(float f)
  static double nextDown(double d)
  static float nextDown(float f)
  static double scalb(double d, int scaleFactor)
  static float scalb(float f, int scaleFactor)
final class java.lang.String implements java.io.Serializable, Comparable<String>, CharSequence, Constable, ConstantDesc
  new()
  new(String original)
  new(char[] value)
  new(char[] value, int offset, int count)
  new(int[] codePoints, int offset, int count)
  deprecated new(byte[] ascii, int hibyte, int offset, int count)
  deprecated new(byte[] ascii, int hibyte)
  new(byte[] bytes, int offset, int length, String charsetName) throws UnsupportedEncodingException
  new(byte[] bytes, int offset, int length, Charset charset)
  new(byte[] bytes, String charsetName) throws UnsupportedEncodingException
  new(byte[] bytes, Charset charset)
  new(byte[] bytes, int offset, int length)
  new(byte[] bytes)
  new(StringBuffer buffer)
  new(StringBuilder builder)
  int length()
  boolean isEmpty()
  char charAt(int index)
  int codePointAt(int index)
  int codePointBefore(int index)
  int codePointCount(int beginIndex, int endIndex)
  int offsetByCodePoints(int index, int codePointOffset)
  void getChars(int srcBegin, int srcEnd, char[] dst, int dstBegin)
  deprecated void getBytes(int srcBegin, int srcEnd, byte[] dst, int dstBegin)
  byte[] getBytes(String charsetName) throws UnsupportedEncodingException
  byte[] getBytes(Charset charset)
  byte[] getBytes()
  boolean equals(Object anObject)
  boolean contentEquals(StringBuffer sb)
  boolean contentEquals(CharSequence cs)
  boolean equalsIgnoreCase(String anotherString)
  int compareTo(String anotherString)
  static final Comparator<String> CASE_INSENSITIVE_ORDER
  int compareToIgnoreCase(String str)
  boolean regionMatches(int toffset, String other, int ooffset, int len)
  boolean regionMatches(boolean ignoreCase, int toffset, String other, int ooffset, int len)
  boolean startsWith(String prefix, int toffset)
  boolean startsWith(String prefix)
  boolean endsWith(String suffix)
  int hashCode()
  int indexOf(int ch)
  int indexOf(int ch, int fromIndex)
  int indexOf(int ch, int beginIndex, int endIndex)
  int lastIndexOf(int ch)
  int lastIndexOf(int ch, int fromIndex)
  int indexOf(String str)
  int indexOf(String str, int fromIndex)
  int indexOf(String str, int beginIndex, int endIndex)
  int lastIndexOf(String str)
  int lastIndexOf(String str, int fromIndex)
  String substring(int beginIndex)
  String substring(int beginIndex, int endIndex)
  CharSequence subSequence(int beginIndex, int endIndex)
  String concat(String str)
  String replace(char oldChar, char newChar)
  boolean matches(String regex)
  boolean contains(CharSequence s)
  String replaceFirst(String regex, String replacement)
  String replaceAll(String regex, String replacement)
  String replace(CharSequence target, CharSequence replacement)
  String[] split(String regex, int limit)
  String[] splitWithDelimiters(String regex, int limit)
  String[] split(String regex)
  static String join(CharSequence delimiter, CharSequence... elements)
  static String join(CharSequence delimiter, Iterable<? extends CharSequence> elements)
  String toLowerCase(Locale locale)
  String toLowerCase()
  String toUpperCase(Locale locale)
  String toUpperCase()
  String trim()
  String strip()
  String stripLeading()
  String stripTrailing()
  boolean isBlank()
  Stream<String> lines()
  String indent(int n)
  String stripIndent()
  String translateEscapes()
  <R> R transform(Function<? super String, ? extends R> f)
  String toString()
  IntStream chars()
  IntStream codePoints()
  char[] toCharArray()
  static String format(String format, Object... args)
  static String format(Locale l, String format, Object... args)
  String formatted(Object... args)
  static String valueOf(Object obj)
  static String valueOf(char[] data)
  static String valueOf(char[] data, int offset, int count)
  static String copyValueOf(char[] data, int offset, int count)
  static String copyValueOf(char[] data)
  static String valueOf(boolean b)
  static String valueOf(char c)
  static String valueOf(int i)
  static String valueOf(long l)
  static String valueOf(float f)
  static String valueOf(double d)
  String intern()
  String repeat(int count)
  Optional<String> describeConstable()
  String resolveConstantDesc(MethodHandles.Lookup lookup)
final class java.lang.StringBuffer extends AbstractStringBuilder implements Appendable, Serializable, Comparable<StringBuffer>, CharSequence
  new()
  new(int capacity)
  new(String str)
  new(CharSequence seq)
  int compareTo(StringBuffer another)
  int length()
  int capacity()
  void ensureCapacity(int minimumCapacity)
  void trimToSize()
  void setLength(int newLength)
  char charAt(int index)
  int codePointAt(int index)
  int codePointBefore(int index)
  int codePointCount(int beginIndex, int endIndex)
  int offsetByCodePoints(int index, int codePointOffset)
  void getChars(int srcBegin, int srcEnd, char[] dst, int dstBegin)
  void setCharAt(int index, char ch)
  StringBuffer append(Object obj)
  StringBuffer append(String str)
  StringBuffer append(StringBuffer sb)
  StringBuffer append(CharSequence s)
  StringBuffer append(CharSequence s, int start, int end)
  StringBuffer append(char[] str)
  StringBuffer append(char[] str, int offset, int len)
  StringBuffer append(boolean b)
  StringBuffer append(char c)
  StringBuffer append(int i)
  StringBuffer appendCodePoint(int codePoint)
  StringBuffer append(long lng)
  StringBuffer append(float f)
  StringBuffer append(double d)
  StringBuffer delete(int start, int end)
  StringBuffer deleteCharAt(int index)
  StringBuffer replace(int start, int end, String str)
  String substring(int start)
  CharSequence subSequence(int start, int end)
  String substring(int start, int end)
  StringBuffer insert(int index, char[] str, int offset, int len)
  StringBuffer insert(int offset, Object obj)
  StringBuffer insert(int offset, String str)
  StringBuffer insert(int offset, char[] str)
  StringBuffer insert(int dstOffset, CharSequence s)
  StringBuffer insert(int dstOffset, CharSequence s, int start, int end)
  StringBuffer insert(int offset, boolean b)
  StringBuffer insert(int offset, char c)
  StringBuffer insert(int offset, int i)
  StringBuffer insert(int offset, long l)
  StringBuffer insert(int offset, float f)
  StringBuffer insert(int offset, double d)
  int indexOf(String str)
  int indexOf(String str, int fromIndex)
  int lastIndexOf(String str)
  int lastIndexOf(String str, int fromIndex)
  StringBuffer reverse()
  StringBuffer repeat(int codePoint, int count)
  StringBuffer repeat(CharSequence cs, int count)
  String toString()
final class java.lang.StringBuilder extends AbstractStringBuilder implements Appendable, java.io.Serializable, Comparable<StringBuilder>, CharSequence
  new()
  new(int capacity)
  new(String str)
  new(CharSequence seq)
  int compareTo(StringBuilder another)
  StringBuilder append(Object obj)
  StringBuilder append(String str)
  StringBuilder append(StringBuffer sb)
  StringBuilder append(CharSequence s)
  StringBuilder append(CharSequence s, int start, int end)
  StringBuilder append(char[] str)
  StringBuilder append(char[] str, int offset, int len)
  StringBuilder append(boolean b)
  StringBuilder append(char c)
  StringBuilder append(int i)
  StringBuilder append(long lng)
  StringBuilder append(float f)
  StringBuilder append(double d)
  StringBuilder appendCodePoint(int codePoint)
  StringBuilder delete(int start, int end)
  StringBuilder deleteCharAt(int index)
  StringBuilder replace(int start, int end, String str)
  StringBuilder insert(int index, char[] str, int offset, int len)
  StringBuilder insert(int offset, Object obj)
  StringBuilder insert(int offset, String str)
  StringBuilder insert(int offset, char[] str)
  StringBuilder insert(int dstOffset, CharSequence s)
  StringBuilder insert(int dstOffset, CharSequence s, int start, int end)
  StringBuilder insert(int offset, boolean b)
  StringBuilder insert(int offset, char c)
  StringBuilder insert(int offset, int i)
  StringBuilder insert(int offset, long l)
  StringBuilder insert(int offset, float f)
  StringBuilder insert(int offset, double d)
  int indexOf(String str)
  int indexOf(String str, int fromIndex)
  int lastIndexOf(String str)
  int lastIndexOf(String str, int fromIndex)
  StringBuilder reverse()
  StringBuilder repeat(int codePoint, int count)
  StringBuilder repeat(CharSequence cs, int count)
  String toString()
hidden class java.lang.StringCoding
  static boolean hasNegatives(byte[] ba, int off, int len)
  static int countPositives(byte[] ba, int off, int len)
  static int implEncodeISOArray(byte[] sa, int sp, byte[] da, int dp, int len)
  static int implEncodeAsciiArray(char[] sa, int sp, byte[] da, int dp, int len)
hidden final class java.lang.StringConcatHelper
class java.lang.StringIndexOutOfBoundsException extends IndexOutOfBoundsException
  new()
  new(String s)
  new(int index)
hidden final class java.lang.StringLatin1
  static char charAt(byte[] value, int index)
  static boolean canEncode(int cp)
  static int length(byte[] value)
  static int codePointAt(byte[] value, int index, int end)
  static int codePointBefore(byte[] value, int index)
  static int codePointCount(byte[] value, int beginIndex, int endIndex)
  static char[] toChars(byte[] value)
  static byte[] inflate(byte[] value, int off, int len)
  static void getChars(byte[] value, int srcBegin, int srcEnd, char[] dst, int dstBegin)
  static void getBytes(byte[] value, int srcBegin, int srcEnd, byte[] dst, int dstBegin)
  static boolean equals(byte[] value, byte[] other)
  static int compareTo(byte[] value, byte[] other)
  static int compareTo(byte[] value, byte[] other, int len1, int len2)
  static int compareToUTF16(byte[] value, byte[] other)
  static int compareToUTF16(byte[] value, byte[] other, int len1, int len2)
  static int compareToCI(byte[] value, byte[] other)
  static int compareToCI_UTF16(byte[] value, byte[] other)
  static int hashCode(byte[] value)
  static int indexOf(byte[] value, int ch, int fromIndex, int toIndex)
  static int indexOf(byte[] value, byte[] str)
  static int indexOf(byte[] value, int valueCount, byte[] str, int strCount, int fromIndex)
  static int lastIndexOf(byte[] src, int srcCount, byte[] tgt, int tgtCount, int fromIndex)
  static int lastIndexOf(byte[] value, int ch, int fromIndex)
  static String replace(byte[] value, char oldChar, char newChar)
  static String replace(byte[] value, int valLen, byte[] targ, int targLen, byte[] repl, int replLen)
  static boolean regionMatchesCI(byte[] value, int toffset, byte[] other, int ooffset, int len)
  static boolean regionMatchesCI_UTF16(byte[] value, int toffset, byte[] other, int ooffset, int len)
  static String toLowerCase(String str, byte[] value, Locale locale)
  static String toUpperCase(String str, byte[] value, Locale locale)
  static String trim(byte[] value)
  static int indexOfNonWhitespace(byte[] value)
  static int lastIndexOfNonWhitespace(byte[] value)
  static String strip(byte[] value)
  static String stripLeading(byte[] value)
  static String stripTrailing(byte[] value)
  static void putChar(byte[] val, int index, int c)
  static char getChar(byte[] val, int index)
  static byte[] toBytes(int[] val, int off, int len)
  static byte[] toBytes(char c)
  static String newString(byte[] val, int index, int len)
  static void fillNull(byte[] val, int index, int end)
  static void inflate(byte[] src, int srcOff, char[] dst, int dstOff, int len)
  static void inflate(byte[] src, int srcOff, byte[] dst, int dstOff, int len)
interface java.lang.StringTemplate
  abstract List<String> fragments()
  abstract List<Object> values()
  default String interpolate()
  default <R, E extends Throwable> R process(Processor<? extends R, ? extends E> processor) throws E
  static String toString(StringTemplate stringTemplate)
  static StringTemplate of(String string)
  static StringTemplate of(List<String> fragments, List<?> values)
  static String interpolate(List<String> fragments, List<?> values)
  static StringTemplate combine(StringTemplate... stringTemplates)
  static StringTemplate combine(List<StringTemplate> stringTemplates)
  static final Processor<String, RuntimeException> STR = StringTemplate::interpolate
  static final Processor<StringTemplate, RuntimeException> RAW = st -> st
interface java.lang.StringTemplate.Processor<R, E extends Throwable>
  abstract R process(StringTemplate stringTemplate) throws E
  static <T> Processor<T, RuntimeException> of(Function<? super StringTemplate, ? extends T> process)
interface java.lang.StringTemplate.Processor.Linkage
  abstract MethodHandle linkage(List<String> fragments, MethodType type)
hidden final class java.lang.StringUTF16
  static byte[] newBytesFor(int len)
  static int length(byte[] value)
  static int codePointAt(byte[] value, int index, int end)
  static int codePointBefore(byte[] value, int index)
  static int codePointCount(byte[] value, int beginIndex, int endIndex)
  static char[] toChars(byte[] value)
  static byte[] toBytes(char[] value, int off, int len)
  static byte[] compress(char[] val, int off, int len)
  static byte[] compress(byte[] val, int off, int len)
  static int compress(char[] src, int srcOff, byte[] dst, int dstOff, int len)
  static int compress(byte[] src, int srcOff, byte[] dst, int dstOff, int len)
  static byte[] toBytes(int[] val, int index, int len)
  static byte[] toBytes(char c)
  static void getChars(byte[] value, int srcBegin, int srcEnd, char[] dst, int dstBegin)
  static void getBytes(byte[] value, int srcBegin, int srcEnd, byte[] dst, int dstBegin)
  static boolean equals(byte[] value, byte[] other)
  static int compareTo(byte[] value, byte[] other)
  static int compareTo(byte[] value, byte[] other, int len1, int len2)
  static int compareToLatin1(byte[] value, byte[] other)
  static int compareToLatin1(byte[] value, byte[] other, int len1, int len2)
  static int compareToCI(byte[] value, byte[] other)
  static int compareToCI_Latin1(byte[] value, byte[] other)
  static int hashCode(byte[] value)
  static int indexOf(byte[] value, int ch, int fromIndex, int toIndex)
  static int indexOf(byte[] value, byte[] str)
  static int indexOf(byte[] value, int valueCount, byte[] str, int strCount, int fromIndex)
  static int indexOfLatin1(byte[] value, byte[] str)
  static int indexOfLatin1(byte[] src, int srcCount, byte[] tgt, int tgtCount, int fromIndex)
  static int indexOfLatin1Unsafe(byte[] src, int srcCount, byte[] tgt, int tgtCount, int fromIndex)
  static int lastIndexOf(byte[] src, int srcCount, byte[] tgt, int tgtCount, int fromIndex)
  static int lastIndexOf(byte[] value, int ch, int fromIndex)
  static String replace(byte[] value, char oldChar, char newChar)
  static String replace(byte[] value, int valLen, boolean valLat1, byte[] targ, int targLen, boolean targLat1, byte[] repl, int replLen, boolean replLat1)
  static boolean regionMatchesCI(byte[] value, int toffset, byte[] other, int ooffset, int len)
  static boolean regionMatchesCI_Latin1(byte[] value, int toffset, byte[] other, int ooffset, int len)
  static String toLowerCase(String str, byte[] value, Locale locale)
  static String toUpperCase(String str, byte[] value, Locale locale)
  static String trim(byte[] value)
  static int indexOfNonWhitespace(byte[] value)
  static int lastIndexOfNonWhitespace(byte[] value)
  static String strip(byte[] value)
  static String stripLeading(byte[] value)
  static String stripTrailing(byte[] value)
  static String newString(byte[] val, int index, int len)
  static void fillNull(byte[] val, int index, int end)
  static void putCharSB(byte[] val, int index, int c)
  static void putCharsSB(byte[] val, int index, char[] ca, int off, int end)
  static void putCharsSB(byte[] val, int index, CharSequence s, int off, int end)
  static int codePointAtSB(byte[] val, int index, int end)
  static int codePointBeforeSB(byte[] val, int index)
  static int codePointCountSB(byte[] val, int beginIndex, int endIndex)
  static int getChars(int i, int begin, int end, byte[] value)
  static int getChars(long l, int begin, int end, byte[] value)
  static boolean contentEquals(byte[] v1, byte[] v2, int len)
  static boolean contentEquals(byte[] value, CharSequence cs, int len)
  static int putCharsAt(byte[] value, int i, char c1, char c2, char c3, char c4)
  static int putCharsAt(byte[] value, int i, char c1, char c2, char c3, char c4, char c5)
  static char charAt(byte[] value, int index)
  static void reverse(byte[] val, int count)
  static void inflate(byte[] src, int srcOff, byte[] dst, int dstOff, int len)
  static int lastIndexOfLatin1(byte[] src, int srcCount, byte[] tgt, int tgtCount, int fromIndex)
  static void checkIndex(int off, byte[] val)
  static void checkOffset(int off, byte[] val)
  static void checkBoundsBeginEnd(int begin, int end, byte[] val)
  static void checkBoundsOffCount(int offset, int count, byte[] val)
annotation java.lang.SuppressWarnings
  abstract String[] value()
final class java.lang.System
  static final InputStream in = null
  static final PrintStream out = null
  static final PrintStream err = null
  static void setIn(InputStream in)
  static void setOut(PrintStream out)
  static void setErr(PrintStream err)
  static Console console()
  static Channel inheritedChannel() throws IOException
  deprecated static void setSecurityManager(SecurityManager sm)
  deprecated static SecurityManager getSecurityManager()
  static long currentTimeMillis()
  static long nanoTime()
  static void arraycopy(Object src, int srcPos, Object dest, int destPos, int length)
  static int identityHashCode(Object x)
  static Properties getProperties()
  static String lineSeparator()
  static void setProperties(Properties props)
  static String getProperty(String key)
  static String getProperty(String key, String def)
  static String setProperty(String key, String value)
  static String clearProperty(String key)
  static String getenv(String name)
  static java.util.Map<String, String> getenv()
  static Logger getLogger(String name)
  static Logger getLogger(String name, ResourceBundle bundle)
  static void exit(int status)
  static void gc()
  deprecated static void runFinalization()
  static void load(String filename)
  static void loadLibrary(String libname)
  static String mapLibraryName(String libname)
interface java.lang.System.Logger
  abstract String getName()
  abstract boolean isLoggable(Level level)
  default void log(Level level, String msg)
  default void log(Level level, Supplier<String> msgSupplier)
  default void log(Level level, Object obj)
  default void log(Level level, String msg, Throwable thrown)
  default void log(Level level, Supplier<String> msgSupplier, Throwable thrown)
  default void log(Level level, String format, Object... params)
  abstract void log(Level level, ResourceBundle bundle, String msg, Throwable thrown)
  abstract void log(Level level, ResourceBundle bundle, String format, Object... params)
enum java.lang.System.Logger.Level
  ALL
  TRACE
  DEBUG
  INFO
  WARNING
  ERROR
  OFF
  final String getName()
  final int getSeverity()
abstract class java.lang.System.LoggerFinder
  protected new()
  abstract Logger getLogger(String name, Module module)
  Logger getLocalizedLogger(String name, ResourceBundle bundle, Module module)
  static LoggerFinder getLoggerFinder()
hidden class java.lang.Terminator
class java.lang.Thread implements Runnable
  static final int MIN_PRIORITY = 1
  static final int NORM_PRIORITY = 5
  static final int MAX_PRIORITY = 10
  static Thread currentThread()
  static void yield()
  static void sleep(long millis) throws InterruptedException
  static void sleep(long millis, int nanos) throws InterruptedException
  static void sleep(Duration duration) throws InterruptedException
  static void onSpinWait()
  static Builder.OfPlatform ofPlatform()
  static Builder.OfVirtual ofVirtual()
  protected Object clone() throws CloneNotSupportedException
  new()
  new(Runnable task)
  new(ThreadGroup group, Runnable task)
  new(String name)
  new(ThreadGroup group, String name)
  new(Runnable task, String name)
  new(ThreadGroup group, Runnable task, String name)
  new(ThreadGroup group, Runnable task, String name, long stackSize)
  new(ThreadGroup group, Runnable task, String name, long stackSize, boolean inheritInheritableThreadLocals)
  static Thread startVirtualThread(Runnable task)
  final boolean isVirtual()
  void start()
  void run()
  deprecated final void stop()
  void interrupt()
  static boolean interrupted()
  boolean isInterrupted()
  final boolean isAlive()
  deprecated final void suspend()
  deprecated final void resume()
  final void setPriority(int newPriority)
  final int getPriority()
  final void setName(String name)
  final String getName()
  final ThreadGroup getThreadGroup()
  static int activeCount()
  static int enumerate(Thread[] tarray)
  deprecated int countStackFrames()
  final void join(long millis) throws InterruptedException
  final void join(long millis, int nanos) throws InterruptedException
  final void join() throws InterruptedException
  final boolean join(Duration duration) throws InterruptedException
  static void dumpStack()
  final void setDaemon(boolean on)
  final boolean isDaemon()
  deprecated final void checkAccess()
  String toString()
  ClassLoader getContextClassLoader()
  void setContextClassLoader(ClassLoader cl)
  static boolean holdsLock(Object obj)
  StackTraceElement[] getStackTrace()
  static Map<Thread, StackTraceElement[]> getAllStackTraces()
  deprecated long getId()
  final long threadId()
  State getState()
  static void setDefaultUncaughtExceptionHandler(UncaughtExceptionHandler ueh)
  static UncaughtExceptionHandler getDefaultUncaughtExceptionHandler()
  UncaughtExceptionHandler getUncaughtExceptionHandler()
  void setUncaughtExceptionHandler(UncaughtExceptionHandler ueh)
interface java.lang.Thread.Builder
  abstract Builder name(String name)
  abstract Builder name(String prefix, long start)
  abstract Builder inheritInheritableThreadLocals(boolean inherit)
  abstract Builder uncaughtExceptionHandler(UncaughtExceptionHandler ueh)
  abstract Thread unstarted(Runnable task)
  abstract Thread start(Runnable task)
  abstract ThreadFactory factory()
interface java.lang.Thread.Builder.OfPlatform extends Builder
  abstract OfPlatform name(String name)
  abstract OfPlatform name(String prefix, long start)
  abstract OfPlatform inheritInheritableThreadLocals(boolean inherit)
  abstract OfPlatform uncaughtExceptionHandler(UncaughtExceptionHandler ueh)
  abstract OfPlatform group(ThreadGroup group)
  abstract OfPlatform daemon(boolean on)
  default OfPlatform daemon()
  abstract OfPlatform priority(int priority)
  abstract OfPlatform stackSize(long stackSize)
interface java.lang.Thread.Builder.OfVirtual extends Builder
  abstract OfVirtual name(String name)
  abstract OfVirtual name(String prefix, long start)
  abstract OfVirtual inheritInheritableThreadLocals(boolean inherit)
  abstract OfVirtual uncaughtExceptionHandler(UncaughtExceptionHandler ueh)
enum java.lang.Thread.State
  NEW
  RUNNABLE
  BLOCKED
  WAITING
  TIMED_WAITING
  TERMINATED
interface java.lang.Thread.UncaughtExceptionHandler
  abstract void uncaughtException(Thread t, Throwable e)
hidden class java.lang.ThreadBuilders
deprecated class java.lang.ThreadDeath extends Error
  new()
class java.lang.ThreadGroup implements Thread.UncaughtExceptionHandler
  new(String name)
  new(ThreadGroup parent, String name)
  final String getName()
  final ThreadGroup getParent()
  final int getMaxPriority()
  deprecated final boolean isDaemon()
  deprecated boolean isDestroyed()
  deprecated final void setDaemon(boolean daemon)
  final void setMaxPriority(int pri)
  final boolean parentOf(ThreadGroup g)
  deprecated final void checkAccess()
  int activeCount()
  int enumerate(Thread[] list)
  int enumerate(Thread[] list, boolean recurse)
  int activeGroupCount()
  int enumerate(ThreadGroup[] list)
  int enumerate(ThreadGroup[] list, boolean recurse)
  deprecated final void stop()
  final void interrupt()
  deprecated final void suspend()
  deprecated final void resume()
  deprecated final void destroy()
  void list()
  void uncaughtException(Thread t, Throwable e)
  String toString()
class java.lang.ThreadLocal<T>
  protected T initialValue()
  static <S> ThreadLocal<S> withInitial(Supplier<? extends S> supplier)
  new()
  T get()
  void set(T value)
  void remove()
class java.lang.Throwable implements Serializable
  new()
  new(String message)
  new(String message, Throwable cause)
  new(Throwable cause)
  protected new(String message, Throwable cause, boolean enableSuppression, boolean writableStackTrace)
  String getMessage()
  String getLocalizedMessage()
  Throwable getCause()
  Throwable initCause(Throwable cause)
  String toString()
  void printStackTrace()
  void printStackTrace(PrintStream s)
  void printStackTrace(PrintWriter s)
  Throwable fillInStackTrace()
  StackTraceElement[] getStackTrace()
  void setStackTrace(StackTraceElement[] stackTrace)
  final void addSuppressed(Throwable exception)
  final Throwable[] getSuppressed()
class java.lang.TypeNotPresentException extends RuntimeException
  new(String typeName, Throwable cause)
  String typeName()
class java.lang.UnknownError extends VirtualMachineError
  new()
  new(String s)
class java.lang.UnsatisfiedLinkError extends LinkageError
  new()
  new(String s)
class java.lang.UnsupportedClassVersionError extends ClassFormatError
  new()
  new(String s)
class java.lang.UnsupportedOperationException extends RuntimeException
  new()
  new(String message)
  new(String message, Throwable cause)
  new(Throwable cause)
class java.lang.VerifyError extends LinkageError
  new()
  new(String s)
hidden class java.lang.VersionProps
  static void init(Map<String, String> props)
abstract class java.lang.VirtualMachineError extends Error
  new()
  new(String message)
  new(String message, Throwable cause)
  new(Throwable cause)
hidden final class java.lang.VirtualThread extends BaseVirtualThread
  void start()
  void run()
  void interrupt()
  boolean isInterrupted()
  String toString()
  int hashCode()
  boolean equals(Object obj)
final class java.lang.Void
  static final Class<Void> TYPE
hidden final class java.lang.WeakPairMap<K1, K2, V>
  boolean containsKeyPair(K1 k1, K2 k2)
  V get(K1 k1, K2 k2)
  V put(K1 k1, K2 k2, V v)
  V putIfAbsent(K1 k1, K2 k2, V v)
  V computeIfAbsent(K1 k1, K2 k2, BiFunction<? super K1, ? super K2, ? extends V> mappingFunction)
  Collection<V> values()
final class java.lang.WrongThreadException extends RuntimeException
  new()
  new(String s)
  new(String message, Throwable cause)
  new(Throwable cause)
class java.math.BigDecimal extends Number implements Comparable<BigDecimal>
  static final BigDecimal ZERO = ZERO_THROUGH_TEN[0]
  static final BigDecimal ONE = ZERO_THROUGH_TEN[1]
  static final BigDecimal TWO = ZERO_THROUGH_TEN[2]
  static final BigDecimal TEN = ZERO_THROUGH_TEN[10]
  new(char[] in, int offset, int len)
  new(char[] in, int offset, int len, MathContext mc)
  new(char[] in)
  new(char[] in, MathContext mc)
  new(String val)
  new(String val, MathContext mc)
  new(double val)
  new(double val, MathContext mc)
  new(BigInteger val)
  new(BigInteger val, MathContext mc)
  new(BigInteger unscaledVal, int scale)
  new(BigInteger unscaledVal, int scale, MathContext mc)
  new(int val)
  new(int val, MathContext mc)
  new(long val)
  new(long val, MathContext mc)
  static BigDecimal valueOf(long unscaledVal, int scale)
  static BigDecimal valueOf(long val)
  static BigDecimal valueOf(double val)
  BigDecimal add(BigDecimal augend)
  BigDecimal add(BigDecimal augend, MathContext mc)
  BigDecimal subtract(BigDecimal subtrahend)
  BigDecimal subtract(BigDecimal subtrahend, MathContext mc)
  BigDecimal multiply(BigDecimal multiplicand)
  BigDecimal multiply(BigDecimal multiplicand, MathContext mc)
  deprecated BigDecimal divide(BigDecimal divisor, int scale, int roundingMode)
  BigDecimal divide(BigDecimal divisor, int scale, RoundingMode roundingMode)
  deprecated BigDecimal divide(BigDecimal divisor, int roundingMode)
  BigDecimal divide(BigDecimal divisor, RoundingMode roundingMode)
  BigDecimal divide(BigDecimal divisor)
  BigDecimal divide(BigDecimal divisor, MathContext mc)
  BigDecimal divideToIntegralValue(BigDecimal divisor)
  BigDecimal divideToIntegralValue(BigDecimal divisor, MathContext mc)
  BigDecimal remainder(BigDecimal divisor)
  BigDecimal remainder(BigDecimal divisor, MathContext mc)
  BigDecimal[] divideAndRemainder(BigDecimal divisor)
  BigDecimal[] divideAndRemainder(BigDecimal divisor, MathContext mc)
  BigDecimal sqrt(MathContext mc)
  BigDecimal pow(int n)
  BigDecimal pow(int n, MathContext mc)
  BigDecimal abs()
  BigDecimal abs(MathContext mc)
  BigDecimal negate()
  BigDecimal negate(MathContext mc)
  BigDecimal plus()
  BigDecimal plus(MathContext mc)
  int signum()
  int scale()
  int precision()
  BigInteger unscaledValue()
  deprecated static final int ROUND_UP = 0
  deprecated static final int ROUND_DOWN = 1
  deprecated static final int ROUND_CEILING = 2
  deprecated static final int ROUND_FLOOR = 3
  deprecated static final int ROUND_HALF_UP = 4
  deprecated static final int ROUND_HALF_DOWN = 5
  deprecated static final int ROUND_HALF_EVEN = 6
  deprecated static final int ROUND_UNNECESSARY = 7
  BigDecimal round(MathContext mc)
  BigDecimal setScale(int newScale, RoundingMode roundingMode)
  deprecated BigDecimal setScale(int newScale, int roundingMode)
  BigDecimal setScale(int newScale)
  BigDecimal movePointLeft(int n)
  BigDecimal movePointRight(int n)
  BigDecimal scaleByPowerOfTen(int n)
  BigDecimal stripTrailingZeros()
  int compareTo(BigDecimal val)
  boolean equals(Object x)
  BigDecimal min(BigDecimal val)
  BigDecimal max(BigDecimal val)
  int hashCode()
  String toString()
  String toEngineeringString()
  String toPlainString()
  BigInteger toBigInteger()
  BigInteger toBigIntegerExact()
  long longValue()
  long longValueExact()
  int intValue()
  int intValueExact()
  short shortValueExact()
  byte byteValueExact()
  float floatValue()
  double doubleValue()
  BigDecimal ulp()
class java.math.BigInteger extends Number implements Comparable<BigInteger>
  new(byte[] val, int off, int len)
  new(byte[] val)
  new(int signum, byte[] magnitude, int off, int len)
  new(int signum, byte[] magnitude)
  new(String val, int radix)
  new(String val)
  new(int numBits, Random rnd)
  new(int bitLength, int certainty, Random rnd)
  static BigInteger probablePrime(int bitLength, Random rnd)
  BigInteger nextProbablePrime()
  static BigInteger valueOf(long val)
  static final BigInteger ZERO
  static final BigInteger ONE
  static final BigInteger TWO
  static final BigInteger TEN
  BigInteger add(BigInteger val)
  BigInteger subtract(BigInteger val)
  BigInteger multiply(BigInteger val)
  BigInteger parallelMultiply(BigInteger val)
  BigInteger divide(BigInteger val)
  BigInteger[] divideAndRemainder(BigInteger val)
  BigInteger remainder(BigInteger val)
  BigInteger pow(int exponent)
  BigInteger sqrt()
  BigInteger[] sqrtAndRemainder()
  BigInteger gcd(BigInteger val)
  BigInteger abs()
  BigInteger negate()
  int signum()
  BigInteger mod(BigInteger m)
  BigInteger modPow(BigInteger exponent, BigInteger m)
  BigInteger modInverse(BigInteger m)
  BigInteger shiftLeft(int n)
  BigInteger shiftRight(int n)
  BigInteger and(BigInteger val)
  BigInteger or(BigInteger val)
  BigInteger xor(BigInteger val)
  BigInteger not()
  BigInteger andNot(BigInteger val)
  boolean testBit(int n)
  BigInteger setBit(int n)
  BigInteger clearBit(int n)
  BigInteger flipBit(int n)
  int getLowestSetBit()
  int bitLength()
  int bitCount()
  boolean isProbablePrime(int certainty)
  int compareTo(BigInteger val)
  boolean equals(Object x)
  BigInteger min(BigInteger val)
  BigInteger max(BigInteger val)
  int hashCode()
  String toString(int radix)
  String toString()
  byte[] toByteArray()
  int intValue()
  long longValue()
  float floatValue()
  double doubleValue()
  long longValueExact()
  int intValueExact()
  short shortValueExact()
  byte byteValueExact()
hidden class java.math.BitSieve
final class java.math.MathContext implements Serializable
  static final MathContext UNLIMITED
  static final MathContext DECIMAL32
  static final MathContext DECIMAL64
  static final MathContext DECIMAL128
  new(int setPrecision)
  new(int setPrecision, RoundingMode setRoundingMode)
  new(String val)
  int getPrecision()
  RoundingMode getRoundingMode()
  boolean equals(Object x)
  int hashCode()
  java.lang.String toString()
hidden class java.math.MutableBigInteger
  String toString()
enum java.math.RoundingMode
  UP
  DOWN
  CEILING
  FLOOR
  HALF_UP
  HALF_DOWN
  HALF_EVEN
  UNNECESSARY
  static RoundingMode valueOf(int rm)
hidden class java.math.SignedMutableBigInteger extends MutableBigInteger
  String toString()
class java.nio.charset.CharacterCodingException extends java.io.IOException
  new()
abstract class java.nio.charset.Charset implements Comparable<Charset>
  static boolean isSupported(String charsetName)
  static Charset forName(String charsetName)
  static Charset forName(String charsetName, Charset fallback)
  static SortedMap<String, Charset> availableCharsets()
  static Charset defaultCharset()
  protected new(String canonicalName, String[] aliases)
  final String name()
  final Set<String> aliases()
  String displayName()
  final boolean isRegistered()
  String displayName(Locale locale)
  abstract boolean contains(Charset cs)
  abstract CharsetDecoder newDecoder()
  abstract CharsetEncoder newEncoder()
  boolean canEncode()
  final CharBuffer decode(ByteBuffer bb)
  final ByteBuffer encode(CharBuffer cb)
  final ByteBuffer encode(String str)
  final int compareTo(Charset that)
  final int hashCode()
  final boolean equals(Object ob)
  final String toString()
abstract class java.nio.charset.CharsetDecoder
  protected new(Charset cs, float averageCharsPerByte, float maxCharsPerByte)
  final Charset charset()
  final String replacement()
  final CharsetDecoder replaceWith(String newReplacement)
  protected void implReplaceWith(String newReplacement)
  CodingErrorAction malformedInputAction()
  final CharsetDecoder onMalformedInput(CodingErrorAction newAction)
  protected void implOnMalformedInput(CodingErrorAction newAction)
  CodingErrorAction unmappableCharacterAction()
  final CharsetDecoder onUnmappableCharacter(CodingErrorAction newAction)
  protected void implOnUnmappableCharacter(CodingErrorAction newAction)
  final float averageCharsPerByte()
  final float maxCharsPerByte()
  final CoderResult decode(ByteBuffer in, CharBuffer out, boolean endOfInput)
  final CoderResult flush(CharBuffer out)
  protected CoderResult implFlush(CharBuffer out)
  final CharsetDecoder reset()
  protected void implReset()
  protected abstract CoderResult decodeLoop(ByteBuffer in, CharBuffer out)
  final CharBuffer decode(ByteBuffer in) throws CharacterCodingException
  boolean isAutoDetecting()
  boolean isCharsetDetected()
  Charset detectedCharset()
abstract class java.nio.charset.CharsetEncoder
  protected new(Charset cs, float averageBytesPerChar, float maxBytesPerChar, byte[] replacement)
  protected new(Charset cs, float averageBytesPerChar, float maxBytesPerChar)
  final Charset charset()
  final byte[] replacement()
  final CharsetEncoder replaceWith(byte[] newReplacement)
  protected void implReplaceWith(byte[] newReplacement)
  boolean isLegalReplacement(byte[] repl)
  CodingErrorAction malformedInputAction()
  final CharsetEncoder onMalformedInput(CodingErrorAction newAction)
  protected void implOnMalformedInput(CodingErrorAction newAction)
  CodingErrorAction unmappableCharacterAction()
  final CharsetEncoder onUnmappableCharacter(CodingErrorAction newAction)
  protected void implOnUnmappableCharacter(CodingErrorAction newAction)
  final float averageBytesPerChar()
  final float maxBytesPerChar()
  final CoderResult encode(CharBuffer in, ByteBuffer out, boolean endOfInput)
  final CoderResult flush(ByteBuffer out)
  protected CoderResult implFlush(ByteBuffer out)
  final CharsetEncoder reset()
  protected void implReset()
  protected abstract CoderResult encodeLoop(CharBuffer in, ByteBuffer out)
  final ByteBuffer encode(CharBuffer in) throws CharacterCodingException
  boolean canEncode(char c)
  boolean canEncode(CharSequence cs)
class java.nio.charset.CoderMalfunctionError extends Error
  new(Exception cause)
class java.nio.charset.CoderResult
  String toString()
  boolean isUnderflow()
  boolean isOverflow()
  boolean isError()
  boolean isMalformed()
  boolean isUnmappable()
  int length()
  static final CoderResult UNDERFLOW
  static final CoderResult OVERFLOW
  static CoderResult malformedForLength(int length)
  static CoderResult unmappableForLength(int length)
  void throwException() throws CharacterCodingException
class java.nio.charset.CodingErrorAction
  static final CodingErrorAction IGNORE
  static final CodingErrorAction REPLACE
  static final CodingErrorAction REPORT
  String toString()
class java.nio.charset.IllegalCharsetNameException extends IllegalArgumentException
  new(String charsetName)
  String getCharsetName()
class java.nio.charset.MalformedInputException extends CharacterCodingException
  new(int inputLength)
  int getInputLength()
  String getMessage()
final class java.nio.charset.StandardCharsets
  static final Charset US_ASCII = sun.nio.cs.US_ASCII.INSTANCE
  static final Charset ISO_8859_1 = sun.nio.cs.ISO_8859_1.INSTANCE
  static final Charset UTF_8 = sun.nio.cs.UTF_8.INSTANCE
  static final Charset UTF_16BE
  static final Charset UTF_16LE
  static final Charset UTF_16
class java.nio.charset.UnmappableCharacterException extends CharacterCodingException
  new(int inputLength)
  int getInputLength()
  String getMessage()
class java.nio.charset.UnsupportedCharsetException extends IllegalArgumentException
  new(String charsetName)
  String getCharsetName()
class java.nio.file.AccessDeniedException extends FileSystemException
  new(String file)
  new(String file, String other, String reason)
enum java.nio.file.AccessMode
  READ
  WRITE
  EXECUTE
class java.nio.file.AtomicMoveNotSupportedException extends FileSystemException
  new(String source, String target, String reason)
class java.nio.file.ClosedDirectoryStreamException extends IllegalStateException
  new()
class java.nio.file.ClosedFileSystemException extends IllegalStateException
  new()
class java.nio.file.ClosedWatchServiceException extends IllegalStateException
  new()
hidden class java.nio.file.CopyMoveHelper
interface java.nio.file.CopyOption
final class java.nio.file.DirectoryIteratorException extends ConcurrentModificationException
  new(IOException cause)
  IOException getCause()
class java.nio.file.DirectoryNotEmptyException extends FileSystemException
  new(String dir)
interface java.nio.file.DirectoryStream<T> extends Closeable, Iterable<T>
  abstract Iterator<T> iterator()
interface java.nio.file.DirectoryStream.Filter<T>
  abstract boolean accept(T entry) throws IOException
class java.nio.file.FileAlreadyExistsException extends FileSystemException
  new(String file)
  new(String file, String other, String reason)
hidden final class java.nio.file.FileChannelLinesSpliterator implements Spliterator<String>
  boolean tryAdvance(Consumer<? super String> action)
  void forEachRemaining(Consumer<? super String> action)
  Spliterator<String> trySplit()
  long estimateSize()
  long getExactSizeIfKnown()
  int characteristics()
abstract class java.nio.file.FileStore
  protected new()
  abstract String name()
  abstract String type()
  abstract boolean isReadOnly()
  abstract long getTotalSpace() throws IOException
  abstract long getUsableSpace() throws IOException
  abstract long getUnallocatedSpace() throws IOException
  long getBlockSize() throws IOException
  abstract boolean supportsFileAttributeView(Class<? extends FileAttributeView> type)
  abstract boolean supportsFileAttributeView(String name)
  abstract <V extends FileStoreAttributeView> V getFileStoreAttributeView(Class<V> type)
  abstract Object getAttribute(String attribute) throws IOException
abstract class java.nio.file.FileSystem implements Closeable
  protected new()
  abstract FileSystemProvider provider()
  abstract void close() throws IOException
  abstract boolean isOpen()
  abstract boolean isReadOnly()
  abstract String getSeparator()
  abstract Iterable<Path> getRootDirectories()
  abstract Iterable<FileStore> getFileStores()
  abstract Set<String> supportedFileAttributeViews()
  abstract Path getPath(String first, String... more)
  abstract PathMatcher getPathMatcher(String syntaxAndPattern)
  abstract UserPrincipalLookupService getUserPrincipalLookupService()
  abstract WatchService newWatchService() throws IOException
class java.nio.file.FileSystemAlreadyExistsException extends RuntimeException
  new()
  new(String msg)
class java.nio.file.FileSystemException extends IOException
  new(String file)
  new(String file, String other, String reason)
  String getFile()
  String getOtherFile()
  String getReason()
  String getMessage()
class java.nio.file.FileSystemLoopException extends FileSystemException
  new(String file)
class java.nio.file.FileSystemNotFoundException extends RuntimeException
  new()
  new(String msg)
final class java.nio.file.FileSystems
  static FileSystem getDefault()
  static FileSystem getFileSystem(URI uri)
  static FileSystem newFileSystem(URI uri, Map<String, ?> env) throws IOException
  static FileSystem newFileSystem(URI uri, Map<String, ?> env, ClassLoader loader) throws IOException
  static FileSystem newFileSystem(Path path, ClassLoader loader) throws IOException
  static FileSystem newFileSystem(Path path, Map<String, ?> env) throws IOException
  static FileSystem newFileSystem(Path path) throws IOException
  static FileSystem newFileSystem(Path path, Map<String, ?> env, ClassLoader loader) throws IOException
hidden class java.nio.file.FileTreeIterator implements Iterator<Event>, Closeable
  boolean hasNext()
  Event next()
  void close()
hidden class java.nio.file.FileTreeWalker implements Closeable
  void close()
enum java.nio.file.FileVisitOption
  FOLLOW_LINKS
enum java.nio.file.FileVisitResult
  CONTINUE
  TERMINATE
  SKIP_SUBTREE
  SKIP_SIBLINGS
interface java.nio.file.FileVisitor<T>
  abstract FileVisitResult preVisitDirectory(T dir, BasicFileAttributes attrs) throws IOException
  abstract FileVisitResult visitFile(T file, BasicFileAttributes attrs) throws IOException
  abstract FileVisitResult visitFileFailed(T file, IOException exc) throws IOException
  abstract FileVisitResult postVisitDirectory(T dir, IOException exc) throws IOException
final class java.nio.file.Files
  static InputStream newInputStream(Path path, OpenOption... options) throws IOException
  static OutputStream newOutputStream(Path path, OpenOption... options) throws IOException
  static SeekableByteChannel newByteChannel(Path path, Set<? extends OpenOption> options, FileAttribute<?>... attrs) throws IOException
  static SeekableByteChannel newByteChannel(Path path, OpenOption... options) throws IOException
  static DirectoryStream<Path> newDirectoryStream(Path dir) throws IOException
  static DirectoryStream<Path> newDirectoryStream(Path dir, String glob) throws IOException
  static DirectoryStream<Path> newDirectoryStream(Path dir, DirectoryStream.Filter<? super Path> filter) throws IOException
  static Path createFile(Path path, FileAttribute<?>... attrs) throws IOException
  static Path createDirectory(Path dir, FileAttribute<?>... attrs) throws IOException
  static Path createDirectories(Path dir, FileAttribute<?>... attrs) throws IOException
  static Path createTempFile(Path dir, String prefix, String suffix, FileAttribute<?>... attrs) throws IOException
  static Path createTempFile(String prefix, String suffix, FileAttribute<?>... attrs) throws IOException
  static Path createTempDirectory(Path dir, String prefix, FileAttribute<?>... attrs) throws IOException
  static Path createTempDirectory(String prefix, FileAttribute<?>... attrs) throws IOException
  static Path createSymbolicLink(Path link, Path target, FileAttribute<?>... attrs) throws IOException
  static Path createLink(Path link, Path existing) throws IOException
  static void delete(Path path) throws IOException
  static boolean deleteIfExists(Path path) throws IOException
  static Path copy(Path source, Path target, CopyOption... options) throws IOException
  static Path move(Path source, Path target, CopyOption... options) throws IOException
  static Path readSymbolicLink(Path link) throws IOException
  static FileStore getFileStore(Path path) throws IOException
  static boolean isSameFile(Path path, Path path2) throws IOException
  static long mismatch(Path path, Path path2) throws IOException
  static boolean isHidden(Path path) throws IOException
  static String probeContentType(Path path) throws IOException
  static <V extends FileAttributeView> V getFileAttributeView(Path path, Class<V> type, LinkOption... options)
  static <A extends BasicFileAttributes> A readAttributes(Path path, Class<A> type, LinkOption... options) throws IOException
  static Path setAttribute(Path path, String attribute, Object value, LinkOption... options) throws IOException
  static Object getAttribute(Path path, String attribute, LinkOption... options) throws IOException
  static Map<String, Object> readAttributes(Path path, String attributes, LinkOption... options) throws IOException
  static Set<PosixFilePermission> getPosixFilePermissions(Path path, LinkOption... options) throws IOException
  static Path setPosixFilePermissions(Path path, Set<PosixFilePermission> perms) throws IOException
  static UserPrincipal getOwner(Path path, LinkOption... options) throws IOException
  static Path setOwner(Path path, UserPrincipal owner) throws IOException
  static boolean isSymbolicLink(Path path)
  static boolean isDirectory(Path path, LinkOption... options)
  static boolean isRegularFile(Path path, LinkOption... options)
  static FileTime getLastModifiedTime(Path path, LinkOption... options) throws IOException
  static Path setLastModifiedTime(Path path, FileTime time) throws IOException
  static long size(Path path) throws IOException
  static boolean exists(Path path, LinkOption... options)
  static boolean notExists(Path path, LinkOption... options)
  static boolean isReadable(Path path)
  static boolean isWritable(Path path)
  static boolean isExecutable(Path path)
  static Path walkFileTree(Path start, Set<FileVisitOption> options, int maxDepth, FileVisitor<? super Path> visitor) throws IOException
  static Path walkFileTree(Path start, FileVisitor<? super Path> visitor) throws IOException
  static BufferedReader newBufferedReader(Path path, Charset cs) throws IOException
  static BufferedReader newBufferedReader(Path path) throws IOException
  static BufferedWriter newBufferedWriter(Path path, Charset cs, OpenOption... options) throws IOException
  static BufferedWriter newBufferedWriter(Path path, OpenOption... options) throws IOException
  static long copy(InputStream in, Path target, CopyOption... options) throws IOException
  static long copy(Path source, OutputStream out) throws IOException
  static byte[] readAllBytes(Path path) throws IOException
  static String readString(Path path) throws IOException
  static String readString(Path path, Charset cs) throws IOException
  static List<String> readAllLines(Path path, Charset cs) throws IOException
  static List<String> readAllLines(Path path) throws IOException
  static Path write(Path path, byte[] bytes, OpenOption... options) throws IOException
  static Path write(Path path, Iterable<? extends CharSequence> lines, Charset cs, OpenOption... options) throws IOException
  static Path write(Path path, Iterable<? extends CharSequence> lines, OpenOption... options) throws IOException
  static Path writeString(Path path, CharSequence csq, OpenOption... options) throws IOException
  static Path writeString(Path path, CharSequence csq, Charset cs, OpenOption... options) throws IOException
  static Stream<Path> list(Path dir) throws IOException
  static Stream<Path> walk(Path start, int maxDepth, FileVisitOption... options) throws IOException
  static Stream<Path> walk(Path start, FileVisitOption... options) throws IOException
  static Stream<Path> find(Path start, int maxDepth, BiPredicate<Path, BasicFileAttributes> matcher, FileVisitOption... options) throws IOException
  static Stream<String> lines(Path path, Charset cs) throws IOException
  static Stream<String> lines(Path path) throws IOException
class java.nio.file.InvalidPathException extends IllegalArgumentException
  new(String input, String reason, int index)
  new(String input, String reason)
  String getInput()
  String getReason()
  int getIndex()
  String getMessage()
enum java.nio.file.LinkOption implements OpenOption, CopyOption
  NOFOLLOW_LINKS
final class java.nio.file.LinkPermission extends BasicPermission
  new(String name)
  new(String name, String actions)
class java.nio.file.NoSuchFileException extends FileSystemException
  new(String file)
  new(String file, String other, String reason)
class java.nio.file.NotDirectoryException extends FileSystemException
  new(String file)
class java.nio.file.NotLinkException extends FileSystemException
  new(String file)
  new(String file, String other, String reason)
interface java.nio.file.OpenOption
interface java.nio.file.Path extends Comparable<Path>, Iterable<Path>, Watchable
  static Path of(String first, String... more)
  static Path of(URI uri)
  abstract FileSystem getFileSystem()
  abstract boolean isAbsolute()
  abstract Path getRoot()
  abstract Path getFileName()
  abstract Path getParent()
  abstract int getNameCount()
  abstract Path getName(int index)
  abstract Path subpath(int beginIndex, int endIndex)
  abstract boolean startsWith(Path other)
  default boolean startsWith(String other)
  abstract boolean endsWith(Path other)
  default boolean endsWith(String other)
  abstract Path normalize()
  abstract Path resolve(Path other)
  default Path resolve(String other)
  default Path resolveSibling(Path other)
  default Path resolveSibling(String other)
  abstract Path relativize(Path other)
  abstract URI toUri()
  abstract Path toAbsolutePath()
  abstract Path toRealPath(LinkOption... options) throws IOException
  default File toFile()
  abstract WatchKey register(WatchService watcher, WatchEvent.Kind<?>[] events, WatchEvent.Modifier... modifiers) throws IOException
  default WatchKey register(WatchService watcher, WatchEvent.Kind<?>... events) throws IOException
  default Iterator<Path> iterator()
  abstract int compareTo(Path other)
  abstract boolean equals(Object other)
  abstract int hashCode()
  abstract String toString()
interface java.nio.file.PathMatcher
  abstract boolean matches(Path path)
final class java.nio.file.Paths
  static Path get(String first, String... more)
  static Path get(URI uri)
class java.nio.file.ProviderMismatchException extends java.lang.IllegalArgumentException
  new()
  new(String msg)
class java.nio.file.ProviderNotFoundException extends RuntimeException
  new()
  new(String msg)
class java.nio.file.ReadOnlyFileSystemException extends UnsupportedOperationException
  new()
interface java.nio.file.SecureDirectoryStream<T> extends DirectoryStream<T>
  abstract SecureDirectoryStream<T> newDirectoryStream(T path, LinkOption... options) throws IOException
  abstract SeekableByteChannel newByteChannel(T path, Set<? extends OpenOption> options, FileAttribute<?>... attrs) throws IOException
  abstract void deleteFile(T path) throws IOException
  abstract void deleteDirectory(T path) throws IOException
  abstract void move(T srcpath, SecureDirectoryStream<T> targetdir, T targetpath) throws IOException
  abstract <V extends FileAttributeView> V getFileAttributeView(Class<V> type)
  abstract <V extends FileAttributeView> V getFileAttributeView(T path, Class<V> type, LinkOption... options)
class java.nio.file.SimpleFileVisitor<T> implements FileVisitor<T>
  protected new()
  FileVisitResult preVisitDirectory(T dir, BasicFileAttributes attrs) throws IOException
  FileVisitResult visitFile(T file, BasicFileAttributes attrs) throws IOException
  FileVisitResult visitFileFailed(T file, IOException exc) throws IOException
  FileVisitResult postVisitDirectory(T dir, IOException exc) throws IOException
enum java.nio.file.StandardCopyOption implements CopyOption
  REPLACE_EXISTING
  COPY_ATTRIBUTES
  ATOMIC_MOVE
enum java.nio.file.StandardOpenOption implements OpenOption
  READ
  WRITE
  APPEND
  TRUNCATE_EXISTING
  CREATE
  CREATE_NEW
  DELETE_ON_CLOSE
  SPARSE
  SYNC
  DSYNC
final class java.nio.file.StandardWatchEventKinds
  static final WatchEvent.Kind<Object> OVERFLOW
  static final WatchEvent.Kind<Path> ENTRY_CREATE
  static final WatchEvent.Kind<Path> ENTRY_DELETE
  static final WatchEvent.Kind<Path> ENTRY_MODIFY
hidden class java.nio.file.TempFileHelper
interface java.nio.file.WatchEvent<T>
  abstract Kind<T> kind()
  abstract int count()
  abstract T context()
interface java.nio.file.WatchEvent.Kind<T>
  abstract String name()
  abstract Class<T> type()
interface java.nio.file.WatchEvent.Modifier
  abstract String name()
interface java.nio.file.WatchKey
  abstract boolean isValid()
  abstract List<WatchEvent<?>> pollEvents()
  abstract boolean reset()
  abstract void cancel()
  abstract Watchable watchable()
interface java.nio.file.WatchService extends Closeable
  abstract void close() throws IOException
  abstract WatchKey poll()
  abstract WatchKey poll(long timeout, TimeUnit unit) throws InterruptedException
  abstract WatchKey take() throws InterruptedException
interface java.nio.file.Watchable
  abstract WatchKey register(WatchService watcher, WatchEvent.Kind<?>[] events, WatchEvent.Modifier... modifiers) throws IOException
  abstract WatchKey register(WatchService watcher, WatchEvent.Kind<?>... events) throws IOException
class java.text.Annotation
  new(Object value)
  Object getValue()
  String toString()
interface java.text.AttributedCharacterIterator extends CharacterIterator
  abstract int getRunStart()
  abstract int getRunStart(Attribute attribute)
  abstract int getRunStart(Set<? extends Attribute> attributes)
  abstract int getRunLimit()
  abstract int getRunLimit(Attribute attribute)
  abstract int getRunLimit(Set<? extends Attribute> attributes)
  abstract Map<Attribute, Object> getAttributes()
  abstract Object getAttribute(Attribute attribute)
  abstract Set<Attribute> getAllAttributeKeys()
class java.text.AttributedCharacterIterator.Attribute implements Serializable
  protected new(String name)
  final boolean equals(Object obj)
  final int hashCode()
  String toString()
  protected String getName()
  protected Object readResolve() throws InvalidObjectException
  static final Attribute LANGUAGE
  static final Attribute READING
  static final Attribute INPUT_METHOD_SEGMENT
class java.text.AttributedString
  new(String text)
  new(String text, Map<? extends Attribute, ?> attributes)
  new(AttributedCharacterIterator text)
  new(AttributedCharacterIterator text, int beginIndex, int endIndex)
  new(AttributedCharacterIterator text, int beginIndex, int endIndex, Attribute[] attributes)
  void addAttribute(Attribute attribute, Object value)
  void addAttribute(Attribute attribute, Object value, int beginIndex, int endIndex)
  void addAttributes(Map<? extends Attribute, ?> attributes, int beginIndex, int endIndex)
  AttributedCharacterIterator getIterator()
  AttributedCharacterIterator getIterator(Attribute[] attributes)
  AttributedCharacterIterator getIterator(Attribute[] attributes, int beginIndex, int endIndex)
hidden class java.text.AttributeEntry implements Map.Entry<Attribute, Object>
  boolean equals(Object o)
  Attribute getKey()
  Object getValue()
  Object setValue(Object newValue)
  int hashCode()
  String toString()
final class java.text.Bidi
  static final int DIRECTION_LEFT_TO_RIGHT = 0
  static final int DIRECTION_RIGHT_TO_LEFT = 1
  static final int DIRECTION_DEFAULT_LEFT_TO_RIGHT = -2
  static final int DIRECTION_DEFAULT_RIGHT_TO_LEFT = -1
  new(String paragraph, int flags)
  new(AttributedCharacterIterator paragraph)
  new(char[] text, int textStart, byte[] embeddings, int embStart, int paragraphLength, int flags)
  Bidi createLineBidi(int lineStart, int lineLimit)
  boolean isMixed()
  boolean isLeftToRight()
  boolean isRightToLeft()
  int getLength()
  boolean baseIsLeftToRight()
  int getBaseLevel()
  int getLevelAt(int offset)
  int getRunCount()
  int getRunLevel(int run)
  int getRunStart(int run)
  int getRunLimit(int run)
  static boolean requiresBidi(char[] text, int start, int limit)
  static void reorderVisually(byte[] levels, int levelStart, Object[] objects, int objectStart, int count)
  String toString()
abstract class java.text.BreakIterator implements Cloneable
  protected new()
  Object clone()
  static final int DONE = -1
  abstract int first()
  abstract int last()
  abstract int next(int n)
  abstract int next()
  abstract int previous()
  abstract int following(int offset)
  int preceding(int offset)
  boolean isBoundary(int offset)
  abstract int current()
  abstract CharacterIterator getText()
  void setText(String newText)
  abstract void setText(CharacterIterator newText)
  static BreakIterator getWordInstance()
  static BreakIterator getWordInstance(Locale locale)
  static BreakIterator getLineInstance()
  static BreakIterator getLineInstance(Locale locale)
  static BreakIterator getCharacterInstance()
  static BreakIterator getCharacterInstance(Locale locale)
  static BreakIterator getSentenceInstance()
  static BreakIterator getSentenceInstance(Locale locale)
  static Locale[] getAvailableLocales()
hidden class java.text.CalendarBuilder
  static final int WEEK_YEAR = FIELD_COUNT
  static final int ISO_DAY_OF_WEEK = 1000
  String toString()
interface java.text.CharacterIterator extends Cloneable
  static final char DONE = '\\uFFFF'
  abstract char first()
  abstract char last()
  abstract char current()
  abstract char next()
  abstract char previous()
  abstract char setIndex(int position)
  abstract int getBeginIndex()
  abstract int getEndIndex()
  abstract int getIndex()
  abstract Object clone()
hidden class java.text.CharacterIteratorFieldDelegate implements Format.FieldDelegate
  void formatted(Format.Field attr, Object value, int start, int end, StringBuffer buffer)
  void formatted(int fieldID, Format.Field attr, Object value, int start, int end, StringBuffer buffer)
  AttributedCharacterIterator getIterator(String string)
class java.text.ChoiceFormat extends NumberFormat
  void applyPattern(String newPattern)
  String toPattern()
  new(String newPattern)
  new(double[] limits, String[] formats)
  void setChoices(double[] limits, String[] formats)
  double[] getLimits()
  Object[] getFormats()
  StringBuffer format(long number, StringBuffer toAppendTo, FieldPosition status)
  StringBuffer format(double number, StringBuffer toAppendTo, FieldPosition status)
  Number parse(String text, ParsePosition status)
  static final double nextDouble(double d)
  static final double previousDouble(double d)
  Object clone()
  int hashCode()
  boolean equals(Object obj)
  static double nextDouble(double d, boolean positive)
final class java.text.CollationElementIterator
  static final int NULLORDER = 0xffffffff
  void reset()
  int next()
  int previous()
  static final int primaryOrder(int order)
  static final short secondaryOrder(int order)
  static final short tertiaryOrder(int order)
  void setOffset(int newOffset)
  int getOffset()
  int getMaxExpansion(int order)
  void setText(String source)
  void setText(CharacterIterator source)
abstract class java.text.CollationKey implements Comparable<CollationKey>
  abstract int compareTo(CollationKey target)
  String getSourceString()
  abstract byte[] toByteArray()
  protected new(String source)
abstract class java.text.Collator implements java.util.Comparator<Object>, Cloneable
  static final int PRIMARY = 0
  static final int SECONDARY = 1
  static final int TERTIARY = 2
  static final int IDENTICAL = 3
  static final int NO_DECOMPOSITION = 0
  static final int CANONICAL_DECOMPOSITION = 1
  static final int FULL_DECOMPOSITION = 2
  static Collator getInstance()
  static Collator getInstance(Locale desiredLocale)
  abstract int compare(String source, String target)
  int compare(Object o1, Object o2)
  abstract CollationKey getCollationKey(String source)
  boolean equals(String source, String target)
  int getStrength()
  void setStrength(int newStrength)
  int getDecomposition()
  void setDecomposition(int decompositionMode)
  static Locale[] getAvailableLocales()
  Object clone()
  boolean equals(Object that)
  abstract int hashCode()
  protected new()
final class java.text.CompactNumberFormat extends NumberFormat
  new(String decimalPattern, DecimalFormatSymbols symbols, String[] compactPatterns)
  new(String decimalPattern, DecimalFormatSymbols symbols, String[] compactPatterns, String pluralRules)
  final StringBuffer format(Object number, StringBuffer toAppendTo, FieldPosition fieldPosition)
  StringBuffer format(double number, StringBuffer result, FieldPosition fieldPosition)
  StringBuffer format(long number, StringBuffer result, FieldPosition fieldPosition)
  AttributedCharacterIterator formatToCharacterIterator(Object obj)
  Number parse(String text, ParsePosition pos)
  void setMaximumIntegerDigits(int newValue)
  void setMinimumIntegerDigits(int newValue)
  void setMinimumFractionDigits(int newValue)
  void setMaximumFractionDigits(int newValue)
  RoundingMode getRoundingMode()
  void setRoundingMode(RoundingMode roundingMode)
  int getGroupingSize()
  void setGroupingSize(int newValue)
  boolean isGroupingUsed()
  void setGroupingUsed(boolean newValue)
  boolean isParseIntegerOnly()
  void setParseIntegerOnly(boolean value)
  boolean isParseBigDecimal()
  void setParseBigDecimal(boolean newValue)
  boolean equals(Object obj)
  int hashCode()
  CompactNumberFormat clone()
abstract class java.text.DateFormat extends Format
  protected Calendar calendar
  protected NumberFormat numberFormat
  static final int ERA_FIELD = 0
  static final int YEAR_FIELD = 1
  static final int MONTH_FIELD = 2
  static final int DATE_FIELD = 3
  static final int HOUR_OF_DAY1_FIELD = 4
  static final int HOUR_OF_DAY0_FIELD = 5
  static final int MINUTE_FIELD = 6
  static final int SECOND_FIELD = 7
  static final int MILLISECOND_FIELD = 8
  static final int DAY_OF_WEEK_FIELD = 9
  static final int DAY_OF_YEAR_FIELD = 10
  static final int DAY_OF_WEEK_IN_MONTH_FIELD = 11
  static final int WEEK_OF_YEAR_FIELD = 12
  static final int WEEK_OF_MONTH_FIELD = 13
  static final int AM_PM_FIELD = 14
  static final int HOUR1_FIELD = 15
  static final int HOUR0_FIELD = 16
  static final int TIMEZONE_FIELD = 17
  final StringBuffer format(Object obj, StringBuffer toAppendTo, FieldPosition fieldPosition)
  abstract StringBuffer format(Date date, StringBuffer toAppendTo, FieldPosition fieldPosition)
  final String format(Date date)
  Date parse(String source) throws ParseException
  abstract Date parse(String source, ParsePosition pos)
  Object parseObject(String source, ParsePosition pos)
  static final int FULL = 0
  static final int LONG = 1
  static final int MEDIUM = 2
  static final int SHORT = 3
  static final int DEFAULT = MEDIUM
  static final DateFormat getTimeInstance()
  static final DateFormat getTimeInstance(int style)
  static final DateFormat getTimeInstance(int style, Locale aLocale)
  static final DateFormat getDateInstance()
  static final DateFormat getDateInstance(int style)
  static final DateFormat getDateInstance(int style, Locale aLocale)
  static final DateFormat getDateTimeInstance()
  static final DateFormat getDateTimeInstance(int dateStyle, int timeStyle)
  static final DateFormat getDateTimeInstance(int dateStyle, int timeStyle, Locale aLocale)
  static final DateFormat getInstance()
  static Locale[] getAvailableLocales()
  void setCalendar(Calendar newCalendar)
  Calendar getCalendar()
  void setNumberFormat(NumberFormat newNumberFormat)
  NumberFormat getNumberFormat()
  void setTimeZone(TimeZone zone)
  TimeZone getTimeZone()
  void setLenient(boolean lenient)
  boolean isLenient()
  int hashCode()
  boolean equals(Object obj)
  Object clone()
  protected new()
class java.text.DateFormat.Field extends Format.Field
  static Field ofCalendarField(int calendarField)
  protected new(String name, int calendarField)
  int getCalendarField()
  protected Object readResolve() throws InvalidObjectException
  static final Field ERA
  static final Field YEAR
  static final Field MONTH
  static final Field DAY_OF_MONTH
  static final Field HOUR_OF_DAY1
  static final Field HOUR_OF_DAY0
  static final Field MINUTE
  static final Field SECOND
  static final Field MILLISECOND
  static final Field DAY_OF_WEEK
  static final Field DAY_OF_YEAR
  static final Field DAY_OF_WEEK_IN_MONTH
  static final Field WEEK_OF_YEAR
  static final Field WEEK_OF_MONTH
  static final Field AM_PM
  static final Field HOUR1
  static final Field HOUR0
  static final Field TIME_ZONE
class java.text.DateFormatSymbols implements Serializable, Cloneable
  new()
  new(Locale locale)
  static Locale[] getAvailableLocales()
  static final DateFormatSymbols getInstance()
  static final DateFormatSymbols getInstance(Locale locale)
  String[] getEras()
  void setEras(String[] newEras)
  String[] getMonths()
  void setMonths(String[] newMonths)
  String[] getShortMonths()
  void setShortMonths(String[] newShortMonths)
  String[] getWeekdays()
  void setWeekdays(String[] newWeekdays)
  String[] getShortWeekdays()
  void setShortWeekdays(String[] newShortWeekdays)
  String[] getAmPmStrings()
  void setAmPmStrings(String[] newAmpms)
  String[][] getZoneStrings()
  void setZoneStrings(String[][] newZoneStrings)
  String getLocalPatternChars()
  void setLocalPatternChars(String newLocalPatternChars)
  Object clone()
  int hashCode()
  boolean equals(Object obj)
class java.text.DecimalFormat extends NumberFormat
  new()
  new(String pattern)
  new(String pattern, DecimalFormatSymbols symbols)
  final StringBuffer format(Object number, StringBuffer toAppendTo, FieldPosition pos)
  StringBuffer format(double number, StringBuffer result, FieldPosition fieldPosition)
  StringBuffer format(long number, StringBuffer result, FieldPosition fieldPosition)
  AttributedCharacterIterator formatToCharacterIterator(Object obj)
  Number parse(String text, ParsePosition pos)
  DecimalFormatSymbols getDecimalFormatSymbols()
  void setDecimalFormatSymbols(DecimalFormatSymbols newSymbols)
  String getPositivePrefix()
  void setPositivePrefix(String newValue)
  String getNegativePrefix()
  void setNegativePrefix(String newValue)
  String getPositiveSuffix()
  void setPositiveSuffix(String newValue)
  String getNegativeSuffix()
  void setNegativeSuffix(String newValue)
  int getMultiplier()
  void setMultiplier(int newValue)
  void setGroupingUsed(boolean newValue)
  int getGroupingSize()
  void setGroupingSize(int newValue)
  boolean isDecimalSeparatorAlwaysShown()
  void setDecimalSeparatorAlwaysShown(boolean newValue)
  boolean isParseBigDecimal()
  void setParseBigDecimal(boolean newValue)
  Object clone()
  boolean equals(Object obj)
  int hashCode()
  String toPattern()
  String toLocalizedPattern()
  void applyPattern(String pattern)
  void applyLocalizedPattern(String pattern)
  void setMaximumIntegerDigits(int newValue)
  void setMinimumIntegerDigits(int newValue)
  void setMaximumFractionDigits(int newValue)
  void setMinimumFractionDigits(int newValue)
  int getMaximumIntegerDigits()
  int getMinimumIntegerDigits()
  int getMaximumFractionDigits()
  int getMinimumFractionDigits()
  Currency getCurrency()
  void setCurrency(Currency currency)
  RoundingMode getRoundingMode()
  void setRoundingMode(RoundingMode roundingMode)
class java.text.DecimalFormatSymbols implements Cloneable, Serializable
  new()
  new(Locale locale)
  static Locale[] getAvailableLocales()
  static final DecimalFormatSymbols getInstance()
  static final DecimalFormatSymbols getInstance(Locale locale)
  Locale getLocale()
  char getZeroDigit()
  void setZeroDigit(char zeroDigit)
  char getGroupingSeparator()
  void setGroupingSeparator(char groupingSeparator)
  char getDecimalSeparator()
  void setDecimalSeparator(char decimalSeparator)
  char getPerMill()
  void setPerMill(char perMill)
  char getPercent()
  void setPercent(char percent)
  char getDigit()
  void setDigit(char digit)
  char getPatternSeparator()
  void setPatternSeparator(char patternSeparator)
  String getInfinity()
  void setInfinity(String infinity)
  String getNaN()
  void setNaN(String NaN)
  char getMinusSign()
  void setMinusSign(char minusSign)
  String getCurrencySymbol()
  void setCurrencySymbol(String currency)
  String getInternationalCurrencySymbol()
  void setInternationalCurrencySymbol(String currencyCode)
  Currency getCurrency()
  void setCurrency(Currency currency)
  char getMonetaryDecimalSeparator()
  void setMonetaryDecimalSeparator(char sep)
  String getExponentSeparator()
  void setExponentSeparator(String exp)
  char getMonetaryGroupingSeparator()
  void setMonetaryGroupingSeparator(char monetaryGroupingSeparator)
  Object clone()
  boolean equals(Object obj)
  int hashCode()
hidden final class java.text.DigitList implements Cloneable
  static final int MAX_COUNT = 19
  int decimalAt
  int count
  char[] digits
  void clear()
  void append(char digit)
  final double getDouble()
  final long getLong()
  final BigDecimal getBigDecimal()
  boolean equals(Object obj)
  int hashCode()
  Object clone()
  String toString()
hidden class java.text.DontCareFieldPosition extends FieldPosition
hidden final class java.text.EntryPair
  String entryName
  int value
  boolean fwd
  new(String name, int value)
  new(String name, int value, boolean fwd)
class java.text.FieldPosition
  new(int field)
  new(Format.Field attribute)
  new(Format.Field attribute, int fieldID)
  Format.Field getFieldAttribute()
  int getField()
  int getBeginIndex()
  int getEndIndex()
  void setBeginIndex(int bi)
  void setEndIndex(int ei)
  boolean equals(Object obj)
  int hashCode()
  String toString()
abstract class java.text.Format implements Serializable, Cloneable
  protected new()
  final String format(Object obj)
  abstract StringBuffer format(Object obj, StringBuffer toAppendTo, FieldPosition pos)
  AttributedCharacterIterator formatToCharacterIterator(Object obj)
  abstract Object parseObject(String source, ParsePosition pos)
  Object parseObject(String source) throws ParseException
  Object clone()
class java.text.Format.Field extends AttributedCharacterIterator.Attribute
  protected new(String name)
hidden final class java.text.MergeCollation
  new(String pattern) throws ParseException
  String getPattern()
  String getPattern(boolean withWhiteSpace)
  String emitPattern()
  String emitPattern(boolean withWhiteSpace)
  void setPattern(String pattern) throws ParseException
  void addPattern(String pattern) throws ParseException
  int getCount()
  PatternEntry getItemAt(int index)
class java.text.MessageFormat extends Format
  new(String pattern)
  new(String pattern, Locale locale)
  void setLocale(Locale locale)
  Locale getLocale()
  void applyPattern(String pattern)
  String toPattern()
  void setFormatsByArgumentIndex(Format[] newFormats)
  void setFormats(Format[] newFormats)
  void setFormatByArgumentIndex(int argumentIndex, Format newFormat)
  void setFormat(int formatElementIndex, Format newFormat)
  Format[] getFormatsByArgumentIndex()
  Format[] getFormats()
  final StringBuffer format(Object[] arguments, StringBuffer result, FieldPosition pos)
  static String format(String pattern, Object... arguments)
  final StringBuffer format(Object arguments, StringBuffer result, FieldPosition pos)
  AttributedCharacterIterator formatToCharacterIterator(Object arguments)
  Object[] parse(String source, ParsePosition pos)
  Object[] parse(String source) throws ParseException
  Object parseObject(String source, ParsePosition pos)
  Object clone()
  boolean equals(Object obj)
  int hashCode()
class java.text.MessageFormat.Field extends Format.Field
  protected new(String name)
  protected Object readResolve() throws InvalidObjectException
  static final Field ARGUMENT
final class java.text.Normalizer
  static String normalize(CharSequence src, Form form)
  static boolean isNormalized(CharSequence src, Form form)
enum java.text.Normalizer.Form
  NFD
  NFC
  NFKD
  NFKC
abstract class java.text.NumberFormat extends Format
  static final int INTEGER_FIELD = 0
  static final int FRACTION_FIELD = 1
  protected new()
  StringBuffer format(Object number, StringBuffer toAppendTo, FieldPosition pos)
  final Object parseObject(String source, ParsePosition pos)
  final String format(double number)
  final String format(long number)
  abstract StringBuffer format(double number, StringBuffer toAppendTo, FieldPosition pos)
  abstract StringBuffer format(long number, StringBuffer toAppendTo, FieldPosition pos)
  abstract Number parse(String source, ParsePosition parsePosition)
  Number parse(String source) throws ParseException
  boolean isParseIntegerOnly()
  void setParseIntegerOnly(boolean value)
  static final NumberFormat getInstance()
  static NumberFormat getInstance(Locale inLocale)
  static final NumberFormat getNumberInstance()
  static NumberFormat getNumberInstance(Locale inLocale)
  static final NumberFormat getIntegerInstance()
  static NumberFormat getIntegerInstance(Locale inLocale)
  static final NumberFormat getCurrencyInstance()
  static NumberFormat getCurrencyInstance(Locale inLocale)
  static final NumberFormat getPercentInstance()
  static NumberFormat getPercentInstance(Locale inLocale)
  static NumberFormat getCompactNumberInstance()
  static NumberFormat getCompactNumberInstance(Locale locale, NumberFormat.Style formatStyle)
  static Locale[] getAvailableLocales()
  int hashCode()
  boolean equals(Object obj)
  Object clone()
  boolean isGroupingUsed()
  void setGroupingUsed(boolean newValue)
  int getMaximumIntegerDigits()
  void setMaximumIntegerDigits(int newValue)
  int getMinimumIntegerDigits()
  void setMinimumIntegerDigits(int newValue)
  int getMaximumFractionDigits()
  void setMaximumFractionDigits(int newValue)
  int getMinimumFractionDigits()
  void setMinimumFractionDigits(int newValue)
  Currency getCurrency()
  void setCurrency(Currency currency)
  RoundingMode getRoundingMode()
  void setRoundingMode(RoundingMode roundingMode)
class java.text.NumberFormat.Field extends Format.Field
  protected new(String name)
  protected Object readResolve() throws InvalidObjectException
  static final Field INTEGER
  static final Field FRACTION
  static final Field EXPONENT
  static final Field DECIMAL_SEPARATOR
  static final Field SIGN
  static final Field GROUPING_SEPARATOR
  static final Field EXPONENT_SYMBOL
  static final Field PERCENT
  static final Field PERMILLE
  static final Field CURRENCY
  static final Field EXPONENT_SIGN
  static final Field PREFIX
  static final Field SUFFIX
enum java.text.NumberFormat.Style
  SHORT
  LONG
class java.text.ParseException extends Exception
  new(String s, int errorOffset)
  int getErrorOffset()
class java.text.ParsePosition
  int getIndex()
  void setIndex(int index)
  new(int index)
  void setErrorIndex(int ei)
  int getErrorIndex()
  boolean equals(Object obj)
  int hashCode()
  String toString()
hidden class java.text.PatternEntry
  boolean equals(Object obj)
  int hashCode()
  String toString()
hidden final class java.text.RBCollationTables
  new(String rules, int decmp) throws ParseException
  String getRules()
  boolean isFrenchSec()
  boolean isSEAsianSwapping()
hidden final class java.text.RBTableBuilder
  new(RBCollationTables.BuildAPI tables)
  void build(String pattern, int decmp) throws ParseException
hidden final class java.text.RuleBasedCollationKey extends CollationKey
  int compareTo(CollationKey target)
  boolean equals(Object target)
  int hashCode()
  byte[] toByteArray()
class java.text.RuleBasedCollator extends Collator
  new(String rules) throws ParseException
  String getRules()
  CollationElementIterator getCollationElementIterator(String source)
  CollationElementIterator getCollationElementIterator(CharacterIterator source)
  int compare(String source, String target)
  CollationKey getCollationKey(String source)
  Object clone()
  boolean equals(Object obj)
  int hashCode()
class java.text.SimpleDateFormat extends DateFormat
  new()
  new(String pattern)
  new(String pattern, Locale locale)
  new(String pattern, DateFormatSymbols formatSymbols)
  void set2DigitYearStart(Date startDate)
  Date get2DigitYearStart()
  StringBuffer format(Date date, StringBuffer toAppendTo, FieldPosition pos)
  AttributedCharacterIterator formatToCharacterIterator(Object obj)
  Date parse(String text, ParsePosition pos)
  String toPattern()
  String toLocalizedPattern()
  void applyPattern(String pattern)
  void applyLocalizedPattern(String pattern)
  DateFormatSymbols getDateFormatSymbols()
  void setDateFormatSymbols(DateFormatSymbols newFormatSymbols)
  Object clone()
  int hashCode()
  boolean equals(Object obj)
final class java.text.StringCharacterIterator implements CharacterIterator
  new(String text)
  new(String text, int pos)
  new(String text, int begin, int end, int pos)
  void setText(String text)
  char first()
  char last()
  char setIndex(int p)
  char current()
  char next()
  char previous()
  int getBeginIndex()
  int getEndIndex()
  int getIndex()
  boolean equals(Object obj)
  int hashCode()
  Object clone()
abstract class java.time.Clock implements InstantSource
  static Clock systemUTC()
  static Clock systemDefaultZone()
  static Clock system(ZoneId zone)
  static Clock tickMillis(ZoneId zone)
  static Clock tickSeconds(ZoneId zone)
  static Clock tickMinutes(ZoneId zone)
  static Clock tick(Clock baseClock, Duration tickDuration)
  static Clock fixed(Instant fixedInstant, ZoneId zone)
  static Clock offset(Clock baseClock, Duration offsetDuration)
  protected new()
  abstract ZoneId getZone()
  abstract Clock withZone(ZoneId zone)
  long millis()
  abstract Instant instant()
  boolean equals(Object obj)
  int hashCode()
class java.time.DateTimeException extends RuntimeException
  new(String message)
  new(String message, Throwable cause)
enum java.time.DayOfWeek implements TemporalAccessor, TemporalAdjuster
  MONDAY
  TUESDAY
  WEDNESDAY
  THURSDAY
  FRIDAY
  SATURDAY
  SUNDAY
  static DayOfWeek of(int dayOfWeek)
  static DayOfWeek from(TemporalAccessor temporal)
  int getValue()
  String getDisplayName(TextStyle style, Locale locale)
  boolean isSupported(TemporalField field)
  ValueRange range(TemporalField field)
  int get(TemporalField field)
  long getLong(TemporalField field)
  DayOfWeek plus(long days)
  DayOfWeek minus(long days)
  <R> R query(TemporalQuery<R> query)
  Temporal adjustInto(Temporal temporal)
final class java.time.Duration implements TemporalAmount, Comparable<Duration>, Serializable
  static final Duration ZERO
  static Duration ofDays(long days)
  static Duration ofHours(long hours)
  static Duration ofMinutes(long minutes)
  static Duration ofSeconds(long seconds)
  static Duration ofSeconds(long seconds, long nanoAdjustment)
  static Duration ofMillis(long millis)
  static Duration ofNanos(long nanos)
  static Duration of(long amount, TemporalUnit unit)
  static Duration from(TemporalAmount amount)
  static Duration parse(CharSequence text)
  static Duration between(Temporal startInclusive, Temporal endExclusive)
  long get(TemporalUnit unit)
  List<TemporalUnit> getUnits()
  boolean isPositive()
  boolean isZero()
  boolean isNegative()
  long getSeconds()
  int getNano()
  Duration withSeconds(long seconds)
  Duration withNanos(int nanoOfSecond)
  Duration plus(Duration duration)
  Duration plus(long amountToAdd, TemporalUnit unit)
  Duration plusDays(long daysToAdd)
  Duration plusHours(long hoursToAdd)
  Duration plusMinutes(long minutesToAdd)
  Duration plusSeconds(long secondsToAdd)
  Duration plusMillis(long millisToAdd)
  Duration plusNanos(long nanosToAdd)
  Duration minus(Duration duration)
  Duration minus(long amountToSubtract, TemporalUnit unit)
  Duration minusDays(long daysToSubtract)
  Duration minusHours(long hoursToSubtract)
  Duration minusMinutes(long minutesToSubtract)
  Duration minusSeconds(long secondsToSubtract)
  Duration minusMillis(long millisToSubtract)
  Duration minusNanos(long nanosToSubtract)
  Duration multipliedBy(long multiplicand)
  Duration dividedBy(long divisor)
  long dividedBy(Duration divisor)
  Duration negated()
  Duration abs()
  Temporal addTo(Temporal temporal)
  Temporal subtractFrom(Temporal temporal)
  long toDays()
  long toHours()
  long toMinutes()
  long toSeconds()
  long toMillis()
  long toNanos()
  long toDaysPart()
  int toHoursPart()
  int toMinutesPart()
  int toSecondsPart()
  int toMillisPart()
  int toNanosPart()
  Duration truncatedTo(TemporalUnit unit)
  int compareTo(Duration otherDuration)
  boolean equals(Object other)
  int hashCode()
  String toString()
final class java.time.Instant implements Temporal, TemporalAdjuster, Comparable<Instant>, Serializable
  static final Instant EPOCH
  static final Instant MIN
  static final Instant MAX
  static Instant now()
  static Instant now(Clock clock)
  static Instant ofEpochSecond(long epochSecond)
  static Instant ofEpochSecond(long epochSecond, long nanoAdjustment)
  static Instant ofEpochMilli(long epochMilli)
  static Instant from(TemporalAccessor temporal)
  static Instant parse(CharSequence text)
  boolean isSupported(TemporalField field)
  boolean isSupported(TemporalUnit unit)
  ValueRange range(TemporalField field)
  int get(TemporalField field)
  long getLong(TemporalField field)
  long getEpochSecond()
  int getNano()
  Instant with(TemporalAdjuster adjuster)
  Instant with(TemporalField field, long newValue)
  Instant truncatedTo(TemporalUnit unit)
  Instant plus(TemporalAmount amountToAdd)
  Instant plus(long amountToAdd, TemporalUnit unit)
  Instant plusSeconds(long secondsToAdd)
  Instant plusMillis(long millisToAdd)
  Instant plusNanos(long nanosToAdd)
  Instant minus(TemporalAmount amountToSubtract)
  Instant minus(long amountToSubtract, TemporalUnit unit)
  Instant minusSeconds(long secondsToSubtract)
  Instant minusMillis(long millisToSubtract)
  Instant minusNanos(long nanosToSubtract)
  <R> R query(TemporalQuery<R> query)
  Temporal adjustInto(Temporal temporal)
  long until(Temporal endExclusive, TemporalUnit unit)
  OffsetDateTime atOffset(ZoneOffset offset)
  ZonedDateTime atZone(ZoneId zone)
  long toEpochMilli()
  int compareTo(Instant otherInstant)
  boolean isAfter(Instant otherInstant)
  boolean isBefore(Instant otherInstant)
  boolean equals(Object other)
  int hashCode()
  String toString()
interface java.time.InstantSource
  static InstantSource system()
  static InstantSource tick(InstantSource baseSource, Duration tickDuration)
  static InstantSource fixed(Instant fixedInstant)
  static InstantSource offset(InstantSource baseSource, Duration offsetDuration)
  abstract Instant instant()
  default long millis()
  default Clock withZone(ZoneId zone)
final class java.time.LocalDate implements Temporal, TemporalAdjuster, ChronoLocalDate, Serializable
  static final LocalDate MIN
  static final LocalDate MAX
  static final LocalDate EPOCH
  static LocalDate now()
  static LocalDate now(ZoneId zone)
  static LocalDate now(Clock clock)
  static LocalDate of(int year, Month month, int dayOfMonth)
  static LocalDate of(int year, int month, int dayOfMonth)
  static LocalDate ofYearDay(int year, int dayOfYear)
  static LocalDate ofInstant(Instant instant, ZoneId zone)
  static LocalDate ofEpochDay(long epochDay)
  static LocalDate from(TemporalAccessor temporal)
  static LocalDate parse(CharSequence text)
  static LocalDate parse(CharSequence text, DateTimeFormatter formatter)
  boolean isSupported(TemporalField field)
  boolean isSupported(TemporalUnit unit)
  ValueRange range(TemporalField field)
  int get(TemporalField field)
  long getLong(TemporalField field)
  IsoChronology getChronology()
  IsoEra getEra()
  int getYear()
  int getMonthValue()
  Month getMonth()
  int getDayOfMonth()
  int getDayOfYear()
  DayOfWeek getDayOfWeek()
  boolean isLeapYear()
  int lengthOfMonth()
  int lengthOfYear()
  LocalDate with(TemporalAdjuster adjuster)
  LocalDate with(TemporalField field, long newValue)
  LocalDate withYear(int year)
  LocalDate withMonth(int month)
  LocalDate withDayOfMonth(int dayOfMonth)
  LocalDate withDayOfYear(int dayOfYear)
  LocalDate plus(TemporalAmount amountToAdd)
  LocalDate plus(long amountToAdd, TemporalUnit unit)
  LocalDate plusYears(long yearsToAdd)
  LocalDate plusMonths(long monthsToAdd)
  LocalDate plusWeeks(long weeksToAdd)
  LocalDate plusDays(long daysToAdd)
  LocalDate minus(TemporalAmount amountToSubtract)
  LocalDate minus(long amountToSubtract, TemporalUnit unit)
  LocalDate minusYears(long yearsToSubtract)
  LocalDate minusMonths(long monthsToSubtract)
  LocalDate minusWeeks(long weeksToSubtract)
  LocalDate minusDays(long daysToSubtract)
  <R> R query(TemporalQuery<R> query)
  Temporal adjustInto(Temporal temporal)
  long until(Temporal endExclusive, TemporalUnit unit)
  Period until(ChronoLocalDate endDateExclusive)
  Stream<LocalDate> datesUntil(LocalDate endExclusive)
  Stream<LocalDate> datesUntil(LocalDate endExclusive, Period step)
  String format(DateTimeFormatter formatter)
  LocalDateTime atTime(LocalTime time)
  LocalDateTime atTime(int hour, int minute)
  LocalDateTime atTime(int hour, int minute, int second)
  LocalDateTime atTime(int hour, int minute, int second, int nanoOfSecond)
  OffsetDateTime atTime(OffsetTime time)
  LocalDateTime atStartOfDay()
  ZonedDateTime atStartOfDay(ZoneId zone)
  long toEpochDay()
  long toEpochSecond(LocalTime time, ZoneOffset offset)
  int compareTo(ChronoLocalDate other)
  boolean isAfter(ChronoLocalDate other)
  boolean isBefore(ChronoLocalDate other)
  boolean isEqual(ChronoLocalDate other)
  boolean equals(Object obj)
  int hashCode()
  String toString()
final class java.time.LocalDateTime implements Temporal, TemporalAdjuster, ChronoLocalDateTime<LocalDate>, Serializable
  static final LocalDateTime MIN
  static final LocalDateTime MAX
  static LocalDateTime now()
  static LocalDateTime now(ZoneId zone)
  static LocalDateTime now(Clock clock)
  static LocalDateTime of(int year, Month month, int dayOfMonth, int hour, int minute)
  static LocalDateTime of(int year, Month month, int dayOfMonth, int hour, int minute, int second)
  static LocalDateTime of(int year, Month month, int dayOfMonth, int hour, int minute, int second, int nanoOfSecond)
  static LocalDateTime of(int year, int month, int dayOfMonth, int hour, int minute)
  static LocalDateTime of(int year, int month, int dayOfMonth, int hour, int minute, int second)
  static LocalDateTime of(int year, int month, int dayOfMonth, int hour, int minute, int second, int nanoOfSecond)
  static LocalDateTime of(LocalDate date, LocalTime time)
  static LocalDateTime ofInstant(Instant instant, ZoneId zone)
  static LocalDateTime ofEpochSecond(long epochSecond, int nanoOfSecond, ZoneOffset offset)
  static LocalDateTime from(TemporalAccessor temporal)
  static LocalDateTime parse(CharSequence text)
  static LocalDateTime parse(CharSequence text, DateTimeFormatter formatter)
  boolean isSupported(TemporalField field)
  boolean isSupported(TemporalUnit unit)
  ValueRange range(TemporalField field)
  int get(TemporalField field)
  long getLong(TemporalField field)
  LocalDate toLocalDate()
  int getYear()
  int getMonthValue()
  Month getMonth()
  int getDayOfMonth()
  int getDayOfYear()
  DayOfWeek getDayOfWeek()
  LocalTime toLocalTime()
  int getHour()
  int getMinute()
  int getSecond()
  int getNano()
  LocalDateTime with(TemporalAdjuster adjuster)
  LocalDateTime with(TemporalField field, long newValue)
  LocalDateTime withYear(int year)
  LocalDateTime withMonth(int month)
  LocalDateTime withDayOfMonth(int dayOfMonth)
  LocalDateTime withDayOfYear(int dayOfYear)
  LocalDateTime withHour(int hour)
  LocalDateTime withMinute(int minute)
  LocalDateTime withSecond(int second)
  LocalDateTime withNano(int nanoOfSecond)
  LocalDateTime truncatedTo(TemporalUnit unit)
  LocalDateTime plus(TemporalAmount amountToAdd)
  LocalDateTime plus(long amountToAdd, TemporalUnit unit)
  LocalDateTime plusYears(long years)
  LocalDateTime plusMonths(long months)
  LocalDateTime plusWeeks(long weeks)
  LocalDateTime plusDays(long days)
  LocalDateTime plusHours(long hours)
  LocalDateTime plusMinutes(long minutes)
  LocalDateTime plusSeconds(long seconds)
  LocalDateTime plusNanos(long nanos)
  LocalDateTime minus(TemporalAmount amountToSubtract)
  LocalDateTime minus(long amountToSubtract, TemporalUnit unit)
  LocalDateTime minusYears(long years)
  LocalDateTime minusMonths(long months)
  LocalDateTime minusWeeks(long weeks)
  LocalDateTime minusDays(long days)
  LocalDateTime minusHours(long hours)
  LocalDateTime minusMinutes(long minutes)
  LocalDateTime minusSeconds(long seconds)
  LocalDateTime minusNanos(long nanos)
  <R> R query(TemporalQuery<R> query)
  Temporal adjustInto(Temporal temporal)
  long until(Temporal endExclusive, TemporalUnit unit)
  String format(DateTimeFormatter formatter)
  OffsetDateTime atOffset(ZoneOffset offset)
  ZonedDateTime atZone(ZoneId zone)
  int compareTo(ChronoLocalDateTime<?> other)
  boolean isAfter(ChronoLocalDateTime<?> other)
  boolean isBefore(ChronoLocalDateTime<?> other)
  boolean isEqual(ChronoLocalDateTime<?> other)
  boolean equals(Object obj)
  int hashCode()
  String toString()
final class java.time.LocalTime implements Temporal, TemporalAdjuster, Comparable<LocalTime>, Serializable
  static final LocalTime MIN
  static final LocalTime MAX
  static final LocalTime MIDNIGHT
  static final LocalTime NOON
  static LocalTime now()
  static LocalTime now(ZoneId zone)
  static LocalTime now(Clock clock)
  static LocalTime of(int hour, int minute)
  static LocalTime of(int hour, int minute, int second)
  static LocalTime of(int hour, int minute, int second, int nanoOfSecond)
  static LocalTime ofInstant(Instant instant, ZoneId zone)
  static LocalTime ofSecondOfDay(long secondOfDay)
  static LocalTime ofNanoOfDay(long nanoOfDay)
  static LocalTime from(TemporalAccessor temporal)
  static LocalTime parse(CharSequence text)
  static LocalTime parse(CharSequence text, DateTimeFormatter formatter)
  boolean isSupported(TemporalField field)
  boolean isSupported(TemporalUnit unit)
  ValueRange range(TemporalField field)
  int get(TemporalField field)
  long getLong(TemporalField field)
  int getHour()
  int getMinute()
  int getSecond()
  int getNano()
  LocalTime with(TemporalAdjuster adjuster)
  LocalTime with(TemporalField field, long newValue)
  LocalTime withHour(int hour)
  LocalTime withMinute(int minute)
  LocalTime withSecond(int second)
  LocalTime withNano(int nanoOfSecond)
  LocalTime truncatedTo(TemporalUnit unit)
  LocalTime plus(TemporalAmount amountToAdd)
  LocalTime plus(long amountToAdd, TemporalUnit unit)
  LocalTime plusHours(long hoursToAdd)
  LocalTime plusMinutes(long minutesToAdd)
  LocalTime plusSeconds(long secondstoAdd)
  LocalTime plusNanos(long nanosToAdd)
  LocalTime minus(TemporalAmount amountToSubtract)
  LocalTime minus(long amountToSubtract, TemporalUnit unit)
  LocalTime minusHours(long hoursToSubtract)
  LocalTime minusMinutes(long minutesToSubtract)
  LocalTime minusSeconds(long secondsToSubtract)
  LocalTime minusNanos(long nanosToSubtract)
  <R> R query(TemporalQuery<R> query)
  Temporal adjustInto(Temporal temporal)
  long until(Temporal endExclusive, TemporalUnit unit)
  String format(DateTimeFormatter formatter)
  LocalDateTime atDate(LocalDate date)
  OffsetTime atOffset(ZoneOffset offset)
  int toSecondOfDay()
  long toNanoOfDay()
  long toEpochSecond(LocalDate date, ZoneOffset offset)
  int compareTo(LocalTime other)
  boolean isAfter(LocalTime other)
  boolean isBefore(LocalTime other)
  boolean equals(Object obj)
  int hashCode()
  String toString()
enum java.time.Month implements TemporalAccessor, TemporalAdjuster
  JANUARY
  FEBRUARY
  MARCH
  APRIL
  MAY
  JUNE
  JULY
  AUGUST
  SEPTEMBER
  OCTOBER
  NOVEMBER
  DECEMBER
  static Month of(int month)
  static Month from(TemporalAccessor temporal)
  int getValue()
  String getDisplayName(TextStyle style, Locale locale)
  boolean isSupported(TemporalField field)
  ValueRange range(TemporalField field)
  int get(TemporalField field)
  long getLong(TemporalField field)
  Month plus(long months)
  Month minus(long months)
  int length(boolean leapYear)
  int minLength()
  int maxLength()
  int firstDayOfYear(boolean leapYear)
  Month firstMonthOfQuarter()
  <R> R query(TemporalQuery<R> query)
  Temporal adjustInto(Temporal temporal)
final class java.time.MonthDay implements TemporalAccessor, TemporalAdjuster, Comparable<MonthDay>, Serializable
  static MonthDay now()
  static MonthDay now(ZoneId zone)
  static MonthDay now(Clock clock)
  static MonthDay of(Month month, int dayOfMonth)
  static MonthDay of(int month, int dayOfMonth)
  static MonthDay from(TemporalAccessor temporal)
  static MonthDay parse(CharSequence text)
  static MonthDay parse(CharSequence text, DateTimeFormatter formatter)
  boolean isSupported(TemporalField field)
  ValueRange range(TemporalField field)
  int get(TemporalField field)
  long getLong(TemporalField field)
  int getMonthValue()
  Month getMonth()
  int getDayOfMonth()
  boolean isValidYear(int year)
  MonthDay withMonth(int month)
  MonthDay with(Month month)
  MonthDay withDayOfMonth(int dayOfMonth)
  <R> R query(TemporalQuery<R> query)
  Temporal adjustInto(Temporal temporal)
  String format(DateTimeFormatter formatter)
  LocalDate atYear(int year)
  int compareTo(MonthDay other)
  boolean isAfter(MonthDay other)
  boolean isBefore(MonthDay other)
  boolean equals(Object obj)
  int hashCode()
  String toString()
final class java.time.OffsetDateTime implements Temporal, TemporalAdjuster, Comparable<OffsetDateTime>, Serializable
  static final OffsetDateTime MIN
  static final OffsetDateTime MAX
  static Comparator<OffsetDateTime> timeLineOrder()
  static OffsetDateTime now()
  static OffsetDateTime now(ZoneId zone)
  static OffsetDateTime now(Clock clock)
  static OffsetDateTime of(LocalDate date, LocalTime time, ZoneOffset offset)
  static OffsetDateTime of(LocalDateTime dateTime, ZoneOffset offset)
  static OffsetDateTime of(int year, int month, int dayOfMonth, int hour, int minute, int second, int nanoOfSecond, ZoneOffset offset)
  static OffsetDateTime ofInstant(Instant instant, ZoneId zone)
  static OffsetDateTime from(TemporalAccessor temporal)
  static OffsetDateTime parse(CharSequence text)
  static OffsetDateTime parse(CharSequence text, DateTimeFormatter formatter)
  boolean isSupported(TemporalField field)
  boolean isSupported(TemporalUnit unit)
  ValueRange range(TemporalField field)
  int get(TemporalField field)
  long getLong(TemporalField field)
  ZoneOffset getOffset()
  OffsetDateTime withOffsetSameLocal(ZoneOffset offset)
  OffsetDateTime withOffsetSameInstant(ZoneOffset offset)
  LocalDateTime toLocalDateTime()
  LocalDate toLocalDate()
  int getYear()
  int getMonthValue()
  Month getMonth()
  int getDayOfMonth()
  int getDayOfYear()
  DayOfWeek getDayOfWeek()
  LocalTime toLocalTime()
  int getHour()
  int getMinute()
  int getSecond()
  int getNano()
  OffsetDateTime with(TemporalAdjuster adjuster)
  OffsetDateTime with(TemporalField field, long newValue)
  OffsetDateTime withYear(int year)
  OffsetDateTime withMonth(int month)
  OffsetDateTime withDayOfMonth(int dayOfMonth)
  OffsetDateTime withDayOfYear(int dayOfYear)
  OffsetDateTime withHour(int hour)
  OffsetDateTime withMinute(int minute)
  OffsetDateTime withSecond(int second)
  OffsetDateTime withNano(int nanoOfSecond)
  OffsetDateTime truncatedTo(TemporalUnit unit)
  OffsetDateTime plus(TemporalAmount amountToAdd)
  OffsetDateTime plus(long amountToAdd, TemporalUnit unit)
  OffsetDateTime plusYears(long years)
  OffsetDateTime plusMonths(long months)
  OffsetDateTime plusWeeks(long weeks)
  OffsetDateTime plusDays(long days)
  OffsetDateTime plusHours(long hours)
  OffsetDateTime plusMinutes(long minutes)
  OffsetDateTime plusSeconds(long seconds)
  OffsetDateTime plusNanos(long nanos)
  OffsetDateTime minus(TemporalAmount amountToSubtract)
  OffsetDateTime minus(long amountToSubtract, TemporalUnit unit)
  OffsetDateTime minusYears(long years)
  OffsetDateTime minusMonths(long months)
  OffsetDateTime minusWeeks(long weeks)
  OffsetDateTime minusDays(long days)
  OffsetDateTime minusHours(long hours)
  OffsetDateTime minusMinutes(long minutes)
  OffsetDateTime minusSeconds(long seconds)
  OffsetDateTime minusNanos(long nanos)
  <R> R query(TemporalQuery<R> query)
  Temporal adjustInto(Temporal temporal)
  long until(Temporal endExclusive, TemporalUnit unit)
  String format(DateTimeFormatter formatter)
  ZonedDateTime atZoneSameInstant(ZoneId zone)
  ZonedDateTime atZoneSimilarLocal(ZoneId zone)
  OffsetTime toOffsetTime()
  ZonedDateTime toZonedDateTime()
  Instant toInstant()
  long toEpochSecond()
  int compareTo(OffsetDateTime other)
  boolean isAfter(OffsetDateTime other)
  boolean isBefore(OffsetDateTime other)
  boolean isEqual(OffsetDateTime other)
  boolean equals(Object obj)
  int hashCode()
  String toString()
final class java.time.OffsetTime implements Temporal, TemporalAdjuster, Comparable<OffsetTime>, Serializable
  static final OffsetTime MIN
  static final OffsetTime MAX
  static OffsetTime now()
  static OffsetTime now(ZoneId zone)
  static OffsetTime now(Clock clock)
  static OffsetTime of(LocalTime time, ZoneOffset offset)
  static OffsetTime of(int hour, int minute, int second, int nanoOfSecond, ZoneOffset offset)
  static OffsetTime ofInstant(Instant instant, ZoneId zone)
  static OffsetTime from(TemporalAccessor temporal)
  static OffsetTime parse(CharSequence text)
  static OffsetTime parse(CharSequence text, DateTimeFormatter formatter)
  boolean isSupported(TemporalField field)
  boolean isSupported(TemporalUnit unit)
  ValueRange range(TemporalField field)
  int get(TemporalField field)
  long getLong(TemporalField field)
  ZoneOffset getOffset()
  OffsetTime withOffsetSameLocal(ZoneOffset offset)
  OffsetTime withOffsetSameInstant(ZoneOffset offset)
  LocalTime toLocalTime()
  int getHour()
  int getMinute()
  int getSecond()
  int getNano()
  OffsetTime with(TemporalAdjuster adjuster)
  OffsetTime with(TemporalField field, long newValue)
  OffsetTime withHour(int hour)
  OffsetTime withMinute(int minute)
  OffsetTime withSecond(int second)
  OffsetTime withNano(int nanoOfSecond)
  OffsetTime truncatedTo(TemporalUnit unit)
  OffsetTime plus(TemporalAmount amountToAdd)
  OffsetTime plus(long amountToAdd, TemporalUnit unit)
  OffsetTime plusHours(long hours)
  OffsetTime plusMinutes(long minutes)
  OffsetTime plusSeconds(long seconds)
  OffsetTime plusNanos(long nanos)
  OffsetTime minus(TemporalAmount amountToSubtract)
  OffsetTime minus(long amountToSubtract, TemporalUnit unit)
  OffsetTime minusHours(long hours)
  OffsetTime minusMinutes(long minutes)
  OffsetTime minusSeconds(long seconds)
  OffsetTime minusNanos(long nanos)
  <R> R query(TemporalQuery<R> query)
  Temporal adjustInto(Temporal temporal)
  long until(Temporal endExclusive, TemporalUnit unit)
  String format(DateTimeFormatter formatter)
  OffsetDateTime atDate(LocalDate date)
  long toEpochSecond(LocalDate date)
  int compareTo(OffsetTime other)
  boolean isAfter(OffsetTime other)
  boolean isBefore(OffsetTime other)
  boolean isEqual(OffsetTime other)
  boolean equals(Object obj)
  int hashCode()
  String toString()
final class java.time.Period implements ChronoPeriod, Serializable
  static final Period ZERO
  static Period ofYears(int years)
  static Period ofMonths(int months)
  static Period ofWeeks(int weeks)
  static Period ofDays(int days)
  static Period of(int years, int months, int days)
  static Period from(TemporalAmount amount)
  static Period parse(CharSequence text)
  static Period between(LocalDate startDateInclusive, LocalDate endDateExclusive)
  long get(TemporalUnit unit)
  List<TemporalUnit> getUnits()
  IsoChronology getChronology()
  boolean isZero()
  boolean isNegative()
  int getYears()
  int getMonths()
  int getDays()
  Period withYears(int years)
  Period withMonths(int months)
  Period withDays(int days)
  Period plus(TemporalAmount amountToAdd)
  Period plusYears(long yearsToAdd)
  Period plusMonths(long monthsToAdd)
  Period plusDays(long daysToAdd)
  Period minus(TemporalAmount amountToSubtract)
  Period minusYears(long yearsToSubtract)
  Period minusMonths(long monthsToSubtract)
  Period minusDays(long daysToSubtract)
  Period multipliedBy(int scalar)
  Period negated()
  Period normalized()
  long toTotalMonths()
  Temporal addTo(Temporal temporal)
  Temporal subtractFrom(Temporal temporal)
  boolean equals(Object obj)
  int hashCode()
  String toString()
hidden final class java.time.Ser implements Externalizable
  new()
  void writeExternal(ObjectOutput out) throws IOException
  void readExternal(ObjectInput in) throws IOException, ClassNotFoundException
final class java.time.Year implements Temporal, TemporalAdjuster, Comparable<Year>, Serializable
  static final int MIN_VALUE = -999_999_999
  static final int MAX_VALUE = 999_999_999
  static Year now()
  static Year now(ZoneId zone)
  static Year now(Clock clock)
  static Year of(int isoYear)
  static Year from(TemporalAccessor temporal)
  static Year parse(CharSequence text)
  static Year parse(CharSequence text, DateTimeFormatter formatter)
  static boolean isLeap(long year)
  int getValue()
  boolean isSupported(TemporalField field)
  boolean isSupported(TemporalUnit unit)
  ValueRange range(TemporalField field)
  int get(TemporalField field)
  long getLong(TemporalField field)
  boolean isLeap()
  boolean isValidMonthDay(MonthDay monthDay)
  int length()
  Year with(TemporalAdjuster adjuster)
  Year with(TemporalField field, long newValue)
  Year plus(TemporalAmount amountToAdd)
  Year plus(long amountToAdd, TemporalUnit unit)
  Year plusYears(long yearsToAdd)
  Year minus(TemporalAmount amountToSubtract)
  Year minus(long amountToSubtract, TemporalUnit unit)
  Year minusYears(long yearsToSubtract)
  <R> R query(TemporalQuery<R> query)
  Temporal adjustInto(Temporal temporal)
  long until(Temporal endExclusive, TemporalUnit unit)
  String format(DateTimeFormatter formatter)
  LocalDate atDay(int dayOfYear)
  YearMonth atMonth(Month month)
  YearMonth atMonth(int month)
  LocalDate atMonthDay(MonthDay monthDay)
  int compareTo(Year other)
  boolean isAfter(Year other)
  boolean isBefore(Year other)
  boolean equals(Object obj)
  int hashCode()
  String toString()
final class java.time.YearMonth implements Temporal, TemporalAdjuster, Comparable<YearMonth>, Serializable
  static YearMonth now()
  static YearMonth now(ZoneId zone)
  static YearMonth now(Clock clock)
  static YearMonth of(int year, Month month)
  static YearMonth of(int year, int month)
  static YearMonth from(TemporalAccessor temporal)
  static YearMonth parse(CharSequence text)
  static YearMonth parse(CharSequence text, DateTimeFormatter formatter)
  boolean isSupported(TemporalField field)
  boolean isSupported(TemporalUnit unit)
  ValueRange range(TemporalField field)
  int get(TemporalField field)
  long getLong(TemporalField field)
  int getYear()
  int getMonthValue()
  Month getMonth()
  boolean isLeapYear()
  boolean isValidDay(int dayOfMonth)
  int lengthOfMonth()
  int lengthOfYear()
  YearMonth with(TemporalAdjuster adjuster)
  YearMonth with(TemporalField field, long newValue)
  YearMonth withYear(int year)
  YearMonth withMonth(int month)
  YearMonth plus(TemporalAmount amountToAdd)
  YearMonth plus(long amountToAdd, TemporalUnit unit)
  YearMonth plusYears(long yearsToAdd)
  YearMonth plusMonths(long monthsToAdd)
  YearMonth minus(TemporalAmount amountToSubtract)
  YearMonth minus(long amountToSubtract, TemporalUnit unit)
  YearMonth minusYears(long yearsToSubtract)
  YearMonth minusMonths(long monthsToSubtract)
  <R> R query(TemporalQuery<R> query)
  Temporal adjustInto(Temporal temporal)
  long until(Temporal endExclusive, TemporalUnit unit)
  String format(DateTimeFormatter formatter)
  LocalDate atDay(int dayOfMonth)
  LocalDate atEndOfMonth()
  int compareTo(YearMonth other)
  boolean isAfter(YearMonth other)
  boolean isBefore(YearMonth other)
  boolean equals(Object obj)
  int hashCode()
  String toString()
abstract class java.time.ZoneId implements Serializable
  static final Map<String, String> SHORT_IDS
  static ZoneId systemDefault()
  static Set<String> getAvailableZoneIds()
  static ZoneId of(String zoneId, Map<String, String> aliasMap)
  static ZoneId of(String zoneId)
  static ZoneId ofOffset(String prefix, ZoneOffset offset)
  static ZoneId from(TemporalAccessor temporal)
  abstract String getId()
  String getDisplayName(TextStyle style, Locale locale)
  abstract ZoneRules getRules()
  ZoneId normalized()
  boolean equals(Object obj)
  int hashCode()
  String toString()
final class java.time.ZoneOffset extends ZoneId implements TemporalAccessor, TemporalAdjuster, Comparable<ZoneOffset>, Serializable
  static final ZoneOffset UTC
  static final ZoneOffset MIN
  static final ZoneOffset MAX
  static ZoneOffset of(String offsetId)
  static ZoneOffset ofHours(int hours)
  static ZoneOffset ofHoursMinutes(int hours, int minutes)
  static ZoneOffset ofHoursMinutesSeconds(int hours, int minutes, int seconds)
  static ZoneOffset from(TemporalAccessor temporal)
  static ZoneOffset ofTotalSeconds(int totalSeconds)
  int getTotalSeconds()
  String getId()
  ZoneRules getRules()
  ZoneId normalized()
  boolean isSupported(TemporalField field)
  ValueRange range(TemporalField field)
  int get(TemporalField field)
  long getLong(TemporalField field)
  <R> R query(TemporalQuery<R> query)
  Temporal adjustInto(Temporal temporal)
  int compareTo(ZoneOffset other)
  boolean equals(Object obj)
  int hashCode()
  String toString()
hidden final class java.time.ZoneRegion extends ZoneId implements Serializable
  String getId()
  ZoneRules getRules()
final class java.time.ZonedDateTime implements Temporal, ChronoZonedDateTime<LocalDate>, Serializable
  static ZonedDateTime now()
  static ZonedDateTime now(ZoneId zone)
  static ZonedDateTime now(Clock clock)
  static ZonedDateTime of(LocalDate date, LocalTime time, ZoneId zone)
  static ZonedDateTime of(LocalDateTime localDateTime, ZoneId zone)
  static ZonedDateTime of(int year, int month, int dayOfMonth, int hour, int minute, int second, int nanoOfSecond, ZoneId zone)
  static ZonedDateTime ofLocal(LocalDateTime localDateTime, ZoneId zone, ZoneOffset preferredOffset)
  static ZonedDateTime ofInstant(Instant instant, ZoneId zone)
  static ZonedDateTime ofInstant(LocalDateTime localDateTime, ZoneOffset offset, ZoneId zone)
  static ZonedDateTime ofStrict(LocalDateTime localDateTime, ZoneOffset offset, ZoneId zone)
  static ZonedDateTime from(TemporalAccessor temporal)
  static ZonedDateTime parse(CharSequence text)
  static ZonedDateTime parse(CharSequence text, DateTimeFormatter formatter)
  boolean isSupported(TemporalField field)
  boolean isSupported(TemporalUnit unit)
  ValueRange range(TemporalField field)
  int get(TemporalField field)
  long getLong(TemporalField field)
  ZoneOffset getOffset()
  ZonedDateTime withEarlierOffsetAtOverlap()
  ZonedDateTime withLaterOffsetAtOverlap()
  ZoneId getZone()
  ZonedDateTime withZoneSameLocal(ZoneId zone)
  ZonedDateTime withZoneSameInstant(ZoneId zone)
  ZonedDateTime withFixedOffsetZone()
  LocalDateTime toLocalDateTime()
  LocalDate toLocalDate()
  int getYear()
  int getMonthValue()
  Month getMonth()
  int getDayOfMonth()
  int getDayOfYear()
  DayOfWeek getDayOfWeek()
  LocalTime toLocalTime()
  int getHour()
  int getMinute()
  int getSecond()
  int getNano()
  ZonedDateTime with(TemporalAdjuster adjuster)
  ZonedDateTime with(TemporalField field, long newValue)
  ZonedDateTime withYear(int year)
  ZonedDateTime withMonth(int month)
  ZonedDateTime withDayOfMonth(int dayOfMonth)
  ZonedDateTime withDayOfYear(int dayOfYear)
  ZonedDateTime withHour(int hour)
  ZonedDateTime withMinute(int minute)
  ZonedDateTime withSecond(int second)
  ZonedDateTime withNano(int nanoOfSecond)
  ZonedDateTime truncatedTo(TemporalUnit unit)
  ZonedDateTime plus(TemporalAmount amountToAdd)
  ZonedDateTime plus(long amountToAdd, TemporalUnit unit)
  ZonedDateTime plusYears(long years)
  ZonedDateTime plusMonths(long months)
  ZonedDateTime plusWeeks(long weeks)
  ZonedDateTime plusDays(long days)
  ZonedDateTime plusHours(long hours)
  ZonedDateTime plusMinutes(long minutes)
  ZonedDateTime plusSeconds(long seconds)
  ZonedDateTime plusNanos(long nanos)
  ZonedDateTime minus(TemporalAmount amountToSubtract)
  ZonedDateTime minus(long amountToSubtract, TemporalUnit unit)
  ZonedDateTime minusYears(long years)
  ZonedDateTime minusMonths(long months)
  ZonedDateTime minusWeeks(long weeks)
  ZonedDateTime minusDays(long days)
  ZonedDateTime minusHours(long hours)
  ZonedDateTime minusMinutes(long minutes)
  ZonedDateTime minusSeconds(long seconds)
  ZonedDateTime minusNanos(long nanos)
  <R> R query(TemporalQuery<R> query)
  long until(Temporal endExclusive, TemporalUnit unit)
  String format(DateTimeFormatter formatter)
  OffsetDateTime toOffsetDateTime()
  boolean equals(Object obj)
  int hashCode()
  String toString()
abstract class java.time.chrono.AbstractChronology implements Chronology
  protected new()
  ChronoLocalDate resolveDate(Map<TemporalField, Long> fieldValues, ResolverStyle resolverStyle)
  int compareTo(Chronology other)
  boolean equals(Object obj)
  int hashCode()
  String toString()
interface java.time.chrono.ChronoLocalDate extends Temporal, TemporalAdjuster, Comparable<ChronoLocalDate>
  static Comparator<ChronoLocalDate> timeLineOrder()
  static ChronoLocalDate from(TemporalAccessor temporal)
  abstract Chronology getChronology()
  default Era getEra()
  default boolean isLeapYear()
  abstract int lengthOfMonth()
  default int lengthOfYear()
  default boolean isSupported(TemporalField field)
  default boolean isSupported(TemporalUnit unit)
  default ChronoLocalDate with(TemporalAdjuster adjuster)
  default ChronoLocalDate with(TemporalField field, long newValue)
  default ChronoLocalDate plus(TemporalAmount amount)
  default ChronoLocalDate plus(long amountToAdd, TemporalUnit unit)
  default ChronoLocalDate minus(TemporalAmount amount)
  default ChronoLocalDate minus(long amountToSubtract, TemporalUnit unit)
  default <R> R query(TemporalQuery<R> query)
  default Temporal adjustInto(Temporal temporal)
  abstract long until(Temporal endExclusive, TemporalUnit unit)
  abstract ChronoPeriod until(ChronoLocalDate endDateExclusive)
  default String format(DateTimeFormatter formatter)
  default ChronoLocalDateTime<?> atTime(LocalTime localTime)
  default long toEpochDay()
  default int compareTo(ChronoLocalDate other)
  default boolean isAfter(ChronoLocalDate other)
  default boolean isBefore(ChronoLocalDate other)
  default boolean isEqual(ChronoLocalDate other)
  abstract boolean equals(Object obj)
  abstract int hashCode()
  abstract String toString()
hidden abstract class java.time.chrono.ChronoLocalDateImpl<D extends ChronoLocalDate> implements ChronoLocalDate, Temporal, TemporalAdjuster, Serializable
  D with(TemporalAdjuster adjuster)
  D with(TemporalField field, long value)
  D plus(TemporalAmount amount)
  D plus(long amountToAdd, TemporalUnit unit)
  D minus(TemporalAmount amount)
  D minus(long amountToSubtract, TemporalUnit unit)
  long until(Temporal endExclusive, TemporalUnit unit)
  boolean equals(Object obj)
  int hashCode()
  String toString()
interface java.time.chrono.ChronoLocalDateTime<D extends ChronoLocalDate> extends Temporal, TemporalAdjuster, Comparable<ChronoLocalDateTime<?>>
  static Comparator<ChronoLocalDateTime<?>> timeLineOrder()
  static ChronoLocalDateTime<?> from(TemporalAccessor temporal)
  default Chronology getChronology()
  abstract D toLocalDate()
  abstract LocalTime toLocalTime()
  abstract boolean isSupported(TemporalField field)
  default boolean isSupported(TemporalUnit unit)
  default ChronoLocalDateTime<D> with(TemporalAdjuster adjuster)
  abstract ChronoLocalDateTime<D> with(TemporalField field, long newValue)
  default ChronoLocalDateTime<D> plus(TemporalAmount amount)
  abstract ChronoLocalDateTime<D> plus(long amountToAdd, TemporalUnit unit)
  default ChronoLocalDateTime<D> minus(TemporalAmount amount)
  default ChronoLocalDateTime<D> minus(long amountToSubtract, TemporalUnit unit)
  default <R> R query(TemporalQuery<R> query)
  default Temporal adjustInto(Temporal temporal)
  default String format(DateTimeFormatter formatter)
  abstract ChronoZonedDateTime<D> atZone(ZoneId zone)
  default Instant toInstant(ZoneOffset offset)
  default long toEpochSecond(ZoneOffset offset)
  default int compareTo(ChronoLocalDateTime<?> other)
  default boolean isAfter(ChronoLocalDateTime<?> other)
  default boolean isBefore(ChronoLocalDateTime<?> other)
  default boolean isEqual(ChronoLocalDateTime<?> other)
  abstract boolean equals(Object obj)
  abstract int hashCode()
  abstract String toString()
hidden final class java.time.chrono.ChronoLocalDateTimeImpl<D extends ChronoLocalDate> implements ChronoLocalDateTime<D>, Temporal, TemporalAdjuster, Serializable
  D toLocalDate()
  LocalTime toLocalTime()
  boolean isSupported(TemporalField field)
  ValueRange range(TemporalField field)
  int get(TemporalField field)
  long getLong(TemporalField field)
  ChronoLocalDateTimeImpl<D> with(TemporalAdjuster adjuster)
  ChronoLocalDateTimeImpl<D> with(TemporalField field, long newValue)
  ChronoLocalDateTimeImpl<D> plus(long amountToAdd, TemporalUnit unit)
  ChronoZonedDateTime<D> atZone(ZoneId zone)
  long until(Temporal endExclusive, TemporalUnit unit)
  boolean equals(Object obj)
  int hashCode()
  String toString()
interface java.time.chrono.ChronoPeriod extends TemporalAmount
  static ChronoPeriod between(ChronoLocalDate startDateInclusive, ChronoLocalDate endDateExclusive)
  abstract long get(TemporalUnit unit)
  abstract List<TemporalUnit> getUnits()
  abstract Chronology getChronology()
  default boolean isZero()
  default boolean isNegative()
  abstract ChronoPeriod plus(TemporalAmount amountToAdd)
  abstract ChronoPeriod minus(TemporalAmount amountToSubtract)
  abstract ChronoPeriod multipliedBy(int scalar)
  default ChronoPeriod negated()
  abstract ChronoPeriod normalized()
  abstract Temporal addTo(Temporal temporal)
  abstract Temporal subtractFrom(Temporal temporal)
  abstract boolean equals(Object obj)
  abstract int hashCode()
  abstract String toString()
hidden final class java.time.chrono.ChronoPeriodImpl implements ChronoPeriod, Serializable
  long get(TemporalUnit unit)
  List<TemporalUnit> getUnits()
  Chronology getChronology()
  boolean isZero()
  boolean isNegative()
  ChronoPeriod plus(TemporalAmount amountToAdd)
  ChronoPeriod minus(TemporalAmount amountToSubtract)
  ChronoPeriod multipliedBy(int scalar)
  ChronoPeriod normalized()
  Temporal addTo(Temporal temporal)
  Temporal subtractFrom(Temporal temporal)
  boolean equals(Object obj)
  int hashCode()
  String toString()
  protected Object writeReplace()
interface java.time.chrono.ChronoZonedDateTime<D extends ChronoLocalDate> extends Temporal, Comparable<ChronoZonedDateTime<?>>
  static Comparator<ChronoZonedDateTime<?>> timeLineOrder()
  static ChronoZonedDateTime<?> from(TemporalAccessor temporal)
  default ValueRange range(TemporalField field)
  default int get(TemporalField field)
  default long getLong(TemporalField field)
  default D toLocalDate()
  default LocalTime toLocalTime()
  abstract ChronoLocalDateTime<D> toLocalDateTime()
  default Chronology getChronology()
  abstract ZoneOffset getOffset()
  abstract ZoneId getZone()
  abstract ChronoZonedDateTime<D> withEarlierOffsetAtOverlap()
  abstract ChronoZonedDateTime<D> withLaterOffsetAtOverlap()
  abstract ChronoZonedDateTime<D> withZoneSameLocal(ZoneId zone)
  abstract ChronoZonedDateTime<D> withZoneSameInstant(ZoneId zone)
  abstract boolean isSupported(TemporalField field)
  default boolean isSupported(TemporalUnit unit)
  default ChronoZonedDateTime<D> with(TemporalAdjuster adjuster)
  abstract ChronoZonedDateTime<D> with(TemporalField field, long newValue)
  default ChronoZonedDateTime<D> plus(TemporalAmount amount)
  abstract ChronoZonedDateTime<D> plus(long amountToAdd, TemporalUnit unit)
  default ChronoZonedDateTime<D> minus(TemporalAmount amount)
  default ChronoZonedDateTime<D> minus(long amountToSubtract, TemporalUnit unit)
  default <R> R query(TemporalQuery<R> query)
  default String format(DateTimeFormatter formatter)
  default Instant toInstant()
  default long toEpochSecond()
  default int compareTo(ChronoZonedDateTime<?> other)
  default boolean isBefore(ChronoZonedDateTime<?> other)
  default boolean isAfter(ChronoZonedDateTime<?> other)
  default boolean isEqual(ChronoZonedDateTime<?> other)
  abstract boolean equals(Object obj)
  abstract int hashCode()
  abstract String toString()
hidden final class java.time.chrono.ChronoZonedDateTimeImpl<D extends ChronoLocalDate> implements ChronoZonedDateTime<D>, Serializable
  ZoneOffset getOffset()
  ChronoZonedDateTime<D> withEarlierOffsetAtOverlap()
  ChronoZonedDateTime<D> withLaterOffsetAtOverlap()
  ChronoLocalDateTime<D> toLocalDateTime()
  ZoneId getZone()
  ChronoZonedDateTime<D> withZoneSameLocal(ZoneId zone)
  ChronoZonedDateTime<D> withZoneSameInstant(ZoneId zone)
  boolean isSupported(TemporalField field)
  ChronoZonedDateTime<D> with(TemporalField field, long newValue)
  ChronoZonedDateTime<D> plus(long amountToAdd, TemporalUnit unit)
  long until(Temporal endExclusive, TemporalUnit unit)
  boolean equals(Object obj)
  int hashCode()
  String toString()
interface java.time.chrono.Chronology extends Comparable<Chronology>
  static Chronology from(TemporalAccessor temporal)
  static Chronology ofLocale(Locale locale)
  static Chronology of(String id)
  static Set<Chronology> getAvailableChronologies()
  abstract String getId()
  abstract String getCalendarType()
  default ChronoLocalDate date(Era era, int yearOfEra, int month, int dayOfMonth)
  abstract ChronoLocalDate date(int prolepticYear, int month, int dayOfMonth)
  default ChronoLocalDate dateYearDay(Era era, int yearOfEra, int dayOfYear)
  abstract ChronoLocalDate dateYearDay(int prolepticYear, int dayOfYear)
  abstract ChronoLocalDate dateEpochDay(long epochDay)
  default ChronoLocalDate dateNow()
  default ChronoLocalDate dateNow(ZoneId zone)
  default ChronoLocalDate dateNow(Clock clock)
  abstract ChronoLocalDate date(TemporalAccessor temporal)
  default ChronoLocalDateTime<? extends ChronoLocalDate> localDateTime(TemporalAccessor temporal)
  default ChronoZonedDateTime<? extends ChronoLocalDate> zonedDateTime(TemporalAccessor temporal)
  default ChronoZonedDateTime<? extends ChronoLocalDate> zonedDateTime(Instant instant, ZoneId zone)
  abstract boolean isLeapYear(long prolepticYear)
  abstract int prolepticYear(Era era, int yearOfEra)
  abstract Era eraOf(int eraValue)
  abstract List<Era> eras()
  abstract ValueRange range(ChronoField field)
  default String getDisplayName(TextStyle style, Locale locale)
  abstract ChronoLocalDate resolveDate(Map<TemporalField, Long> fieldValues, ResolverStyle resolverStyle)
  default ChronoPeriod period(int years, int months, int days)
  default long epochSecond(int prolepticYear, int month, int dayOfMonth, int hour, int minute, int second, ZoneOffset zoneOffset)
  default long epochSecond(Era era, int yearOfEra, int month, int dayOfMonth, int hour, int minute, int second, ZoneOffset zoneOffset)
  default boolean isIsoBased()
  abstract int compareTo(Chronology other)
  abstract boolean equals(Object obj)
  abstract int hashCode()
  abstract String toString()
interface java.time.chrono.Era extends TemporalAccessor, TemporalAdjuster
  abstract int getValue()
  default boolean isSupported(TemporalField field)
  default ValueRange range(TemporalField field)
  default int get(TemporalField field)
  default long getLong(TemporalField field)
  default <R> R query(TemporalQuery<R> query)
  default Temporal adjustInto(Temporal temporal)
  default String getDisplayName(TextStyle style, Locale locale)
final class java.time.chrono.HijrahChronology extends AbstractChronology implements Serializable
  static final HijrahChronology INSTANCE
  String getId()
  String getCalendarType()
  HijrahDate date(Era era, int yearOfEra, int month, int dayOfMonth)
  HijrahDate date(int prolepticYear, int month, int dayOfMonth)
  HijrahDate dateYearDay(Era era, int yearOfEra, int dayOfYear)
  HijrahDate dateYearDay(int prolepticYear, int dayOfYear)
  HijrahDate dateEpochDay(long epochDay)
  HijrahDate dateNow()
  HijrahDate dateNow(ZoneId zone)
  HijrahDate dateNow(Clock clock)
  HijrahDate date(TemporalAccessor temporal)
  ChronoLocalDateTime<HijrahDate> localDateTime(TemporalAccessor temporal)
  ChronoZonedDateTime<HijrahDate> zonedDateTime(TemporalAccessor temporal)
  ChronoZonedDateTime<HijrahDate> zonedDateTime(Instant instant, ZoneId zone)
  boolean isLeapYear(long prolepticYear)
  int prolepticYear(Era era, int yearOfEra)
  HijrahEra eraOf(int eraValue)
  List<Era> eras()
  ValueRange range(ChronoField field)
  HijrahDate resolveDate(Map<TemporalField, Long> fieldValues, ResolverStyle resolverStyle)
final class java.time.chrono.HijrahDate extends ChronoLocalDateImpl<HijrahDate> implements ChronoLocalDate, Serializable
  static HijrahDate now()
  static HijrahDate now(ZoneId zone)
  static HijrahDate now(Clock clock)
  static HijrahDate of(int prolepticYear, int month, int dayOfMonth)
  static HijrahDate from(TemporalAccessor temporal)
  HijrahChronology getChronology()
  HijrahEra getEra()
  int lengthOfMonth()
  int lengthOfYear()
  ValueRange range(TemporalField field)
  long getLong(TemporalField field)
  HijrahDate with(TemporalField field, long newValue)
  HijrahDate with(TemporalAdjuster adjuster)
  HijrahDate withVariant(HijrahChronology chronology)
  HijrahDate plus(TemporalAmount amount)
  HijrahDate minus(TemporalAmount amount)
  long toEpochDay()
  boolean isLeapYear()
  HijrahDate plus(long amountToAdd, TemporalUnit unit)
  HijrahDate minus(long amountToSubtract, TemporalUnit unit)
  final ChronoLocalDateTime<HijrahDate> atTime(LocalTime localTime)
  ChronoPeriod until(ChronoLocalDate endDate)
  boolean equals(Object obj)
  int hashCode()
enum java.time.chrono.HijrahEra implements Era
  AH
  static HijrahEra of(int hijrahEra)
  int getValue()
  ValueRange range(TemporalField field)
  String getDisplayName(TextStyle style, Locale locale)
final class java.time.chrono.IsoChronology extends AbstractChronology implements Serializable
  static final IsoChronology INSTANCE
  String getId()
  String getCalendarType()
  LocalDate date(Era era, int yearOfEra, int month, int dayOfMonth)
  LocalDate date(int prolepticYear, int month, int dayOfMonth)
  LocalDate dateYearDay(Era era, int yearOfEra, int dayOfYear)
  LocalDate dateYearDay(int prolepticYear, int dayOfYear)
  LocalDate dateEpochDay(long epochDay)
  LocalDate date(TemporalAccessor temporal)
  long epochSecond(int prolepticYear, int month, int dayOfMonth, int hour, int minute, int second, ZoneOffset zoneOffset)
  LocalDateTime localDateTime(TemporalAccessor temporal)
  ZonedDateTime zonedDateTime(TemporalAccessor temporal)
  ZonedDateTime zonedDateTime(Instant instant, ZoneId zone)
  LocalDate dateNow()
  LocalDate dateNow(ZoneId zone)
  LocalDate dateNow(Clock clock)
  boolean isLeapYear(long prolepticYear)
  int prolepticYear(Era era, int yearOfEra)
  IsoEra eraOf(int eraValue)
  List<Era> eras()
  LocalDate resolveDate(Map<TemporalField, Long> fieldValues, ResolverStyle resolverStyle)
  ValueRange range(ChronoField field)
  Period period(int years, int months, int days)
  boolean isIsoBased()
enum java.time.chrono.IsoEra implements Era
  BCE
  CE
  static IsoEra of(int isoEra)
  int getValue()
final class java.time.chrono.JapaneseChronology extends AbstractChronology implements Serializable
  static final JapaneseChronology INSTANCE
  String getId()
  String getCalendarType()
  JapaneseDate date(Era era, int yearOfEra, int month, int dayOfMonth)
  JapaneseDate date(int prolepticYear, int month, int dayOfMonth)
  JapaneseDate dateYearDay(Era era, int yearOfEra, int dayOfYear)
  JapaneseDate dateYearDay(int prolepticYear, int dayOfYear)
  JapaneseDate dateEpochDay(long epochDay)
  JapaneseDate dateNow()
  JapaneseDate dateNow(ZoneId zone)
  JapaneseDate dateNow(Clock clock)
  JapaneseDate date(TemporalAccessor temporal)
  ChronoLocalDateTime<JapaneseDate> localDateTime(TemporalAccessor temporal)
  ChronoZonedDateTime<JapaneseDate> zonedDateTime(TemporalAccessor temporal)
  ChronoZonedDateTime<JapaneseDate> zonedDateTime(Instant instant, ZoneId zone)
  boolean isLeapYear(long prolepticYear)
  int prolepticYear(Era era, int yearOfEra)
  JapaneseEra eraOf(int eraValue)
  List<Era> eras()
  ValueRange range(ChronoField field)
  JapaneseDate resolveDate(Map<TemporalField, Long> fieldValues, ResolverStyle resolverStyle)
  boolean isIsoBased()
final class java.time.chrono.JapaneseDate extends ChronoLocalDateImpl<JapaneseDate> implements ChronoLocalDate, Serializable
  static JapaneseDate now()
  static JapaneseDate now(ZoneId zone)
  static JapaneseDate now(Clock clock)
  static JapaneseDate of(JapaneseEra era, int yearOfEra, int month, int dayOfMonth)
  static JapaneseDate of(int prolepticYear, int month, int dayOfMonth)
  static JapaneseDate from(TemporalAccessor temporal)
  JapaneseChronology getChronology()
  JapaneseEra getEra()
  int lengthOfMonth()
  int lengthOfYear()
  boolean isSupported(TemporalField field)
  ValueRange range(TemporalField field)
  long getLong(TemporalField field)
  JapaneseDate with(TemporalField field, long newValue)
  JapaneseDate with(TemporalAdjuster adjuster)
  JapaneseDate plus(TemporalAmount amount)
  JapaneseDate minus(TemporalAmount amount)
  JapaneseDate plus(long amountToAdd, TemporalUnit unit)
  JapaneseDate minus(long amountToSubtract, TemporalUnit unit)
  final ChronoLocalDateTime<JapaneseDate> atTime(LocalTime localTime)
  ChronoPeriod until(ChronoLocalDate endDate)
  long toEpochDay()
  boolean equals(Object obj)
  int hashCode()
final class java.time.chrono.JapaneseEra implements Era, Serializable
  static final JapaneseEra MEIJI
  static final JapaneseEra TAISHO
  static final JapaneseEra SHOWA
  static final JapaneseEra HEISEI
  static final JapaneseEra REIWA
  static JapaneseEra of(int japaneseEra)
  static JapaneseEra valueOf(String japaneseEra)
  static JapaneseEra[] values()
  String getDisplayName(TextStyle style, Locale locale)
  int getValue()
  ValueRange range(TemporalField field)
  String toString()
final class java.time.chrono.MinguoChronology extends AbstractChronology implements Serializable
  static final MinguoChronology INSTANCE
  String getId()
  String getCalendarType()
  MinguoDate date(Era era, int yearOfEra, int month, int dayOfMonth)
  MinguoDate date(int prolepticYear, int month, int dayOfMonth)
  MinguoDate dateYearDay(Era era, int yearOfEra, int dayOfYear)
  MinguoDate dateYearDay(int prolepticYear, int dayOfYear)
  MinguoDate dateEpochDay(long epochDay)
  MinguoDate dateNow()
  MinguoDate dateNow(ZoneId zone)
  MinguoDate dateNow(Clock clock)
  MinguoDate date(TemporalAccessor temporal)
  ChronoLocalDateTime<MinguoDate> localDateTime(TemporalAccessor temporal)
  ChronoZonedDateTime<MinguoDate> zonedDateTime(TemporalAccessor temporal)
  ChronoZonedDateTime<MinguoDate> zonedDateTime(Instant instant, ZoneId zone)
  boolean isLeapYear(long prolepticYear)
  int prolepticYear(Era era, int yearOfEra)
  MinguoEra eraOf(int eraValue)
  List<Era> eras()
  ValueRange range(ChronoField field)
  MinguoDate resolveDate(Map<TemporalField, Long> fieldValues, ResolverStyle resolverStyle)
  boolean isIsoBased()
final class java.time.chrono.MinguoDate extends ChronoLocalDateImpl<MinguoDate> implements ChronoLocalDate, Serializable
  static MinguoDate now()
  static MinguoDate now(ZoneId zone)
  static MinguoDate now(Clock clock)
  static MinguoDate of(int prolepticYear, int month, int dayOfMonth)
  static MinguoDate from(TemporalAccessor temporal)
  MinguoChronology getChronology()
  MinguoEra getEra()
  int lengthOfMonth()
  ValueRange range(TemporalField field)
  long getLong(TemporalField field)
  MinguoDate with(TemporalField field, long newValue)
  MinguoDate with(TemporalAdjuster adjuster)
  MinguoDate plus(TemporalAmount amount)
  MinguoDate minus(TemporalAmount amount)
  MinguoDate plus(long amountToAdd, TemporalUnit unit)
  MinguoDate minus(long amountToSubtract, TemporalUnit unit)
  final ChronoLocalDateTime<MinguoDate> atTime(LocalTime localTime)
  ChronoPeriod until(ChronoLocalDate endDate)
  long toEpochDay()
  boolean equals(Object obj)
  int hashCode()
enum java.time.chrono.MinguoEra implements Era
  BEFORE_ROC
  ROC
  static MinguoEra of(int minguoEra)
  int getValue()
  String getDisplayName(TextStyle style, Locale locale)
hidden final class java.time.chrono.Ser implements Externalizable
  new()
  void writeExternal(ObjectOutput out) throws IOException
  void readExternal(ObjectInput in) throws IOException, ClassNotFoundException
final class java.time.chrono.ThaiBuddhistChronology extends AbstractChronology implements Serializable
  static final ThaiBuddhistChronology INSTANCE
  String getId()
  String getCalendarType()
  ThaiBuddhistDate date(Era era, int yearOfEra, int month, int dayOfMonth)
  ThaiBuddhistDate date(int prolepticYear, int month, int dayOfMonth)
  ThaiBuddhistDate dateYearDay(Era era, int yearOfEra, int dayOfYear)
  ThaiBuddhistDate dateYearDay(int prolepticYear, int dayOfYear)
  ThaiBuddhistDate dateEpochDay(long epochDay)
  ThaiBuddhistDate dateNow()
  ThaiBuddhistDate dateNow(ZoneId zone)
  ThaiBuddhistDate dateNow(Clock clock)
  ThaiBuddhistDate date(TemporalAccessor temporal)
  ChronoLocalDateTime<ThaiBuddhistDate> localDateTime(TemporalAccessor temporal)
  ChronoZonedDateTime<ThaiBuddhistDate> zonedDateTime(TemporalAccessor temporal)
  ChronoZonedDateTime<ThaiBuddhistDate> zonedDateTime(Instant instant, ZoneId zone)
  boolean isLeapYear(long prolepticYear)
  int prolepticYear(Era era, int yearOfEra)
  ThaiBuddhistEra eraOf(int eraValue)
  List<Era> eras()
  ValueRange range(ChronoField field)
  ThaiBuddhistDate resolveDate(Map<TemporalField, Long> fieldValues, ResolverStyle resolverStyle)
  boolean isIsoBased()
final class java.time.chrono.ThaiBuddhistDate extends ChronoLocalDateImpl<ThaiBuddhistDate> implements ChronoLocalDate, Serializable
  static ThaiBuddhistDate now()
  static ThaiBuddhistDate now(ZoneId zone)
  static ThaiBuddhistDate now(Clock clock)
  static ThaiBuddhistDate of(int prolepticYear, int month, int dayOfMonth)
  static ThaiBuddhistDate from(TemporalAccessor temporal)
  ThaiBuddhistChronology getChronology()
  ThaiBuddhistEra getEra()
  int lengthOfMonth()
  ValueRange range(TemporalField field)
  long getLong(TemporalField field)
  ThaiBuddhistDate with(TemporalField field, long newValue)
  ThaiBuddhistDate with(TemporalAdjuster adjuster)
  ThaiBuddhistDate plus(TemporalAmount amount)
  ThaiBuddhistDate minus(TemporalAmount amount)
  ThaiBuddhistDate plus(long amountToAdd, TemporalUnit unit)
  ThaiBuddhistDate minus(long amountToSubtract, TemporalUnit unit)
  final ChronoLocalDateTime<ThaiBuddhistDate> atTime(LocalTime localTime)
  ChronoPeriod until(ChronoLocalDate endDate)
  long toEpochDay()
  boolean equals(Object obj)
  int hashCode()
enum java.time.chrono.ThaiBuddhistEra implements Era
  BEFORE_BE
  BE
  static ThaiBuddhistEra of(int thaiBuddhistEra)
  int getValue()
  String getDisplayName(TextStyle style, Locale locale)
final class java.time.format.DateTimeFormatter
  static DateTimeFormatter ofPattern(String pattern)
  static DateTimeFormatter ofPattern(String pattern, Locale locale)
  static DateTimeFormatter ofLocalizedDate(FormatStyle dateStyle)
  static DateTimeFormatter ofLocalizedTime(FormatStyle timeStyle)
  static DateTimeFormatter ofLocalizedDateTime(FormatStyle dateTimeStyle)
  static DateTimeFormatter ofLocalizedDateTime(FormatStyle dateStyle, FormatStyle timeStyle)
  static DateTimeFormatter ofLocalizedPattern(String requestedTemplate)
  static final DateTimeFormatter ISO_LOCAL_DATE
  static final DateTimeFormatter ISO_OFFSET_DATE
  static final DateTimeFormatter ISO_DATE
  static final DateTimeFormatter ISO_LOCAL_TIME
  static final DateTimeFormatter ISO_OFFSET_TIME
  static final DateTimeFormatter ISO_TIME
  static final DateTimeFormatter ISO_LOCAL_DATE_TIME
  static final DateTimeFormatter ISO_OFFSET_DATE_TIME
  static final DateTimeFormatter ISO_ZONED_DATE_TIME
  static final DateTimeFormatter ISO_DATE_TIME
  static final DateTimeFormatter ISO_ORDINAL_DATE
  static final DateTimeFormatter ISO_WEEK_DATE
  static final DateTimeFormatter ISO_INSTANT
  static final DateTimeFormatter BASIC_ISO_DATE
  static final DateTimeFormatter RFC_1123_DATE_TIME
  static final TemporalQuery<Period> parsedExcessDays()
  static final TemporalQuery<Boolean> parsedLeapSecond()
  Locale getLocale()
  DateTimeFormatter withLocale(Locale locale)
  DateTimeFormatter localizedBy(Locale locale)
  DecimalStyle getDecimalStyle()
  DateTimeFormatter withDecimalStyle(DecimalStyle decimalStyle)
  Chronology getChronology()
  DateTimeFormatter withChronology(Chronology chrono)
  ZoneId getZone()
  DateTimeFormatter withZone(ZoneId zone)
  ResolverStyle getResolverStyle()
  DateTimeFormatter withResolverStyle(ResolverStyle resolverStyle)
  Set<TemporalField> getResolverFields()
  DateTimeFormatter withResolverFields(TemporalField... resolverFields)
  DateTimeFormatter withResolverFields(Set<TemporalField> resolverFields)
  String format(TemporalAccessor temporal)
  void formatTo(TemporalAccessor temporal, Appendable appendable)
  TemporalAccessor parse(CharSequence text)
  TemporalAccessor parse(CharSequence text, ParsePosition position)
  <T> T parse(CharSequence text, TemporalQuery<T> query)
  TemporalAccessor parseBest(CharSequence text, TemporalQuery<?>... queries)
  TemporalAccessor parseUnresolved(CharSequence text, ParsePosition position)
  Format toFormat()
  Format toFormat(TemporalQuery<?> parseQuery)
  String toString()
final class java.time.format.DateTimeFormatterBuilder
  static String getLocalizedDateTimePattern(FormatStyle dateStyle, FormatStyle timeStyle, Chronology chrono, Locale locale)
  static String getLocalizedDateTimePattern(String requestedTemplate, Chronology chrono, Locale locale)
  new()
  DateTimeFormatterBuilder parseCaseSensitive()
  DateTimeFormatterBuilder parseCaseInsensitive()
  DateTimeFormatterBuilder parseStrict()
  DateTimeFormatterBuilder parseLenient()
  DateTimeFormatterBuilder parseDefaulting(TemporalField field, long value)
  DateTimeFormatterBuilder appendValue(TemporalField field)
  DateTimeFormatterBuilder appendValue(TemporalField field, int width)
  DateTimeFormatterBuilder appendValue(TemporalField field, int minWidth, int maxWidth, SignStyle signStyle)
  DateTimeFormatterBuilder appendValueReduced(TemporalField field, int width, int maxWidth, int baseValue)
  DateTimeFormatterBuilder appendValueReduced(TemporalField field, int width, int maxWidth, ChronoLocalDate baseDate)
  DateTimeFormatterBuilder appendFraction(TemporalField field, int minWidth, int maxWidth, boolean decimalPoint)
  DateTimeFormatterBuilder appendText(TemporalField field)
  DateTimeFormatterBuilder appendText(TemporalField field, TextStyle textStyle)
  DateTimeFormatterBuilder appendText(TemporalField field, Map<Long, String> textLookup)
  DateTimeFormatterBuilder appendInstant()
  DateTimeFormatterBuilder appendInstant(int fractionalDigits)
  DateTimeFormatterBuilder appendOffsetId()
  DateTimeFormatterBuilder appendOffset(String pattern, String noOffsetText)
  DateTimeFormatterBuilder appendLocalizedOffset(TextStyle style)
  DateTimeFormatterBuilder appendZoneId()
  DateTimeFormatterBuilder appendZoneRegionId()
  DateTimeFormatterBuilder appendZoneOrOffsetId()
  DateTimeFormatterBuilder appendZoneText(TextStyle textStyle)
  DateTimeFormatterBuilder appendZoneText(TextStyle textStyle, Set<ZoneId> preferredZones)
  DateTimeFormatterBuilder appendGenericZoneText(TextStyle textStyle)
  DateTimeFormatterBuilder appendGenericZoneText(TextStyle textStyle, Set<ZoneId> preferredZones)
  DateTimeFormatterBuilder appendChronologyId()
  DateTimeFormatterBuilder appendChronologyText(TextStyle textStyle)
  DateTimeFormatterBuilder appendLocalized(FormatStyle dateStyle, FormatStyle timeStyle)
  DateTimeFormatterBuilder appendLocalized(String requestedTemplate)
  DateTimeFormatterBuilder appendLiteral(char literal)
  DateTimeFormatterBuilder appendLiteral(String literal)
  DateTimeFormatterBuilder appendDayPeriodText(TextStyle style)
  DateTimeFormatterBuilder append(DateTimeFormatter formatter)
  DateTimeFormatterBuilder appendOptional(DateTimeFormatter formatter)
  DateTimeFormatterBuilder appendPattern(String pattern)
  DateTimeFormatterBuilder padNext(int padWidth)
  DateTimeFormatterBuilder padNext(int padWidth, char padChar)
  DateTimeFormatterBuilder optionalStart()
  DateTimeFormatterBuilder optionalEnd()
  DateTimeFormatter toFormatter()
  DateTimeFormatter toFormatter(Locale locale)
hidden final class java.time.format.DateTimeParseContext
  String toString()
class java.time.format.DateTimeParseException extends DateTimeException
  new(String message, CharSequence parsedData, int errorIndex)
  new(String message, CharSequence parsedData, int errorIndex, Throwable cause)
  String getParsedString()
  int getErrorIndex()
hidden final class java.time.format.DateTimePrintContext
  String toString()
hidden class java.time.format.DateTimeTextProvider
  String getText(TemporalField field, long value, TextStyle style, Locale locale)
  String getText(Chronology chrono, TemporalField field, long value, TextStyle style, Locale locale)
  Iterator<Entry<String, Long>> getTextIterator(TemporalField field, TextStyle style, Locale locale)
  Iterator<Entry<String, Long>> getTextIterator(Chronology chrono, TemporalField field, TextStyle style, Locale locale)
final class java.time.format.DecimalStyle
  static final DecimalStyle STANDARD
  static Set<Locale> getAvailableLocales()
  static DecimalStyle ofDefaultLocale()
  static DecimalStyle of(Locale locale)
  char getZeroDigit()
  DecimalStyle withZeroDigit(char zeroDigit)
  char getPositiveSign()
  DecimalStyle withPositiveSign(char positiveSign)
  char getNegativeSign()
  DecimalStyle withNegativeSign(char negativeSign)
  char getDecimalSeparator()
  DecimalStyle withDecimalSeparator(char decimalSeparator)
  boolean equals(Object obj)
  int hashCode()
  String toString()
enum java.time.format.FormatStyle
  FULL
  LONG
  MEDIUM
  SHORT
hidden final class java.time.format.Parsed implements TemporalAccessor
  boolean isSupported(TemporalField field)
  long getLong(TemporalField field)
  <R> R query(TemporalQuery<R> query)
  String toString()
enum java.time.format.ResolverStyle
  STRICT
  SMART
  LENIENT
enum java.time.format.SignStyle
  NORMAL
  ALWAYS
  NEVER
  NOT_NEGATIVE
  EXCEEDS_PAD
enum java.time.format.TextStyle
  FULL
  FULL_STANDALONE
  SHORT
  SHORT_STANDALONE
  NARROW
  NARROW_STANDALONE
  boolean isStandalone()
  TextStyle asStandalone()
  TextStyle asNormal()
hidden class java.time.format.ZoneName
  static String toZid(String zid, Locale locale)
  static String toZid(String zid)
enum java.time.temporal.ChronoField implements TemporalField
  NANO_OF_SECOND
  NANO_OF_DAY
  MICRO_OF_SECOND
  MICRO_OF_DAY
  MILLI_OF_SECOND
  MILLI_OF_DAY
  SECOND_OF_MINUTE
  SECOND_OF_DAY
  MINUTE_OF_HOUR
  MINUTE_OF_DAY
  HOUR_OF_AMPM
  CLOCK_HOUR_OF_AMPM
  HOUR_OF_DAY
  CLOCK_HOUR_OF_DAY
  AMPM_OF_DAY
  DAY_OF_WEEK
  ALIGNED_DAY_OF_WEEK_IN_MONTH
  ALIGNED_DAY_OF_WEEK_IN_YEAR
  DAY_OF_MONTH
  DAY_OF_YEAR
  EPOCH_DAY
  ALIGNED_WEEK_OF_MONTH
  ALIGNED_WEEK_OF_YEAR
  MONTH_OF_YEAR
  PROLEPTIC_MONTH
  YEAR_OF_ERA
  YEAR
  ERA
  INSTANT_SECONDS
  OFFSET_SECONDS
  String getDisplayName(Locale locale)
  TemporalUnit getBaseUnit()
  TemporalUnit getRangeUnit()
  ValueRange range()
  boolean isDateBased()
  boolean isTimeBased()
  long checkValidValue(long value)
  int checkValidIntValue(long value)
  boolean isSupportedBy(TemporalAccessor temporal)
  ValueRange rangeRefinedBy(TemporalAccessor temporal)
  long getFrom(TemporalAccessor temporal)
  <R extends Temporal> R adjustInto(R temporal, long newValue)
  String toString()
enum java.time.temporal.ChronoUnit implements TemporalUnit
  NANOS
  MICROS
  MILLIS
  SECONDS
  MINUTES
  HOURS
  HALF_DAYS
  DAYS
  WEEKS
  MONTHS
  YEARS
  DECADES
  CENTURIES
  MILLENNIA
  ERAS
  FOREVER
  Duration getDuration()
  boolean isDurationEstimated()
  boolean isDateBased()
  boolean isTimeBased()
  boolean isSupportedBy(Temporal temporal)
  <R extends Temporal> R addTo(R temporal, long amount)
  long between(Temporal temporal1Inclusive, Temporal temporal2Exclusive)
  String toString()
final class java.time.temporal.IsoFields
  static final TemporalField DAY_OF_QUARTER = Field.DAY_OF_QUARTER
  static final TemporalField QUARTER_OF_YEAR = Field.QUARTER_OF_YEAR
  static final TemporalField WEEK_OF_WEEK_BASED_YEAR = Field.WEEK_OF_WEEK_BASED_YEAR
  static final TemporalField WEEK_BASED_YEAR = Field.WEEK_BASED_YEAR
  static final TemporalUnit WEEK_BASED_YEARS = Unit.WEEK_BASED_YEARS
  static final TemporalUnit QUARTER_YEARS = Unit.QUARTER_YEARS
final class java.time.temporal.JulianFields
  static final TemporalField JULIAN_DAY = Field.JULIAN_DAY
  static final TemporalField MODIFIED_JULIAN_DAY = Field.MODIFIED_JULIAN_DAY
  static final TemporalField RATA_DIE = Field.RATA_DIE
interface java.time.temporal.Temporal extends TemporalAccessor
  abstract boolean isSupported(TemporalUnit unit)
  default Temporal with(TemporalAdjuster adjuster)
  abstract Temporal with(TemporalField field, long newValue)
  default Temporal plus(TemporalAmount amount)
  abstract Temporal plus(long amountToAdd, TemporalUnit unit)
  default Temporal minus(TemporalAmount amount)
  default Temporal minus(long amountToSubtract, TemporalUnit unit)
  abstract long until(Temporal endExclusive, TemporalUnit unit)
interface java.time.temporal.TemporalAccessor
  abstract boolean isSupported(TemporalField field)
  default ValueRange range(TemporalField field)
  default int get(TemporalField field)
  abstract long getLong(TemporalField field)
  default <R> R query(TemporalQuery<R> query)
interface java.time.temporal.TemporalAdjuster
  abstract Temporal adjustInto(Temporal temporal)
final class java.time.temporal.TemporalAdjusters
  static TemporalAdjuster ofDateAdjuster(UnaryOperator<LocalDate> dateBasedAdjuster)
  static TemporalAdjuster firstDayOfMonth()
  static TemporalAdjuster lastDayOfMonth()
  static TemporalAdjuster firstDayOfNextMonth()
  static TemporalAdjuster firstDayOfYear()
  static TemporalAdjuster lastDayOfYear()
  static TemporalAdjuster firstDayOfNextYear()
  static TemporalAdjuster firstInMonth(DayOfWeek dayOfWeek)
  static TemporalAdjuster lastInMonth(DayOfWeek dayOfWeek)
  static TemporalAdjuster dayOfWeekInMonth(int ordinal, DayOfWeek dayOfWeek)
  static TemporalAdjuster next(DayOfWeek dayOfWeek)
  static TemporalAdjuster nextOrSame(DayOfWeek dayOfWeek)
  static TemporalAdjuster previous(DayOfWeek dayOfWeek)
  static TemporalAdjuster previousOrSame(DayOfWeek dayOfWeek)
interface java.time.temporal.TemporalAmount
  abstract long get(TemporalUnit unit)
  abstract List<TemporalUnit> getUnits()
  abstract Temporal addTo(Temporal temporal)
  abstract Temporal subtractFrom(Temporal temporal)
interface java.time.temporal.TemporalField
  default String getDisplayName(Locale locale)
  abstract TemporalUnit getBaseUnit()
  abstract TemporalUnit getRangeUnit()
  abstract ValueRange range()
  abstract boolean isDateBased()
  abstract boolean isTimeBased()
  abstract boolean isSupportedBy(TemporalAccessor temporal)
  abstract ValueRange rangeRefinedBy(TemporalAccessor temporal)
  abstract long getFrom(TemporalAccessor temporal)
  abstract <R extends Temporal> R adjustInto(R temporal, long newValue)
  default TemporalAccessor resolve(Map<TemporalField, Long> fieldValues, TemporalAccessor partialTemporal, ResolverStyle resolverStyle)
  abstract String toString()
final class java.time.temporal.TemporalQueries
  static TemporalQuery<ZoneId> zoneId()
  static TemporalQuery<Chronology> chronology()
  static TemporalQuery<TemporalUnit> precision()
  static TemporalQuery<ZoneId> zone()
  static TemporalQuery<ZoneOffset> offset()
  static TemporalQuery<LocalDate> localDate()
  static TemporalQuery<LocalTime> localTime()
interface java.time.temporal.TemporalQuery<R>
  abstract R queryFrom(TemporalAccessor temporal)
interface java.time.temporal.TemporalUnit
  abstract Duration getDuration()
  abstract boolean isDurationEstimated()
  abstract boolean isDateBased()
  abstract boolean isTimeBased()
  default boolean isSupportedBy(Temporal temporal)
  abstract <R extends Temporal> R addTo(R temporal, long amount)
  abstract long between(Temporal temporal1Inclusive, Temporal temporal2Exclusive)
  abstract String toString()
class java.time.temporal.UnsupportedTemporalTypeException extends DateTimeException
  new(String message)
  new(String message, Throwable cause)
final class java.time.temporal.ValueRange implements Serializable
  static ValueRange of(long min, long max)
  static ValueRange of(long min, long maxSmallest, long maxLargest)
  static ValueRange of(long minSmallest, long minLargest, long maxSmallest, long maxLargest)
  boolean isFixed()
  long getMinimum()
  long getLargestMinimum()
  long getSmallestMaximum()
  long getMaximum()
  boolean isIntValue()
  boolean isValidValue(long value)
  boolean isValidIntValue(long value)
  long checkValidValue(long value, TemporalField field)
  int checkValidIntValue(long value, TemporalField field)
  boolean equals(Object obj)
  int hashCode()
  String toString()
final class java.time.temporal.WeekFields implements Serializable
  static final WeekFields ISO
  static final WeekFields SUNDAY_START
  static final TemporalUnit WEEK_BASED_YEARS = IsoFields.WEEK_BASED_YEARS
  static WeekFields of(Locale locale)
  static WeekFields of(DayOfWeek firstDayOfWeek, int minimalDaysInFirstWeek)
  DayOfWeek getFirstDayOfWeek()
  int getMinimalDaysInFirstWeek()
  TemporalField dayOfWeek()
  TemporalField weekOfMonth()
  TemporalField weekOfYear()
  TemporalField weekOfWeekBasedYear()
  TemporalField weekBasedYear()
  boolean equals(Object object)
  int hashCode()
  String toString()
abstract class java.util.AbstractCollection<E> implements Collection<E>
  protected new()
  abstract Iterator<E> iterator()
  abstract int size()
  boolean isEmpty()
  boolean contains(Object o)
  Object[] toArray()
  <T> T[] toArray(T[] a)
  boolean add(E e)
  boolean remove(Object o)
  boolean containsAll(Collection<?> c)
  boolean addAll(Collection<? extends E> c)
  boolean removeAll(Collection<?> c)
  boolean retainAll(Collection<?> c)
  void clear()
  String toString()
abstract class java.util.AbstractList<E> extends AbstractCollection<E> implements List<E>
  protected new()
  boolean add(E e)
  abstract E get(int index)
  E set(int index, E element)
  void add(int index, E element)
  E remove(int index)
  int indexOf(Object o)
  int lastIndexOf(Object o)
  void clear()
  boolean addAll(int index, Collection<? extends E> c)
  Iterator<E> iterator()
  ListIterator<E> listIterator()
  ListIterator<E> listIterator(int index)
  List<E> subList(int fromIndex, int toIndex)
  boolean equals(Object o)
  int hashCode()
  protected void removeRange(int fromIndex, int toIndex)
  protected int modCount
abstract class java.util.AbstractMap<K, V> implements Map<K, V>
  protected new()
  int size()
  boolean isEmpty()
  boolean containsValue(Object value)
  boolean containsKey(Object key)
  V get(Object key)
  V put(K key, V value)
  V remove(Object key)
  void putAll(Map<? extends K, ? extends V> m)
  void clear()
  Set<K> keySet()
  Collection<V> values()
  abstract Set<Entry<K, V>> entrySet()
  boolean equals(Object o)
  int hashCode()
  String toString()
  protected Object clone() throws CloneNotSupportedException
class java.util.AbstractMap.SimpleEntry<K, V> implements Entry<K, V>, java.io.Serializable
  new(K key, V value)
  new(Entry<? extends K, ? extends V> entry)
  K getKey()
  V getValue()
  V setValue(V value)
  boolean equals(Object o)
  int hashCode()
  String toString()
class java.util.AbstractMap.SimpleImmutableEntry<K, V> implements Entry<K, V>, java.io.Serializable
  new(K key, V value)
  new(Entry<? extends K, ? extends V> entry)
  K getKey()
  V getValue()
  V setValue(V value)
  boolean equals(Object o)
  int hashCode()
  String toString()
abstract class java.util.AbstractQueue<E> extends AbstractCollection<E> implements Queue<E>
  protected new()
  boolean add(E e)
  E remove()
  E element()
  void clear()
  boolean addAll(Collection<? extends E> c)
abstract class java.util.AbstractSequentialList<E> extends AbstractList<E>
  protected new()
  E get(int index)
  E set(int index, E element)
  void add(int index, E element)
  E remove(int index)
  boolean addAll(int index, Collection<? extends E> c)
  Iterator<E> iterator()
  abstract ListIterator<E> listIterator(int index)
abstract class java.util.AbstractSet<E> extends AbstractCollection<E> implements Set<E>
  protected new()
  boolean equals(Object o)
  int hashCode()
  boolean removeAll(Collection<?> c)
class java.util.ArrayDeque<E> extends AbstractCollection<E> implements Deque<E>, Cloneable, Serializable
  new()
  new(int numElements)
  new(Collection<? extends E> c)
  void addFirst(E e)
  void addLast(E e)
  boolean addAll(Collection<? extends E> c)
  boolean offerFirst(E e)
  boolean offerLast(E e)
  E removeFirst()
  E removeLast()
  E pollFirst()
  E pollLast()
  E getFirst()
  E getLast()
  E peekFirst()
  E peekLast()
  boolean removeFirstOccurrence(Object o)
  boolean removeLastOccurrence(Object o)
  boolean add(E e)
  boolean offer(E e)
  E remove()
  E poll()
  E element()
  E peek()
  void push(E e)
  E pop()
  int size()
  boolean isEmpty()
  Iterator<E> iterator()
  Iterator<E> descendingIterator()
  Spliterator<E> spliterator()
  void forEach(Consumer<? super E> action)
  boolean removeIf(Predicate<? super E> filter)
  boolean removeAll(Collection<?> c)
  boolean retainAll(Collection<?> c)
  boolean contains(Object o)
  boolean remove(Object o)
  void clear()
  Object[] toArray()
  <T> T[] toArray(T[] a)
  ArrayDeque<E> clone()
class java.util.ArrayList<E> extends AbstractList<E> implements List<E>, RandomAccess, Cloneable, java.io.Serializable
  new(int initialCapacity)
  new()
  new(Collection<? extends E> c)
  void trimToSize()
  void ensureCapacity(int minCapacity)
  int size()
  boolean isEmpty()
  boolean contains(Object o)
  int indexOf(Object o)
  int lastIndexOf(Object o)
  Object clone()
  Object[] toArray()
  <T> T[] toArray(T[] a)
  E get(int index)
  E getFirst()
  E getLast()
  E set(int index, E element)
  boolean add(E e)
  void add(int index, E element)
  void addFirst(E element)
  void addLast(E element)
  E remove(int index)
  E removeFirst()
  E removeLast()
  boolean equals(Object o)
  int hashCode()
  boolean remove(Object o)
  void clear()
  boolean addAll(Collection<? extends E> c)
  boolean addAll(int index, Collection<? extends E> c)
  protected void removeRange(int fromIndex, int toIndex)
  boolean removeAll(Collection<?> c)
  boolean retainAll(Collection<?> c)
  ListIterator<E> listIterator(int index)
  ListIterator<E> listIterator()
  Iterator<E> iterator()
  List<E> subList(int fromIndex, int toIndex)
  void forEach(Consumer<? super E> action)
  Spliterator<E> spliterator()
  boolean removeIf(Predicate<? super E> filter)
  void replaceAll(UnaryOperator<E> operator)
  void sort(Comparator<? super E> c)
hidden class java.util.ArrayPrefixHelpers
final class java.util.Arrays
  static void sort(int[] a)
  static void sort(int[] a, int fromIndex, int toIndex)
  static void sort(long[] a)
  static void sort(long[] a, int fromIndex, int toIndex)
  static void sort(short[] a)
  static void sort(short[] a, int fromIndex, int toIndex)
  static void sort(char[] a)
  static void sort(char[] a, int fromIndex, int toIndex)
  static void sort(byte[] a)
  static void sort(byte[] a, int fromIndex, int toIndex)
  static void sort(float[] a)
  static void sort(float[] a, int fromIndex, int toIndex)
  static void sort(double[] a)
  static void sort(double[] a, int fromIndex, int toIndex)
  static void parallelSort(byte[] a)
  static void parallelSort(byte[] a, int fromIndex, int toIndex)
  static void parallelSort(char[] a)
  static void parallelSort(char[] a, int fromIndex, int toIndex)
  static void parallelSort(short[] a)
  static void parallelSort(short[] a, int fromIndex, int toIndex)
  static void parallelSort(int[] a)
  static void parallelSort(int[] a, int fromIndex, int toIndex)
  static void parallelSort(long[] a)
  static void parallelSort(long[] a, int fromIndex, int toIndex)
  static void parallelSort(float[] a)
  static void parallelSort(float[] a, int fromIndex, int toIndex)
  static void parallelSort(double[] a)
  static void parallelSort(double[] a, int fromIndex, int toIndex)
  static <T extends Comparable<? super T>> void parallelSort(T[] a)
  static <T extends Comparable<? super T>> void parallelSort(T[] a, int fromIndex, int toIndex)
  static <T> void parallelSort(T[] a, Comparator<? super T> cmp)
  static <T> void parallelSort(T[] a, int fromIndex, int toIndex, Comparator<? super T> cmp)
  static void sort(Object[] a)
  static void sort(Object[] a, int fromIndex, int toIndex)
  static <T> void sort(T[] a, Comparator<? super T> c)
  static <T> void sort(T[] a, int fromIndex, int toIndex, Comparator<? super T> c)
  static <T> void parallelPrefix(T[] array, BinaryOperator<T> op)
  static <T> void parallelPrefix(T[] array, int fromIndex, int toIndex, BinaryOperator<T> op)
  static void parallelPrefix(long[] array, LongBinaryOperator op)
  static void parallelPrefix(long[] array, int fromIndex, int toIndex, LongBinaryOperator op)
  static void parallelPrefix(double[] array, DoubleBinaryOperator op)
  static void parallelPrefix(double[] array, int fromIndex, int toIndex, DoubleBinaryOperator op)
  static void parallelPrefix(int[] array, IntBinaryOperator op)
  static void parallelPrefix(int[] array, int fromIndex, int toIndex, IntBinaryOperator op)
  static int binarySearch(long[] a, long key)
  static int binarySearch(long[] a, int fromIndex, int toIndex, long key)
  static int binarySearch(int[] a, int key)
  static int binarySearch(int[] a, int fromIndex, int toIndex, int key)
  static int binarySearch(short[] a, short key)
  static int binarySearch(short[] a, int fromIndex, int toIndex, short key)
  static int binarySearch(char[] a, char key)
  static int binarySearch(char[] a, int fromIndex, int toIndex, char key)
  static int binarySearch(byte[] a, byte key)
  static int binarySearch(byte[] a, int fromIndex, int toIndex, byte key)
  static int binarySearch(double[] a, double key)
  static int binarySearch(double[] a, int fromIndex, int toIndex, double key)
  static int binarySearch(float[] a, float key)
  static int binarySearch(float[] a, int fromIndex, int toIndex, float key)
  static int binarySearch(Object[] a, Object key)
  static int binarySearch(Object[] a, int fromIndex, int toIndex, Object key)
  static <T> int binarySearch(T[] a, T key, Comparator<? super T> c)
  static <T> int binarySearch(T[] a, int fromIndex, int toIndex, T key, Comparator<? super T> c)
  static boolean equals(long[] a, long[] a2)
  static boolean equals(long[] a, int aFromIndex, int aToIndex, long[] b, int bFromIndex, int bToIndex)
  static boolean equals(int[] a, int[] a2)
  static boolean equals(int[] a, int aFromIndex, int aToIndex, int[] b, int bFromIndex, int bToIndex)
  static boolean equals(short[] a, short[] a2)
  static boolean equals(short[] a, int aFromIndex, int aToIndex, short[] b, int bFromIndex, int bToIndex)
  static boolean equals(char[] a, char[] a2)
  static boolean equals(char[] a, int aFromIndex, int aToIndex, char[] b, int bFromIndex, int bToIndex)
  static boolean equals(byte[] a, byte[] a2)
  static boolean equals(byte[] a, int aFromIndex, int aToIndex, byte[] b, int bFromIndex, int bToIndex)
  static boolean equals(boolean[] a, boolean[] a2)
  static boolean equals(boolean[] a, int aFromIndex, int aToIndex, boolean[] b, int bFromIndex, int bToIndex)
  static boolean equals(double[] a, double[] a2)
  static boolean equals(double[] a, int aFromIndex, int aToIndex, double[] b, int bFromIndex, int bToIndex)
  static boolean equals(float[] a, float[] a2)
  static boolean equals(float[] a, int aFromIndex, int aToIndex, float[] b, int bFromIndex, int bToIndex)
  static boolean equals(Object[] a, Object[] a2)
  static boolean equals(Object[] a, int aFromIndex, int aToIndex, Object[] b, int bFromIndex, int bToIndex)
  static <T> boolean equals(T[] a, T[] a2, Comparator<? super T> cmp)
  static <T> boolean equals(T[] a, int aFromIndex, int aToIndex, T[] b, int bFromIndex, int bToIndex, Comparator<? super T> cmp)
  static void fill(long[] a, long val)
  static void fill(long[] a, int fromIndex, int toIndex, long val)
  static void fill(int[] a, int val)
  static void fill(int[] a, int fromIndex, int toIndex, int val)
  static void fill(short[] a, short val)
  static void fill(short[] a, int fromIndex, int toIndex, short val)
  static void fill(char[] a, char val)
  static void fill(char[] a, int fromIndex, int toIndex, char val)
  static void fill(byte[] a, byte val)
  static void fill(byte[] a, int fromIndex, int toIndex, byte val)
  static void fill(boolean[] a, boolean val)
  static void fill(boolean[] a, int fromIndex, int toIndex, boolean val)
  static void fill(double[] a, double val)
  static void fill(double[] a, int fromIndex, int toIndex, double val)
  static void fill(float[] a, float val)
  static void fill(float[] a, int fromIndex, int toIndex, float val)
  static void fill(Object[] a, Object val)
  static void fill(Object[] a, int fromIndex, int toIndex, Object val)
  static <T> T[] copyOf(T[] original, int newLength)
  static <T, U> T[] copyOf(U[] original, int newLength, Class<? extends T[]> newType)
  static byte[] copyOf(byte[] original, int newLength)
  static short[] copyOf(short[] original, int newLength)
  static int[] copyOf(int[] original, int newLength)
  static long[] copyOf(long[] original, int newLength)
  static char[] copyOf(char[] original, int newLength)
  static float[] copyOf(float[] original, int newLength)
  static double[] copyOf(double[] original, int newLength)
  static boolean[] copyOf(boolean[] original, int newLength)
  static <T> T[] copyOfRange(T[] original, int from, int to)
  static <T, U> T[] copyOfRange(U[] original, int from, int to, Class<? extends T[]> newType)
  static byte[] copyOfRange(byte[] original, int from, int to)
  static short[] copyOfRange(short[] original, int from, int to)
  static int[] copyOfRange(int[] original, int from, int to)
  static long[] copyOfRange(long[] original, int from, int to)
  static char[] copyOfRange(char[] original, int from, int to)
  static float[] copyOfRange(float[] original, int from, int to)
  static double[] copyOfRange(double[] original, int from, int to)
  static boolean[] copyOfRange(boolean[] original, int from, int to)
  static <T> List<T> asList(T... a)
  static int hashCode(long[] a)
  static int hashCode(int[] a)
  static int hashCode(short[] a)
  static int hashCode(char[] a)
  static int hashCode(byte[] a)
  static int hashCode(boolean[] a)
  static int hashCode(float[] a)
  static int hashCode(double[] a)
  static int hashCode(Object[] a)
  static int deepHashCode(Object[] a)
  static boolean deepEquals(Object[] a1, Object[] a2)
  static String toString(long[] a)
  static String toString(int[] a)
  static String toString(short[] a)
  static String toString(char[] a)
  static String toString(byte[] a)
  static String toString(boolean[] a)
  static String toString(float[] a)
  static String toString(double[] a)
  static String toString(Object[] a)
  static String deepToString(Object[] a)
  static <T> void setAll(T[] array, IntFunction<? extends T> generator)
  static <T> void parallelSetAll(T[] array, IntFunction<? extends T> generator)
  static void setAll(int[] array, IntUnaryOperator generator)
  static void parallelSetAll(int[] array, IntUnaryOperator generator)
  static void setAll(long[] array, IntToLongFunction generator)
  static void parallelSetAll(long[] array, IntToLongFunction generator)
  static void setAll(double[] array, IntToDoubleFunction generator)
  static void parallelSetAll(double[] array, IntToDoubleFunction generator)
  static <T> Spliterator<T> spliterator(T[] array)
  static <T> Spliterator<T> spliterator(T[] array, int startInclusive, int endExclusive)
  static Spliterator.OfInt spliterator(int[] array)
  static Spliterator.OfInt spliterator(int[] array, int startInclusive, int endExclusive)
  static Spliterator.OfLong spliterator(long[] array)
  static Spliterator.OfLong spliterator(long[] array, int startInclusive, int endExclusive)
  static Spliterator.OfDouble spliterator(double[] array)
  static Spliterator.OfDouble spliterator(double[] array, int startInclusive, int endExclusive)
  static <T> Stream<T> stream(T[] array)
  static <T> Stream<T> stream(T[] array, int startInclusive, int endExclusive)
  static IntStream stream(int[] array)
  static IntStream stream(int[] array, int startInclusive, int endExclusive)
  static LongStream stream(long[] array)
  static LongStream stream(long[] array, int startInclusive, int endExclusive)
  static DoubleStream stream(double[] array)
  static DoubleStream stream(double[] array, int startInclusive, int endExclusive)
  static int compare(boolean[] a, boolean[] b)
  static int compare(boolean[] a, int aFromIndex, int aToIndex, boolean[] b, int bFromIndex, int bToIndex)
  static int compare(byte[] a, byte[] b)
  static int compare(byte[] a, int aFromIndex, int aToIndex, byte[] b, int bFromIndex, int bToIndex)
  static int compareUnsigned(byte[] a, byte[] b)
  static int compareUnsigned(byte[] a, int aFromIndex, int aToIndex, byte[] b, int bFromIndex, int bToIndex)
  static int compare(short[] a, short[] b)
  static int compare(short[] a, int aFromIndex, int aToIndex, short[] b, int bFromIndex, int bToIndex)
  static int compareUnsigned(short[] a, short[] b)
  static int compareUnsigned(short[] a, int aFromIndex, int aToIndex, short[] b, int bFromIndex, int bToIndex)
  static int compare(char[] a, char[] b)
  static int compare(char[] a, int aFromIndex, int aToIndex, char[] b, int bFromIndex, int bToIndex)
  static int compare(int[] a, int[] b)
  static int compare(int[] a, int aFromIndex, int aToIndex, int[] b, int bFromIndex, int bToIndex)
  static int compareUnsigned(int[] a, int[] b)
  static int compareUnsigned(int[] a, int aFromIndex, int aToIndex, int[] b, int bFromIndex, int bToIndex)
  static int compare(long[] a, long[] b)
  static int compare(long[] a, int aFromIndex, int aToIndex, long[] b, int bFromIndex, int bToIndex)
  static int compareUnsigned(long[] a, long[] b)
  static int compareUnsigned(long[] a, int aFromIndex, int aToIndex, long[] b, int bFromIndex, int bToIndex)
  static int compare(float[] a, float[] b)
  static int compare(float[] a, int aFromIndex, int aToIndex, float[] b, int bFromIndex, int bToIndex)
  static int compare(double[] a, double[] b)
  static int compare(double[] a, int aFromIndex, int aToIndex, double[] b, int bFromIndex, int bToIndex)
  static <T extends Comparable<? super T>> int compare(T[] a, T[] b)
  static <T extends Comparable<? super T>> int compare(T[] a, int aFromIndex, int aToIndex, T[] b, int bFromIndex, int bToIndex)
  static <T> int compare(T[] a, T[] b, Comparator<? super T> cmp)
  static <T> int compare(T[] a, int aFromIndex, int aToIndex, T[] b, int bFromIndex, int bToIndex, Comparator<? super T> cmp)
  static int mismatch(boolean[] a, boolean[] b)
  static int mismatch(boolean[] a, int aFromIndex, int aToIndex, boolean[] b, int bFromIndex, int bToIndex)
  static int mismatch(byte[] a, byte[] b)
  static int mismatch(byte[] a, int aFromIndex, int aToIndex, byte[] b, int bFromIndex, int bToIndex)
  static int mismatch(char[] a, char[] b)
  static int mismatch(char[] a, int aFromIndex, int aToIndex, char[] b, int bFromIndex, int bToIndex)
  static int mismatch(short[] a, short[] b)
  static int mismatch(short[] a, int aFromIndex, int aToIndex, short[] b, int bFromIndex, int bToIndex)
  static int mismatch(int[] a, int[] b)
  static int mismatch(int[] a, int aFromIndex, int aToIndex, int[] b, int bFromIndex, int bToIndex)
  static int mismatch(long[] a, long[] b)
  static int mismatch(long[] a, int aFromIndex, int aToIndex, long[] b, int bFromIndex, int bToIndex)
  static int mismatch(float[] a, float[] b)
  static int mismatch(float[] a, int aFromIndex, int aToIndex, float[] b, int bFromIndex, int bToIndex)
  static int mismatch(double[] a, double[] b)
  static int mismatch(double[] a, int aFromIndex, int aToIndex, double[] b, int bFromIndex, int bToIndex)
  static int mismatch(Object[] a, Object[] b)
  static int mismatch(Object[] a, int aFromIndex, int aToIndex, Object[] b, int bFromIndex, int bToIndex)
  static <T> int mismatch(T[] a, T[] b, Comparator<? super T> cmp)
  static <T> int mismatch(T[] a, int aFromIndex, int aToIndex, T[] b, int bFromIndex, int bToIndex, Comparator<? super T> cmp)
hidden class java.util.ArraysParallelSortHelpers
class java.util.Base64
  static Encoder getEncoder()
  static Encoder getUrlEncoder()
  static Encoder getMimeEncoder()
  static Encoder getMimeEncoder(int lineLength, byte[] lineSeparator)
  static Decoder getDecoder()
  static Decoder getUrlDecoder()
  static Decoder getMimeDecoder()
class java.util.Base64.Encoder
  byte[] encode(byte[] src)
  int encode(byte[] src, byte[] dst)
  String encodeToString(byte[] src)
  ByteBuffer encode(ByteBuffer buffer)
  OutputStream wrap(OutputStream os)
  Encoder withoutPadding()
class java.util.Base64.Decoder
  byte[] decode(byte[] src)
  byte[] decode(String src)
  int decode(byte[] src, byte[] dst)
  ByteBuffer decode(ByteBuffer buffer)
  InputStream wrap(InputStream is)
class java.util.BitSet implements Cloneable, java.io.Serializable
  new()
  new(int nbits)
  static BitSet valueOf(long[] longs)
  static BitSet valueOf(LongBuffer lb)
  static BitSet valueOf(byte[] bytes)
  static BitSet valueOf(ByteBuffer bb)
  byte[] toByteArray()
  long[] toLongArray()
  void flip(int bitIndex)
  void flip(int fromIndex, int toIndex)
  void set(int bitIndex)
  void set(int bitIndex, boolean value)
  void set(int fromIndex, int toIndex)
  void set(int fromIndex, int toIndex, boolean value)
  void clear(int bitIndex)
  void clear(int fromIndex, int toIndex)
  void clear()
  boolean get(int bitIndex)
  BitSet get(int fromIndex, int toIndex)
  int nextSetBit(int fromIndex)
  int nextClearBit(int fromIndex)
  int previousSetBit(int fromIndex)
  int previousClearBit(int fromIndex)
  int length()
  boolean isEmpty()
  boolean intersects(BitSet set)
  int cardinality()
  void and(BitSet set)
  void or(BitSet set)
  void xor(BitSet set)
  void andNot(BitSet set)
  int hashCode()
  int size()
  boolean equals(Object obj)
  Object clone()
  String toString()
  IntStream stream()
abstract class java.util.Calendar implements Serializable, Cloneable, Comparable<Calendar>
  static final int ERA = 0
  static final int YEAR = 1
  static final int MONTH = 2
  static final int WEEK_OF_YEAR = 3
  static final int WEEK_OF_MONTH = 4
  static final int DATE = 5
  static final int DAY_OF_MONTH = 5
  static final int DAY_OF_YEAR = 6
  static final int DAY_OF_WEEK = 7
  static final int DAY_OF_WEEK_IN_MONTH = 8
  static final int AM_PM = 9
  static final int HOUR = 10
  static final int HOUR_OF_DAY = 11
  static final int MINUTE = 12
  static final int SECOND = 13
  static final int MILLISECOND = 14
  static final int ZONE_OFFSET = 15
  static final int DST_OFFSET = 16
  static final int FIELD_COUNT = 17
  static final int SUNDAY = 1
  static final int MONDAY = 2
  static final int TUESDAY = 3
  static final int WEDNESDAY = 4
  static final int THURSDAY = 5
  static final int FRIDAY = 6
  static final int SATURDAY = 7
  static final int JANUARY = 0
  static final int FEBRUARY = 1
  static final int MARCH = 2
  static final int APRIL = 3
  static final int MAY = 4
  static final int JUNE = 5
  static final int JULY = 6
  static final int AUGUST = 7
  static final int SEPTEMBER = 8
  static final int OCTOBER = 9
  static final int NOVEMBER = 10
  static final int DECEMBER = 11
  static final int UNDECIMBER = 12
  static final int AM = 0
  static final int PM = 1
  static final int ALL_STYLES = 0
  static final int SHORT = 1
  static final int LONG = 2
  static final int NARROW_FORMAT = 4
  static final int NARROW_STANDALONE = NARROW_FORMAT | STANDALONE_MASK
  static final int SHORT_FORMAT = 1
  static final int LONG_FORMAT = 2
  static final int SHORT_STANDALONE = SHORT | STANDALONE_MASK
  static final int LONG_STANDALONE = LONG | STANDALONE_MASK
  protected int[] fields
  protected boolean[] isSet
  protected long time
  protected boolean isTimeSet
  protected boolean areFieldsSet
  protected new()
  protected new(TimeZone zone, Locale aLocale)
  static Calendar getInstance()
  static Calendar getInstance(TimeZone zone)
  static Calendar getInstance(Locale aLocale)
  static Calendar getInstance(TimeZone zone, Locale aLocale)
  static Locale[] getAvailableLocales()
  protected abstract void computeTime()
  protected abstract void computeFields()
  final Date getTime()
  final void setTime(Date date)
  long getTimeInMillis()
  void setTimeInMillis(long millis)
  int get(int field)
  protected final int internalGet(int field)
  void set(int field, int value)
  final void set(int year, int month, int date)
  final void set(int year, int month, int date, int hourOfDay, int minute)
  final void set(int year, int month, int date, int hourOfDay, int minute, int second)
  final void clear()
  final void clear(int field)
  final boolean isSet(int field)
  String getDisplayName(int field, int style, Locale locale)
  Map<String, Integer> getDisplayNames(int field, int style, Locale locale)
  protected void complete()
  static Set<String> getAvailableCalendarTypes()
  String getCalendarType()
  boolean equals(Object obj)
  int hashCode()
  boolean before(Object when)
  boolean after(Object when)
  int compareTo(Calendar anotherCalendar)
  abstract void add(int field, int amount)
  abstract void roll(int field, boolean up)
  void roll(int field, int amount)
  void setTimeZone(TimeZone value)
  TimeZone getTimeZone()
  void setLenient(boolean lenient)
  boolean isLenient()
  void setFirstDayOfWeek(int value)
  int getFirstDayOfWeek()
  void setMinimalDaysInFirstWeek(int value)
  int getMinimalDaysInFirstWeek()
  boolean isWeekDateSupported()
  int getWeekYear()
  void setWeekDate(int weekYear, int weekOfYear, int dayOfWeek)
  int getWeeksInWeekYear()
  abstract int getMinimum(int field)
  abstract int getMaximum(int field)
  abstract int getGreatestMinimum(int field)
  abstract int getLeastMaximum(int field)
  int getActualMinimum(int field)
  int getActualMaximum(int field)
  Object clone()
  String toString()
  final Instant toInstant()
class java.util.Calendar.Builder
  new()
  Builder setInstant(long instant)
  Builder setInstant(Date instant)
  Builder set(int field, int value)
  Builder setFields(int... fieldValuePairs)
  Builder setDate(int year, int month, int dayOfMonth)
  Builder setTimeOfDay(int hourOfDay, int minute, int second)
  Builder setTimeOfDay(int hourOfDay, int minute, int second, int millis)
  Builder setWeekDate(int weekYear, int weekOfYear, int dayOfWeek)
  Builder setTimeZone(TimeZone zone)
  Builder setLenient(boolean lenient)
  Builder setCalendarType(String type)
  Builder setLocale(Locale locale)
  Builder setWeekDefinition(int firstDayOfWeek, int minimalDaysInFirstWeek)
  Calendar build()
interface java.util.Collection<E> extends Iterable<E>
  abstract int size()
  abstract boolean isEmpty()
  abstract boolean contains(Object o)
  abstract Iterator<E> iterator()
  abstract Object[] toArray()
  abstract <T> T[] toArray(T[] a)
  default <T> T[] toArray(IntFunction<T[]> generator)
  abstract boolean add(E e)
  abstract boolean remove(Object o)
  abstract boolean containsAll(Collection<?> c)
  abstract boolean addAll(Collection<? extends E> c)
  abstract boolean removeAll(Collection<?> c)
  default boolean removeIf(Predicate<? super E> filter)
  abstract boolean retainAll(Collection<?> c)
  abstract void clear()
  abstract boolean equals(Object o)
  abstract int hashCode()
  default Spliterator<E> spliterator()
  default Stream<E> stream()
  default Stream<E> parallelStream()
class java.util.Collections
  static <T extends Comparable<? super T>> void sort(List<T> list)
  static <T> void sort(List<T> list, Comparator<? super T> c)
  static <T> int binarySearch(List<? extends Comparable<? super T>> list, T key)
  static <T> int binarySearch(List<? extends T> list, T key, Comparator<? super T> c)
  static void reverse(List<?> list)
  static void shuffle(List<?> list)
  static void shuffle(List<?> list, Random rnd)
  static void shuffle(List<?> list, RandomGenerator rnd)
  static void swap(List<?> list, int i, int j)
  static <T> void fill(List<? super T> list, T obj)
  static <T> void copy(List<? super T> dest, List<? extends T> src)
  static <T extends Object & Comparable<? super T>> T min(Collection<? extends T> coll)
  static <T> T min(Collection<? extends T> coll, Comparator<? super T> comp)
  static <T extends Object & Comparable<? super T>> T max(Collection<? extends T> coll)
  static <T> T max(Collection<? extends T> coll, Comparator<? super T> comp)
  static void rotate(List<?> list, int distance)
  static <T> boolean replaceAll(List<T> list, T oldVal, T newVal)
  static int indexOfSubList(List<?> source, List<?> target)
  static int lastIndexOfSubList(List<?> source, List<?> target)
  static <T> Collection<T> unmodifiableCollection(Collection<? extends T> c)
  static <T> SequencedCollection<T> unmodifiableSequencedCollection(SequencedCollection<? extends T> c)
  static <T> Set<T> unmodifiableSet(Set<? extends T> s)
  static <T> SequencedSet<T> unmodifiableSequencedSet(SequencedSet<? extends T> s)
  static <T> SortedSet<T> unmodifiableSortedSet(SortedSet<T> s)
  static <T> NavigableSet<T> unmodifiableNavigableSet(NavigableSet<T> s)
  static <T> List<T> unmodifiableList(List<? extends T> list)
  static <K, V> Map<K, V> unmodifiableMap(Map<? extends K, ? extends V> m)
  static <K, V> SequencedMap<K, V> unmodifiableSequencedMap(SequencedMap<? extends K, ? extends V> m)
  static <K, V> SortedMap<K, V> unmodifiableSortedMap(SortedMap<K, ? extends V> m)
  static <K, V> NavigableMap<K, V> unmodifiableNavigableMap(NavigableMap<K, ? extends V> m)
  static <T> Collection<T> synchronizedCollection(Collection<T> c)
  static <T> Set<T> synchronizedSet(Set<T> s)
  static <T> SortedSet<T> synchronizedSortedSet(SortedSet<T> s)
  static <T> NavigableSet<T> synchronizedNavigableSet(NavigableSet<T> s)
  static <T> List<T> synchronizedList(List<T> list)
  static <K, V> Map<K, V> synchronizedMap(Map<K, V> m)
  static <K, V> SortedMap<K, V> synchronizedSortedMap(SortedMap<K, V> m)
  static <K, V> NavigableMap<K, V> synchronizedNavigableMap(NavigableMap<K, V> m)
  static <E> Collection<E> checkedCollection(Collection<E> c, Class<E> type)
  static <E> Queue<E> checkedQueue(Queue<E> queue, Class<E> type)
  static <E> Set<E> checkedSet(Set<E> s, Class<E> type)
  static <E> SortedSet<E> checkedSortedSet(SortedSet<E> s, Class<E> type)
  static <E> NavigableSet<E> checkedNavigableSet(NavigableSet<E> s, Class<E> type)
  static <E> List<E> checkedList(List<E> list, Class<E> type)
  static <K, V> Map<K, V> checkedMap(Map<K, V> m, Class<K> keyType, Class<V> valueType)
  static <K, V> SortedMap<K, V> checkedSortedMap(SortedMap<K, V> m, Class<K> keyType, Class<V> valueType)
  static <K, V> NavigableMap<K, V> checkedNavigableMap(NavigableMap<K, V> m, Class<K> keyType, Class<V> valueType)
  static <T> Iterator<T> emptyIterator()
  static <T> ListIterator<T> emptyListIterator()
  static <T> Enumeration<T> emptyEnumeration()
  static final Set EMPTY_SET = new EmptySet<>()
  static final <T> Set<T> emptySet()
  static <E> SortedSet<E> emptySortedSet()
  static <E> NavigableSet<E> emptyNavigableSet()
  static final List EMPTY_LIST = new EmptyList<>()
  static final <T> List<T> emptyList()
  static final Map EMPTY_MAP = new EmptyMap<>()
  static final <K, V> Map<K, V> emptyMap()
  static final <K, V> SortedMap<K, V> emptySortedMap()
  static final <K, V> NavigableMap<K, V> emptyNavigableMap()
  static <T> Set<T> singleton(T o)
  static <T> List<T> singletonList(T o)
  static <K, V> Map<K, V> singletonMap(K key, V value)
  static <T> List<T> nCopies(int n, T o)
  static <T> Comparator<T> reverseOrder()
  static <T> Comparator<T> reverseOrder(Comparator<T> cmp)
  static <T> Enumeration<T> enumeration(Collection<T> c)
  static <T> ArrayList<T> list(Enumeration<T> e)
  static int frequency(Collection<?> c, Object o)
  static boolean disjoint(Collection<?> c1, Collection<?> c2)
  static <T> boolean addAll(Collection<? super T> c, T... elements)
  static <E> Set<E> newSetFromMap(Map<E, Boolean> map)
  static <E> SequencedSet<E> newSequencedSetFromMap(SequencedMap<E, Boolean> map)
  static <T> Queue<T> asLifoQueue(Deque<T> deque)
hidden class java.util.ComparableTimSort
interface java.util.Comparator<T>
  abstract int compare(T o1, T o2)
  abstract boolean equals(Object obj)
  default Comparator<T> reversed()
  default Comparator<T> thenComparing(Comparator<? super T> other)
  default <U> Comparator<T> thenComparing(Function<? super T, ? extends U> keyExtractor, Comparator<? super U> keyComparator)
  default <U extends Comparable<? super U>> Comparator<T> thenComparing(Function<? super T, ? extends U> keyExtractor)
  default Comparator<T> thenComparingInt(ToIntFunction<? super T> keyExtractor)
  default Comparator<T> thenComparingLong(ToLongFunction<? super T> keyExtractor)
  default Comparator<T> thenComparingDouble(ToDoubleFunction<? super T> keyExtractor)
  static <T extends Comparable<? super T>> Comparator<T> reverseOrder()
  static <T extends Comparable<? super T>> Comparator<T> naturalOrder()
  static <T> Comparator<T> nullsFirst(Comparator<? super T> comparator)
  static <T> Comparator<T> nullsLast(Comparator<? super T> comparator)
  static <T, U> Comparator<T> comparing(Function<? super T, ? extends U> keyExtractor, Comparator<? super U> keyComparator)
  static <T, U extends Comparable<? super U>> Comparator<T> comparing(Function<? super T, ? extends U> keyExtractor)
  static <T> Comparator<T> comparingInt(ToIntFunction<? super T> keyExtractor)
  static <T> Comparator<T> comparingLong(ToLongFunction<? super T> keyExtractor)
  static <T> Comparator<T> comparingDouble(ToDoubleFunction<? super T> keyExtractor)
hidden class java.util.Comparators
class java.util.ConcurrentModificationException extends RuntimeException
  new()
  new(String message)
  new(Throwable cause)
  new(String message, Throwable cause)
final class java.util.Currency implements Serializable
  static Currency getInstance(String currencyCode)
  static Currency getInstance(Locale locale)
  static Set<Currency> getAvailableCurrencies()
  String getCurrencyCode()
  String getSymbol()
  String getSymbol(Locale locale)
  int getDefaultFractionDigits()
  int getNumericCode()
  String getNumericCodeAsString()
  String getDisplayName()
  String getDisplayName(Locale locale)
  String toString()
class java.util.Date implements java.io.Serializable, Cloneable, Comparable<Date>
  new()
  new(long date)
  deprecated new(int year, int month, int date)
  deprecated new(int year, int month, int date, int hrs, int min)
  deprecated new(int year, int month, int date, int hrs, int min, int sec)
  deprecated new(String s)
  Object clone()
  deprecated static long UTC(int year, int month, int date, int hrs, int min, int sec)
  deprecated static long parse(String s)
  deprecated int getYear()
  deprecated void setYear(int year)
  deprecated int getMonth()
  deprecated void setMonth(int month)
  deprecated int getDate()
  deprecated void setDate(int date)
  deprecated int getDay()
  deprecated int getHours()
  deprecated void setHours(int hours)
  deprecated int getMinutes()
  deprecated void setMinutes(int minutes)
  deprecated int getSeconds()
  deprecated void setSeconds(int seconds)
  long getTime()
  void setTime(long time)
  boolean before(Date when)
  boolean after(Date when)
  boolean equals(Object obj)
  int compareTo(Date anotherDate)
  int hashCode()
  String toString()
  deprecated String toLocaleString()
  deprecated String toGMTString()
  deprecated int getTimezoneOffset()
  static Date from(Instant instant)
  Instant toInstant()
hidden final class java.util.DecimalDigits implements Digits
  int digits(long value, byte[] buffer, int index, MethodHandle putCharMH) throws Throwable
  int size(long value)
interface java.util.Deque<E> extends Queue<E>, SequencedCollection<E>
  abstract void addFirst(E e)
  abstract void addLast(E e)
  abstract boolean offerFirst(E e)
  abstract boolean offerLast(E e)
  abstract E removeFirst()
  abstract E removeLast()
  abstract E pollFirst()
  abstract E pollLast()
  abstract E getFirst()
  abstract E getLast()
  abstract E peekFirst()
  abstract E peekLast()
  abstract boolean removeFirstOccurrence(Object o)
  abstract boolean removeLastOccurrence(Object o)
  abstract boolean add(E e)
  abstract boolean offer(E e)
  abstract E remove()
  abstract E poll()
  abstract E element()
  abstract E peek()
  abstract boolean addAll(Collection<? extends E> c)
  abstract void push(E e)
  abstract E pop()
  abstract boolean remove(Object o)
  abstract boolean contains(Object o)
  abstract int size()
  abstract Iterator<E> iterator()
  abstract Iterator<E> descendingIterator()
  default Deque<E> reversed()
abstract class java.util.Dictionary<K, V>
  new()
  abstract int size()
  abstract boolean isEmpty()
  abstract Enumeration<K> keys()
  abstract Enumeration<V> elements()
  abstract V get(Object key)
  abstract V put(K key, V value)
  abstract V remove(Object key)
hidden interface java.util.Digits
  abstract int digits(long value, byte[] buffer, int index, MethodHandle putCharMH) throws Throwable
  abstract int size(long value)
class java.util.DoubleSummaryStatistics implements DoubleConsumer
  new()
  new(long count, double min, double max, double sum) throws IllegalArgumentException
  void accept(double value)
  void combine(DoubleSummaryStatistics other)
  final long getCount()
  final double getSum()
  final double getMin()
  final double getMax()
  final double getAverage()
  String toString()
hidden final class java.util.DualPivotQuicksort
class java.util.DuplicateFormatFlagsException extends IllegalFormatException
  new(String f)
  String getFlags()
  String getMessage()
class java.util.EmptyStackException extends RuntimeException
  new()
class java.util.EnumMap<K extends Enum<K>, V> extends AbstractMap<K, V> implements java.io.Serializable, Cloneable
  new(Class<K> keyType)
  new(EnumMap<K, ? extends V> m)
  new(Map<K, ? extends V> m)
  int size()
  boolean containsValue(Object value)
  boolean containsKey(Object key)
  V get(Object key)
  V put(K key, V value)
  V remove(Object key)
  void putAll(Map<? extends K, ? extends V> m)
  void clear()
  Set<K> keySet()
  Collection<V> values()
  Set<Map.Entry<K, V>> entrySet()
  boolean equals(Object o)
  int hashCode()
  EnumMap<K, V> clone()
abstract class java.util.EnumSet<E extends Enum<E>> extends AbstractSet<E> implements Cloneable, java.io.Serializable
  static <E extends Enum<E>> EnumSet<E> noneOf(Class<E> elementType)
  static <E extends Enum<E>> EnumSet<E> allOf(Class<E> elementType)
  static <E extends Enum<E>> EnumSet<E> copyOf(EnumSet<E> s)
  static <E extends Enum<E>> EnumSet<E> copyOf(Collection<E> c)
  static <E extends Enum<E>> EnumSet<E> complementOf(EnumSet<E> s)
  static <E extends Enum<E>> EnumSet<E> of(E e)
  static <E extends Enum<E>> EnumSet<E> of(E e1, E e2)
  static <E extends Enum<E>> EnumSet<E> of(E e1, E e2, E e3)
  static <E extends Enum<E>> EnumSet<E> of(E e1, E e2, E e3, E e4)
  static <E extends Enum<E>> EnumSet<E> of(E e1, E e2, E e3, E e4, E e5)
  static <E extends Enum<E>> EnumSet<E> of(E first, E... rest)
  static <E extends Enum<E>> EnumSet<E> range(E from, E to)
  EnumSet<E> clone()
interface java.util.Enumeration<E>
  abstract boolean hasMoreElements()
  abstract E nextElement()
  default Iterator<E> asIterator()
interface java.util.EventListener
abstract class java.util.EventListenerProxy<T extends EventListener> implements EventListener
  new(T listener)
  T getListener()
class java.util.EventObject implements java.io.Serializable
  protected Object source
  new(Object source)
  Object getSource()
  String toString()
class java.util.FormatFlagsConversionMismatchException extends IllegalFormatException
  new(String f, char c)
  String getFlags()
  char getConversion()
  String getMessage()
hidden class java.util.FormatItem
final class java.util.FormatProcessor implements Processor<String, RuntimeException>, Linkage
  static FormatProcessor create(Locale locale)
  final String process(StringTemplate stringTemplate)
  MethodHandle linkage(List<String> fragments, MethodType type)
  static final FormatProcessor FMT
interface java.util.Formattable
  abstract void formatTo(Formatter formatter, int flags, int width, int precision)
class java.util.FormattableFlags
  static final int LEFT_JUSTIFY = 1<<0
  static final int UPPERCASE = 1<<1
  static final int ALTERNATE = 1<<2
final class java.util.Formatter implements Closeable, Flushable
  new()
  new(Appendable a)
  new(Locale l)
  new(Appendable a, Locale l)
  new(String fileName) throws FileNotFoundException
  new(String fileName, String csn) throws FileNotFoundException, UnsupportedEncodingException
  new(String fileName, String csn, Locale l) throws FileNotFoundException, UnsupportedEncodingException
  new(String fileName, Charset charset, Locale l) throws IOException
  new(File file) throws FileNotFoundException
  new(File file, String csn) throws FileNotFoundException, UnsupportedEncodingException
  new(File file, String csn, Locale l) throws FileNotFoundException, UnsupportedEncodingException
  new(File file, Charset charset, Locale l) throws IOException
  new(PrintStream ps)
  new(OutputStream os)
  new(OutputStream os, String csn) throws UnsupportedEncodingException
  new(OutputStream os, String csn, Locale l) throws UnsupportedEncodingException
  new(OutputStream os, Charset charset, Locale l)
  Locale locale()
  Appendable out()
  String toString()
  void flush()
  void close()
  IOException ioException()
  Formatter format(String format, Object... args)
  Formatter format(Locale l, String format, Object... args)
enum java.util.Formatter.BigDecimalLayoutForm
  SCIENTIFIC
  DECIMAL_FLOAT
hidden final class java.util.FormatterBuilder
class java.util.FormatterClosedException extends IllegalStateException
  new()
class java.util.GregorianCalendar extends Calendar
  static final int BC = 0
  static final int AD = 1
  new()
  new(TimeZone zone)
  new(Locale aLocale)
  new(TimeZone zone, Locale aLocale)
  new(int year, int month, int dayOfMonth)
  new(int year, int month, int dayOfMonth, int hourOfDay, int minute)
  new(int year, int month, int dayOfMonth, int hourOfDay, int minute, int second)
  void setGregorianChange(Date date)
  final Date getGregorianChange()
  boolean isLeapYear(int year)
  String getCalendarType()
  boolean equals(Object obj)
  int hashCode()
  void add(int field, int amount)
  void roll(int field, boolean up)
  void roll(int field, int amount)
  int getMinimum(int field)
  int getMaximum(int field)
  int getGreatestMinimum(int field)
  int getLeastMaximum(int field)
  int getActualMinimum(int field)
  int getActualMaximum(int field)
  Object clone()
  TimeZone getTimeZone()
  void setTimeZone(TimeZone zone)
  final boolean isWeekDateSupported()
  int getWeekYear()
  void setWeekDate(int weekYear, int weekOfYear, int dayOfWeek)
  int getWeeksInWeekYear()
  protected void computeFields()
  protected void computeTime()
  ZonedDateTime toZonedDateTime()
  static GregorianCalendar from(ZonedDateTime zdt)
class java.util.HashMap<K, V> extends AbstractMap<K, V> implements Map<K, V>, Cloneable, Serializable
  new(int initialCapacity, float loadFactor)
  new(int initialCapacity)
  new()
  new(Map<? extends K, ? extends V> m)
  int size()
  boolean isEmpty()
  V get(Object key)
  boolean containsKey(Object key)
  V put(K key, V value)
  void putAll(Map<? extends K, ? extends V> m)
  V remove(Object key)
  void clear()
  boolean containsValue(Object value)
  Set<K> keySet()
  Collection<V> values()
  Set<Map.Entry<K, V>> entrySet()
  V getOrDefault(Object key, V defaultValue)
  V putIfAbsent(K key, V value)
  boolean remove(Object key, Object value)
  boolean replace(K key, V oldValue, V newValue)
  V replace(K key, V value)
  V computeIfAbsent(K key, Function<? super K, ? extends V> mappingFunction)
  V computeIfPresent(K key, BiFunction<? super K, ? super V, ? extends V> remappingFunction)
  V compute(K key, BiFunction<? super K, ? super V, ? extends V> remappingFunction)
  V merge(K key, V value, BiFunction<? super V, ? super V, ? extends V> remappingFunction)
  void forEach(BiConsumer<? super K, ? super V> action)
  void replaceAll(BiFunction<? super K, ? super V, ? extends V> function)
  Object clone()
  static <K, V> HashMap<K, V> newHashMap(int numMappings)
class java.util.HashSet<E> extends AbstractSet<E> implements Set<E>, Cloneable, java.io.Serializable
  new()
  new(Collection<? extends E> c)
  new(int initialCapacity, float loadFactor)
  new(int initialCapacity)
  Iterator<E> iterator()
  int size()
  boolean isEmpty()
  boolean contains(Object o)
  boolean add(E e)
  boolean remove(Object o)
  void clear()
  Object clone()
  Spliterator<E> spliterator()
  Object[] toArray()
  <T> T[] toArray(T[] a)
  static <T> HashSet<T> newHashSet(int numElements)
class java.util.Hashtable<K, V> extends Dictionary<K, V> implements Map<K, V>, Cloneable, java.io.Serializable
  new(int initialCapacity, float loadFactor)
  new(int initialCapacity)
  new()
  new(Map<? extends K, ? extends V> t)
  int size()
  boolean isEmpty()
  Enumeration<K> keys()
  Enumeration<V> elements()
  boolean contains(Object value)
  boolean containsValue(Object value)
  boolean containsKey(Object key)
  V get(Object key)
  protected void rehash()
  V put(K key, V value)
  V remove(Object key)
  void putAll(Map<? extends K, ? extends V> t)
  void clear()
  Object clone()
  String toString()
  Set<K> keySet()
  Set<Map.Entry<K, V>> entrySet()
  Collection<V> values()
  boolean equals(Object o)
  int hashCode()
  V getOrDefault(Object key, V defaultValue)
  void forEach(BiConsumer<? super K, ? super V> action)
  void replaceAll(BiFunction<? super K, ? super V, ? extends V> function)
  V putIfAbsent(K key, V value)
  boolean remove(Object key, Object value)
  boolean replace(K key, V oldValue, V newValue)
  V replace(K key, V value)
  V computeIfAbsent(K key, Function<? super K, ? extends V> mappingFunction)
  V computeIfPresent(K key, BiFunction<? super K, ? super V, ? extends V> remappingFunction)
  V compute(K key, BiFunction<? super K, ? super V, ? extends V> remappingFunction)
  V merge(K key, V value, BiFunction<? super V, ? super V, ? extends V> remappingFunction)
hidden final class java.util.HexDigits implements Digits
  int digits(long value, byte[] buffer, int index, MethodHandle putCharMH) throws Throwable
  int size(long value)
final class java.util.HexFormat
  static HexFormat of()
  static HexFormat ofDelimiter(String delimiter)
  HexFormat withDelimiter(String delimiter)
  HexFormat withPrefix(String prefix)
  HexFormat withSuffix(String suffix)
  HexFormat withUpperCase()
  HexFormat withLowerCase()
  String delimiter()
  String prefix()
  String suffix()
  boolean isUpperCase()
  String formatHex(byte[] bytes)
  String formatHex(byte[] bytes, int fromIndex, int toIndex)
  <A extends Appendable> A formatHex(A out, byte[] bytes)
  <A extends Appendable> A formatHex(A out, byte[] bytes, int fromIndex, int toIndex)
  byte[] parseHex(CharSequence string)
  byte[] parseHex(CharSequence string, int fromIndex, int toIndex)
  byte[] parseHex(char[] chars, int fromIndex, int toIndex)
  char toLowHexDigit(int value)
  char toHighHexDigit(int value)
  <A extends Appendable> A toHexDigits(A out, byte value)
  String toHexDigits(byte value)
  String toHexDigits(char value)
  String toHexDigits(short value)
  String toHexDigits(int value)
  String toHexDigits(long value)
  String toHexDigits(long value, int digits)
  static boolean isHexDigit(int ch)
  static int fromHexDigit(int ch)
  static int fromHexDigits(CharSequence string)
  static int fromHexDigits(CharSequence string, int fromIndex, int toIndex)
  static long fromHexDigitsToLong(CharSequence string)
  static long fromHexDigitsToLong(CharSequence string, int fromIndex, int toIndex)
  boolean equals(Object o)
  int hashCode()
  String toString()
class java.util.IdentityHashMap<K, V> extends AbstractMap<K, V> implements Map<K, V>, java.io.Serializable, Cloneable
  new()
  new(int expectedMaxSize)
  new(Map<? extends K, ? extends V> m)
  int size()
  boolean isEmpty()
  V get(Object key)
  boolean containsKey(Object key)
  boolean containsValue(Object value)
  V put(K key, V value)
  void putAll(Map<? extends K, ? extends V> m)
  V remove(Object key)
  void clear()
  boolean equals(Object o)
  int hashCode()
  Object clone()
  Set<K> keySet()
  Collection<V> values()
  Set<Map.Entry<K, V>> entrySet()
  void forEach(BiConsumer<? super K, ? super V> action)
  void replaceAll(BiFunction<? super K, ? super V, ? extends V> function)
  boolean remove(Object key, Object value)
  boolean replace(K key, V oldValue, V newValue)
hidden final class java.util.IllegalFormatArgumentIndexException extends IllegalFormatException
  String getMessage()
class java.util.IllegalFormatCodePointException extends IllegalFormatException
  new(int c)
  int getCodePoint()
  String getMessage()
class java.util.IllegalFormatConversionException extends IllegalFormatException
  new(char c, Class<?> arg)
  char getConversion()
  Class<?> getArgumentClass()
  String getMessage()
class java.util.IllegalFormatException extends IllegalArgumentException
class java.util.IllegalFormatFlagsException extends IllegalFormatException
  new(String f)
  String getFlags()
  String getMessage()
class java.util.IllegalFormatPrecisionException extends IllegalFormatException
  new(int p)
  int getPrecision()
  String getMessage()
class java.util.IllegalFormatWidthException extends IllegalFormatException
  new(int w)
  int getWidth()
  String getMessage()
class java.util.IllformedLocaleException extends RuntimeException
  new()
  new(String message)
  new(String message, int errorIndex)
  int getErrorIndex()
hidden class java.util.ImmutableCollections
hidden final class java.util.CollSer implements Serializable
class java.util.InputMismatchException extends NoSuchElementException
  new()
  new(String s)
class java.util.IntSummaryStatistics implements IntConsumer
  new()
  new(long count, int min, int max, long sum) throws IllegalArgumentException
  void accept(int value)
  void combine(IntSummaryStatistics other)
  final long getCount()
  final long getSum()
  final int getMin()
  final int getMax()
  final double getAverage()
  String toString()
class java.util.InvalidPropertiesFormatException extends IOException
  new(Throwable cause)
  new(String message)
interface java.util.Iterator<E>
  abstract boolean hasNext()
  abstract E next()
  default void remove()
  default void forEachRemaining(Consumer<? super E> action)
hidden class java.util.JapaneseImperialCalendar extends Calendar
  static final int BEFORE_MEIJI = 0
  static final int MEIJI = 1
  static final int TAISHO = 2
  static final int SHOWA = 3
  static final int HEISEI = 4
  String getCalendarType()
  boolean equals(Object obj)
  int hashCode()
  void add(int field, int amount)
  void roll(int field, boolean up)
  void roll(int field, int amount)
  String getDisplayName(int field, int style, Locale locale)
  Map<String, Integer> getDisplayNames(int field, int style, Locale locale)
  int getMinimum(int field)
  int getMaximum(int field)
  int getGreatestMinimum(int field)
  int getLeastMaximum(int field)
  int getActualMinimum(int field)
  int getActualMaximum(int field)
  Object clone()
  TimeZone getTimeZone()
  void setTimeZone(TimeZone zone)
  protected void computeFields()
  protected void computeTime()
hidden final class java.util.JumboEnumSet<E extends Enum<E>> extends EnumSet<E>
  Iterator<E> iterator()
  int size()
  boolean isEmpty()
  boolean contains(Object e)
  boolean add(E e)
  boolean remove(Object e)
  boolean containsAll(Collection<?> c)
  boolean addAll(Collection<? extends E> c)
  boolean removeAll(Collection<?> c)
  boolean retainAll(Collection<?> c)
  void clear()
  boolean equals(Object o)
  EnumSet<E> clone()
hidden final class java.util.KeyValueHolder<K, V> implements Map.Entry<K, V>
  K getKey()
  V getValue()
  V setValue(V value)
  boolean equals(Object o)
  int hashCode()
  String toString()
class java.util.LinkedHashMap<K, V> extends HashMap<K, V> implements SequencedMap<K, V>
  V putFirst(K k, V v)
  V putLast(K k, V v)
  new(int initialCapacity, float loadFactor)
  new(int initialCapacity)
  new()
  new(Map<? extends K, ? extends V> m)
  new(int initialCapacity, float loadFactor, boolean accessOrder)
  boolean containsValue(Object value)
  V get(Object key)
  V getOrDefault(Object key, V defaultValue)
  void clear()
  protected boolean removeEldestEntry(Map.Entry<K, V> eldest)
  Set<K> keySet()
  SequencedSet<K> sequencedKeySet()
  Collection<V> values()
  SequencedCollection<V> sequencedValues()
  Set<Map.Entry<K, V>> entrySet()
  SequencedSet<Map.Entry<K, V>> sequencedEntrySet()
  void forEach(BiConsumer<? super K, ? super V> action)
  void replaceAll(BiFunction<? super K, ? super V, ? extends V> function)
  static <K, V> LinkedHashMap<K, V> newLinkedHashMap(int numMappings)
  SequencedMap<K, V> reversed()
class java.util.LinkedHashSet<E> extends HashSet<E> implements SequencedSet<E>, Cloneable, java.io.Serializable
  new(int initialCapacity, float loadFactor)
  new(int initialCapacity)
  new()
  new(Collection<? extends E> c)
  Spliterator<E> spliterator()
  static <T> LinkedHashSet<T> newLinkedHashSet(int numElements)
  void addFirst(E e)
  void addLast(E e)
  E getFirst()
  E getLast()
  E removeFirst()
  E removeLast()
  SequencedSet<E> reversed()
class java.util.LinkedList<E> extends AbstractSequentialList<E> implements List<E>, Deque<E>, Cloneable, java.io.Serializable
  new()
  new(Collection<? extends E> c)
  E getFirst()
  E getLast()
  E removeFirst()
  E removeLast()
  void addFirst(E e)
  void addLast(E e)
  boolean contains(Object o)
  int size()
  boolean add(E e)
  boolean remove(Object o)
  boolean addAll(Collection<? extends E> c)
  boolean addAll(int index, Collection<? extends E> c)
  void clear()
  E get(int index)
  E set(int index, E element)
  void add(int index, E element)
  E remove(int index)
  int indexOf(Object o)
  int lastIndexOf(Object o)
  E peek()
  E element()
  E poll()
  E remove()
  boolean offer(E e)
  boolean offerFirst(E e)
  boolean offerLast(E e)
  E peekFirst()
  E peekLast()
  E pollFirst()
  E pollLast()
  void push(E e)
  E pop()
  boolean removeFirstOccurrence(Object o)
  boolean removeLastOccurrence(Object o)
  ListIterator<E> listIterator(int index)
  Iterator<E> descendingIterator()
  Object clone()
  Object[] toArray()
  <T> T[] toArray(T[] a)
  Spliterator<E> spliterator()
  LinkedList<E> reversed()
interface java.util.List<E> extends SequencedCollection<E>
  abstract int size()
  abstract boolean isEmpty()
  abstract boolean contains(Object o)
  abstract Iterator<E> iterator()
  abstract Object[] toArray()
  abstract <T> T[] toArray(T[] a)
  abstract boolean add(E e)
  abstract boolean remove(Object o)
  abstract boolean containsAll(Collection<?> c)
  abstract boolean addAll(Collection<? extends E> c)
  abstract boolean addAll(int index, Collection<? extends E> c)
  abstract boolean removeAll(Collection<?> c)
  abstract boolean retainAll(Collection<?> c)
  default void replaceAll(UnaryOperator<E> operator)
  default void sort(Comparator<? super E> c)
  abstract void clear()
  abstract boolean equals(Object o)
  abstract int hashCode()
  abstract E get(int index)
  abstract E set(int index, E element)
  abstract void add(int index, E element)
  abstract E remove(int index)
  abstract int indexOf(Object o)
  abstract int lastIndexOf(Object o)
  abstract ListIterator<E> listIterator()
  abstract ListIterator<E> listIterator(int index)
  abstract List<E> subList(int fromIndex, int toIndex)
  default Spliterator<E> spliterator()
  default void addFirst(E e)
  default void addLast(E e)
  default E getFirst()
  default E getLast()
  default E removeFirst()
  default E removeLast()
  default List<E> reversed()
  static <E> List<E> of()
  static <E> List<E> of(E e1)
  static <E> List<E> of(E e1, E e2)
  static <E> List<E> of(E e1, E e2, E e3)
  static <E> List<E> of(E e1, E e2, E e3, E e4)
  static <E> List<E> of(E e1, E e2, E e3, E e4, E e5)
  static <E> List<E> of(E e1, E e2, E e3, E e4, E e5, E e6)
  static <E> List<E> of(E e1, E e2, E e3, E e4, E e5, E e6, E e7)
  static <E> List<E> of(E e1, E e2, E e3, E e4, E e5, E e6, E e7, E e8)
  static <E> List<E> of(E e1, E e2, E e3, E e4, E e5, E e6, E e7, E e8, E e9)
  static <E> List<E> of(E e1, E e2, E e3, E e4, E e5, E e6, E e7, E e8, E e9, E e10)
  static <E> List<E> of(E... elements)
  static <E> List<E> copyOf(Collection<? extends E> coll)
interface java.util.ListIterator<E> extends Iterator<E>
  abstract boolean hasNext()
  abstract E next()
  abstract boolean hasPrevious()
  abstract E previous()
  abstract int nextIndex()
  abstract int previousIndex()
  abstract void remove()
  abstract void set(E e)
  abstract void add(E e)
abstract class java.util.ListResourceBundle extends ResourceBundle
  new()
  final Object handleGetObject(String key)
  Enumeration<String> getKeys()
  protected Set<String> handleKeySet()
  protected abstract Object[][] getContents()
final class java.util.Locale implements Cloneable, Serializable
  static final Locale ENGLISH
  static final Locale FRENCH
  static final Locale GERMAN
  static final Locale ITALIAN
  static final Locale JAPANESE
  static final Locale KOREAN
  static final Locale CHINESE
  static final Locale SIMPLIFIED_CHINESE
  static final Locale TRADITIONAL_CHINESE
  static final Locale FRANCE
  static final Locale GERMANY
  static final Locale ITALY
  static final Locale JAPAN
  static final Locale KOREA
  static final Locale UK
  static final Locale US
  static final Locale CANADA
  static final Locale CANADA_FRENCH
  static final Locale ROOT
  static final Locale CHINA = SIMPLIFIED_CHINESE
  static final Locale PRC = SIMPLIFIED_CHINESE
  static final Locale TAIWAN = TRADITIONAL_CHINESE
  static final char PRIVATE_USE_EXTENSION = 'x'
  static final char UNICODE_LOCALE_EXTENSION = 'u'
  deprecated new(String language, String country, String variant)
  deprecated new(String language, String country)
  deprecated new(String language)
  static Locale of(String language, String country, String variant)
  static Locale of(String language, String country)
  static Locale of(String language)
  static Locale getDefault()
  static Locale getDefault(Locale.Category category)
  static void setDefault(Locale newLocale)
  static void setDefault(Locale.Category category, Locale newLocale)
  static Locale[] getAvailableLocales()
  static Stream<Locale> availableLocales()
  static String[] getISOCountries()
  static Set<String> getISOCountries(IsoCountryCode type)
  static String[] getISOLanguages()
  String getLanguage()
  String getScript()
  String getCountry()
  String getVariant()
  boolean hasExtensions()
  Locale stripExtensions()
  String getExtension(char key)
  Set<Character> getExtensionKeys()
  Set<String> getUnicodeLocaleAttributes()
  String getUnicodeLocaleType(String key)
  Set<String> getUnicodeLocaleKeys()
  final String toString()
  String toLanguageTag()
  static String caseFoldLanguageTag(String languageTag)
  static Locale forLanguageTag(String languageTag)
  String getISO3Language() throws MissingResourceException
  String getISO3Country() throws MissingResourceException
  final String getDisplayLanguage()
  String getDisplayLanguage(Locale inLocale)
  String getDisplayScript()
  String getDisplayScript(Locale inLocale)
  final String getDisplayCountry()
  String getDisplayCountry(Locale inLocale)
  final String getDisplayVariant()
  String getDisplayVariant(Locale inLocale)
  final String getDisplayName()
  String getDisplayName(Locale inLocale)
  Object clone()
  int hashCode()
  boolean equals(Object obj)
  static List<Locale> filter(List<LanguageRange> priorityList, Collection<Locale> locales, FilteringMode mode)
  static List<Locale> filter(List<LanguageRange> priorityList, Collection<Locale> locales)
  static List<String> filterTags(List<LanguageRange> priorityList, Collection<String> tags, FilteringMode mode)
  static List<String> filterTags(List<LanguageRange> priorityList, Collection<String> tags)
  static Locale lookup(List<LanguageRange> priorityList, Collection<Locale> locales)
  static String lookupTag(List<LanguageRange> priorityList, Collection<String> tags)
enum java.util.Locale.IsoCountryCode
  PART1_ALPHA2
  PART1_ALPHA3
  PART3
enum java.util.Locale.Category
  DISPLAY
  FORMAT
final class java.util.Locale.Builder
  new()
  Builder setLocale(Locale locale)
  Builder setLanguageTag(String languageTag)
  Builder setLanguage(String language)
  Builder setScript(String script)
  Builder setRegion(String region)
  Builder setVariant(String variant)
  Builder setExtension(char key, String value)
  Builder setUnicodeLocaleKeyword(String key, String type)
  Builder addUnicodeLocaleAttribute(String attribute)
  Builder removeUnicodeLocaleAttribute(String attribute)
  Builder clear()
  Builder clearExtensions()
  Locale build()
enum java.util.Locale.FilteringMode
  AUTOSELECT_FILTERING
  EXTENDED_FILTERING
  IGNORE_EXTENDED_RANGES
  MAP_EXTENDED_RANGES
  REJECT_EXTENDED_RANGES
final class java.util.Locale.LanguageRange
  static final double MAX_WEIGHT = 1.0
  static final double MIN_WEIGHT = 0.0
  new(String range)
  new(String range, double weight)
  String getRange()
  double getWeight()
  static List<LanguageRange> parse(String ranges)
  static List<LanguageRange> parse(String ranges, Map<String, List<String>> map)
  static List<LanguageRange> mapEquivalents(List<LanguageRange> priorityList, Map<String, List<String>> map)
  int hashCode()
  boolean equals(Object obj)
  String toString()
hidden class java.util.LocaleISOData
class java.util.LongSummaryStatistics implements LongConsumer, IntConsumer
  new()
  new(long count, long min, long max, long sum) throws IllegalArgumentException
  void accept(int value)
  void accept(long value)
  void combine(LongSummaryStatistics other)
  final long getCount()
  final long getSum()
  final long getMin()
  final long getMax()
  final double getAverage()
  String toString()
interface java.util.Map<K, V>
  abstract int size()
  abstract boolean isEmpty()
  abstract boolean containsKey(Object key)
  abstract boolean containsValue(Object value)
  abstract V get(Object key)
  abstract V put(K key, V value)
  abstract V remove(Object key)
  abstract void putAll(Map<? extends K, ? extends V> m)
  abstract void clear()
  abstract Set<K> keySet()
  abstract Collection<V> values()
  abstract Set<Map.Entry<K, V>> entrySet()
  abstract boolean equals(Object o)
  abstract int hashCode()
  default V getOrDefault(Object key, V defaultValue)
  default void forEach(BiConsumer<? super K, ? super V> action)
  default void replaceAll(BiFunction<? super K, ? super V, ? extends V> function)
  default V putIfAbsent(K key, V value)
  default boolean remove(Object key, Object value)
  default boolean replace(K key, V oldValue, V newValue)
  default V replace(K key, V value)
  default V computeIfAbsent(K key, Function<? super K, ? extends V> mappingFunction)
  default V computeIfPresent(K key, BiFunction<? super K, ? super V, ? extends V> remappingFunction)
  default V compute(K key, BiFunction<? super K, ? super V, ? extends V> remappingFunction)
  default V merge(K key, V value, BiFunction<? super V, ? super V, ? extends V> remappingFunction)
  static <K, V> Map<K, V> of()
  static <K, V> Map<K, V> of(K k1, V v1)
  static <K, V> Map<K, V> of(K k1, V v1, K k2, V v2)
  static <K, V> Map<K, V> of(K k1, V v1, K k2, V v2, K k3, V v3)
  static <K, V> Map<K, V> of(K k1, V v1, K k2, V v2, K k3, V v3, K k4, V v4)
  static <K, V> Map<K, V> of(K k1, V v1, K k2, V v2, K k3, V v3, K k4, V v4, K k5, V v5)
  static <K, V> Map<K, V> of(K k1, V v1, K k2, V v2, K k3, V v3, K k4, V v4, K k5, V v5, K k6, V v6)
  static <K, V> Map<K, V> of(K k1, V v1, K k2, V v2, K k3, V v3, K k4, V v4, K k5, V v5, K k6, V v6, K k7, V v7)
  static <K, V> Map<K, V> of(K k1, V v1, K k2, V v2, K k3, V v3, K k4, V v4, K k5, V v5, K k6, V v6, K k7, V v7, K k8, V v8)
  static <K, V> Map<K, V> of(K k1, V v1, K k2, V v2, K k3, V v3, K k4, V v4, K k5, V v5, K k6, V v6, K k7, V v7, K k8, V v8, K k9, V v9)
  static <K, V> Map<K, V> of(K k1, V v1, K k2, V v2, K k3, V v3, K k4, V v4, K k5, V v5, K k6, V v6, K k7, V v7, K k8, V v8, K k9, V v9, K k10, V v10)
  static <K, V> Map<K, V> ofEntries(Entry<? extends K, ? extends V>... entries)
  static <K, V> Entry<K, V> entry(K k, V v)
  static <K, V> Map<K, V> copyOf(Map<? extends K, ? extends V> map)
interface java.util.Map.Entry<K, V>
  abstract K getKey()
  abstract V getValue()
  abstract V setValue(V value)
  abstract boolean equals(Object o)
  abstract int hashCode()
  static <K extends Comparable<? super K>, V> Comparator<Map.Entry<K, V>> comparingByKey()
  static <K, V extends Comparable<? super V>> Comparator<Map.Entry<K, V>> comparingByValue()
  static <K, V> Comparator<Map.Entry<K, V>> comparingByKey(Comparator<? super K> cmp)
  static <K, V> Comparator<Map.Entry<K, V>> comparingByValue(Comparator<? super V> cmp)
  static <K, V> Map.Entry<K, V> copyOf(Map.Entry<? extends K, ? extends V> e)
class java.util.MissingFormatArgumentException extends IllegalFormatException
  new(String s)
  String getFormatSpecifier()
  String getMessage()
class java.util.MissingFormatWidthException extends IllegalFormatException
  new(String s)
  String getFormatSpecifier()
  String getMessage()
class java.util.MissingResourceException extends RuntimeException
  new(String s, String className, String key)
  String getClassName()
  String getKey()
interface java.util.NavigableMap<K, V> extends SortedMap<K, V>
  abstract Map.Entry<K, V> lowerEntry(K key)
  abstract K lowerKey(K key)
  abstract Map.Entry<K, V> floorEntry(K key)
  abstract K floorKey(K key)
  abstract Map.Entry<K, V> ceilingEntry(K key)
  abstract K ceilingKey(K key)
  abstract Map.Entry<K, V> higherEntry(K key)
  abstract K higherKey(K key)
  abstract Map.Entry<K, V> firstEntry()
  abstract Map.Entry<K, V> lastEntry()
  abstract Map.Entry<K, V> pollFirstEntry()
  abstract Map.Entry<K, V> pollLastEntry()
  abstract NavigableMap<K, V> descendingMap()
  abstract NavigableSet<K> navigableKeySet()
  abstract NavigableSet<K> descendingKeySet()
  abstract NavigableMap<K, V> subMap(K fromKey, boolean fromInclusive, K toKey, boolean toInclusive)
  abstract NavigableMap<K, V> headMap(K toKey, boolean inclusive)
  abstract NavigableMap<K, V> tailMap(K fromKey, boolean inclusive)
  abstract SortedMap<K, V> subMap(K fromKey, K toKey)
  abstract SortedMap<K, V> headMap(K toKey)
  abstract SortedMap<K, V> tailMap(K fromKey)
  default NavigableMap<K, V> reversed()
interface java.util.NavigableSet<E> extends SortedSet<E>
  abstract E lower(E e)
  abstract E floor(E e)
  abstract E ceiling(E e)
  abstract E higher(E e)
  abstract E pollFirst()
  abstract E pollLast()
  abstract Iterator<E> iterator()
  abstract NavigableSet<E> descendingSet()
  abstract Iterator<E> descendingIterator()
  abstract NavigableSet<E> subSet(E fromElement, boolean fromInclusive, E toElement, boolean toInclusive)
  abstract NavigableSet<E> headSet(E toElement, boolean inclusive)
  abstract NavigableSet<E> tailSet(E fromElement, boolean inclusive)
  abstract SortedSet<E> subSet(E fromElement, E toElement)
  abstract SortedSet<E> headSet(E toElement)
  abstract SortedSet<E> tailSet(E fromElement)
  default E removeFirst()
  default E removeLast()
  default NavigableSet<E> reversed()
class java.util.NoSuchElementException extends RuntimeException
  new()
  new(String s, Throwable cause)
  new(Throwable cause)
  new(String s)
final class java.util.Objects
  static boolean equals(Object a, Object b)
  static boolean deepEquals(Object a, Object b)
  static int hashCode(Object o)
  static int hash(Object... values)
  static String toString(Object o)
  static String toString(Object o, String nullDefault)
  static String toIdentityString(Object o)
  static <T> int compare(T a, T b, Comparator<? super T> c)
  static <T> T requireNonNull(T obj)
  static <T> T requireNonNull(T obj, String message)
  static boolean isNull(Object obj)
  static boolean nonNull(Object obj)
  static <T> T requireNonNullElse(T obj, T defaultObj)
  static <T> T requireNonNullElseGet(T obj, Supplier<? extends T> supplier)
  static <T> T requireNonNull(T obj, Supplier<String> messageSupplier)
  static int checkIndex(int index, int length)
  static int checkFromToIndex(int fromIndex, int toIndex, int length)
  static int checkFromIndexSize(int fromIndex, int size, int length)
  static long checkIndex(long index, long length)
  static long checkFromToIndex(long fromIndex, long toIndex, long length)
  static long checkFromIndexSize(long fromIndex, long size, long length)
deprecated class java.util.Observable
  new()
  void addObserver(Observer o)
  void deleteObserver(Observer o)
  void notifyObservers()
  void notifyObservers(Object arg)
  void deleteObservers()
  protected void setChanged()
  protected void clearChanged()
  boolean hasChanged()
  int countObservers()
deprecated interface java.util.Observer
  abstract void update(Observable o, Object arg)
hidden final class java.util.OctalDigits implements Digits
  int digits(long value, byte[] buffer, int index, MethodHandle putCharMH) throws Throwable
  int size(long value)
final class java.util.Optional<T>
  static <T> Optional<T> empty()
  static <T> Optional<T> of(T value)
  static <T> Optional<T> ofNullable(T value)
  T get()
  boolean isPresent()
  boolean isEmpty()
  void ifPresent(Consumer<? super T> action)
  void ifPresentOrElse(Consumer<? super T> action, Runnable emptyAction)
  Optional<T> filter(Predicate<? super T> predicate)
  <U> Optional<U> map(Function<? super T, ? extends U> mapper)
  <U> Optional<U> flatMap(Function<? super T, ? extends Optional<? extends U>> mapper)
  Optional<T> or(Supplier<? extends Optional<? extends T>> supplier)
  Stream<T> stream()
  T orElse(T other)
  T orElseGet(Supplier<? extends T> supplier)
  T orElseThrow()
  <X extends Throwable> T orElseThrow(Supplier<? extends X> exceptionSupplier) throws X
  boolean equals(Object obj)
  int hashCode()
  String toString()
final class java.util.OptionalDouble
  static OptionalDouble empty()
  static OptionalDouble of(double value)
  double getAsDouble()
  boolean isPresent()
  boolean isEmpty()
  void ifPresent(DoubleConsumer action)
  void ifPresentOrElse(DoubleConsumer action, Runnable emptyAction)
  DoubleStream stream()
  double orElse(double other)
  double orElseGet(DoubleSupplier supplier)
  double orElseThrow()
  <X extends Throwable> double orElseThrow(Supplier<? extends X> exceptionSupplier) throws X
  boolean equals(Object obj)
  int hashCode()
  String toString()
final class java.util.OptionalInt
  static OptionalInt empty()
  static OptionalInt of(int value)
  int getAsInt()
  boolean isPresent()
  boolean isEmpty()
  void ifPresent(IntConsumer action)
  void ifPresentOrElse(IntConsumer action, Runnable emptyAction)
  IntStream stream()
  int orElse(int other)
  int orElseGet(IntSupplier supplier)
  int orElseThrow()
  <X extends Throwable> int orElseThrow(Supplier<? extends X> exceptionSupplier) throws X
  boolean equals(Object obj)
  int hashCode()
  String toString()
final class java.util.OptionalLong
  static OptionalLong empty()
  static OptionalLong of(long value)
  long getAsLong()
  boolean isPresent()
  boolean isEmpty()
  void ifPresent(LongConsumer action)
  void ifPresentOrElse(LongConsumer action, Runnable emptyAction)
  LongStream stream()
  long orElse(long other)
  long orElseGet(LongSupplier supplier)
  long orElseThrow()
  <X extends Throwable> long orElseThrow(Supplier<? extends X> exceptionSupplier) throws X
  boolean equals(Object obj)
  int hashCode()
  String toString()
interface java.util.PrimitiveIterator<T, T_CONS> extends Iterator<T>
  abstract void forEachRemaining(T_CONS action)
interface java.util.PrimitiveIterator.OfInt extends PrimitiveIterator<Integer, IntConsumer>
  abstract int nextInt()
  default void forEachRemaining(IntConsumer action)
  default Integer next()
  default void forEachRemaining(Consumer<? super Integer> action)
interface java.util.PrimitiveIterator.OfLong extends PrimitiveIterator<Long, LongConsumer>
  abstract long nextLong()
  default void forEachRemaining(LongConsumer action)
  default Long next()
  default void forEachRemaining(Consumer<? super Long> action)
interface java.util.PrimitiveIterator.OfDouble extends PrimitiveIterator<Double, DoubleConsumer>
  abstract double nextDouble()
  default void forEachRemaining(DoubleConsumer action)
  default Double next()
  default void forEachRemaining(Consumer<? super Double> action)
class java.util.PriorityQueue<E> extends AbstractQueue<E> implements java.io.Serializable
  new()
  new(int initialCapacity)
  new(Comparator<? super E> comparator)
  new(int initialCapacity, Comparator<? super E> comparator)
  new(Collection<? extends E> c)
  new(PriorityQueue<? extends E> c)
  new(SortedSet<? extends E> c)
  boolean add(E e)
  boolean offer(E e)
  E peek()
  boolean remove(Object o)
  boolean contains(Object o)
  Object[] toArray()
  <T> T[] toArray(T[] a)
  Iterator<E> iterator()
  int size()
  void clear()
  E poll()
  Comparator<? super E> comparator()
  final Spliterator<E> spliterator()
  boolean removeIf(Predicate<? super E> filter)
  boolean removeAll(Collection<?> c)
  boolean retainAll(Collection<?> c)
  void forEach(Consumer<? super E> action)
class java.util.Properties extends Hashtable<Object, Object>
  protected Properties defaults
  new()
  new(int initialCapacity)
  new(Properties defaults)
  Object setProperty(String key, String value)
  void load(Reader reader) throws IOException
  void load(InputStream inStream) throws IOException
  deprecated void save(OutputStream out, String comments)
  void store(Writer writer, String comments) throws IOException
  void store(OutputStream out, String comments) throws IOException
  void loadFromXML(InputStream in) throws IOException, InvalidPropertiesFormatException
  void storeToXML(OutputStream os, String comment) throws IOException
  void storeToXML(OutputStream os, String comment, String encoding) throws IOException
  void storeToXML(OutputStream os, String comment, Charset charset) throws IOException
  String getProperty(String key)
  String getProperty(String key, String defaultValue)
  Enumeration<?> propertyNames()
  Set<String> stringPropertyNames()
  void list(PrintStream out)
  void list(PrintWriter out)
  int size()
  boolean isEmpty()
  Enumeration<Object> keys()
  Enumeration<Object> elements()
  boolean contains(Object value)
  boolean containsValue(Object value)
  boolean containsKey(Object key)
  Object get(Object key)
  Object put(Object key, Object value)
  Object remove(Object key)
  void putAll(Map<?, ?> t)
  void clear()
  String toString()
  Set<Object> keySet()
  Collection<Object> values()
  Set<Map.Entry<Object, Object>> entrySet()
  boolean equals(Object o)
  int hashCode()
  Object getOrDefault(Object key, Object defaultValue)
  void forEach(BiConsumer<? super Object, ? super Object> action)
  void replaceAll(BiFunction<? super Object, ? super Object, ?> function)
  Object putIfAbsent(Object key, Object value)
  boolean remove(Object key, Object value)
  boolean replace(Object key, Object oldValue, Object newValue)
  Object replace(Object key, Object value)
  Object computeIfAbsent(Object key, Function<? super Object, ?> mappingFunction)
  Object computeIfPresent(Object key, BiFunction<? super Object, ? super Object, ?> remappingFunction)
  Object compute(Object key, BiFunction<? super Object, ? super Object, ?> remappingFunction)
  Object merge(Object key, Object value, BiFunction<? super Object, ? super Object, ?> remappingFunction)
  protected void rehash()
  Object clone()
final class java.util.PropertyPermission extends BasicPermission
  new(String name, String actions)
  boolean implies(Permission p)
  boolean equals(Object obj)
  int hashCode()
  String getActions()
  PermissionCollection newPermissionCollection()
hidden final class java.util.PropertyPermissionCollection extends PermissionCollection implements Serializable
  new()
  void add(Permission permission)
  boolean implies(Permission permission)
  Enumeration<Permission> elements()
class java.util.PropertyResourceBundle extends ResourceBundle
  new(InputStream stream) throws IOException
  new(Reader reader) throws IOException
  Object handleGetObject(String key)
  Enumeration<String> getKeys()
  protected Set<String> handleKeySet()
interface java.util.Queue<E> extends Collection<E>
  abstract boolean add(E e)
  abstract boolean offer(E e)
  abstract E remove()
  abstract E poll()
  abstract E element()
  abstract E peek()
class java.util.Random implements RandomGenerator, java.io.Serializable
  new()
  new(long seed)
  static Random from(RandomGenerator generator)
  void setSeed(long seed)
  protected int next(int bits)
  void nextBytes(byte[] bytes)
  int nextInt()
  int nextInt(int bound)
  long nextLong()
  boolean nextBoolean()
  float nextFloat()
  double nextDouble()
  double nextGaussian()
  IntStream ints(long streamSize)
  IntStream ints()
  IntStream ints(long streamSize, int randomNumberOrigin, int randomNumberBound)
  IntStream ints(int randomNumberOrigin, int randomNumberBound)
  LongStream longs(long streamSize)
  LongStream longs()
  LongStream longs(long streamSize, long randomNumberOrigin, long randomNumberBound)
  LongStream longs(long randomNumberOrigin, long randomNumberBound)
  DoubleStream doubles(long streamSize)
  DoubleStream doubles()
  DoubleStream doubles(long streamSize, double randomNumberOrigin, double randomNumberBound)
  DoubleStream doubles(double randomNumberOrigin, double randomNumberBound)
interface java.util.RandomAccess
hidden final class java.util.RegularEnumSet<E extends Enum<E>> extends EnumSet<E>
  Iterator<E> iterator()
  int size()
  boolean isEmpty()
  boolean contains(Object e)
  boolean add(E e)
  boolean remove(Object e)
  boolean containsAll(Collection<?> c)
  boolean addAll(Collection<? extends E> c)
  boolean removeAll(Collection<?> c)
  boolean retainAll(Collection<?> c)
  void clear()
  boolean equals(Object o)
abstract class java.util.ResourceBundle
  String getBaseBundleName()
  protected ResourceBundle parent
  new()
  final String getString(String key)
  final String[] getStringArray(String key)
  final Object getObject(String key)
  Locale getLocale()
  protected void setParent(ResourceBundle parent)
  static final ResourceBundle getBundle(String baseName)
  static final ResourceBundle getBundle(String baseName, Control control)
  static final ResourceBundle getBundle(String baseName, Locale locale)
  static ResourceBundle getBundle(String baseName, Module module)
  static ResourceBundle getBundle(String baseName, Locale targetLocale, Module module)
  static final ResourceBundle getBundle(String baseName, Locale targetLocale, Control control)
  static ResourceBundle getBundle(String baseName, Locale locale, ClassLoader loader)
  static ResourceBundle getBundle(String baseName, Locale targetLocale, ClassLoader loader, Control control)
  static final void clearCache()
  static final void clearCache(ClassLoader loader)
  protected abstract Object handleGetObject(String key)
  abstract Enumeration<String> getKeys()
  boolean containsKey(String key)
  Set<String> keySet()
  protected Set<String> handleKeySet()
class java.util.ResourceBundle.Control
  static final List<String> FORMAT_DEFAULT
  static final List<String> FORMAT_CLASS
  static final List<String> FORMAT_PROPERTIES
  static final long TTL_DONT_CACHE = -1
  static final long TTL_NO_EXPIRATION_CONTROL = -2
  protected new()
  static final Control getControl(List<String> formats)
  static final Control getNoFallbackControl(List<String> formats)
  List<String> getFormats(String baseName)
  List<Locale> getCandidateLocales(String baseName, Locale locale)
  Locale getFallbackLocale(String baseName, Locale locale)
  ResourceBundle newBundle(String baseName, Locale locale, String format, ClassLoader loader, boolean reload) throws IllegalAccessException, InstantiationException, IOException
  long getTimeToLive(String baseName, Locale locale)
  boolean needsReload(String baseName, Locale locale, String format, ClassLoader loader, ResourceBundle bundle, long loadTime)
  String toBundleName(String baseName, Locale locale)
  final String toResourceName(String bundleName, String suffix)
hidden class java.util.ReverseOrderDequeView<E> implements Deque<E>
  static <T> Deque<T> of(Deque<T> deque)
  void forEach(Consumer<? super E> action)
  Iterator<E> iterator()
  Spliterator<E> spliterator()
  boolean add(E e)
  boolean addAll(Collection<? extends E> c)
  void clear()
  boolean contains(Object o)
  boolean containsAll(Collection<?> c)
  boolean isEmpty()
  Stream<E> parallelStream()
  boolean remove(Object o)
  boolean removeAll(Collection<?> c)
  boolean retainAll(Collection<?> c)
  int size()
  Stream<E> stream()
  Object[] toArray()
  <T> T[] toArray(T[] a)
  <T> T[] toArray(IntFunction<T[]> generator)
  String toString()
  void addFirst(E e)
  void addLast(E e)
  Iterator<E> descendingIterator()
  E element()
  E getFirst()
  E getLast()
  boolean offer(E e)
  boolean offerFirst(E e)
  boolean offerLast(E e)
  E peek()
  E peekFirst()
  E peekLast()
  E poll()
  E pollFirst()
  E pollLast()
  E pop()
  void push(E e)
  E remove()
  E removeFirst()
  E removeLast()
  boolean removeFirstOccurrence(Object o)
  boolean removeLastOccurrence(Object o)
hidden class java.util.ReverseOrderListView<E> implements List<E>
  static <T> List<T> of(List<T> list, boolean modifiable)
  void forEach(Consumer<? super E> action)
  Iterator<E> iterator()
  Spliterator<E> spliterator()
  boolean add(E e)
  boolean addAll(Collection<? extends E> c)
  void clear()
  boolean contains(Object o)
  boolean containsAll(Collection<?> c)
  boolean equals(Object o)
  int hashCode()
  boolean isEmpty()
  Stream<E> parallelStream()
  boolean remove(Object o)
  boolean removeAll(Collection<?> c)
  boolean retainAll(Collection<?> c)
  int size()
  Stream<E> stream()
  Object[] toArray()
  <T> T[] toArray(T[] a)
  <T> T[] toArray(IntFunction<T[]> generator)
  String toString()
  void add(int index, E element)
  boolean addAll(int index, Collection<? extends E> c)
  E get(int i)
  int indexOf(Object o)
  int lastIndexOf(Object o)
  ListIterator<E> listIterator()
  ListIterator<E> listIterator(int index)
  E remove(int index)
  boolean removeIf(Predicate<? super E> filter)
  void replaceAll(UnaryOperator<E> operator)
  void sort(Comparator<? super E> c)
  E set(int index, E element)
  List<E> subList(int fromIndex, int toIndex)
hidden class java.util.ReverseOrderSortedMapView<K, V> extends AbstractMap<K, V> implements SortedMap<K, V>
  static <K, V> SortedMap<K, V> of(SortedMap<K, V> map)
  String toString()
  void clear()
  boolean containsKey(Object key)
  boolean containsValue(Object value)
  V get(Object key)
  boolean isEmpty()
  V put(K key, V value)
  void putAll(Map<? extends K, ? extends V> m)
  V remove(Object key)
  int size()
  Set<K> keySet()
  Collection<V> values()
  Set<Entry<K, V>> entrySet()
  SortedMap<K, V> reversed()
  K firstKey()
  K lastKey()
  Map.Entry<K, V> firstEntry()
  Map.Entry<K, V> lastEntry()
  Map.Entry<K, V> pollFirstEntry()
  Map.Entry<K, V> pollLastEntry()
  V putFirst(K k, V v)
  V putLast(K k, V v)
  Comparator<? super K> comparator()
  SortedMap<K, V> subMap(K fromKey, K toKey)
  SortedMap<K, V> headMap(K toKey)
  SortedMap<K, V> tailMap(K fromKey)
hidden class java.util.ReverseOrderSortedSetView<E> implements SortedSet<E>
  static <T> SortedSet<T> of(SortedSet<T> set)
  boolean equals(Object o)
  int hashCode()
  String toString()
  void forEach(Consumer<? super E> action)
  Iterator<E> iterator()
  Spliterator<E> spliterator()
  boolean add(E e)
  boolean addAll(Collection<? extends E> c)
  void clear()
  boolean contains(Object o)
  boolean containsAll(Collection<?> c)
  boolean isEmpty()
  Stream<E> parallelStream()
  boolean remove(Object o)
  boolean removeAll(Collection<?> c)
  boolean retainAll(Collection<?> c)
  int size()
  Stream<E> stream()
  Object[] toArray()
  <T> T[] toArray(T[] a)
  <T> T[] toArray(IntFunction<T[]> generator)
  Comparator<? super E> comparator()
  E first()
  E last()
  SortedSet<E> headSet(E to)
  SortedSet<E> subSet(E from, E to)
  SortedSet<E> tailSet(E from)
final class java.util.Scanner implements Iterator<String>, Closeable
  new(Readable source)
  new(InputStream source)
  new(InputStream source, String charsetName)
  new(InputStream source, Charset charset)
  new(File source) throws FileNotFoundException
  new(File source, String charsetName) throws FileNotFoundException
  new(File source, Charset charset) throws IOException
  new(Path source) throws IOException
  new(Path source, String charsetName) throws IOException
  new(Path source, Charset charset) throws IOException
  new(String source)
  new(ReadableByteChannel source)
  new(ReadableByteChannel source, String charsetName)
  new(ReadableByteChannel source, Charset charset)
  void close()
  IOException ioException()
  Pattern delimiter()
  Scanner useDelimiter(Pattern pattern)
  Scanner useDelimiter(String pattern)
  Locale locale()
  Scanner useLocale(Locale locale)
  int radix()
  Scanner useRadix(int radix)
  MatchResult match()
  String toString()
  boolean hasNext()
  String next()
  void remove()
  boolean hasNext(String pattern)
  String next(String pattern)
  boolean hasNext(Pattern pattern)
  String next(Pattern pattern)
  boolean hasNextLine()
  String nextLine()
  String findInLine(String pattern)
  String findInLine(Pattern pattern)
  String findWithinHorizon(String pattern, int horizon)
  String findWithinHorizon(Pattern pattern, int horizon)
  Scanner skip(Pattern pattern)
  Scanner skip(String pattern)
  boolean hasNextBoolean()
  boolean nextBoolean()
  boolean hasNextByte()
  boolean hasNextByte(int radix)
  byte nextByte()
  byte nextByte(int radix)
  boolean hasNextShort()
  boolean hasNextShort(int radix)
  short nextShort()
  short nextShort(int radix)
  boolean hasNextInt()
  boolean hasNextInt(int radix)
  int nextInt()
  int nextInt(int radix)
  boolean hasNextLong()
  boolean hasNextLong(int radix)
  long nextLong()
  long nextLong(int radix)
  boolean hasNextFloat()
  float nextFloat()
  boolean hasNextDouble()
  double nextDouble()
  boolean hasNextBigInteger()
  boolean hasNextBigInteger(int radix)
  BigInteger nextBigInteger()
  BigInteger nextBigInteger(int radix)
  boolean hasNextBigDecimal()
  BigDecimal nextBigDecimal()
  Scanner reset()
  Stream<String> tokens()
  Stream<MatchResult> findAll(Pattern pattern)
  Stream<MatchResult> findAll(String patString)
interface java.util.SequencedCollection<E> extends Collection<E>
  abstract SequencedCollection<E> reversed()
  default void addFirst(E e)
  default void addLast(E e)
  default E getFirst()
  default E getLast()
  default E removeFirst()
  default E removeLast()
interface java.util.SequencedMap<K, V> extends Map<K, V>
  abstract SequencedMap<K, V> reversed()
  default Map.Entry<K, V> firstEntry()
  default Map.Entry<K, V> lastEntry()
  default Map.Entry<K, V> pollFirstEntry()
  default Map.Entry<K, V> pollLastEntry()
  default V putFirst(K k, V v)
  default V putLast(K k, V v)
  default SequencedSet<K> sequencedKeySet()
  default SequencedCollection<V> sequencedValues()
  default SequencedSet<Map.Entry<K, V>> sequencedEntrySet()
interface java.util.SequencedSet<E> extends SequencedCollection<E>, Set<E>
  abstract SequencedSet<E> reversed()
class java.util.ServiceConfigurationError extends Error
  new(String msg)
  new(String msg, Throwable cause)
final class java.util.ServiceLoader<S> implements Iterable<S>
  Iterator<S> iterator()
  Stream<Provider<S>> stream()
  static <S> ServiceLoader<S> load(Class<S> service, ClassLoader loader)
  static <S> ServiceLoader<S> load(Class<S> service)
  static <S> ServiceLoader<S> loadInstalled(Class<S> service)
  static <S> ServiceLoader<S> load(ModuleLayer layer, Class<S> service)
  Optional<S> findFirst()
  void reload()
  String toString()
interface java.util.ServiceLoader.Provider<S> extends Supplier<S>
  abstract Class<? extends S> type()
  abstract S get()
interface java.util.Set<E> extends Collection<E>
  abstract int size()
  abstract boolean isEmpty()
  abstract boolean contains(Object o)
  abstract Iterator<E> iterator()
  abstract Object[] toArray()
  abstract <T> T[] toArray(T[] a)
  abstract boolean add(E e)
  abstract boolean remove(Object o)
  abstract boolean containsAll(Collection<?> c)
  abstract boolean addAll(Collection<? extends E> c)
  abstract boolean retainAll(Collection<?> c)
  abstract boolean removeAll(Collection<?> c)
  abstract void clear()
  abstract boolean equals(Object o)
  abstract int hashCode()
  default Spliterator<E> spliterator()
  static <E> Set<E> of()
  static <E> Set<E> of(E e1)
  static <E> Set<E> of(E e1, E e2)
  static <E> Set<E> of(E e1, E e2, E e3)
  static <E> Set<E> of(E e1, E e2, E e3, E e4)
  static <E> Set<E> of(E e1, E e2, E e3, E e4, E e5)
  static <E> Set<E> of(E e1, E e2, E e3, E e4, E e5, E e6)
  static <E> Set<E> of(E e1, E e2, E e3, E e4, E e5, E e6, E e7)
  static <E> Set<E> of(E e1, E e2, E e3, E e4, E e5, E e6, E e7, E e8)
  static <E> Set<E> of(E e1, E e2, E e3, E e4, E e5, E e6, E e7, E e8, E e9)
  static <E> Set<E> of(E e1, E e2, E e3, E e4, E e5, E e6, E e7, E e8, E e9, E e10)
  static <E> Set<E> of(E... elements)
  static <E> Set<E> copyOf(Collection<? extends E> coll)
class java.util.SimpleTimeZone extends TimeZone
  new(int rawOffset, String ID)
  new(int rawOffset, String ID, int startMonth, int startDay, int startDayOfWeek, int startTime, int endMonth, int endDay, int endDayOfWeek, int endTime)
  new(int rawOffset, String ID, int startMonth, int startDay, int startDayOfWeek, int startTime, int endMonth, int endDay, int endDayOfWeek, int endTime, int dstSavings)
  new(int rawOffset, String ID, int startMonth, int startDay, int startDayOfWeek, int startTime, int startTimeMode, int endMonth, int endDay, int endDayOfWeek, int endTime, int endTimeMode, int dstSavings)
  void setStartYear(int year)
  void setStartRule(int startMonth, int startDay, int startDayOfWeek, int startTime)
  void setStartRule(int startMonth, int startDay, int startTime)
  void setStartRule(int startMonth, int startDay, int startDayOfWeek, int startTime, boolean after)
  void setEndRule(int endMonth, int endDay, int endDayOfWeek, int endTime)
  void setEndRule(int endMonth, int endDay, int endTime)
  void setEndRule(int endMonth, int endDay, int endDayOfWeek, int endTime, boolean after)
  int getOffset(long date)
  int getOffset(int era, int year, int month, int day, int dayOfWeek, int millis)
  int getRawOffset()
  void setRawOffset(int offsetMillis)
  void setDSTSavings(int millisSavedDuringDST)
  int getDSTSavings()
  boolean useDaylightTime()
  boolean observesDaylightTime()
  boolean inDaylightTime(Date date)
  Object clone()
  int hashCode()
  boolean equals(Object obj)
  boolean hasSameRules(TimeZone other)
  String toString()
  static final int WALL_TIME = 0
  static final int STANDARD_TIME = 1
  static final int UTC_TIME = 2
interface java.util.SortedMap<K, V> extends SequencedMap<K, V>
  abstract Comparator<? super K> comparator()
  abstract SortedMap<K, V> subMap(K fromKey, K toKey)
  abstract SortedMap<K, V> headMap(K toKey)
  abstract SortedMap<K, V> tailMap(K fromKey)
  abstract K firstKey()
  abstract K lastKey()
  abstract Set<K> keySet()
  abstract Collection<V> values()
  abstract Set<Map.Entry<K, V>> entrySet()
  default V putFirst(K k, V v)
  default V putLast(K k, V v)
  default SortedMap<K, V> reversed()
interface java.util.SortedSet<E> extends Set<E>, SequencedSet<E>
  abstract Comparator<? super E> comparator()
  abstract SortedSet<E> subSet(E fromElement, E toElement)
  abstract SortedSet<E> headSet(E toElement)
  abstract SortedSet<E> tailSet(E fromElement)
  abstract E first()
  abstract E last()
  default Spliterator<E> spliterator()
  default void addFirst(E e)
  default void addLast(E e)
  default E getFirst()
  default E getLast()
  default E removeFirst()
  default E removeLast()
  default SortedSet<E> reversed()
interface java.util.Spliterator<T>
  abstract boolean tryAdvance(Consumer<? super T> action)
  default void forEachRemaining(Consumer<? super T> action)
  abstract Spliterator<T> trySplit()
  abstract long estimateSize()
  default long getExactSizeIfKnown()
  abstract int characteristics()
  default boolean hasCharacteristics(int characteristics)
  default Comparator<? super T> getComparator()
  static final int ORDERED = 0x00000010
  static final int DISTINCT = 0x00000001
  static final int SORTED = 0x00000004
  static final int SIZED = 0x00000040
  static final int NONNULL = 0x00000100
  static final int IMMUTABLE = 0x00000400
  static final int CONCURRENT = 0x00001000
  static final int SUBSIZED = 0x00004000
interface java.util.Spliterator.OfPrimitive<T, T_CONS, T_SPLITR extends Spliterator.OfPrimitive<T, T_CONS, T_SPLITR>> extends Spliterator<T>
  abstract T_SPLITR trySplit()
  abstract boolean tryAdvance(T_CONS action)
  default void forEachRemaining(T_CONS action)
interface java.util.Spliterator.OfInt extends OfPrimitive<Integer, IntConsumer, OfInt>
  abstract OfInt trySplit()
  abstract boolean tryAdvance(IntConsumer action)
  default void forEachRemaining(IntConsumer action)
  default boolean tryAdvance(Consumer<? super Integer> action)
  default void forEachRemaining(Consumer<? super Integer> action)
interface java.util.Spliterator.OfLong extends OfPrimitive<Long, LongConsumer, OfLong>
  abstract OfLong trySplit()
  abstract boolean tryAdvance(LongConsumer action)
  default void forEachRemaining(LongConsumer action)
  default boolean tryAdvance(Consumer<? super Long> action)
  default void forEachRemaining(Consumer<? super Long> action)
interface java.util.Spliterator.OfDouble extends OfPrimitive<Double, DoubleConsumer, OfDouble>
  abstract OfDouble trySplit()
  abstract boolean tryAdvance(DoubleConsumer action)
  default void forEachRemaining(DoubleConsumer action)
  default boolean tryAdvance(Consumer<? super Double> action)
  default void forEachRemaining(Consumer<? super Double> action)
final class java.util.Spliterators
  static <T> Spliterator<T> emptySpliterator()
  static Spliterator.OfInt emptyIntSpliterator()
  static Spliterator.OfLong emptyLongSpliterator()
  static Spliterator.OfDouble emptyDoubleSpliterator()
  static <T> Spliterator<T> spliterator(Object[] array, int additionalCharacteristics)
  static <T> Spliterator<T> spliterator(Object[] array, int fromIndex, int toIndex, int additionalCharacteristics)
  static Spliterator.OfInt spliterator(int[] array, int additionalCharacteristics)
  static Spliterator.OfInt spliterator(int[] array, int fromIndex, int toIndex, int additionalCharacteristics)
  static Spliterator.OfLong spliterator(long[] array, int additionalCharacteristics)
  static Spliterator.OfLong spliterator(long[] array, int fromIndex, int toIndex, int additionalCharacteristics)
  static Spliterator.OfDouble spliterator(double[] array, int additionalCharacteristics)
  static Spliterator.OfDouble spliterator(double[] array, int fromIndex, int toIndex, int additionalCharacteristics)
  static <T> Spliterator<T> spliterator(Collection<? extends T> c, int characteristics)
  static <T> Spliterator<T> spliterator(Iterator<? extends T> iterator, long size, int characteristics)
  static <T> Spliterator<T> spliteratorUnknownSize(Iterator<? extends T> iterator, int characteristics)
  static Spliterator.OfInt spliterator(PrimitiveIterator.OfInt iterator, long size, int characteristics)
  static Spliterator.OfInt spliteratorUnknownSize(PrimitiveIterator.OfInt iterator, int characteristics)
  static Spliterator.OfLong spliterator(PrimitiveIterator.OfLong iterator, long size, int characteristics)
  static Spliterator.OfLong spliteratorUnknownSize(PrimitiveIterator.OfLong iterator, int characteristics)
  static Spliterator.OfDouble spliterator(PrimitiveIterator.OfDouble iterator, long size, int characteristics)
  static Spliterator.OfDouble spliteratorUnknownSize(PrimitiveIterator.OfDouble iterator, int characteristics)
  static <T> Iterator<T> iterator(Spliterator<? extends T> spliterator)
  static PrimitiveIterator.OfInt iterator(Spliterator.OfInt spliterator)
  static PrimitiveIterator.OfLong iterator(Spliterator.OfLong spliterator)
  static PrimitiveIterator.OfDouble iterator(Spliterator.OfDouble spliterator)
abstract class java.util.Spliterators.AbstractSpliterator<T> implements Spliterator<T>
  protected new(long est, int additionalCharacteristics)
  Spliterator<T> trySplit()
  long estimateSize()
  int characteristics()
abstract class java.util.Spliterators.AbstractIntSpliterator implements Spliterator.OfInt
  protected new(long est, int additionalCharacteristics)
  Spliterator.OfInt trySplit()
  long estimateSize()
  int characteristics()
abstract class java.util.Spliterators.AbstractLongSpliterator implements Spliterator.OfLong
  protected new(long est, int additionalCharacteristics)
  Spliterator.OfLong trySplit()
  long estimateSize()
  int characteristics()
abstract class java.util.Spliterators.AbstractDoubleSpliterator implements Spliterator.OfDouble
  protected new(long est, int additionalCharacteristics)
  Spliterator.OfDouble trySplit()
  long estimateSize()
  int characteristics()
final class java.util.SplittableRandom implements RandomGenerator, SplittableGenerator
  new(long seed)
  new()
  SplittableRandom split()
  SplittableRandom split(SplittableGenerator source)
  int nextInt()
  long nextLong()
  void nextBytes(byte[] bytes)
  Stream<SplittableGenerator> splits()
  Stream<SplittableGenerator> splits(long streamSize)
  Stream<SplittableGenerator> splits(SplittableGenerator source)
  Stream<SplittableGenerator> splits(long streamSize, SplittableGenerator source)
  IntStream ints(long streamSize)
  IntStream ints()
  IntStream ints(long streamSize, int randomNumberOrigin, int randomNumberBound)
  IntStream ints(int randomNumberOrigin, int randomNumberBound)
  LongStream longs(long streamSize)
  LongStream longs()
  LongStream longs(long streamSize, long randomNumberOrigin, long randomNumberBound)
  LongStream longs(long randomNumberOrigin, long randomNumberBound)
  DoubleStream doubles(long streamSize)
  DoubleStream doubles()
  DoubleStream doubles(long streamSize, double randomNumberOrigin, double randomNumberBound)
  DoubleStream doubles(double randomNumberOrigin, double randomNumberBound)
class java.util.Stack<E> extends Vector<E>
  new()
  E push(E item)
  E pop()
  E peek()
  boolean empty()
  int search(Object o)
final class java.util.StringJoiner
  new(CharSequence delimiter)
  new(CharSequence delimiter, CharSequence prefix, CharSequence suffix)
  StringJoiner setEmptyValue(CharSequence emptyValue)
  String toString()
  StringJoiner add(CharSequence newElement)
  StringJoiner merge(StringJoiner other)
  int length()
class java.util.StringTokenizer implements Enumeration<Object>
  new(String str, String delim, boolean returnDelims)
  new(String str, String delim)
  new(String str)
  boolean hasMoreTokens()
  String nextToken()
  String nextToken(String delim)
  boolean hasMoreElements()
  Object nextElement()
  int countTokens()
hidden class java.util.TimSort<T>
abstract class java.util.TimeZone implements Serializable, Cloneable
  new()
  static final int SHORT = 0
  static final int LONG = 1
  abstract int getOffset(int era, int year, int month, int day, int dayOfWeek, int milliseconds)
  int getOffset(long date)
  abstract void setRawOffset(int offsetMillis)
  abstract int getRawOffset()
  String getID()
  void setID(String ID)
  final String getDisplayName()
  final String getDisplayName(Locale locale)
  final String getDisplayName(boolean daylight, int style)
  String getDisplayName(boolean daylight, int style, Locale locale)
  int getDSTSavings()
  abstract boolean useDaylightTime()
  boolean observesDaylightTime()
  abstract boolean inDaylightTime(Date date)
  static TimeZone getTimeZone(String ID)
  static TimeZone getTimeZone(ZoneId zoneId)
  ZoneId toZoneId()
  static String[] getAvailableIDs(int rawOffset)
  static String[] getAvailableIDs()
  static TimeZone getDefault()
  static void setDefault(TimeZone zone)
  boolean hasSameRules(TimeZone other)
  Object clone()
class java.util.Timer
  new()
  new(boolean isDaemon)
  new(String name)
  new(String name, boolean isDaemon)
  void schedule(TimerTask task, long delay)
  void schedule(TimerTask task, Date time)
  void schedule(TimerTask task, long delay, long period)
  void schedule(TimerTask task, Date firstTime, long period)
  void scheduleAtFixedRate(TimerTask task, long delay, long period)
  void scheduleAtFixedRate(TimerTask task, Date firstTime, long period)
  void cancel()
  int purge()
hidden class java.util.TimerThread extends Thread
  void run()
hidden class java.util.TaskQueue
abstract class java.util.TimerTask implements Runnable
  protected new()
  abstract void run()
  boolean cancel()
  long scheduledExecutionTime()
class java.util.TooManyListenersException extends Exception
  new()
  new(String s)
class java.util.TreeMap<K, V> extends AbstractMap<K, V> implements NavigableMap<K, V>, Cloneable, java.io.Serializable
  new()
  new(Comparator<? super K> comparator)
  new(Map<? extends K, ? extends V> m)
  new(SortedMap<K, ? extends V> m)
  int size()
  boolean containsKey(Object key)
  boolean containsValue(Object value)
  V get(Object key)
  Comparator<? super K> comparator()
  K firstKey()
  K lastKey()
  V putFirst(K k, V v)
  V putLast(K k, V v)
  void putAll(Map<? extends K, ? extends V> map)
  V put(K key, V value)
  V putIfAbsent(K key, V value)
  V computeIfAbsent(K key, Function<? super K, ? extends V> mappingFunction)
  V computeIfPresent(K key, BiFunction<? super K, ? super V, ? extends V> remappingFunction)
  V compute(K key, BiFunction<? super K, ? super V, ? extends V> remappingFunction)
  V merge(K key, V value, BiFunction<? super V, ? super V, ? extends V> remappingFunction)
  V remove(Object key)
  void clear()
  Object clone()
  Map.Entry<K, V> firstEntry()
  Map.Entry<K, V> lastEntry()
  Map.Entry<K, V> pollFirstEntry()
  Map.Entry<K, V> pollLastEntry()
  Map.Entry<K, V> lowerEntry(K key)
  K lowerKey(K key)
  Map.Entry<K, V> floorEntry(K key)
  K floorKey(K key)
  Map.Entry<K, V> ceilingEntry(K key)
  K ceilingKey(K key)
  Map.Entry<K, V> higherEntry(K key)
  K higherKey(K key)
  Set<K> keySet()
  NavigableSet<K> navigableKeySet()
  NavigableSet<K> descendingKeySet()
  Collection<V> values()
  Set<Map.Entry<K, V>> entrySet()
  NavigableMap<K, V> descendingMap()
  NavigableMap<K, V> subMap(K fromKey, boolean fromInclusive, K toKey, boolean toInclusive)
  NavigableMap<K, V> headMap(K toKey, boolean inclusive)
  NavigableMap<K, V> tailMap(K fromKey, boolean inclusive)
  SortedMap<K, V> subMap(K fromKey, K toKey)
  SortedMap<K, V> headMap(K toKey)
  SortedMap<K, V> tailMap(K fromKey)
  boolean replace(K key, V oldValue, V newValue)
  V replace(K key, V value)
  void forEach(BiConsumer<? super K, ? super V> action)
  void replaceAll(BiFunction<? super K, ? super V, ? extends V> function)
class java.util.TreeSet<E> extends AbstractSet<E> implements NavigableSet<E>, Cloneable, java.io.Serializable
  new()
  new(Comparator<? super E> comparator)
  new(Collection<? extends E> c)
  new(SortedSet<E> s)
  Iterator<E> iterator()
  Iterator<E> descendingIterator()
  NavigableSet<E> descendingSet()
  int size()
  boolean isEmpty()
  boolean contains(Object o)
  boolean add(E e)
  boolean remove(Object o)
  void clear()
  boolean addAll(Collection<? extends E> c)
  NavigableSet<E> subSet(E fromElement, boolean fromInclusive, E toElement, boolean toInclusive)
  NavigableSet<E> headSet(E toElement, boolean inclusive)
  NavigableSet<E> tailSet(E fromElement, boolean inclusive)
  SortedSet<E> subSet(E fromElement, E toElement)
  SortedSet<E> headSet(E toElement)
  SortedSet<E> tailSet(E fromElement)
  Comparator<? super E> comparator()
  E first()
  E last()
  E lower(E e)
  E floor(E e)
  E ceiling(E e)
  E higher(E e)
  E pollFirst()
  E pollLast()
  void addFirst(E e)
  void addLast(E e)
  Object clone()
  Spliterator<E> spliterator()
hidden final class java.util.Tripwire
final class java.util.UUID implements java.io.Serializable, Comparable<UUID>
  new(long mostSigBits, long leastSigBits)
  static UUID randomUUID()
  static UUID nameUUIDFromBytes(byte[] name)
  static UUID fromString(String name)
  long getLeastSignificantBits()
  long getMostSignificantBits()
  int version()
  int variant()
  long timestamp()
  int clockSequence()
  long node()
  String toString()
  int hashCode()
  boolean equals(Object obj)
  int compareTo(UUID val)
class java.util.UnknownFormatConversionException extends IllegalFormatException
  new(String s)
  String getConversion()
  String getMessage()
class java.util.UnknownFormatFlagsException extends IllegalFormatException
  new(String f)
  String getFlags()
  String getMessage()
class java.util.Vector<E> extends AbstractList<E> implements List<E>, RandomAccess, Cloneable, java.io.Serializable
  protected Object[] elementData
  protected int elementCount
  protected int capacityIncrement
  new(int initialCapacity, int capacityIncrement)
  new(int initialCapacity)
  new()
  new(Collection<? extends E> c)
  void copyInto(Object[] anArray)
  void trimToSize()
  void ensureCapacity(int minCapacity)
  void setSize(int newSize)
  int capacity()
  int size()
  boolean isEmpty()
  Enumeration<E> elements()
  boolean contains(Object o)
  int indexOf(Object o)
  int indexOf(Object o, int index)
  int lastIndexOf(Object o)
  int lastIndexOf(Object o, int index)
  E elementAt(int index)
  E firstElement()
  E lastElement()
  void setElementAt(E obj, int index)
  void removeElementAt(int index)
  void insertElementAt(E obj, int index)
  void addElement(E obj)
  boolean removeElement(Object obj)
  void removeAllElements()
  Object clone()
  Object[] toArray()
  <T> T[] toArray(T[] a)
  E get(int index)
  E set(int index, E element)
  boolean add(E e)
  boolean remove(Object o)
  void add(int index, E element)
  E remove(int index)
  void clear()
  boolean containsAll(Collection<?> c)
  boolean addAll(Collection<? extends E> c)
  boolean removeAll(Collection<?> c)
  boolean retainAll(Collection<?> c)
  boolean removeIf(Predicate<? super E> filter)
  boolean addAll(int index, Collection<? extends E> c)
  boolean equals(Object o)
  int hashCode()
  String toString()
  List<E> subList(int fromIndex, int toIndex)
  protected void removeRange(int fromIndex, int toIndex)
  ListIterator<E> listIterator(int index)
  ListIterator<E> listIterator()
  Iterator<E> iterator()
  void forEach(Consumer<? super E> action)
  void replaceAll(UnaryOperator<E> operator)
  void sort(Comparator<? super E> c)
  Spliterator<E> spliterator()
class java.util.WeakHashMap<K, V> extends AbstractMap<K, V> implements Map<K, V>
  new(int initialCapacity, float loadFactor)
  new(int initialCapacity)
  new()
  new(Map<? extends K, ? extends V> m)
  int size()
  boolean isEmpty()
  V get(Object key)
  boolean containsKey(Object key)
  V put(K key, V value)
  void putAll(Map<? extends K, ? extends V> m)
  V remove(Object key)
  void clear()
  boolean containsValue(Object value)
  Set<K> keySet()
  Collection<V> values()
  Set<Map.Entry<K, V>> entrySet()
  void forEach(BiConsumer<? super K, ? super V> action)
  void replaceAll(BiFunction<? super K, ? super V, ? extends V> function)
  static <K, V> WeakHashMap<K, V> newWeakHashMap(int numMappings)
abstract class java.util.concurrent.AbstractExecutorService implements ExecutorService
  new()
  protected <T> RunnableFuture<T> newTaskFor(Runnable runnable, T value)
  protected <T> RunnableFuture<T> newTaskFor(Callable<T> callable)
  Future<?> submit(Runnable task)
  <T> Future<T> submit(Runnable task, T result)
  <T> Future<T> submit(Callable<T> task)
  <T> T invokeAny(Collection<? extends Callable<T>> tasks) throws InterruptedException, ExecutionException
  <T> T invokeAny(Collection<? extends Callable<T>> tasks, long timeout, TimeUnit unit) throws InterruptedException, ExecutionException, TimeoutException
  <T> List<Future<T>> invokeAll(Collection<? extends Callable<T>> tasks) throws InterruptedException
  <T> List<Future<T>> invokeAll(Collection<? extends Callable<T>> tasks, long timeout, TimeUnit unit) throws InterruptedException
class java.util.concurrent.ArrayBlockingQueue<E> extends AbstractQueue<E> implements BlockingQueue<E>, java.io.Serializable
  new(int capacity)
  new(int capacity, boolean fair)
  new(int capacity, boolean fair, Collection<? extends E> c)
  boolean add(E e)
  boolean offer(E e)
  void put(E e) throws InterruptedException
  boolean offer(E e, long timeout, TimeUnit unit) throws InterruptedException
  E poll()
  E take() throws InterruptedException
  E poll(long timeout, TimeUnit unit) throws InterruptedException
  E peek()
  int size()
  int remainingCapacity()
  boolean remove(Object o)
  boolean contains(Object o)
  Object[] toArray()
  <T> T[] toArray(T[] a)
  String toString()
  void clear()
  int drainTo(Collection<? super E> c)
  int drainTo(Collection<? super E> c, int maxElements)
  Iterator<E> iterator()
  Spliterator<E> spliterator()
  void forEach(Consumer<? super E> action)
  boolean removeIf(Predicate<? super E> filter)
  boolean removeAll(Collection<?> c)
  boolean retainAll(Collection<?> c)
interface java.util.concurrent.BlockingDeque<E> extends BlockingQueue<E>, Deque<E>
  abstract void addFirst(E e)
  abstract void addLast(E e)
  abstract boolean offerFirst(E e)
  abstract boolean offerLast(E e)
  abstract void putFirst(E e) throws InterruptedException
  abstract void putLast(E e) throws InterruptedException
  abstract boolean offerFirst(E e, long timeout, TimeUnit unit) throws InterruptedException
  abstract boolean offerLast(E e, long timeout, TimeUnit unit) throws InterruptedException
  abstract E takeFirst() throws InterruptedException
  abstract E takeLast() throws InterruptedException
  abstract E pollFirst(long timeout, TimeUnit unit) throws InterruptedException
  abstract E pollLast(long timeout, TimeUnit unit) throws InterruptedException
  abstract boolean removeFirstOccurrence(Object o)
  abstract boolean removeLastOccurrence(Object o)
  abstract boolean add(E e)
  abstract boolean offer(E e)
  abstract void put(E e) throws InterruptedException
  abstract boolean offer(E e, long timeout, TimeUnit unit) throws InterruptedException
  abstract E remove()
  abstract E poll()
  abstract E take() throws InterruptedException
  abstract E poll(long timeout, TimeUnit unit) throws InterruptedException
  abstract E element()
  abstract E peek()
  abstract boolean remove(Object o)
  abstract boolean contains(Object o)
  abstract int size()
  abstract Iterator<E> iterator()
  abstract void push(E e)
interface java.util.concurrent.BlockingQueue<E> extends Queue<E>
  abstract boolean add(E e)
  abstract boolean offer(E e)
  abstract void put(E e) throws InterruptedException
  abstract boolean offer(E e, long timeout, TimeUnit unit) throws InterruptedException
  abstract E take() throws InterruptedException
  abstract E poll(long timeout, TimeUnit unit) throws InterruptedException
  abstract int remainingCapacity()
  abstract boolean remove(Object o)
  abstract boolean contains(Object o)
  abstract int drainTo(Collection<? super E> c)
  abstract int drainTo(Collection<? super E> c, int maxElements)
class java.util.concurrent.BrokenBarrierException extends Exception
  new()
  new(String message)
interface java.util.concurrent.Callable<V>
  abstract V call() throws Exception
class java.util.concurrent.CancellationException extends IllegalStateException
  new()
  new(String message)
class java.util.concurrent.CompletableFuture<T> implements Future<T>, CompletionStage<T>
  new()
  static <U> CompletableFuture<U> supplyAsync(Supplier<U> supplier)
  static <U> CompletableFuture<U> supplyAsync(Supplier<U> supplier, Executor executor)
  static CompletableFuture<Void> runAsync(Runnable runnable)
  static CompletableFuture<Void> runAsync(Runnable runnable, Executor executor)
  static <U> CompletableFuture<U> completedFuture(U value)
  boolean isDone()
  T get() throws InterruptedException, ExecutionException
  T get(long timeout, TimeUnit unit) throws InterruptedException, ExecutionException, TimeoutException
  T join()
  T getNow(T valueIfAbsent)
  T resultNow()
  Throwable exceptionNow()
  boolean complete(T value)
  boolean completeExceptionally(Throwable ex)
  <U> CompletableFuture<U> thenApply(Function<? super T, ? extends U> fn)
  <U> CompletableFuture<U> thenApplyAsync(Function<? super T, ? extends U> fn)
  <U> CompletableFuture<U> thenApplyAsync(Function<? super T, ? extends U> fn, Executor executor)
  CompletableFuture<Void> thenAccept(Consumer<? super T> action)
  CompletableFuture<Void> thenAcceptAsync(Consumer<? super T> action)
  CompletableFuture<Void> thenAcceptAsync(Consumer<? super T> action, Executor executor)
  CompletableFuture<Void> thenRun(Runnable action)
  CompletableFuture<Void> thenRunAsync(Runnable action)
  CompletableFuture<Void> thenRunAsync(Runnable action, Executor executor)
  <U, V> CompletableFuture<V> thenCombine(CompletionStage<? extends U> other, BiFunction<? super T, ? super U, ? extends V> fn)
  <U, V> CompletableFuture<V> thenCombineAsync(CompletionStage<? extends U> other, BiFunction<? super T, ? super U, ? extends V> fn)
  <U, V> CompletableFuture<V> thenCombineAsync(CompletionStage<? extends U> other, BiFunction<? super T, ? super U, ? extends V> fn, Executor executor)
  <U> CompletableFuture<Void> thenAcceptBoth(CompletionStage<? extends U> other, BiConsumer<? super T, ? super U> action)
  <U> CompletableFuture<Void> thenAcceptBothAsync(CompletionStage<? extends U> other, BiConsumer<? super T, ? super U> action)
  <U> CompletableFuture<Void> thenAcceptBothAsync(CompletionStage<? extends U> other, BiConsumer<? super T, ? super U> action, Executor executor)
  CompletableFuture<Void> runAfterBoth(CompletionStage<?> other, Runnable action)
  CompletableFuture<Void> runAfterBothAsync(CompletionStage<?> other, Runnable action)
  CompletableFuture<Void> runAfterBothAsync(CompletionStage<?> other, Runnable action, Executor executor)
  <U> CompletableFuture<U> applyToEither(CompletionStage<? extends T> other, Function<? super T, U> fn)
  <U> CompletableFuture<U> applyToEitherAsync(CompletionStage<? extends T> other, Function<? super T, U> fn)
  <U> CompletableFuture<U> applyToEitherAsync(CompletionStage<? extends T> other, Function<? super T, U> fn, Executor executor)
  CompletableFuture<Void> acceptEither(CompletionStage<? extends T> other, Consumer<? super T> action)
  CompletableFuture<Void> acceptEitherAsync(CompletionStage<? extends T> other, Consumer<? super T> action)
  CompletableFuture<Void> acceptEitherAsync(CompletionStage<? extends T> other, Consumer<? super T> action, Executor executor)
  CompletableFuture<Void> runAfterEither(CompletionStage<?> other, Runnable action)
  CompletableFuture<Void> runAfterEitherAsync(CompletionStage<?> other, Runnable action)
  CompletableFuture<Void> runAfterEitherAsync(CompletionStage<?> other, Runnable action, Executor executor)
  <U> CompletableFuture<U> thenCompose(Function<? super T, ? extends CompletionStage<U>> fn)
  <U> CompletableFuture<U> thenComposeAsync(Function<? super T, ? extends CompletionStage<U>> fn)
  <U> CompletableFuture<U> thenComposeAsync(Function<? super T, ? extends CompletionStage<U>> fn, Executor executor)
  CompletableFuture<T> whenComplete(BiConsumer<? super T, ? super Throwable> action)
  CompletableFuture<T> whenCompleteAsync(BiConsumer<? super T, ? super Throwable> action)
  CompletableFuture<T> whenCompleteAsync(BiConsumer<? super T, ? super Throwable> action, Executor executor)
  <U> CompletableFuture<U> handle(BiFunction<? super T, Throwable, ? extends U> fn)
  <U> CompletableFuture<U> handleAsync(BiFunction<? super T, Throwable, ? extends U> fn)
  <U> CompletableFuture<U> handleAsync(BiFunction<? super T, Throwable, ? extends U> fn, Executor executor)
  CompletableFuture<T> toCompletableFuture()
  CompletableFuture<T> exceptionally(Function<Throwable, ? extends T> fn)
  CompletableFuture<T> exceptionallyAsync(Function<Throwable, ? extends T> fn)
  CompletableFuture<T> exceptionallyAsync(Function<Throwable, ? extends T> fn, Executor executor)
  CompletableFuture<T> exceptionallyCompose(Function<Throwable, ? extends CompletionStage<T>> fn)
  CompletableFuture<T> exceptionallyComposeAsync(Function<Throwable, ? extends CompletionStage<T>> fn)
  CompletableFuture<T> exceptionallyComposeAsync(Function<Throwable, ? extends CompletionStage<T>> fn, Executor executor)
  static CompletableFuture<Void> allOf(CompletableFuture<?>... cfs)
  static CompletableFuture<Object> anyOf(CompletableFuture<?>... cfs)
  boolean cancel(boolean mayInterruptIfRunning)
  boolean isCancelled()
  boolean isCompletedExceptionally()
  State state()
  void obtrudeValue(T value)
  void obtrudeException(Throwable ex)
  int getNumberOfDependents()
  String toString()
  <U> CompletableFuture<U> newIncompleteFuture()
  Executor defaultExecutor()
  CompletableFuture<T> copy()
  CompletionStage<T> minimalCompletionStage()
  CompletableFuture<T> completeAsync(Supplier<? extends T> supplier, Executor executor)
  CompletableFuture<T> completeAsync(Supplier<? extends T> supplier)
  CompletableFuture<T> orTimeout(long timeout, TimeUnit unit)
  CompletableFuture<T> completeOnTimeout(T value, long timeout, TimeUnit unit)
  static Executor delayedExecutor(long delay, TimeUnit unit, Executor executor)
  static Executor delayedExecutor(long delay, TimeUnit unit)
  static <U> CompletionStage<U> completedStage(U value)
  static <U> CompletableFuture<U> failedFuture(Throwable ex)
  static <U> CompletionStage<U> failedStage(Throwable ex)
interface java.util.concurrent.CompletableFuture.AsynchronousCompletionTask
class java.util.concurrent.CompletionException extends RuntimeException
  protected new()
  protected new(String message)
  new(String message, Throwable cause)
  new(Throwable cause)
interface java.util.concurrent.CompletionService<V>
  abstract Future<V> submit(Callable<V> task)
  abstract Future<V> submit(Runnable task, V result)
  abstract Future<V> take() throws InterruptedException
  abstract Future<V> poll()
  abstract Future<V> poll(long timeout, TimeUnit unit) throws InterruptedException
interface java.util.concurrent.CompletionStage<T>
  abstract <U> CompletionStage<U> thenApply(Function<? super T, ? extends U> fn)
  abstract <U> CompletionStage<U> thenApplyAsync(Function<? super T, ? extends U> fn)
  abstract <U> CompletionStage<U> thenApplyAsync(Function<? super T, ? extends U> fn, Executor executor)
  abstract CompletionStage<Void> thenAccept(Consumer<? super T> action)
  abstract CompletionStage<Void> thenAcceptAsync(Consumer<? super T> action)
  abstract CompletionStage<Void> thenAcceptAsync(Consumer<? super T> action, Executor executor)
  abstract CompletionStage<Void> thenRun(Runnable action)
  abstract CompletionStage<Void> thenRunAsync(Runnable action)
  abstract CompletionStage<Void> thenRunAsync(Runnable action, Executor executor)
  abstract <U, V> CompletionStage<V> thenCombine(CompletionStage<? extends U> other, BiFunction<? super T, ? super U, ? extends V> fn)
  abstract <U, V> CompletionStage<V> thenCombineAsync(CompletionStage<? extends U> other, BiFunction<? super T, ? super U, ? extends V> fn)
  abstract <U, V> CompletionStage<V> thenCombineAsync(CompletionStage<? extends U> other, BiFunction<? super T, ? super U, ? extends V> fn, Executor executor)
  abstract <U> CompletionStage<Void> thenAcceptBoth(CompletionStage<? extends U> other, BiConsumer<? super T, ? super U> action)
  abstract <U> CompletionStage<Void> thenAcceptBothAsync(CompletionStage<? extends U> other, BiConsumer<? super T, ? super U> action)
  abstract <U> CompletionStage<Void> thenAcceptBothAsync(CompletionStage<? extends U> other, BiConsumer<? super T, ? super U> action, Executor executor)
  abstract CompletionStage<Void> runAfterBoth(CompletionStage<?> other, Runnable action)
  abstract CompletionStage<Void> runAfterBothAsync(CompletionStage<?> other, Runnable action)
  abstract CompletionStage<Void> runAfterBothAsync(CompletionStage<?> other, Runnable action, Executor executor)
  abstract <U> CompletionStage<U> applyToEither(CompletionStage<? extends T> other, Function<? super T, U> fn)
  abstract <U> CompletionStage<U> applyToEitherAsync(CompletionStage<? extends T> other, Function<? super T, U> fn)
  abstract <U> CompletionStage<U> applyToEitherAsync(CompletionStage<? extends T> other, Function<? super T, U> fn, Executor executor)
  abstract CompletionStage<Void> acceptEither(CompletionStage<? extends T> other, Consumer<? super T> action)
  abstract CompletionStage<Void> acceptEitherAsync(CompletionStage<? extends T> other, Consumer<? super T> action)
  abstract CompletionStage<Void> acceptEitherAsync(CompletionStage<? extends T> other, Consumer<? super T> action, Executor executor)
  abstract CompletionStage<Void> runAfterEither(CompletionStage<?> other, Runnable action)
  abstract CompletionStage<Void> runAfterEitherAsync(CompletionStage<?> other, Runnable action)
  abstract CompletionStage<Void> runAfterEitherAsync(CompletionStage<?> other, Runnable action, Executor executor)
  abstract <U> CompletionStage<U> thenCompose(Function<? super T, ? extends CompletionStage<U>> fn)
  abstract <U> CompletionStage<U> thenComposeAsync(Function<? super T, ? extends CompletionStage<U>> fn)
  abstract <U> CompletionStage<U> thenComposeAsync(Function<? super T, ? extends CompletionStage<U>> fn, Executor executor)
  abstract <U> CompletionStage<U> handle(BiFunction<? super T, Throwable, ? extends U> fn)
  abstract <U> CompletionStage<U> handleAsync(BiFunction<? super T, Throwable, ? extends U> fn)
  abstract <U> CompletionStage<U> handleAsync(BiFunction<? super T, Throwable, ? extends U> fn, Executor executor)
  abstract CompletionStage<T> whenComplete(BiConsumer<? super T, ? super Throwable> action)
  abstract CompletionStage<T> whenCompleteAsync(BiConsumer<? super T, ? super Throwable> action)
  abstract CompletionStage<T> whenCompleteAsync(BiConsumer<? super T, ? super Throwable> action, Executor executor)
  abstract CompletionStage<T> exceptionally(Function<Throwable, ? extends T> fn)
  default CompletionStage<T> exceptionallyAsync(Function<Throwable, ? extends T> fn)
  default CompletionStage<T> exceptionallyAsync(Function<Throwable, ? extends T> fn, Executor executor)
  default CompletionStage<T> exceptionallyCompose(Function<Throwable, ? extends CompletionStage<T>> fn)
  default CompletionStage<T> exceptionallyComposeAsync(Function<Throwable, ? extends CompletionStage<T>> fn)
  default CompletionStage<T> exceptionallyComposeAsync(Function<Throwable, ? extends CompletionStage<T>> fn, Executor executor)
  abstract CompletableFuture<T> toCompletableFuture()
class java.util.concurrent.ConcurrentHashMap<K, V> extends AbstractMap<K, V> implements ConcurrentMap<K, V>, Serializable
  new()
  new(int initialCapacity)
  new(Map<? extends K, ? extends V> m)
  new(int initialCapacity, float loadFactor)
  new(int initialCapacity, float loadFactor, int concurrencyLevel)
  int size()
  boolean isEmpty()
  V get(Object key)
  boolean containsKey(Object key)
  boolean containsValue(Object value)
  V put(K key, V value)
  void putAll(Map<? extends K, ? extends V> m)
  V remove(Object key)
  void clear()
  KeySetView<K, V> keySet()
  Collection<V> values()
  Set<Map.Entry<K, V>> entrySet()
  int hashCode()
  String toString()
  boolean equals(Object o)
  V putIfAbsent(K key, V value)
  boolean remove(Object key, Object value)
  boolean replace(K key, V oldValue, V newValue)
  V replace(K key, V value)
  V getOrDefault(Object key, V defaultValue)
  void forEach(BiConsumer<? super K, ? super V> action)
  void replaceAll(BiFunction<? super K, ? super V, ? extends V> function)
  V computeIfAbsent(K key, Function<? super K, ? extends V> mappingFunction)
  V computeIfPresent(K key, BiFunction<? super K, ? super V, ? extends V> remappingFunction)
  V compute(K key, BiFunction<? super K, ? super V, ? extends V> remappingFunction)
  V merge(K key, V value, BiFunction<? super V, ? super V, ? extends V> remappingFunction)
  boolean contains(Object value)
  Enumeration<K> keys()
  Enumeration<V> elements()
  long mappingCount()
  static <K> KeySetView<K, Boolean> newKeySet()
  static <K> KeySetView<K, Boolean> newKeySet(int initialCapacity)
  KeySetView<K, V> keySet(V mappedValue)
  void forEach(long parallelismThreshold, BiConsumer<? super K, ? super V> action)
  <U> void forEach(long parallelismThreshold, BiFunction<? super K, ? super V, ? extends U> transformer, Consumer<? super U> action)
  <U> U search(long parallelismThreshold, BiFunction<? super K, ? super V, ? extends U> searchFunction)
  <U> U reduce(long parallelismThreshold, BiFunction<? super K, ? super V, ? extends U> transformer, BiFunction<? super U, ? super U, ? extends U> reducer)
  double reduceToDouble(long parallelismThreshold, ToDoubleBiFunction<? super K, ? super V> transformer, double basis, DoubleBinaryOperator reducer)
  long reduceToLong(long parallelismThreshold, ToLongBiFunction<? super K, ? super V> transformer, long basis, LongBinaryOperator reducer)
  int reduceToInt(long parallelismThreshold, ToIntBiFunction<? super K, ? super V> transformer, int basis, IntBinaryOperator reducer)
  void forEachKey(long parallelismThreshold, Consumer<? super K> action)
  <U> void forEachKey(long parallelismThreshold, Function<? super K, ? extends U> transformer, Consumer<? super U> action)
  <U> U searchKeys(long parallelismThreshold, Function<? super K, ? extends U> searchFunction)
  K reduceKeys(long parallelismThreshold, BiFunction<? super K, ? super K, ? extends K> reducer)
  <U> U reduceKeys(long parallelismThreshold, Function<? super K, ? extends U> transformer, BiFunction<? super U, ? super U, ? extends U> reducer)
  double reduceKeysToDouble(long parallelismThreshold, ToDoubleFunction<? super K> transformer, double basis, DoubleBinaryOperator reducer)
  long reduceKeysToLong(long parallelismThreshold, ToLongFunction<? super K> transformer, long basis, LongBinaryOperator reducer)
  int reduceKeysToInt(long parallelismThreshold, ToIntFunction<? super K> transformer, int basis, IntBinaryOperator reducer)
  void forEachValue(long parallelismThreshold, Consumer<? super V> action)
  <U> void forEachValue(long parallelismThreshold, Function<? super V, ? extends U> transformer, Consumer<? super U> action)
  <U> U searchValues(long parallelismThreshold, Function<? super V, ? extends U> searchFunction)
  V reduceValues(long parallelismThreshold, BiFunction<? super V, ? super V, ? extends V> reducer)
  <U> U reduceValues(long parallelismThreshold, Function<? super V, ? extends U> transformer, BiFunction<? super U, ? super U, ? extends U> reducer)
  double reduceValuesToDouble(long parallelismThreshold, ToDoubleFunction<? super V> transformer, double basis, DoubleBinaryOperator reducer)
  long reduceValuesToLong(long parallelismThreshold, ToLongFunction<? super V> transformer, long basis, LongBinaryOperator reducer)
  int reduceValuesToInt(long parallelismThreshold, ToIntFunction<? super V> transformer, int basis, IntBinaryOperator reducer)
  void forEachEntry(long parallelismThreshold, Consumer<? super Map.Entry<K, V>> action)
  <U> void forEachEntry(long parallelismThreshold, Function<Map.Entry<K, V>, ? extends U> transformer, Consumer<? super U> action)
  <U> U searchEntries(long parallelismThreshold, Function<Map.Entry<K, V>, ? extends U> searchFunction)
  Map.Entry<K, V> reduceEntries(long parallelismThreshold, BiFunction<Map.Entry<K, V>, Map.Entry<K, V>, ? extends Map.Entry<K, V>> reducer)
  <U> U reduceEntries(long parallelismThreshold, Function<Map.Entry<K, V>, ? extends U> transformer, BiFunction<? super U, ? super U, ? extends U> reducer)
  double reduceEntriesToDouble(long parallelismThreshold, ToDoubleFunction<Map.Entry<K, V>> transformer, double basis, DoubleBinaryOperator reducer)
  long reduceEntriesToLong(long parallelismThreshold, ToLongFunction<Map.Entry<K, V>> transformer, long basis, LongBinaryOperator reducer)
  int reduceEntriesToInt(long parallelismThreshold, ToIntFunction<Map.Entry<K, V>> transformer, int basis, IntBinaryOperator reducer)
final class java.util.concurrent.ConcurrentHashMap.KeySetView<K, V> extends CollectionView<K, V, K> implements Set<K>, java.io.Serializable
  V getMappedValue()
  boolean contains(Object o)
  boolean remove(Object o)
  Iterator<K> iterator()
  boolean add(K e)
  boolean addAll(Collection<? extends K> c)
  int hashCode()
  boolean equals(Object o)
  Spliterator<K> spliterator()
  void forEach(Consumer<? super K> action)
class java.util.concurrent.ConcurrentLinkedDeque<E> extends AbstractCollection<E> implements Deque<E>, java.io.Serializable
  new()
  new(Collection<? extends E> c)
  void addFirst(E e)
  void addLast(E e)
  boolean offerFirst(E e)
  boolean offerLast(E e)
  E peekFirst()
  E peekLast()
  E getFirst()
  E getLast()
  E pollFirst()
  E pollLast()
  E removeFirst()
  E removeLast()
  boolean offer(E e)
  boolean add(E e)
  E poll()
  E peek()
  E remove()
  E pop()
  E element()
  void push(E e)
  boolean removeFirstOccurrence(Object o)
  boolean removeLastOccurrence(Object o)
  boolean contains(Object o)
  boolean isEmpty()
  int size()
  boolean remove(Object o)
  boolean addAll(Collection<? extends E> c)
  void clear()
  String toString()
  Object[] toArray()
  <T> T[] toArray(T[] a)
  Iterator<E> iterator()
  Iterator<E> descendingIterator()
  Spliterator<E> spliterator()
  boolean removeIf(Predicate<? super E> filter)
  boolean removeAll(Collection<?> c)
  boolean retainAll(Collection<?> c)
  void forEach(Consumer<? super E> action)
class java.util.concurrent.ConcurrentLinkedQueue<E> extends AbstractQueue<E> implements Queue<E>, java.io.Serializable
  new()
  new(Collection<? extends E> c)
  boolean add(E e)
  boolean offer(E e)
  E poll()
  E peek()
  boolean isEmpty()
  int size()
  boolean contains(Object o)
  boolean remove(Object o)
  boolean addAll(Collection<? extends E> c)
  String toString()
  Object[] toArray()
  <T> T[] toArray(T[] a)
  Iterator<E> iterator()
  Spliterator<E> spliterator()
  boolean removeIf(Predicate<? super E> filter)
  boolean removeAll(Collection<?> c)
  boolean retainAll(Collection<?> c)
  void clear()
  void forEach(Consumer<? super E> action)
interface java.util.concurrent.ConcurrentMap<K, V> extends Map<K, V>
  default V getOrDefault(Object key, V defaultValue)
  default void forEach(BiConsumer<? super K, ? super V> action)
  abstract V putIfAbsent(K key, V value)
  abstract boolean remove(Object key, Object value)
  abstract boolean replace(K key, V oldValue, V newValue)
  abstract V replace(K key, V value)
  default void replaceAll(BiFunction<? super K, ? super V, ? extends V> function)
  default V computeIfAbsent(K key, Function<? super K, ? extends V> mappingFunction)
  default V computeIfPresent(K key, BiFunction<? super K, ? super V, ? extends V> remappingFunction)
  default V compute(K key, BiFunction<? super K, ? super V, ? extends V> remappingFunction)
  default V merge(K key, V value, BiFunction<? super V, ? super V, ? extends V> remappingFunction)
interface java.util.concurrent.ConcurrentNavigableMap<K, V> extends ConcurrentMap<K, V>, NavigableMap<K, V>
  abstract ConcurrentNavigableMap<K, V> subMap(K fromKey, boolean fromInclusive, K toKey, boolean toInclusive)
  abstract ConcurrentNavigableMap<K, V> headMap(K toKey, boolean inclusive)
  abstract ConcurrentNavigableMap<K, V> tailMap(K fromKey, boolean inclusive)
  abstract ConcurrentNavigableMap<K, V> subMap(K fromKey, K toKey)
  abstract ConcurrentNavigableMap<K, V> headMap(K toKey)
  abstract ConcurrentNavigableMap<K, V> tailMap(K fromKey)
  abstract ConcurrentNavigableMap<K, V> descendingMap()
  abstract NavigableSet<K> navigableKeySet()
  abstract NavigableSet<K> keySet()
  abstract NavigableSet<K> descendingKeySet()
class java.util.concurrent.ConcurrentSkipListMap<K, V> extends AbstractMap<K, V> implements ConcurrentNavigableMap<K, V>, Cloneable, Serializable
  new()
  new(Comparator<? super K> comparator)
  new(Map<? extends K, ? extends V> m)
  new(SortedMap<K, ? extends V> m)
  ConcurrentSkipListMap<K, V> clone()
  boolean containsKey(Object key)
  V get(Object key)
  V getOrDefault(Object key, V defaultValue)
  V put(K key, V value)
  V remove(Object key)
  boolean containsValue(Object value)
  int size()
  boolean isEmpty()
  void clear()
  V computeIfAbsent(K key, Function<? super K, ? extends V> mappingFunction)
  V computeIfPresent(K key, BiFunction<? super K, ? super V, ? extends V> remappingFunction)
  V compute(K key, BiFunction<? super K, ? super V, ? extends V> remappingFunction)
  V merge(K key, V value, BiFunction<? super V, ? super V, ? extends V> remappingFunction)
  NavigableSet<K> keySet()
  NavigableSet<K> navigableKeySet()
  Collection<V> values()
  Set<Map.Entry<K, V>> entrySet()
  ConcurrentNavigableMap<K, V> descendingMap()
  NavigableSet<K> descendingKeySet()
  boolean equals(Object o)
  V putIfAbsent(K key, V value)
  boolean remove(Object key, Object value)
  boolean replace(K key, V oldValue, V newValue)
  V replace(K key, V value)
  Comparator<? super K> comparator()
  K firstKey()
  K lastKey()
  V putFirst(K k, V v)
  V putLast(K k, V v)
  ConcurrentNavigableMap<K, V> subMap(K fromKey, boolean fromInclusive, K toKey, boolean toInclusive)
  ConcurrentNavigableMap<K, V> headMap(K toKey, boolean inclusive)
  ConcurrentNavigableMap<K, V> tailMap(K fromKey, boolean inclusive)
  ConcurrentNavigableMap<K, V> subMap(K fromKey, K toKey)
  ConcurrentNavigableMap<K, V> headMap(K toKey)
  ConcurrentNavigableMap<K, V> tailMap(K fromKey)
  Map.Entry<K, V> lowerEntry(K key)
  K lowerKey(K key)
  Map.Entry<K, V> floorEntry(K key)
  K floorKey(K key)
  Map.Entry<K, V> ceilingEntry(K key)
  K ceilingKey(K key)
  Map.Entry<K, V> higherEntry(K key)
  K higherKey(K key)
  Map.Entry<K, V> firstEntry()
  Map.Entry<K, V> lastEntry()
  Map.Entry<K, V> pollFirstEntry()
  Map.Entry<K, V> pollLastEntry()
  void forEach(BiConsumer<? super K, ? super V> action)
  void replaceAll(BiFunction<? super K, ? super V, ? extends V> function)
class java.util.concurrent.ConcurrentSkipListSet<E> extends AbstractSet<E> implements NavigableSet<E>, Cloneable, java.io.Serializable
  new()
  new(Comparator<? super E> comparator)
  new(Collection<? extends E> c)
  new(SortedSet<E> s)
  ConcurrentSkipListSet<E> clone()
  int size()
  boolean isEmpty()
  boolean contains(Object o)
  boolean add(E e)
  boolean remove(Object o)
  void clear()
  Iterator<E> iterator()
  Iterator<E> descendingIterator()
  boolean equals(Object o)
  boolean removeAll(Collection<?> c)
  E lower(E e)
  E floor(E e)
  E ceiling(E e)
  E higher(E e)
  E pollFirst()
  E pollLast()
  Comparator<? super E> comparator()
  E first()
  E last()
  void addFirst(E e)
  void addLast(E e)
  NavigableSet<E> subSet(E fromElement, boolean fromInclusive, E toElement, boolean toInclusive)
  NavigableSet<E> headSet(E toElement, boolean inclusive)
  NavigableSet<E> tailSet(E fromElement, boolean inclusive)
  NavigableSet<E> subSet(E fromElement, E toElement)
  NavigableSet<E> headSet(E toElement)
  NavigableSet<E> tailSet(E fromElement)
  NavigableSet<E> descendingSet()
  Spliterator<E> spliterator()
class java.util.concurrent.CopyOnWriteArrayList<E> implements List<E>, RandomAccess, Cloneable, java.io.Serializable
  new()
  new(Collection<? extends E> c)
  new(E[] toCopyIn)
  int size()
  boolean isEmpty()
  boolean contains(Object o)
  int indexOf(Object o)
  int indexOf(E e, int index)
  int lastIndexOf(Object o)
  int lastIndexOf(E e, int index)
  Object clone()
  Object[] toArray()
  <T> T[] toArray(T[] a)
  E get(int index)
  E getFirst()
  E getLast()
  E set(int index, E element)
  boolean add(E e)
  void add(int index, E element)
  void addFirst(E e)
  void addLast(E e)
  E remove(int index)
  E removeFirst()
  E removeLast()
  boolean remove(Object o)
  boolean addIfAbsent(E e)
  boolean containsAll(Collection<?> c)
  boolean removeAll(Collection<?> c)
  boolean retainAll(Collection<?> c)
  int addAllAbsent(Collection<? extends E> c)
  void clear()
  boolean addAll(Collection<? extends E> c)
  boolean addAll(int index, Collection<? extends E> c)
  void forEach(Consumer<? super E> action)
  boolean removeIf(Predicate<? super E> filter)
  void replaceAll(UnaryOperator<E> operator)
  void sort(Comparator<? super E> c)
  String toString()
  boolean equals(Object o)
  int hashCode()
  Iterator<E> iterator()
  ListIterator<E> listIterator()
  ListIterator<E> listIterator(int index)
  Spliterator<E> spliterator()
  List<E> subList(int fromIndex, int toIndex)
  List<E> reversed()
class java.util.concurrent.CopyOnWriteArraySet<E> extends AbstractSet<E> implements java.io.Serializable
  new()
  new(Collection<? extends E> c)
  int size()
  boolean isEmpty()
  boolean contains(Object o)
  Object[] toArray()
  <T> T[] toArray(T[] a)
  void clear()
  boolean remove(Object o)
  boolean add(E e)
  boolean containsAll(Collection<?> c)
  boolean addAll(Collection<? extends E> c)
  boolean removeAll(Collection<?> c)
  boolean retainAll(Collection<?> c)
  Iterator<E> iterator()
  boolean equals(Object o)
  boolean removeIf(Predicate<? super E> filter)
  void forEach(Consumer<? super E> action)
  Spliterator<E> spliterator()
class java.util.concurrent.CountDownLatch
  new(int count)
  void await() throws InterruptedException
  boolean await(long timeout, TimeUnit unit) throws InterruptedException
  void countDown()
  long getCount()
  String toString()
abstract class java.util.concurrent.CountedCompleter<T> extends ForkJoinTask<T>
  protected new(CountedCompleter<?> completer, int initialPendingCount)
  protected new(CountedCompleter<?> completer)
  protected new()
  abstract void compute()
  void onCompletion(CountedCompleter<?> caller)
  boolean onExceptionalCompletion(Throwable ex, CountedCompleter<?> caller)
  final CountedCompleter<?> getCompleter()
  final int getPendingCount()
  final void setPendingCount(int count)
  final void addToPendingCount(int delta)
  final boolean compareAndSetPendingCount(int expected, int count)
  final int decrementPendingCountUnlessZero()
  final CountedCompleter<?> getRoot()
  final void tryComplete()
  final void propagateCompletion()
  void complete(T rawResult)
  final CountedCompleter<?> firstComplete()
  final CountedCompleter<?> nextComplete()
  final void quietlyCompleteRoot()
  final void helpComplete(int maxTasks)
  protected final boolean exec()
  T getRawResult()
  protected void setRawResult(T t)
class java.util.concurrent.CyclicBarrier
  new(int parties, Runnable barrierAction)
  new(int parties)
  int getParties()
  int await() throws InterruptedException, BrokenBarrierException
  int await(long timeout, TimeUnit unit) throws InterruptedException, BrokenBarrierException, TimeoutException
  boolean isBroken()
  void reset()
  int getNumberWaiting()
class java.util.concurrent.DelayQueue<E extends Delayed> extends AbstractQueue<E> implements BlockingQueue<E>
  new()
  new(Collection<? extends E> c)
  boolean add(E e)
  boolean offer(E e)
  void put(E e)
  boolean offer(E e, long timeout, TimeUnit unit)
  E poll()
  E take() throws InterruptedException
  E poll(long timeout, TimeUnit unit) throws InterruptedException
  E remove()
  E peek()
  int size()
  int drainTo(Collection<? super E> c)
  int drainTo(Collection<? super E> c, int maxElements)
  void clear()
  int remainingCapacity()
  Object[] toArray()
  <T> T[] toArray(T[] a)
  boolean remove(Object o)
  Iterator<E> iterator()
interface java.util.concurrent.Delayed extends Comparable<Delayed>
  abstract long getDelay(TimeUnit unit)
class java.util.concurrent.Exchanger<V>
  new()
  V exchange(V x) throws InterruptedException
  V exchange(V x, long timeout, TimeUnit unit) throws InterruptedException, TimeoutException
class java.util.concurrent.ExecutionException extends Exception
  protected new()
  protected new(String message)
  new(String message, Throwable cause)
  new(Throwable cause)
interface java.util.concurrent.Executor
  abstract void execute(Runnable command)
class java.util.concurrent.ExecutorCompletionService<V> implements CompletionService<V>
  new(Executor executor)
  new(Executor executor, BlockingQueue<Future<V>> completionQueue)
  Future<V> submit(Callable<V> task)
  Future<V> submit(Runnable task, V result)
  Future<V> take() throws InterruptedException
  Future<V> poll()
  Future<V> poll(long timeout, TimeUnit unit) throws InterruptedException
interface java.util.concurrent.ExecutorService extends Executor, AutoCloseable
  abstract void shutdown()
  abstract List<Runnable> shutdownNow()
  abstract boolean isShutdown()
  abstract boolean isTerminated()
  abstract boolean awaitTermination(long timeout, TimeUnit unit) throws InterruptedException
  abstract <T> Future<T> submit(Callable<T> task)
  abstract <T> Future<T> submit(Runnable task, T result)
  abstract Future<?> submit(Runnable task)
  abstract <T> List<Future<T>> invokeAll(Collection<? extends Callable<T>> tasks) throws InterruptedException
  abstract <T> List<Future<T>> invokeAll(Collection<? extends Callable<T>> tasks, long timeout, TimeUnit unit) throws InterruptedException
  abstract <T> T invokeAny(Collection<? extends Callable<T>> tasks) throws InterruptedException, ExecutionException
  abstract <T> T invokeAny(Collection<? extends Callable<T>> tasks, long timeout, TimeUnit unit) throws InterruptedException, ExecutionException, TimeoutException
  default void close()
class java.util.concurrent.Executors
  static ExecutorService newFixedThreadPool(int nThreads)
  static ExecutorService newWorkStealingPool(int parallelism)
  static ExecutorService newWorkStealingPool()
  static ExecutorService newFixedThreadPool(int nThreads, ThreadFactory threadFactory)
  static ExecutorService newSingleThreadExecutor()
  static ExecutorService newSingleThreadExecutor(ThreadFactory threadFactory)
  static ExecutorService newCachedThreadPool()
  static ExecutorService newCachedThreadPool(ThreadFactory threadFactory)
  static ExecutorService newThreadPerTaskExecutor(ThreadFactory threadFactory)
  static ExecutorService newVirtualThreadPerTaskExecutor()
  static ScheduledExecutorService newSingleThreadScheduledExecutor()
  static ScheduledExecutorService newSingleThreadScheduledExecutor(ThreadFactory threadFactory)
  static ScheduledExecutorService newScheduledThreadPool(int corePoolSize)
  static ScheduledExecutorService newScheduledThreadPool(int corePoolSize, ThreadFactory threadFactory)
  static ExecutorService unconfigurableExecutorService(ExecutorService executor)
  static ScheduledExecutorService unconfigurableScheduledExecutorService(ScheduledExecutorService executor)
  static ThreadFactory defaultThreadFactory()
  deprecated static ThreadFactory privilegedThreadFactory()
  static <T> Callable<T> callable(Runnable task, T result)
  static Callable<Object> callable(Runnable task)
  static Callable<Object> callable(PrivilegedAction<?> action)
  static Callable<Object> callable(PrivilegedExceptionAction<?> action)
  deprecated static <T> Callable<T> privilegedCallable(Callable<T> callable)
  deprecated static <T> Callable<T> privilegedCallableUsingCurrentClassLoader(Callable<T> callable)
final class java.util.concurrent.Flow
  static int defaultBufferSize()
interface java.util.concurrent.Flow.Publisher<T>
  abstract void subscribe(Subscriber<? super T> subscriber)
interface java.util.concurrent.Flow.Subscriber<T>
  abstract void onSubscribe(Subscription subscription)
  abstract void onNext(T item)
  abstract void onError(Throwable throwable)
  abstract void onComplete()
interface java.util.concurrent.Flow.Subscription
  abstract void request(long n)
  abstract void cancel()
interface java.util.concurrent.Flow.Processor<T, R> extends Subscriber<T>, Publisher<R>
class java.util.concurrent.ForkJoinPool extends AbstractExecutorService
  static final ForkJoinWorkerThreadFactory defaultForkJoinWorkerThreadFactory
  new()
  new(int parallelism)
  new(int parallelism, ForkJoinWorkerThreadFactory factory, UncaughtExceptionHandler handler, boolean asyncMode)
  new(int parallelism, ForkJoinWorkerThreadFactory factory, UncaughtExceptionHandler handler, boolean asyncMode, int corePoolSize, int maximumPoolSize, int minimumRunnable, Predicate<? super ForkJoinPool> saturate, long keepAliveTime, TimeUnit unit)
  static ForkJoinPool commonPool()
  <T> T invoke(ForkJoinTask<T> task)
  void execute(ForkJoinTask<?> task)
  void execute(Runnable task)
  <T> ForkJoinTask<T> submit(ForkJoinTask<T> task)
  <T> ForkJoinTask<T> submit(Callable<T> task)
  <T> ForkJoinTask<T> submit(Runnable task, T result)
  ForkJoinTask<?> submit(Runnable task)
  <T> ForkJoinTask<T> externalSubmit(ForkJoinTask<T> task)
  <T> ForkJoinTask<T> lazySubmit(ForkJoinTask<T> task)
  int setParallelism(int size)
  <T> List<Future<T>> invokeAll(Collection<? extends Callable<T>> tasks)
  <T> List<Future<T>> invokeAll(Collection<? extends Callable<T>> tasks, long timeout, TimeUnit unit) throws InterruptedException
  <T> T invokeAny(Collection<? extends Callable<T>> tasks) throws InterruptedException, ExecutionException
  <T> T invokeAny(Collection<? extends Callable<T>> tasks, long timeout, TimeUnit unit) throws InterruptedException, ExecutionException, TimeoutException
  ForkJoinWorkerThreadFactory getFactory()
  UncaughtExceptionHandler getUncaughtExceptionHandler()
  int getParallelism()
  static int getCommonPoolParallelism()
  int getPoolSize()
  boolean getAsyncMode()
  int getRunningThreadCount()
  int getActiveThreadCount()
  boolean isQuiescent()
  long getStealCount()
  long getQueuedTaskCount()
  int getQueuedSubmissionCount()
  boolean hasQueuedSubmissions()
  protected ForkJoinTask<?> pollSubmission()
  protected int drainTasksTo(Collection<? super ForkJoinTask<?>> c)
  String toString()
  void shutdown()
  List<Runnable> shutdownNow()
  boolean isTerminated()
  boolean isTerminating()
  boolean isShutdown()
  boolean awaitTermination(long timeout, TimeUnit unit) throws InterruptedException
  boolean awaitQuiescence(long timeout, TimeUnit unit)
  void close()
  static void managedBlock(ManagedBlocker blocker) throws InterruptedException
  protected <T> RunnableFuture<T> newTaskFor(Runnable runnable, T value)
  protected <T> RunnableFuture<T> newTaskFor(Callable<T> callable)
interface java.util.concurrent.ForkJoinPool.ForkJoinWorkerThreadFactory
  abstract ForkJoinWorkerThread newThread(ForkJoinPool pool)
interface java.util.concurrent.ForkJoinPool.ManagedBlocker
  abstract boolean block() throws InterruptedException
  abstract boolean isReleasable()
abstract class java.util.concurrent.ForkJoinTask<V> implements Future<V>, Serializable
  new()
  final ForkJoinTask<V> fork()
  final V join()
  final V invoke()
  static void invokeAll(ForkJoinTask<?> t1, ForkJoinTask<?> t2)
  static void invokeAll(ForkJoinTask<?>... tasks)
  static <T extends ForkJoinTask<?>> Collection<T> invokeAll(Collection<T> tasks)
  boolean cancel(boolean mayInterruptIfRunning)
  final boolean isDone()
  final boolean isCancelled()
  final boolean isCompletedAbnormally()
  final boolean isCompletedNormally()
  State state()
  V resultNow()
  Throwable exceptionNow()
  final Throwable getException()
  void completeExceptionally(Throwable ex)
  void complete(V value)
  final void quietlyComplete()
  final V get() throws InterruptedException, ExecutionException
  final V get(long timeout, TimeUnit unit) throws InterruptedException, ExecutionException, TimeoutException
  final void quietlyJoin()
  final void quietlyInvoke()
  final boolean quietlyJoin(long timeout, TimeUnit unit) throws InterruptedException
  final boolean quietlyJoinUninterruptibly(long timeout, TimeUnit unit)
  static void helpQuiesce()
  void reinitialize()
  static ForkJoinPool getPool()
  static boolean inForkJoinPool()
  boolean tryUnfork()
  static int getQueuedTaskCount()
  static int getSurplusQueuedTaskCount()
  abstract V getRawResult()
  protected abstract void setRawResult(V value)
  protected abstract boolean exec()
  protected static ForkJoinTask<?> peekNextLocalTask()
  protected static ForkJoinTask<?> pollNextLocalTask()
  protected static ForkJoinTask<?> pollTask()
  protected static ForkJoinTask<?> pollSubmission()
  final short getForkJoinTaskTag()
  final short setForkJoinTaskTag(short newValue)
  final boolean compareAndSetForkJoinTaskTag(short expect, short update)
  static ForkJoinTask<?> adapt(Runnable runnable)
  static <T> ForkJoinTask<T> adapt(Runnable runnable, T result)
  static <T> ForkJoinTask<T> adapt(Callable<? extends T> callable)
  static <T> ForkJoinTask<T> adaptInterruptible(Callable<? extends T> callable)
class java.util.concurrent.ForkJoinWorkerThread extends Thread
  protected new(ThreadGroup group, ForkJoinPool pool, boolean preserveThreadLocals)
  protected new(ForkJoinPool pool)
  ForkJoinPool getPool()
  int getPoolIndex()
  int getQueuedTaskCount()
  protected void onStart()
  protected void onTermination(Throwable exception)
  void run()
interface java.util.concurrent.Future<V>
  abstract boolean cancel(boolean mayInterruptIfRunning)
  abstract boolean isCancelled()
  abstract boolean isDone()
  abstract V get() throws InterruptedException, ExecutionException
  abstract V get(long timeout, TimeUnit unit) throws InterruptedException, ExecutionException, TimeoutException
  default V resultNow()
  default Throwable exceptionNow()
  default State state()
enum java.util.concurrent.Future.State
  RUNNING
  SUCCESS
  FAILED
  CANCELLED
class java.util.concurrent.FutureTask<V> implements RunnableFuture<V>
  new(Callable<V> callable)
  new(Runnable runnable, V result)
  boolean isCancelled()
  boolean isDone()
  boolean cancel(boolean mayInterruptIfRunning)
  V get() throws InterruptedException, ExecutionException
  V get(long timeout, TimeUnit unit) throws InterruptedException, ExecutionException, TimeoutException
  V resultNow()
  Throwable exceptionNow()
  State state()
  protected void done()
  protected void set(V v)
  protected void setException(Throwable t)
  void run()
  protected boolean runAndReset()
  String toString()
hidden class java.util.concurrent.Helpers
class java.util.concurrent.LinkedBlockingDeque<E> extends AbstractQueue<E> implements BlockingDeque<E>, java.io.Serializable
  new()
  new(int capacity)
  new(Collection<? extends E> c)
  void addFirst(E e)
  void addLast(E e)
  boolean offerFirst(E e)
  boolean offerLast(E e)
  void putFirst(E e) throws InterruptedException
  void putLast(E e) throws InterruptedException
  boolean offerFirst(E e, long timeout, TimeUnit unit) throws InterruptedException
  boolean offerLast(E e, long timeout, TimeUnit unit) throws InterruptedException
  E removeFirst()
  E removeLast()
  E pollFirst()
  E pollLast()
  E takeFirst() throws InterruptedException
  E takeLast() throws InterruptedException
  E pollFirst(long timeout, TimeUnit unit) throws InterruptedException
  E pollLast(long timeout, TimeUnit unit) throws InterruptedException
  E getFirst()
  E getLast()
  E peekFirst()
  E peekLast()
  boolean removeFirstOccurrence(Object o)
  boolean removeLastOccurrence(Object o)
  boolean add(E e)
  boolean offer(E e)
  void put(E e) throws InterruptedException
  boolean offer(E e, long timeout, TimeUnit unit) throws InterruptedException
  E remove()
  E poll()
  E take() throws InterruptedException
  E poll(long timeout, TimeUnit unit) throws InterruptedException
  E element()
  E peek()
  int remainingCapacity()
  int drainTo(Collection<? super E> c)
  int drainTo(Collection<? super E> c, int maxElements)
  void push(E e)
  E pop()
  boolean remove(Object o)
  int size()
  boolean contains(Object o)
  boolean addAll(Collection<? extends E> c)
  Object[] toArray()
  <T> T[] toArray(T[] a)
  String toString()
  void clear()
  Iterator<E> iterator()
  Iterator<E> descendingIterator()
  Spliterator<E> spliterator()
  void forEach(Consumer<? super E> action)
  boolean removeIf(Predicate<? super E> filter)
  boolean removeAll(Collection<?> c)
  boolean retainAll(Collection<?> c)
class java.util.concurrent.LinkedBlockingQueue<E> extends AbstractQueue<E> implements BlockingQueue<E>, java.io.Serializable
  new()
  new(int capacity)
  new(Collection<? extends E> c)
  int size()
  int remainingCapacity()
  void put(E e) throws InterruptedException
  boolean offer(E e, long timeout, TimeUnit unit) throws InterruptedException
  boolean offer(E e)
  E take() throws InterruptedException
  E poll(long timeout, TimeUnit unit) throws InterruptedException
  E poll()
  E peek()
  boolean remove(Object o)
  boolean contains(Object o)
  Object[] toArray()
  <T> T[] toArray(T[] a)
  String toString()
  void clear()
  int drainTo(Collection<? super E> c)
  int drainTo(Collection<? super E> c, int maxElements)
  Iterator<E> iterator()
  Spliterator<E> spliterator()
  void forEach(Consumer<? super E> action)
  boolean removeIf(Predicate<? super E> filter)
  boolean removeAll(Collection<?> c)
  boolean retainAll(Collection<?> c)
class java.util.concurrent.LinkedTransferQueue<E> extends AbstractQueue<E> implements TransferQueue<E>, java.io.Serializable
  String toString()
  Object[] toArray()
  <T> T[] toArray(T[] a)
  Spliterator<E> spliterator()
  new()
  new(Collection<? extends E> c)
  void put(E e)
  boolean offer(E e, long timeout, TimeUnit unit)
  boolean offer(E e)
  boolean add(E e)
  boolean tryTransfer(E e)
  void transfer(E e) throws InterruptedException
  boolean tryTransfer(E e, long timeout, TimeUnit unit) throws InterruptedException
  E take() throws InterruptedException
  E poll(long timeout, TimeUnit unit) throws InterruptedException
  E poll()
  int drainTo(Collection<? super E> c)
  int drainTo(Collection<? super E> c, int maxElements)
  Iterator<E> iterator()
  E peek()
  boolean isEmpty()
  boolean hasWaitingConsumer()
  int size()
  int getWaitingConsumerCount()
  boolean remove(Object o)
  boolean contains(Object o)
  int remainingCapacity()
  boolean removeIf(Predicate<? super E> filter)
  boolean removeAll(Collection<?> c)
  boolean retainAll(Collection<?> c)
  void clear()
  void forEach(Consumer<? super E> action)
class java.util.concurrent.Phaser
  new()
  new(int parties)
  new(Phaser parent)
  new(Phaser parent, int parties)
  int register()
  int bulkRegister(int parties)
  int arrive()
  int arriveAndDeregister()
  int arriveAndAwaitAdvance()
  int awaitAdvance(int phase)
  int awaitAdvanceInterruptibly(int phase) throws InterruptedException
  int awaitAdvanceInterruptibly(int phase, long timeout, TimeUnit unit) throws InterruptedException, TimeoutException
  void forceTermination()
  final int getPhase()
  int getRegisteredParties()
  int getArrivedParties()
  int getUnarrivedParties()
  Phaser getParent()
  Phaser getRoot()
  boolean isTerminated()
  protected boolean onAdvance(int phase, int registeredParties)
  String toString()
class java.util.concurrent.PriorityBlockingQueue<E> extends AbstractQueue<E> implements BlockingQueue<E>, java.io.Serializable
  new()
  new(int initialCapacity)
  new(int initialCapacity, Comparator<? super E> comparator)
  new(Collection<? extends E> c)
  boolean add(E e)
  boolean offer(E e)
  void put(E e)
  boolean offer(E e, long timeout, TimeUnit unit)
  E poll()
  E take() throws InterruptedException
  E poll(long timeout, TimeUnit unit) throws InterruptedException
  E peek()
  Comparator<? super E> comparator()
  int size()
  int remainingCapacity()
  boolean remove(Object o)
  boolean contains(Object o)
  String toString()
  int drainTo(Collection<? super E> c)
  int drainTo(Collection<? super E> c, int maxElements)
  void clear()
  Object[] toArray()
  <T> T[] toArray(T[] a)
  Iterator<E> iterator()
  Spliterator<E> spliterator()
  boolean removeIf(Predicate<? super E> filter)
  boolean removeAll(Collection<?> c)
  boolean retainAll(Collection<?> c)
  void forEach(Consumer<? super E> action)
abstract class java.util.concurrent.RecursiveAction extends ForkJoinTask<Void>
  new()
  protected abstract void compute()
  final Void getRawResult()
  protected final void setRawResult(Void mustBeNull)
  protected final boolean exec()
abstract class java.util.concurrent.RecursiveTask<V> extends ForkJoinTask<V>
  new()
  protected abstract V compute()
  final V getRawResult()
  protected final void setRawResult(V value)
  protected final boolean exec()
class java.util.concurrent.RejectedExecutionException extends RuntimeException
  new()
  new(String message)
  new(String message, Throwable cause)
  new(Throwable cause)
interface java.util.concurrent.RejectedExecutionHandler
  abstract void rejectedExecution(Runnable r, ThreadPoolExecutor executor)
interface java.util.concurrent.RunnableFuture<V> extends Runnable, Future<V>
  abstract void run()
interface java.util.concurrent.RunnableScheduledFuture<V> extends RunnableFuture<V>, ScheduledFuture<V>
  abstract boolean isPeriodic()
interface java.util.concurrent.ScheduledExecutorService extends ExecutorService
  abstract ScheduledFuture<?> schedule(Runnable command, long delay, TimeUnit unit)
  abstract <V> ScheduledFuture<V> schedule(Callable<V> callable, long delay, TimeUnit unit)
  abstract ScheduledFuture<?> scheduleAtFixedRate(Runnable command, long initialDelay, long period, TimeUnit unit)
  abstract ScheduledFuture<?> scheduleWithFixedDelay(Runnable command, long initialDelay, long delay, TimeUnit unit)
interface java.util.concurrent.ScheduledFuture<V> extends Delayed, Future<V>
class java.util.concurrent.ScheduledThreadPoolExecutor extends ThreadPoolExecutor implements ScheduledExecutorService
  protected <V> RunnableScheduledFuture<V> decorateTask(Runnable runnable, RunnableScheduledFuture<V> task)
  protected <V> RunnableScheduledFuture<V> decorateTask(Callable<V> callable, RunnableScheduledFuture<V> task)
  new(int corePoolSize)
  new(int corePoolSize, ThreadFactory threadFactory)
  new(int corePoolSize, RejectedExecutionHandler handler)
  new(int corePoolSize, ThreadFactory threadFactory, RejectedExecutionHandler handler)
  ScheduledFuture<?> schedule(Runnable command, long delay, TimeUnit unit)
  <V> ScheduledFuture<V> schedule(Callable<V> callable, long delay, TimeUnit unit)
  ScheduledFuture<?> scheduleAtFixedRate(Runnable command, long initialDelay, long period, TimeUnit unit)
  ScheduledFuture<?> scheduleWithFixedDelay(Runnable command, long initialDelay, long delay, TimeUnit unit)
  void execute(Runnable command)
  Future<?> submit(Runnable task)
  <T> Future<T> submit(Runnable task, T result)
  <T> Future<T> submit(Callable<T> task)
  void setContinueExistingPeriodicTasksAfterShutdownPolicy(boolean value)
  boolean getContinueExistingPeriodicTasksAfterShutdownPolicy()
  void setExecuteExistingDelayedTasksAfterShutdownPolicy(boolean value)
  boolean getExecuteExistingDelayedTasksAfterShutdownPolicy()
  void setRemoveOnCancelPolicy(boolean value)
  boolean getRemoveOnCancelPolicy()
  void shutdown()
  List<Runnable> shutdownNow()
  BlockingQueue<Runnable> getQueue()
class java.util.concurrent.Semaphore implements java.io.Serializable
  new(int permits)
  new(int permits, boolean fair)
  void acquire() throws InterruptedException
  void acquireUninterruptibly()
  boolean tryAcquire()
  boolean tryAcquire(long timeout, TimeUnit unit) throws InterruptedException
  void release()
  void acquire(int permits) throws InterruptedException
  void acquireUninterruptibly(int permits)
  boolean tryAcquire(int permits)
  boolean tryAcquire(int permits, long timeout, TimeUnit unit) throws InterruptedException
  void release(int permits)
  int availablePermits()
  int drainPermits()
  protected void reducePermits(int reduction)
  boolean isFair()
  final boolean hasQueuedThreads()
  final int getQueueLength()
  protected Collection<Thread> getQueuedThreads()
  String toString()
final class java.util.concurrent.StructureViolationException extends RuntimeException
  new()
  new(String message)
class java.util.concurrent.StructuredTaskScope<T> implements AutoCloseable
  new(String name, ThreadFactory factory)
  new()
  protected final void ensureOwnerAndJoined()
  protected void handleComplete(Subtask<? extends T> subtask)
  <U extends T> Subtask<U> fork(Callable<? extends U> task)
  StructuredTaskScope<T> join() throws InterruptedException
  StructuredTaskScope<T> joinUntil(Instant deadline) throws InterruptedException, TimeoutException
  void shutdown()
  final boolean isShutdown()
  void close()
  String toString()
interface java.util.concurrent.StructuredTaskScope.Subtask<T> extends Supplier<T>
  abstract Callable<? extends T> task()
  abstract State state()
  abstract T get()
  abstract Throwable exception()
enum java.util.concurrent.StructuredTaskScope.Subtask.State
  UNAVAILABLE
  SUCCESS
  FAILED
final class java.util.concurrent.StructuredTaskScope.ShutdownOnSuccess<T> extends StructuredTaskScope<T>
  new(String name, ThreadFactory factory)
  new()
  protected void handleComplete(Subtask<? extends T> subtask)
  ShutdownOnSuccess<T> join() throws InterruptedException
  ShutdownOnSuccess<T> joinUntil(Instant deadline) throws InterruptedException, TimeoutException
  T result() throws ExecutionException
  <X extends Throwable> T result(Function<Throwable, ? extends X> esf) throws X
final class java.util.concurrent.StructuredTaskScope.ShutdownOnFailure extends StructuredTaskScope<Object>
  new(String name, ThreadFactory factory)
  new()
  protected void handleComplete(Subtask<?> subtask)
  ShutdownOnFailure join() throws InterruptedException
  ShutdownOnFailure joinUntil(Instant deadline) throws InterruptedException, TimeoutException
  Optional<Throwable> exception()
  void throwIfFailed() throws ExecutionException
  <X extends Throwable> void throwIfFailed(Function<Throwable, ? extends X> esf) throws X
class java.util.concurrent.SubmissionPublisher<T> implements Publisher<T>, AutoCloseable
  new(Executor executor, int maxBufferCapacity, BiConsumer<? super Subscriber<? super T>, ? super Throwable> handler)
  new(Executor executor, int maxBufferCapacity)
  new()
  void subscribe(Subscriber<? super T> subscriber)
  int submit(T item)
  int offer(T item, BiPredicate<Subscriber<? super T>, ? super T> onDrop)
  int offer(T item, long timeout, TimeUnit unit, BiPredicate<Subscriber<? super T>, ? super T> onDrop)
  void close()
  void closeExceptionally(Throwable error)
  boolean isClosed()
  Throwable getClosedException()
  boolean hasSubscribers()
  int getNumberOfSubscribers()
  Executor getExecutor()
  int getMaxBufferCapacity()
  List<Subscriber<? super T>> getSubscribers()
  boolean isSubscribed(Subscriber<? super T> subscriber)
  long estimateMinimumDemand()
  int estimateMaximumLag()
  CompletableFuture<Void> consume(Consumer<? super T> consumer)
class java.util.concurrent.SynchronousQueue<E> extends AbstractQueue<E> implements BlockingQueue<E>, java.io.Serializable
  new()
  new(boolean fair)
  void put(E e) throws InterruptedException
  boolean offer(E e, long timeout, TimeUnit unit) throws InterruptedException
  boolean offer(E e)
  E take() throws InterruptedException
  E poll(long timeout, TimeUnit unit) throws InterruptedException
  E poll()
  boolean isEmpty()
  int size()
  int remainingCapacity()
  void clear()
  boolean contains(Object o)
  boolean remove(Object o)
  boolean containsAll(Collection<?> c)
  boolean removeAll(Collection<?> c)
  boolean retainAll(Collection<?> c)
  E peek()
  Iterator<E> iterator()
  Spliterator<E> spliterator()
  Object[] toArray()
  <T> T[] toArray(T[] a)
  String toString()
  int drainTo(Collection<? super E> c)
  int drainTo(Collection<? super E> c, int maxElements)
interface java.util.concurrent.ThreadFactory
  abstract Thread newThread(Runnable r)
final class java.util.concurrent.ThreadLocalRandom extends Random
  static ThreadLocalRandom current()
  void setSeed(long seed)
  protected int next(int bits)
  boolean nextBoolean()
  int nextInt()
  int nextInt(int bound)
  int nextInt(int origin, int bound)
  long nextLong()
  long nextLong(long bound)
  long nextLong(long origin, long bound)
  float nextFloat()
  float nextFloat(float bound)
  float nextFloat(float origin, float bound)
  double nextDouble()
  double nextDouble(double bound)
  double nextDouble(double origin, double bound)
  IntStream ints(long streamSize)
  IntStream ints()
  IntStream ints(long streamSize, int randomNumberOrigin, int randomNumberBound)
  IntStream ints(int randomNumberOrigin, int randomNumberBound)
  LongStream longs(long streamSize)
  LongStream longs()
  LongStream longs(long streamSize, long randomNumberOrigin, long randomNumberBound)
  LongStream longs(long randomNumberOrigin, long randomNumberBound)
  DoubleStream doubles(long streamSize)
  DoubleStream doubles()
  DoubleStream doubles(long streamSize, double randomNumberOrigin, double randomNumberBound)
  DoubleStream doubles(double randomNumberOrigin, double randomNumberBound)
hidden class java.util.concurrent.ThreadPerTaskExecutor extends ThreadContainer implements ExecutorService
  Stream<Thread> threads()
  long threadCount()
  void shutdown()
  List<Runnable> shutdownNow()
  boolean isShutdown()
  boolean isTerminated()
  boolean awaitTermination(long timeout, TimeUnit unit) throws InterruptedException
  void close()
  void execute(Runnable task)
  <T> Future<T> submit(Callable<T> task)
  Future<?> submit(Runnable task)
  <T> Future<T> submit(Runnable task, T result)
  <T> List<Future<T>> invokeAll(Collection<? extends Callable<T>> tasks) throws InterruptedException
  <T> List<Future<T>> invokeAll(Collection<? extends Callable<T>> tasks, long timeout, TimeUnit unit) throws InterruptedException
  <T> T invokeAny(Collection<? extends Callable<T>> tasks) throws InterruptedException, ExecutionException
  <T> T invokeAny(Collection<? extends Callable<T>> tasks, long timeout, TimeUnit unit) throws InterruptedException, ExecutionException, TimeoutException
class java.util.concurrent.ThreadPoolExecutor extends AbstractExecutorService
  new(int corePoolSize, int maximumPoolSize, long keepAliveTime, TimeUnit unit, BlockingQueue<Runnable> workQueue)
  new(int corePoolSize, int maximumPoolSize, long keepAliveTime, TimeUnit unit, BlockingQueue<Runnable> workQueue, ThreadFactory threadFactory)
  new(int corePoolSize, int maximumPoolSize, long keepAliveTime, TimeUnit unit, BlockingQueue<Runnable> workQueue, RejectedExecutionHandler handler)
  new(int corePoolSize, int maximumPoolSize, long keepAliveTime, TimeUnit unit, BlockingQueue<Runnable> workQueue, ThreadFactory threadFactory, RejectedExecutionHandler handler)
  void execute(Runnable command)
  void shutdown()
  List<Runnable> shutdownNow()
  boolean isShutdown()
  boolean isTerminating()
  boolean isTerminated()
  boolean awaitTermination(long timeout, TimeUnit unit) throws InterruptedException
  deprecated protected void finalize()
  void setThreadFactory(ThreadFactory threadFactory)
  ThreadFactory getThreadFactory()
  void setRejectedExecutionHandler(RejectedExecutionHandler handler)
  RejectedExecutionHandler getRejectedExecutionHandler()
  void setCorePoolSize(int corePoolSize)
  int getCorePoolSize()
  boolean prestartCoreThread()
  int prestartAllCoreThreads()
  boolean allowsCoreThreadTimeOut()
  void allowCoreThreadTimeOut(boolean value)
  void setMaximumPoolSize(int maximumPoolSize)
  int getMaximumPoolSize()
  void setKeepAliveTime(long time, TimeUnit unit)
  long getKeepAliveTime(TimeUnit unit)
  BlockingQueue<Runnable> getQueue()
  boolean remove(Runnable task)
  void purge()
  int getPoolSize()
  int getActiveCount()
  int getLargestPoolSize()
  long getTaskCount()
  long getCompletedTaskCount()
  String toString()
  protected void beforeExecute(Thread t, Runnable r)
  protected void afterExecute(Runnable r, Throwable t)
  protected void terminated()
class java.util.concurrent.ThreadPoolExecutor.CallerRunsPolicy implements RejectedExecutionHandler
  new()
  void rejectedExecution(Runnable r, ThreadPoolExecutor e)
class java.util.concurrent.ThreadPoolExecutor.AbortPolicy implements RejectedExecutionHandler
  new()
  void rejectedExecution(Runnable r, ThreadPoolExecutor e)
class java.util.concurrent.ThreadPoolExecutor.DiscardPolicy implements RejectedExecutionHandler
  new()
  void rejectedExecution(Runnable r, ThreadPoolExecutor e)
class java.util.concurrent.ThreadPoolExecutor.DiscardOldestPolicy implements RejectedExecutionHandler
  new()
  void rejectedExecution(Runnable r, ThreadPoolExecutor e)
enum java.util.concurrent.TimeUnit
  NANOSECONDS
  MICROSECONDS
  MILLISECONDS
  SECONDS
  MINUTES
  HOURS
  DAYS
  long convert(long sourceDuration, TimeUnit sourceUnit)
  long convert(Duration duration)
  long toNanos(long duration)
  long toMicros(long duration)
  long toMillis(long duration)
  long toSeconds(long duration)
  long toMinutes(long duration)
  long toHours(long duration)
  long toDays(long duration)
  void timedWait(Object obj, long timeout) throws InterruptedException
  void timedJoin(Thread thread, long timeout) throws InterruptedException
  void sleep(long timeout) throws InterruptedException
  ChronoUnit toChronoUnit()
  static TimeUnit of(ChronoUnit chronoUnit)
class java.util.concurrent.TimeoutException extends Exception
  new()
  new(String message)
interface java.util.concurrent.TransferQueue<E> extends BlockingQueue<E>
  abstract boolean tryTransfer(E e)
  abstract void transfer(E e) throws InterruptedException
  abstract boolean tryTransfer(E e, long timeout, TimeUnit unit) throws InterruptedException
  abstract boolean hasWaitingConsumer()
  abstract int getWaitingConsumerCount()
class java.util.concurrent.atomic.AtomicBoolean implements java.io.Serializable
  new(boolean initialValue)
  new()
  final boolean get()
  final boolean compareAndSet(boolean expectedValue, boolean newValue)
  deprecated boolean weakCompareAndSet(boolean expectedValue, boolean newValue)
  boolean weakCompareAndSetPlain(boolean expectedValue, boolean newValue)
  final void set(boolean newValue)
  final void lazySet(boolean newValue)
  final boolean getAndSet(boolean newValue)
  String toString()
  final boolean getPlain()
  final void setPlain(boolean newValue)
  final boolean getOpaque()
  final void setOpaque(boolean newValue)
  final boolean getAcquire()
  final void setRelease(boolean newValue)
  final boolean compareAndExchange(boolean expectedValue, boolean newValue)
  final boolean compareAndExchangeAcquire(boolean expectedValue, boolean newValue)
  final boolean compareAndExchangeRelease(boolean expectedValue, boolean newValue)
  final boolean weakCompareAndSetVolatile(boolean expectedValue, boolean newValue)
  final boolean weakCompareAndSetAcquire(boolean expectedValue, boolean newValue)
  final boolean weakCompareAndSetRelease(boolean expectedValue, boolean newValue)
class java.util.concurrent.atomic.AtomicInteger extends Number implements java.io.Serializable
  new(int initialValue)
  new()
  final int get()
  final void set(int newValue)
  final void lazySet(int newValue)
  final int getAndSet(int newValue)
  final boolean compareAndSet(int expectedValue, int newValue)
  deprecated final boolean weakCompareAndSet(int expectedValue, int newValue)
  final boolean weakCompareAndSetPlain(int expectedValue, int newValue)
  final int getAndIncrement()
  final int getAndDecrement()
  final int getAndAdd(int delta)
  final int incrementAndGet()
  final int decrementAndGet()
  final int addAndGet(int delta)
  final int getAndUpdate(IntUnaryOperator updateFunction)
  final int updateAndGet(IntUnaryOperator updateFunction)
  final int getAndAccumulate(int x, IntBinaryOperator accumulatorFunction)
  final int accumulateAndGet(int x, IntBinaryOperator accumulatorFunction)
  String toString()
  int intValue()
  long longValue()
  float floatValue()
  double doubleValue()
  final int getPlain()
  final void setPlain(int newValue)
  final int getOpaque()
  final void setOpaque(int newValue)
  final int getAcquire()
  final void setRelease(int newValue)
  final int compareAndExchange(int expectedValue, int newValue)
  final int compareAndExchangeAcquire(int expectedValue, int newValue)
  final int compareAndExchangeRelease(int expectedValue, int newValue)
  final boolean weakCompareAndSetVolatile(int expectedValue, int newValue)
  final boolean weakCompareAndSetAcquire(int expectedValue, int newValue)
  final boolean weakCompareAndSetRelease(int expectedValue, int newValue)
class java.util.concurrent.atomic.AtomicIntegerArray implements java.io.Serializable
  new(int length)
  new(int[] array)
  final int length()
  final int get(int i)
  final void set(int i, int newValue)
  final void lazySet(int i, int newValue)
  final int getAndSet(int i, int newValue)
  final boolean compareAndSet(int i, int expectedValue, int newValue)
  deprecated final boolean weakCompareAndSet(int i, int expectedValue, int newValue)
  final boolean weakCompareAndSetPlain(int i, int expectedValue, int newValue)
  final int getAndIncrement(int i)
  final int getAndDecrement(int i)
  final int getAndAdd(int i, int delta)
  final int incrementAndGet(int i)
  final int decrementAndGet(int i)
  final int addAndGet(int i, int delta)
  final int getAndUpdate(int i, IntUnaryOperator updateFunction)
  final int updateAndGet(int i, IntUnaryOperator updateFunction)
  final int getAndAccumulate(int i, int x, IntBinaryOperator accumulatorFunction)
  final int accumulateAndGet(int i, int x, IntBinaryOperator accumulatorFunction)
  String toString()
  final int getPlain(int i)
  final void setPlain(int i, int newValue)
  final int getOpaque(int i)
  final void setOpaque(int i, int newValue)
  final int getAcquire(int i)
  final void setRelease(int i, int newValue)
  final int compareAndExchange(int i, int expectedValue, int newValue)
  final int compareAndExchangeAcquire(int i, int expectedValue, int newValue)
  final int compareAndExchangeRelease(int i, int expectedValue, int newValue)
  final boolean weakCompareAndSetVolatile(int i, int expectedValue, int newValue)
  final boolean weakCompareAndSetAcquire(int i, int expectedValue, int newValue)
  final boolean weakCompareAndSetRelease(int i, int expectedValue, int newValue)
abstract class java.util.concurrent.atomic.AtomicIntegerFieldUpdater<T>
  static <U> AtomicIntegerFieldUpdater<U> newUpdater(Class<U> tclass, String fieldName)
  protected new()
  abstract boolean compareAndSet(T obj, int expect, int update)
  abstract boolean weakCompareAndSet(T obj, int expect, int update)
  abstract void set(T obj, int newValue)
  abstract void lazySet(T obj, int newValue)
  abstract int get(T obj)
  int getAndSet(T obj, int newValue)
  int getAndIncrement(T obj)
  int getAndDecrement(T obj)
  int getAndAdd(T obj, int delta)
  int incrementAndGet(T obj)
  int decrementAndGet(T obj)
  int addAndGet(T obj, int delta)
  final int getAndUpdate(T obj, IntUnaryOperator updateFunction)
  final int updateAndGet(T obj, IntUnaryOperator updateFunction)
  final int getAndAccumulate(T obj, int x, IntBinaryOperator accumulatorFunction)
  final int accumulateAndGet(T obj, int x, IntBinaryOperator accumulatorFunction)
class java.util.concurrent.atomic.AtomicLong extends Number implements java.io.Serializable
  new(long initialValue)
  new()
  final long get()
  final void set(long newValue)
  final void lazySet(long newValue)
  final long getAndSet(long newValue)
  final boolean compareAndSet(long expectedValue, long newValue)
  deprecated final boolean weakCompareAndSet(long expectedValue, long newValue)
  final boolean weakCompareAndSetPlain(long expectedValue, long newValue)
  final long getAndIncrement()
  final long getAndDecrement()
  final long getAndAdd(long delta)
  final long incrementAndGet()
  final long decrementAndGet()
  final long addAndGet(long delta)
  final long getAndUpdate(LongUnaryOperator updateFunction)
  final long updateAndGet(LongUnaryOperator updateFunction)
  final long getAndAccumulate(long x, LongBinaryOperator accumulatorFunction)
  final long accumulateAndGet(long x, LongBinaryOperator accumulatorFunction)
  String toString()
  int intValue()
  long longValue()
  float floatValue()
  double doubleValue()
  final long getPlain()
  final void setPlain(long newValue)
  final long getOpaque()
  final void setOpaque(long newValue)
  final long getAcquire()
  final void setRelease(long newValue)
  final long compareAndExchange(long expectedValue, long newValue)
  final long compareAndExchangeAcquire(long expectedValue, long newValue)
  final long compareAndExchangeRelease(long expectedValue, long newValue)
  final boolean weakCompareAndSetVolatile(long expectedValue, long newValue)
  final boolean weakCompareAndSetAcquire(long expectedValue, long newValue)
  final boolean weakCompareAndSetRelease(long expectedValue, long newValue)
class java.util.concurrent.atomic.AtomicLongArray implements java.io.Serializable
  new(int length)
  new(long[] array)
  final int length()
  final long get(int i)
  final void set(int i, long newValue)
  final void lazySet(int i, long newValue)
  final long getAndSet(int i, long newValue)
  final boolean compareAndSet(int i, long expectedValue, long newValue)
  deprecated final boolean weakCompareAndSet(int i, long expectedValue, long newValue)
  final boolean weakCompareAndSetPlain(int i, long expectedValue, long newValue)
  final long getAndIncrement(int i)
  final long getAndDecrement(int i)
  final long getAndAdd(int i, long delta)
  final long incrementAndGet(int i)
  final long decrementAndGet(int i)
  long addAndGet(int i, long delta)
  final long getAndUpdate(int i, LongUnaryOperator updateFunction)
  final long updateAndGet(int i, LongUnaryOperator updateFunction)
  final long getAndAccumulate(int i, long x, LongBinaryOperator accumulatorFunction)
  final long accumulateAndGet(int i, long x, LongBinaryOperator accumulatorFunction)
  String toString()
  final long getPlain(int i)
  final void setPlain(int i, long newValue)
  final long getOpaque(int i)
  final void setOpaque(int i, long newValue)
  final long getAcquire(int i)
  final void setRelease(int i, long newValue)
  final long compareAndExchange(int i, long expectedValue, long newValue)
  final long compareAndExchangeAcquire(int i, long expectedValue, long newValue)
  final long compareAndExchangeRelease(int i, long expectedValue, long newValue)
  final boolean weakCompareAndSetVolatile(int i, long expectedValue, long newValue)
  final boolean weakCompareAndSetAcquire(int i, long expectedValue, long newValue)
  final boolean weakCompareAndSetRelease(int i, long expectedValue, long newValue)
abstract class java.util.concurrent.atomic.AtomicLongFieldUpdater<T>
  static <U> AtomicLongFieldUpdater<U> newUpdater(Class<U> tclass, String fieldName)
  protected new()
  abstract boolean compareAndSet(T obj, long expect, long update)
  abstract boolean weakCompareAndSet(T obj, long expect, long update)
  abstract void set(T obj, long newValue)
  abstract void lazySet(T obj, long newValue)
  abstract long get(T obj)
  long getAndSet(T obj, long newValue)
  long getAndIncrement(T obj)
  long getAndDecrement(T obj)
  long getAndAdd(T obj, long delta)
  long incrementAndGet(T obj)
  long decrementAndGet(T obj)
  long addAndGet(T obj, long delta)
  final long getAndUpdate(T obj, LongUnaryOperator updateFunction)
  final long updateAndGet(T obj, LongUnaryOperator updateFunction)
  final long getAndAccumulate(T obj, long x, LongBinaryOperator accumulatorFunction)
  final long accumulateAndGet(T obj, long x, LongBinaryOperator accumulatorFunction)
class java.util.concurrent.atomic.AtomicMarkableReference<V>
  new(V initialRef, boolean initialMark)
  V getReference()
  boolean isMarked()
  V get(boolean[] markHolder)
  boolean weakCompareAndSet(V expectedReference, V newReference, boolean expectedMark, boolean newMark)
  boolean compareAndSet(V expectedReference, V newReference, boolean expectedMark, boolean newMark)
  void set(V newReference, boolean newMark)
  boolean attemptMark(V expectedReference, boolean newMark)
class java.util.concurrent.atomic.AtomicReference<V> implements java.io.Serializable
  new(V initialValue)
  new()
  final V get()
  final void set(V newValue)
  final void lazySet(V newValue)
  final boolean compareAndSet(V expectedValue, V newValue)
  deprecated final boolean weakCompareAndSet(V expectedValue, V newValue)
  final boolean weakCompareAndSetPlain(V expectedValue, V newValue)
  final V getAndSet(V newValue)
  final V getAndUpdate(UnaryOperator<V> updateFunction)
  final V updateAndGet(UnaryOperator<V> updateFunction)
  final V getAndAccumulate(V x, BinaryOperator<V> accumulatorFunction)
  final V accumulateAndGet(V x, BinaryOperator<V> accumulatorFunction)
  String toString()
  final V getPlain()
  final void setPlain(V newValue)
  final V getOpaque()
  final void setOpaque(V newValue)
  final V getAcquire()
  final void setRelease(V newValue)
  final V compareAndExchange(V expectedValue, V newValue)
  final V compareAndExchangeAcquire(V expectedValue, V newValue)
  final V compareAndExchangeRelease(V expectedValue, V newValue)
  final boolean weakCompareAndSetVolatile(V expectedValue, V newValue)
  final boolean weakCompareAndSetAcquire(V expectedValue, V newValue)
  final boolean weakCompareAndSetRelease(V expectedValue, V newValue)
class java.util.concurrent.atomic.AtomicReferenceArray<E> implements java.io.Serializable
  new(int length)
  new(E[] array)
  final int length()
  final E get(int i)
  final void set(int i, E newValue)
  final void lazySet(int i, E newValue)
  final E getAndSet(int i, E newValue)
  final boolean compareAndSet(int i, E expectedValue, E newValue)
  deprecated final boolean weakCompareAndSet(int i, E expectedValue, E newValue)
  final boolean weakCompareAndSetPlain(int i, E expectedValue, E newValue)
  final E getAndUpdate(int i, UnaryOperator<E> updateFunction)
  final E updateAndGet(int i, UnaryOperator<E> updateFunction)
  final E getAndAccumulate(int i, E x, BinaryOperator<E> accumulatorFunction)
  final E accumulateAndGet(int i, E x, BinaryOperator<E> accumulatorFunction)
  String toString()
  final E getPlain(int i)
  final void setPlain(int i, E newValue)
  final E getOpaque(int i)
  final void setOpaque(int i, E newValue)
  final E getAcquire(int i)
  final void setRelease(int i, E newValue)
  final E compareAndExchange(int i, E expectedValue, E newValue)
  final E compareAndExchangeAcquire(int i, E expectedValue, E newValue)
  final E compareAndExchangeRelease(int i, E expectedValue, E newValue)
  final boolean weakCompareAndSetVolatile(int i, E expectedValue, E newValue)
  final boolean weakCompareAndSetAcquire(int i, E expectedValue, E newValue)
  final boolean weakCompareAndSetRelease(int i, E expectedValue, E newValue)
abstract class java.util.concurrent.atomic.AtomicReferenceFieldUpdater<T, V>
  static <U, W> AtomicReferenceFieldUpdater<U, W> newUpdater(Class<U> tclass, Class<W> vclass, String fieldName)
  protected new()
  abstract boolean compareAndSet(T obj, V expect, V update)
  abstract boolean weakCompareAndSet(T obj, V expect, V update)
  abstract void set(T obj, V newValue)
  abstract void lazySet(T obj, V newValue)
  abstract V get(T obj)
  V getAndSet(T obj, V newValue)
  final V getAndUpdate(T obj, UnaryOperator<V> updateFunction)
  final V updateAndGet(T obj, UnaryOperator<V> updateFunction)
  final V getAndAccumulate(T obj, V x, BinaryOperator<V> accumulatorFunction)
  final V accumulateAndGet(T obj, V x, BinaryOperator<V> accumulatorFunction)
class java.util.concurrent.atomic.AtomicStampedReference<V>
  new(V initialRef, int initialStamp)
  V getReference()
  int getStamp()
  V get(int[] stampHolder)
  boolean weakCompareAndSet(V expectedReference, V newReference, int expectedStamp, int newStamp)
  boolean compareAndSet(V expectedReference, V newReference, int expectedStamp, int newStamp)
  void set(V newReference, int newStamp)
  boolean attemptStamp(V expectedReference, int newStamp)
class java.util.concurrent.atomic.DoubleAccumulator extends Striped64 implements Serializable
  new(DoubleBinaryOperator accumulatorFunction, double identity)
  void accumulate(double x)
  double get()
  void reset()
  double getThenReset()
  String toString()
  double doubleValue()
  long longValue()
  int intValue()
  float floatValue()
class java.util.concurrent.atomic.DoubleAdder extends Striped64 implements Serializable
  new()
  void add(double x)
  double sum()
  void reset()
  double sumThenReset()
  String toString()
  double doubleValue()
  long longValue()
  int intValue()
  float floatValue()
class java.util.concurrent.atomic.LongAccumulator extends Striped64 implements Serializable
  new(LongBinaryOperator accumulatorFunction, long identity)
  void accumulate(long x)
  long get()
  void reset()
  long getThenReset()
  String toString()
  long longValue()
  int intValue()
  float floatValue()
  double doubleValue()
class java.util.concurrent.atomic.LongAdder extends Striped64 implements Serializable
  new()
  void add(long x)
  void increment()
  void decrement()
  long sum()
  void reset()
  long sumThenReset()
  String toString()
  long longValue()
  int intValue()
  float floatValue()
  double doubleValue()
hidden abstract class java.util.concurrent.atomic.Striped64 extends Number
abstract class java.util.concurrent.locks.AbstractOwnableSynchronizer implements java.io.Serializable
  protected new()
  protected final void setExclusiveOwnerThread(Thread thread)
  protected final Thread getExclusiveOwnerThread()
abstract class java.util.concurrent.locks.AbstractQueuedLongSynchronizer extends AbstractOwnableSynchronizer implements java.io.Serializable
  new()
  protected final long getState()
  protected final void setState(long newState)
  protected final boolean compareAndSetState(long expect, long update)
  protected boolean tryAcquire(long arg)
  protected boolean tryRelease(long arg)
  protected long tryAcquireShared(long arg)
  protected boolean tryReleaseShared(long arg)
  protected boolean isHeldExclusively()
  final void acquire(long arg)
  final void acquireInterruptibly(long arg) throws InterruptedException
  final boolean tryAcquireNanos(long arg, long nanosTimeout) throws InterruptedException
  final boolean release(long arg)
  final void acquireShared(long arg)
  final void acquireSharedInterruptibly(long arg) throws InterruptedException
  final boolean tryAcquireSharedNanos(long arg, long nanosTimeout) throws InterruptedException
  final boolean releaseShared(long arg)
  final boolean hasQueuedThreads()
  final boolean hasContended()
  final Thread getFirstQueuedThread()
  final boolean isQueued(Thread thread)
  final boolean hasQueuedPredecessors()
  final int getQueueLength()
  final Collection<Thread> getQueuedThreads()
  final Collection<Thread> getExclusiveQueuedThreads()
  final Collection<Thread> getSharedQueuedThreads()
  String toString()
  final boolean owns(ConditionObject condition)
  final boolean hasWaiters(ConditionObject condition)
  final int getWaitQueueLength(ConditionObject condition)
  final Collection<Thread> getWaitingThreads(ConditionObject condition)
class java.util.concurrent.locks.AbstractQueuedLongSynchronizer.ConditionObject implements Condition, java.io.Serializable
  new()
  final void signal()
  final void signalAll()
  final void awaitUninterruptibly()
  final void await() throws InterruptedException
  final long awaitNanos(long nanosTimeout) throws InterruptedException
  final boolean awaitUntil(Date deadline) throws InterruptedException
  final boolean await(long time, TimeUnit unit) throws InterruptedException
  protected final boolean hasWaiters()
  protected final int getWaitQueueLength()
  protected final Collection<Thread> getWaitingThreads()
abstract class java.util.concurrent.locks.AbstractQueuedSynchronizer extends AbstractOwnableSynchronizer implements java.io.Serializable
  protected new()
  protected final int getState()
  protected final void setState(int newState)
  protected final boolean compareAndSetState(int expect, int update)
  protected boolean tryAcquire(int arg)
  protected boolean tryRelease(int arg)
  protected int tryAcquireShared(int arg)
  protected boolean tryReleaseShared(int arg)
  protected boolean isHeldExclusively()
  final void acquire(int arg)
  final void acquireInterruptibly(int arg) throws InterruptedException
  final boolean tryAcquireNanos(int arg, long nanosTimeout) throws InterruptedException
  final boolean release(int arg)
  final void acquireShared(int arg)
  final void acquireSharedInterruptibly(int arg) throws InterruptedException
  final boolean tryAcquireSharedNanos(int arg, long nanosTimeout) throws InterruptedException
  final boolean releaseShared(int arg)
  final boolean hasQueuedThreads()
  final boolean hasContended()
  final Thread getFirstQueuedThread()
  final boolean isQueued(Thread thread)
  final boolean hasQueuedPredecessors()
  final int getQueueLength()
  final Collection<Thread> getQueuedThreads()
  final Collection<Thread> getExclusiveQueuedThreads()
  final Collection<Thread> getSharedQueuedThreads()
  String toString()
  final boolean owns(ConditionObject condition)
  final boolean hasWaiters(ConditionObject condition)
  final int getWaitQueueLength(ConditionObject condition)
  final Collection<Thread> getWaitingThreads(ConditionObject condition)
class java.util.concurrent.locks.AbstractQueuedSynchronizer.ConditionObject implements Condition, java.io.Serializable
  new()
  final void signal()
  final void signalAll()
  final void awaitUninterruptibly()
  final void await() throws InterruptedException
  final long awaitNanos(long nanosTimeout) throws InterruptedException
  final boolean awaitUntil(Date deadline) throws InterruptedException
  final boolean await(long time, TimeUnit unit) throws InterruptedException
  protected final boolean hasWaiters()
  protected final int getWaitQueueLength()
  protected final Collection<Thread> getWaitingThreads()
interface java.util.concurrent.locks.Condition
  abstract void await() throws InterruptedException
  abstract void awaitUninterruptibly()
  abstract long awaitNanos(long nanosTimeout) throws InterruptedException
  abstract boolean await(long time, TimeUnit unit) throws InterruptedException
  abstract boolean awaitUntil(Date deadline) throws InterruptedException
  abstract void signal()
  abstract void signalAll()
interface java.util.concurrent.locks.Lock
  abstract void lock()
  abstract void lockInterruptibly() throws InterruptedException
  abstract boolean tryLock()
  abstract boolean tryLock(long time, TimeUnit unit) throws InterruptedException
  abstract void unlock()
  abstract Condition newCondition()
class java.util.concurrent.locks.LockSupport
  static void setCurrentBlocker(Object blocker)
  static void unpark(Thread thread)
  static void park(Object blocker)
  static void parkNanos(Object blocker, long nanos)
  static void parkUntil(Object blocker, long deadline)
  static Object getBlocker(Thread t)
  static void park()
  static void parkNanos(long nanos)
  static void parkUntil(long deadline)
interface java.util.concurrent.locks.ReadWriteLock
  abstract Lock readLock()
  abstract Lock writeLock()
class java.util.concurrent.locks.ReentrantLock implements Lock, java.io.Serializable
  new()
  new(boolean fair)
  void lock()
  void lockInterruptibly() throws InterruptedException
  boolean tryLock()
  boolean tryLock(long timeout, TimeUnit unit) throws InterruptedException
  void unlock()
  Condition newCondition()
  int getHoldCount()
  boolean isHeldByCurrentThread()
  boolean isLocked()
  final boolean isFair()
  protected Thread getOwner()
  final boolean hasQueuedThreads()
  final boolean hasQueuedThread(Thread thread)
  final int getQueueLength()
  protected Collection<Thread> getQueuedThreads()
  boolean hasWaiters(Condition condition)
  int getWaitQueueLength(Condition condition)
  protected Collection<Thread> getWaitingThreads(Condition condition)
  String toString()
class java.util.concurrent.locks.ReentrantReadWriteLock implements ReadWriteLock, java.io.Serializable
  new()
  new(boolean fair)
  ReentrantReadWriteLock.WriteLock writeLock()
  ReentrantReadWriteLock.ReadLock readLock()
  final boolean isFair()
  protected Thread getOwner()
  int getReadLockCount()
  boolean isWriteLocked()
  boolean isWriteLockedByCurrentThread()
  int getWriteHoldCount()
  int getReadHoldCount()
  protected Collection<Thread> getQueuedWriterThreads()
  protected Collection<Thread> getQueuedReaderThreads()
  final boolean hasQueuedThreads()
  final boolean hasQueuedThread(Thread thread)
  final int getQueueLength()
  protected Collection<Thread> getQueuedThreads()
  boolean hasWaiters(Condition condition)
  int getWaitQueueLength(Condition condition)
  protected Collection<Thread> getWaitingThreads(Condition condition)
  String toString()
class java.util.concurrent.locks.ReentrantReadWriteLock.ReadLock implements Lock, java.io.Serializable
  protected new(ReentrantReadWriteLock lock)
  void lock()
  void lockInterruptibly() throws InterruptedException
  boolean tryLock()
  boolean tryLock(long timeout, TimeUnit unit) throws InterruptedException
  void unlock()
  Condition newCondition()
  String toString()
class java.util.concurrent.locks.ReentrantReadWriteLock.WriteLock implements Lock, java.io.Serializable
  protected new(ReentrantReadWriteLock lock)
  void lock()
  void lockInterruptibly() throws InterruptedException
  boolean tryLock()
  boolean tryLock(long timeout, TimeUnit unit) throws InterruptedException
  void unlock()
  Condition newCondition()
  String toString()
  boolean isHeldByCurrentThread()
  int getHoldCount()
class java.util.concurrent.locks.StampedLock implements java.io.Serializable
  new()
  long writeLock()
  long tryWriteLock()
  long tryWriteLock(long time, TimeUnit unit) throws InterruptedException
  long writeLockInterruptibly() throws InterruptedException
  long readLock()
  long tryReadLock()
  long tryReadLock(long time, TimeUnit unit) throws InterruptedException
  long readLockInterruptibly() throws InterruptedException
  long tryOptimisticRead()
  boolean validate(long stamp)
  void unlockWrite(long stamp)
  void unlockRead(long stamp)
  void unlock(long stamp)
  long tryConvertToWriteLock(long stamp)
  long tryConvertToReadLock(long stamp)
  long tryConvertToOptimisticRead(long stamp)
  boolean tryUnlockWrite()
  boolean tryUnlockRead()
  boolean isWriteLocked()
  boolean isReadLocked()
  static boolean isWriteLockStamp(long stamp)
  static boolean isReadLockStamp(long stamp)
  static boolean isLockStamp(long stamp)
  static boolean isOptimisticReadStamp(long stamp)
  int getReadLockCount()
  String toString()
  Lock asReadLock()
  Lock asWriteLock()
  ReadWriteLock asReadWriteLock()
interface java.util.function.BiConsumer<T, U>
  abstract void accept(T t, U u)
  default BiConsumer<T, U> andThen(BiConsumer<? super T, ? super U> after)
interface java.util.function.BiFunction<T, U, R>
  abstract R apply(T t, U u)
  default <V> BiFunction<T, U, V> andThen(Function<? super R, ? extends V> after)
interface java.util.function.BiPredicate<T, U>
  abstract boolean test(T t, U u)
  default BiPredicate<T, U> and(BiPredicate<? super T, ? super U> other)
  default BiPredicate<T, U> negate()
  default BiPredicate<T, U> or(BiPredicate<? super T, ? super U> other)
interface java.util.function.BinaryOperator<T> extends BiFunction<T, T, T>
  static <T> BinaryOperator<T> minBy(Comparator<? super T> comparator)
  static <T> BinaryOperator<T> maxBy(Comparator<? super T> comparator)
interface java.util.function.BooleanSupplier
  abstract boolean getAsBoolean()
interface java.util.function.Consumer<T>
  abstract void accept(T t)
  default Consumer<T> andThen(Consumer<? super T> after)
interface java.util.function.DoubleBinaryOperator
  abstract double applyAsDouble(double left, double right)
interface java.util.function.DoubleConsumer
  abstract void accept(double value)
  default DoubleConsumer andThen(DoubleConsumer after)
interface java.util.function.DoubleFunction<R>
  abstract R apply(double value)
interface java.util.function.DoublePredicate
  abstract boolean test(double value)
  default DoublePredicate and(DoublePredicate other)
  default DoublePredicate negate()
  default DoublePredicate or(DoublePredicate other)
interface java.util.function.DoubleSupplier
  abstract double getAsDouble()
interface java.util.function.DoubleToIntFunction
  abstract int applyAsInt(double value)
interface java.util.function.DoubleToLongFunction
  abstract long applyAsLong(double value)
interface java.util.function.DoubleUnaryOperator
  abstract double applyAsDouble(double operand)
  default DoubleUnaryOperator compose(DoubleUnaryOperator before)
  default DoubleUnaryOperator andThen(DoubleUnaryOperator after)
  static DoubleUnaryOperator identity()
interface java.util.function.Function<T, R>
  abstract R apply(T t)
  default <V> Function<V, R> compose(Function<? super V, ? extends T> before)
  default <V> Function<T, V> andThen(Function<? super R, ? extends V> after)
  static <T> Function<T, T> identity()
interface java.util.function.IntBinaryOperator
  abstract int applyAsInt(int left, int right)
interface java.util.function.IntConsumer
  abstract void accept(int value)
  default IntConsumer andThen(IntConsumer after)
interface java.util.function.IntFunction<R>
  abstract R apply(int value)
interface java.util.function.IntPredicate
  abstract boolean test(int value)
  default IntPredicate and(IntPredicate other)
  default IntPredicate negate()
  default IntPredicate or(IntPredicate other)
interface java.util.function.IntSupplier
  abstract int getAsInt()
interface java.util.function.IntToDoubleFunction
  abstract double applyAsDouble(int value)
interface java.util.function.IntToLongFunction
  abstract long applyAsLong(int value)
interface java.util.function.IntUnaryOperator
  abstract int applyAsInt(int operand)
  default IntUnaryOperator compose(IntUnaryOperator before)
  default IntUnaryOperator andThen(IntUnaryOperator after)
  static IntUnaryOperator identity()
interface java.util.function.LongBinaryOperator
  abstract long applyAsLong(long left, long right)
interface java.util.function.LongConsumer
  abstract void accept(long value)
  default LongConsumer andThen(LongConsumer after)
interface java.util.function.LongFunction<R>
  abstract R apply(long value)
interface java.util.function.LongPredicate
  abstract boolean test(long value)
  default LongPredicate and(LongPredicate other)
  default LongPredicate negate()
  default LongPredicate or(LongPredicate other)
interface java.util.function.LongSupplier
  abstract long getAsLong()
interface java.util.function.LongToDoubleFunction
  abstract double applyAsDouble(long value)
interface java.util.function.LongToIntFunction
  abstract int applyAsInt(long value)
interface java.util.function.LongUnaryOperator
  abstract long applyAsLong(long operand)
  default LongUnaryOperator compose(LongUnaryOperator before)
  default LongUnaryOperator andThen(LongUnaryOperator after)
  static LongUnaryOperator identity()
interface java.util.function.ObjDoubleConsumer<T>
  abstract void accept(T t, double value)
interface java.util.function.ObjIntConsumer<T>
  abstract void accept(T t, int value)
interface java.util.function.ObjLongConsumer<T>
  abstract void accept(T t, long value)
interface java.util.function.Predicate<T>
  abstract boolean test(T t)
  default Predicate<T> and(Predicate<? super T> other)
  default Predicate<T> negate()
  default Predicate<T> or(Predicate<? super T> other)
  static <T> Predicate<T> isEqual(Object targetRef)
  static <T> Predicate<T> not(Predicate<? super T> target)
interface java.util.function.Supplier<T>
  abstract T get()
interface java.util.function.ToDoubleBiFunction<T, U>
  abstract double applyAsDouble(T t, U u)
interface java.util.function.ToDoubleFunction<T>
  abstract double applyAsDouble(T value)
interface java.util.function.ToIntBiFunction<T, U>
  abstract int applyAsInt(T t, U u)
interface java.util.function.ToIntFunction<T>
  abstract int applyAsInt(T value)
interface java.util.function.ToLongBiFunction<T, U>
  abstract long applyAsLong(T t, U u)
interface java.util.function.ToLongFunction<T>
  abstract long applyAsLong(T value)
interface java.util.function.UnaryOperator<T> extends Function<T, T>
  static <T> UnaryOperator<T> identity()
interface java.util.random.RandomGenerator
  static RandomGenerator of(String name)
  static RandomGenerator getDefault()
  default boolean isDeprecated()
  default DoubleStream doubles()
  default DoubleStream doubles(double randomNumberOrigin, double randomNumberBound)
  default DoubleStream doubles(long streamSize)
  default DoubleStream doubles(long streamSize, double randomNumberOrigin, double randomNumberBound)
  default IntStream ints()
  default IntStream ints(int randomNumberOrigin, int randomNumberBound)
  default IntStream ints(long streamSize)
  default IntStream ints(long streamSize, int randomNumberOrigin, int randomNumberBound)
  default LongStream longs()
  default LongStream longs(long randomNumberOrigin, long randomNumberBound)
  default LongStream longs(long streamSize)
  default LongStream longs(long streamSize, long randomNumberOrigin, long randomNumberBound)
  default boolean nextBoolean()
  default void nextBytes(byte[] bytes)
  default float nextFloat()
  default float nextFloat(float bound)
  default float nextFloat(float origin, float bound)
  default double nextDouble()
  default double nextDouble(double bound)
  default double nextDouble(double origin, double bound)
  default int nextInt()
  default int nextInt(int bound)
  default int nextInt(int origin, int bound)
  abstract long nextLong()
  default long nextLong(long bound)
  default long nextLong(long origin, long bound)
  default double nextGaussian()
  default double nextGaussian(double mean, double stddev)
  default double nextExponential()
interface java.util.random.RandomGenerator.StreamableGenerator extends RandomGenerator
  static StreamableGenerator of(String name)
  abstract Stream<RandomGenerator> rngs()
  default Stream<RandomGenerator> rngs(long streamSize)
interface java.util.random.RandomGenerator.SplittableGenerator extends StreamableGenerator
  static SplittableGenerator of(String name)
  abstract SplittableGenerator split()
  abstract SplittableGenerator split(SplittableGenerator source)
  default Stream<SplittableGenerator> splits()
  abstract Stream<SplittableGenerator> splits(long streamSize)
  abstract Stream<SplittableGenerator> splits(SplittableGenerator source)
  abstract Stream<SplittableGenerator> splits(long streamSize, SplittableGenerator source)
  default Stream<RandomGenerator> rngs()
  default Stream<RandomGenerator> rngs(long streamSize)
interface java.util.random.RandomGenerator.JumpableGenerator extends StreamableGenerator
  static JumpableGenerator of(String name)
  abstract JumpableGenerator copy()
  abstract void jump()
  abstract double jumpDistance()
  default Stream<RandomGenerator> jumps()
  default Stream<RandomGenerator> jumps(long streamSize)
  default Stream<RandomGenerator> rngs()
  default Stream<RandomGenerator> rngs(long streamSize)
  default RandomGenerator copyAndJump()
interface java.util.random.RandomGenerator.LeapableGenerator extends JumpableGenerator
  static LeapableGenerator of(String name)
  abstract LeapableGenerator copy()
  abstract void leap()
  abstract double leapDistance()
  default Stream<JumpableGenerator> leaps()
  default Stream<JumpableGenerator> leaps(long streamSize)
  default JumpableGenerator copyAndLeap()
interface java.util.random.RandomGenerator.ArbitrarilyJumpableGenerator extends LeapableGenerator
  static ArbitrarilyJumpableGenerator of(String name)
  abstract ArbitrarilyJumpableGenerator copy()
  abstract void jumpPowerOfTwo(int logDistance)
  abstract void jump(double distance)
  default void jump()
  default Stream<ArbitrarilyJumpableGenerator> jumps(double distance)
  default Stream<ArbitrarilyJumpableGenerator> jumps(long streamSize, double distance)
  default void leap()
  default ArbitrarilyJumpableGenerator copyAndJump(double distance)
final class java.util.random.RandomGeneratorFactory<T extends RandomGenerator>
  static <T extends RandomGenerator> RandomGeneratorFactory<T> of(String name)
  static RandomGeneratorFactory<RandomGenerator> getDefault()
  static Stream<RandomGeneratorFactory<RandomGenerator>> all()
  String name()
  String group()
  int stateBits()
  int equidistribution()
  BigInteger period()
  boolean isStatistical()
  boolean isStochastic()
  boolean isHardware()
  boolean isArbitrarilyJumpable()
  boolean isJumpable()
  boolean isLeapable()
  boolean isSplittable()
  boolean isStreamable()
  boolean isDeprecated()
  T create()
  T create(long seed)
  T create(byte[] seed)
hidden final class java.util.regex.ASCII
hidden class java.util.regex.CharPredicates
  static CharPredicate forUnicodeProperty(String propName, boolean caseIns)
  static CharPredicate forPOSIXName(String propName, boolean caseIns)
hidden class java.util.regex.IntHashSet
  new()
  boolean contains(int i)
  void add(int i)
  void clear()
interface java.util.regex.MatchResult
  abstract int start()
  abstract int start(int group)
  default int start(String name)
  abstract int end()
  abstract int end(int group)
  default int end(String name)
  abstract String group()
  abstract String group(int group)
  default String group(String name)
  abstract int groupCount()
  default Map<String, Integer> namedGroups()
  default boolean hasMatch()
final class java.util.regex.Matcher implements MatchResult
  Pattern pattern()
  MatchResult toMatchResult()
  Matcher usePattern(Pattern newPattern)
  Matcher reset()
  Matcher reset(CharSequence input)
  int start()
  int start(int group)
  int start(String name)
  int end()
  int end(int group)
  int end(String name)
  String group()
  String group(int group)
  String group(String name)
  int groupCount()
  boolean matches()
  boolean find()
  boolean find(int start)
  boolean lookingAt()
  static String quoteReplacement(String s)
  Matcher appendReplacement(StringBuffer sb, String replacement)
  Matcher appendReplacement(StringBuilder sb, String replacement)
  StringBuffer appendTail(StringBuffer sb)
  StringBuilder appendTail(StringBuilder sb)
  String replaceAll(String replacement)
  String replaceAll(Function<MatchResult, String> replacer)
  Stream<MatchResult> results()
  String replaceFirst(String replacement)
  String replaceFirst(Function<MatchResult, String> replacer)
  Matcher region(int start, int end)
  int regionStart()
  int regionEnd()
  boolean hasTransparentBounds()
  Matcher useTransparentBounds(boolean b)
  boolean hasAnchoringBounds()
  Matcher useAnchoringBounds(boolean b)
  String toString()
  boolean hitEnd()
  boolean requireEnd()
  Map<String, Integer> namedGroups()
  boolean hasMatch()
final class java.util.regex.Pattern implements java.io.Serializable
  static final int UNIX_LINES = 0x01
  static final int CASE_INSENSITIVE = 0x02
  static final int COMMENTS = 0x04
  static final int MULTILINE = 0x08
  static final int LITERAL = 0x10
  static final int DOTALL = 0x20
  static final int UNICODE_CASE = 0x40
  static final int CANON_EQ = 0x80
  static final int UNICODE_CHARACTER_CLASS = 0x100
  static Pattern compile(String regex)
  static Pattern compile(String regex, int flags)
  String pattern()
  String toString()
  Matcher matcher(CharSequence input)
  int flags()
  static boolean matches(String regex, CharSequence input)
  String[] split(CharSequence input, int limit)
  String[] splitWithDelimiters(CharSequence input, int limit)
  String[] split(CharSequence input)
  static String quote(String s)
  Map<String, Integer> namedGroups()
  Predicate<String> asPredicate()
  Predicate<String> asMatchPredicate()
  Stream<String> splitAsStream(CharSequence input)
class java.util.regex.PatternSyntaxException extends IllegalArgumentException
  new(String desc, String regex, int index)
  int getIndex()
  String getDescription()
  String getPattern()
  String getMessage()
hidden class java.util.regex.PrintPattern
  static void main(String[] args)
hidden abstract class java.util.stream.AbstractPipeline<E_IN, E_OUT, S extends BaseStream<E_OUT, S>> extends PipelineHelper<E_OUT> implements BaseStream<E_OUT, S>
  protected final int sourceOrOpFlags
  final S sequential()
  final S parallel()
  void close()
  S onClose(Runnable closeHandler)
  Spliterator<E_OUT> spliterator()
  final boolean isParallel()
hidden abstract class java.util.stream.AbstractShortCircuitTask<P_IN, P_OUT, R, K extends AbstractShortCircuitTask<P_IN, P_OUT, R, K>> extends AbstractTask<P_IN, P_OUT, R, K>
  protected final AtomicReference<R> sharedResult
  protected boolean canceled
  protected new(PipelineHelper<P_OUT> helper, Spliterator<P_IN> spliterator)
  protected new(K parent, Spliterator<P_IN> spliterator)
  protected abstract R getEmptyResult()
  void compute()
  protected void shortCircuit(R result)
  protected void setLocalResult(R localResult)
  R getRawResult()
  R getLocalResult()
  protected void cancel()
  protected boolean taskCanceled()
  protected void cancelLaterNodes()
hidden abstract class java.util.stream.AbstractSpinedBuffer
  static final int MIN_CHUNK_POWER = 4
  static final int MIN_CHUNK_SIZE = 1 << MIN_CHUNK_POWER
  static final int MAX_CHUNK_POWER = 30
  static final int MIN_SPINE_SIZE = 8
  protected final int initialChunkPower
  protected int elementIndex
  protected int spineIndex
  protected long[] priorElementCount
  protected new()
  protected new(int initialCapacity)
  boolean isEmpty()
  long count()
  protected int chunkSize(int n)
  abstract void clear()
hidden abstract class java.util.stream.AbstractTask<P_IN, P_OUT, R, K extends AbstractTask<P_IN, P_OUT, R, K>> extends CountedCompleter<R>
  protected final PipelineHelper<P_OUT> helper
  protected Spliterator<P_IN> spliterator
  protected long targetSize
  protected K leftChild
  protected K rightChild
  protected new(PipelineHelper<P_OUT> helper, Spliterator<P_IN> spliterator)
  protected new(K parent, Spliterator<P_IN> spliterator)
  static int getLeafTarget()
  protected abstract K makeChild(Spliterator<P_IN> spliterator)
  protected abstract R doLeaf()
  static long suggestTargetSize(long sizeEstimate)
  protected final long getTargetSize(long sizeEstimate)
  R getRawResult()
  protected void setRawResult(R result)
  protected R getLocalResult()
  protected void setLocalResult(R localResult)
  protected boolean isLeaf()
  protected boolean isRoot()
  protected K getParent()
  void compute()
  void onCompletion(CountedCompleter<?> caller)
  protected boolean isLeftmostNode()
interface java.util.stream.BaseStream<T, S extends BaseStream<T, S>> extends AutoCloseable
  abstract Iterator<T> iterator()
  abstract Spliterator<T> spliterator()
  abstract boolean isParallel()
  abstract S sequential()
  abstract S parallel()
  abstract S unordered()
  abstract S onClose(Runnable closeHandler)
  abstract void close()
interface java.util.stream.Collector<T, A, R>
  abstract Supplier<A> supplier()
  abstract BiConsumer<A, T> accumulator()
  abstract BinaryOperator<A> combiner()
  abstract Function<A, R> finisher()
  abstract Set<Characteristics> characteristics()
  static <T, R> Collector<T, R, R> of(Supplier<R> supplier, BiConsumer<R, T> accumulator, BinaryOperator<R> combiner, Characteristics... characteristics)
  static <T, A, R> Collector<T, A, R> of(Supplier<A> supplier, BiConsumer<A, T> accumulator, BinaryOperator<A> combiner, Function<A, R> finisher, Characteristics... characteristics)
enum java.util.stream.Collector.Characteristics
  CONCURRENT
  UNORDERED
  IDENTITY_FINISH
final class java.util.stream.Collectors
  static <T, C extends Collection<T>> Collector<T, ?, C> toCollection(Supplier<C> collectionFactory)
  static <T> Collector<T, ?, List<T>> toList()
  static <T> Collector<T, ?, List<T>> toUnmodifiableList()
  static <T> Collector<T, ?, Set<T>> toSet()
  static <T> Collector<T, ?, Set<T>> toUnmodifiableSet()
  static Collector<CharSequence, ?, String> joining()
  static Collector<CharSequence, ?, String> joining(CharSequence delimiter)
  static Collector<CharSequence, ?, String> joining(CharSequence delimiter, CharSequence prefix, CharSequence suffix)
  static <T, U, A, R> Collector<T, ?, R> mapping(Function<? super T, ? extends U> mapper, Collector<? super U, A, R> downstream)
  static <T, U, A, R> Collector<T, ?, R> flatMapping(Function<? super T, ? extends Stream<? extends U>> mapper, Collector<? super U, A, R> downstream)
  static <T, A, R> Collector<T, ?, R> filtering(Predicate<? super T> predicate, Collector<? super T, A, R> downstream)
  static <T, A, R, RR> Collector<T, A, RR> collectingAndThen(Collector<T, A, R> downstream, Function<R, RR> finisher)
  static <T> Collector<T, ?, Long> counting()
  static <T> Collector<T, ?, Optional<T>> minBy(Comparator<? super T> comparator)
  static <T> Collector<T, ?, Optional<T>> maxBy(Comparator<? super T> comparator)
  static <T> Collector<T, ?, Integer> summingInt(ToIntFunction<? super T> mapper)
  static <T> Collector<T, ?, Long> summingLong(ToLongFunction<? super T> mapper)
  static <T> Collector<T, ?, Double> summingDouble(ToDoubleFunction<? super T> mapper)
  static <T> Collector<T, ?, Double> averagingInt(ToIntFunction<? super T> mapper)
  static <T> Collector<T, ?, Double> averagingLong(ToLongFunction<? super T> mapper)
  static <T> Collector<T, ?, Double> averagingDouble(ToDoubleFunction<? super T> mapper)
  static <T> Collector<T, ?, T> reducing(T identity, BinaryOperator<T> op)
  static <T> Collector<T, ?, Optional<T>> reducing(BinaryOperator<T> op)
  static <T, U> Collector<T, ?, U> reducing(U identity, Function<? super T, ? extends U> mapper, BinaryOperator<U> op)
  static <T, K> Collector<T, ?, Map<K, List<T>>> groupingBy(Function<? super T, ? extends K> classifier)
  static <T, K, A, D> Collector<T, ?, Map<K, D>> groupingBy(Function<? super T, ? extends K> classifier, Collector<? super T, A, D> downstream)
  static <T, K, D, A, M extends Map<K, D>> Collector<T, ?, M> groupingBy(Function<? super T, ? extends K> classifier, Supplier<M> mapFactory, Collector<? super T, A, D> downstream)
  static <T, K> Collector<T, ?, ConcurrentMap<K, List<T>>> groupingByConcurrent(Function<? super T, ? extends K> classifier)
  static <T, K, A, D> Collector<T, ?, ConcurrentMap<K, D>> groupingByConcurrent(Function<? super T, ? extends K> classifier, Collector<? super T, A, D> downstream)
  static <T, K, A, D, M extends ConcurrentMap<K, D>> Collector<T, ?, M> groupingByConcurrent(Function<? super T, ? extends K> classifier, Supplier<M> mapFactory, Collector<? super T, A, D> downstream)
  static <T> Collector<T, ?, Map<Boolean, List<T>>> partitioningBy(Predicate<? super T> predicate)
  static <T, D, A> Collector<T, ?, Map<Boolean, D>> partitioningBy(Predicate<? super T> predicate, Collector<? super T, A, D> downstream)
  static <T, K, U> Collector<T, ?, Map<K, U>> toMap(Function<? super T, ? extends K> keyMapper, Function<? super T, ? extends U> valueMapper)
  static <T, K, U> Collector<T, ?, Map<K, U>> toUnmodifiableMap(Function<? super T, ? extends K> keyMapper, Function<? super T, ? extends U> valueMapper)
  static <T, K, U> Collector<T, ?, Map<K, U>> toMap(Function<? super T, ? extends K> keyMapper, Function<? super T, ? extends U> valueMapper, BinaryOperator<U> mergeFunction)
  static <T, K, U> Collector<T, ?, Map<K, U>> toUnmodifiableMap(Function<? super T, ? extends K> keyMapper, Function<? super T, ? extends U> valueMapper, BinaryOperator<U> mergeFunction)
  static <T, K, U, M extends Map<K, U>> Collector<T, ?, M> toMap(Function<? super T, ? extends K> keyMapper, Function<? super T, ? extends U> valueMapper, BinaryOperator<U> mergeFunction, Supplier<M> mapFactory)
  static <T, K, U> Collector<T, ?, ConcurrentMap<K, U>> toConcurrentMap(Function<? super T, ? extends K> keyMapper, Function<? super T, ? extends U> valueMapper)
  static <T, K, U> Collector<T, ?, ConcurrentMap<K, U>> toConcurrentMap(Function<? super T, ? extends K> keyMapper, Function<? super T, ? extends U> valueMapper, BinaryOperator<U> mergeFunction)
  static <T, K, U, M extends ConcurrentMap<K, U>> Collector<T, ?, M> toConcurrentMap(Function<? super T, ? extends K> keyMapper, Function<? super T, ? extends U> valueMapper, BinaryOperator<U> mergeFunction, Supplier<M> mapFactory)
  static <T> Collector<T, ?, IntSummaryStatistics> summarizingInt(ToIntFunction<? super T> mapper)
  static <T> Collector<T, ?, LongSummaryStatistics> summarizingLong(ToLongFunction<? super T> mapper)
  static <T> Collector<T, ?, DoubleSummaryStatistics> summarizingDouble(ToDoubleFunction<? super T> mapper)
  static <T, R1, R2, R> Collector<T, ?, R> teeing(Collector<? super T, ?, R1> downstream1, Collector<? super T, ?, R2> downstream2, BiFunction<? super R1, ? super R2, R> merger)
hidden final class java.util.stream.DistinctOps
hidden abstract class java.util.stream.DoublePipeline<E_IN> extends AbstractPipeline<E_IN, Double, DoubleStream> implements DoubleStream
  final PrimitiveIterator.OfDouble iterator()
  final Spliterator.OfDouble spliterator()
  final Stream<Double> boxed()
  final DoubleStream map(DoubleUnaryOperator mapper)
  final <U> Stream<U> mapToObj(DoubleFunction<? extends U> mapper)
  final IntStream mapToInt(DoubleToIntFunction mapper)
  final LongStream mapToLong(DoubleToLongFunction mapper)
  final DoubleStream flatMap(DoubleFunction<? extends DoubleStream> mapper)
  final DoubleStream mapMulti(DoubleMapMultiConsumer mapper)
  DoubleStream unordered()
  final DoubleStream filter(DoublePredicate predicate)
  final DoubleStream peek(DoubleConsumer action)
  final DoubleStream limit(long maxSize)
  final DoubleStream skip(long n)
  final DoubleStream takeWhile(DoublePredicate predicate)
  final DoubleStream dropWhile(DoublePredicate predicate)
  final DoubleStream sorted()
  final DoubleStream distinct()
  void forEach(DoubleConsumer consumer)
  void forEachOrdered(DoubleConsumer consumer)
  final double sum()
  final OptionalDouble min()
  final OptionalDouble max()
  final OptionalDouble average()
  final long count()
  final DoubleSummaryStatistics summaryStatistics()
  final double reduce(double identity, DoubleBinaryOperator op)
  final OptionalDouble reduce(DoubleBinaryOperator op)
  final <R> R collect(Supplier<R> supplier, ObjDoubleConsumer<R> accumulator, BiConsumer<R, R> combiner)
  final boolean anyMatch(DoublePredicate predicate)
  final boolean allMatch(DoublePredicate predicate)
  final boolean noneMatch(DoublePredicate predicate)
  final OptionalDouble findFirst()
  final OptionalDouble findAny()
  final double[] toArray()
interface java.util.stream.DoubleStream extends BaseStream<Double, DoubleStream>
  abstract DoubleStream filter(DoublePredicate predicate)
  abstract DoubleStream map(DoubleUnaryOperator mapper)
  abstract <U> Stream<U> mapToObj(DoubleFunction<? extends U> mapper)
  abstract IntStream mapToInt(DoubleToIntFunction mapper)
  abstract LongStream mapToLong(DoubleToLongFunction mapper)
  abstract DoubleStream flatMap(DoubleFunction<? extends DoubleStream> mapper)
  default DoubleStream mapMulti(DoubleMapMultiConsumer mapper)
  abstract DoubleStream distinct()
  abstract DoubleStream sorted()
  abstract DoubleStream peek(DoubleConsumer action)
  abstract DoubleStream limit(long maxSize)
  abstract DoubleStream skip(long n)
  default DoubleStream takeWhile(DoublePredicate predicate)
  default DoubleStream dropWhile(DoublePredicate predicate)
  abstract void forEach(DoubleConsumer action)
  abstract void forEachOrdered(DoubleConsumer action)
  abstract double[] toArray()
  abstract double reduce(double identity, DoubleBinaryOperator op)
  abstract OptionalDouble reduce(DoubleBinaryOperator op)
  abstract <R> R collect(Supplier<R> supplier, ObjDoubleConsumer<R> accumulator, BiConsumer<R, R> combiner)
  abstract double sum()
  abstract OptionalDouble min()
  abstract OptionalDouble max()
  abstract long count()
  abstract OptionalDouble average()
  abstract DoubleSummaryStatistics summaryStatistics()
  abstract boolean anyMatch(DoublePredicate predicate)
  abstract boolean allMatch(DoublePredicate predicate)
  abstract boolean noneMatch(DoublePredicate predicate)
  abstract OptionalDouble findFirst()
  abstract OptionalDouble findAny()
  abstract Stream<Double> boxed()
  abstract DoubleStream sequential()
  abstract DoubleStream parallel()
  abstract PrimitiveIterator.OfDouble iterator()
  abstract Spliterator.OfDouble spliterator()
  static Builder builder()
  static DoubleStream empty()
  static DoubleStream of(double t)
  static DoubleStream of(double... values)
  static DoubleStream iterate(double seed, DoubleUnaryOperator f)
  static DoubleStream iterate(double seed, DoublePredicate hasNext, DoubleUnaryOperator next)
  static DoubleStream generate(DoubleSupplier s)
  static DoubleStream concat(DoubleStream a, DoubleStream b)
interface java.util.stream.DoubleStream.Builder extends DoubleConsumer
  abstract void accept(double t)
  default Builder add(double t)
  abstract DoubleStream build()
interface java.util.stream.DoubleStream.DoubleMapMultiConsumer
  abstract void accept(double value, DoubleConsumer dc)
hidden final class java.util.stream.FindOps
  static <T> TerminalOp<T, Optional<T>> makeRef(boolean mustFindFirst)
  static TerminalOp<Integer, OptionalInt> makeInt(boolean mustFindFirst)
  static TerminalOp<Long, OptionalLong> makeLong(boolean mustFindFirst)
  static TerminalOp<Double, OptionalDouble> makeDouble(boolean mustFindFirst)
hidden final class java.util.stream.ForEachOps
  static <T> TerminalOp<T, Void> makeRef(Consumer<? super T> action, boolean ordered)
  static TerminalOp<Integer, Void> makeInt(IntConsumer action, boolean ordered)
  static TerminalOp<Long, Void> makeLong(LongConsumer action, boolean ordered)
  static TerminalOp<Double, Void> makeDouble(DoubleConsumer action, boolean ordered)
hidden abstract class java.util.stream.IntPipeline<E_IN> extends AbstractPipeline<E_IN, Integer, IntStream> implements IntStream
  final PrimitiveIterator.OfInt iterator()
  final Spliterator.OfInt spliterator()
  final LongStream asLongStream()
  final DoubleStream asDoubleStream()
  final Stream<Integer> boxed()
  final IntStream map(IntUnaryOperator mapper)
  final <U> Stream<U> mapToObj(IntFunction<? extends U> mapper)
  final LongStream mapToLong(IntToLongFunction mapper)
  final DoubleStream mapToDouble(IntToDoubleFunction mapper)
  final IntStream flatMap(IntFunction<? extends IntStream> mapper)
  final IntStream mapMulti(IntMapMultiConsumer mapper)
  IntStream unordered()
  final IntStream filter(IntPredicate predicate)
  final IntStream peek(IntConsumer action)
  final IntStream limit(long maxSize)
  final IntStream skip(long n)
  final IntStream takeWhile(IntPredicate predicate)
  final IntStream dropWhile(IntPredicate predicate)
  final IntStream sorted()
  final IntStream distinct()
  void forEach(IntConsumer action)
  void forEachOrdered(IntConsumer action)
  final int sum()
  final OptionalInt min()
  final OptionalInt max()
  final long count()
  final OptionalDouble average()
  final IntSummaryStatistics summaryStatistics()
  final int reduce(int identity, IntBinaryOperator op)
  final OptionalInt reduce(IntBinaryOperator op)
  final <R> R collect(Supplier<R> supplier, ObjIntConsumer<R> accumulator, BiConsumer<R, R> combiner)
  final boolean anyMatch(IntPredicate predicate)
  final boolean allMatch(IntPredicate predicate)
  final boolean noneMatch(IntPredicate predicate)
  final OptionalInt findFirst()
  final OptionalInt findAny()
  final int[] toArray()
interface java.util.stream.IntStream extends BaseStream<Integer, IntStream>
  abstract IntStream filter(IntPredicate predicate)
  abstract IntStream map(IntUnaryOperator mapper)
  abstract <U> Stream<U> mapToObj(IntFunction<? extends U> mapper)
  abstract LongStream mapToLong(IntToLongFunction mapper)
  abstract DoubleStream mapToDouble(IntToDoubleFunction mapper)
  abstract IntStream flatMap(IntFunction<? extends IntStream> mapper)
  default IntStream mapMulti(IntMapMultiConsumer mapper)
  abstract IntStream distinct()
  abstract IntStream sorted()
  abstract IntStream peek(IntConsumer action)
  abstract IntStream limit(long maxSize)
  abstract IntStream skip(long n)
  default IntStream takeWhile(IntPredicate predicate)
  default IntStream dropWhile(IntPredicate predicate)
  abstract void forEach(IntConsumer action)
  abstract void forEachOrdered(IntConsumer action)
  abstract int[] toArray()
  abstract int reduce(int identity, IntBinaryOperator op)
  abstract OptionalInt reduce(IntBinaryOperator op)
  abstract <R> R collect(Supplier<R> supplier, ObjIntConsumer<R> accumulator, BiConsumer<R, R> combiner)
  abstract int sum()
  abstract OptionalInt min()
  abstract OptionalInt max()
  abstract long count()
  abstract OptionalDouble average()
  abstract IntSummaryStatistics summaryStatistics()
  abstract boolean anyMatch(IntPredicate predicate)
  abstract boolean allMatch(IntPredicate predicate)
  abstract boolean noneMatch(IntPredicate predicate)
  abstract OptionalInt findFirst()
  abstract OptionalInt findAny()
  abstract LongStream asLongStream()
  abstract DoubleStream asDoubleStream()
  abstract Stream<Integer> boxed()
  abstract IntStream sequential()
  abstract IntStream parallel()
  abstract PrimitiveIterator.OfInt iterator()
  abstract Spliterator.OfInt spliterator()
  static Builder builder()
  static IntStream empty()
  static IntStream of(int t)
  static IntStream of(int... values)
  static IntStream iterate(int seed, IntUnaryOperator f)
  static IntStream iterate(int seed, IntPredicate hasNext, IntUnaryOperator next)
  static IntStream generate(IntSupplier s)
  static IntStream range(int startInclusive, int endExclusive)
  static IntStream rangeClosed(int startInclusive, int endInclusive)
  static IntStream concat(IntStream a, IntStream b)
interface java.util.stream.IntStream.Builder extends IntConsumer
  abstract void accept(int t)
  default Builder add(int t)
  abstract IntStream build()
interface java.util.stream.IntStream.IntMapMultiConsumer
  abstract void accept(int value, IntConsumer ic)
hidden abstract class java.util.stream.LongPipeline<E_IN> extends AbstractPipeline<E_IN, Long, LongStream> implements LongStream
  final PrimitiveIterator.OfLong iterator()
  final Spliterator.OfLong spliterator()
  final DoubleStream asDoubleStream()
  final Stream<Long> boxed()
  final LongStream map(LongUnaryOperator mapper)
  final <U> Stream<U> mapToObj(LongFunction<? extends U> mapper)
  final IntStream mapToInt(LongToIntFunction mapper)
  final DoubleStream mapToDouble(LongToDoubleFunction mapper)
  final LongStream flatMap(LongFunction<? extends LongStream> mapper)
  final LongStream mapMulti(LongMapMultiConsumer mapper)
  LongStream unordered()
  final LongStream filter(LongPredicate predicate)
  final LongStream peek(LongConsumer action)
  final LongStream limit(long maxSize)
  final LongStream skip(long n)
  final LongStream takeWhile(LongPredicate predicate)
  final LongStream dropWhile(LongPredicate predicate)
  final LongStream sorted()
  final LongStream distinct()
  void forEach(LongConsumer action)
  void forEachOrdered(LongConsumer action)
  final long sum()
  final OptionalLong min()
  final OptionalLong max()
  final OptionalDouble average()
  final long count()
  final LongSummaryStatistics summaryStatistics()
  final long reduce(long identity, LongBinaryOperator op)
  final OptionalLong reduce(LongBinaryOperator op)
  final <R> R collect(Supplier<R> supplier, ObjLongConsumer<R> accumulator, BiConsumer<R, R> combiner)
  final boolean anyMatch(LongPredicate predicate)
  final boolean allMatch(LongPredicate predicate)
  final boolean noneMatch(LongPredicate predicate)
  final OptionalLong findFirst()
  final OptionalLong findAny()
  final long[] toArray()
interface java.util.stream.LongStream extends BaseStream<Long, LongStream>
  abstract LongStream filter(LongPredicate predicate)
  abstract LongStream map(LongUnaryOperator mapper)
  abstract <U> Stream<U> mapToObj(LongFunction<? extends U> mapper)
  abstract IntStream mapToInt(LongToIntFunction mapper)
  abstract DoubleStream mapToDouble(LongToDoubleFunction mapper)
  abstract LongStream flatMap(LongFunction<? extends LongStream> mapper)
  default LongStream mapMulti(LongMapMultiConsumer mapper)
  abstract LongStream distinct()
  abstract LongStream sorted()
  abstract LongStream peek(LongConsumer action)
  abstract LongStream limit(long maxSize)
  abstract LongStream skip(long n)
  default LongStream takeWhile(LongPredicate predicate)
  default LongStream dropWhile(LongPredicate predicate)
  abstract void forEach(LongConsumer action)
  abstract void forEachOrdered(LongConsumer action)
  abstract long[] toArray()
  abstract long reduce(long identity, LongBinaryOperator op)
  abstract OptionalLong reduce(LongBinaryOperator op)
  abstract <R> R collect(Supplier<R> supplier, ObjLongConsumer<R> accumulator, BiConsumer<R, R> combiner)
  abstract long sum()
  abstract OptionalLong min()
  abstract OptionalLong max()
  abstract long count()
  abstract OptionalDouble average()
  abstract LongSummaryStatistics summaryStatistics()
  abstract boolean anyMatch(LongPredicate predicate)
  abstract boolean allMatch(LongPredicate predicate)
  abstract boolean noneMatch(LongPredicate predicate)
  abstract OptionalLong findFirst()
  abstract OptionalLong findAny()
  abstract DoubleStream asDoubleStream()
  abstract Stream<Long> boxed()
  abstract LongStream sequential()
  abstract LongStream parallel()
  abstract PrimitiveIterator.OfLong iterator()
  abstract Spliterator.OfLong spliterator()
  static Builder builder()
  static LongStream empty()
  static LongStream of(long t)
  static LongStream of(long... values)
  static LongStream iterate(long seed, LongUnaryOperator f)
  static LongStream iterate(long seed, LongPredicate hasNext, LongUnaryOperator next)
  static LongStream generate(LongSupplier s)
  static LongStream range(long startInclusive, long endExclusive)
  static LongStream rangeClosed(long startInclusive, long endInclusive)
  static LongStream concat(LongStream a, LongStream b)
interface java.util.stream.LongStream.Builder extends LongConsumer
  abstract void accept(long t)
  default Builder add(long t)
  abstract LongStream build()
interface java.util.stream.LongStream.LongMapMultiConsumer
  abstract void accept(long value, LongConsumer lc)
hidden final class java.util.stream.MatchOps
  static <T> TerminalOp<T, Boolean> makeRef(Predicate<? super T> predicate, MatchKind matchKind)
  static TerminalOp<Integer, Boolean> makeInt(IntPredicate predicate, MatchKind matchKind)
  static TerminalOp<Long, Boolean> makeLong(LongPredicate predicate, MatchKind matchKind)
  static TerminalOp<Double, Boolean> makeDouble(DoublePredicate predicate, MatchKind matchKind)
hidden interface java.util.stream.Node<T>
  abstract Spliterator<T> spliterator()
  abstract void forEach(Consumer<? super T> consumer)
  default int getChildCount()
  default Node<T> getChild(int i)
  default Node<T> truncate(long from, long to, IntFunction<T[]> generator)
  abstract T[] asArray(IntFunction<T[]> generator)
  abstract void copyInto(T[] array, int offset)
  default StreamShape getShape()
  abstract long count()
hidden final class java.util.stream.Nodes
  static <P_IN, P_OUT> Node<P_OUT> collect(PipelineHelper<P_OUT> helper, Spliterator<P_IN> spliterator, boolean flattenTree, IntFunction<P_OUT[]> generator)
  static <P_IN> Node.OfInt collectInt(PipelineHelper<Integer> helper, Spliterator<P_IN> spliterator, boolean flattenTree)
  static <P_IN> Node.OfLong collectLong(PipelineHelper<Long> helper, Spliterator<P_IN> spliterator, boolean flattenTree)
  static <P_IN> Node.OfDouble collectDouble(PipelineHelper<Double> helper, Spliterator<P_IN> spliterator, boolean flattenTree)
  static <T> Node<T> flatten(Node<T> node, IntFunction<T[]> generator)
  static Node.OfInt flattenInt(Node.OfInt node)
  static Node.OfLong flattenLong(Node.OfLong node)
  static Node.OfDouble flattenDouble(Node.OfDouble node)
hidden abstract class java.util.stream.PipelineHelper<P_OUT>
hidden final class java.util.stream.ReduceOps
  static <T, U> TerminalOp<T, U> makeRef(U seed, BiFunction<U, ? super T, U> reducer, BinaryOperator<U> combiner)
  static <T> TerminalOp<T, Optional<T>> makeRef(BinaryOperator<T> operator)
  static <T, I> TerminalOp<T, I> makeRef(Collector<? super T, I, ?> collector)
  static <T, R> TerminalOp<T, R> makeRef(Supplier<R> seedFactory, BiConsumer<R, ? super T> accumulator, BiConsumer<R, R> reducer)
  static <T> TerminalOp<T, Long> makeRefCounting()
  static TerminalOp<Integer, Integer> makeInt(int identity, IntBinaryOperator operator)
  static TerminalOp<Integer, OptionalInt> makeInt(IntBinaryOperator operator)
  static <R> TerminalOp<Integer, R> makeInt(Supplier<R> supplier, ObjIntConsumer<R> accumulator, BinaryOperator<R> combiner)
  static TerminalOp<Integer, Long> makeIntCounting()
  static TerminalOp<Long, Long> makeLong(long identity, LongBinaryOperator operator)
  static TerminalOp<Long, OptionalLong> makeLong(LongBinaryOperator operator)
  static <R> TerminalOp<Long, R> makeLong(Supplier<R> supplier, ObjLongConsumer<R> accumulator, BinaryOperator<R> combiner)
  static TerminalOp<Long, Long> makeLongCounting()
  static TerminalOp<Double, Double> makeDouble(double identity, DoubleBinaryOperator operator)
  static TerminalOp<Double, OptionalDouble> makeDouble(DoubleBinaryOperator operator)
  static <R> TerminalOp<Double, R> makeDouble(Supplier<R> supplier, ObjDoubleConsumer<R> accumulator, BinaryOperator<R> combiner)
  static TerminalOp<Double, Long> makeDoubleCounting()
hidden abstract class java.util.stream.ReferencePipeline<P_IN, P_OUT> extends AbstractPipeline<P_IN, P_OUT, Stream<P_OUT>> implements Stream<P_OUT>
  final Iterator<P_OUT> iterator()
  Stream<P_OUT> unordered()
  final Stream<P_OUT> filter(Predicate<? super P_OUT> predicate)
  final <R> Stream<R> map(Function<? super P_OUT, ? extends R> mapper)
  final IntStream mapToInt(ToIntFunction<? super P_OUT> mapper)
  final LongStream mapToLong(ToLongFunction<? super P_OUT> mapper)
  final DoubleStream mapToDouble(ToDoubleFunction<? super P_OUT> mapper)
  final <R> Stream<R> flatMap(Function<? super P_OUT, ? extends Stream<? extends R>> mapper)
  final IntStream flatMapToInt(Function<? super P_OUT, ? extends IntStream> mapper)
  final DoubleStream flatMapToDouble(Function<? super P_OUT, ? extends DoubleStream> mapper)
  final LongStream flatMapToLong(Function<? super P_OUT, ? extends LongStream> mapper)
  final <R> Stream<R> mapMulti(BiConsumer<? super P_OUT, ? super Consumer<R>> mapper)
  final IntStream mapMultiToInt(BiConsumer<? super P_OUT, ? super IntConsumer> mapper)
  final LongStream mapMultiToLong(BiConsumer<? super P_OUT, ? super LongConsumer> mapper)
  final DoubleStream mapMultiToDouble(BiConsumer<? super P_OUT, ? super DoubleConsumer> mapper)
  final Stream<P_OUT> peek(Consumer<? super P_OUT> action)
  final Stream<P_OUT> distinct()
  final Stream<P_OUT> sorted()
  final Stream<P_OUT> sorted(Comparator<? super P_OUT> comparator)
  final Stream<P_OUT> limit(long maxSize)
  final Stream<P_OUT> skip(long n)
  final Stream<P_OUT> takeWhile(Predicate<? super P_OUT> predicate)
  final Stream<P_OUT> dropWhile(Predicate<? super P_OUT> predicate)
  void forEach(Consumer<? super P_OUT> action)
  void forEachOrdered(Consumer<? super P_OUT> action)
  final <A> A[] toArray(IntFunction<A[]> generator)
  final Object[] toArray()
  List<P_OUT> toList()
  final boolean anyMatch(Predicate<? super P_OUT> predicate)
  final boolean allMatch(Predicate<? super P_OUT> predicate)
  final boolean noneMatch(Predicate<? super P_OUT> predicate)
  final Optional<P_OUT> findFirst()
  final Optional<P_OUT> findAny()
  final P_OUT reduce(P_OUT identity, BinaryOperator<P_OUT> accumulator)
  final Optional<P_OUT> reduce(BinaryOperator<P_OUT> accumulator)
  final <R> R reduce(R identity, BiFunction<R, ? super P_OUT, R> accumulator, BinaryOperator<R> combiner)
  final <R, A> R collect(Collector<? super P_OUT, A, R> collector)
  final <R> R collect(Supplier<R> supplier, BiConsumer<R, ? super P_OUT> accumulator, BiConsumer<R, R> combiner)
  final Optional<P_OUT> max(Comparator<? super P_OUT> comparator)
  final Optional<P_OUT> min(Comparator<? super P_OUT> comparator)
  final long count()
hidden interface java.util.stream.Sink<T> extends Consumer<T>
  default void begin(long size)
  default void end()
  default boolean cancellationRequested()
  default void accept(int value)
  default void accept(long value)
  default void accept(double value)
hidden final class java.util.stream.SliceOps
  static <T> Stream<T> makeRef(AbstractPipeline<?, T, ?> upstream, long skip, long limit)
  static IntStream makeInt(AbstractPipeline<?, Integer, ?> upstream, long skip, long limit)
  static LongStream makeLong(AbstractPipeline<?, Long, ?> upstream, long skip, long limit)
  static DoubleStream makeDouble(AbstractPipeline<?, Double, ?> upstream, long skip, long limit)
hidden final class java.util.stream.SortedOps
hidden class java.util.stream.SpinedBuffer<E> extends AbstractSpinedBuffer implements Consumer<E>, Iterable<E>
  protected E[] curChunk
  protected E[][] spine
  protected long capacity()
  protected final void ensureCapacity(long targetSize)
  protected void increaseCapacity()
  E get(long index)
  void copyInto(E[] array, int offset)
  E[] asArray(IntFunction<E[]> arrayFactory)
  void clear()
  Iterator<E> iterator()
  void forEach(Consumer<? super E> consumer)
  void accept(E e)
  String toString()
  Spliterator<E> spliterator()
interface java.util.stream.Stream<T> extends BaseStream<T, Stream<T>>
  abstract Stream<T> filter(Predicate<? super T> predicate)
  abstract <R> Stream<R> map(Function<? super T, ? extends R> mapper)
  abstract IntStream mapToInt(ToIntFunction<? super T> mapper)
  abstract LongStream mapToLong(ToLongFunction<? super T> mapper)
  abstract DoubleStream mapToDouble(ToDoubleFunction<? super T> mapper)
  abstract <R> Stream<R> flatMap(Function<? super T, ? extends Stream<? extends R>> mapper)
  abstract IntStream flatMapToInt(Function<? super T, ? extends IntStream> mapper)
  abstract LongStream flatMapToLong(Function<? super T, ? extends LongStream> mapper)
  abstract DoubleStream flatMapToDouble(Function<? super T, ? extends DoubleStream> mapper)
  default <R> Stream<R> mapMulti(BiConsumer<? super T, ? super Consumer<R>> mapper)
  default IntStream mapMultiToInt(BiConsumer<? super T, ? super IntConsumer> mapper)
  default LongStream mapMultiToLong(BiConsumer<? super T, ? super LongConsumer> mapper)
  default DoubleStream mapMultiToDouble(BiConsumer<? super T, ? super DoubleConsumer> mapper)
  abstract Stream<T> distinct()
  abstract Stream<T> sorted()
  abstract Stream<T> sorted(Comparator<? super T> comparator)
  abstract Stream<T> peek(Consumer<? super T> action)
  abstract Stream<T> limit(long maxSize)
  abstract Stream<T> skip(long n)
  default Stream<T> takeWhile(Predicate<? super T> predicate)
  default Stream<T> dropWhile(Predicate<? super T> predicate)
  abstract void forEach(Consumer<? super T> action)
  abstract void forEachOrdered(Consumer<? super T> action)
  abstract Object[] toArray()
  abstract <A> A[] toArray(IntFunction<A[]> generator)
  abstract T reduce(T identity, BinaryOperator<T> accumulator)
  abstract Optional<T> reduce(BinaryOperator<T> accumulator)
  abstract <U> U reduce(U identity, BiFunction<U, ? super T, U> accumulator, BinaryOperator<U> combiner)
  abstract <R> R collect(Supplier<R> supplier, BiConsumer<R, ? super T> accumulator, BiConsumer<R, R> combiner)
  abstract <R, A> R collect(Collector<? super T, A, R> collector)
  default List<T> toList()
  abstract Optional<T> min(Comparator<? super T> comparator)
  abstract Optional<T> max(Comparator<? super T> comparator)
  abstract long count()
  abstract boolean anyMatch(Predicate<? super T> predicate)
  abstract boolean allMatch(Predicate<? super T> predicate)
  abstract boolean noneMatch(Predicate<? super T> predicate)
  abstract Optional<T> findFirst()
  abstract Optional<T> findAny()
  static <T> Builder<T> builder()
  static <T> Stream<T> empty()
  static <T> Stream<T> of(T t)
  static <T> Stream<T> ofNullable(T t)
  static <T> Stream<T> of(T... values)
  static <T> Stream<T> iterate(T seed, UnaryOperator<T> f)
  static <T> Stream<T> iterate(T seed, Predicate<? super T> hasNext, UnaryOperator<T> next)
  static <T> Stream<T> generate(Supplier<? extends T> s)
  static <T> Stream<T> concat(Stream<? extends T> a, Stream<? extends T> b)
interface java.util.stream.Stream.Builder<T> extends Consumer<T>
  abstract void accept(T t)
  default Builder<T> add(T t)
  abstract Stream<T> build()
hidden enum java.util.stream.StreamOpFlag
  DISTINCT
  SORTED
  ORDERED
  SIZED
  SHORT_CIRCUIT
  SIZE_ADJUSTING
hidden enum java.util.stream.StreamShape
  REFERENCE
  INT_VALUE
  LONG_VALUE
  DOUBLE_VALUE
hidden class java.util.stream.StreamSpliterators
final class java.util.stream.StreamSupport
  static <T> Stream<T> stream(Spliterator<T> spliterator, boolean parallel)
  static <T> Stream<T> stream(Supplier<? extends Spliterator<T>> supplier, int characteristics, boolean parallel)
  static IntStream intStream(Spliterator.OfInt spliterator, boolean parallel)
  static IntStream intStream(Supplier<? extends Spliterator.OfInt> supplier, int characteristics, boolean parallel)
  static LongStream longStream(Spliterator.OfLong spliterator, boolean parallel)
  static LongStream longStream(Supplier<? extends Spliterator.OfLong> supplier, int characteristics, boolean parallel)
  static DoubleStream doubleStream(Spliterator.OfDouble spliterator, boolean parallel)
  static DoubleStream doubleStream(Supplier<? extends Spliterator.OfDouble> supplier, int characteristics, boolean parallel)
hidden final class java.util.stream.Streams
hidden interface java.util.stream.TerminalOp<E_IN, R>
  default StreamShape inputShape()
  default int getOpFlags()
  default <P_IN> R evaluateParallel(PipelineHelper<E_IN> helper, Spliterator<P_IN> spliterator)
  abstract <P_IN> R evaluateSequential(PipelineHelper<E_IN> helper, Spliterator<P_IN> spliterator)
hidden interface java.util.stream.TerminalSink<T, R> extends Sink<T>, Supplier<R>
hidden final class java.util.stream.Tripwire
hidden final class java.util.stream.WhileOps
`;

/** The other public types of java.base, known by name only (completion, imports, checks). */
export const jdkNames: [
  string,
  'class' | 'abstractClass' | 'interface' | 'enum' | 'record' | 'annotation',
  1?,
][] = [
  ['java.lang.annotation.Annotation', 'interface'],
  ['java.lang.annotation.AnnotationFormatError', 'class'],
  ['java.lang.annotation.AnnotationTypeMismatchException', 'class'],
  ['java.lang.annotation.Documented', 'annotation'],
  ['java.lang.annotation.ElementType', 'enum'],
  ['java.lang.annotation.IncompleteAnnotationException', 'class'],
  ['java.lang.annotation.Inherited', 'annotation'],
  ['java.lang.annotation.Native', 'annotation'],
  ['java.lang.annotation.Repeatable', 'annotation'],
  ['java.lang.annotation.Retention', 'annotation'],
  ['java.lang.annotation.RetentionPolicy', 'enum'],
  ['java.lang.annotation.Target', 'annotation'],
  ['java.lang.constant.ClassDesc', 'interface'],
  ['java.lang.constant.Constable', 'interface'],
  ['java.lang.constant.ConstantDesc', 'interface'],
  ['java.lang.constant.ConstantDescs', 'class', 1],
  ['java.lang.constant.DirectMethodHandleDesc', 'interface'],
  ['java.lang.constant.DirectMethodHandleDesc.Kind', 'enum'],
  ['java.lang.constant.DynamicCallSiteDesc', 'class', 1],
  ['java.lang.constant.DynamicConstantDesc', 'abstractClass'],
  ['java.lang.constant.MethodHandleDesc', 'interface'],
  ['java.lang.constant.MethodTypeDesc', 'interface'],
  ['java.lang.constant.ModuleDesc', 'interface'],
  ['java.lang.constant.PackageDesc', 'interface'],
  ['java.lang.foreign.AddressLayout', 'interface'],
  ['java.lang.foreign.Arena', 'interface'],
  ['java.lang.foreign.FunctionDescriptor', 'interface'],
  ['java.lang.foreign.GroupLayout', 'interface'],
  ['java.lang.foreign.Linker', 'interface'],
  ['java.lang.foreign.Linker.Option', 'interface'],
  ['java.lang.foreign.MemoryLayout', 'interface'],
  ['java.lang.foreign.MemoryLayout.PathElement', 'interface'],
  ['java.lang.foreign.MemorySegment', 'interface'],
  ['java.lang.foreign.MemorySegment.Scope', 'interface'],
  ['java.lang.foreign.PaddingLayout', 'interface'],
  ['java.lang.foreign.SegmentAllocator', 'interface'],
  ['java.lang.foreign.SequenceLayout', 'interface'],
  ['java.lang.foreign.StructLayout', 'interface'],
  ['java.lang.foreign.SymbolLookup', 'interface'],
  ['java.lang.foreign.UnionLayout', 'interface'],
  ['java.lang.foreign.ValueLayout', 'interface'],
  ['java.lang.foreign.ValueLayout.OfBoolean', 'interface'],
  ['java.lang.foreign.ValueLayout.OfByte', 'interface'],
  ['java.lang.foreign.ValueLayout.OfChar', 'interface'],
  ['java.lang.foreign.ValueLayout.OfShort', 'interface'],
  ['java.lang.foreign.ValueLayout.OfInt', 'interface'],
  ['java.lang.foreign.ValueLayout.OfFloat', 'interface'],
  ['java.lang.foreign.ValueLayout.OfLong', 'interface'],
  ['java.lang.foreign.ValueLayout.OfDouble', 'interface'],
  ['java.lang.invoke.CallSite', 'abstractClass', 1],
  ['java.lang.invoke.ConstantBootstraps', 'class', 1],
  ['java.lang.invoke.ConstantCallSite', 'class'],
  ['java.lang.invoke.LambdaConversionException', 'class'],
  ['java.lang.invoke.LambdaMetafactory', 'class', 1],
  ['java.lang.invoke.MethodHandle', 'abstractClass', 1],
  ['java.lang.invoke.MethodHandleInfo', 'interface'],
  ['java.lang.invoke.MethodHandleProxies', 'class', 1],
  ['java.lang.invoke.MethodHandles', 'class', 1],
  ['java.lang.invoke.MethodHandles.Lookup', 'class', 1],
  ['java.lang.invoke.MethodHandles.Lookup.ClassOption', 'enum'],
  ['java.lang.invoke.MethodType', 'class', 1],
  ['java.lang.invoke.MutableCallSite', 'class'],
  ['java.lang.invoke.SerializedLambda', 'class'],
  ['java.lang.invoke.StringConcatException', 'class'],
  ['java.lang.invoke.StringConcatFactory', 'class', 1],
  ['java.lang.invoke.SwitchPoint', 'class'],
  ['java.lang.invoke.TypeDescriptor', 'interface'],
  ['java.lang.invoke.TypeDescriptor.OfField', 'interface'],
  ['java.lang.invoke.TypeDescriptor.OfMethod', 'interface'],
  ['java.lang.invoke.VarHandle', 'abstractClass', 1],
  ['java.lang.invoke.VarHandle.AccessMode', 'enum'],
  ['java.lang.invoke.VarHandle.VarHandleDesc', 'class', 1],
  ['java.lang.invoke.VolatileCallSite', 'class'],
  ['java.lang.invoke.WrongMethodTypeException', 'class'],
  ['java.lang.module.Configuration', 'class', 1],
  ['java.lang.module.FindException', 'class'],
  ['java.lang.module.InvalidModuleDescriptorException', 'class'],
  ['java.lang.module.ModuleDescriptor', 'class', 1],
  ['java.lang.module.ModuleDescriptor.Modifier', 'enum'],
  ['java.lang.module.ModuleDescriptor.Requires', 'class', 1],
  ['java.lang.module.ModuleDescriptor.Requires.Modifier', 'enum'],
  ['java.lang.module.ModuleDescriptor.Exports', 'class', 1],
  ['java.lang.module.ModuleDescriptor.Exports.Modifier', 'enum'],
  ['java.lang.module.ModuleDescriptor.Opens', 'class', 1],
  ['java.lang.module.ModuleDescriptor.Opens.Modifier', 'enum'],
  ['java.lang.module.ModuleDescriptor.Provides', 'class', 1],
  ['java.lang.module.ModuleDescriptor.Version', 'class', 1],
  ['java.lang.module.ModuleDescriptor.Builder', 'class', 1],
  ['java.lang.module.ModuleFinder', 'interface'],
  ['java.lang.module.ModuleReader', 'interface'],
  ['java.lang.module.ModuleReference', 'abstractClass'],
  ['java.lang.module.ResolutionException', 'class'],
  ['java.lang.module.ResolvedModule', 'class', 1],
  ['java.lang.ref.Cleaner', 'class', 1],
  ['java.lang.ref.Cleaner.Cleanable', 'interface'],
  ['java.lang.ref.PhantomReference', 'class'],
  ['java.lang.ref.Reference', 'abstractClass', 1],
  ['java.lang.ref.ReferenceQueue', 'class'],
  ['java.lang.ref.SoftReference', 'class'],
  ['java.lang.ref.WeakReference', 'class'],
  ['java.lang.reflect.AccessFlag', 'enum'],
  ['java.lang.reflect.AccessFlag.Location', 'enum'],
  ['java.lang.reflect.AccessibleObject', 'class'],
  ['java.lang.reflect.AnnotatedArrayType', 'interface'],
  ['java.lang.reflect.AnnotatedElement', 'interface'],
  ['java.lang.reflect.AnnotatedParameterizedType', 'interface'],
  ['java.lang.reflect.AnnotatedType', 'interface'],
  ['java.lang.reflect.AnnotatedTypeVariable', 'interface'],
  ['java.lang.reflect.AnnotatedWildcardType', 'interface'],
  ['java.lang.reflect.Array', 'class', 1],
  ['java.lang.reflect.ClassFileFormatVersion', 'enum'],
  ['java.lang.reflect.Constructor', 'class', 1],
  ['java.lang.reflect.Executable', 'abstractClass', 1],
  ['java.lang.reflect.Field', 'class', 1],
  ['java.lang.reflect.GenericArrayType', 'interface'],
  ['java.lang.reflect.GenericDeclaration', 'interface'],
  ['java.lang.reflect.GenericSignatureFormatError', 'class'],
  ['java.lang.reflect.InaccessibleObjectException', 'class'],
  ['java.lang.reflect.InvocationHandler', 'interface'],
  ['java.lang.reflect.InvocationTargetException', 'class'],
  ['java.lang.reflect.MalformedParameterizedTypeException', 'class'],
  ['java.lang.reflect.MalformedParametersException', 'class'],
  ['java.lang.reflect.Member', 'interface'],
  ['java.lang.reflect.Method', 'class', 1],
  ['java.lang.reflect.Modifier', 'class', 1],
  ['java.lang.reflect.Parameter', 'class', 1],
  ['java.lang.reflect.ParameterizedType', 'interface'],
  ['java.lang.reflect.Proxy', 'class'],
  ['java.lang.reflect.RecordComponent', 'class', 1],
  ['java.lang.reflect.ReflectPermission', 'class'],
  ['java.lang.reflect.Type', 'interface'],
  ['java.lang.reflect.TypeVariable', 'interface'],
  ['java.lang.reflect.UndeclaredThrowableException', 'class'],
  ['java.lang.reflect.WildcardType', 'interface'],
  ['java.lang.runtime.ObjectMethods', 'class', 1],
  ['java.lang.runtime.SwitchBootstraps', 'class', 1],
  ['java.lang.runtime.TemplateRuntime', 'class', 1],
  ['java.net.Authenticator', 'abstractClass'],
  ['java.net.Authenticator.RequestorType', 'enum'],
  ['java.net.BindException', 'class'],
  ['java.net.CacheRequest', 'abstractClass'],
  ['java.net.CacheResponse', 'abstractClass'],
  ['java.net.ConnectException', 'class'],
  ['java.net.ContentHandler', 'abstractClass'],
  ['java.net.ContentHandlerFactory', 'interface'],
  ['java.net.CookieHandler', 'abstractClass'],
  ['java.net.CookieManager', 'class'],
  ['java.net.CookiePolicy', 'interface'],
  ['java.net.CookieStore', 'interface'],
  ['java.net.DatagramPacket', 'class'],
  ['java.net.DatagramSocket', 'class'],
  ['java.net.DatagramSocketImpl', 'abstractClass'],
  ['java.net.DatagramSocketImplFactory', 'interface'],
  ['java.net.FileNameMap', 'interface'],
  ['java.net.HttpCookie', 'class'],
  ['java.net.HttpRetryException', 'class'],
  ['java.net.HttpURLConnection', 'abstractClass'],
  ['java.net.IDN', 'class', 1],
  ['java.net.Inet4Address', 'class', 1],
  ['java.net.Inet6Address', 'class', 1],
  ['java.net.InetAddress', 'class', 1],
  ['java.net.InetSocketAddress', 'class'],
  ['java.net.InterfaceAddress', 'class', 1],
  ['java.net.JarURLConnection', 'abstractClass'],
  ['java.net.MalformedURLException', 'class'],
  ['java.net.MulticastSocket', 'class'],
  ['java.net.NetPermission', 'class'],
  ['java.net.NetworkInterface', 'class', 1],
  ['java.net.NoRouteToHostException', 'class'],
  ['java.net.PasswordAuthentication', 'class'],
  ['java.net.PortUnreachableException', 'class'],
  ['java.net.ProtocolException', 'class'],
  ['java.net.ProtocolFamily', 'interface'],
  ['java.net.Proxy', 'class'],
  ['java.net.Proxy.Type', 'enum'],
  ['java.net.ProxySelector', 'abstractClass'],
  ['java.net.ResponseCache', 'abstractClass'],
  ['java.net.SecureCacheResponse', 'abstractClass'],
  ['java.net.ServerSocket', 'class'],
  ['java.net.Socket', 'class'],
  ['java.net.SocketAddress', 'abstractClass'],
  ['java.net.SocketException', 'class'],
  ['java.net.SocketImpl', 'abstractClass'],
  ['java.net.SocketImplFactory', 'interface'],
  ['java.net.SocketOption', 'interface'],
  ['java.net.SocketOptions', 'interface'],
  ['java.net.SocketPermission', 'class'],
  ['java.net.SocketTimeoutException', 'class'],
  ['java.net.StandardProtocolFamily', 'enum'],
  ['java.net.StandardSocketOptions', 'class', 1],
  ['java.net.URI', 'class'],
  ['java.net.URISyntaxException', 'class'],
  ['java.net.URL', 'class'],
  ['java.net.URLClassLoader', 'class'],
  ['java.net.URLConnection', 'abstractClass'],
  ['java.net.URLDecoder', 'class', 1],
  ['java.net.URLEncoder', 'class', 1],
  ['java.net.URLPermission', 'class'],
  ['java.net.URLStreamHandler', 'abstractClass'],
  ['java.net.URLStreamHandlerFactory', 'interface'],
  ['java.net.UnixDomainSocketAddress', 'class', 1],
  ['java.net.UnknownHostException', 'class'],
  ['java.net.UnknownServiceException', 'class'],
  ['java.net.spi.InetAddressResolver', 'interface'],
  ['java.net.spi.InetAddressResolver.LookupPolicy', 'class', 1],
  ['java.net.spi.InetAddressResolverProvider', 'abstractClass'],
  ['java.net.spi.InetAddressResolverProvider.Configuration', 'interface'],
  ['java.net.spi.URLStreamHandlerProvider', 'abstractClass'],
  ['java.nio.Buffer', 'abstractClass', 1],
  ['java.nio.BufferOverflowException', 'class'],
  ['java.nio.BufferUnderflowException', 'class'],
  ['java.nio.ByteBuffer', 'abstractClass', 1],
  ['java.nio.ByteOrder', 'class', 1],
  ['java.nio.CharBuffer', 'abstractClass', 1],
  ['java.nio.DoubleBuffer', 'abstractClass', 1],
  ['java.nio.FloatBuffer', 'abstractClass', 1],
  ['java.nio.IntBuffer', 'abstractClass', 1],
  ['java.nio.InvalidMarkException', 'class'],
  ['java.nio.LongBuffer', 'abstractClass', 1],
  ['java.nio.MappedByteBuffer', 'abstractClass', 1],
  ['java.nio.ReadOnlyBufferException', 'class'],
  ['java.nio.ShortBuffer', 'abstractClass', 1],
  ['java.nio.channels.AcceptPendingException', 'class'],
  ['java.nio.channels.AlreadyBoundException', 'class'],
  ['java.nio.channels.AlreadyConnectedException', 'class'],
  ['java.nio.channels.AsynchronousByteChannel', 'interface'],
  ['java.nio.channels.AsynchronousChannel', 'interface'],
  ['java.nio.channels.AsynchronousChannelGroup', 'abstractClass'],
  ['java.nio.channels.AsynchronousCloseException', 'class'],
  ['java.nio.channels.AsynchronousFileChannel', 'abstractClass'],
  ['java.nio.channels.AsynchronousServerSocketChannel', 'abstractClass'],
  ['java.nio.channels.AsynchronousSocketChannel', 'abstractClass'],
  ['java.nio.channels.ByteChannel', 'interface'],
  ['java.nio.channels.CancelledKeyException', 'class'],
  ['java.nio.channels.Channel', 'interface'],
  ['java.nio.channels.Channels', 'class', 1],
  ['java.nio.channels.ClosedByInterruptException', 'class'],
  ['java.nio.channels.ClosedChannelException', 'class'],
  ['java.nio.channels.ClosedSelectorException', 'class'],
  ['java.nio.channels.CompletionHandler', 'interface'],
  ['java.nio.channels.ConnectionPendingException', 'class'],
  ['java.nio.channels.DatagramChannel', 'abstractClass'],
  ['java.nio.channels.FileChannel', 'abstractClass'],
  ['java.nio.channels.FileChannel.MapMode', 'class', 1],
  ['java.nio.channels.FileLock', 'abstractClass'],
  ['java.nio.channels.FileLockInterruptionException', 'class'],
  ['java.nio.channels.GatheringByteChannel', 'interface'],
  ['java.nio.channels.IllegalBlockingModeException', 'class'],
  ['java.nio.channels.IllegalChannelGroupException', 'class'],
  ['java.nio.channels.IllegalSelectorException', 'class'],
  ['java.nio.channels.InterruptedByTimeoutException', 'class'],
  ['java.nio.channels.InterruptibleChannel', 'interface'],
  ['java.nio.channels.MembershipKey', 'abstractClass'],
  ['java.nio.channels.MulticastChannel', 'interface'],
  ['java.nio.channels.NetworkChannel', 'interface'],
  ['java.nio.channels.NoConnectionPendingException', 'class'],
  ['java.nio.channels.NonReadableChannelException', 'class'],
  ['java.nio.channels.NonWritableChannelException', 'class'],
  ['java.nio.channels.NotYetBoundException', 'class'],
  ['java.nio.channels.NotYetConnectedException', 'class'],
  ['java.nio.channels.OverlappingFileLockException', 'class'],
  ['java.nio.channels.Pipe', 'abstractClass'],
  ['java.nio.channels.Pipe.SourceChannel', 'abstractClass'],
  ['java.nio.channels.Pipe.SinkChannel', 'abstractClass'],
  ['java.nio.channels.ReadPendingException', 'class'],
  ['java.nio.channels.ReadableByteChannel', 'interface'],
  ['java.nio.channels.ScatteringByteChannel', 'interface'],
  ['java.nio.channels.SeekableByteChannel', 'interface'],
  ['java.nio.channels.SelectableChannel', 'abstractClass'],
  ['java.nio.channels.SelectionKey', 'abstractClass'],
  ['java.nio.channels.Selector', 'abstractClass'],
  ['java.nio.channels.ServerSocketChannel', 'abstractClass'],
  ['java.nio.channels.ShutdownChannelGroupException', 'class'],
  ['java.nio.channels.SocketChannel', 'abstractClass'],
  ['java.nio.channels.UnresolvedAddressException', 'class'],
  ['java.nio.channels.UnsupportedAddressTypeException', 'class'],
  ['java.nio.channels.WritableByteChannel', 'interface'],
  ['java.nio.channels.WritePendingException', 'class'],
  ['java.nio.channels.spi.AbstractInterruptibleChannel', 'abstractClass'],
  ['java.nio.channels.spi.AbstractSelectableChannel', 'abstractClass'],
  ['java.nio.channels.spi.AbstractSelectionKey', 'abstractClass'],
  ['java.nio.channels.spi.AbstractSelector', 'abstractClass'],
  ['java.nio.channels.spi.AsynchronousChannelProvider', 'abstractClass'],
  ['java.nio.channels.spi.SelectorProvider', 'abstractClass'],
  ['java.nio.charset.spi.CharsetProvider', 'abstractClass'],
  ['java.nio.file.attribute.AclEntry', 'class', 1],
  ['java.nio.file.attribute.AclEntry.Builder', 'class', 1],
  ['java.nio.file.attribute.AclEntryFlag', 'enum'],
  ['java.nio.file.attribute.AclEntryPermission', 'enum'],
  ['java.nio.file.attribute.AclEntryType', 'enum'],
  ['java.nio.file.attribute.AclFileAttributeView', 'interface'],
  ['java.nio.file.attribute.AttributeView', 'interface'],
  ['java.nio.file.attribute.BasicFileAttributeView', 'interface'],
  ['java.nio.file.attribute.BasicFileAttributes', 'interface'],
  ['java.nio.file.attribute.DosFileAttributeView', 'interface'],
  ['java.nio.file.attribute.DosFileAttributes', 'interface'],
  ['java.nio.file.attribute.FileAttribute', 'interface'],
  ['java.nio.file.attribute.FileAttributeView', 'interface'],
  ['java.nio.file.attribute.FileOwnerAttributeView', 'interface'],
  ['java.nio.file.attribute.FileStoreAttributeView', 'interface'],
  ['java.nio.file.attribute.FileTime', 'class', 1],
  ['java.nio.file.attribute.GroupPrincipal', 'interface'],
  ['java.nio.file.attribute.PosixFileAttributeView', 'interface'],
  ['java.nio.file.attribute.PosixFileAttributes', 'interface'],
  ['java.nio.file.attribute.PosixFilePermission', 'enum'],
  ['java.nio.file.attribute.PosixFilePermissions', 'class', 1],
  ['java.nio.file.attribute.UserDefinedFileAttributeView', 'interface'],
  ['java.nio.file.attribute.UserPrincipal', 'interface'],
  ['java.nio.file.attribute.UserPrincipalLookupService', 'abstractClass'],
  ['java.nio.file.attribute.UserPrincipalNotFoundException', 'class'],
  ['java.nio.file.spi.FileSystemProvider', 'abstractClass'],
  ['java.nio.file.spi.FileTypeDetector', 'abstractClass'],
  ['java.security.AccessControlContext', 'class'],
  ['java.security.AccessControlException', 'class'],
  ['java.security.AccessController', 'class', 1],
  ['java.security.AlgorithmConstraints', 'interface'],
  ['java.security.AlgorithmParameterGenerator', 'class'],
  ['java.security.AlgorithmParameterGeneratorSpi', 'abstractClass'],
  ['java.security.AlgorithmParameters', 'class'],
  ['java.security.AlgorithmParametersSpi', 'abstractClass'],
  ['java.security.AllPermission', 'class'],
  ['java.security.AuthProvider', 'abstractClass'],
  ['java.security.BasicPermission', 'abstractClass'],
  ['java.security.Certificate', 'interface'],
  ['java.security.CodeSigner', 'class'],
  ['java.security.CodeSource', 'class'],
  ['java.security.CryptoPrimitive', 'enum'],
  ['java.security.DigestException', 'class'],
  ['java.security.DigestInputStream', 'class'],
  ['java.security.DigestOutputStream', 'class'],
  ['java.security.DomainCombiner', 'interface'],
  ['java.security.DomainLoadStoreParameter', 'class'],
  ['java.security.DrbgParameters', 'class', 1],
  ['java.security.DrbgParameters.Capability', 'enum'],
  ['java.security.DrbgParameters.Instantiation', 'class', 1],
  ['java.security.DrbgParameters.NextBytes', 'class', 1],
  ['java.security.DrbgParameters.Reseed', 'class', 1],
  ['java.security.GeneralSecurityException', 'class'],
  ['java.security.Guard', 'interface'],
  ['java.security.GuardedObject', 'class'],
  ['java.security.Identity', 'abstractClass'],
  ['java.security.IdentityScope', 'abstractClass'],
  ['java.security.InvalidAlgorithmParameterException', 'class'],
  ['java.security.InvalidKeyException', 'class'],
  ['java.security.InvalidParameterException', 'class'],
  ['java.security.Key', 'interface'],
  ['java.security.KeyException', 'class'],
  ['java.security.KeyFactory', 'class'],
  ['java.security.KeyFactorySpi', 'abstractClass'],
  ['java.security.KeyManagementException', 'class'],
  ['java.security.KeyPair', 'class'],
  ['java.security.KeyPairGenerator', 'abstractClass'],
  ['java.security.KeyPairGeneratorSpi', 'abstractClass'],
  ['java.security.KeyRep', 'class'],
  ['java.security.KeyRep.Type', 'enum'],
  ['java.security.KeyStore', 'class'],
  ['java.security.KeyStore.LoadStoreParameter', 'interface'],
  ['java.security.KeyStore.ProtectionParameter', 'interface'],
  ['java.security.KeyStore.PasswordProtection', 'class'],
  ['java.security.KeyStore.CallbackHandlerProtection', 'class'],
  ['java.security.KeyStore.Entry', 'interface'],
  ['java.security.KeyStore.Entry.Attribute', 'interface'],
  ['java.security.KeyStore.PrivateKeyEntry', 'class'],
  ['java.security.KeyStore.SecretKeyEntry', 'class'],
  ['java.security.KeyStore.TrustedCertificateEntry', 'class'],
  ['java.security.KeyStore.Builder', 'abstractClass'],
  ['java.security.KeyStoreException', 'class'],
  ['java.security.KeyStoreSpi', 'abstractClass'],
  ['java.security.MessageDigest', 'abstractClass'],
  ['java.security.MessageDigestSpi', 'abstractClass'],
  ['java.security.NoSuchAlgorithmException', 'class'],
  ['java.security.NoSuchProviderException', 'class'],
  ['java.security.PKCS12Attribute', 'class'],
  ['java.security.Permission', 'abstractClass'],
  ['java.security.PermissionCollection', 'abstractClass'],
  ['java.security.Permissions', 'class'],
  ['java.security.Policy', 'abstractClass'],
  ['java.security.Policy.Parameters', 'interface'],
  ['java.security.PolicySpi', 'abstractClass'],
  ['java.security.Principal', 'interface'],
  ['java.security.PrivateKey', 'interface'],
  ['java.security.PrivilegedAction', 'interface'],
  ['java.security.PrivilegedActionException', 'class'],
  ['java.security.PrivilegedExceptionAction', 'interface'],
  ['java.security.ProtectionDomain', 'class'],
  ['java.security.Provider', 'abstractClass'],
  ['java.security.Provider.Service', 'class'],
  ['java.security.ProviderException', 'class'],
  ['java.security.PublicKey', 'interface'],
  ['java.security.SecureClassLoader', 'class'],
  ['java.security.SecureRandom', 'class'],
  ['java.security.SecureRandomParameters', 'interface'],
  ['java.security.SecureRandomSpi', 'abstractClass'],
  ['java.security.Security', 'class', 1],
  ['java.security.SecurityPermission', 'class'],
  ['java.security.Signature', 'abstractClass'],
  ['java.security.SignatureException', 'class'],
  ['java.security.SignatureSpi', 'abstractClass'],
  ['java.security.SignedObject', 'class'],
  ['java.security.Signer', 'abstractClass'],
  ['java.security.Timestamp', 'class'],
  ['java.security.URIParameter', 'class'],
  ['java.security.UnrecoverableEntryException', 'class'],
  ['java.security.UnrecoverableKeyException', 'class'],
  ['java.security.UnresolvedPermission', 'class'],
  ['java.security.cert.CRL', 'abstractClass'],
  ['java.security.cert.CRLException', 'class'],
  ['java.security.cert.CRLReason', 'enum'],
  ['java.security.cert.CRLSelector', 'interface'],
  ['java.security.cert.CertPath', 'abstractClass'],
  ['java.security.cert.CertPathBuilder', 'class'],
  ['java.security.cert.CertPathBuilderException', 'class'],
  ['java.security.cert.CertPathBuilderResult', 'interface'],
  ['java.security.cert.CertPathBuilderSpi', 'abstractClass'],
  ['java.security.cert.CertPathChecker', 'interface'],
  ['java.security.cert.CertPathParameters', 'interface'],
  ['java.security.cert.CertPathValidator', 'class'],
  ['java.security.cert.CertPathValidatorException', 'class'],
  ['java.security.cert.CertPathValidatorException.Reason', 'interface'],
  ['java.security.cert.CertPathValidatorException.BasicReason', 'enum'],
  ['java.security.cert.CertPathValidatorResult', 'interface'],
  ['java.security.cert.CertPathValidatorSpi', 'abstractClass'],
  ['java.security.cert.CertSelector', 'interface'],
  ['java.security.cert.CertStore', 'class'],
  ['java.security.cert.CertStoreException', 'class'],
  ['java.security.cert.CertStoreParameters', 'interface'],
  ['java.security.cert.CertStoreSpi', 'abstractClass'],
  ['java.security.cert.Certificate', 'abstractClass'],
  ['java.security.cert.CertificateEncodingException', 'class'],
  ['java.security.cert.CertificateException', 'class'],
  ['java.security.cert.CertificateExpiredException', 'class'],
  ['java.security.cert.CertificateFactory', 'class'],
  ['java.security.cert.CertificateFactorySpi', 'abstractClass'],
  ['java.security.cert.CertificateNotYetValidException', 'class'],
  ['java.security.cert.CertificateParsingException', 'class'],
  ['java.security.cert.CertificateRevokedException', 'class'],
  ['java.security.cert.CollectionCertStoreParameters', 'class'],
  ['java.security.cert.Extension', 'interface'],
  ['java.security.cert.LDAPCertStoreParameters', 'class'],
  ['java.security.cert.PKIXBuilderParameters', 'class'],
  ['java.security.cert.PKIXCertPathBuilderResult', 'class'],
  ['java.security.cert.PKIXCertPathChecker', 'abstractClass'],
  ['java.security.cert.PKIXCertPathValidatorResult', 'class'],
  ['java.security.cert.PKIXParameters', 'class'],
  ['java.security.cert.PKIXReason', 'enum'],
  ['java.security.cert.PKIXRevocationChecker', 'abstractClass'],
  ['java.security.cert.PKIXRevocationChecker.Option', 'enum'],
  ['java.security.cert.PolicyNode', 'interface'],
  ['java.security.cert.PolicyQualifierInfo', 'class'],
  ['java.security.cert.TrustAnchor', 'class'],
  ['java.security.cert.URICertStoreParameters', 'class'],
  ['java.security.cert.X509CRL', 'abstractClass'],
  ['java.security.cert.X509CRLEntry', 'abstractClass'],
  ['java.security.cert.X509CRLSelector', 'class'],
  ['java.security.cert.X509CertSelector', 'class'],
  ['java.security.cert.X509Certificate', 'abstractClass'],
  ['java.security.cert.X509Extension', 'interface'],
  ['java.security.interfaces.DSAKey', 'interface'],
  ['java.security.interfaces.DSAKeyPairGenerator', 'interface'],
  ['java.security.interfaces.DSAParams', 'interface'],
  ['java.security.interfaces.DSAPrivateKey', 'interface'],
  ['java.security.interfaces.DSAPublicKey', 'interface'],
  ['java.security.interfaces.ECKey', 'interface'],
  ['java.security.interfaces.ECPrivateKey', 'interface'],
  ['java.security.interfaces.ECPublicKey', 'interface'],
  ['java.security.interfaces.EdECKey', 'interface'],
  ['java.security.interfaces.EdECPrivateKey', 'interface'],
  ['java.security.interfaces.EdECPublicKey', 'interface'],
  ['java.security.interfaces.RSAKey', 'interface'],
  ['java.security.interfaces.RSAMultiPrimePrivateCrtKey', 'interface'],
  ['java.security.interfaces.RSAPrivateCrtKey', 'interface'],
  ['java.security.interfaces.RSAPrivateKey', 'interface'],
  ['java.security.interfaces.RSAPublicKey', 'interface'],
  ['java.security.interfaces.XECKey', 'interface'],
  ['java.security.interfaces.XECPrivateKey', 'interface'],
  ['java.security.interfaces.XECPublicKey', 'interface'],
  ['java.security.spec.AlgorithmParameterSpec', 'interface'],
  ['java.security.spec.DSAGenParameterSpec', 'class'],
  ['java.security.spec.DSAParameterSpec', 'class'],
  ['java.security.spec.DSAPrivateKeySpec', 'class'],
  ['java.security.spec.DSAPublicKeySpec', 'class'],
  ['java.security.spec.ECField', 'interface'],
  ['java.security.spec.ECFieldF2m', 'class'],
  ['java.security.spec.ECFieldFp', 'class'],
  ['java.security.spec.ECGenParameterSpec', 'class'],
  ['java.security.spec.ECParameterSpec', 'class'],
  ['java.security.spec.ECPoint', 'class'],
  ['java.security.spec.ECPrivateKeySpec', 'class'],
  ['java.security.spec.ECPublicKeySpec', 'class'],
  ['java.security.spec.EdDSAParameterSpec', 'class'],
  ['java.security.spec.EdECPoint', 'class'],
  ['java.security.spec.EdECPrivateKeySpec', 'class'],
  ['java.security.spec.EdECPublicKeySpec', 'class'],
  ['java.security.spec.EllipticCurve', 'class'],
  ['java.security.spec.EncodedKeySpec', 'abstractClass'],
  ['java.security.spec.InvalidKeySpecException', 'class'],
  ['java.security.spec.InvalidParameterSpecException', 'class'],
  ['java.security.spec.KeySpec', 'interface'],
  ['java.security.spec.MGF1ParameterSpec', 'class'],
  ['java.security.spec.NamedParameterSpec', 'class'],
  ['java.security.spec.PKCS8EncodedKeySpec', 'class'],
  ['java.security.spec.PSSParameterSpec', 'class'],
  ['java.security.spec.RSAKeyGenParameterSpec', 'class'],
  ['java.security.spec.RSAMultiPrimePrivateCrtKeySpec', 'class'],
  ['java.security.spec.RSAOtherPrimeInfo', 'class'],
  ['java.security.spec.RSAPrivateCrtKeySpec', 'class'],
  ['java.security.spec.RSAPrivateKeySpec', 'class'],
  ['java.security.spec.RSAPublicKeySpec', 'class'],
  ['java.security.spec.X509EncodedKeySpec', 'class'],
  ['java.security.spec.XECPrivateKeySpec', 'class'],
  ['java.security.spec.XECPublicKeySpec', 'class'],
  ['java.text.spi.BreakIteratorProvider', 'abstractClass'],
  ['java.text.spi.CollatorProvider', 'abstractClass'],
  ['java.text.spi.DateFormatProvider', 'abstractClass'],
  ['java.text.spi.DateFormatSymbolsProvider', 'abstractClass'],
  ['java.text.spi.DecimalFormatSymbolsProvider', 'abstractClass'],
  ['java.text.spi.NumberFormatProvider', 'abstractClass'],
  ['java.time.zone.ZoneOffsetTransition', 'class', 1],
  ['java.time.zone.ZoneOffsetTransitionRule', 'class', 1],
  ['java.time.zone.ZoneOffsetTransitionRule.TimeDefinition', 'enum'],
  ['java.time.zone.ZoneRules', 'class', 1],
  ['java.time.zone.ZoneRulesException', 'class'],
  ['java.time.zone.ZoneRulesProvider', 'abstractClass'],
  ['java.util.jar.Attributes', 'class'],
  ['java.util.jar.Attributes.Name', 'class'],
  ['java.util.jar.JarEntry', 'class'],
  ['java.util.jar.JarException', 'class'],
  ['java.util.jar.JarFile', 'class'],
  ['java.util.jar.JarInputStream', 'class'],
  ['java.util.jar.JarOutputStream', 'class'],
  ['java.util.jar.Manifest', 'class'],
  ['java.util.spi.AbstractResourceBundleProvider', 'abstractClass'],
  ['java.util.spi.CalendarDataProvider', 'abstractClass'],
  ['java.util.spi.CalendarNameProvider', 'abstractClass'],
  ['java.util.spi.CurrencyNameProvider', 'abstractClass'],
  ['java.util.spi.LocaleNameProvider', 'abstractClass'],
  ['java.util.spi.LocaleServiceProvider', 'abstractClass'],
  ['java.util.spi.ResourceBundleControlProvider', 'interface'],
  ['java.util.spi.ResourceBundleProvider', 'interface'],
  ['java.util.spi.TimeZoneNameProvider', 'abstractClass'],
  ['java.util.spi.ToolProvider', 'interface'],
  ['java.util.zip.Adler32', 'class'],
  ['java.util.zip.CRC32', 'class'],
  ['java.util.zip.CRC32C', 'class'],
  ['java.util.zip.CheckedInputStream', 'class'],
  ['java.util.zip.CheckedOutputStream', 'class'],
  ['java.util.zip.Checksum', 'interface'],
  ['java.util.zip.DataFormatException', 'class'],
  ['java.util.zip.Deflater', 'class'],
  ['java.util.zip.DeflaterInputStream', 'class'],
  ['java.util.zip.DeflaterOutputStream', 'class'],
  ['java.util.zip.GZIPInputStream', 'class'],
  ['java.util.zip.GZIPOutputStream', 'class'],
  ['java.util.zip.Inflater', 'class'],
  ['java.util.zip.InflaterInputStream', 'class'],
  ['java.util.zip.InflaterOutputStream', 'class'],
  ['java.util.zip.ZipEntry', 'class'],
  ['java.util.zip.ZipError', 'class'],
  ['java.util.zip.ZipException', 'class'],
  ['java.util.zip.ZipFile', 'class'],
  ['java.util.zip.ZipInputStream', 'class'],
  ['java.util.zip.ZipOutputStream', 'class'],
  ['javax.crypto.AEADBadTagException', 'class'],
  ['javax.crypto.BadPaddingException', 'class'],
  ['javax.crypto.Cipher', 'class'],
  ['javax.crypto.CipherInputStream', 'class'],
  ['javax.crypto.CipherOutputStream', 'class'],
  ['javax.crypto.CipherSpi', 'abstractClass'],
  ['javax.crypto.DecapsulateException', 'class'],
  ['javax.crypto.EncryptedPrivateKeyInfo', 'class'],
  ['javax.crypto.ExemptionMechanism', 'class'],
  ['javax.crypto.ExemptionMechanismException', 'class'],
  ['javax.crypto.ExemptionMechanismSpi', 'abstractClass'],
  ['javax.crypto.IllegalBlockSizeException', 'class'],
  ['javax.crypto.KEM', 'class', 1],
  ['javax.crypto.KEM.Encapsulated', 'class'],
  ['javax.crypto.KEM.Encapsulator', 'class', 1],
  ['javax.crypto.KEM.Decapsulator', 'class', 1],
  ['javax.crypto.KEMSpi', 'interface'],
  ['javax.crypto.KEMSpi.EncapsulatorSpi', 'interface'],
  ['javax.crypto.KEMSpi.DecapsulatorSpi', 'interface'],
  ['javax.crypto.KeyAgreement', 'class'],
  ['javax.crypto.KeyAgreementSpi', 'abstractClass'],
  ['javax.crypto.KeyGenerator', 'class'],
  ['javax.crypto.KeyGeneratorSpi', 'abstractClass'],
  ['javax.crypto.Mac', 'class'],
  ['javax.crypto.MacSpi', 'abstractClass'],
  ['javax.crypto.NoSuchPaddingException', 'class'],
  ['javax.crypto.NullCipher', 'class'],
  ['javax.crypto.SealedObject', 'class'],
  ['javax.crypto.SecretKey', 'interface'],
  ['javax.crypto.SecretKeyFactory', 'class'],
  ['javax.crypto.SecretKeyFactorySpi', 'abstractClass'],
  ['javax.crypto.ShortBufferException', 'class'],
  ['javax.crypto.interfaces.DHKey', 'interface'],
  ['javax.crypto.interfaces.DHPrivateKey', 'interface'],
  ['javax.crypto.interfaces.DHPublicKey', 'interface'],
  ['javax.crypto.interfaces.PBEKey', 'interface'],
  ['javax.crypto.spec.ChaCha20ParameterSpec', 'class'],
  ['javax.crypto.spec.DESKeySpec', 'class'],
  ['javax.crypto.spec.DESedeKeySpec', 'class'],
  ['javax.crypto.spec.DHGenParameterSpec', 'class'],
  ['javax.crypto.spec.DHParameterSpec', 'class'],
  ['javax.crypto.spec.DHPrivateKeySpec', 'class'],
  ['javax.crypto.spec.DHPublicKeySpec', 'class'],
  ['javax.crypto.spec.GCMParameterSpec', 'class'],
  ['javax.crypto.spec.IvParameterSpec', 'class'],
  ['javax.crypto.spec.OAEPParameterSpec', 'class'],
  ['javax.crypto.spec.PBEKeySpec', 'class'],
  ['javax.crypto.spec.PBEParameterSpec', 'class'],
  ['javax.crypto.spec.PSource', 'class'],
  ['javax.crypto.spec.PSource.PSpecified', 'class'],
  ['javax.crypto.spec.RC2ParameterSpec', 'class'],
  ['javax.crypto.spec.RC5ParameterSpec', 'class'],
  ['javax.crypto.spec.SecretKeySpec', 'class'],
  ['javax.net.ServerSocketFactory', 'abstractClass'],
  ['javax.net.SocketFactory', 'abstractClass'],
  ['javax.net.ssl.CertPathTrustManagerParameters', 'class'],
  ['javax.net.ssl.ExtendedSSLSession', 'abstractClass'],
  ['javax.net.ssl.HandshakeCompletedEvent', 'class'],
  ['javax.net.ssl.HandshakeCompletedListener', 'interface'],
  ['javax.net.ssl.HostnameVerifier', 'interface'],
  ['javax.net.ssl.HttpsURLConnection', 'abstractClass'],
  ['javax.net.ssl.KeyManager', 'interface'],
  ['javax.net.ssl.KeyManagerFactory', 'class'],
  ['javax.net.ssl.KeyManagerFactorySpi', 'abstractClass'],
  ['javax.net.ssl.KeyStoreBuilderParameters', 'class'],
  ['javax.net.ssl.ManagerFactoryParameters', 'interface'],
  ['javax.net.ssl.SNIHostName', 'class'],
  ['javax.net.ssl.SNIMatcher', 'abstractClass'],
  ['javax.net.ssl.SNIServerName', 'abstractClass'],
  ['javax.net.ssl.SSLContext', 'class'],
  ['javax.net.ssl.SSLContextSpi', 'abstractClass'],
  ['javax.net.ssl.SSLEngine', 'abstractClass'],
  ['javax.net.ssl.SSLEngineResult', 'class'],
  ['javax.net.ssl.SSLEngineResult.Status', 'enum'],
  ['javax.net.ssl.SSLEngineResult.HandshakeStatus', 'enum'],
  ['javax.net.ssl.SSLException', 'class'],
  ['javax.net.ssl.SSLHandshakeException', 'class'],
  ['javax.net.ssl.SSLKeyException', 'class'],
  ['javax.net.ssl.SSLParameters', 'class'],
  ['javax.net.ssl.SSLPeerUnverifiedException', 'class'],
  ['javax.net.ssl.SSLPermission', 'class'],
  ['javax.net.ssl.SSLProtocolException', 'class'],
  ['javax.net.ssl.SSLServerSocket', 'abstractClass'],
  ['javax.net.ssl.SSLServerSocketFactory', 'abstractClass'],
  ['javax.net.ssl.SSLSession', 'interface'],
  ['javax.net.ssl.SSLSessionBindingEvent', 'class'],
  ['javax.net.ssl.SSLSessionBindingListener', 'interface'],
  ['javax.net.ssl.SSLSessionContext', 'interface'],
  ['javax.net.ssl.SSLSocket', 'abstractClass'],
  ['javax.net.ssl.SSLSocketFactory', 'abstractClass'],
  ['javax.net.ssl.StandardConstants', 'class', 1],
  ['javax.net.ssl.TrustManager', 'interface'],
  ['javax.net.ssl.TrustManagerFactory', 'class'],
  ['javax.net.ssl.TrustManagerFactorySpi', 'abstractClass'],
  ['javax.net.ssl.X509ExtendedKeyManager', 'abstractClass'],
  ['javax.net.ssl.X509ExtendedTrustManager', 'abstractClass'],
  ['javax.net.ssl.X509KeyManager', 'interface'],
  ['javax.net.ssl.X509TrustManager', 'interface'],
  ['javax.security.auth.AuthPermission', 'class'],
  ['javax.security.auth.DestroyFailedException', 'class'],
  ['javax.security.auth.Destroyable', 'interface'],
  ['javax.security.auth.PrivateCredentialPermission', 'class'],
  ['javax.security.auth.RefreshFailedException', 'class'],
  ['javax.security.auth.Refreshable', 'interface'],
  ['javax.security.auth.Subject', 'class'],
  ['javax.security.auth.SubjectDomainCombiner', 'class'],
  ['javax.security.auth.callback.Callback', 'interface'],
  ['javax.security.auth.callback.CallbackHandler', 'interface'],
  ['javax.security.auth.callback.ChoiceCallback', 'class'],
  ['javax.security.auth.callback.ConfirmationCallback', 'class'],
  ['javax.security.auth.callback.LanguageCallback', 'class'],
  ['javax.security.auth.callback.NameCallback', 'class'],
  ['javax.security.auth.callback.PasswordCallback', 'class'],
  ['javax.security.auth.callback.TextInputCallback', 'class'],
  ['javax.security.auth.callback.TextOutputCallback', 'class'],
  ['javax.security.auth.callback.UnsupportedCallbackException', 'class'],
  ['javax.security.auth.login.AccountException', 'class'],
  ['javax.security.auth.login.AccountExpiredException', 'class'],
  ['javax.security.auth.login.AccountLockedException', 'class'],
  ['javax.security.auth.login.AccountNotFoundException', 'class'],
  ['javax.security.auth.login.AppConfigurationEntry', 'class'],
  [
    'javax.security.auth.login.AppConfigurationEntry.LoginModuleControlFlag',
    'class',
    1,
  ],
  ['javax.security.auth.login.Configuration', 'abstractClass'],
  ['javax.security.auth.login.Configuration.Parameters', 'interface'],
  ['javax.security.auth.login.ConfigurationSpi', 'abstractClass'],
  ['javax.security.auth.login.CredentialException', 'class'],
  ['javax.security.auth.login.CredentialExpiredException', 'class'],
  ['javax.security.auth.login.CredentialNotFoundException', 'class'],
  ['javax.security.auth.login.FailedLoginException', 'class'],
  ['javax.security.auth.login.LoginContext', 'class'],
  ['javax.security.auth.login.LoginException', 'class'],
  ['javax.security.auth.spi.LoginModule', 'interface'],
  ['javax.security.auth.x500.X500Principal', 'class'],
  ['javax.security.auth.x500.X500PrivateCredential', 'class'],
  ['javax.security.cert.Certificate', 'abstractClass'],
  ['javax.security.cert.CertificateEncodingException', 'class'],
  ['javax.security.cert.CertificateException', 'class'],
  ['javax.security.cert.CertificateExpiredException', 'class'],
  ['javax.security.cert.CertificateNotYetValidException', 'class'],
  ['javax.security.cert.CertificateParsingException', 'class'],
  ['javax.security.cert.X509Certificate', 'abstractClass'],
];
