'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { RefreshCw } from 'lucide-react';

type RefreshState = 'idle' | 'loading' | 'slow' | 'updated' | 'done' | 'error';

interface RefreshApiResponse {
  checked?: boolean;
  hasRuntimeKey?: boolean;
  currentWeek?: string;
  latestWeek?: string;
  updated?: boolean;
  refreshedQuestions?: number;
  message?: string;
}

interface RefreshStatusButtonProps {
  currentWeek?: string;
  compact?: boolean;
  onUpdated?: (nextWeek: string) => void;
  className?: string;
}

export function RefreshStatusButton({
  currentWeek,
  compact = false,
  onUpdated,
  className = '',
}: RefreshStatusButtonProps) {
  const router = useRouter();
  const [status, setStatus] = useState<RefreshState>('idle');
  const [message, setMessage] = useState<string | null>(null);
  const slowTimerRef = useRef<number | null>(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (slowTimerRef.current !== null) {
        window.clearTimeout(slowTimerRef.current);
        slowTimerRef.current = null;
      }
    };
  }, []);

  const clearSlowTimer = () => {
    if (slowTimerRef.current !== null) {
      window.clearTimeout(slowTimerRef.current);
      slowTimerRef.current = null;
    }
  };

  const handleRefresh = async () => {
    if (status === 'loading' || status === 'slow') return;
    clearSlowTimer();
    setStatus('loading');
    setMessage(null);

    slowTimerRef.current = window.setTimeout(() => {
      if (!mountedRef.current) return;
      setStatus((prev) => (prev === 'loading' ? 'slow' : prev));
      setMessage('외부 API 응답을 확인하는 중입니다. 잠시만 기다려 주세요.');
    }, 2500);

    try {
      const res = await fetch('/api/refresh', { method: 'POST', cache: 'no-store' });
      clearSlowTimer();
      if (!mountedRef.current) return;

      if (!res.ok) {
        setStatus('error');
        setMessage(`최신 측정 주 확인 실패 (HTTP ${res.status})`);
        return;
      }

      const data = (await res.json()) as RefreshApiResponse;
      if (!mountedRef.current) return;

      const fallbackWeek = data.currentWeek || currentWeek || '';
      if (data.updated === true) {
        setStatus('updated');
        setMessage(
          data.message ??
            (fallbackWeek
              ? `새 측정 주(${fallbackWeek}) 데이터로 갱신했습니다.`
              : '새 측정 주 데이터로 갱신했습니다.'),
        );
        if (onUpdated) {
          onUpdated(data.currentWeek || data.latestWeek || '');
        } else {
          router.refresh();
        }
      } else {
        setStatus('done');
        setMessage(
          data.message ??
            (fallbackWeek
              ? `현재 측정 주(${fallbackWeek}) 데이터를 사용 중입니다.`
              : '현재 캐시 데이터를 사용 중입니다.'),
        );
      }
    } catch {
      clearSlowTimer();
      if (!mountedRef.current) return;
      setStatus('error');
      setMessage('네트워크 응답 지연으로 최신 측정 주를 확인하지 못했습니다.');
    }
  };

  const isBusy = status === 'loading' || status === 'slow';
  const messageToneClass =
    status === 'error'
      ? 'text-[var(--warn)]'
      : status === 'slow'
        ? 'text-[var(--caution)]'
        : 'text-[var(--accent)]';

  return (
    <div
      className={
        compact
          ? `flex flex-col items-start gap-1.5 ${className}`
          : `flex flex-col sm:items-end gap-1.5 ${className}`
      }
    >
      <button
        type="button"
        onClick={handleRefresh}
        disabled={isBusy}
        aria-busy={isBusy}
        className={
          compact
            ? 'touch-target inline-flex items-center gap-1.5 px-3 rounded-md border border-[var(--hairline-strong)] bg-[var(--surface)] hover:border-[var(--ink)] text-[var(--ink)] text-[13px] font-medium cursor-pointer disabled:opacity-60 transition-colors whitespace-nowrap'
            : 'touch-target px-3.5 rounded-md border border-[var(--hairline-strong)] bg-[var(--surface)] hover:border-[var(--ink)] text-[var(--ink)] text-[13px] font-medium inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60 transition-colors whitespace-nowrap'
        }
      >
        <RefreshCw
          className={`w-3.5 h-3.5 shrink-0 ${isBusy ? 'animate-spin' : ''}`}
          aria-hidden="true"
        />
        <span>{isBusy ? '확인 중...' : '최신 측정 주 확인'}</span>
      </button>

      {message && (
        <p
          role={status === 'error' ? 'alert' : 'status'}
          aria-live={status === 'error' ? 'assertive' : 'polite'}
          className={`text-[12px] leading-snug ${messageToneClass} ${compact ? '' : 'sm:text-right'}`}
        >
          {message}
        </p>
      )}
    </div>
  );
}
