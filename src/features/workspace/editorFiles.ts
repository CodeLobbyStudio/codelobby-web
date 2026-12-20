let fetched: Promise<void> | undefined;

/**
 * Fetches the code editor's files without running them; once per page. Running them holds the page for
 * a moment (longer on a slow phone), and what is fetched by asking for a module runs the instant it has
 * come, whatever the person is doing then. Fetched this way, it runs when we say (editorCodeAhead).
 * Never fails: a file that did not come is asked for again by whoever needs the module. Their names
 * are in the page itself (scripts/editorFiles.ts); without them, as while developing, there is
 * nothing to do.
 */
export function fetchEditorFiles() {
  return (fetched ??= Promise.all(names().map(fetchFile)).then(
    () => undefined,
  ));
}

function names() {
  if (typeof document === 'undefined') return [];
  const listed = document.querySelector<HTMLMetaElement>(
    'meta[name="codelobby-editor"]',
  )?.content;
  const { relList } = document.createElement('link');
  return listed && relList?.supports?.('modulepreload')
    ? listed.split(' ')
    : [];
}

function fetchFile(href: string) {
  return new Promise<void>((done) => {
    const link = document.createElement('link');
    if (href.endsWith('.css')) {
      link.rel = 'preload';
      link.as = 'style';
    } else link.rel = 'modulepreload';
    // As the build's own links ask for them, or they would be fetched twice.
    link.crossOrigin = '';
    // Nothing waits for them: what the page itself asks for goes first.
    link.setAttribute('fetchpriority', 'low');
    link.onload = link.onerror = () => done();
    link.href = href;
    document.head.append(link);
  });
}
