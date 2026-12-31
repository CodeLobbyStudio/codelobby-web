import { useId, useState } from 'react';
import type { Dispatch, KeyboardEvent, ReactNode, SetStateAction } from 'react';
import { Icon } from '../../shared/components/Icon';
import { useTrackThumb } from './useTrackThumb';

/**
 * A number picked from the usual values in one click, as a segmented control: one grey track,
 * a white thumb under the value picked that slides to the next one. The value is shown once:
 * in the thumb, or, after „Inna”, in a field with − and + that opens under the track (for
 * anything between the usual values). Opening it neither takes the focus nor marks the number:
 * it waits for a click or Tab. Native radios, so arrows move the choice and readers
 * say „5 osób, 2 z 6”.
 */
export function ChoiceTrack({
  name,
  legend,
  note,
  presets,
  value,
  onChange,
  min,
  max,
  step,
  optionName,
  customLabel,
  customName,
  fieldName,
  unit,
  less,
  more,
  error,
  children,
}: {
  /** The radios' group name. */
  name: string;
  legend: string;
  /** Beside the legend, quieter („razem z Tobą”). */
  note?: string;
  presets: readonly number[];
  value: string;
  onChange: Dispatch<SetStateAction<string>>;
  min: number;
  max: number;
  step: number;
  /** A usual value's name for readers („10 osób”). */
  optionName: (count: number) => string;
  /** The last segment („Inna”) and its name for readers („Inna liczba miejsc”). */
  customLabel: string;
  customName: string;
  /** The number field's name („Liczba miejsc”). */
  fieldName: string;
  unit: (count: number) => string;
  less: string;
  more: string;
  /** What is wrong with the number typed (under the field). */
  error?: string;
  /** Under the track (e.g. what the choice means). */
  children?: ReactNode;
}) {
  const errorId = useId();
  const number = Number(value);
  const valid = value.trim() !== '' && Number.isFinite(number);
  const preset = valid && presets.includes(number) ? number : undefined;
  // „Inna” stays picked while its number is typed, even through a usual value.
  const [customPicked, setCustomPicked] = useState(preset === undefined);
  const custom = customPicked || preset === undefined;
  const checked = custom ? 'custom' : String(preset);
  const { track, thumb } = useTrackThumb(checked);

  function stepped(current: string, delta: number) {
    const parsed = Number(current);
    const base =
      current.trim() !== '' && Number.isFinite(parsed) ? parsed : min;
    const next = Math.round((base + delta) / step) * step;
    return String(Math.min(max, Math.max(min, next)));
  }

  function arrows(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
    event.preventDefault();
    const delta = event.key === 'ArrowUp' ? step : -step;
    onChange((current) => stepped(current, delta));
  }

  return (
    <fieldset
      className="wizard-track-field"
      data-invalid={error ? '' : undefined}
    >
      <legend>
        {legend}
        {note && (
          <span className="wizard-track-note">
            <span className="sr-only">, </span>
            {note}
          </span>
        )}
      </legend>
      <div className="wizard-track" ref={track}>
        <span className="wizard-track-thumb" ref={thumb} aria-hidden="true" />
        {presets.map((count) => (
          <label
            key={count}
            className="wizard-track-option"
            data-checked={checked === String(count) ? '' : undefined}
          >
            <input
              type="radio"
              name={name}
              value={count}
              checked={checked === String(count)}
              aria-label={optionName(count)}
              onChange={() => {
                setCustomPicked(false);
                onChange(String(count));
              }}
            />
            <span aria-hidden="true">{count}</span>
          </label>
        ))}
        <label
          className="wizard-track-option"
          data-checked={custom ? '' : undefined}
        >
          <input
            type="radio"
            name={name}
            value="custom"
            checked={custom}
            aria-label={customName}
            onChange={() => setCustomPicked(true)}
          />
          <span aria-hidden="true">{customLabel}</span>
        </label>
      </div>
      {/* Any other number: opens (and closes) smoothly under the track. */}
      <div
        className="wizard-track-more"
        data-open={custom ? '' : undefined}
        inert={!custom}
        aria-hidden={custom ? undefined : true}
      >
        <div className="wizard-track-more-clip">
          <div className="wizard-track-editor">
            <button
              type="button"
              className="wizard-track-step"
              aria-label={less}
              aria-disabled={valid && number <= min}
              onClick={() => onChange((current) => stepped(current, -step))}
            >
              <Icon name="minus" />
            </button>
            <label className="wizard-track-number">
              <input
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                autoComplete="off"
                aria-label={fieldName}
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? errorId : undefined}
                value={value}
                onChange={(event) => onChange(event.target.value)}
                onKeyDown={arrows}
              />
              <span aria-hidden="true">{valid ? unit(number) : ''}</span>
            </label>
            <button
              type="button"
              className="wizard-track-step"
              aria-label={more}
              aria-disabled={valid && number >= max}
              onClick={() => onChange((current) => stepped(current, step))}
            >
              <Icon name="plus" />
            </button>
          </div>
          {error && (
            <p className="field-error" id={errorId}>
              {error}
            </p>
          )}
        </div>
      </div>
      {children}
    </fieldset>
  );
}

/**
 * One of a few named choices on the same track as the numbers above (step 1): a grey track, the
 * white thumb under the one picked. Native radios; what the choice means goes under it.
 */
export function SegmentedChoice<T extends string>({
  name,
  legend,
  options,
  value,
  onChange,
  disabled,
  legendHidden,
  children,
}: {
  name: string;
  legend: string;
  /** The legend for readers only (the options say enough on screen). */
  legendHidden?: boolean;
  /** An icon before a label, the same as the value's mark elsewhere (e.g. a file's role). */
  options: readonly { value: T; label: string; icon?: string }[];
  value: T;
  onChange: (value: T) => void;
  disabled?: boolean;
  children?: ReactNode;
}) {
  const { track, thumb } = useTrackThumb(value);
  return (
    <fieldset className="wizard-track-field" disabled={disabled}>
      <legend className={legendHidden ? 'sr-only' : undefined}>{legend}</legend>
      <div className="wizard-track wizard-track--words" ref={track}>
        <span className="wizard-track-thumb" ref={thumb} aria-hidden="true" />
        {options.map((option) => (
          <label
            key={option.value}
            className="wizard-track-option"
            data-checked={option.value === value ? '' : undefined}
          >
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={option.value === value}
              onChange={() => onChange(option.value)}
            />
            <span>
              {option.icon && <Icon name={option.icon} />}
              {option.label}
            </span>
          </label>
        ))}
      </div>
      {children}
    </fieldset>
  );
}
