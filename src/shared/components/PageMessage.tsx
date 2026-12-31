import type { ReactNode } from 'react';
import '../../app/pages/showcase.css';

/**
 * In place of a page that has nothing to show: what happened, one sentence of what to do, and the ways
 * out. One look for all of them: an unknown address, a lobby one is not in, a task handed in already.
 */
export function PageMessage({
  title,
  children,
  actions,
  announce = false,
}: {
  title: string;
  children?: ReactNode;
  actions?: ReactNode;
  /** Said aloud as it comes: it took the place of what was being waited for. */
  announce?: boolean;
}) {
  return (
    <section
      className="showcase page-message"
      role={announce ? 'alert' : undefined}
    >
      <h1 className="showcase-title">{title}</h1>
      {children && <p className="page-message-lead">{children}</p>}
      {actions && <div className="page-message-actions">{actions}</div>}
    </section>
  );
}
