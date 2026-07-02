import { PageHead } from '@/components/console/PageHead';

export default function ProgramsPage() {
  return (
    <div>
      <PageHead title="Programs" subtitle="Your survey and listening programs." />
      <div className="grid place-items-center rounded-xl border bg-card py-24 text-sm text-muted">
        Programs coming online…
      </div>
    </div>
  );
}
