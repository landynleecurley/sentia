'use client';

import { useEffect, useRef, useState } from 'react';
import { LuAward, LuChevronDown, LuFlag, LuTriangleAlert } from 'react-icons/lu';
import type { IconType } from 'react-icons';
import type { Sentiment } from '@/lib/data';
import { commentParts, commentFlags, topicPieces, FLAG_LABEL, type CommentFlag } from '@/lib/comment';
import { ScoreFace } from './ScoreFace';

type CommentResponse = Parameters<typeof commentFlags>[0];

export type Highlight = 'sentiment' | 'topics' | 'none';

// A comment, read closely. By sentiment: each sentence or clause is tinted in
// the sentiment it carries, with a chip to correct it, and the words behind its
// topics are bold. By topics: only those words are marked, named on hover.
export function CommentText({ response: r, highlight }: { response: CommentResponse; highlight: Highlight }) {
  const parts = commentParts(r);
  // The analyst's corrections, by clause; they last while the panel is open.
  const [fixed, setFixed] = useState<Record<number, Sentiment | null>>({});

  if (highlight === 'none') return <p className="text-[15px] leading-7">{r.verbatim}</p>;
  if (highlight === 'topics') {
    return (
      <p className="text-[15px] leading-7">
        {topicPieces(r.verbatim, r.themes).map((p, i) =>
          p.topic ? (
            <mark key={i} title={p.topic} className="rounded bg-brand-soft px-0.5 font-semibold text-brand">
              {p.text}
            </mark>
          ) : (
            <span key={i}>{p.text}</span>
          ),
        )}
      </p>
    );
  }
  return (
    <p className="text-[15px] leading-8">
      {parts.map((p, i) => {
        const s = i in fixed ? fixed[i] : p.sentiment;
        // The space after a clause sits outside its highlight.
        const t = p.text.trimEnd();
        const words = topicPieces(t, r.themes).map((w, j) =>
          w.topic ? (
            <strong key={j} title={w.topic} className="font-semibold">
              {w.text}
            </strong>
          ) : (
            <span key={j}>{w.text}</span>
          ),
        );
        return (
          <span key={i}>
            <Clause sentiment={s} onChange={(v) => setFixed((f) => ({ ...f, [i]: v }))}>
              {words}
            </Clause>
            {p.text.slice(t.length)}
          </span>
        );
      })}
    </p>
  );
}

/** What a comment flags, as small icon-and-label items (the panel header's chips). */
export function CommentFlags({ response: r, extra }: { response: CommentResponse; extra?: React.ReactNode }) {
  const flags = commentFlags(r);
  return (
    <>
      {extra}
      {flags.map((f) => (
        <FlagItem key={f} {...FLAG_LOOK[f]} label={FLAG_LABEL[f]} />
      ))}
    </>
  );
}

const FLAG_LOOK: Record<CommentFlag, { icon: IconType; tone: string }> = {
  attention: { icon: LuTriangleAlert, tone: 'bg-neu/15 text-neu-ink' },
  churn: { icon: LuFlag, tone: 'bg-neg/10 text-neg-ink' },
  recognition: { icon: LuAward, tone: 'bg-brand-soft text-brand' },
};

export function FlagItem({ icon: Icon, tone, label }: { icon: IconType; tone: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-xs text-foreground">
      <span className={`grid h-5 w-5 place-items-center rounded-full ${tone}`}>
        <Icon className="h-3 w-3" aria-hidden />
      </span>
      {label}
    </span>
  );
}

const HIGHLIGHT: Record<Sentiment, string> = {
  positive: 'bg-pos/10',
  neutral: 'bg-neu/10',
  negative: 'bg-neg/10',
};
const CHIP: Record<Sentiment, string> = {
  positive: 'bg-pos/20',
  neutral: 'bg-neu/20',
  negative: 'bg-neg/20',
};
const NAME: Record<Sentiment, string> = { positive: 'Positive', neutral: 'Neutral', negative: 'Negative' };

// A clause, tinted in its sentiment; one with none (a plain fact) is left
// untinted with a grey chip. The chip opens a menu to set or clear it.
function Clause({
  sentiment,
  onChange,
  children,
}: {
  sentiment: Sentiment | null;
  onChange: (s: Sentiment | null) => void;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!open) return;
    const outside = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    // Escape closes the menu only, not the panel around it.
    const escape = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.stopPropagation();
      setOpen(false);
    };
    document.addEventListener('mousedown', outside);
    document.addEventListener('keydown', escape, true);
    return () => {
      document.removeEventListener('mousedown', outside);
      document.removeEventListener('keydown', escape, true);
    };
  }, [open]);

  return (
    <span className={`rounded-md px-1 py-1 [box-decoration-break:clone] ${sentiment ? HIGHLIGHT[sentiment] : ''}`}>
      <span ref={ref} className="relative mr-1 inline-block align-[-2px]">
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-haspopup="menu"
          aria-expanded={open}
          aria-label={`${sentiment ? NAME[sentiment] : 'No sentiment'}. Change sentiment`}
          className="inline-flex items-center gap-0.5 rounded hover:bg-black/5"
        >
          <span className={`grid h-5 w-6 place-items-center rounded ${sentiment ? CHIP[sentiment] : 'bg-line/60'}`}>
            {sentiment ? (
              <ScoreFace sentiment={sentiment} className="h-3.5 w-3.5" />
            ) : (
              <span className="h-0.5 w-2 rounded-full bg-subtle" aria-hidden />
            )}
          </span>
          <LuChevronDown className="h-3.5 w-3.5 text-muted" aria-hidden />
        </button>
        {open && (
          <span role="menu" className="absolute left-0 top-full z-20 mt-1 flex w-36 flex-col rounded-lg border bg-card p-1 text-sm leading-normal shadow-lg">
            {(['positive', 'neutral', 'negative'] as const).map((s) => (
              <button
                key={s}
                type="button"
                role="menuitemradio"
                aria-checked={s === sentiment}
                onClick={() => {
                  onChange(s);
                  setOpen(false);
                }}
                className={`flex items-center gap-2 rounded-md px-2 py-1.5 text-left hover:bg-black/[0.04] ${s === sentiment ? 'font-semibold' : ''}`}
              >
                <ScoreFace sentiment={s} className="h-4 w-4" /> {NAME[s]}
              </button>
            ))}
            <button
              type="button"
              role="menuitemradio"
              aria-checked={sentiment === null}
              onClick={() => {
                onChange(null);
                setOpen(false);
              }}
              className={`rounded-md px-2 py-1.5 text-left text-muted hover:bg-black/[0.04] ${sentiment === null ? 'font-semibold' : ''}`}
            >
              No sentiment
            </button>
          </span>
        )}
      </span>
      {children}
    </span>
  );
}
