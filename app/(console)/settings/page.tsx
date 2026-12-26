'use client';

import { useMemo, useState } from 'react';
import { useStored } from '@/lib/local-store';
import { Sparkles, Bell, Users, Building2, X, Plus, Route } from '@/lib/icons';
import { PageHead } from '@/components/console/PageHead';
import { Card } from '@/components/console/ui';
import { IntegrationsPanel } from '@/components/console/IntegrationsPanel';
import { RESPONSES } from '@/lib/data';
import { useVertical } from '@/lib/vertical-context';
import { VERTICALS, VERTICAL_IDS } from '@/lib/verticals';
import {
  TONES,
  parseVoice,
  VOICE_KEY,
  saveVoice,
  resetVoice,
  draftReply,
  type BrandVoice,
} from '@/lib/reply';

// A real detractor row, so the live preview shows the voice on a hard case.
const SAMPLE = RESPONSES.find((r) => r.verbatim.startsWith('Rude staff')) ?? RESPONSES[0];

const TEAM = [
  { name: 'Avery Rowe', role: 'Admin', email: 'avery.rowe@solestripe.com' },
  { name: 'M. Reyes', role: 'CX Lead', email: 'm.reyes@solestripe.com' },
  { name: 'J. Chen', role: 'Analyst', email: 'j.chen@solestripe.com' },
  { name: 'R. Patel', role: 'Analyst', email: 'r.patel@solestripe.com' },
  { name: 'S. Okafor', role: 'Analyst', email: 's.okafor@solestripe.com' },
];

const initials = (name: string) => name.replace('.', '').split(' ').map((w) => w[0]).join('');

export default function SettingsPage() {
  const { verticalId, setVerticalId, orgName, setOrgName } = useVertical();
  // The saved voice comes from localStorage; edits live in a draft until saved.
  const storedRaw = useStored(VOICE_KEY);
  const stored = useMemo(() => parseVoice(storedRaw), [storedRaw]);
  const [draft, setDraft] = useState<BrandVoice | null>(null);
  const voice = draft ?? stored;
  const [alerts, setAlerts] = useState({ detractor: true, digest: true, cases: false });
  const [saved, setSaved] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);


  const set = <K extends keyof BrandVoice>(key: K, value: BrandVoice[K]) =>
    setDraft((v) => ({ ...(v ?? stored), [key]: value }));

  const preview = useMemo(() => draftReply(SAMPLE, voice, voice.defaultTone, 0), [voice]);

  const save = () => {
    saveVoice(voice);
    setDraft(null);
    setSaved(true);
    window.setTimeout(() => setSaved(false), 2200);
  };
  // Reset asks once: the first click arms it, the second wipes the saved voice.
  const reset = () => {
    if (!confirmReset) {
      setConfirmReset(true);
      window.setTimeout(() => setConfirmReset(false), 4000);
      return;
    }
    setConfirmReset(false);
    resetVoice();
    setDraft(null);
  };

  return (
    <div>
      <PageHead
        title="Settings"
        dockActions
        subtitle="Configure how Sentia works for SoleStripe."
        actions={
          <>
            <button
              type="button"
              onClick={reset}
              className={`rounded-lg border px-3 py-2 text-sm font-medium transition ${
                confirmReset ? 'border-neg/40 bg-neg/10 text-neg-ink' : 'text-muted hover:bg-black/[0.03]'
              }`}
            >
              {confirmReset ? 'Click again to reset' : 'Reset to default'}
            </button>
            <button
              onClick={save}
              className="inline-flex items-center gap-2 rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white transition hover:brightness-110"
            >
              {saved ? 'Saved ✓' : 'Save changes'}
            </button>
          </>
        }
      />

      {/* Industry vertical — the tenant profile everything derives from */}
      <Card className="mb-4 p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-brand-soft text-brand">
            <Route className="h-5 w-5" />
          </span>
          <div>
            <h2 className="font-semibold">Workspace &amp; vertical</h2>
            <p className="text-sm text-muted">
              Switching the vertical re-derives review sources, field labels, journey stages, departments, and the
              benchmark cohort across Sentia.
            </p>
          </div>
        </div>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-muted">Industry vertical</span>
            <select
              value={verticalId}
              onChange={(e) => setVerticalId(e.target.value)}
              className="w-full rounded-lg border bg-background px-3 py-2 text-sm outline-none focus:border-brand"
            >
              {VERTICAL_IDS.map((id) => (
                <option key={id} value={id}>
                  {VERTICALS[id].name}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-muted">Organization name</span>
            <input
              value={orgName}
              onChange={(e) => setOrgName(e.target.value)}
              className="w-full rounded-lg border bg-background px-3 py-2 text-sm outline-none focus:border-brand"
            />
          </label>
        </div>
      </Card>

      {/* Brand voice — the profile the reply assistant writes in */}
      <Card className="mb-4 p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-brand-soft text-brand">
            <Sparkles className="h-5 w-5" />
          </span>
          <div>
            <h2 className="font-semibold">Brand voice</h2>
            <p className="text-sm text-muted">
              The AI reply assistant writes every draft in this voice. Edit it and the preview updates live.
            </p>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Editor */}
          <div className="space-y-5">
            <div>
              <p className="mb-1.5 text-xs font-medium text-muted">Default tone</p>
              <div className="flex rounded-lg border bg-background p-0.5">
                {TONES.map((t) => (
                  <button
                    key={t.id}
                    onClick={() => set('defaultTone', t.id)}
                    className={`flex-1 rounded-md px-3 py-1.5 max-sm:min-h-11 text-sm font-medium transition ${
                      voice.defaultTone === t.id ? 'bg-brand text-white' : 'text-muted hover:text-foreground'
                    }`}
                  >
                    {t.id}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Signs off as (warm tones)">
                <input
                  value={voice.signature}
                  onChange={(e) => set('signature', e.target.value)}
                  className="w-full rounded-lg border bg-background px-3 py-2 text-sm outline-none focus:border-brand"
                />
              </Field>
              <Field label="Sender name (formal tone)">
                <input
                  value={voice.senderName}
                  onChange={(e) => set('senderName', e.target.value)}
                  className="w-full rounded-lg border bg-background px-3 py-2 text-sm outline-none focus:border-brand"
                />
              </Field>
            </div>

            <ToggleRow
              label="Address customers by first name"
              desc="Greet with “Hi Jordan,” instead of “Hi there,”."
              checked={voice.useFirstName}
              onChange={(v) => set('useFirstName', v)}
            />

            <ChipEditor
              label="Always"
              hint="Principles every draft follows."
              tone="brand"
              values={voice.doPhrases}
              onChange={(vals) => set('doPhrases', vals)}
              placeholder="Add a principle…"
            />
            <ChipEditor
              label="Never say"
              hint="Phrases the assistant is blocked from using."
              tone="neg"
              values={voice.dontPhrases}
              onChange={(vals) => set('dontPhrases', vals)}
              placeholder="Add a phrase to avoid…"
            />
          </div>

          {/* Live preview */}
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <p className="text-xs font-medium text-muted">Live preview</p>
              <span
                className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                  preview.confidence === 'High' ? 'bg-brand-soft text-brand' : 'bg-neu/10 text-neu-ink'
                }`}
              >
                {preview.confidence} confidence
              </span>
            </div>
            <div className="rounded-xl border bg-background p-4">
              <p className="mb-2 flex items-center gap-1.5 text-[11px] font-medium text-muted">
                <Sparkles className="h-3.5 w-3.5 text-brand" />
                {voice.defaultTone} reply to {SAMPLE.customer} · {SAMPLE.channel}
              </p>
              <p className="whitespace-pre-line text-[13px] leading-relaxed text-foreground">{preview.draft}</p>
            </div>
            <p className="mt-2 text-[11px] text-muted">
              Grounded in {preview.references.length} similar review
              {preview.references.length === 1 ? '' : 's'} · {preview.themeCount} mentions of{' '}
              {preview.primaryTheme}. None of your “never say” phrases appear.
            </p>
          </div>
        </div>
      </Card>

      {/* Secondary — lighter, for realism */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Section icon={Building2} title="Workspace" desc="Organization and reporting.">
          <div className="space-y-4">
            <Field label="Organization">
              <input
                value={orgName}
                onChange={(e) => setOrgName(e.target.value)}
                className="w-full rounded-lg border bg-background px-3 py-2 text-sm outline-none focus:border-brand"
              />
            </Field>
            <Field label="Primary region">
              <select className="w-full rounded-lg border bg-background px-3 py-2 text-sm outline-none focus:border-brand">
                <option>North America</option>
                <option>Europe</option>
                <option>Asia-Pacific</option>
              </select>
            </Field>
            <div className="flex items-center gap-2 rounded-lg border bg-background px-3 py-2 text-sm">
              <span className="h-2 w-2 rounded-full bg-pos" /> Enterprise plan
            </div>
          </div>
        </Section>

        <Section icon={Bell} title="Notifications" desc="What we alert you about.">
          <ToggleRow
            label="Detractor alerts"
            desc="Ping me the moment a churn-risk response lands."
            checked={alerts.detractor}
            onChange={(v) => setAlerts((a) => ({ ...a, detractor: v }))}
          />
          <ToggleRow
            label="Weekly digest"
            desc="A Monday summary of scores and open cases."
            checked={alerts.digest}
            onChange={(v) => setAlerts((a) => ({ ...a, digest: v }))}
          />
          <ToggleRow
            label="Case assignments"
            desc="Email me when a case lands on my team."
            checked={alerts.cases}
            onChange={(v) => setAlerts((a) => ({ ...a, cases: v }))}
          />
        </Section>

        <Section icon={Users} title="Team" desc="People with access.">
          <div className="divide-y">
            {TEAM.map((m) => (
              <div key={m.email} className="flex items-center gap-3 py-2.5 first:pt-0">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-brand-soft text-[11px] font-bold text-brand">
                  {initials(m.name)}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{m.name}</p>
                  <p className="truncate text-xs text-muted">{m.email}</p>
                </div>
                <span className="shrink-0 rounded-full bg-background px-2 py-0.5 text-[11px] font-medium text-muted">
                  {m.role}
                </span>
              </div>
            ))}
          </div>
        </Section>
      </div>

      <IntegrationsPanel />
    </div>
  );
}

function Section({
  icon: Icon,
  title,
  desc,
  children,
}: {
  icon: typeof Sparkles;
  title: string;
  desc: string;
  children: React.ReactNode;
}) {
  return (
    <Card className="p-5">
      <div className="flex items-start gap-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-brand-soft text-brand">
          <Icon className="h-5 w-5" />
        </span>
        <div>
          <h2 className="font-semibold">{title}</h2>
          <p className="text-sm text-muted">{desc}</p>
        </div>
      </div>
      <div className="mt-5">{children}</div>
    </Card>
  );
}

function Switch({ checked, onChange }: { checked: boolean; onChange?: (v: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange?.(!checked)}
      className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition ${
        checked ? 'bg-brand' : 'bg-line'
      }`}
    >
      <span
        className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition ${
          checked ? 'translate-x-5' : 'translate-x-0.5'
        }`}
      />
    </button>
  );
}

function ToggleRow({
  label,
  desc,
  checked,
  onChange,
}: {
  label: string;
  desc: string;
  checked: boolean;
  onChange?: (v: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4 border-t py-3.5 first:border-t-0 first:pt-0">
      <div className="min-w-0">
        <p className="text-sm font-medium">{label}</p>
        <p className="text-xs text-muted">{desc}</p>
      </div>
      <Switch checked={checked} onChange={onChange} />
    </div>
  );
}

function ChipEditor({
  label,
  hint,
  tone,
  values,
  onChange,
  placeholder,
}: {
  label: string;
  hint: string;
  tone: 'brand' | 'neg';
  values: string[];
  onChange: (vals: string[]) => void;
  placeholder: string;
}) {
  const [draft, setDraft] = useState('');
  const add = () => {
    const v = draft.trim();
    if (!v || values.some((x) => x.toLowerCase() === v.toLowerCase())) {
      setDraft('');
      return;
    }
    onChange([...values, v]);
    setDraft('');
  };
  const chipCls =
    tone === 'brand'
      ? 'bg-brand-soft text-brand'
      : 'bg-neg/5 text-neg line-through decoration-neg/40';
  return (
    <div>
      <p className="text-xs font-medium text-muted">{label}</p>
      <p className="mb-2 text-[11px] text-muted">{hint}</p>
      <div className="flex flex-wrap gap-1.5">
        {values.map((v) => (
          <span key={v} className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium ${chipCls}`}>
            {v}
            <button
              type="button"
              onClick={() => onChange(values.filter((x) => x !== v))}
              className="opacity-60 transition hover:opacity-100 max-sm:-my-1 max-sm:-mr-2 max-sm:grid max-sm:h-9 max-sm:w-9 max-sm:place-items-center"
              aria-label={`Remove ${v}`}
            >
              <X className="h-3 w-3" />
            </button>
          </span>
        ))}
      </div>
      <div className="mt-2 flex gap-2">
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              add();
            }
          }}
          placeholder={placeholder}
          className="min-w-0 flex-1 rounded-lg border bg-background px-3 py-1.5 text-sm outline-none focus:border-brand"
        />
        <button
          type="button"
          onClick={add}
          className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border text-muted transition max-sm:h-11 max-sm:w-11 hover:bg-black/[0.03]"
          aria-label={`Add ${label}`}
        >
          <Plus className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-medium text-muted">{label}</span>
      {children}
    </label>
  );
}
