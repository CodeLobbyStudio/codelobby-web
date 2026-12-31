import { useEffect, useRef, type MouseEvent } from 'react';
import { Link, useLocation, type LinkProps } from 'react-router-dom';
import {
  betweenSections,
  isPlainClick,
  leadsToSignIn,
  useOpenWhenReady,
  useTransitionNavigate,
  type TransitionKind,
} from '../../app/pageTransition';
import { scrollToTop } from '../../app/scrollToSection';

/** How long the pointer rests on a link before what it opens is fetched: not just passing by. */
const INTENT_MS = 60;

/**
 * A Link whose page change cross-fades (useTransitionNavigate). Clicks with a modifier key or
 * another button still do what the browser does with a link, e.g. open a new tab. A link to the
 * page already open changes nothing but glides to its top: no cross-fade of the page into itself.
 * `transition` names a particular sort of change (useTransitionNavigate). `plain`: a plain page
 * change, without the cross-fade, for a page that enters by itself under the same header (Kontakt):
 * there the cross-fade shows nothing (the old page goes at once), but holding the old picture and
 * taking it cost the opening some 150–200 ms on a slower phone. `ahead` fetches what the next page
 * needs: started as the pointer or the focus comes onto the link, and a click waits for it here
 * (useOpenWhenReady), also with `plain`.
 */
export function TransitionLink({
  onClick,
  transition,
  plain,
  ahead,
  ...props
}: LinkProps & {
  transition?: TransitionKind;
  plain?: boolean;
  ahead?: () => Promise<unknown>;
}) {
  const navigate = useTransitionNavigate();
  const openWhenReady = useOpenWhenReady();
  const intent = useRef(0);
  useEffect(() => () => window.clearTimeout(intent.current), []);
  // A failure shows when the page asks for it.
  const fetchAhead = () => void ahead?.().catch(() => undefined);
  const { pathname } = useLocation();
  return (
    <Link
      {...props}
      {...(ahead && {
        onPointerEnter: () => {
          window.clearTimeout(intent.current);
          intent.current = window.setTimeout(fetchAhead, INTENT_MS);
        },
        onPointerLeave: () => window.clearTimeout(intent.current),
        onPointerDown: fetchAhead,
        onFocus: fetchAhead,
      })}
      onClick={(event: MouseEvent<HTMLAnchorElement>) => {
        onClick?.(event);
        if (!isPlainClick(event, props.target)) return;
        if (typeof props.to === 'string' && props.to === pathname) {
          event.preventDefault();
          scrollToTop();
          return;
        }
        // From the light home page every way dissolves (pageTransition).
        const path =
          typeof props.to === 'string'
            ? props.to.replace(/[?#].*$/, '')
            : (props.to.pathname ?? pathname);
        // To someone not signed in it may open another page than it names, one that does not enter by itself.
        const signIn = leadsToSignIn(path);
        const simply =
          plain && pathname !== '/' && !signIn && !betweenSections(path);
        // The Link's own page change.
        if (simply && !ahead) return;
        event.preventDefault();
        const options = { state: props.state, replace: props.replace };
        if (ahead && !signIn)
          void openWhenReady(
            event.currentTarget,
            ahead,
            props.to,
            options,
            transition,
            simply,
          );
        else navigate(props.to, options, transition);
      }}
    />
  );
}
