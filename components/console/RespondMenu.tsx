'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { LuChevronDown, LuFileText, LuPlus, LuSparkles } from 'react-icons/lu';
import { Sheet } from '@/components/console/Sheet';
import { isPhone } from '@/lib/viewport';
import { PLACEHOLDERS, type ReplyTemplate } from '@/lib/templates';

// Escape and a click outside close a popover; Escape closes only the popover,
// not the panel around it.
function useDismiss(open: boolean, close: () => void) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const outside = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) close();
    };
    const escape = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.stopPropagation();
      close();
    };
    document.addEventListener('mousedown', outside);
    document.addEventListener('keydown', escape, true);
    return () => {
      document.removeEventListener('mousedown', outside);
      document.removeEventListener('keydown', escape, true);
    };
  }, [open, close]);
  return ref;
}

// The Respond button and its menu: draft with AI, start from a saved template
// (the ones written for this kind of response first), or write a new template.
export function RespondMenu({
  replied,
  templates,
  suggestedIds,
  preview,
  onAI,
  onTemplate,
  onNewTemplate,
}: {
  replied: boolean;
  templates: ReplyTemplate[];
  suggestedIds: Set<string>;
  preview: (t: ReplyTemplate) => string; // the template as it would read for this response
  onAI: () => void;
  onTemplate: (t: ReplyTemplate) => void;
  onNewTemplate: () => void;
}) {
  // A dropdown under the button, or a sheet on phones.
  const [open, setOpen] = useState<'menu' | 'sheet' | null>(null);
  const ref = useDismiss(open === 'menu', () => setOpen(null));
  const menuId = useId();
  const pick = (fn: () => void) => () => {
    setOpen(null);
    fn();
  };
  const item = 'flex w-full items-start gap-2.5 rounded-md px-2.5 py-2 text-left max-sm:py-3 hover:bg-black/[0.04] focus-visible:bg-black/[0.04] focus-visible:outline-none';

  const choices = (
    <>
      <button role="menuitem" onClick={pick(onAI)} className={item}>
        <LuSparkles className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
        <span>
          <span className="block text-sm font-semibold">Respond with AI</span>
          <span className="block text-xs text-muted">A brand-voice draft grounded in similar feedback</span>
        </span>
      </button>
      <div className="my-1.5 border-t" />
      <p className="px-2.5 pb-1 pt-0.5 text-[11px] font-semibold uppercase tracking-wide text-muted">Saved templates</p>
      <div className="sm:max-h-64 sm:overflow-y-auto">
        {templates.map((t) => (
          <button key={t.id} role="menuitem" onClick={pick(() => onTemplate(t))} className={item}>
            <LuFileText className="mt-0.5 h-4 w-4 shrink-0 text-subtle" />
            <span className="min-w-0">
              <span className="flex items-center gap-1.5 text-sm font-medium">
                {t.name}
                {suggestedIds.has(t.id) && (
                  <span className="rounded-full bg-brand-soft px-1.5 py-0.5 text-[10px] font-semibold text-brand">Suggested</span>
                )}
                {t.custom && <span className="text-[10px] font-medium text-muted">Yours</span>}
              </span>
              <span className="block truncate text-xs text-muted">{preview(t).replace(/\s+/g, ' ')}</span>
            </span>
          </button>
        ))}
      </div>
      <div className="my-1.5 border-t" />
      <button role="menuitem" onClick={pick(onNewTemplate)} className={item}>
        <LuPlus className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
        <span className="text-sm font-medium text-brand">Create new template</span>
      </button>
    </>
  );

  return (
    <div ref={ref} className="relative max-sm:flex-1">
      <button
        onClick={() => setOpen((o) => (o ? null : isPhone() ? 'sheet' : 'menu'))}
        disabled={replied}
        aria-haspopup="menu"
        aria-expanded={open !== null}
        aria-controls={open === 'menu' ? menuId : undefined}
        className="inline-flex items-center justify-center gap-1.5 rounded-full bg-brand px-5 py-2 max-sm:min-h-11 max-sm:w-full text-sm font-semibold text-white transition hover:brightness-110 disabled:opacity-50"
      >
        {replied ? 'Replied' : 'Respond'}
        {!replied && <LuChevronDown className={`h-4 w-4 transition ${open ? 'rotate-180' : ''}`} />}
      </button>
      {open === 'menu' && (
        <div
          id={menuId}
          role="menu"
          className="absolute top-full z-30 mt-2 w-80 max-w-[calc(100vw-2rem)] rounded-xl border bg-card p-1.5 text-left shadow-xl max-md:left-1/2 max-md:-translate-x-1/2 md:left-0"
        >
          {choices}
        </div>
      )}
      {open === 'sheet' && (
        <Sheet title="Respond" onClose={() => setOpen(null)}>
          <div role="menu" className="p-2">
            {choices}
          </div>
        </Sheet>
      )}
    </div>
  );
}

// Writing a new template: a name, the text, and placeholders that fill in per
// response. Saving keeps it for next time and starts a reply from it.
export function TemplateEditor({
  onSave,
  onCancel,
}: {
  onSave: (t: { name: string; body: string }) => void;
  onCancel: () => void;
}) {
  const [name, setName] = useState('');
  const [body, setBody] = useState('Hi {first_name},\n\n\n\n{agent}, {brand}');
  const bodyRef = useRef<HTMLTextAreaElement>(null);
  // Where the cursor was last left in the text; null until the analyst clicks in,
  // so a placeholder inserted before then goes at the end.
  const caret = useRef<[number, number] | null>(null);
  const nameId = useId();
  const bodyId = useId();

  const insert = (key: string) => {
    const el = bodyRef.current;
    const token = `{${key}}`;
    const [at, end] = caret.current ?? [body.length, body.length];
    caret.current = [at + token.length, at + token.length];
    setBody(body.slice(0, at) + token + body.slice(end));
    requestAnimationFrame(() => {
      el?.focus();
      el?.setSelectionRange(at + token.length, at + token.length);
    });
  };
  const ready = name.trim() && body.trim();

  return (
    <div className="rounded-2xl border border-brand/30 bg-brand-soft/30 p-4 sm:p-5">
      <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted">
        <LuFileText className="h-3.5 w-3.5 text-brand" /> New reply template
      </p>
      <label htmlFor={nameId} className="mt-3 block text-xs font-medium text-muted">
        Name
      </label>
      <input
        id={nameId}
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="e.g. Late delivery apology"
        className="mt-1 w-full rounded-lg border bg-card px-3 py-2 text-sm outline-none focus:border-brand"
      />
      <label htmlFor={bodyId} className="mt-3 block text-xs font-medium text-muted">
        Reply
      </label>
      <textarea
        id={bodyId}
        ref={bodyRef}
        value={body}
        onChange={(e) => setBody(e.target.value)}
        onSelect={(e) => {
          caret.current = [e.currentTarget.selectionStart, e.currentTarget.selectionEnd];
        }}
        rows={7}
        className="mt-1 w-full resize-none rounded-lg border bg-card p-3 text-sm leading-relaxed outline-none focus:border-brand"
      />
      <div className="mt-2 flex flex-wrap items-center gap-1.5 text-xs">
        <span className="text-muted">Insert:</span>
        {PLACEHOLDERS.map((p) => (
          <button
            key={p.key}
            type="button"
            onClick={() => insert(p.key)}
            className="rounded-md border bg-card px-2 py-1 font-medium text-brand hover:bg-brand-soft"
          >
            {p.label}
          </button>
        ))}
      </div>
      <p className="mt-2 text-[11px] text-muted">Placeholders fill in for each response, so one template works for every customer.</p>
      <div className="mt-4 flex justify-end gap-2 border-t pt-4">
        <button onClick={onCancel} className="rounded-lg border bg-card px-3 py-1.5 text-sm font-medium hover:bg-black/[0.03]">
          Cancel
        </button>
        <button
          onClick={() => ready && onSave({ name: name.trim(), body: body.trim() })}
          disabled={!ready}
          className="rounded-lg bg-brand px-3 py-1.5 text-sm font-semibold text-white hover:brightness-110 disabled:opacity-50"
        >
          Save and use
        </button>
      </div>
    </div>
  );
}
