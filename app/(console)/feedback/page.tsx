import { PageHead } from '@/components/console/PageHead';

export default function FeedbackPage() {
  return (
    <div>
      <PageHead title="Feedback" subtitle="Every response, across every channel." />
      <div className="grid place-items-center rounded-xl border bg-card py-24 text-sm text-muted">
        Response feed coming online…
      </div>
    </div>
  );
}
