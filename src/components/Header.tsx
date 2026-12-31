import { KeyRound, ShieldCheck } from 'lucide-react';
import { type Credentials, providers } from '../lib/llmClient';

export function Header({ credentials, onOpenKey }: { credentials: Credentials | null; onOpenKey: () => void }) {
  return (
    <header className="flex flex-wrap items-center gap-x-6 gap-y-2 border-b bg-panel px-4 py-3 sm:px-6">
      <h1 className="text-xl font-semibold tracking-tight">Leto</h1>
      <p className="hidden text-sm text-soft md:block">Messy text in, validated JSON out.</p>
      <p className="order-last flex w-full items-center gap-2 text-xs text-soft lg:order-none lg:ml-auto lg:w-auto">
        <ShieldCheck size={15} aria-hidden className="shrink-0" />
        Keys stay in sessionStorage. Direct browser-to-provider requests.
      </p>
      <button type="button" className="key ml-auto lg:ml-0" onClick={onOpenKey}>
        <KeyRound size={16} aria-hidden />
        {credentials ? `${providers[credentials.provider].name} key set` : 'Add API key'}
      </button>
    </header>
  );
}
