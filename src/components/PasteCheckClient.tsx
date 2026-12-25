'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ClipboardPaste, ExternalLink, MapPin, Phone, Search } from 'lucide-react';
import { SIDO_OFFICES } from '@/lib/regions-map';
import { formatKrwMan } from '@/lib/accessibility';
import { StateNotice } from './StateNotice';
import type { PasteCheckOutput } from '@/app/api/check/check-handler';

interface PasteCheckClientProps {
  defaultOfficeCode: string;
  defaultAdmstZoneNm: string;
  defaultRegionSlug: string;
  sampleAnswer: string;
  sampleModelName: string;
  weekStart: string;
}

export function PasteCheckClient({
  defaultOfficeCode,
  defaultAdmstZoneNm,
  defaultRegionSlug,
  sampleAnswer,
  sampleModelName,
  weekStart,
}: PasteCheckClientProps) {
  const [officeCode, setOfficeCode] = useState(defaultOfficeCode);
  const [admstZoneNm, setAdmstZoneNm] = useState(defaultAdmstZoneNm);
  const [sampleRegionSlug, setSampleRegionSlug] = useState<string | null>(null);
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(false);
  const [slow, setSlow] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<PasteCheckOutput | null>(null);

  const handleLoadSample = () => {
    setOfficeCode('B10');
    setAdmstZoneNm('강남구');
    setSampleRegionSlug('seoul-gangnam');
    setText(sampleAnswer);
    setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) {
      setError('검증할 AI 답변 글을 붙여 넣어 주세요.');
      return;
    }

    setLoading(true);
    setSlow(false);
    setError(null);
    const timer = window.setTimeout(() => setSlow(true), 2500);
    const controller = new AbortController();
    const abortTimer = window.setTimeout(() => controller.abort(), 12000);

    const resolvedRegionSlug =
      sampleRegionSlug && officeCode === 'B10' && admstZoneNm.trim() === '강남구'
        ? sampleRegionSlug
        : officeCode === defaultOfficeCode && admstZoneNm.trim() === defaultAdmstZoneNm
          ? defaultRegionSlug
          : null;

    try {
      const res = await fetch('/api/check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          officeCode,
          admstZoneNm: admstZoneNm.trim() || null,
          regionSlug: resolvedRegionSlug,
          text,
        }),
      });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const data = (await res.json()) as PasteCheckOutput;
      setResult(data);
    } catch {
      setError('실시간 교육청 조회가 지연되거나 실패했습니다. 잠시 후 다시 시도해 주세요.');
    } finally {
      window.clearTimeout(timer);
      window.clearTimeout(abortTimer);
      setLoading(false);
      setSlow(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] gap-8 items-start">
      {/* Left: Input panel */}
      <form
        onSubmit={handleSubmit}
        className="bg-[var(--surface)] border border-[var(--hairline)] rounded-lg p-5 sm:p-6 space-y-5"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label className="block space-y-1">
            <span className="text-[12px] font-medium text-[var(--ink-muted)]">시도교육청</span>
            <select
              value={officeCode}
              onChange={(e) => {
                setOfficeCode(e.target.value);
                setSampleRegionSlug(null);
              }}
              className="touch-target w-full rounded-md border border-[var(--hairline)] focus:border-[var(--accent)] bg-[var(--bg)] px-3 text-[15px]"
            >
              {Object.values(SIDO_OFFICES).map((o) => (
                <option key={o.code} value={o.code}>
                  {o.name}
                </option>
              ))}
            </select>
          </label>

          <label className="block space-y-1">
            <span className="text-[12px] font-medium text-[var(--ink-muted)]">시군구 (선택)</span>
            <input
              type="text"
              value={admstZoneNm}
              onChange={(e) => {
                setAdmstZoneNm(e.target.value);
                setSampleRegionSlug(null);
              }}
              placeholder="예: 강남구, 해운대구, 성남시"
              className="touch-target w-full rounded-md border border-[var(--hairline)] focus:border-[var(--accent)] bg-[var(--bg)] px-3 text-[15px]"
            />
          </label>
        </div>

        <div className="space-y-1.5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <label
              htmlFor="ai-answer-input"
              className="text-[12px] font-medium text-[var(--ink-muted)]"
            >
              받은 AI 답변 붙여 넣기 (최대 6,000자)
            </label>
            <button
              type="button"
              onClick={handleLoadSample}
              className="text-[13px] font-medium text-[var(--accent)] underline underline-offset-4 inline-flex items-center gap-1 cursor-pointer hover:text-[var(--ink)]"
            >
              <ClipboardPaste className="w-3.5 h-3.5" aria-hidden="true" />
              <span>실제 AI 답변 예시 넣기 ({sampleModelName})</span>
            </button>
          </div>
          <textarea
            id="ai-answer-input"
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={6000}
            rows={9}
            placeholder="ChatGPT, Claude, Gemini, 네이버 AI에게 받은 학원 추천 답변을 그대로 붙여 넣으세요. 붙여 넣은 글은 저장하거나 기록하지 않습니다."
            className="w-full rounded-md border border-[var(--hairline)] focus:border-[var(--accent)] bg-[var(--bg)] p-3.5 text-[15px] leading-relaxed"
          />
          <div className="flex flex-wrap justify-between gap-2 text-[12px] text-[var(--ink-muted)] tabular-nums">
            <span>입력 내용은 대조 후 즉시 폐기되며 저장하지 않습니다</span>
            <span>{text.length.toLocaleString('ko-KR')} / 6,000자</span>
          </div>
          {text.length >= 6000 && (
            <p className="text-[12px] text-[var(--caution)] font-medium">
              입력 글이 6,000자 한도에 도달했습니다. 앞부분 6,000자까지만 학원명을 추출해 확인합니다.
            </p>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="submit"
            disabled={loading}
            className="touch-target px-5 rounded-md bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[#faf9f6] font-semibold text-[15px] inline-flex items-center gap-2 cursor-pointer disabled:opacity-60 transition-colors"
          >
            <Search className="w-4 h-4" aria-hidden="true" />
            <span>{loading ? '교육청 자료 대조 중...' : '교육청 등록·교습비 확인'}</span>
          </button>
          {text && (
            <button
              type="button"
              onClick={() => {
                setText('');
                setSampleRegionSlug(null);
                setResult(null);
                setError(null);
              }}
              className="touch-target px-4 rounded-md border border-[var(--hairline-strong)] bg-[var(--surface)] text-[var(--ink-secondary)] hover:text-[var(--ink)] text-[14px] font-medium cursor-pointer transition-colors"
            >
              지우기
            </button>
          )}
        </div>
      </form>

      {/* Right: Results or guided preview */}
      <div className="space-y-4 min-w-0">
        {slow && (
          <StateNotice
            kind="slow"
            title="교육청 나이스 응답이 평소보다 느립니다"
            description="최대 10초 안팎까지 기다린 뒤 결과를 표시합니다."
          />
        )}

        {error && (
          <StateNotice
            kind="error"
            title="확인에 실패했습니다"
            description={error}
            onReset={() => setError(null)}
          />
        )}

        {!result ? (
          <section className="border border-[var(--hairline)] rounded-lg bg-[var(--surface-subtle)]/50 p-5 sm:p-6 space-y-4">
            <h2 className="font-bold text-[17px] text-[var(--ink)] tracking-[-0.015em]">
              대조 시 확인하는 항목
            </h2>
            <ul className="space-y-3 text-[14px] text-[var(--ink-secondary)] leading-relaxed">
              <li className="flex items-start gap-2.5">
                <span className="status-dot bg-[var(--accent)] mt-2" aria-hidden="true" />
                <span>
                  <strong className="text-[var(--ink)]">교육부 나이스 등록 상태</strong> — 개원, 다수 분관, 타 지역 등록, 휴·폐원 여부 확인
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="status-dot bg-[var(--caution)] mt-2" aria-hidden="true" />
                <span>
                  <strong className="text-[var(--ink)]">공시 교습비·수용 정원</strong> — 미기재는 0원으로 채우지 않고 &lsquo;공시 미기재&rsquo;로 유지
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="status-dot bg-[var(--ink-muted)] mt-2" aria-hidden="true" />
                <span>
                  <strong className="text-[var(--ink)]">이번 주 GenRank 등장 여부</strong> — 공개 측정({weekStart})과 개인 대화 결과의 차이 확인
                </span>
              </li>
            </ul>
            <div className="pt-2 border-t border-[var(--hairline)]">
              <button
                type="button"
                onClick={handleLoadSample}
                className="touch-target px-4 rounded-md border border-[var(--hairline-strong)] bg-[var(--surface)] text-[var(--ink)] font-medium text-[14px] hover:border-[var(--ink)] inline-flex items-center gap-2 cursor-pointer transition-colors"
              >
                <ClipboardPaste className="w-4 h-4 text-[var(--accent)]" aria-hidden="true" />
                <span>강남 수학학원 실제 답변 불러오기</span>
              </button>
            </div>
          </section>
        ) : (
          <section className="space-y-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2 pb-2 border-b border-[var(--hairline)]">
              <h2 className="font-bold text-[19px] text-[var(--ink)] tracking-[-0.02em]">
                추출된 학원 대조 결과 ({result.extractedCount}곳)
              </h2>
              <span className="text-[12px] text-[var(--ink-muted)] tabular-nums">
                기준 주 {weekStart} · 나이스 실시간
              </span>
            </div>

            {result.truncated && (
              <StateNotice
                kind="slow"
                title="앞부분 6,000자까지만 분석했습니다"
                description="나머지 학원을 확인하려면 뒷부분을 나눠서 붙여 넣어 주세요."
              />
            )}

            {result.notice && (
              <StateNotice
                kind={result.neisError ? 'error' : 'empty'}
                title={result.neisError ? '일부 교육청 조회 지연' : '추출된 학원명이 없습니다'}
                description={result.notice}
              />
            )}

            <div className="space-y-3">
              {result.items.map((item) => {
                const { neis } = item;
                const cleanTel = neis.tel && !/0000-0000/.test(neis.tel) ? neis.tel : null;
                const mapUrl = `https://map.naver.com/p/search/${encodeURIComponent(neis.roadAddress || item.extractedName)}`;
                const stripe =
                  neis.status === 'exact'
                    ? 'border-l-[var(--accent)]'
                    : neis.status === 'closed_or_paused'
                      ? 'border-l-[var(--warn)]'
                      : neis.status === 'unmatched'
                        ? 'border-l-[var(--hairline-strong)]'
                        : 'border-l-[var(--caution)]';
                const dot =
                  neis.status === 'exact'
                    ? 'bg-[var(--accent)]'
                    : neis.status === 'closed_or_paused'
                      ? 'bg-[var(--warn)]'
                      : neis.status === 'unmatched'
                        ? 'bg-[var(--ink-muted)]'
                        : 'bg-[var(--caution)]';
                const statusLabel =
                  neis.status === 'exact'
                    ? `개원 · ${neis.yearsOpen ?? 0}년차`
                    : neis.status === 'multi_branch'
                      ? `다수 분관 ${neis.branchCount}곳${neis.branchCountTruncated ? ' 이상' : ''}`
                      : neis.status === 'other_district'
                        ? `타 지역(${neis.admstZoneNm})`
                        : neis.status === 'closed_or_paused'
                          ? `운영 주의(${neis.regStatus})`
                          : '등록명 미일치';

                return (
                  <article
                    key={item.extractedName}
                    className={`bg-[var(--surface)] border border-l-[3px] border-[var(--hairline)] rounded-lg p-4 space-y-3 ${stripe}`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="font-bold text-[17px] text-[var(--ink)]">{item.extractedName}</h3>
                      <span className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[var(--ink-secondary)]">
                        <span className={`status-dot ${dot}`} aria-hidden="true" />
                        <span>{statusLabel}</span>
                      </span>
                    </div>

                    {neis.officialName && (
                      <p className="text-[13px] text-[var(--ink-muted)]">
                        교육청 등록명: {neis.officialName} · {neis.roadAddress ?? '주소 미기재'}
                      </p>
                    )}

                    <dl className="grid grid-cols-2 gap-3 pt-2.5 border-t border-[var(--hairline)] text-[14px] tabular-nums">
                      <div className="space-y-0.5">
                        <dt className="text-[12px] text-[var(--ink-muted)]">공시 교습비</dt>
                        <dd className="font-semibold text-[var(--ink)]">
                          {neis.tuition.disclosed
                            ? `${formatKrwMan(neis.tuition.minKrw)} ~ ${formatKrwMan(neis.tuition.maxKrw)}`
                            : '공시 미기재'}
                        </dd>
                      </div>
                      <div className="space-y-0.5">
                        <dt className="text-[12px] text-[var(--ink-muted)]">수용 규모</dt>
                        <dd className="text-[var(--ink)]">
                          {neis.dailyCapacity
                            ? `${neis.scaleLabel} (${neis.dailyCapacity}명)`
                            : '미기재'}
                        </dd>
                      </div>
                    </dl>

                    {item.contradictions && item.contradictions.length > 0 && (
                      <div
                        role="status"
                        className="rounded-md border border-[var(--caution)]/40 bg-[var(--caution-tint)] p-3 text-[13px] space-y-1.5"
                      >
                        <p className="inline-flex items-center gap-2 font-semibold text-[var(--caution)]">
                          <span className="status-dot bg-[var(--caution)]" aria-hidden="true" />
                          <span>AI 설명과 교육청 원부 차이 — 상담 확인 필요</span>
                        </p>
                        {item.contradictions.map((gap, idx) => (
                          <div key={idx} className="space-y-0.5 text-[var(--ink)]">
                            <p>
                              답변 표현 <strong>&ldquo;{gap.claimKeyword}&rdquo;</strong> vs{' '}
                              <strong>{gap.neisFactLabel}</strong>
                            </p>
                            <p className="text-[var(--ink-secondary)]">{gap.advice}</p>
                          </div>
                        ))}
                      </div>
                    )}

                    {item.genrankMatches.length > 0 ? (
                      <div className="rounded-md bg-[var(--accent-tint)] p-3 text-[13px] space-y-1">
                        <p className="font-semibold text-[var(--accent)]">
                          이번 주 GenRank 6대 AI 측정에도 등장 ({weekStart})
                        </p>
                        {item.genrankMatches.map((gm) => (
                          <div
                            key={`${gm.questionSlug}:${gm.name}`}
                            className="flex flex-wrap items-center justify-between gap-2"
                          >
                            <Link
                              href={`/q/${gm.questionSlug}`}
                              className="underline underline-offset-4 text-[var(--ink)]"
                            >
                              {gm.name} — AI 6곳 중 {gm.aiModelsThisWeek}곳 · 4주{' '}
                              {Math.round(gm.inclusionRate4w * 100)}%
                            </Link>
                            <a
                              href={gm.genrankEntityUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-[var(--accent)] underline underline-offset-4 inline-flex items-center gap-1"
                            >
                              <span>GenRank</span>
                              <ExternalLink className="w-3 h-3" aria-hidden="true" />
                            </a>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-[13px] text-[var(--ink-muted)]">
                        이번 주 GenRank 지역 학원 측정 목록에는 없는 상호입니다 (개인화된 답변에만 등장).
                      </p>
                    )}

                    <div className="flex flex-wrap gap-2">
                      {cleanTel && (
                        <a
                          href={`tel:${cleanTel}`}
                          className="touch-target px-3 rounded-md border border-[var(--hairline)] text-[14px] text-[var(--ink-secondary)] hover:text-[var(--ink)] inline-flex items-center gap-1"
                        >
                          <Phone className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>전화</span>
                        </a>
                      )}
                      <a
                        href={mapUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="touch-target px-3 rounded-md border border-[var(--hairline)] text-[14px] text-[var(--ink-secondary)] hover:text-[var(--ink)] inline-flex items-center gap-1"
                      >
                        <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>지도</span>
                      </a>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
