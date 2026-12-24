import Link from 'next/link';
import { AlertCircle, Clock, Inbox } from 'lucide-react';

interface StateNoticeProps {
  kind: 'empty' | 'slow' | 'error';
  title: string;
  description: string;
  actionLabel?: string;
  actionHref?: string;
  onReset?: () => void;
}

export function StateNotice({
  kind,
  title,
  description,
  actionLabel = '조건 초기화',
  actionHref,
  onReset,
}: StateNoticeProps) {
  const styles =
    kind === 'error'
      ? 'border-[var(--warn)] bg-[var(--warn-soft)] text-[var(--warn)]'
      : kind === 'slow'
        ? 'border-[var(--amber)] bg-[var(--amber-soft)] text-[var(--amber)]'
        : 'border-[var(--rule)] bg-[var(--surface)] text-[var(--ink)]';

  const Icon = kind === 'error' ? AlertCircle : kind === 'slow' ? Clock : Inbox;

  return (
    <div
      role={kind === 'error' ? 'alert' : 'status'}
      className={`border-2 p-5 ${styles}`}
    >
      <div className="flex items-start gap-3">
        <Icon className="w-5 h-5 shrink-0 mt-0.5 stroke-[1.75]" aria-hidden="true" />
        <div className="space-y-2 flex-1 min-w-0">
          <p className="font-bold text-[16px] leading-snug">{title}</p>
          <p className="text-[15px] text-[var(--ink)]">{description}</p>
          {(actionHref || onReset) && (
            <div className="pt-1">
              {onReset ? (
                <button
                  type="button"
                  onClick={onReset}
                  className="touch-target px-4 py-2 border-2 border-[var(--ink)] bg-[var(--surface)] text-[var(--ink)] font-semibold text-[15px] hover:bg-[var(--paper)] cursor-pointer"
                >
                  {actionLabel}
                </button>
              ) : actionHref ? (
                <Link
                  href={actionHref}
                  className="touch-target inline-flex items-center px-4 py-2 border-2 border-[var(--ink)] bg-[var(--surface)] text-[var(--ink)] font-semibold text-[15px] hover:bg-[var(--paper)]"
                >
                  {actionLabel}
                </Link>
              ) : null}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
