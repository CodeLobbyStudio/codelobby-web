import { Icon } from '../../shared/components/Icon';

/**
 * What stays of a hidden side panel: a narrow strip with an arrow to the side it opens to, named by
 * its tooltip. A click anywhere on it shows the panel again.
 */
export function PanelRail({
  name,
  label,
  tip,
  controls,
  hidden,
  className = '',
  onShow,
}: {
  /** The panel's name, written only where the strip lies across the page (narrow screens). */
  name: string;
  /** What a click does, for a screen reader. */
  label: string;
  /** The same under the mouse. */
  tip: string;
  controls: string;
  /** The panel is open; its strip only waits. */
  hidden: boolean;
  className?: string;
  onShow: () => void;
}) {
  return (
    <button
      type="button"
      className={`workspace-panel-rail ${className}`}
      data-fold=""
      data-fold-toggle=""
      data-ide-tips=""
      data-tip={tip}
      hidden={hidden}
      aria-expanded="false"
      aria-controls={controls}
      aria-label={label}
      onClick={onShow}
    >
      <span className="workspace-panel-rail-arrow">
        <Icon name="chevron" />
      </span>
      <span className="workspace-panel-rail-name">{name}</span>
    </button>
  );
}
