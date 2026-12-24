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
      ? 'border-[var(--hairline)] border-l-[var(--warn)] bg-[var(--warn-tint)] text-[var(--warn)]'
      : kind === 'slow'
        ? 'border-[var(--hairline)] border-l-[var(--caution)] bg-[var(--caution-tint)] text-[var(--caution)]'
        : 'border-[var(--hairline)] border-l-[var(--ink)] bg-[var(--surface)] text-[var(--ink)]';

  const Icon = kind === 'error' ? AlertCircle : kind === 'slow' ? Clock : Inbox;

  return (
    <div
      role={kind === 'error' ? 'alert' : 'status'}
      className={`border border-l-[3px] rounded-md p-5 ${styles}`}
    >
      <div className="flex items-start gap-3">
        <Icon className="w-5 h-5 shrink-0 mt-0.5 stroke-[1.75]" aria-hidden="true" />
        <div className="space-y-2 flex-1 min-w-0">
          <p className="font-semibold text-[16px] leading-snug">{title}</p>
          <p className="text-[15px] text-[var(--ink-secondary)]">{description}</p>
          {(actionHref || onReset) && (
            <div className="pt-1">
              {onReset ? (
                <button
                  type="button"
                  onClick={onReset}
                  className="touch-target px-4 py-2 rounded-md border border-[var(--hairline-strong)] bg-[var(--surface)] text-[var(--ink)] font-semibold text-[14px] hover:bg-[var(--surface-subtle)] cursor-pointer transition-colors"
                >
                  {actionLabel}
                </button>
              ) : actionHref ? (
                <Link
                  href={actionHref}
                  className="touch-target inline-flex items-center px-4 py-2 rounded-md border border-[var(--hairline-strong)] bg-[var(--surface)] text-[var(--ink)] font-semibold text-[14px] hover:bg-[var(--surface-subtle)] transition-colors"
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
