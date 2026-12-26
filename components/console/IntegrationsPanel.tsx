'use client';

import { useState } from 'react';
import type { IconType } from 'react-icons';
import { SiHubspot, SiZendesk, SiJira, SiIntercom, SiZapier, SiGooglesheets, SiShopify } from 'react-icons/si';
import { Plug, Copy, Check, Eye, EyeOff, RotateCcw, Plus, Zap } from '@/lib/icons';
import { Card } from '@/components/console/ui';

type Integration = {
  name: string;
  cat: string;
  color: string;
  Icon?: IconType;
  mono?: string;
  defaultOn?: boolean;
};

const INTEGRATIONS: Integration[] = [
  { name: 'Salesforce', cat: 'CRM', color: '#00A1E0', mono: 'SF', defaultOn: true },
  { name: 'HubSpot', cat: 'CRM', color: '#FF7A59', Icon: SiHubspot },
  { name: 'Zendesk', cat: 'Support', color: '#03363D', Icon: SiZendesk, defaultOn: true },
  { name: 'ServiceNow', cat: 'ITSM', color: '#4CAF50', mono: 'SN' },
  { name: 'Slack', cat: 'Messaging', color: '#4A154B', mono: 'Sl', defaultOn: true },
  { name: 'Jira', cat: 'ITSM', color: '#0052CC', Icon: SiJira },
  { name: 'Intercom', cat: 'Support', color: '#1F8DED', Icon: SiIntercom },
  { name: 'Zapier', cat: 'Automation', color: '#FF4F00', Icon: SiZapier, defaultOn: true },
  { name: 'Segment', cat: 'Data', color: '#52BD95', mono: 'Se' },
  { name: 'Google Sheets', cat: 'Data', color: '#34A853', Icon: SiGooglesheets },
  { name: 'Shopify', cat: 'Commerce', color: '#7AB55C', Icon: SiShopify },
];

type Webhook = { url: string; events: string; status: 'Active' | 'Pending test'; last: string };

const WEBHOOKS: Webhook[] = [
  { url: 'https://hooks.solestripe.com/sentia/responses', events: 'response.created', status: 'Active', last: '200 OK · 4 min ago · 99.8% delivered (7d)' },
  { url: 'https://ops.solestripe.com/alerts/detractors', events: 'case.opened · case.resolved', status: 'Active', last: '200 OK · 1 h ago · 100% delivered (7d)' },
];

// Demo keys: rotating cycles through these so the change is visible.
const API_KEYS = ['sk_demo_7f3a9c21b8e4d05a6c1f9284', 'sk_demo_c41e88a03d7b2f9e61a5d0b7', 'sk_demo_2b9f6e1c08da4473be95c3f1'];

function Logo({ i }: { i: Integration }) {
  return (
    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-white ring-1 ring-line">
      {i.Icon ? (
        <i.Icon className="h-5 w-5" color={i.color} />
      ) : (
        <span className="text-[11px] font-bold" style={{ color: i.color }}>
          {i.mono}
        </span>
      )}
    </span>
  );
}

export function IntegrationsPanel() {
  const [connected, setConnected] = useState<Set<string>>(
    () => new Set(INTEGRATIONS.filter((i) => i.defaultOn).map((i) => i.name)),
  );
  const [revealed, setRevealed] = useState(false);
  const [copied, setCopied] = useState(false);
  const [keyIndex, setKeyIndex] = useState(0);
  const [confirmRotate, setConfirmRotate] = useState(false);
  const [hooks, setHooks] = useState<Webhook[]>(WEBHOOKS);
  const [adding, setAdding] = useState(false);
  const [newUrl, setNewUrl] = useState('');
  const API_KEY = API_KEYS[keyIndex % API_KEYS.length];

  const rotate = () => {
    if (!confirmRotate) {
      setConfirmRotate(true);
      return;
    }
    setKeyIndex((i) => i + 1);
    setConfirmRotate(false);
    setRevealed(true);
  };

  const addHook = (e: React.FormEvent) => {
    e.preventDefault();
    const url = newUrl.trim();
    if (!/^https:\/\/\S+\.\S+/.test(url)) return;
    setHooks((h) => [...h, { url, events: 'response.created', status: 'Pending test', last: 'No deliveries yet' }]);
    setNewUrl('');
    setAdding(false);
  };

  const toggle = (name: string) =>
    setConnected((s) => {
      const next = new Set(s);
      if (next.has(name)) next.delete(name);
      else next.add(name);
      return next;
    });

  const copyKey = () => {
    try {
      navigator.clipboard?.writeText(API_KEY);
    } catch {
      /* ignore */
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1200);
  };

  return (
    <>
      <Card className="mt-4 p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-brand-soft text-brand">
            <Plug className="h-5 w-5" />
          </span>
          <div>
            <h2 className="font-semibold">Integrations</h2>
            <p className="text-sm text-muted">
              Push insights to where your teams already work. {connected.size} connected. Demo toggles only:
              nothing here connects to a real service.
            </p>
          </div>
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {INTEGRATIONS.map((i) => {
            const on = connected.has(i.name);
            return (
              <div key={i.name} className="flex items-center gap-3 rounded-xl border p-3">
                <Logo i={i} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{i.name}</p>
                  <p className="text-xs text-muted">{i.cat}</p>
                </div>
                <button
                  onClick={() => toggle(i.name)}
                  aria-pressed={on}
                  className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    on ? 'bg-pos/10 text-pos-ink hover:bg-pos/20' : 'border hover:border-brand hover:text-brand'
                  }`}
                >
                  {on ? (
                    <span className="inline-flex items-center gap-1">
                      <Check className="h-3.5 w-3.5" /> Connected
                    </span>
                  ) : (
                    'Connect'
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </Card>

      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* API access */}
        <Card className="p-5 sm:p-6">
          <div className="flex items-start gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-brand-soft text-brand">
              <Zap className="h-5 w-5" />
            </span>
            <div>
              <h2 className="font-semibold">API access</h2>
              <p className="text-sm text-muted">Read and write feedback programmatically.</p>
            </div>
          </div>
          <div className="mt-5">
            <p className="mb-1.5 text-xs font-medium text-muted">Secret key</p>
            <div className="flex items-center gap-2">
              <code className="flex-1 truncate rounded-lg border bg-background px-3 py-2 font-mono text-sm">
                {revealed ? API_KEY : `sk_demo_${'•'.repeat(16)}9284`}
              </code>
              <button onClick={() => setRevealed((v) => !v)} aria-label={revealed ? 'Hide key' : 'Reveal key'} className="grid h-9 w-9 place-items-center rounded-lg border text-muted transition hover:bg-black/[0.03]">
                {revealed ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
              <button onClick={copyKey} aria-label="Copy key" className="grid h-9 w-9 place-items-center rounded-lg border text-muted transition hover:bg-black/[0.03]">
                {copied ? <Check className="h-4 w-4 text-pos-ink" /> : <Copy className="h-4 w-4" />}
              </button>
            </div>
            <div className="mt-3 flex items-center justify-between gap-3 text-xs text-muted">
              <span>
                Base URL <code className="font-mono">api.sentia.io/v1</code> · Last rotated{' '}
                {keyIndex === 0 ? '41 days ago' : 'just now'}
              </span>
              <span className="flex shrink-0 items-center gap-2">
                {confirmRotate && (
                  <button type="button" onClick={() => setConfirmRotate(false)} className="font-medium hover:underline">
                    Cancel
                  </button>
                )}
                <button
                  type="button"
                  onClick={rotate}
                  className={`inline-flex items-center gap-1 font-medium hover:underline ${confirmRotate ? 'text-neg-ink' : 'text-brand'}`}
                >
                  <RotateCcw className="h-3.5 w-3.5" /> {confirmRotate ? 'Confirm: old key stops working' : 'Rotate'}
                </button>
              </span>
            </div>
          </div>
        </Card>

        {/* Webhooks */}
        <Card className="p-5 sm:p-6">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">Webhooks</h2>
            <button
              type="button"
              onClick={() => setAdding((a) => !a)}
              aria-expanded={adding}
              className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition hover:border-brand hover:text-brand"
            >
              <Plus className="h-3.5 w-3.5" /> Add endpoint
            </button>
          </div>
          <p className="mt-1 text-xs text-muted">Payloads are signed with HMAC-SHA256 (secret whsec_••••3f1a).</p>
          {adding && (
            <form onSubmit={addHook} className="mt-3 flex gap-2">
              <input
                value={newUrl}
                onChange={(e) => setNewUrl(e.target.value)}
                placeholder="https://example.com/webhook"
                aria-label="Endpoint URL"
                type="url"
                required
                className="min-w-0 flex-1 rounded-lg border bg-background px-3 py-1.5 text-sm outline-none focus:border-brand"
              />
              <button type="submit" className="rounded-lg bg-brand px-3 py-1.5 text-xs font-semibold text-white">
                Add
              </button>
            </form>
          )}
          <div className="mt-4 space-y-2.5">
            {hooks.map((w) => (
              <div key={w.url} className="rounded-xl border p-3">
                <div className="flex items-center justify-between gap-2">
                  <code className="truncate font-mono text-xs">{w.url}</code>
                  <span
                    className={`inline-flex shrink-0 items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-semibold ${
                      w.status === 'Active' ? 'bg-pos/10 text-pos-ink' : 'bg-neu/10 text-neu-ink'
                    }`}
                  >
                    <span className={`h-1.5 w-1.5 rounded-full ${w.status === 'Active' ? 'bg-pos' : 'bg-neu'}`} /> {w.status}
                  </span>
                </div>
                <p className="mt-1 text-xs text-muted">{w.events}</p>
                <p className="mt-0.5 text-xs text-muted">Last delivery: {w.last}</p>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </>
  );
}
