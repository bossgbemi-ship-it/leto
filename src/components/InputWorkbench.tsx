import { FlaskConical, LoaderCircle, Play } from 'lucide-react';
import type { RefObject } from 'react';
import { type Preset, presets } from '../lib/presets';

interface Props {
  preset: Preset;
  text: string;
  busy: 'demo' | 'live' | null;
  editor: RefObject<HTMLTextAreaElement | null>;
  onPreset: (preset: Preset) => void;
  onText: (text: string) => void;
  onDemo: () => void;
  onExtract: () => void;
}

export function InputWorkbench({ preset, text, busy, editor, onPreset, onText, onDemo, onExtract }: Props) {
  const icon = (kind: 'demo' | 'live', idle: React.ReactNode) =>
    busy === kind ? <LoaderCircle size={16} className="animate-spin" aria-hidden /> : idle;

  return (
    <section aria-label="Source text" className="flex min-h-0 flex-col bg-panel">
      <fieldset className="grid grid-cols-3 border-b" disabled={busy !== null}>
        <legend className="sr-only">What kind of text is it?</legend>
        {presets.map((p) => (
          <label
            key={p.id}
            className="grid min-h-12 cursor-pointer place-items-center border-b-2 border-transparent px-1 text-center text-sm text-soft has-checked:border-accent has-checked:font-medium has-checked:text-ink has-focus-visible:outline-2 has-focus-visible:-outline-offset-2 has-focus-visible:outline-accent"
          >
            <input type="radio" name="preset" className="sr-only" checked={p.id === preset.id} onChange={() => onPreset(p)} />
            {p.name}
          </label>
        ))}
      </fieldset>
      <textarea
        ref={editor}
        value={text}
        onChange={(e) => onText(e.target.value)}
        readOnly={busy !== null}
        aria-label="Text to extract from"
        placeholder="Paste an email, a receipt or your notes here."
        spellCheck={false}
        className="h-64 w-full resize-none bg-transparent p-4 font-mono text-base leading-relaxed selection:bg-accent selection:text-on-accent focus-visible:-outline-offset-2 sm:p-6 sm:text-[13px] lg:h-auto lg:flex-1"
      />
      <div className="flex flex-wrap items-center gap-3 border-t p-4 sm:px-6">
        <button type="button" className="key key-main grow sm:grow-0" onClick={onDemo} disabled={busy !== null}>
          {icon('demo', <FlaskConical size={16} aria-hidden />)}
          Run demo (no API key)
        </button>
        <button type="button" className="key grow sm:grow-0" onClick={onExtract} disabled={busy !== null || !text.trim()}>
          {icon('live', <Play size={16} aria-hidden />)}
          Extract with my key
        </button>
        <span className="hidden font-mono text-xs text-soft xl:inline">Ctrl or Cmd + Enter</span>
      </div>
    </section>
  );
}
