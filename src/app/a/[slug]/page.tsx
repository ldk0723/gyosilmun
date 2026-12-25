import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { ExternalLink, MapPin, Phone } from 'lucide-react';
import { getAcademyBySlug, getSnapshot } from '@/lib/snapshot-store';
import { getRegionMeta, getSubjectMeta } from '@/lib/regions-map';
import { STATUTORY_REFUND_RULES, buildConsultationChecklist, formatKrwMan } from '@/lib/accessibility';
import { detectExcerptClaimsAgainstNeis } from '@/lib/contradiction-analyzer';
import { PrintChecklistButton } from '@/components/PrintChecklistButton';
import { SaveToTourButton } from '@/components/SaveToTourButton';
import { SITE_URL, buildRouteOpenGraph } from '@/lib/site-url';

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
  if (!found || !decoded) return { title: '학원 정보를 찾을 수 없습니다' };
  const region = getRegionMeta(found.academy.regionSlug);
  const subject = getSubjectMeta(found.academy.leafKey);
  const encodedSlug = encodeURIComponent(decoded);
  const routeUrl = `${SITE_URL}/a/${encodedSlug}`;
  const ogImage = `/a/${encodedSlug}/opengraph-image`;
  const title = `${found.academy.name} (${region?.shortName ?? ''} ${subject?.shortLabel ?? ''}) 교육청 등록증·교습비`;
  const description = `${found.academy.name}의 교육부 나이스(NEIS) 등록 상태(${found.academy.neis.regStatus ?? '미일치'}), 공시 교습비(${formatKrwMan(found.academy.neis.tuition.minKrw)}), 일시수용정원, AI ${getSnapshot().models.length}곳 언급 기록. 출처: GenRank.com`;

  return {
    title,
    description,
    alternates: {
      canonical: routeUrl,
    },
    openGraph: buildRouteOpenGraph({
      title,
      description,
      url: routeUrl,
      images: [ogImage],
    }),
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [ogImage],
    },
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
  const contradictions = detectExcerptClaimsAgainstNeis(
    academy.responseExcerpts,
    academy.name,
    neis,
  );
  const cleanTel = neis.tel && !/0000-0000/.test(neis.tel) ? neis.tel : null;
  const mapUrl = `https://map.naver.com/p/search/${encodeURIComponent(neis.roadAddress || academy.name)}`;

  const statusDot =
    neis.status === 'exact'
      ? 'bg-[var(--accent)]'
      : neis.status === 'closed_or_paused'
        ? 'bg-[var(--warn)]'
        : neis.status === 'unmatched'
          ? 'bg-[var(--ink-muted)]'
          : 'bg-[var(--caution)]';

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
      <nav aria-label="경로" className="flex flex-wrap items-center gap-2 text-[13px] text-[var(--ink-muted)]">
        <Link href="/" className="hover:text-[var(--ink)] hover:underline underline-offset-4">
          홈
        </Link>
        <span>/</span>
        <Link href={`/r/${academy.regionSlug}`} className="hover:text-[var(--ink)] hover:underline underline-offset-4">
          {regionMeta?.nameKo ?? academy.regionSlug}
        </Link>
        <span>/</span>
        <Link href={`/q/${question.slug}`} className="hover:text-[var(--ink)] hover:underline underline-offset-4">
          {subjectMeta?.label ?? academy.leafKey}
        </Link>
      </nav>

      {/* Official Registration Dossier */}
      <section className="bg-[var(--surface)] border border-[var(--hairline)] rounded-lg overflow-hidden">
        <div className="bg-[var(--surface-subtle)]/60 border-b border-[var(--hairline)] px-5 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-2 text-[13px] text-[var(--ink-secondary)] tabular-nums">
          <span className="inline-flex items-center gap-1.5 font-medium">
            <span className={`status-dot ${statusDot}`} aria-hidden="true" />
            <span>{neis.regStatus ?? '등록명 미일치'}</span>
          </span>
          <span className="text-[12px] text-[var(--ink-muted)]">
            측정 주 {question.weekStart} · 출처: GenRank.com
          </span>
        </div>
        <div className="p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1.5">
              <h1 className="display-heading text-[26px] sm:text-[34px] text-[var(--ink)]">
                {academy.name}
              </h1>
              {neis.officialName && (
                <p className="text-[14px] text-[var(--ink-secondary)]">
                  나이스 공식 등록명: <strong className="text-[var(--ink)] font-semibold">{neis.officialName}</strong>
                  {neis.asnum ? ` (등록번호 ${neis.asnum})` : ''}
                </p>
              )}
              {neis.status === 'unmatched' && (
                <p className="text-[14px] text-[var(--warn)]">
                  교육청 등록명 미일치 (상호 상이·프랜차이즈 본사명·폐원 가능성)
                </p>
              )}
            </div>

            <a
              href={academy.genrankEntityUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="touch-target px-3.5 rounded-md border border-[var(--hairline-strong)] text-[var(--accent)] font-semibold text-[14px] inline-flex items-center gap-1.5 hover:border-[var(--accent)] transition-colors"
            >
              <span>GenRank 브랜드 페이지</span>
              <ExternalLink className="w-4 h-4" aria-hidden="true" />
            </a>
          </div>

          <dl className="grid grid-cols-2 sm:grid-cols-4 gap-x-4 gap-y-4 py-4 border-y border-[var(--hairline)] tabular-nums">
            <div className="space-y-0.5">
              <dt className="text-[12px] text-[var(--ink-muted)]">등록 상태</dt>
              <dd className="text-[15px] font-semibold text-[var(--ink)]">
                {neis.regStatus ?? '미일치'}
              </dd>
            </div>
            <div className="space-y-0.5">
              <dt className="text-[12px] text-[var(--ink-muted)]">설립일 / 업력</dt>
              <dd className="text-[15px] text-[var(--ink)]">
                {neis.estblYmd && /^\d{8}$/.test(neis.estblYmd)
                  ? `${neis.estblYmd.slice(0, 4)}.${neis.estblYmd.slice(4, 6)}.${neis.estblYmd.slice(6, 8)} (${neis.yearsOpen ?? 0}년차)`
                  : '미기재'}
              </dd>
            </div>
            <div className="space-y-0.5">
              <dt className="text-[12px] text-[var(--ink-muted)]">일시수용정원</dt>
              <dd className="text-[15px] text-[var(--ink)]">
                {neis.dailyCapacity ? `${neis.dailyCapacity}명 (${neis.scaleLabel})` : '미기재'}
              </dd>
            </div>
            <div className="space-y-0.5">
              <dt className="text-[12px] text-[var(--ink-muted)]">교습과정</dt>
              <dd className="text-[14px] text-[var(--ink)]">
                {neis.courseList || neis.realmName || '미기재'}
              </dd>
            </div>
            <div className="space-y-0.5 col-span-2 sm:col-span-4 pt-2 border-t border-[var(--hairline)]">
              <dt className="text-[12px] text-[var(--ink-muted)]">도로명 주소</dt>
              <dd className="text-[14px] text-[var(--ink)]">
                {neis.roadAddress ? `${neis.roadAddress} ${neis.detailAddress ?? ''}`.trim() : '미기재'}
              </dd>
            </div>
          </dl>

          <div className="no-print flex flex-wrap items-start gap-2">
            <SaveToTourButton
              item={{
                academySlug: academy.slug,
                questionSlug: question.slug,
                name: academy.name,
                regionLabel: regionMeta?.shortName ?? academy.regionSlug,
                subjectLabel: subjectMeta?.label ?? academy.leafKey,
                savedWeekStart: question.weekStart,
                savedAiModelsThisWeek: academy.aiModelsThisWeek,
                savedDisclosedMinKrw: neis.tuition.minKrw,
                roadAddress: neis.roadAddress,
                tel: neis.tel,
                genrankEntityUrl: academy.genrankEntityUrl,
              }}
            />
            {cleanTel && (
              <a
                href={`tel:${cleanTel}`}
                className="touch-target px-4 rounded-md bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[#faf9f6] font-semibold text-[14px] inline-flex items-center gap-2 transition-colors"
              >
                <Phone className="w-4 h-4" aria-hidden="true" />
                <span>전화 ({cleanTel})</span>
              </a>
            )}
            <a
              href={mapUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="touch-target px-4 rounded-md border border-[var(--hairline-strong)] bg-[var(--surface)] text-[var(--ink)] font-semibold text-[14px] inline-flex items-center gap-2 hover:border-[var(--ink)] transition-colors"
            >
              <MapPin className="w-4 h-4" aria-hidden="true" />
              <span>지도 길찾기</span>
            </a>
          </div>
        </div>
      </section>

      {/* AI-NEIS Contradiction Evidence Box */}
      {contradictions.length > 0 && (
        <section
          aria-label="AI 설명과 교육청 원부 차이"
          className="bg-[var(--caution-tint)] border border-[var(--caution)]/45 rounded-lg p-5 space-y-3"
        >
          <p className="inline-flex items-center gap-2 text-[14px] font-bold text-[var(--caution)]">
            <span className="status-dot bg-[var(--caution)]" aria-hidden="true" />
            <span>AI 설명과 교육청 원부 차이 — 상담 확인 필요</span>
          </p>
          <div className="space-y-3">
            {contradictions.map((gap, idx) => (
              <div key={idx} className="space-y-1.5 text-[14px] text-[var(--ink)]">
                <p>
                  AI 답변 표현 <strong>&ldquo;{gap.claimKeyword}&rdquo;</strong> vs 교육청 원부{' '}
                  <strong>{gap.neisFactLabel}</strong>
                </p>
                <blockquote className="rounded-md bg-[var(--surface)] border border-[var(--hairline)] px-3.5 py-2.5 text-[13px] text-[var(--ink-secondary)] leading-relaxed">
                  <span className="block text-[11px] font-semibold text-[var(--ink-muted)] mb-1">
                    {gap.modelName} 원문 발췌
                  </span>
                  &ldquo;{gap.excerptSentence}&rdquo;
                </blockquote>
                <p className="text-[13px] text-[var(--ink-secondary)]">{gap.advice}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Tuition disclosure courses */}
      <section className="bg-[var(--surface)] border border-[var(--hairline)] rounded-lg p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2 pb-3 border-b border-[var(--hairline)]">
          <h2 className="font-bold text-[19px] tracking-[-0.02em]">교육청 공시 교습비 내역</h2>
          <span className="text-[12px] text-[var(--ink-muted)] tabular-nums">
            {neis.loadDtm ? `적재일 ${neis.loadDtm}` : '교육부 나이스'}
          </span>
        </div>
        {neis.tuition.disclosed ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-[14px] tabular-nums">
              <thead>
                <tr className="border-b border-[var(--hairline)] text-[var(--ink-muted)]">
                  <th className="py-2.5 px-3 font-medium">과정명</th>
                  <th className="py-2.5 px-3 font-medium">구분</th>
                  <th className="py-2.5 px-3 font-medium text-right">공시 금액</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--hairline)]">
                {neis.tuition.courses.map((c, idx) => (
                  <tr key={idx}>
                    <td className="py-2.5 px-3 font-medium text-[var(--ink)]">{c.courseName}</td>
                    <td className="py-2.5 px-3 text-[var(--ink-secondary)]">{c.level}</td>
                    <td className="py-2.5 px-3 text-right font-semibold text-[var(--ink)]">
                      {c.amountKrw.toLocaleString('ko-KR')}원
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-[15px] text-[var(--caution)] font-medium">
            공시 미기재 — 공개 자료에 교습비 금액이 없습니다. 무료나 0원이 아니므로 상담 시 교습비 게시표를
            확인해야 합니다.
            {question.benchmark.medianKrw !== null && (
              <span className="block text-[13px] text-[var(--ink-muted)] mt-1 font-normal">
                참고: {regionMeta?.shortName ?? ''} {subjectMeta?.label ?? ''} 공시 중앙값은{' '}
                {formatKrwMan(question.benchmark.medianKrw)}입니다.
              </span>
            )}
          </p>
        )}
      </section>

      {/* Multi-branch list */}
      {neis.branches.length > 1 && (
        <section className="bg-[var(--surface)] border border-[var(--hairline)] rounded-lg p-5 sm:p-6 space-y-3">
          <h2 className="font-bold text-[19px] tracking-[-0.02em]">
            같은 이름으로 등록된 분관 ({neis.branchCount}곳{neis.branchCountTruncated ? ' 이상' : ''} 중 상위 {neis.branches.length}곳)
          </h2>
          <div className="divide-y divide-[var(--hairline)] text-[14px]">
            {neis.branches.map((b) => (
              <div key={`${b.asnum}-${b.officialName}`} className="py-3 flex flex-wrap justify-between gap-2">
                <div>
                  <strong className="text-[var(--ink)] font-semibold">{b.officialName}</strong>{' '}
                  <span className="text-[12px] text-[var(--ink-muted)]">({b.regStatus})</span>
                  <p className="text-[13px] text-[var(--ink-secondary)]">
                    {b.roadAddress} {b.detailAddress}
                  </p>
                </div>
                <div className="text-right tabular-nums text-[13px]">
                  <div className="text-[var(--ink-muted)]">정원 {b.dailyCapacity ?? '미기재'}명</div>
                  <div className="font-semibold text-[var(--ink)]">
                    {b.tuitionMinKrw ? formatKrwMan(b.tuitionMinKrw) : '교습비 미기재'}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 4-week AI model breakdown */}
      <section className="bg-[var(--surface)] border border-[var(--hairline)] rounded-lg p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2 pb-3 border-b border-[var(--hairline)]">
          <h2 className="font-bold text-[19px] tracking-[-0.02em]">AI {snap.models.length}곳 최근 4주 언급 현황</h2>
          <a
            href={question.links.questionUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[13px] text-[var(--accent)] font-medium underline underline-offset-4"
          >
            질문 원문 ↗
          </a>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-[14px] tabular-nums">
            <thead>
              <tr className="border-b border-[var(--hairline)] text-[var(--ink-muted)]">
                <th className="py-2.5 px-3 font-medium">AI 서비스</th>
                <th className="py-2.5 px-3 font-medium text-right">측정 횟수</th>
                <th className="py-2.5 px-3 font-medium text-right">언급 횟수</th>
                <th className="py-2.5 px-3 font-medium text-right">평균 순위</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--hairline)]">
              {(academy.modelCells4w ?? []).map((cell) => {
                const ratio = cell.trials > 0 ? Math.round((cell.mentions / cell.trials) * 100) : 0;
                return (
                  <tr key={cell.modelId}>
                    <td className="py-2.5 px-3 font-medium text-[var(--ink)]">
                      {modelMap.get(cell.modelId) ?? cell.modelId}
                    </td>
                    <td className="py-2.5 px-3 text-right text-[var(--ink-secondary)]">
                      {cell.trials}회
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      <div className="inline-flex items-center justify-end gap-2">
                        <span className="w-12 h-1.5 rounded-full bg-[var(--surface-subtle)] overflow-hidden inline-block">
                          <span
                            className="block h-full bg-[var(--accent)] rounded-full"
                            style={{ width: `${ratio}%` }}
                          />
                        </span>
                        <span className="font-semibold text-[var(--ink)] w-9 text-right">
                          {cell.mentions}회
                        </span>
                      </div>
                    </td>
                    <td className="py-2.5 px-3 text-right text-[var(--ink-secondary)]">
                      {cell.meanRank !== null ? `${cell.meanRank.toFixed(1)}위` : '-'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {academy.responseExcerpts.length > 0 && (
          <div className="pt-4 space-y-3 border-t border-[var(--hairline)]">
            <p className="text-[13px] font-semibold text-[var(--ink-muted)]">이번 주 AI 답변 발췌</p>
            {academy.responseExcerpts.map((ex) => (
              <blockquote
                key={ex.modelId}
                className="border border-[var(--hairline)] bg-[var(--surface-subtle)]/60 rounded-md px-4 py-3 text-[14px] text-[var(--ink-secondary)] leading-relaxed"
              >
                <span className="font-semibold text-[12px] text-[var(--accent)] block mb-1 tabular-nums">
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
      <section className="print-only-checklist bg-[var(--surface)] border border-[var(--hairline-strong)] rounded-lg p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[var(--hairline)]">
          <h2 className="font-bold text-[19px] tracking-[-0.02em]">
            {academy.name} 상담 전 확인 질문지
          </h2>
          <PrintChecklistButton />
        </div>
        <ol className="space-y-2.5 text-[14px] text-[var(--ink)]">
          {checklist.perAcademy[0]?.items.map((item, i) => (
            <li key={i} className="flex items-start gap-2.5">
              <span className="shrink-0 text-[12px] font-semibold text-[var(--accent)] mt-0.5">
                {item.tag}
              </span>
              <span>{item.question}</span>
            </li>
          ))}
        </ol>
        <div className="pt-3 border-t border-[var(--hairline)] text-[13px] text-[var(--ink-secondary)] space-y-1">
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
