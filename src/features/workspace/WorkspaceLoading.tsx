import { RootMark } from '../../app/RootMark';
import { LoadingIndicator } from '../../shared/components/LoadingIndicator';
import './workspace-loading.css';

/** The editor while it loads: its top's place is kept, so nothing jumps when the data comes. */
export function WorkspaceLoading({ label }: { label: string }) {
  return (
    <div className="workspace-ide workspace-ide--loading">
      <RootMark has="workspace-ide" />
      <header className="workspace-toolbar" />
      <div className="workspace-loading">
        <LoadingIndicator label={label} />
      </div>
    </div>
  );
}
