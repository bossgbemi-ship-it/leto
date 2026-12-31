import { X } from 'lucide-react';
import { type FormEvent, useEffect, useRef, useState } from 'react';
import { type Credentials, type ProviderId, providers } from '../lib/llmClient';

interface Props {
  open: boolean;
  credentials: Credentials | null;
  onSave: (value: Credentials | null) => void;
  onClose: () => void;
}

export function KeyDrawer({ open, credentials, onSave, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [provider, setProvider] = useState<ProviderId>(credentials?.provider ?? 'openai');
  const [model, setModel] = useState(credentials?.model ?? providers.openai.model);
  const [key, setKey] = useState(credentials?.key ?? '');

  useEffect(() => {
    if (open) dialog.current?.showModal();
    else dialog.current?.close();
  }, [open]);

  const choose = (next: ProviderId) => {
    setProvider(next);
    setModel(providers[next].model);
    setKey(credentials?.provider === next ? credentials.key : '');
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    onSave({ provider, model: model.trim(), key: key.trim() });
    onClose();
  };

  return (
    <dialog
      ref={dialog}
      onClose={onClose}
      onClick={(event) => event.target === dialog.current && onClose()}
      aria-labelledby="key-title"
      className="m-0 ml-auto h-dvh max-h-none w-full max-w-md border-l bg-panel p-0 text-ink backdrop:bg-black/50"
    >
      <form onSubmit={submit} className="flex min-h-full flex-col gap-5 p-6">
        <div className="flex items-center justify-between">
          <h2 id="key-title" className="text-lg font-semibold">Your API key</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="grid size-11 place-items-center">
            <X size={20} aria-hidden />
          </button>
        </div>
        <label className="grid gap-1.5 text-sm font-medium">
          Provider
          <select className="field" value={provider} onChange={(e) => choose(e.target.value as ProviderId)}>
            {Object.entries(providers).map(([id, p]) => (
              <option key={id} value={id}>{p.name}</option>
            ))}
          </select>
        </label>
        <label className="grid gap-1.5 text-sm font-medium">
          Model
          <input className="field font-mono" value={model} onChange={(e) => setModel(e.target.value)} required spellCheck={false} autoCapitalize="off" />
        </label>
        <label className="grid gap-1.5 text-sm font-medium">
          Key
          <input
            className="field font-mono"
            type="password"
            value={key}
            onChange={(e) => setKey(e.target.value)}
            placeholder={providers[provider].keyHint}
            required
            autoComplete="off"
          />
        </label>
        <p className="text-sm leading-relaxed text-soft">
          The key is kept in this tab and erased when the tab closes. Your text and key go straight to {providers[provider].name}, which bills your account. Use a key with a spending limit.
        </p>
        <div className="flex gap-3">
          <button className="key key-main flex-1">Save key</button>
          {credentials && (
            <button type="button" className="key" onClick={() => { setKey(''); onSave(null); onClose(); }}>
              Remove key
            </button>
          )}
        </div>
      </form>
    </dialog>
  );
}
