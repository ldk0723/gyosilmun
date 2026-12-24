import test from 'node:test';
import assert from 'node:assert/strict';
import { summarizeEvaluation } from '../src/lib/filter-summary';
import type { AcademyFitVerdict, FilterCriteria } from '../src/lib/types';

function v(status: AcademyFitVerdict['status']): { verdict: AcademyFitVerdict } {
  return { verdict: { status, distanceKm: null, walkMin: null, transitMin: null, reasons: [] } };
}

test('summarizeEvaluation reconciles totals and builds active filter chips', () => {
  const evaluated = [
    v('pass'),
    v('pass'),
    v('needs_check'),
    v('over_budget'),
    v('over_distance'),
    v('closed_or_unmatched'),
    v('filtered_out'),
  ];
  const criteria: FilterCriteria = {
    origin: { name: '강남역', lat: 37.498, lng: 127.028 },
    maxKm: 2,
    budgetKrw: 300000,
    excludeUndisclosed: true,
    scale: '소수정예',
    minYearsOpen: 5,
  };

  const summary = summarizeEvaluation(evaluated, criteria);

  assert.equal(summary.total, 7);
  assert.equal(summary.visible, 6);
  assert.equal(summary.filteredOut, 1);
  assert.equal(summary.pass, 2);
  assert.equal(summary.needsCheck, 1);
  assert.equal(summary.overBudget, 1);
  assert.equal(summary.overDistance, 1);
  assert.equal(summary.closedOrUnmatched, 1);
  assert.equal(summary.visible + summary.filteredOut, summary.total);
  assert.equal(
    summary.pass + summary.needsCheck + summary.overBudget + summary.overDistance + summary.closedOrUnmatched,
    summary.visible,
  );
  assert.deepEqual(
    summary.activeFilters.map((f) => f.key),
    ['maxKm', 'budgetKrw', 'scale', 'minYearsOpen', 'excludeUndisclosed'],
  );
  assert.equal(summary.activeFilters[1].label, '예산 30만원 이하');
  assert.equal(summary.activeFilters[4].label, '공시 미기재 제외');
});

test('summarizeEvaluation handles all items filtered out cleanly', () => {
  const evaluated = [v('filtered_out'), v('filtered_out')];
  const criteria: FilterCriteria = {
    origin: null,
    maxKm: null,
    budgetKrw: null,
    excludeUndisclosed: true,
    scale: 'all',
    minYearsOpen: 0,
  };

  const summary = summarizeEvaluation(evaluated, criteria);

  assert.equal(summary.total, 2);
  assert.equal(summary.visible, 0);
  assert.equal(summary.filteredOut, 2);
  assert.equal(summary.visible + summary.filteredOut, summary.total);
  assert.equal(summary.activeFilters.length, 1);
  assert.equal(summary.activeFilters[0].key, 'excludeUndisclosed');
});
