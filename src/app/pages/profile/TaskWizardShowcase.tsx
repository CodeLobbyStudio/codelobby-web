import { Outlet } from 'react-router-dom';
import type { UserProfile } from '../../../features/auth/api/profileApi';
import { Icon } from '../../../shared/components/Icon';
import { TransitionLink } from '../../../shared/components/TransitionLink';
import { polishText } from '../../../shared/polishText';
import { fetchTaskListAhead } from '../../../features/lobby/taskListAhead';
import { ProfileIdentity } from './ProfileParts';
import { taskMorph, useMorphEntrance } from './taskMorph';
import { RootMark } from '../../RootMark';
import '../showcase.css';
import './profile.css';
import '../../../features/lobby/lobby-showcase.css';

/**
 * A task's wizard from „Moje zadania” (a new one, or a saved one changed): the same wizard as
 * „Utwórz lobby”, in the profile's frame. The person on top, the page's title with its line, the
 * way back to the list where the categories' switch is, and the wizard on a white panel as wide
 * as the page. From the list and back the panel turns into the other page's (taskMorph).
 */
export function TaskWizardShowcase({
  user,
  editing,
}: {
  user: UserProfile | null;
  editing: boolean;
}) {
  useMorphEntrance();
  return (
    <div className="showcase profile-showcase task-wizard-showcase">
      <RootMark has="profile-showcase" />
      <div className="profile-hero">
        {user && <ProfileIdentity user={user} />}
        <div className="profile-hero-text">
          <div className="profile-hero-layer">
            <h1 id="lobby-title" className="showcase-title">
              {editing ? 'Edytuj zadanie' : 'Nowe zadanie'}
            </h1>
            <p className="profile-hero-lead">
              {polishText(
                editing
                  ? 'Zmiany trafią do nowych lobby. Trwające sesje zostają bez zmian.'
                  : 'Napisz je krok po kroku. Użyjesz go w kolejnych lobby.',
              )}
            </p>
          </div>
        </div>
        <TransitionLink
          className="task-wizard-back"
          to="/profile/tasks"
          transition={taskMorph}
          ahead={fetchTaskListAhead}
        >
          <Icon name="arrowLeft" /> Moje zadania
        </TransitionLink>
      </div>
      <div className="showcase-panel profile-panel lobby-showcase-panel">
        <div className="profile-panel-body">
          <Outlet />
        </div>
      </div>
    </div>
  );
}
