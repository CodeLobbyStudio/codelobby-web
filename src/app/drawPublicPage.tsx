import type { ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom';
import { ContactPage } from './pages/legal/ContactPage';
import { LegalDocumentPage } from './pages/legal/LegalPages';
import { legal } from './pages/legal/legalInfo';
import { GuidePage } from './pages/guide/GuidePage';
import { guides } from './pages/guide/guides';
import { HomePage } from './pages/HomePage';
import { noteRenderedLocation } from './pageTransition';

/**
 * Draws a public page to plain HTML while the site is being built (scripts/readablePages.ts). Never
 * part of the site itself. Not the first page opened: so the home page comes whole, not part by part.
 */
const pages: Record<string, ReactElement> = {
  '/': <HomePage />,
  ...Object.fromEntries(
    guides.map(({ path }) => [path, <GuidePage key={path} path={path} />]),
  ),
  '/kontakt': <ContactPage />,
  '/regulamin': <LegalDocumentPage document="terms" />,
  '/polityka-prywatnosci': <LegalDocumentPage document="privacy" />,
};

export function drawPublicPage(path: string) {
  noteRenderedLocation('built', path);
  return renderToStaticMarkup(
    <StaticRouter location={path}>{pages[path]}</StaticRouter>,
  );
}

/** Left out of what robots read (see publicPages.ts). */
export const privateWords = legal.address.split(', ');
