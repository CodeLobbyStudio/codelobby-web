export type PublicPage = {
  path: string;
  /** What the site calls it. */
  title: string;
  /** Its whole title, in the tab and in search results. */
  tab: string;
  description: string;
  searchable: boolean;
};

/** As much of a drawn page's element (or text) as is read here. */
export type Drawn = {
  nodeType: number;
  textContent: string | null;
  childNodes: Iterable<Drawn>;
  tagName?: string;
  getAttribute?(name: string): string | null;
};

/** The body of a drawn page. */
export type DrawnPage = {
  childNodes: Iterable<Drawn>;
  querySelectorAll(selector: string): Iterable<{ remove(): void }>;
};

const escaped = (text: string) =>
  text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');

/** What is kept of a drawn page: its words, their order and its links. Everything else is only looks. */
const KEPT = new Set(
  'H1 H2 H3 H4 P UL OL LI DL DT DD TABLE THEAD TBODY TR TH TD STRONG EM CODE PRE A'.split(
    ' ',
  ),
);
/** Pictures, controls, lists of links to the same page, and the home page's made-up scenes (a mailbox, a duel). */
const LEFT_OUT =
  'svg,img,picture,canvas,style,script,button,input,select,textarea,[aria-hidden="true"],[role="tablist"],.legal-contents,.showcase-switch,.home-try,.home-guess,#dwa-dni';

export function plainContent(body: DrawnPage, privateWords: readonly string[]) {
  for (const element of body.querySelectorAll(LEFT_OUT)) element.remove();
  const words = (nodes: Iterable<Drawn>) =>
    [...nodes]
      .map(write)
      .join('')
      // Two links side by side.
      .replaceAll('</a><a', '</a> <a');
  const write = (node: Drawn): string => {
    if (node.nodeType === 3) {
      let text = node.textContent ?? '';
      for (const word of privateWords) text = text.replaceAll(word, '…');
      return escaped(text.replace(/\s+/g, ' '));
    }
    if (node.nodeType !== 1) return '';
    const inside = words(node.childNodes);
    const name = node.tagName ?? '';
    if (!KEPT.has(name)) {
      // Two blocks side by side would run together: a space keeps their words apart.
      return /^(DIV|SECTION|HEADER|ARTICLE|ASIDE|NAV|FIGURE)$/.test(name)
        ? `${inside} `
        : inside;
    }
    if (!inside.trim()) return '';
    const tag = name.toLowerCase();
    const href = node.getAttribute?.('href');
    return tag === 'a' && href
      ? `<a href="${escaped(href)}">${inside.trim()}</a>`
      : `<${tag}>${inside.trim()}</${tag}>`;
  };
  return words(body.childNodes).trim();
}

/** Puts the page's own title, line and address into the built index.html, and its words into the root. */
export function readablePage(
  shell: string,
  page: PublicPage,
  pages: readonly PublicPage[],
  site: string,
  content: string,
) {
  const address = page.path === '/' ? `${site}/` : site + page.path;
  const put = (html: string, pattern: RegExp, value: string) => {
    if (!pattern.test(html))
      throw new Error(`index.html has no place for ${pattern}`);
    return html.replace(pattern, () => value);
  };
  const line = escaped(page.description);
  const title = escaped(page.tab);
  let html = put(shell, /<title>[^<]*<\/title>/, `<title>${title}</title>`);
  html = put(
    html,
    /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/,
    `<meta name="description" content="${line}" />`,
  );
  html = put(
    html,
    /<link rel="canonical" href="[^"]*"\s*\/?>/,
    `<link rel="canonical" href="${address}" />${page.searchable ? '' : '\n    <meta name="robots" content="noindex" />'}`,
  );
  html = put(
    html,
    /<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>/,
    `<meta property="og:url" content="${address}" />`,
  );
  if (page.path !== '/') {
    html = put(
      html,
      /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/,
      `<meta property="og:title" content="${title}" />`,
    );
    html = put(
      html,
      /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/,
      `<meta property="og:description" content="${line}" />`,
    );
  } else {
    const about = {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'WebSite',
          name: 'CodeLobby',
          // How else it is written and looked for.
          alternateName: ['Code Lobby', new URL(site).host],
          url: address,
          inLanguage: 'pl',
        },
        {
          '@type': 'WebApplication',
          name: 'CodeLobby',
          url: address,
          description: page.description,
          applicationCategory: 'EducationalApplication',
          operatingSystem: 'Web',
          inLanguage: 'pl',
          isAccessibleForFree: true,
          offers: { '@type': 'Offer', price: '0', priceCurrency: 'PLN' },
        },
      ],
    };
    html = put(
      html,
      /<\/head>/,
      `  <script type="application/ld+json">${JSON.stringify(about).replaceAll('<', '\\u003c')}</script>\n  </head>`,
    );
  }
  // Only for readers without scripts: everyone else sees nothing of it, and React clears it away.
  html = put(
    html,
    /<\/head>/,
    '  <style>#readable{display:none}@media (scripting:none){#readable{display:block;max-width:46rem;margin:2rem auto;padding:0 1rem;font:1rem/1.6 system-ui,sans-serif}}</style>\n  </head>',
  );
  const links = pages
    .map(
      ({ path, title: name }) =>
        `<li><a href="${path}">${escaped(name)}</a></li>`,
    )
    .join('');
  return put(
    html,
    /<div id="root"><\/div>/,
    `<div id="root"><div id="readable"><p><a href="/">CodeLobby</a></p>${content}<ul>${links}</ul></div></div>`,
  );
}
