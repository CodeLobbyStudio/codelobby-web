import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

/**
 * The page's own tab title. Set again on every address change too: the generic
 * title for the path (RouteEffects) must not stay when the page itself stays,
 * e.g. stepping from one submitted solution to another.
 */
export function useDocumentTitle(title?: string) {
  const { pathname } = useLocation();
  useEffect(() => {
    if (title) document.title = `${title} — CodeLobby`;
  }, [title, pathname]);
}
