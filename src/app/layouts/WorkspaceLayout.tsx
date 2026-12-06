import { Outlet, useLocation } from 'react-router-dom';
import { ErrorBoundary } from '../ErrorBoundary';

/**
 * The page a path belongs to: stepping from one submitted solution to another
 * (/lobbies/7/submissions/41 → …/42) stays on the same page, so the editor and
 * the task's description are kept and only the solution changes.
 */
function pageOf(pathname: string) {
  return pathname.replace(/(\/submissions)\/\d+$/, '$1');
}

export function WorkspaceLayout() {
  const { pathname } = useLocation();
  return (
    <main id="main" className="workspace-shell" tabIndex={-1}>
      <ErrorBoundary key={pageOf(pathname)}>
        <Outlet />
      </ErrorBoundary>
    </main>
  );
}
