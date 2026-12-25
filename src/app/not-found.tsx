import Link from 'next/link';
import { StateNotice } from '@/components/StateNotice';

const QUICK_LINKS = [
  { href: '/', label: '첫 화면', description: '동네 학원 견적 영수증과 검증 표 시작' },
  { href: '/tour', label: '상담 투어', description: '저장한 후보 학원 비교표·방문 일정' },
  { href: '/check', label: 'AI 답변 확인', description: '직접 받은 AI 추천 문구 교육청 대조' },
  { href: '/report', label: '전국 리포트', description: '56개 학군 측정 기준과 통계' },
];

export default function NotFound() {
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-16 sm:py-24 space-y-6">
      <div className="space-y-2">
        <p className="text-[13px] font-medium text-[var(--ink-muted)] tabular-nums">404</p>
        <h1 className="display-heading text-[28px] sm:text-[34px] text-[var(--ink)]">
          요청하신 페이지를 찾을 수 없습니다
        </h1>
      </div>

      <StateNotice
        kind="empty"
        title="등록되지 않은 학군·과목이거나 주소가 변경되었습니다"
        description="아래 주요 메뉴로 이동해 지역별 AI 추천 학원 검증표와 교육청 공시 교습비를 확인해 주세요."
        actionHref="/"
        actionLabel="첫 화면으로 이동"
      />

      <nav
        aria-label="주요 페이지 바로가기"
        className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2"
      >
        {QUICK_LINKS.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="touch-target block bg-[var(--surface)] border border-[var(--hairline)] hover:border-[var(--ink)] rounded-lg px-4 py-3.5 space-y-0.5 transition-colors"
          >
            <p className="text-[15px] font-semibold text-[var(--ink)]">{item.label}</p>
            <p className="text-[13px] text-[var(--ink-secondary)]">{item.description}</p>
          </Link>
        ))}
      </nav>
    </div>
  );
}
