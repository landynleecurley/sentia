import { PageHead } from '@/components/console/PageHead';

export default function ThemesPage() {
  return (
    <div>
      <PageHead title="Text Analytics" subtitle="The themes driving your scores." />
      <div className="grid place-items-center rounded-xl border bg-card py-24 text-sm text-muted">
        Theme analysis coming online…
      </div>
    </div>
  );
}
