import { useEffect, useRef, useState } from 'react';
import { Header } from './components/Header';
import { InputWorkbench } from './components/InputWorkbench';
import { KeyDrawer } from './components/KeyDrawer';
import { OutputWorkbench, type Run } from './components/OutputWorkbench';
import { type Complete, demoComplete, extract } from './lib/extractor';
import { type Credentials, complete, loadCredentials, saveCredentials } from './lib/llmClient';
import { type Preset, presets } from './lib/presets';

export function App() {
  const [preset, setPreset] = useState<Preset>(presets[0]);
  const [text, setText] = useState(presets[0].sample);
  const [credentials, setCredentials] = useState<Credentials | null>(loadCredentials);
  const [drawer, setDrawer] = useState(false);
  const [busy, setBusy] = useState<'demo' | 'live' | null>(null);
  const [run, setRun] = useState<Run | null>(null);
  const [error, setError] = useState<string | null>(null);
  const editor = useRef<HTMLTextAreaElement>(null);
  const output = useRef<HTMLDivElement>(null);

  const start = async (kind: 'demo' | 'live', source: string, send: Complete) => {
    setBusy(kind);
    setRun(null);
    setError(null);
    try {
      setRun({ extraction: await extract(preset, source, send), preset, source, demo: kind === 'demo' });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(null);
    }
  };

  // On a phone the result sits below the source, so bring it into view when it lands.
  useEffect(() => {
    if ((run || error) && !matchMedia('(min-width: 64rem)').matches) {
      output.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [run, error]);

  const runDemo = () => {
    // The demo replays a reply recorded for the sample, so it always runs on the sample.
    setText(preset.sample);
    void start('demo', preset.sample, demoComplete(preset));
  };

  const runLive = () => {
    if (!credentials) setDrawer(true);
    else void start('live', text, (system, messages) => complete(credentials, system, messages));
  };

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Enter' || !(event.metaKey || event.ctrlKey) || busy || drawer) return;
      event.preventDefault();
      if (credentials && text.trim()) runLive();
      else if (!credentials) runDemo();
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  });

  const choosePreset = (next: Preset) => {
    // Keep pasted text when the schema changes. Only an untouched sample is swapped.
    if (!text.trim() || presets.some((p) => p.sample === text)) setText(next.sample);
    setPreset(next);
    setRun(null);
    setError(null);
  };

  const locate = ([from, to]: [number, number]) => {
    const el = editor.current;
    if (!el) return;
    el.focus({ preventScroll: true });
    el.setSelectionRange(from, to);
    const line = text.slice(0, from).split('\n').length - 1;
    const lineHeight = parseFloat(getComputedStyle(el).lineHeight);
    el.scrollTop = Math.max(0, line * lineHeight - el.clientHeight / 2);
    el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  };

  return (
    <div className="flex min-h-dvh flex-col lg:h-dvh">
      <Header credentials={credentials} onOpenKey={() => setDrawer(true)} />
      <main className="grid flex-1 grid-cols-[minmax(0,1fr)] gap-px bg-line lg:min-h-0 lg:grid-cols-2 lg:grid-rows-[minmax(0,1fr)]">
        <InputWorkbench
          preset={preset}
          text={text}
          busy={busy}
          editor={editor}
          onPreset={choosePreset}
          onText={setText}
          onDemo={runDemo}
          onExtract={runLive}
        />
        <div ref={output} className="grid min-h-0 grid-cols-[minmax(0,1fr)]">
          <OutputWorkbench run={run} busy={busy !== null} error={error} sourceEdited={run !== null && run.source !== text} onLocate={locate} />
        </div>
      </main>
      <footer className="flex gap-5 border-t bg-panel px-4 py-2.5 text-xs text-soft sm:px-6">
        <a href="https://madebyjoseph.com" className="hover:text-ink">Made by Joseph <span aria-hidden>♥</span></a>
        <a href="https://github.com/bossgbemi-ship-it/leto" className="underline decoration-line underline-offset-4 hover:text-ink">See the code</a>
      </footer>
      <KeyDrawer
        open={drawer}
        credentials={credentials}
        onClose={() => setDrawer(false)}
        onSave={(value) => {
          setCredentials(value);
          saveCredentials(value);
        }}
      />
    </div>
  );
}
