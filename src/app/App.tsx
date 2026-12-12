import { lazy, Suspense, useEffect } from 'react';
import type { ComponentProps } from 'react';
import {
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigationType,
} from 'react-router-dom';
import { session } from '../features/auth/session';
import { LOGOUT_PATH, logoutOver } from '../features/auth/logoutScreen';
import { AccountLayout, RequireSession } from './layouts/AccountLayout';
import { PublicLayout } from './layouts/PublicLayout';
import { SiteShell } from './layouts/SiteShell';
import { WorkspaceLayout } from './layouts/WorkspaceLayout';
import { HomePage } from './pages/HomePage';
import { AuthPage } from '../features/auth/AuthPage';
import { CodePage } from '../features/auth/CodePage';
import { PasswordPage } from '../features/auth/PasswordPage';
import { ProviderReturnPage } from '../features/auth/ProviderReturnPage';
import { LegalDocumentPage } from './pages/legal/LegalPages';
import { ContactPage } from './pages/legal/ContactPage';
import {
  ResetPasswordPage,
  VerifyEmailPage,
} from '../features/auth/EmailLinkPages';
import { ProfilePage } from './pages/ProfilePage';
import { AccountPage } from './pages/profile/AccountPage';
import {
  DeleteAccountPage,
  EmailChangePage,
  PasswordChangePage,
  SessionsEndPage,
} from './pages/profile/OperationPages';
import { PrivacyPage } from './pages/profile/PrivacyPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { PlannedPage } from './pages/PlannedPage';
import { plannedPages, teamPage } from './sitePages';
import { guides } from './pages/guide/guides';
import { GuidePage } from './pages/guide/GuidePage';
import { HistoryMove } from './historyMove';
import { RouteEffects } from './RouteEffects';
import { LoadingIndicator } from '../shared/components/LoadingIndicator';
import { WorkspaceLoading } from '../features/workspace/WorkspaceLoading';
import { JoinLobbyPage } from '../features/lobby/JoinLobbyPage';
import { LobbyPage } from '../features/lobby/LobbyPage';
import { MyLobbiesPage } from '../features/lobby/MyLobbiesPage';
import {
  createLobbyModule,
  editTaskModule,
  loadCreateLobbyPage,
  loadEditTaskPage,
} from '../features/lobby/createLobbyModule';
import MyTasksPage from '../features/lobby/MyTasksPage';
import {
  loadLobbyWorkspacePage,
  lobbyWorkspaceModule,
} from '../features/lobby/workspaceAhead';
import {
  loadSubmissionReviewPage,
  submissionReviewModule,
} from '../features/lobby/reviewAhead';

const LazyLobbyWorkspacePage = lazy(loadLobbyWorkspacePage);
/** A task's editor drawn at once once its module is here (fetched from the lobby's room). */
function LobbyWorkspacePage() {
  const Loaded = lobbyWorkspaceModule?.default;
  return Loaded ? <Loaded /> : <LazyLobbyWorkspacePage />;
}
const LazyCreateLobbyPage = lazy(loadCreateLobbyPage);
/** The form drawn at once once its module is here (fetched as the lobby section opens). */
function CreateLobbyPage(props: ComponentProps<typeof LazyCreateLobbyPage>) {
  const Loaded = createLobbyModule?.default;
  return Loaded ? <Loaded {...props} /> : <LazyCreateLobbyPage {...props} />;
}
const LazySubmissionReviewPage = lazy(loadSubmissionReviewPage);
/** A solution drawn at once once its module is here (fetched from the lobby's results). */
function SubmissionReviewPage() {
  const Loaded = submissionReviewModule?.default;
  return Loaded ? <Loaded /> : <LazySubmissionReviewPage />;
}
const LazyEditTaskPage = lazy(loadEditTaskPage);
/** The saved task's wizard drawn at once once its module is here (fetched from „Moje zadania”). */
function EditTaskPage() {
  const Loaded = editTaskModule?.default;
  return Loaded ? <Loaded /> : <LazyEditTaskPage />;
}

const TaskCatalogPreview = import.meta.env.DEV
  ? lazy(() => import('../features/tasks/TaskCatalogPreview'))
  : null;
/**
 * Only while developing (a planned page, see sitePages.ts): the team. Once its module is here (it
 * is fetched soon after the start, and at once when a link to it is pointed at) it is drawn at
 * once: through lazy() it would wait for React's reveal of suspended content (about 300 ms of an
 * empty page).
 */
let teamModule: typeof import('./pages/team/TeamPage') | undefined;
let teamLoad: Promise<typeof import('./pages/team/TeamPage')> | undefined;
const loadTeamPage = () =>
  (teamLoad ??= import('./pages/team/TeamPage').then(
    (loaded) => (teamModule = loaded),
  ));
/** What says a click on a link to the team is coming: pointing at it, focusing it, touching it. */
const TEAM_INTENT = ['pointerover', 'focusin', 'touchstart'] as const;
const LazyTeamPage =
  import.meta.env.DEV && plannedPages.includes(teamPage)
    ? lazy(loadTeamPage)
    : null;
const TeamPage = LazyTeamPage
  ? function TeamPage() {
      const Loaded = teamModule?.default;
      return Loaded ? <Loaded /> : <LazyTeamPage />;
    }
  : null;
const PracticeWorkspacePage = import.meta.env.DEV
  ? lazy(() => import('../features/workspace/PracticeWorkspacePage'))
  : null;

export function App() {
  useEffect(() => {
    // Asked already as the site opened (main.tsx): not once more, should that have failed at once.
    if (!session.restoredEarly()) void session.restore();
  }, []);
  // The team page fetched in the background soon after the start, so that it opens at once, with
  // its own entrance, instead of an empty page first. A link to it pointed at (or focused, or
  // touched) fetches it right away: the click follows some 100-300 ms later.
  useEffect(() => {
    if (!TeamPage) return;
    const timer = window.setTimeout(() => void loadTeamPage(), 1500);
    const intent = (event: Event) => {
      if (
        event.target instanceof Element &&
        event.target.closest(`a[href="${teamPage.path}"]`)
      )
        void loadTeamPage();
    };
    for (const type of TEAM_INTENT)
      document.addEventListener(type, intent, { capture: true, passive: true });
    return () => {
      window.clearTimeout(timer);
      for (const type of TEAM_INTENT)
        document.removeEventListener(type, intent, { capture: true });
    };
  }, []);
  const location = useLocation();
  const byHistory = useNavigationType() === 'POP';
  // A slash at the end or capitals, typed or added by a mail program: the same page, but its title,
  // its frame and the menu's mark all go by the plain address.
  const plainPath = location.pathname.replace(/\/+$/, '').toLowerCase() || '/';
  // "Wylogować się?" over the page it was opened on: the routes still show that page (SiteShell
  // keeps it, covered), so "Anuluj" finds it just as it was left.
  const over = logoutOver(location);
  const logoutScreen =
    location.pathname === LOGOUT_PATH
      ? over
        ? 'over-page'
        : 'alone'
      : undefined;

  if (plainPath !== location.pathname)
    return (
      <Navigate
        to={{ ...location, pathname: plainPath }}
        replace
        state={location.state}
      />
    );
  return (
    <HistoryMove value={byHistory}>
      <RouteEffects />
      <Routes location={over?.background ?? location}>
        <Route element={<SiteShell logout={logoutScreen} />}>
          {/* Opened directly (typed, or a new tab): SiteShell shows the screen on its own. */}
          <Route path="logout" element={null} />
          <Route element={<PublicLayout />}>
            <Route index element={<HomePage />} />
            {/* One screen for logging in and signing up (the same key), then what the address needs. */}
            <Route path="login" element={<AuthPage key="start" />} />
            <Route path="register" element={<AuthPage key="start" />} />
            <Route
              path="login/password"
              element={<PasswordPage key="login" mode="login" />}
            />
            <Route
              path="register/password"
              element={<PasswordPage key="register" mode="register" />}
            />
            <Route path="login/code" element={<CodePage />} />
            {/* Addresses from before the one screen. */}
            <Route path="login/email" element={<AuthPage key="start" />} />
            <Route path="register/email" element={<AuthPage key="start" />} />
            {/* Back from Google or GitHub with a one-time code for the session. */}
            <Route path="login/:provider" element={<ProviderReturnPage />} />
            {/* Links from e-mails: confirming the address, setting a new password. */}
            <Route path="verify-email" element={<VerifyEmailPage />} />
            <Route path="reset-password" element={<ResetPasswordPage />} />
            <Route
              path="polityka-prywatnosci"
              element={<LegalDocumentPage document="privacy" />}
            />
            <Route
              path="regulamin"
              element={<LegalDocumentPage document="terms" />}
            />
            {guides.map(({ path }) => (
              <Route
                key="guide"
                path={path.slice(1)}
                element={<GuidePage path={path} />}
              />
            ))}
            <Route path="kontakt" element={<ContactPage />} />
            {import.meta.env.DEV &&
              plannedPages.map(({ label, path, sections }) => (
                <Route
                  key={path}
                  path={path.slice(1)}
                  element={
                    path === teamPage.path && TeamPage ? (
                      <Suspense fallback={null}>
                        <TeamPage />
                      </Suspense>
                    ) : (
                      <PlannedPage title={label} sections={sections} />
                    )
                  }
                />
              ))}
            <Route path="*" element={<NotFoundPage />} />
          </Route>
          <Route element={<RequireSession />}>
            <Route element={<AccountLayout />}>
              <Route path="profile" element={<ProfilePage />} />
              <Route path="profile/account" element={<AccountPage />} />
              <Route path="profile/privacy" element={<PrivacyPage />} />
              <Route path="profile/tasks" element={<MyTasksPage />} />
              <Route
                path="profile/tasks/new"
                element={
                  <Suspense
                    fallback={
                      <LoadingIndicator label="Ładowanie formularza…" />
                    }
                  >
                    <CreateLobbyPage mode="task" example />
                  </Suspense>
                }
              />
              <Route
                path="profile/tasks/:taskId"
                element={
                  <Suspense
                    fallback={<LoadingIndicator label="Ładowanie zadania…" />}
                  >
                    <EditTaskPage />
                  </Suspense>
                }
              />
              <Route path="lobbies" element={<MyLobbiesPage />} />
              <Route
                path="lobbies/new"
                element={
                  <Suspense
                    fallback={
                      // Marked busy: the panel keeps its height until the form comes (usePanelSwitch).
                      <div aria-busy="true">
                        <LoadingIndicator label="Ładowanie formularza…" />
                      </div>
                    }
                  >
                    <CreateLobbyPage />
                  </Suspense>
                }
              />
              <Route path="lobbies/join" element={<JoinLobbyPage />} />
              <Route path="lobbies/:lobbyId" element={<LobbyPage />} />
            </Route>
            {/*
              The profile's operations, each a screen of its own in the sign-in screens' frame
              (no header, as "Wylogować się?"); "Anuluj" goes back to their category.
            */}
            <Route element={<PublicLayout />}>
              <Route
                path="profile/account/email"
                element={<EmailChangePage />}
              />
              <Route
                path="profile/account/password"
                element={<PasswordChangePage />}
              />
              <Route
                path="profile/account/sessions"
                element={<SessionsEndPage />}
              />
              <Route
                path="profile/privacy/delete"
                element={<DeleteAccountPage />}
              />
            </Route>
            {TaskCatalogPreview && (
              <Route
                path="dev/tasks"
                element={
                  <Suspense
                    fallback={<LoadingIndicator label="Ładowanie podglądu…" />}
                  >
                    <TaskCatalogPreview />
                  </Suspense>
                }
              />
            )}
          </Route>
        </Route>
        <Route element={<WorkspaceLayout />}>
          <Route element={<RequireSession />}>
            {PracticeWorkspacePage && (
              <Route
                path="dev/workspace"
                element={
                  <Suspense
                    fallback={<WorkspaceLoading label="Ładowanie edytora…" />}
                  >
                    <PracticeWorkspacePage />
                  </Suspense>
                }
              />
            )}
            <Route
              path="lobbies/:lobbyId/tasks/:taskId"
              element={
                <Suspense
                  fallback={<WorkspaceLoading label="Ładowanie edytora…" />}
                >
                  <LobbyWorkspacePage />
                </Suspense>
              }
            />
            <Route
              path="lobbies/:lobbyId/submissions/:submissionId"
              element={
                <Suspense
                  fallback={<WorkspaceLoading label="Ładowanie rozwiązania…" />}
                >
                  <SubmissionReviewPage />
                </Suspense>
              }
            />
          </Route>
        </Route>
      </Routes>
    </HistoryMove>
  );
}
