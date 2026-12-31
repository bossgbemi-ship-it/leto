import { Check, Copy, Download, TriangleAlert } from 'lucide-react';
import { useState } from 'react';
import { download, toCsv, toJson } from '../lib/exportUtils';
import { type Extraction, type FieldEvidence, traceFields } from '../lib/extractor';
import type { Preset } from '../lib/presets';

export interface Run {
  extraction: Extraction;
  preset: Preset;
  source: string;
  demo: boolean;
}

const labels = {
  validated: 'Validated (Pass 1)',
  repaired: 'Auto-Repaired (Pass 2)',
  failed: 'Validation Failed',
};

interface Props {
  run: Run | null;
  busy: boolean;
  error: string | null;
  sourceEdited: boolean;
  onLocate: (span: [number, number]) => void;
}

export function OutputWorkbench({ run, busy, error, sourceEdited, onLocate }: Props) {
  const [view, setView] = useState<'fields' | 'json'>('fields');
  const [copied, setCopied] = useState<'yes' | 'blocked' | null>(null);

  if (error) {
    return (
      <section aria-label="Result" role="alert" className="grid content-center gap-2 bg-ground p-6 sm:p-10">
        <TriangleAlert className="text-bad" aria-hidden />
        <h2 className="text-lg font-semibold">The extraction did not finish</h2>
        <p className="max-w-prose text-soft">{error}</p>
      </section>
    );
  }

  if (!run) {
    return (
      <section aria-label="Result" aria-busy={busy} className="grid min-h-56 content-center gap-2 bg-ground p-6 sm:p-10">
        <h2 className="text-lg font-semibold">{busy ? 'Reading the text' : 'Nothing extracted yet'}</h2>
        <p className="max-w-prose text-soft">
          {busy
            ? 'The reply is checked against the schema as soon as it arrives.'
            : 'Run the demo to see a sample go through. The receipt sample fails validation on purpose, then repairs itself.'}
        </p>
      </section>
    );
  }

  const { extraction, preset, source, demo } = run;
  const { status, data, attempts } = extraction;
  const fields = data ? traceFields(data, source) : [];
  const filled = fields.filter((f) => f.value !== null);
  const found = filled.filter((f) => f.span).length;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(toJson(data));
      setCopied('yes');
    } catch {
      setCopied('blocked');
    }
    setTimeout(() => setCopied(null), 1800);
  };

  return (
    <section aria-label="Result" className="flex min-h-0 flex-col bg-ground">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-b px-4 py-3 sm:px-6">
        <p role="status" className={`flex items-center gap-2 text-sm font-semibold ${status === 'failed' ? 'text-bad' : ''}`}>
          {status === 'failed' ? <TriangleAlert size={16} aria-hidden /> : <Check size={16} className="text-accent" aria-hidden />}
          {labels[status]}
        </p>
        <p className="font-mono text-xs text-soft tabular-nums">
          {data && `${found} of ${filled.length} values found word for word`}
        </p>
        {demo && <p className="text-xs text-soft lg:ml-auto">Demo: recorded reply, real validation</p>}
      </div>

      <div className="min-h-0 flex-1 lg:overflow-y-auto">
        <details className="border-b" open={status !== 'validated'}>
          <summary className="flex min-h-11 items-center px-4 text-sm font-medium sm:px-6">Validation log</summary>
          <ol className="grid gap-4 px-4 pb-5 sm:px-6">
            {attempts.map((a) => (
              <li key={a.pass} className="font-mono text-xs leading-relaxed">
                <p className="tabular-nums">
                  Pass {a.pass}, {a.ms} ms: {a.issues.length === 0 ? 'every field matches the schema' : `${a.issues.length} ${a.issues.length === 1 ? 'error' : 'errors'}`}
                </p>
                {a.issues.map((issue) => (
                  <p key={issue.path + issue.message} className="mt-1 break-words text-bad">{issue.path}: {issue.message}</p>
                ))}
                {a.issues.length > 0 && (
                  <details className="mt-1 text-soft">
                    <summary className="min-h-8 py-1.5">Show the raw reply</summary>
                    <pre className="whitespace-pre-wrap break-words">{a.raw}</pre>
                  </details>
                )}
              </li>
            ))}
          </ol>
        </details>
        {data && (
          <>
            <div className="flex border-b" role="group" aria-label="Result view">
              {(['fields', 'json'] as const).map((v) => (
                <button
                  key={v}
                  type="button"
                  aria-pressed={view === v}
                  onClick={() => setView(v)}
                  className="min-h-11 border-b-2 border-transparent px-4 text-sm text-soft aria-pressed:border-accent aria-pressed:font-medium aria-pressed:text-ink sm:px-6"
                >
                  {v === 'fields' ? 'Fields' : 'JSON'}
                </button>
              ))}
            </div>
            {view === 'fields' ? (
              <ul>
                {fields.map((f) => (
                  <Field key={f.path} field={f} canLocate={!sourceEdited} onLocate={onLocate} />
                ))}
              </ul>
            ) : (
              <pre className="overflow-x-auto p-4 font-mono text-[13px] leading-relaxed sm:p-6">{toJson(data)}</pre>
            )}
          </>
        )}
      </div>

      {data && (
        <div className="flex flex-wrap gap-3 border-t bg-panel p-4 sm:px-6">
          <button type="button" className="key grow sm:grow-0" onClick={copy}>
            {copied === 'yes' ? <Check size={16} aria-hidden /> : <Copy size={16} aria-hidden />}
            <span aria-live="polite">{copied === 'yes' ? 'Copied' : copied === 'blocked' ? 'Copy blocked' : 'Copy JSON'}</span>
          </button>
          <button type="button" className="key grow sm:grow-0" onClick={() => download(`leto-${preset.id}.csv`, 'text/csv', toCsv(preset, data))}>
            <Download size={16} aria-hidden />
            Export CSV
          </button>
          <button type="button" className="key grow sm:grow-0" onClick={() => download(`leto-${preset.id}.json`, 'application/json', toJson(data))}>
            <Download size={16} aria-hidden />
            Download JSON
          </button>
        </div>
      )}
    </section>
  );
}

function Field({ field, canLocate, onLocate }: { field: FieldEvidence; canLocate: boolean; onLocate: Props['onLocate'] }) {
  const { path, value, span } = field;
  const note = value === null ? 'Not in the text' : span ? 'Found in text' : 'Reworded, check it';
  const body = (
    <>
      <span className="font-mono text-xs break-all text-soft">{path}</span>
      <span className="text-[15px] break-words">{value === null ? <span className="text-soft">null</span> : String(value)}</span>
      <span className={`text-xs ${span ? 'text-soft' : 'font-medium text-ink'}`}>{note}</span>
    </>
  );
  const grid = 'grid w-full gap-x-4 gap-y-0.5 px-4 py-3 text-left sm:grid-cols-[11rem_1fr_auto] sm:items-baseline sm:px-6';
  return (
    <li className="border-b last:border-0">
      {span && canLocate ? (
        <button type="button" className={`${grid} hover:bg-panel focus-visible:-outline-offset-2`} onClick={() => onLocate(span)} title="Show where this came from">
          {body}
        </button>
      ) : (
        <div className={grid}>{body}</div>
      )}
    </li>
  );
}
