'use client';

import { useRef, useState } from 'react';
import Link from 'next/link';
import { useVertical } from '@/lib/vertical-context';
import type { IconType } from 'react-icons';
import type { Program } from '@/lib/data';
import { DEFAULT_TEXT, TOKEN_KEYS, newSurvey, surveyFor, type QType, type Question, type Survey } from '@/lib/surveys';
import {
  Activity,
  Gauge,
  Star,
  ListChecks,
  AlignLeft,
  ToggleLeft,
  GripVertical,
  Trash2,
  ArrowUp,
  ArrowDown,
  Plus,
  X,
  Eye,
  ChevronRight,
  Sparkles,
} from '@/lib/icons';
import { PageHead } from '@/components/console/PageHead';
import { Card } from '@/components/console/ui';

const TYPES: { type: QType; label: string; icon: IconType; desc: string }[] = [
  { type: 'nps', label: 'NPS', icon: Gauge, desc: '0–10 recommend' },
  { type: 'rating', label: 'Rating', icon: Star, desc: '1–5 stars' },
  { type: 'effort', label: 'Effort', icon: Activity, desc: '1–7 ease' },
  { type: 'choice', label: 'Multiple choice', icon: ListChecks, desc: 'Pick one' },
  { type: 'text', label: 'Open text', icon: AlignLeft, desc: 'Free response' },
  { type: 'yesno', label: 'Yes / No', icon: ToggleLeft, desc: 'Binary' },
];
const META = Object.fromEntries(TYPES.map((t) => [t.type, t])) as Record<QType, (typeof TYPES)[number]>;

// Customer effort runs 1 (very easy) to 7 (very difficult): lower is better.
const EFFORT_ENDS = ['Very easy', 'Very difficult'];

const skipOptions = (q: Question): string[] =>
  q.type === 'nps'
    ? ['Detractors (0–6)']
    : q.type === 'yesno'
      ? ['No']
      : q.type === 'choice'
        ? q.options ?? []
        : [];

type Edit = { program: Program; slug: string } | null;

/**
 * The survey builder. With no program it starts a new survey from the
 * vertical's template; with one it opens that program's live questionnaire.
 */
export function SurveyBuilder({ edit }: { edit: Edit }) {
  const { vertical } = useVertical();
  const survey = (edit && surveyFor(edit.program, vertical.survey)) ?? newSurvey(vertical.survey);
  // The vertical is read from storage after the first render; starting over
  // when it changes keeps the template in step with the industry.
  return <Editor key={vertical.id} initial={survey} edit={edit} />;
}

function Editor({ initial, edit }: { initial: Survey; edit: Edit }) {
  const { orgName, vertical } = useVertical();
  const tokenVals: Record<string, string> = {
    '{{first_name}}': 'Jordan',
    '{{location}}': Object.values(vertical.stores)[0]?.name ?? orgName,
    '{{brand}}': orgName,
  };
  const pipe = (s: string) => TOKEN_KEYS.reduce((a, k) => a.split(k).join(tokenVals[k]), s);
  const seq = useRef(initial.questions.length + 1);
  const [name, setName] = useState(initial.name);
  const [questions, setQuestions] = useState<Question[]>(initial.questions);
  const [activeId, setActiveId] = useState<string>(initial.questions[0]?.id ?? '');
  const [saved, setSaved] = useState(false);
  // Below lg, the questions or the preview, not both.
  const [pane, setPane] = useState<'edit' | 'preview'>('edit');

  const update = (id: string, patch: Partial<Question>) =>
    setQuestions((qs) => qs.map((q) => (q.id === id ? { ...q, ...patch } : q)));
  const remove = (id: string) => setQuestions((qs) => qs.filter((q) => q.id !== id));
  const move = (id: string, dir: -1 | 1) =>
    setQuestions((qs) => {
      const i = qs.findIndex((q) => q.id === id);
      const j = i + dir;
      if (i < 0 || j < 0 || j >= qs.length) return qs;
      const next = [...qs];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });
  const add = (type: QType) => {
    const id = `q${seq.current++}`;
    setQuestions((qs) => [
      ...qs,
      { id, type, text: DEFAULT_TEXT[type], required: true, options: type === 'choice' ? ['Option 1', 'Option 2'] : undefined, skip: null },
    ]);
    setActiveId(id);
  };
  const insertToken = (token: string) =>
    setQuestions((qs) => qs.map((q) => (q.id === activeId ? { ...q, text: `${q.text} ${token}` } : q)));

  return (
    <div>
      {edit && (
        <Link href={`/programs/${edit.slug}`} className="mb-3 inline-flex items-center gap-1 text-sm text-muted hover:text-foreground">
          <ChevronRight className="h-4 w-4 rotate-180" /> {edit.program.name}
        </Link>
      )}
      <PageHead
        dockActions
        title={edit ? 'Edit survey' : 'Design a survey'}
        subtitle={
          edit
            ? 'Changes apply to new invitations. Responses already collected keep the questions they answered.'
            : 'Build the questionnaire, add logic, and preview it exactly as customers will see it.'
        }
        actions={
          <>
            <Link href={edit ? `/programs/${edit.slug}` : '/programs'} className="rounded-lg border px-3 py-2 text-sm font-medium text-muted transition hover:bg-black/[0.03]">
              Cancel
            </Link>
            <button
              onClick={() => {
                setSaved(true);
                window.setTimeout(() => setSaved(false), 2200);
              }}
              className="inline-flex items-center gap-2 rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white transition hover:brightness-110"
            >
              {edit ? (saved ? 'Saved ✓' : 'Save changes') : saved ? 'Published ✓' : 'Publish survey'}
            </button>
          </>
        }
      />

      <div role="group" aria-label="View" className="mb-4 flex rounded-lg border bg-card p-0.5 lg:hidden">
        {(['edit', 'preview'] as const).map((p) => (
          <button
            key={p}
            onClick={() => setPane(p)}
            aria-pressed={pane === p}
            className={`min-h-11 flex-1 rounded-md text-sm font-medium transition ${pane === p ? 'bg-brand text-white' : 'text-muted'}`}
          >
            {p === 'edit' ? 'Questions' : 'Preview'}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_420px]">
        {/* Builder */}
        <div className={`space-y-4 ${pane === 'edit' ? '' : 'max-lg:hidden'}`}>
          <Card className="p-4">
            <label className="block text-xs font-medium text-muted">Survey name</label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1 w-full rounded-lg border bg-background px-3 py-2 text-sm font-medium outline-none focus:border-brand"
            />
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-medium text-muted">Insert:</span>
              {TOKEN_KEYS.map((k) => (
                <button
                  key={k}
                  onClick={() => insertToken(k)}
                  className="rounded-md bg-brand-soft px-2 py-0.5 max-sm:min-h-9 text-[11px] font-medium text-brand transition hover:brightness-95"
                  title={`Personalises to “${tokenVals[k]}”`}
                >
                  {k}
                </button>
              ))}
              <span className="text-[11px] text-muted">→ added to the selected question</span>
            </div>
          </Card>

          {questions.map((q, i) => {
            const M = META[q.type];
            const active = q.id === activeId;
            const skips = skipOptions(q);
            return (
              <Card key={q.id} className={`p-4 transition ${active ? 'ring-2 ring-brand/30' : ''}`}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <GripVertical className="h-4 w-4 text-subtle max-sm:hidden" />
                    <span className="inline-flex items-center gap-1.5 rounded-md bg-brand-soft px-2 py-0.5 text-xs font-medium text-brand">
                      <M.icon className="h-3.5 w-3.5" /> {M.label}
                    </span>
                    <span className="text-xs text-muted">Q{i + 1}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <button onClick={() => move(q.id, -1)} disabled={i === 0} aria-label="Move up" className="rounded p-1 max-sm:p-3 text-muted transition hover:bg-black/[0.04] disabled:opacity-30">
                      <ArrowUp className="h-4 w-4" />
                    </button>
                    <button onClick={() => move(q.id, 1)} disabled={i === questions.length - 1} aria-label="Move down" className="rounded p-1 max-sm:p-3 text-muted transition hover:bg-black/[0.04] disabled:opacity-30">
                      <ArrowDown className="h-4 w-4" />
                    </button>
                    <button onClick={() => remove(q.id)} aria-label="Delete question" className="rounded p-1 max-sm:p-3 text-muted transition hover:bg-neg/10 hover:text-neg-ink">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <input
                  value={q.text}
                  onFocus={() => setActiveId(q.id)}
                  onChange={(e) => update(q.id, { text: e.target.value })}
                  className="mt-3 w-full rounded-lg border bg-background px-3 py-2 text-sm outline-none focus:border-brand"
                />

                {/* type-specific config */}
                {q.type === 'choice' && (
                  <div className="mt-3 space-y-2">
                    {(q.options ?? []).map((opt, oi) => (
                      <div key={oi} className="flex items-center gap-2">
                        <span className="h-3.5 w-3.5 rounded-full border" />
                        <input
                          value={opt}
                          onChange={(e) => {
                            const val = e.target.value;
                            update(q.id, {
                              options: (q.options ?? []).map((o, k) => (k === oi ? val : o)),
                              // keep skip logic pointed at the same option after a rename
                              skip: q.skip === opt ? val : q.skip,
                            });
                          }}
                          className="min-w-0 flex-1 rounded-md border bg-background px-2.5 py-1.5 text-sm outline-none focus:border-brand"
                        />
                        <button
                          onClick={() =>
                            update(q.id, {
                              options: (q.options ?? []).filter((_, k) => k !== oi),
                              skip: q.skip === opt ? null : q.skip,
                            })
                          }
                          aria-label="Remove option"
                          className="rounded p-1 max-sm:p-3 text-subtle transition hover:text-neg-ink"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                    <button
                      onClick={() => update(q.id, { options: [...(q.options ?? []), `Option ${(q.options?.length ?? 0) + 1}`] })}
                      className="inline-flex items-center gap-1 text-xs font-medium text-brand hover:underline max-sm:min-h-11"
                    >
                      <Plus className="h-3.5 w-3.5" /> Add option
                    </button>
                  </div>
                )}
                {q.type === 'nps' && (
                  <div className="mt-3 flex gap-1">
                    {Array.from({ length: 11 }, (_, n) => (
                      <span key={n} className="grid h-7 flex-1 place-items-center rounded border bg-background text-[11px] text-muted">
                        {n}
                      </span>
                    ))}
                  </div>
                )}
                {q.type === 'rating' && (
                  <div className="mt-3 flex gap-1">
                    {Array.from({ length: 5 }, (_, n) => (
                      <Star key={n} className="h-5 w-5 text-subtle" />
                    ))}
                  </div>
                )}
                {q.type === 'effort' && <EffortScale muted />}
                {q.type === 'yesno' && (
                  <div className="mt-3 flex gap-2">
                    {['Yes', 'No'].map((y) => (
                      <span key={y} className="rounded-lg border bg-background px-4 py-1.5 text-sm text-muted">
                        {y}
                      </span>
                    ))}
                  </div>
                )}

                {/* footer: required + skip logic */}
                <div className="mt-3 flex flex-wrap items-center gap-4 border-t pt-3">
                  <label className="flex cursor-pointer items-center gap-2 text-xs text-muted">
                    <input
                      type="checkbox"
                      checked={q.required}
                      onChange={(e) => update(q.id, { required: e.target.checked })}
                      className="h-3.5 w-3.5 accent-[var(--brand)]"
                    />
                    Required
                  </label>
                  {skips.length > 0 && (
                    <label className="flex items-center gap-2 text-xs text-muted">
                      <span className="inline-flex items-center gap-1">
                        <ChevronRight className="h-3.5 w-3.5" /> Skip to end if
                      </span>
                      <select
                        value={q.skip ?? ''}
                        onChange={(e) => update(q.id, { skip: e.target.value || null })}
                        className="rounded-md border bg-background px-2 py-1 text-xs outline-none focus:border-brand"
                      >
                        <option value="">— no logic —</option>
                        {skips.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </label>
                  )}
                </div>
              </Card>
            );
          })}

          {/* Add question */}
          <Card className="p-4">
            <p className="mb-2 text-xs font-medium text-muted">Add a question</p>
            <div className="flex flex-wrap gap-2">
              {TYPES.map((t) => (
                <button
                  key={t.type}
                  onClick={() => add(t.type)}
                  className="inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium transition hover:border-brand hover:text-brand"
                >
                  <t.icon className="h-4 w-4" /> {t.label}
                </button>
              ))}
            </div>
          </Card>
        </div>

        {/* Live preview */}
        <div className={`lg:sticky lg:top-6 lg:self-start ${pane === 'preview' ? '' : 'max-lg:hidden'}`}>
          <div className="mb-2 flex items-center gap-1.5 text-xs font-medium text-muted">
            <Eye className="h-3.5 w-3.5" /> Live preview
          </div>
          <Card className="overflow-hidden">
            <div className="border-b bg-brand p-5 text-white">
              <p className="text-xs font-medium uppercase tracking-wide text-white/70">{orgName}</p>
              <h3 className="mt-1 font-semibold">{name || 'Untitled survey'}</h3>
            </div>
            <div className="space-y-6 p-5">
              {questions.map((q, i) => (
                <div key={q.id}>
                  <p className="text-sm font-medium">
                    {i + 1}. {pipe(q.text)}
                    {q.required && <span className="text-neg-ink"> *</span>}
                  </p>
                  <div className="mt-2">
                    {q.type === 'nps' && (
                      <div className="flex gap-1">
                        {Array.from({ length: 11 }, (_, n) => (
                          <span key={n} className="grid h-7 flex-1 place-items-center rounded border text-[11px] transition hover:border-brand hover:text-brand">
                            {n}
                          </span>
                        ))}
                      </div>
                    )}
                    {q.type === 'rating' && (
                      <div className="flex gap-1">
                        {Array.from({ length: 5 }, (_, n) => (
                          <Star key={n} className="h-6 w-6 text-subtle transition hover:fill-neu hover:text-neu" />
                        ))}
                      </div>
                    )}
                    {q.type === 'effort' && <EffortScale />}
                    {q.type === 'choice' &&
                      (q.options ?? []).map((o) => (
                        <label key={o} className="mt-1.5 flex items-center gap-2 rounded-lg border px-3 py-2 text-sm">
                          <span className="h-3.5 w-3.5 rounded-full border" /> {pipe(o)}
                        </label>
                      ))}
                    {q.type === 'text' && (
                      <div className="rounded-lg border bg-background px-3 py-2 text-sm text-subtle">Type your answer…</div>
                    )}
                    {q.type === 'yesno' && (
                      <div className="flex gap-2">
                        {['Yes', 'No'].map((y) => (
                          <span key={y} className="flex-1 rounded-lg border py-2 text-center text-sm transition hover:border-brand hover:text-brand">
                            {y}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                  {q.skip && (
                    <p className="mt-1.5 flex items-center gap-1 text-[11px] text-muted">
                      <ChevronRight className="h-3 w-3" /> If “{q.skip}”, skip to thank-you
                    </p>
                  )}
                </div>
              ))}
              {questions.length === 0 && (
                <p className="py-8 text-center text-sm text-muted">Add a question to preview your survey.</p>
              )}
              <button className="inline-flex items-center gap-2 rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white">
                <Sparkles className="h-4 w-4" /> Submit
              </button>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}

function EffortScale({ muted = false }: { muted?: boolean }) {
  return (
    <div className={muted ? 'mt-3' : ''}>
      <div className="flex gap-1">
        {Array.from({ length: 7 }, (_, n) => (
          <span
            key={n}
            className={`grid h-7 flex-1 place-items-center rounded border text-[11px] ${
              muted ? 'bg-background text-muted' : 'transition hover:border-brand hover:text-brand'
            }`}
          >
            {n + 1}
          </span>
        ))}
      </div>
      <div className="mt-1 flex justify-between text-[11px] text-muted">
        {EFFORT_ENDS.map((e) => (
          <span key={e}>{e}</span>
        ))}
      </div>
    </div>
  );
}
