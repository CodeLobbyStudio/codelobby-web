import { describe, expect, it } from 'vitest';
import { plainContent, readablePage } from '../scripts/readablePage';
import { publicPages, siteAddress } from '../src/app/publicPages';
import shell from '../index.html?raw';
import map from '../public/sitemap.xml?raw';
import titles from '../src/app/RouteEffects.tsx?raw';

const body = (html: string) =>
  new DOMParser().parseFromString(html, 'text/html').body;
const made = (path: string, content = '<h1>Treść</h1>') =>
  readablePage(
    shell,
    publicPages.find((page) => page.path === path)!,
    publicPages,
    siteAddress,
    content,
  );

describe('what is read of the site without running its scripts', () => {
  it('keeps the words, their order and links, and leaves out pictures and controls', () => {
    expect(
      plainContent(
        body(
          '<div class="x"><h1 class="y">Tytuł <span>strony</span></h1><svg><title>nic</title></svg><p aria-hidden="true">ozdoba</p><p>Zdanie &lt;b&gt; <a class="z" href="/a?b=1&amp;c=2">link</a><a href="/d">drugi</a>.</p><button>Klik</button></div>',
        ),
        [],
      ),
    ).toBe(
      '<h1>Tytuł strony</h1><p>Zdanie &lt;b&gt; <a href="/a?b=1&amp;c=2">link</a> <a href="/d">drugi</a>.</p>',
    );
  });

  it('does not give away the private words', () => {
    expect(
      plainContent(body('<p>Jan, ul. Cicha 1, Wrocław</p>'), ['ul. Cicha 1']),
    ).toBe('<p>Jan, …, Wrocław</p>');
  });

  it('gives each page its own title, line and address', () => {
    for (const { path, tab, description } of publicPages) {
      const html = made(path);
      const page = new DOMParser().parseFromString(html, 'text/html');
      const address = `${siteAddress}${path}`;
      expect(page.title).toBe(tab);
      expect(page.title).toContain('CodeLobby');
      // Longer ones are cut in search results.
      expect(page.title.length).toBeLessThanOrEqual(65);
      expect(
        page.querySelector('link[rel=canonical]')!.getAttribute('href'),
      ).toBe(address);
      expect(
        page.querySelector('meta[property="og:url"]')!.getAttribute('content'),
      ).toBe(address);
      expect(
        page.querySelector('meta[name=description]')!.getAttribute('content'),
      ).toBe(description);
      expect(description.length).toBeLessThanOrEqual(160);
      expect(page.querySelector('#root > #readable > h1')).not.toBeNull();
    }
  });

  it('keeps the pages with a home address out of search results and of the site map', () => {
    for (const { path, searchable } of publicPages) {
      expect(made(path).includes('content="noindex"')).toBe(!searchable);
      expect(map.includes(`<loc>${siteAddress}${path}</loc>`)).toBe(searchable);
    }
  });

  it('calls the pages what the site calls them', () => {
    for (const { path, title } of publicPages.filter(
      ({ path }) => !/prowadzacych|szybkosc|uczciwosci/.test(path),
    ))
      expect(titles).toContain(`'${path}': '${title}'`);
  });
});
