/**
 * A name whose „i” never ends a line: „Konto / i bezpieczeństwo”, not „Konto i / bezpieczeństwo”. Only
 * the look binds them (showcase.css); with a hard space the name itself would be another one to whoever looks
 * for it.
 */
export function BoundWords({ text }: { text: string }) {
  const at = text.lastIndexOf(' i ');
  if (at < 0) return text;
  return (
    <>
      {text.slice(0, at + 1)}
      <span className="bound-words">{text.slice(at + 1)}</span>
    </>
  );
}
