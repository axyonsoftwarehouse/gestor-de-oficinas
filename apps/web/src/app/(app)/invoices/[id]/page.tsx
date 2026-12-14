'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { apiFetch, apiFetchText } from '@/lib/api';
import type { Invoice } from '@/lib/types';
import { formatMoney, formatDateTime } from '@/lib/format';
import {
  Button,
  Card,
  EmptyState,
  ErrorText,
  Field,
  Input,
  PageHeader,
  QueryError,
  Select,
  Spinner,
  Td,
  Th,
  StatusBadge,
} from '@/components/ui';
import { useConfirm } from '@/components/confirm';
import { INVOICE_STATUS, LINE_TYPE, enumLabel } from '@/lib/labels';

interface PaymentMethodOption {
  id: string;
  name: string;
}

export default function InvoiceDetailPage(): JSX.Element {
  const confirm = useConfirm();
  const params = useParams<{ id: string }>();
  const id = params.id;
  const qc = useQueryClient();
  const [error, setError] = useState('');
  const [payment, setPayment] = useState({ amount: '', methodId: '', reference: '' });

  const invoice = useQuery({
    queryKey: ['invoice', id],
    queryFn: () => apiFetch<Invoice>(`/invoices/${id}`),
    enabled: Boolean(id),
  });

  const paymentMethods = useQuery({
    queryKey: ['payment-methods'],
    queryFn: () => apiFetch<PaymentMethodOption[]>('/payment-methods'),
  });

  const invalidate = (): void => {
    void qc.invalidateQueries({ queryKey: ['invoice', id] });
    void qc.invalidateQueries({ queryKey: ['invoices'] });
    void qc.invalidateQueries({ queryKey: ['reports'] });
  };

  const addPayment = useMutation({
    mutationFn: async () => {
      await apiFetch(`/invoices/${id}/payments`, {
        method: 'POST',
        body: JSON.stringify({
          amount: Number(payment.amount),
          methodId: payment.methodId || undefined,
          reference: payment.reference || undefined,
        }),
      });
    },
    onSuccess: () => {
      setError('');
      invalidate();
      setPayment({ amount: '', methodId: '', reference: '' });
      toast.success('Pagamento registrado');
    },
    onError: (err) => setError(err instanceof Error ? err.message : 'Erro'),
  });

  const issue = useMutation({
    mutationFn: () => apiFetch(`/invoices/${id}/issue`, { method: 'POST' }),
    onSuccess: () => {
      setError('');
      invalidate();
      toast.success('Fatura emitida');
    },
    onError: (err) => setError(err instanceof Error ? err.message : 'Erro'),
  });

  const cancel = useMutation({
    mutationFn: () => apiFetch(`/invoices/${id}/cancel`, { method: 'POST' }),
    onSuccess: () => {
      setError('');
      invalidate();
      toast.success('Fatura cancelada');
    },
    onError: (err) => setError(err instanceof Error ? err.message : 'Erro'),
  });

  async function openDocument(): Promise<void> {
    try {
      const html = await apiFetchText(`/invoices/${id}/document`);
      const url = URL.createObjectURL(new Blob([html], { type: 'text/html' }));
      window.open(url, '_blank', 'noopener,noreferrer');
      window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao abrir documento');
    }
  }

  if (invoice.isLoading) return <Spinner />;
  if (invoice.isError && !invoice.data) {
    return <QueryError error={invoice.error} onRetry={() => void invoice.refetch()} />;
  }
  if (!invoice.data) return <EmptyState message="Fatura não encontrada." />;

  const data = invoice.data;
  const remaining = Math.max(
    0,
    Math.round((Number(data.total) - Number(data.amountPaid)) * 100) / 100,
  );
  const canPay = data.status !== 'PAID' && data.status !== 'CANCELLED' && remaining > 0.009;

  function submitPayment(e: FormEvent): void {
    e.preventDefault();
    if (!payment.amount || Number(payment.amount) <= 0) return;
    addPayment.mutate();
  }

  return (
    <div>
      <Link
        href="/invoices"
        className="mb-3 inline-flex items-center gap-1.5 text-sm text-ink-muted hover:text-ink"
      >
        <ArrowLeft size={15} /> Faturas
      </Link>
      <PageHeader
        title={`Fatura ${data.number}`}
        subtitle={data.customer?.name ?? ''}
        actions={
          <div className="flex items-center gap-2">
            <StatusBadge map={INVOICE_STATUS} value={data.status} />
            <Button variant="secondary" onClick={openDocument}>
              Documento
            </Button>
            <Button
              variant="secondary"
              onClick={() => window.open(`/api/invoices/${id}/pdf`, '_blank', 'noopener,noreferrer')}
            >
              PDF
            </Button>
            {data.status !== 'PAID' && data.status !== 'CANCELLED' ? (
              <Button
                variant="danger"
                disabled={cancel.isPending}
                onClick={async () => {
                  if (await confirm({ title: `Cancelar a fatura ${data.number}?`, confirmLabel: 'Cancelar', tone: 'danger' })) {
                    cancel.mutate();
                  }
                }}
              >
                Cancelar
              </Button>
            ) : null}
          </div>
        }
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="p-4 lg:col-span-2">
          <h2 className="mb-3 text-sm font-semibold text-ink">Itens</h2>
          {!data.lines || data.lines.length === 0 ? (
            <EmptyState message="Sem itens." />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-surface-line">
                    <Th>Descrição</Th>
                    <Th className="text-right">Qtd</Th>
                    <Th className="text-right">Total</Th>
                  </tr>
                </thead>
                <tbody>
                  {data.lines.map((line) => (
                    <tr key={line.id} className="border-b border-surface-line/70">
                      <Td>{line.description ?? enumLabel(LINE_TYPE, line.type)}</Td>
                      <Td className="text-right">{String(line.quantity)}</Td>
                      <Td className="text-right">{formatMoney(line.total)}</Td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <div className="mt-3 space-y-1 text-right text-sm">
            <div>Total: <strong>{formatMoney(data.total)}</strong></div>
            <div>Pago: {formatMoney(data.amountPaid)}</div>
            <div>Em aberto: {formatMoney(remaining)}</div>
          </div>
        </Card>

        <Card className="p-4">
          <h2 className="text-sm font-semibold text-ink">Pagamentos</h2>
          <ErrorText>{error}</ErrorText>
          <ul className="mt-2 space-y-1 text-xs text-ink-muted">
            {data.payments?.length ? (
              data.payments.map((item) => (
                <li key={item.id} className="flex justify-between">
                  <span>{formatDateTime(item.paidAt)}</span>
                  <span>{formatMoney(item.amount)}</span>
                </li>
              ))
            ) : (
              <li>Nenhum pagamento.</li>
            )}
          </ul>

          {canPay ? (
            <form onSubmit={submitPayment} className="mt-4 space-y-3">
              <Field label="Valor">
                <div className="flex gap-2">
                  <Input
                    type="number"
                    step="0.01"
                    min="0.01"
                    max={remaining}
                    placeholder={remaining.toFixed(2)}
                    value={payment.amount}
                    onChange={(e) => setPayment((p) => ({ ...p, amount: e.target.value }))}
                  />
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() =>
                      setPayment((p) => ({ ...p, amount: remaining.toFixed(2) }))
                    }
                  >
                    Saldo
                  </Button>
                </div>
              </Field>
              <Field label="Forma de pagamento">
                <Select
                  value={payment.methodId}
                  onChange={(e) => setPayment((p) => ({ ...p, methodId: e.target.value }))}
                >
                  <option value="">Selecionar…</option>
                  {(paymentMethods.data ?? []).map((method) => (
                    <option key={method.id} value={method.id}>
                      {method.name}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Referência">
                <Input
                  value={payment.reference}
                  onChange={(e) => setPayment((p) => ({ ...p, reference: e.target.value }))}
                />
              </Field>
              <Button
                type="submit"
                disabled={addPayment.isPending || !payment.amount}
                className="w-full"
              >
                Registrar pagamento
              </Button>
            </form>
          ) : null}
          {data.status === 'DRAFT' ? (
            <div className="mt-3">
              <Button
                variant="secondary"
                onClick={() => issue.mutate()}
                disabled={issue.isPending}
                className="w-full"
              >
                Emitir fatura
              </Button>
            </div>
          ) : null}
        </Card>
      </div>
    </div>
  );
}
