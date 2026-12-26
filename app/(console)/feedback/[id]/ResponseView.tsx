'use client';

import { useEffect, useId, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ChevronLeft,
  Star,
  ChevronDown,
  CornerUpLeft,
  Bell,
  Sparkles,
  RotateCcw,
  Copy,
  Check,
  Send,
  Loader2,
  StickyNote,
  AlertTriangle,
  CheckCheck,
  ExternalLink,
} from '@/lib/icons';
import { SentimentTag } from '@/components/console/ui';
import { ReviewMark } from '@/components/console/ReviewMark';
import { CommentText, CommentFlags, FlagItem, type Highlight } from '@/components/console/CommentText';
import { RespondMenu, TemplateEditor } from '@/components/console/RespondMenu';
import { fillTemplate, orderTemplates, parseTemplates, TEMPLATES_KEY } from '@/lib/templates';
import { useStored, writeStored } from '@/lib/local-store';
import { commentFlags, FLAG_LABEL } from '@/lib/comment';
import { LuGauge, LuMessageCircle, LuTarget, LuThumbsUp } from 'react-icons/lu';
import { useCases } from '@/lib/cases-store';
import {
  RESPONSES,
  TIME_ZONE_LABEL,
  relativeTime,
  propertyOf,
  overallScore,
  serviceScore,
  responseDateTime,
  checkoutDate,
  scoreSegment,
  surveyMethod,
  corpName,
  productOf,
  fulfillment,
  customerType,
  nights,
  guestCountry,
  guestEmail,
  type Response,
} from '@/lib/data';
import {
  draftReply,
  defaultTone,
  loadVoice,
  TONES,
  type BrandVoice,
  type Tone,
} from '@/lib/reply';
import { useVertical } from '@/lib/vertical-context';
import { isPublicChannel, replyDestination, sourceDetail } from '@/lib/sources';

import { factsOf } from '@/lib/response-facts';
import { useFeedback, toggled, SEED_ALERTS, type ActivityEntry } from '@/lib/feedback-store';
import { useRouter } from 'next/navigation';
import { Sheet } from '@/components/console/Sheet';
import { isPhone } from '@/lib/viewport';

const idn = (r: Response) => Number(r.id.slice(1));

const METRIC_NAME: Record<Response['metric'], string> = { NPS: 'NPS', CSAT: 'satisfaction', CES: 'effort' };
const SCALE_MAX: Record<Response['metric'], number> = { NPS: 10, CSAT: 5, CES: 7 };

// A response's own page: the store supplies what's been done to it, and going
// back returns to the Feedback list as you left it.
export function ResponseView({ id }: { id: string }) {
  const r = RESPONSES.find((x) => x.id === id)!;
  const { orgName } = useVertical();
  const router = useRouter();
  const fb = useFeedback();
  // Opening it marks it read; the page still says it was new.
  const [wasNew] = useState(() => !fb.read.has(id) && !fb.repliedTo.has(id));
  const { setRead } = fb;
  useEffect(() => {
    setRead((s) => (s.has(id) ? s : new Set(s).add(id)));
  }, [id, setRead]);

  return (
    <ResponseDetail
      response={r}
      replied={fb.repliedTo.has(id)}
      alerted={fb.alerts.has(id)}
      alertClosed={fb.closedAlerts.has(id)}
      alertSeeded={SEED_ALERTS.has(id)}
      wasNew={wasNew}
      starred={fb.starred.has(id)}
      entries={fb.activity[id] ?? []}
      onToggleStar={() => fb.setStarred((s) => toggled(s, id))}
      onAddNote={(body, kind) => fb.addActivity(id, { kind, body, author: `Avery Rowe · ${orgName} CX`, when: 'just now' })}
      onEvent={(title, detail) => fb.addActivity(id, { kind: 'event', body: title, author: detail, when: 'just now' })}
      onAssignAlert={() => {
        fb.setAlerts((s) => toggled(s, id, true));
        fb.setClosedAlerts((s) => toggled(s, id, false));
      }}
      onCloseAlert={() => fb.setClosedAlerts((s) => toggled(s, id, true))}
      onReplied={(entry) => {
        fb.setRepliedTo((s) => toggled(s, id, true));
        fb.addActivity(id, entry);
      }}
      onClose={() => router.push(fb.view.query ? `/feedback?q=${encodeURIComponent(fb.view.query)}` : '/feedback')}
    />
  );
}

// ---------------------------------------------------------------------------

function ResponseDetail({
  response: r,
  replied,
  alerted,
  alertClosed,
  alertSeeded,
  wasNew,
  starred,
  entries,
  onToggleStar,
  onAddNote,
  onEvent,
  onAssignAlert,
  onCloseAlert,
  onReplied,
  onClose,
}: {
  response: Response;
  replied: boolean;
  alerted: boolean;
  alertClosed: boolean;
  alertSeeded: boolean; // raised by the system when the response came in
  wasNew: boolean; // unread until this panel opened it
  starred: boolean;
  entries: ActivityEntry[];
  onToggleStar: () => void;
  onAddNote: (body: string, kind: 'note' | 'comment') => void;
  onEvent: (title: string, detail: string) => void;
  onAssignAlert: () => void;
  onCloseAlert: () => void;
  onReplied: (entry: ActivityEntry) => void;
  onClose: () => void;
}) {
  const { logReply } = useCases();
  const { vertical, orgName } = useVertical();
  const [sending, setSending] = useState(false);
  const headingId = useId();
  const [responding, setResponding] = useState(false);
  // How the open reply started: an AI draft, or a template's text. A new start
  // remounts the composer, so it begins fresh.
  const [composeStart, setComposeStart] = useState<{ key: number; text: string; ai: boolean; template?: string }>({
    key: 0,
    text: '',
    ai: false,
  });
  const [editingTemplate, setEditingTemplate] = useState(false);
  const storedTemplates = useStored(TEMPLATES_KEY);
  const [noteMode, setNoteMode] = useState<'note' | 'comment' | null>(null);
  const [noteText, setNoteText] = useState('');
  const [subscribed, setSubscribed] = useState(false);
  const [liked, setLiked] = useState(false);
  const [planOpen, setPlanOpen] = useState(false);
  const [banner, setBanner] = useState<string | null>(null);
  const [moreOpen, setMoreOpen] = useState(false);
  // On phones the actions sit at the bottom of the screen, so bring what they
  // open (or its result) into view.
  const workRef = useRef<HTMLDivElement>(null);
  const working = responding || editingTemplate || noteMode !== null;
  useEffect(() => {
    if ((working || banner) && isPhone()) workRef.current?.scrollIntoView({ block: 'start' });
  }, [working, noteMode, banner, composeStart.key]);
  const [highlight, setHighlight] = useState<Highlight>('sentiment');

  const prop = propertyOf(r, vertical.stores);
  const when = responseDateTime(r);
  const facts = factsOf(r, vertical);
  const src = sourceDetail(r, vertical);
  const product = productOf(r, vertical.products, vertical.sizeUnit);
  const effort = r.sentiment === 'negative' ? 'High' : r.sentiment === 'neutral' ? 'Medium' : 'Low';
  const intent = r.sentiment === 'negative' ? 'Churn risk' : r.sentiment === 'positive' ? 'Advocate' : 'Neutral';
  // The score as given: a review's own rating ("8/10"), a survey's own scale.
  const rated: [number, number] | null = facts
    ? facts.rating.includes('/')
      ? (facts.rating.split('/').map(Number) as [number, number])
      : null
    : [r.score, SCALE_MAX[r.metric]];

  const handleSend = ({
    text,
    tone,
    logToCase,
    ai,
    postedOn,
  }: {
    text: string;
    tone: Tone;
    logToCase: boolean;
    ai: boolean;
    postedOn?: string;
  }) => {
    const caseId = logToCase ? logReply(r) : null;
    const author = `Avery Rowe · ${orgName} CX`;
    // Marking stores who and when, so the case can be resolved with an audit trail.
    const when = postedOn
      ? `${new Intl.DateTimeFormat('en-US', {
          timeZone: 'America/Los_Angeles',
          month: 'short',
          day: 'numeric',
          hour: 'numeric',
          minute: '2-digit',
        }).format(new Date())} PT`
      : 'just now';
    onReplied({
      id: 0, // replaced by parent
      kind: 'reply',
      tone: ai ? tone : undefined,
      body: text,
      author,
      when,
      caseId,
      postedOn,
    });
    setSending(false);
    setResponding(false);
    setBanner(
      postedOn
        ? `Marked as replied on ${postedOn} by Avery Rowe, ${when}${caseId ? ` · logged to case ${caseId}` : ''}.`
        : `Loop closed — reply sent to ${r.customer.split(' ')[0]} on ${r.channel}${
            caseId ? ` · logged to case ${caseId}` : ''
          }.`,
    );
  };

  // What we know, as label/value rows in two columns, the way the panel's
  // information sections read: who the customer is beside what happened.
  const flagNames = commentFlags(r).map((f) => FLAG_LABEL[f]);
  const placeName = facts && !facts.location ? 'Central' : `${prop.name} [ ${prop.number} ]`;
  const phone = `(${AREA_CODES[idn(r) % AREA_CODES.length]}) 555-01${String(idn(r) % 100).padStart(2, '0')}`;
  const topicsRow: Row = ['Topics', r.themes.join(', ')];
  const flagsRow: Row = ['Flags', flagNames.length ? flagNames.join(', ') : 'None'];

  // Our own record: a survey always has one; a review only when its site ties
  // it to an order or stay.
  const customerRows: Row[] = [
    ['Customer name', r.customer],
    [
      'Email',
      <a key="email" href={`mailto:${guestEmail(r)}`} className="text-brand underline underline-offset-2">
        {guestEmail(r)}
      </a>,
    ],
    ['Phone', phone],
    ['Loyalty tier', customerType(r, vertical.loyalty)],
    ['Country', guestCountry(r)],
    ['Preferred contact', facts ? 'Email' : r.channel],
  ];
  const transactionRows: Row[] = [
    [vertical.labels.location, placeName],
    ['Response ID', r.id.toUpperCase()],
    [`${vertical.labels.orderNoun} date`, checkoutDate(r)],
    facts ? ['Matched by', facts.matched] : ['Survey origin', surveyMethod(r)],
    // A stay booked on a site came through that site.
    [vertical.labels.acquisition, facts?.bookedVia ?? corpName(r, vertical.acquisition)],
    [vertical.labels.item, product],
    ['Fulfillment', facts?.fulfillment ?? fulfillment(r, vertical.fulfillment)],
    [vertical.labels.units, String(nights(r))],
    topicsRow,
    flagsRow,
  ];

  // Only what the review site itself shows.
  const reviewerRows: Row[] = facts
    ? [
        ['Reviewer', facts.reviewer],
        ['Left on', src!.detail],
        ...(facts.badge ? [['Verification', facts.badge] as Row] : []),
        ['Posted', when.dateTime],
      ]
    : [];
  const reviewRows: Row[] = facts
    ? [
        ['Rating', facts.rating],
        // A review that isn't about one location goes to Central.
        [
          vertical.labels.location,
          facts.location ? (
            placeName
          ) : (
            <>
              Central{' '}
              <span className="text-muted">
                ·{' '}
                {facts.site === 'Facebook'
                  ? 'brand page review'
                  : facts.site === 'Amazon'
                    ? 'sold on Amazon'
                    : facts.site === 'App store'
                      ? 'app review'
                      : `not tied to one ${vertical.labels.location.toLowerCase()}`}
              </span>
            </>
          ),
        ],
        ...(facts.item ? [[vertical.labels.item, product] as Row] : []),
        // Sub-ratings are shown as bars under Scores.
        ...facts.extras.filter(([, v]) => !/^\d+\/\d+$/.test(v)),
        topicsRow,
        flagsRow,
      ]
    : [];
  const matched = !facts || !!facts.matched;
  const [segLabel, segValue] = scoreSegment(r);
  const automated = (
    <div className="mt-6 grid gap-x-10 gap-y-5 sm:grid-cols-2">
      <InfoGroup title="Automated segments" rows={[[segLabel, segValue], ['Region', r.segment]]} />
      <InfoGroup
        title="Automated metrics"
        rows={[
          ['Sentiment', r.sentiment[0].toUpperCase() + r.sentiment.slice(1)],
          ['Customer effort', effort],
          ['Intent', intent],
        ]}
      />
    </div>
  );

  // The line under the name: where it happened, as "Store: SoleStripe SoHo [ 114 ]".
  const placeLine =
    facts && !facts.location ? `${vertical.labels.location}: Central` : `${vertical.labels.location}: ${prop.name} [ ${prop.number} ]`;
  const itemLine = !facts || facts.item ? product : null;

  // Scores: the response's own metric, then the scores around it.
  const subRatings = facts ? facts.extras.filter(([, v]) => /^\d+\/\d+$/.test(v)) : [];
  const svc = serviceScore(r);
  const mainScore: { heading: string; label: string; value: number; max: number; invert?: boolean } | null = facts
    ? rated
      ? { heading: 'Rating', label: `${src!.mark} rating`, value: rated[0], max: rated[1] }
      : null
    : r.metric === 'NPS'
      ? { heading: 'Net Promoter Score', label: 'NPS', value: r.score, max: 10 }
      : r.metric === 'CSAT'
        ? { heading: 'Customer Satisfaction', label: 'CSAT', value: r.score, max: 5 }
        : { heading: 'Customer Effort Score', label: 'CES (lower is easier)', value: r.score, max: 7, invert: true };
  const keyScores: [string, number, number][] = [
    ['Overall score', overallScore(r), 10],
    ...(svc !== null ? [['Overall service', svc, 10] as [string, number, number]] : []),
    ...subRatings.map(([k, v]) => {
      const [a, b] = v.split('/').map(Number);
      return [k.replace(/ rating$/, ''), a, b] as [string, number, number];
    }),
  ];

  const effortWord = effort === 'High' ? 'Hard' : effort === 'Medium' ? 'Medium' : 'Easy';
  const suggested = replied
    ? null
    : facts
      ? `Reply on ${src!.mark}`
      : r.sentiment === 'negative'
        ? 'Reply and close the loop'
        : r.sentiment === 'neutral'
          ? 'Follow up'
          : 'Send a thank-you';
  const viewers = 1 + (Number(r.id.slice(1)) % 6);
  const alertOpen = alerted && !alertClosed && !replied;
  const alertName = commentFlags(r).includes('churn') ? 'Churn risk' : r.sentiment === 'negative' ? 'Low score' : 'Follow-up';
  const status = replied ? 'Responded' : wasNew ? 'New' : alertOpen ? 'Open' : alerted ? 'Closed' : 'Read';

  // Reply templates, the ones written for this kind of response first, with
  // placeholders filled for this customer and place.
  const isReview = !!facts;
  const templates = orderTemplates(parseTemplates(storedTemplates), { sentiment: r.sentiment, review: isReview });
  const suggestedIds = new Set(templates.filter((t) => (isReview ? t.for === 'review' : t.for === r.sentiment)).map((t) => t.id));
  const fillValues = {
    first_name: (facts ? facts.reviewer : r.customer).split(' ')[0],
    location: facts && !facts.location ? orgName : prop.name,
    brand: orgName,
    agent: 'Avery Rowe',
  };
  const startReply = (text: string, ai: boolean, template?: string) => {
    setComposeStart((c) => ({ key: c.key + 1, text, ai, template }));
    setResponding(true);
    setEditingTemplate(false);
    setNoteMode(null);
  };
  const openComposer = () => startReply('', true);
  const saveTemplate = (t: { name: string; body: string }) => {
    const mine = parseTemplates(storedTemplates).filter((x) => x.custom);
    const saved = { id: `custom-${Date.now()}`, name: t.name, body: t.body };
    writeStored(TEMPLATES_KEY, JSON.stringify([...mine.map((x) => ({ id: x.id, name: x.name, body: x.body })), saved]));
    startReply(fillTemplate(t.body, fillValues), false, t.name);
  };
  const openNote = (mode: 'note' | 'comment') => {
    setNoteMode((m) => (m === mode ? null : mode));
    setResponding(false);
    setEditingTemplate(false);
  };
  // On small screens each action is its own pill; from md up they join into
  // one bar with dividers.
  const barBase =
    'inline-flex items-center gap-1.5 whitespace-nowrap px-3.5 text-sm font-medium text-brand transition hover:bg-black/[0.03] disabled:cursor-not-allowed disabled:text-subtle disabled:hover:bg-transparent max-md:rounded-full max-md:border max-md:py-1.5 md:py-2';
  const barBtn = `${barBase} md:border-l`;
  const startPlan = (theme: string) => {
    onEvent(`Action plan started: ${theme}`, 'Added to this response');
    setPlanOpen(false);
  };
  const assignAlert = () => {
    onAssignAlert();
    onEvent('Alert assigned', `Assigned by Avery Rowe · ${orgName} CX`);
  };
  const closeAlert = () => {
    onCloseAlert();
    onEvent('Alert closed', `Closed by Avery Rowe · ${orgName} CX`);
  };
  const phoneBtn = 'min-h-11 rounded-full border px-4 text-sm font-medium text-brand sm:hidden';
  const moreItem = 'flex min-h-12 w-full items-center rounded-lg px-3 text-left text-sm font-medium active:bg-brand-soft disabled:text-subtle';
  const fromMore = (fn: () => void) => () => {
    setMoreOpen(false);
    fn();
  };

  return (
    <div className="mx-auto w-full max-w-5xl">
      <button
        type="button"
        onClick={onClose}
        disabled={sending}
        className="mb-3 inline-flex items-center gap-1 text-sm font-medium text-brand max-sm:-mt-2 max-sm:mb-1 max-sm:min-h-11 hover:underline disabled:opacity-50"
      >
        <ChevronLeft className="h-4 w-4" /> Back to feedback
      </button>
      <article aria-labelledby={headingId} className="rounded-2xl border bg-card shadow-sm">
        {/* Header and actions stay in view while the page scrolls, under the top bar. */}
        <div className="z-20 rounded-t-2xl bg-card sm:sticky sm:top-16">
          {/* The alert on this response, if any, and where it stands. */}
          <div
            className={`flex items-center justify-between gap-3 px-5 py-2 text-xs font-medium sm:rounded-t-2xl ${alertOpen ? 'bg-neu/15' : 'bg-background'}`}
          >
            <span className="flex items-center gap-2">
              <span className={`grid h-5 w-5 place-items-center rounded-full ${alertOpen ? 'bg-neu text-white' : 'bg-line text-muted'}`}>
                <Bell className="h-3 w-3" aria-hidden />
              </span>
              {alerted ? `${alertName} alert${alertOpen ? '' : ' · closed'}` : r.program}
            </span>
            <span className="font-semibold uppercase tracking-wide">{status}</span>
          </div>
          {/* On small screens the date, counts and buttons get their own row above the name. */}
          <div className="flex flex-col-reverse gap-3 border-b px-5 py-4 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
            <div className="flex min-w-0 flex-1 items-start gap-4">
              <div className="flex shrink-0 items-center gap-1.5">
                <ReviewMark sentiment={r.sentiment} channel={r.channel} program={r.program} id={r.id} segment={r.segment} sources={vertical} ring="neutral" className="h-10 w-10" />
                <span className="text-xl font-semibold">
                  {overallScore(r)}
                  <span className="text-sm font-normal text-muted">/10</span>
                </span>
              </div>
              <div className="min-w-0 flex-1 border-l pl-4">
                <h1 id={headingId} className="text-lg font-semibold text-brand">
                  {r.customer}
                </h1>
                <p className="text-xs text-muted">
                  {placeLine}
                  {itemLine && <> · {itemLine}</>}
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5">
                  <CommentFlags
                    response={r}
                    extra={
                      <>
                        {suggested && (
                          <button type="button" onClick={openComposer} className="rounded-full hover:underline" title={`${suggested} — opens the reply composer`}>
                            <FlagItem icon={LuTarget} tone="bg-brand-soft text-brand" label="Suggested action" />
                          </button>
                        )}
                      </>
                    }
                  />
                  <FlagItem icon={LuGauge} tone="bg-background text-muted" label={`Effort: ${effortWord}`} />
                </div>
              </div>
            </div>
            <div className="flex shrink-0 flex-row-reverse items-start justify-between gap-3 sm:flex-col sm:items-end sm:gap-1.5 sm:text-right">
              <div className="flex items-center gap-1">
                <p className="mr-1 hidden text-xs text-muted lg:block">
                  {when.long.replace(/, (\d+:\d+ [AP]M)$/, ' at $1')} {TIME_ZONE_LABEL}
                </p>
                <button
                  onClick={() => setLiked((v) => !v)}
                  aria-pressed={liked}
                  aria-label={liked ? 'Unlike' : 'Like'}
                  className={`rounded-md p-1 max-sm:p-3 transition hover:bg-black/5 ${liked ? 'text-brand' : 'text-subtle'}`}
                >
                  <LuThumbsUp className={`h-4 w-4 ${liked ? 'fill-brand/20' : ''}`} />
                </button>
                <button
                  onClick={onToggleStar}
                  aria-pressed={starred}
                  aria-label={starred ? 'Remove star' : 'Add star'}
                  className="rounded-md p-1 max-sm:p-3 text-subtle transition hover:bg-black/5 hover:text-neu"
                >
                  <Star className={`h-4 w-4 ${starred ? 'fill-neu text-neu' : ''}`} />
                </button>
              </div>
              <div className="space-y-1.5">
                <p className="text-xs text-muted lg:hidden">
                  {when.dateTime} {TIME_ZONE_LABEL}
                </p>
                <p className="flex gap-2 text-xs text-brand underline underline-offset-2 sm:justify-end">
                  <span>{liked ? '1 like' : '0 likes'}</span>
                  <span>{viewers === 1 ? '1 viewer' : `${viewers} viewers`}</span>
                  <span>{subscribed ? '1 subscriber' : '0 subscribers'}</span>
                </p>
              </div>
            </div>
          </div>

          {/* Action bar: fixed to the bottom on phones, and out of the way while writing. */}
          <div
            className={`flex flex-wrap items-center justify-center gap-2 border-b px-4 py-3 max-sm:fixed max-sm:inset-x-0 max-sm:bottom-0 max-sm:z-40 max-sm:flex-nowrap max-sm:border-b-0 max-sm:border-t max-sm:bg-card max-sm:py-2 max-sm:pb-[calc(0.5rem+env(safe-area-inset-bottom))] ${
              working ? 'max-sm:hidden' : ''
            }`}
          >
            <RespondMenu
              replied={replied}
              templates={templates}
              suggestedIds={suggestedIds}
              preview={(t) => fillTemplate(t.body, fillValues)}
              onAI={() => startReply('', true)}
              onTemplate={(t) => startReply(fillTemplate(t.body, fillValues), false, t.name)}
              onNewTemplate={() => {
                setEditingTemplate(true);
                setResponding(false);
                setNoteMode(null);
              }}
            />
            <button onClick={() => openNote('note')} className={phoneBtn}>
              Add Note
            </button>
            <button onClick={() => setMoreOpen(true)} aria-haspopup="dialog" className={phoneBtn}>
              More
            </button>
            {moreOpen && (
              <Sheet title="More actions" onClose={() => setMoreOpen(false)}>
                <div className="p-2">
                  <button onClick={fromMore(assignAlert)} disabled={alertOpen || replied} className={moreItem}>
                    Assign Alert
                  </button>
                  <button onClick={fromMore(closeAlert)} disabled={!alertOpen} className={moreItem}>
                    Close Alert
                  </button>
                  <button onClick={fromMore(() => openNote('comment'))} className={moreItem}>
                    Comment
                  </button>
                  <button onClick={fromMore(() => setSubscribed((v) => !v))} aria-pressed={subscribed} className={moreItem}>
                    {subscribed ? 'Unsubscribe' : 'Subscribe'}
                  </button>
                </div>
                <div className="border-t p-2">
                  <p className="px-3 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-wide text-muted">Start an action plan for</p>
                  {r.themes.map((t) => (
                    <button key={t} onClick={fromMore(() => startPlan(t))} className={moreItem}>
                      {t}
                    </button>
                  ))}
                </div>
              </Sheet>
            )}
            <div className="flex flex-wrap justify-center gap-2 max-sm:hidden md:flex-nowrap md:gap-0 md:rounded-full md:border">
              <div className="relative">
                <button
                  onClick={() => setPlanOpen((v) => !v)}
                  aria-haspopup="menu"
                  aria-expanded={planOpen}
                  className={`${barBase} md:rounded-l-full`}
                >
                  Action Plan <ChevronDown className="h-3.5 w-3.5" />
                </button>
                {planOpen && (
                  <div role="menu" className="absolute left-0 top-full z-30 mt-1 w-64 rounded-lg border bg-card p-1 text-left shadow-lg">
                    <p className="px-2 py-1 text-[11px] font-semibold uppercase tracking-wide text-muted">Start an action plan for</p>
                    {r.themes.map((t) => (
                      <button
                        key={t}
                        role="menuitem"
                        onClick={() => startPlan(t)}
                        className="block w-full rounded-md px-2 py-1.5 text-left text-sm hover:bg-black/[0.04]"
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <button
                onClick={assignAlert}
                disabled={alertOpen || replied}
                className={barBtn}
              >
                Assign Alert
              </button>
              <button
                onClick={closeAlert}
                disabled={!alertOpen}
                className={barBtn}
              >
                Close Alert
              </button>
              <button onClick={() => openNote('note')} aria-expanded={noteMode === 'note'} className={barBtn}>
                Add Note
              </button>
              <button onClick={() => setSubscribed((v) => !v)} aria-pressed={subscribed} className={barBtn}>
                {subscribed ? 'Subscribed' : 'Subscribe'}
              </button>
              <button onClick={() => openNote('comment')} aria-expanded={noteMode === 'comment'} className={`${barBtn} md:rounded-r-full`}>
                Comment
              </button>
            </div>
          </div>
        </div>

        <div className="divide-y">
          {(banner || working) && (
            <Section>
              <div ref={workRef} className="scroll-mt-20 space-y-4">
                {banner && (
                  <div role="status" className="flex items-center gap-2 rounded-xl border border-pos/30 bg-pos/5 p-3 text-sm">
                    <Check className="h-5 w-5 shrink-0 text-pos-ink" />
                    <span>{banner}</span>
                  </div>
                )}
                {editingTemplate && <TemplateEditor onSave={saveTemplate} onCancel={() => setEditingTemplate(false)} />}
                {responding && (
                  <ReplyComposer
                    key={composeStart.key}
                    response={r}
                    start={composeStart}
                    onSend={handleSend}
                    onCancel={() => setResponding(false)}
                    onSendingChange={setSending}
                  />
                )}
                {noteMode && (
                  <div className="rounded-xl border bg-background p-4">
                    <label htmlFor="note-input" className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted">
                      {noteMode === 'note' ? 'Internal note' : 'Comment for your team'}
                    </label>
                    <textarea
                      id="note-input"
                      value={noteText}
                      onChange={(e) => setNoteText(e.target.value)}
                      rows={3}
                      placeholder={noteMode === 'note' ? 'Add a note for your team…' : 'Comment on this response…'}
                      className="w-full resize-none rounded-lg border bg-card p-3 text-sm outline-none focus:border-brand"
                    />
                    <div className="mt-2 flex justify-end gap-2">
                      <button
                        onClick={() => {
                          setNoteText('');
                          setNoteMode(null);
                        }}
                        className="rounded-lg border px-3 py-1.5 text-sm font-medium hover:bg-black/[0.03]"
                      >
                        Cancel
                      </button>
                      <button
                        onClick={() => {
                          const t = noteText.trim();
                          if (!t) return;
                          onAddNote(t, noteMode);
                          setNoteText('');
                          setNoteMode(null);
                        }}
                        className="rounded-lg bg-brand px-3 py-1.5 text-sm font-semibold text-white hover:brightness-110"
                      >
                        {noteMode === 'note' ? 'Save note' : 'Post comment'}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </Section>
          )}

          {/* Who it's from and what happened */}
          {matched && (
            <Section title="Customer Information">
              <div className="grid gap-x-10 gap-y-5 sm:grid-cols-2">
                <InfoGroup title="Customer information" rows={customerRows} />
                <InfoGroup title={`${vertical.labels.orderNoun} information`} rows={transactionRows} />
              </div>
              {automated}
              <Link
                href={`/customers?c=${encodeURIComponent(r.customer)}`}
                className="mt-5 inline-block text-sm font-semibold text-brand hover:underline"
              >
                View full profile
              </Link>
            </Section>
          )}
          {facts && (
            <Section title="Review Information">
              <div className="grid gap-x-10 gap-y-5 sm:grid-cols-2">
                <InfoGroup title="Reviewer" rows={reviewerRows} />
                <InfoGroup title="Review" rows={reviewRows} />
              </div>
              {!facts.matched && (
                <p className="mt-4 rounded-lg bg-background px-3 py-2.5 text-sm text-muted">
                  <span className="font-medium text-foreground">Not matched to a customer record.</span> {facts.unmatched}
                </p>
              )}
              {!matched && automated}
            </Section>
          )}

          {/* Activity */}
          <Section title="Activity">
            {entries.length === 0 && !alertSeeded ? (
              <p className="text-sm text-muted">No activity yet. Use Respond to send a reply, or Add Note for your team.</p>
            ) : (
              <div className="space-y-5">
                {entries.map((e) => (
                  <ActivityRow key={e.id} entry={e} property={prop} />
                ))}
                {alertSeeded && (
                  <ActivityRow
                    entry={{
                      id: -1,
                      kind: 'event',
                      body: `Alert created: ${alertName}`,
                      author: 'System generated',
                      when: `${when.dateTime} ${TIME_ZONE_LABEL}`,
                    }}
                    property={prop}
                  />
                )}
              </div>
            )}
          </Section>

          {/* Comment */}
          {r.verbatim && (
            <Section title="Comment">
              <label className="mb-4 flex w-fit flex-col gap-1 text-xs text-muted">
                Sentence highlight
                <span className="relative">
                  <select
                    value={highlight}
                    onChange={(e) => setHighlight(e.target.value as Highlight)}
                    className="min-w-[180px] appearance-none rounded-full border bg-card px-4 py-1.5 pr-9 text-sm text-foreground outline-none focus:border-brand"
                  >
                    <option value="sentiment">Sentiment</option>
                    <option value="topics">Topics</option>
                    <option value="none">None</option>
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-subtle" />
                </span>
              </label>
              <div className="flex gap-3">
                <LuMessageCircle className="mt-0.5 h-6 w-6 shrink-0 text-subtle" aria-hidden />
                <div className="min-w-0">
                  <p className="text-xs text-muted">
                    {facts ? `${src!.label} · ${facts.reviewer}` : `Reason for ${METRIC_NAME[r.metric]} score · ${r.program}`}
                  </p>
                  <CommentText key={r.id} response={r} highlight={highlight} />
                  <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm">
                    <span className="text-muted">Topics:</span>
                    {r.themes.map((t) => (
                      <span key={t}>{t}</span>
                    ))}
                  </p>
                </div>
              </div>
            </Section>
          )}

          {/* Scores */}
          <Section title="Scores">
            {mainScore ? (
              <>
                <h4 className="mb-2 text-sm font-semibold">{mainScore.heading}</h4>
                <ScoreBar label={mainScore.label} value={mainScore.value} max={mainScore.max} invert={mainScore.invert} />
              </>
            ) : (
              <p className="text-sm">
                <span className="text-muted">{src?.mark ?? 'Review'}:</span> {facts?.rating}
              </p>
            )}
            <h4 className="mb-2 mt-6 text-sm font-semibold">Key scores</h4>
            {keyScores.map(([l, v, m]) => (
              <ScoreBar key={l} label={l} value={v} max={m} />
            ))}
          </Section>
        </div>
      </article>
    </div>
  );
}

// A panel section: a full-width divider, with the content in a readable column.
function Section({ title, children }: { title?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="px-4 py-6 sm:px-10">
      <div className="mx-auto max-w-3xl">
        {title && <h3 className="mb-3 text-base font-semibold">{title}</h3>}
        {children}
      </div>
    </section>
  );
}

// One score as a bar, coloured by its scale's own bands: on 0–10, 9–10 green,
// 7–8 amber, 0–6 red (as NPS reads it); on 1–5, 4–5 green, 3 amber; on the
// 1–7 effort scale, lower is better: 1–3 green, 4 amber.
function ScoreBar({ label, value, max, invert = false }: { label: string; value: number; max: number; invert?: boolean }) {
  const share = value / max;
  const band = invert
    ? value <= 3 ? 'pos' : value === 4 ? 'neu' : 'neg'
    : max === 5
      ? value >= 4 ? 'pos' : value === 3 ? 'neu' : 'neg'
      : value >= 9 ? 'pos' : value >= 7 ? 'neu' : 'neg';
  const color = band === 'pos' ? 'bg-pos' : band === 'neu' ? 'bg-neu' : 'bg-neg';
  return (
    <div className="grid grid-cols-[minmax(0,10rem)_1fr_2.5rem] items-center gap-4 py-2 text-sm sm:grid-cols-[14rem_1fr_3rem]">
      <span className="truncate text-muted">{label}</span>
      <span
        className="h-1.5 overflow-hidden rounded-full bg-line"
        role="meter"
        aria-label={label}
        aria-valuenow={value}
        aria-valuemin={0}
        aria-valuemax={max}
      >
        <span className={`block h-full rounded-full ${color}`} style={{ width: `${Math.max(4, share * 100)}%` }} />
      </span>
      <span className="tabular-nums">
        {value}
        <span className="text-xs text-muted">/{max}</span>
      </span>
    </div>
  );
}

type Row = [string, React.ReactNode];

// A titled column of label/value rows, labels in a fixed column on the left.
function InfoGroup({ title, rows }: { title: string; rows: Row[] }) {
  return (
    <div>
      <h4 className="mb-1 text-sm font-medium">{title}</h4>
      <dl>
        {rows.map(([label, value]) => (
          <div key={label} className="grid grid-cols-[8rem_1fr] gap-3 border-b py-2 text-[13px] last:border-0">
            <dt className="text-muted">{label}</dt>
            <dd className="min-w-0 break-words">{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

const AREA_CODES = ['619', '212', '312', '512', '415', '646'];

function ActivityRow({ entry: e, property }: { entry: ActivityEntry; property: { id: string; name: string } }) {
  if (e.kind === 'event') {
    return (
      <div className="flex gap-3">
        <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full bg-background text-muted">
          <Bell className="h-4 w-4" />
        </span>
        <div className="min-w-0">
          <p className="text-sm font-semibold">{e.body}</p>
          <p className="text-xs text-muted">
            {e.when} · {e.author}
          </p>
        </div>
      </div>
    );
  }
  if (e.kind === 'note' || e.kind === 'comment') {
    return (
      <div className="flex gap-3">
        <span
          className={`mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full ${e.kind === 'note' ? 'bg-neu/10 text-neu-ink' : 'bg-brand-soft text-brand'}`}
        >
          <StickyNote className="h-4 w-4" />
        </span>
        <div className="min-w-0">
          <p className="text-sm font-semibold">{e.kind === 'note' ? 'Note added' : 'Comment'}</p>
          <p className="text-xs text-muted">
            {e.when} · {e.author}
          </p>
          <p className="mt-1.5 whitespace-pre-line text-sm text-foreground">{e.body}</p>
        </div>
      </div>
    );
  }
  return (
    <div className="flex gap-3">
      <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full bg-brand text-white">
        <CornerUpLeft className="h-4 w-4" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold">
          {e.postedOn ? `Marked as replied on ${e.postedOn}` : `Reply Sent${e.tone ? ` · ${e.tone}` : ''} — Thank You`}
        </p>
        <p className="text-xs text-muted">
          {e.when} · {e.author}
          {e.caseId ? (
            <>
              {' · '}
              <Link href="/cases" className="font-medium text-brand hover:underline">
                logged to case {e.caseId} · Resolved
              </Link>
            </>
          ) : null}
        </p>
        {e.postedOn ? (
          <p className="mt-2 text-sm text-muted">Posted publicly:</p>
        ) : (
          <p className="mt-2 text-sm">
            <span className="text-muted">Subject:</span> Re: your recent stay — {property.name}
          </p>
        )}
        <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-brand">{e.body}</p>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------

type Stage = 'compose' | 'confirm' | 'sending';

function ReplyComposer({
  response: r,
  start,
  onSend,
  onCancel,
  onSendingChange,
}: {
  response: Response;
  start: { text: string; ai: boolean; template?: string }; // an AI draft, or a template's text
  onSend: (args: { text: string; tone: Tone; logToCase: boolean; ai: boolean; postedOn?: string }) => void;
  onCancel: () => void;
  onSendingChange: (sending: boolean) => void;
}) {
  const { vertical } = useVertical();
  const [voice] = useState<BrandVoice>(() => loadVoice());
  const [tone, setTone] = useState<Tone>(() => defaultTone(r));
  const [variant, setVariant] = useState(0);
  const [generated, setGenerated] = useState(start.ai);
  // Replies to reviews are posted on the review site, not sent from Sentia.
  const offPlatform = isPublicChannel(r.channel);
  const src = sourceDetail(r, vertical);
  const source = src?.platform ?? null;
  const gen = useMemo(() => draftReply(r, voice, tone, variant), [r, voice, tone, variant]);
  const dest = replyDestination(source, r.id);
  const where =
    src?.mark === 'App Store' ? 'the App Store' : (src?.mark ?? 'the review site');
  const conflicts = gen.appliedVoice.avoided.filter((p) => r.verbatim.toLowerCase().includes(p.toLowerCase()));

  const [text, setText] = useState(start.text);
  const [dirty, setDirty] = useState(false);
  const [revealed, setRevealed] = useState(0);
  const [revealing, setRevealing] = useState(false);
  const [stage, setStage] = useState<Stage>('compose');
  const [groundingOpen, setGroundingOpen] = useState(true);
  const [copied, setCopied] = useState(false);
  const [logToCase, setLogToCase] = useState(r.sentiment === 'negative');
  const [pendingReplace, setPendingReplace] = useState<null | { tone?: Tone; regen?: boolean; generate?: boolean }>(null);

  const intervalRef = useRef<number | null>(null);
  const timeoutRef = useRef<number | null>(null);
  const groundingId = useId();
  const frozen = stage !== 'compose';

  // Reveal only runs once the analyst opts into AI generation. State updates are
  // scheduled on the next frame (and then the interval), never synchronously in
  // the effect body.
  useEffect(() => {
    if (!generated) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const total = gen.draft.length;
    const step = Math.max(2, Math.ceil(total / 70));
    const frame = window.requestAnimationFrame(() => {
      setText(gen.draft);
      setDirty(false);
      if (reduce) {
        setRevealed(total);
        setRevealing(false);
        return;
      }
      setRevealed(0);
      setRevealing(true);
      let i = 0;
      intervalRef.current = window.setInterval(() => {
        i = Math.min(total, i + step);
        setRevealed(i);
        if (i >= total) {
          if (intervalRef.current) window.clearInterval(intervalRef.current);
          intervalRef.current = null;
          setRevealing(false);
        }
      }, 16);
    });
    return () => {
      window.cancelAnimationFrame(frame);
      if (intervalRef.current) window.clearInterval(intervalRef.current);
      intervalRef.current = null;
    };
  }, [gen.draft, generated]);

  useEffect(
    () => () => {
      if (timeoutRef.current !== null) window.clearTimeout(timeoutRef.current);
    },
    [],
  );

  const stopReveal = () => {
    if (intervalRef.current) window.clearInterval(intervalRef.current);
    intervalRef.current = null;
    setRevealed(gen.draft.length);
    setRevealing(false);
  };

  const generate = () => {
    if (frozen) return;
    if (text.trim()) return setPendingReplace({ generate: true });
    setGenerated(true);
  };
  const changeTone = (t: Tone) => {
    if (t === tone || revealing || frozen) return;
    if (dirty) return setPendingReplace({ tone: t });
    setTone(t);
    setVariant(0);
  };
  const bumpVariant = () => {
    let v = variant;
    for (let i = 0; i < 20; i++) {
      v += 1;
      if (draftReply(r, voice, tone, v).draft !== gen.draft) break;
    }
    setVariant(v);
  };
  const regenerate = () => {
    if (revealing || frozen) return;
    if (dirty) return setPendingReplace({ regen: true });
    bumpVariant();
  };
  const applyReplace = () => {
    if (!pendingReplace) return;
    if (pendingReplace.generate) {
      setGenerated(true);
    } else if (pendingReplace.tone) {
      setTone(pendingReplace.tone);
      setVariant(0);
    } else {
      bumpVariant();
    }
    setPendingReplace(null);
  };
  const copy = () => {
    try {
      navigator.clipboard?.writeText(text);
    } catch {
      /* ignore */
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1200);
  };
  const send = () => {
    setStage('sending');
    onSendingChange(true);
    const postedOn = offPlatform ? where : undefined;
    timeoutRef.current = window.setTimeout(() => onSend({ text, tone, logToCase, ai: generated, postedOn }), 650);
  };

  const first = r.customer.split(' ')[0];
  const canSend = text.trim().length > 0 && !revealing;

  return (
    <div className="rounded-2xl border border-brand/30 bg-brand-soft/30 p-4 sm:p-5">
      <div className="flex items-center justify-between">
        <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted">
          {generated ? (
            <>
              <Sparkles className="h-3.5 w-3.5 text-brand" /> AI draft
              {dirty && (
                <span className="ml-1 rounded-full bg-card px-2 py-0.5 text-[10px] font-medium normal-case text-muted">
                  Edited
                </span>
              )}
            </>
          ) : (
            <>
              <CornerUpLeft className="h-3.5 w-3.5 text-brand" /> {start.template ? `From template: ${start.template}` : 'Your reply'}
            </>
          )}
        </p>
        {generated && (
          <span
            className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
              gen.confidence === 'High' ? 'bg-brand-soft text-brand' : 'bg-neu/10 text-neu-ink'
            }`}
          >
            {gen.confidence} confidence
          </span>
        )}
      </div>

      {/* Grounding — only once AI has drafted */}
      {generated && (
        <div className="mt-3 overflow-hidden rounded-xl border bg-card">
          <button
            onClick={() => setGroundingOpen((o) => !o)}
            aria-expanded={groundingOpen}
            aria-controls={groundingId}
            className="flex w-full items-center justify-between px-3.5 py-2.5 text-left"
          >
            <span className="text-xs font-semibold">Grounded in your data</span>
            <ChevronDown className={`h-4 w-4 text-muted transition ${groundingOpen ? 'rotate-180' : ''}`} />
          </button>
          {groundingOpen && (
            <div id={groundingId} className="space-y-3 border-t p-3.5">
              <p className="text-[13px] leading-relaxed text-muted">
                {gen.firstSeen ? (
                  <>
                    This is the first review we’ve seen about “{gen.primaryTheme}” — drafted from your{' '}
                    <span className="font-medium text-foreground">{voice.brand}</span> brand voice.
                  </>
                ) : (
                  <>
                    Drafted from <span className="font-medium text-foreground">{voice.brand}</span> brand voice +{' '}
                    {gen.references.length} similar review{gen.references.length === 1 ? '' : 's'} about “{gen.primaryTheme}”.
                  </>
                )}
              </p>
              <div className="flex flex-wrap gap-1.5">
                <span className="rounded-md bg-brand-soft px-2 py-0.5 text-[11px] font-medium text-brand">
                  {gen.themeCount} mentions of {gen.primaryTheme}
                </span>
                {gen.exactCount > 1 && (
                  <span className="rounded-md bg-brand-soft px-2 py-0.5 text-[11px] font-medium text-brand">
                    Exact wording seen {gen.exactCount}×
                  </span>
                )}
              </div>
              <div className="space-y-2">
                {gen.references.map((c, i) => (
                  <div
                    key={c.id}
                    className="animate-rise rounded-lg border bg-background p-2.5"
                    style={{ animationDelay: `${i * 90}ms` }}
                  >
                    <div className="flex items-start gap-2">
                      <ReviewMark sentiment={c.sentiment} channel={c.channel} program={c.program} id={c.id} segment={c.segment} sources={vertical} className="h-7 w-7" />
                      <div className="min-w-0 flex-1">
                        <p className="line-clamp-2 text-[13px]">“{c.verbatim}”</p>
                        <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-muted">
                          <span>{c.customer}</span>·<span>{relativeTime(c.daysAgo)}</span>
                          {c.exact && (
                            <span className="rounded bg-brand-soft px-1.5 py-0.5 font-medium text-brand">exact match</span>
                          )}
                          {c.sentiment !== r.sentiment && <SentimentTag sentiment={c.sentiment} />}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              <div className="border-t pt-2.5 text-[11px] leading-relaxed text-muted">
                <p>
                  <span className="font-medium text-foreground">Voice:</span> {gen.appliedVoice.name} · {gen.appliedVoice.doPhrase}
                </p>
                <p className="mt-1 flex flex-wrap items-center gap-1">
                  <span className="font-medium text-foreground">Avoided:</span>
                  {gen.appliedVoice.avoided.map((a) => (
                    <span key={a} className="text-muted line-through decoration-muted/50">
                      {a}
                    </span>
                  ))}
                  <Link href="/settings" className="ml-auto font-medium text-brand hover:underline">
                    Edit in Settings
                  </Link>
                </p>
              </div>
            </div>
          )}
        </div>
      )}

      {conflicts.length > 0 && (
        <p className="mt-3 flex items-start gap-2 rounded-lg border border-neu/30 bg-neu/10 px-3 py-2 text-xs text-neu-ink">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>
            This customer mentions {conflicts.map((c) => `“${c}”`).join(', ')}, which your brand voice never says. The
            draft avoids {conflicts.length === 1 ? 'it' : 'them'}, so check the reply still answers what they asked.
          </span>
        </p>
      )}

      {/* Draft / your reply */}
      <div className="mt-3">
        {generated && revealing ? (
          <div className="min-h-[8rem] whitespace-pre-line rounded-xl border bg-card p-4 text-[15px] leading-relaxed">
            {gen.draft.slice(0, revealed)}
            <span aria-hidden className="caret-blink ml-0.5 inline-block h-[1.1em] w-0.5 -translate-y-0.5 bg-brand align-middle" />
          </div>
        ) : (
          <textarea
            aria-label="Reply"
            value={text}
            readOnly={frozen}
            placeholder={`Write your reply to ${first}, or generate one with AI…`}
            onChange={(e) => {
              setText(e.target.value);
              setDirty(true);
            }}
            rows={Math.min(16, Math.max(6, text.split('\n').length + 1))}
            className="w-full resize-none rounded-xl border bg-card p-4 text-[15px] max-sm:min-h-40 max-sm:field-sizing-content leading-relaxed outline-none focus:border-brand read-only:opacity-80"
          />
        )}
        {generated && revealing && (
          <button onClick={stopReveal} className="mt-1.5 text-xs font-medium text-muted hover:text-foreground">
            Skip animation
          </button>
        )}
        {generated && !revealing && (
          <p className="sr-only" role="status" aria-live="polite">
            AI reply drafted: {text}
          </p>
        )}
      </div>

      {/* Generate CTA (before AI) OR tone + regenerate (after AI) */}
      {!generated ? (
        <div className="mt-3">
          <button
            onClick={generate}
            disabled={frozen}
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-brand bg-card py-2.5 text-sm font-semibold text-brand transition hover:bg-brand-soft disabled:opacity-50"
          >
            <Sparkles className="h-4 w-4" /> Generate with AI
          </button>
          <p className="mt-1.5 text-center text-[11px] text-muted">
            Writes a brand-voice reply grounded in similar reviews — you can edit it before sending.
          </p>
        </div>
      ) : (
        <>
          <div className="mt-4">
            <p id={`${groundingId}-tone`} className="mb-1.5 text-xs font-medium text-muted">
              Tone
            </p>
            <div role="radiogroup" aria-labelledby={`${groundingId}-tone`} className="flex rounded-lg border bg-card p-0.5">
              {TONES.map((t) => (
                <button
                  key={t.id}
                  role="radio"
                  aria-checked={tone === t.id}
                  onClick={() => changeTone(t.id)}
                  disabled={revealing || frozen}
                  className={`flex-1 rounded-md px-3 py-1.5 text-sm font-medium transition disabled:opacity-50 ${
                    tone === t.id ? 'bg-brand text-white' : 'text-muted hover:text-foreground'
                  }`}
                >
                  {t.id}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-3 flex gap-2">
            <button
              onClick={regenerate}
              disabled={revealing || frozen}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border bg-card py-2 text-sm font-medium transition hover:bg-black/[0.03] disabled:opacity-50"
            >
              <RotateCcw className="h-4 w-4" /> Regenerate
            </button>
            <button
              onClick={copy}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border bg-card py-2 text-sm font-medium transition hover:bg-black/[0.03]"
            >
              {copied ? <Check className="h-4 w-4 text-pos-ink" /> : <Copy className="h-4 w-4" />}
              {copied ? 'Copied' : 'Copy'}
            </button>
          </div>
          <p className="sr-only" role="status" aria-live="polite">
            {copied ? 'Copied to clipboard' : ''}
          </p>
        </>
      )}

      {pendingReplace && (
        <div className="mt-3 flex items-center justify-between gap-3 rounded-lg border border-neu/40 bg-neu/5 p-3 text-sm">
          <span>
            {pendingReplace.generate
              ? 'Replace your reply with an AI-generated draft?'
              : 'Replace your edits with a fresh draft?'}
          </span>
          <div className="flex shrink-0 gap-2">
            <button onClick={() => setPendingReplace(null)} className="rounded-md px-2.5 py-1 text-sm font-medium text-muted hover:text-foreground">
              Keep
            </button>
            <button onClick={applyReplace} className="rounded-md bg-brand px-2.5 py-1 text-sm font-semibold text-white hover:brightness-110">
              Replace
            </button>
          </div>
        </div>
      )}

      {/* Footer */}
      <div className="mt-4 border-t pt-4">
        {stage === 'confirm' ? (
          <div className="space-y-3">
            <p className="text-sm font-medium">
              {offPlatform ? `Mark this ${src?.label ?? r.channel} as replied?` : `Send reply to ${first} via ${r.channel}?`}
            </p>
            <label className="flex cursor-pointer items-center gap-2 text-sm text-muted">
              <input
                type="checkbox"
                checked={logToCase}
                onChange={(e) => setLogToCase(e.target.checked)}
                className="h-4 w-4 accent-[var(--brand)]"
              />
              Log to a case and mark it resolved
            </label>
            <p className="text-[11px] leading-relaxed text-muted">
              {offPlatform
                ? `Do this after you’ve posted the reply on ${where}. Sentia records who marked it and when.`
                : 'Replies are reviewed by you before they leave Sentia — we never auto-send.'}
            </p>
            <div className="flex gap-2">
              <button onClick={() => setStage('compose')} className="flex-1 rounded-lg border bg-card py-2.5 text-sm font-semibold hover:bg-black/[0.03]">
                Back
              </button>
              <button
                onClick={send}
                className="flex flex-[2] items-center justify-center gap-2 rounded-lg bg-brand py-2.5 text-sm font-semibold text-white hover:brightness-110"
              >
                {offPlatform ? (
                  <>
                    <CheckCheck className="h-4 w-4" /> Mark as replied
                  </>
                ) : (
                  <>
                    <Send className="h-4 w-4" /> Send
                  </>
                )}
              </button>
            </div>
          </div>
        ) : offPlatform ? (
          <div className="space-y-2.5">
            <p className="text-xs text-muted">
              Replies on {where} are public and can’t be sent from Sentia. Copy the reply, post it there, then
              mark it as replied.
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={onCancel}
                disabled={stage === 'sending'}
                className="rounded-lg border bg-card px-4 py-2.5 text-sm font-semibold hover:bg-black/[0.03] disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                onClick={copy}
                disabled={!canSend || stage === 'sending'}
                className="flex items-center justify-center gap-1.5 rounded-lg border bg-card px-4 py-2.5 text-sm font-semibold hover:bg-black/[0.03] disabled:opacity-50"
              >
                {copied ? <Check className="h-4 w-4 text-pos-ink" /> : <Copy className="h-4 w-4" />}
                {copied ? 'Copied' : 'Copy reply'}
              </button>
              {dest && (
                <a
                  href={dest.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-1.5 rounded-lg border bg-card px-4 py-2.5 text-sm font-semibold hover:bg-black/[0.03]"
                >
                  <ExternalLink className="h-4 w-4" /> Open in {dest.name}
                  <span className="sr-only">(opens in a new tab)</span>
                </a>
              )}
              <button
                onClick={() => setStage('confirm')}
                disabled={!canSend || stage === 'sending'}
                aria-busy={stage === 'sending'}
                className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-brand px-4 py-2.5 text-sm font-semibold text-white transition hover:brightness-110 disabled:opacity-60"
              >
                {stage === 'sending' ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" /> Saving…
                  </>
                ) : (
                  <>
                    <CheckCheck className="h-4 w-4" /> Mark as replied
                  </>
                )}
              </button>
            </div>
          </div>
        ) : (
          <div className="flex gap-2">
            <button
              onClick={onCancel}
              disabled={stage === 'sending'}
              className="rounded-lg border bg-card px-4 py-3 text-sm font-semibold hover:bg-black/[0.03] disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              onClick={() => setStage('confirm')}
              disabled={!canSend || stage === 'sending'}
              aria-busy={stage === 'sending'}
              className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-brand py-3 text-sm font-semibold text-white transition hover:brightness-110 disabled:opacity-60"
            >
              {stage === 'sending' ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" /> Sending…
                </>
              ) : (
                <>
                  <Send className="h-4 w-4" /> Send reply
                </>
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
