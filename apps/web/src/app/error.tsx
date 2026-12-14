'use client';

import { AlertTriangle, RotateCcw } from 'lucide-react';
import Link from 'next/link';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}): JSX.Element {
  return (
    <div className="flex min-h-screen items-center justify-center bg-surface-page px-4">
      <div className="w-full max-w-sm rounded-2xl border border-surface-line bg-surface p-8 text-center shadow-card">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-state-danger/10 text-state-danger">
          <AlertTriangle size={24} />
        </span>
        <h1 className="mt-4 text-lg font-semibold text-ink">Algo deu errado</h1>
        <p className="mt-1.5 text-sm text-ink-muted">
          {error.message || 'Ocorreu um erro inesperado ao carregar esta página.'}
        </p>
        <div className="mt-6 flex items-center justify-center gap-2">
          <button
            type="button"
            onClick={() => reset()}
            className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-brand px-4 text-sm font-medium text-white transition hover:bg-brand-dark"
          >
            <RotateCcw size={15} />
            Tentar novamente
          </button>
          <Link
            href="/dashboard"
            className="inline-flex h-10 items-center rounded-lg border border-surface-line bg-surface px-4 text-sm font-medium text-ink hover:bg-surface-page"
          >
            Início
          </Link>
        </div>
      </div>
    </div>
  );
}
