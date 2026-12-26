import { StrictMode, useLayoutEffect } from 'react';
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { RootMark } from '../src/app/RootMark';

const root = document.documentElement;

describe('RootMark', () => {
  it('holds its class on <html> for as long as the element is in the document', () => {
    const { unmount } = render(
      <div className="legal-page">
        <RootMark has="legal-page" />
      </div>,
    );
    expect(root).toHaveClass('has-legal-page');
    unmount();
    expect(root).not.toHaveClass('has-legal-page');
  });

  it('keeps the class while any of several elements is left, also under StrictMode', () => {
    const first = render(
      <StrictMode>
        <RootMark has="profile-showcase" />
      </StrictMode>,
    );
    const second = render(<RootMark has="profile-showcase" />);
    first.unmount();
    expect(root).toHaveClass('has-profile-showcase');
    second.unmount();
    expect(root).not.toHaveClass('has-profile-showcase');
  });

  it('follows a condition in the same commit, before layout effects measure the page', () => {
    const seen: boolean[] = [];
    function Shell({ auth }: { auth: boolean }) {
      // What a component measuring the page in its layout effect would find on <html>.
      useLayoutEffect(() => {
        seen.push(root.classList.contains('has-auth-shell'));
      });
      return <div>{auth && <RootMark has="auth-shell" />}</div>;
    }
    const { rerender } = render(<Shell auth />);
    rerender(<Shell auth={false} />);
    rerender(<Shell auth />);
    expect(seen).toEqual([true, false, true]);
  });

  it('leaves other classes on <html> alone', () => {
    root.classList.add('page-transition');
    const { unmount } = render(<RootMark has="home" />);
    expect(root).toHaveClass('page-transition', 'has-home');
    unmount();
    expect(root).toHaveClass('page-transition');
    root.classList.remove('page-transition');
  });
});
