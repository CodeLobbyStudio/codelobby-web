import { Component } from 'react';
import type { ReactNode } from 'react';
import { ErrorState } from '../shared/components/ErrorState';
import { reloadOnce, reloadPage } from './reloadPage';

/**
 * A page's code did not come: the connection dropped, or a new version of the site took its place.
 * React keeps such a failure for good, so only loading the page anew helps.
 */
function codeMissing(error: unknown) {
  return (
    error instanceof Error &&
    /dynamically imported module|importing a module script|unable to preload/i.test(
      error.message,
    )
  );
}

export class ErrorBoundary extends Component<
  {
    children: ReactNode;
    /** Clears a caught error when it changes, without remounting children. */
    resetKey?: unknown;
  },
  { failed?: 'page' | 'code'; reloading?: boolean }
> {
  state: { failed?: 'page' | 'code'; reloading?: boolean } = {};
  static getDerivedStateFromError(error: unknown) {
    return { failed: codeMissing(error) ? 'code' : 'page' };
  }
  componentDidCatch(error: unknown) {
    // Nothing is said meanwhile: the new page is here in a moment.
    if (codeMissing(error) && reloadOnce()) this.setState({ reloading: true });
  }
  componentDidUpdate(previous: { resetKey?: unknown }) {
    if (this.state.failed && previous.resetKey !== this.props.resetKey) {
      this.setState({ failed: undefined });
    }
  }
  render() {
    const { failed, reloading } = this.state;
    if (reloading) return null;
    if (failed)
      return (
        <ErrorState
          onRetry={() =>
            failed === 'code'
              ? reloadPage()
              : this.setState({ failed: undefined })
          }
        />
      );
    return this.props.children;
  }
}
