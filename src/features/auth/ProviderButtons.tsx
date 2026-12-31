import { useEffect } from 'react';
import { Button } from '../../shared/components/Button';
import { AuthButtonLabel } from './AuthButtonLabel';
import {
  leaveFor,
  offeredProviders,
  providerNames,
  providerStartUrl,
  type SignInProvider,
} from './providerSignIn';

/**
 * Google's "G" in its newest look: the classic shape, its four colours flowing into one
 * another around the letter (drawn in CSS as a gradient cut to the letter's shape).
 */
function GoogleLogo() {
  return (
    <span className="auth-provider-logo auth-google-g" aria-hidden="true" />
  );
}

/** Microsoft's four squares, in its colours. */
function MicrosoftLogo() {
  return (
    <svg className="auth-provider-logo" viewBox="0 0 21 21" aria-hidden="true">
      <rect x="1" y="1" width="9" height="9" fill="#f25022" />
      <rect x="11" y="1" width="9" height="9" fill="#7fba00" />
      <rect x="1" y="11" width="9" height="9" fill="#00a4ef" />
      <rect x="11" y="11" width="9" height="9" fill="#ffb900" />
    </svg>
  );
}

/** GitHub's own mark (Primer Octicons "mark-github", 16 px, MIT), in the button's text colour. */
function GitHubLogo() {
  return (
    <svg className="auth-provider-logo" viewBox="0 0 16 16" aria-hidden="true">
      <path
        fill="currentColor"
        d="M6.766 11.328c-2.063-.25-3.516-1.734-3.516-3.656 0-.781.281-1.625.75-2.188-.203-.515-.172-1.609.063-2.062.625-.078 1.468.25 1.968.703.594-.187 1.219-.281 1.985-.281.765 0 1.39.094 1.953.265.484-.437 1.344-.765 1.969-.687.218.422.25 1.515.046 2.047.5.593.766 1.39.766 2.203 0 1.922-1.453 3.375-3.547 3.64.531.344.89 1.094.89 1.954v1.625c0 .468.391.734.86.547C13.781 14.359 16 11.53 16 8.03 16 3.61 12.406 0 7.984 0 3.563 0 0 3.61 0 8.031a7.88 7.88 0 0 0 5.172 7.422c.422.156.828-.125.828-.547v-1.25c-.219.094-.5.156-.75.156-1.031 0-1.64-.562-2.078-1.609-.172-.422-.36-.672-.719-.719-.187-.015-.25-.093-.25-.187 0-.188.313-.328.625-.328.453 0 .844.281 1.25.86.313.452.64.655 1.031.655s.641-.14 1-.5c.266-.265.47-.5.657-.656"
      />
    </svg>
  );
}

const logos = {
  google: GoogleLogo,
  microsoft: MicrosoftLogo,
  github: GitHubLogo,
} satisfies Record<SignInProvider, () => unknown>;

/** "lub" between two ways, a hairline on each side. */
export function Or() {
  return (
    <p className="auth-or">
      <span>lub</span>
    </p>
  );
}

/** The way to a provider takes a moment; past this it has been stopped (ms). */
const stoppedMs = 10_000;

/**
 * "Kontynuuj z Google / GitHub": takes the whole tab to the provider's sign-in (through our
 * backend), as web apps with a server do; every one is a white pill with the provider's own mark
 * and Google's full words. Once one is chosen every way is locked (one redirect, however many
 * clicks) and the chosen one shows where it goes, in place of its words. Nothing where this build
 * offers no provider.
 */
export function ProviderButtons({
  returnTo,
  leaving,
  locked = false,
  onLeave,
}: {
  returnTo: string;
  /** The provider the tab is going to. */
  leaving: SignInProvider | null;
  /** The screen is busy with the address or the code. */
  locked?: boolean;
  onLeave: (provider: SignInProvider | null) => void;
}) {
  useEffect(() => {
    // Back from the provider with the browser's back button: the page comes from its cache.
    const back = (event: PageTransitionEvent) => {
      if (event.persisted) onLeave(null);
    };
    window.addEventListener('pageshow', back);
    return () => window.removeEventListener('pageshow', back);
  }, [onLeave]);
  // Stopped on the way (Escape, the browser's Stop), the tab is still here: every way opens again.
  useEffect(() => {
    if (leaving === null) return;
    const timer = window.setTimeout(() => onLeave(null), stoppedMs);
    const gone = () => window.clearTimeout(timer);
    window.addEventListener('pagehide', gone);
    return () => {
      gone();
      window.removeEventListener('pagehide', gone);
    };
  }, [leaving, onLeave]);
  return offeredProviders.map((provider) => {
    const Logo = logos[provider];
    const busy = leaving === provider;
    return (
      <Button
        key={provider}
        variant="secondary"
        className="auth-provider-button"
        disabled={leaving !== null || locked}
        data-busy={busy || undefined}
        onClick={() => {
          if (leaving !== null) return;
          onLeave(provider);
          // The page says that making an account accepts the terms (TermsNote).
          leaveFor(providerStartUrl(provider, returnTo, true));
        }}
      >
        <AuthButtonLabel
          busy={busy}
          busyLabel={`Przechodzenie do ${providerNames[provider]}…`}
        >
          <Logo />
          Kontynuuj z {providerNames[provider]}
        </AuthButtonLabel>
      </Button>
    );
  });
}
