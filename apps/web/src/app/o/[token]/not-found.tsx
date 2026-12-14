import { Clock } from 'lucide-react';

export default function PublicQuotationNotFound(): JSX.Element {
  return (
    <div className="flex min-h-screen items-center justify-center bg-surface-page px-4">
      <div className="w-full max-w-sm rounded-2xl border border-surface-line bg-surface p-8 text-center shadow-card">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-state-warning/20 text-state-warning-ink">
          <Clock size={24} />
        </span>
        <h1 className="mt-4 text-lg font-semibold text-ink">
          Link de orçamento indisponível
        </h1>
        <p className="mt-1.5 text-sm text-ink-muted">
          Este link pode ter expirado ou não ser mais válido. Entre em contato com a oficina
          para receber um novo link.
        </p>
      </div>
    </div>
  );
}
