import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { ExternalLink, MapPin, Phone } from 'lucide-react';
import { getAcademyBySlug, getSnapshot } from '@/lib/snapshot-store';
import { getRegionMeta, getSubjectMeta } from '@/lib/regions-map';
import { STATUTORY_REFUND_RULES, buildConsultationChecklist, formatKrwMan } from '@/lib/accessibility';

export const dynamic = 'force-dynamic';

function safeDecodeSlug(raw: string): string | null {
  try {
    return decodeURIComponent(raw);
  } catch {
    return null;
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const decoded = safeDecodeSlug(slug);
  const found = decoded ? getAcademyBySlug(decoded) : null;
  if (!found) return { title: '학원 정보를 찾을 수 없습니다' };
  const region = getRegionMeta(found.academy.regionSlug);
  const subject = getSubjectMeta(found.academy.leafKey);
  return {
    title: `${found.academy.name} (${region?.shortName ?? ''} ${subject?.shortLabel ?? ''}) 교육청 등록증·교습비`,
    description: `${found.academy.name}의 교육부 나이스(NEIS) 등록 상태(${found.academy.neis.regStatus ?? '미일치'}), 공시 교습비(${formatKrwMan(found.academy.neis.tuition.minKrw)}), 일시수용정원, AI ${getSnapshot().models.length}곳 언급 기록. 출처: GenRank.com`,
  };
}

export default async function AcademyDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const decoded = safeDecodeSlug(slug);
  const found = decoded ? getAcademyBySlug(decoded) : null;
  if (!found) notFound();

  const { academy, question } = found;
  const { neis } = academy;
  const snap = getSnapshot();
  const regionMeta = getRegionMeta(academy.regionSlug);
  const subjectMeta = getSubjectMeta(academy.leafKey);
  const modelMap = new Map(snap.models.map((m) => [m.modelId, m.name]));

  const checklist = buildConsultationChecklist([academy], academy.leafKey, question.benchmark);
  const cleanTel = neis.tel && !/0000-0000/.test(neis.tel) ? neis.tel : null;
  const mapUrl = `https://map.naver.com/p/search/${encodeURIComponent(neis.roadAddress || academy.name)}`;

  return (
    <div className="max-w-4xl mx-auto px-4 py-6 sm:py-8 space-y-6">
      <nav aria-label="경로" className="flex flex-wrap items-center gap-2 text-[13px] text-[var(--muted)]">
        <Link href="/" className="hover:underline">
          홈
        </Link>
        <span>/</span>
        <Link href={`/r/${academy.regionSlug}`} className="hover:underline">
          {regionMeta?.nameKo ?? academy.regionSlug}
        </Link>
        <span>/</span>
        <Link href={`/q/${question.slug}`} className="hover:underline">
          {subjectMeta?.label ?? academy.leafKey}
        </Link>
      </nav>

      {/* Official Registration Card */}
      <section className="border-2 border-[var(--ink)] bg-[var(--surface)]">
        <div className="px-5 py-3 bg-[var(--chalk)] text-[#f6f3ec] flex flex-wrap items-baseline justify-between gap-2">
          <span className="font-serif-ledger font-bold text-[16px]">
            교육청 학원 등록 정보 × AI 추천 대조표
          </span>
          <span className="text-[12px] opacity-85 tabular-nums">
            측정 주 {question.weekStart} · 출처: GenRank.com
          </span>
        </div>

        <div className="p-5 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h1 className="font-serif-ledger font-bold text-[26px] sm:text-[30px] text-[var(--ink)]">
                {academy.name}
              </h1>
              {neis.officialName && (
                <p className="text-[14px] text-[var(--muted)] mt-1">
                  나이스 공식 등록명: <strong className="text-[var(--ink)]">{neis.officialName}</strong>
                  {neis.asnum ? ` (등록번호 ${neis.asnum})` : ''}
                </p>
              )}
              {neis.status === 'unmatched' && (
                <p className="text-[14px] text-[var(--warn)] mt-1">
                  교육청 등록명 미일치 (상호 상이·프랜차이즈 본사명·폐원 가능성)
                </p>
              )}
            </div>
            <a
              href={academy.genrankEntityUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="touch-target px-3.5 border-2 border-[var(--chalk)] text-[var(--chalk)] font-semibold text-[14px] inline-flex items-center gap-1.5"
            >
              <span>GenRank 브랜드 페이지</span>
              <ExternalLink className="w-4 h-4" aria-hidden="true" />
            </a>
          </div>

          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2.5 pt-3 border-t border-[var(--rule)] text-[15px] tabular-nums">
            <div className="flex justify-between gap-2">
              <dt className="text-[var(--muted)]">등록 상태</dt>
              <dd className="font-bold">{neis.regStatus ?? '미일치'}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-[var(--muted)]">설립일 / 업력</dt>
              <dd>
                {neis.estblYmd && /^\d{8}$/.test(neis.estblYmd)
                  ? `${neis.estblYmd.slice(0, 4)}.${neis.estblYmd.slice(4, 6)}.${neis.estblYmd.slice(6, 8)} (${neis.yearsOpen ?? 0}년차)`
                  : '미기재'}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-[var(--muted)]">일시수용정원</dt>
              <dd>
                {neis.dailyCapacity ? `${neis.dailyCapacity}명 (${neis.scaleLabel})` : '미기재'}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-[var(--muted)]">교습과정</dt>
              <dd>{neis.courseList || neis.realmName || '미기재'}</dd>
            </div>
            <div className="flex justify-between gap-2 sm:col-span-2">
              <dt className="text-[var(--muted)] shrink-0">도로명 주소</dt>
              <dd className="text-right">
                {neis.roadAddress ? `${neis.roadAddress} ${neis.detailAddress ?? ''}`.trim() : '미기재'}
              </dd>
            </div>
          </dl>

          <div className="no-print flex flex-wrap gap-2 pt-2">
            {cleanTel && (
              <a
                href={`tel:${cleanTel}`}
                className="touch-target px-4 bg-[var(--chalk)] text-[#f6f3ec] font-bold text-[15px] inline-flex items-center gap-2"
              >
                <Phone className="w-4 h-4" />
                <span>전화 ({cleanTel})</span>
              </a>
            )}
            <a
              href={mapUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="touch-target px-4 border-2 border-[var(--ink)] bg-[var(--surface)] text-[var(--ink)] font-semibold text-[15px] inline-flex items-center gap-2"
            >
              <MapPin className="w-4 h-4" />
              <span>지도 길찾기</span>
            </a>
          </div>
        </div>
      </section>

      {/* Tuition disclosure courses */}
      <section className="border border-[var(--rule)] bg-[var(--surface)] p-5 space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[var(--rule)] pb-2">
          <h2 className="font-serif-ledger font-bold text-[19px]">교육청 공시 교습비 내역</h2>
          <span className="text-[12px] text-[var(--muted)]">
            {neis.loadDtm ? `적재일 ${neis.loadDtm}` : '교육부 나이스'}
          </span>
        </div>
        {neis.tuition.disclosed ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-[14px] tabular-nums">
              <thead>
                <tr className="border-b border-[var(--ink)] bg-[var(--paper)]">
                  <th className="py-2 px-3">과정명</th>
                  <th className="py-2 px-3">구분</th>
                  <th className="py-2 px-3 text-right">공시 금액</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--rule)]">
                {neis.tuition.courses.map((c, idx) => (
                  <tr key={idx}>
                    <td className="py-2 px-3 font-medium">{c.courseName}</td>
                    <td className="py-2 px-3 text-[var(--muted)]">{c.level}</td>
                    <td className="py-2 px-3 text-right font-bold">
                      {c.amountKrw.toLocaleString('ko-KR')}원
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-[15px] text-[var(--amber)] font-medium">
            공시 미기재 — 공개 자료에 교습비 금액이 없습니다. 무료나 0원이 아니므로 상담 시 교습비 게시표를
            확인해야 합니다.
            {question.benchmark.medianKrw !== null && (
              <span className="block text-[13px] text-[var(--muted)] mt-1 font-normal">
                참고: {regionMeta?.shortName ?? ''} {subjectMeta?.label ?? ''} 공시 중앙값은{' '}
                {formatKrwMan(question.benchmark.medianKrw)}입니다.
              </span>
            )}
          </p>
        )}
      </section>

      {/* Multi-branch list if applicable */}
      {neis.branches.length > 1 && (
        <section className="border border-[var(--rule)] bg-[var(--surface)] p-5 space-y-3">
          <h2 className="font-serif-ledger font-bold text-[19px]">
            같은 이름으로 등록된 분관 ({neis.branchCount}곳{neis.branchCountTruncated ? ' 이상' : ''} 중 상위 {neis.branches.length}곳)
          </h2>
          <div className="divide-y divide-[var(--rule)] text-[14px]">
            {neis.branches.map((b) => (
              <div key={`${b.asnum}-${b.officialName}`} className="py-2.5 flex flex-wrap justify-between gap-2">
                <div>
                  <strong className="text-[var(--ink)]">{b.officialName}</strong>{' '}
                  <span className="text-[12px] text-[var(--muted)]">({b.regStatus})</span>
                  <p className="text-[13px] text-[var(--muted)]">
                    {b.roadAddress} {b.detailAddress}
                  </p>
                </div>
                <div className="text-right tabular-nums text-[13px]">
                  <div>정원 {b.dailyCapacity ?? '미기재'}명</div>
                  <div className="font-semibold">
                    {b.tuitionMinKrw ? formatKrwMan(b.tuitionMinKrw) : '교습비 미기재'}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 4-week AI model breakdown */}
      <section className="border border-[var(--rule)] bg-[var(--surface)] p-5 space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[var(--rule)] pb-2">
          <h2 className="font-serif-ledger font-bold text-[19px]">AI 6곳 최근 4주 언급 현황</h2>
          <a
            href={question.links.questionUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[13px] text-[var(--chalk)] underline underline-offset-2"
          >
            질문 원문 ↗
          </a>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-[14px] tabular-nums">
            <thead>
              <tr className="border-b border-[var(--ink)] bg-[var(--paper)]">
                <th className="py-2 px-3">AI 서비스</th>
                <th className="py-2 px-3 text-right">측정 횟수</th>
                <th className="py-2 px-3 text-right">언급 횟수</th>
                <th className="py-2 px-3 text-right">평균 순위</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--rule)]">
              {(academy.modelCells4w ?? []).map((cell) => (
                <tr key={cell.modelId}>
                  <td className="py-2 px-3 font-medium">{modelMap.get(cell.modelId) ?? cell.modelId}</td>
                  <td className="py-2 px-3 text-right">{cell.trials}회</td>
                  <td className="py-2 px-3 text-right font-bold">{cell.mentions}회</td>
                  <td className="py-2 px-3 text-right">
                    {cell.meanRank !== null ? `${cell.meanRank.toFixed(1)}위` : '-'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {academy.responseExcerpts.length > 0 && (
          <div className="pt-3 space-y-2 border-t border-[var(--rule)]">
            <p className="text-[13px] font-semibold text-[var(--muted)]">이번 주 AI 답변 발췌</p>
            {academy.responseExcerpts.map((ex) => (
              <blockquote
                key={ex.modelId}
                className="border-l-2 border-[var(--chalk)] bg-[var(--paper)] px-3 py-2 text-[14px] text-[var(--ink)]"
              >
                <span className="font-bold text-[12px] text-[var(--chalk)] block mb-0.5">
                  {ex.modelName} · 인용 {ex.citationCount}건 · 수강료 언급{' '}
                  {ex.hasPriceMention ? '있음' : '없음'}
                </span>
                {ex.excerpt}
              </blockquote>
            ))}
          </div>
        )}
      </section>

      {/* Printable custom checklist */}
      <section className="print-only-checklist border-2 border-[var(--ink)] bg-[var(--surface)] p-5 space-y-3">
        <h2 className="font-serif-ledger font-bold text-[19px]">
          {academy.name} 상담 전 확인 질문지
        </h2>
        <ol className="space-y-2 text-[14px]">
          {checklist.perAcademy[0]?.items.map((item, i) => (
            <li key={i} className="flex items-start gap-2">
              <span className="shrink-0 px-1.5 py-0.5 text-[11px] font-bold border border-[var(--chalk)] text-[var(--chalk)]">
                {item.tag}
              </span>
              <span>{item.question}</span>
            </li>
          ))}
        </ol>
        <div className="pt-3 border-t border-[var(--rule)] text-[13px] text-[var(--muted)] space-y-1">
          <p className="font-semibold text-[var(--ink)]">교습비 반환 기준 (1개월 이내 교습)</p>
          {STATUTORY_REFUND_RULES.map((r) => (
            <p key={r.period}>
              {r.period}: {r.refund}
            </p>
          ))}
        </div>
      </section>
    </div>
  );
}
