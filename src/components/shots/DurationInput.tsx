import { useState } from 'react';
import { normalizeDuration } from '../../utils/duration';

interface Props {
  value: number;
  onCommit: (duration: number) => void;
  className?: string;
  title?: string;
}

export const DurationInput = ({ value, onCommit, className, title }: Props) => {
  const [draft, setDraft] = useState(String(value));
  const [editing, setEditing] = useState(false);

  const commit = () => {
    const duration = normalizeDuration(draft);
    setDraft(String(duration));
    setEditing(false);
    onCommit(duration);
  };

  return (
    <input
      type="number"
      value={editing ? draft : String(value)}
      onFocus={() => {
        setDraft(String(value));
        setEditing(true);
      }}
      onChange={(event) => setDraft(event.target.value)}
      onBlur={commit}
      onKeyDown={(event) => {
        if (event.key === 'Enter') event.currentTarget.blur();
      }}
      className={className}
      min={0.5}
      step={0.5}
      title={title}
    />
  );
};
