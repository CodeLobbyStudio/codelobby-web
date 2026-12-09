/**
 * Text that can change in place when the workspace shows another subject (another
 * submitted solution): each word is marked by its place, so only the words that
 * differ ease in, e.g. the digits of a student number but not "Nr indeksu".
 */
export function SwapText({ name, text }: { name: string; text: string }) {
  return (
    <>
      {text.split(/(\s+)/).map((part, index) =>
        part.trim() === '' ? (
          part
        ) : (
          <span key={index} data-swap={`${name}.${index}`}>
            {part}
          </span>
        ),
      )}
    </>
  );
}
