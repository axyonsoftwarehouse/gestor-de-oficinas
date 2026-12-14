'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useState } from 'react';
import { toast } from 'sonner';
import { apiFetch } from '@/lib/api';
import type { Inspection, InspectionAnswer, InspectionResult } from '@/lib/types';
import { formatDateTime } from '@/lib/format';
import {
  Button,
  Card,
  EmptyState,
  ErrorText,
  Input,
  PageHeader,
  QueryError,
  Select,
  Spinner,
  StatusBadge,
  Textarea,
} from '@/components/ui';
import { APPROVAL_STATUS, INSPECTION_STATUS } from '@/lib/labels';

const RESULTS: { value: InspectionResult; label: string; active: string }[] = [
  { value: 'OK', label: 'OK', active: 'bg-state-success text-white' },
  { value: 'ATTENTION', label: 'Atenção', active: 'bg-state-warning text-ink-strong' },
  { value: 'REPAIR', label: 'Reparar', active: 'bg-state-danger text-white' },
  { value: 'NOT_APPLICABLE', label: 'N/A', active: 'bg-ink-muted text-white' },
];

function AnswerRow({
  inspectionId,
  answer,
  readOnly,
}: {
  inspectionId: string;
  answer: InspectionAnswer;
  readOnly: boolean;
}): JSX.Element {
  const [result, setResult] = useState<InspectionResult>(answer.result);
  const [value, setValue] = useState(answer.value ?? '');
  const [comment, setComment] = useState(answer.comment ?? '');
  const [approval, setApproval] = useState(answer.approvalStatus);

  const save = useMutation({
    mutationFn: (body: Record<string, string>) =>
      apiFetch(`/inspections/${inspectionId}/answers/${answer.questionId}`, {
        method: 'PUT',
        body: JSON.stringify(body),
      }),
    onError: (err) =>
      toast.error(err instanceof Error ? err.message : 'Não foi possível salvar a resposta'),
  });

  const hasOptions = answer.question.options.length > 0;
  const qType = answer.question.type;

  return (
    <div className="rounded-md border border-surface-line p-3">
      <div className="flex items-start justify-between gap-3">
        <div className="text-sm font-medium text-ink">
          {answer.question.label}
          {answer.question.required ? <span className="text-state-danger"> *</span> : null}
        </div>
        <div className="flex flex-wrap gap-1">
          {RESULTS.map((option) => (
            <button
              key={option.value}
              type="button"
              disabled={readOnly}
              aria-pressed={result === option.value}
              onClick={() => {
                setResult(option.value);
                save.mutate({ result: option.value });
              }}
              className={`rounded-full px-2 py-0.5 text-xs disabled:opacity-60 ${
                result === option.value ? option.active : 'bg-surface-page text-ink-muted hover:text-ink'
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-2 grid grid-cols-1 gap-2 md:grid-cols-2">
        {hasOptions ? (
          <Select
            disabled={readOnly}
            value={value}
            onChange={(e) => {
              setValue(e.target.value);
              save.mutate({ value: e.target.value });
            }}
          >
            <option value="">Selecionar…</option>
            {answer.question.options.map((option) => (
              <option key={option.id} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>
        ) : qType === 'BOOLEAN' ? (
          <Select
            disabled={readOnly}
            value={value}
            onChange={(e) => {
              setValue(e.target.value);
              save.mutate({ value: e.target.value });
            }}
          >
            <option value="">Selecionar…</option>
            <option value="true">Sim</option>
            <option value="false">Não</option>
          </Select>
        ) : qType === 'TEXTAREA' ? (
          <Textarea
            disabled={readOnly}
            rows={2}
            placeholder="Valor"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onBlur={() => !readOnly && save.mutate({ value })}
          />
        ) : (
          <Input
            disabled={readOnly}
            type={qType === 'DATE' ? 'date' : qType === 'NUMBER' ? 'number' : 'text'}
            placeholder="Valor"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onBlur={() => !readOnly && save.mutate({ value })}
          />
        )}
        <Input
          disabled={readOnly}
          placeholder="Comentário"
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          onBlur={() => !readOnly && save.mutate({ comment })}
        />
      </div>

      {result === 'REPAIR' ? (
        <div className="mt-2 flex items-center gap-2 text-xs">
          <span className="text-ink-muted">Aprovação do cliente:</span>
          <StatusBadge map={APPROVAL_STATUS} value={approval} />
          {!readOnly ? (
            <>
              <button
                type="button"
                className="underline"
                onClick={() => {
                  setApproval('APPROVED');
                  save.mutate({ approvalStatus: 'APPROVED' });
                }}
              >
                Aprovar
              </button>
              <button
                type="button"
                className="underline"
                onClick={() => {
                  setApproval('REJECTED');
                  save.mutate({ approvalStatus: 'REJECTED' });
                }}
              >
                Rejeitar
              </button>
            </>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

export default function InspectionDetailPage(): JSX.Element {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const qc = useQueryClient();
  const [error, setError] = useState('');

  const inspection = useQuery({
    queryKey: ['inspection', id],
    queryFn: () => apiFetch<Inspection>(`/inspections/${id}`),
    enabled: Boolean(id),
  });

  const complete = useMutation({
    mutationFn: () => apiFetch(`/inspections/${id}/complete`, { method: 'POST' }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['inspection', id] });
      void qc.invalidateQueries({ queryKey: ['inspections'] });
      toast.success('Inspeção concluída');
    },
    onError: (err) => setError(err instanceof Error ? err.message : 'Erro'),
  });

  if (inspection.isLoading) return <Spinner />;
  if (inspection.isError && !inspection.data) {
    return <QueryError error={inspection.error} onRetry={() => void inspection.refetch()} />;
  }
  if (!inspection.data) return <EmptyState message="Inspeção não encontrada." />;

  const data = inspection.data;
  const readOnly = data.status === 'COMPLETED' || data.status === 'CANCELLED';
  const answers = data.answers ?? [];

  const sections = new Map<
    string,
    { title: string; sequence: number; items: InspectionAnswer[] }
  >();
  for (const answer of answers) {
    const section = answer.question.section;
    const key = section?.id ?? 'geral';
    if (!sections.has(key)) {
      sections.set(key, {
        title: section?.title ?? 'Geral',
        sequence: section?.sequence ?? 999,
        items: [],
      });
    }
    sections.get(key)!.items.push(answer);
  }
  const orderedSections = [...sections.values()].sort((a, b) => a.sequence - b.sequence);

  return (
    <div>
      <Link
        href="/inspections"
        className="mb-3 inline-flex items-center gap-1.5 text-sm text-ink-muted hover:text-ink"
      >
        <ArrowLeft size={15} /> Inspeções
      </Link>
      <PageHeader
        title={`Inspeção · ${data.vehicle?.plate ?? ''}`}
        subtitle={
          [
            data.vehicle?.brand?.name,
            data.vehicle?.model?.name,
            data.jobCard?.number ? `OS ${data.jobCard.number}` : null,
          ]
            .filter(Boolean)
            .join(' · ') || 'Checklist'
        }
        actions={
          <div className="flex items-center gap-2">
            <StatusBadge map={INSPECTION_STATUS} value={data.status} />
            {data.status !== 'COMPLETED' ? (
              <Button onClick={() => complete.mutate()} disabled={complete.isPending}>
                Concluir
              </Button>
            ) : null}
          </div>
        }
      />

      <ErrorText>{error}</ErrorText>

      {data.completedAt ? (
        <p className="mb-4 text-xs text-ink-muted">
          Concluída em {formatDateTime(data.completedAt)}
        </p>
      ) : null}

      <div className="space-y-6">
        {orderedSections.map((section) => (
          <Card key={section.title} className="p-4">
            <h2 className="mb-3 text-sm font-semibold text-ink">{section.title}</h2>
            <div className="space-y-3">
              {section.items.map((answer) => (
                <AnswerRow
                  key={answer.id}
                  inspectionId={id}
                  answer={answer}
                  readOnly={readOnly}
                />
              ))}
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
