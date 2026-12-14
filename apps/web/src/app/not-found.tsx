import { FileQuestion } from 'lucide-react';
import Link from 'next/link';

export default function NotFound(): JSX.Element {
  return (
    <div className="flex min-h-screen items-center justify-center bg-surface-page px-4">
      <div className="w-full max-w-sm rounded-2xl border border-surface-line bg-surface p-8 text-center shadow-card">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-brand-soft text-brand">
          <FileQuestion size={24} />
        </span>
        <h1 className="mt-4 text-lg font-semibold text-ink">Página não encontrada</h1>
        <p className="mt-1.5 text-sm text-ink-muted">
          O endereço acessado não existe ou foi movido.
        </p>
        <Link
          href="/dashboard"
          className="mt-6 inline-flex h-10 items-center justify-center rounded-lg bg-brand px-4 text-sm font-medium text-white transition hover:bg-brand-dark"
        >
          Voltar ao início
        </Link>
      </div>
    </div>
  );
}
