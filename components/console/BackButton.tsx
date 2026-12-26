import { ChevronLeft } from '@/lib/icons';

/** Returns from a full-screen detail to its list. Only shown below lg. */
export function BackButton({ onClick, children }: { onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" onClick={onClick} className="-mt-2 mb-1 inline-flex min-h-11 items-center gap-1 text-sm font-medium text-brand lg:hidden">
      <ChevronLeft className="h-4 w-4" /> {children}
    </button>
  );
}
