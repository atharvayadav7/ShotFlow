import { useState } from 'react';
import { parseTags } from '../../utils/tags';

interface Props {
  tags: string[];
  onChange: (tags: string[]) => void;
}

/** Keeps the text as it is typed and turns it into tags when the field is left or Enter is pressed. */
export const TagsInput = ({ tags, onChange }: Props) => {
  const [draft, setDraft] = useState<string | null>(null);
  const saved = tags.join(', ');

  const commit = () => {
    if (draft === null) return;
    const next = parseTags(draft);
    if (next.join(', ') !== saved) onChange(next);
    setDraft(null);
  };

  return (
    <input
      value={draft ?? saved}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => { if (e.key === 'Enter') commit(); }}
      className="void-input text-[10px] py-1 px-2 w-full"
      placeholder="Tags (comma-separated)"
      title="Tags"
    />
  );
};
