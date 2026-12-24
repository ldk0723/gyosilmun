import test from 'node:test';
import assert from 'node:assert/strict';
import {
  parseTuitionCourses,
  summarizeTuition,
  computeRegionBenchmark,
} from '../src/lib/tuition-parser.ts';

test('parses valid NEIS tuition courses and classifies school level', () => {
  const courses = parseTuitionCourses(
    '초등수학(5일반):180000, 중등수학(5일반):280000, 고등수학(5일반):380000',
  );
  assert.equal(courses.length, 3);
  assert.deepEqual(
    courses.map((c) => [c.courseName, c.level, c.amountKrw]),
    [
      ['초등수학(5일반)', '초등', 180000],
      ['중등수학(5일반)', '중등', 280000],
      ['고등수학(5일반)', '고등', 380000],
    ],
  );
  const summary = summarizeTuition(courses);
  assert.deepEqual(summary, {
    disclosed: true,
    minKrw: 180000,
    medianKrw: 280000,
    maxKrw: 380000,
  });
});

test('never emits 0원 or NaN for blank, zero, negative, or corrupted tuition values', () => {
  for (const raw of [' ', '', null, undefined, '수학:0', '수학:-10000', '오류:999999999', '문의바람']) {
    const courses = parseTuitionCourses(raw);
    assert.deepEqual(courses, [], `expected [] for ${String(raw)}`);
    const summary = summarizeTuition(courses);
    assert.deepEqual(summary, {
      disclosed: false,
      minKrw: null,
      medianKrw: null,
      maxKrw: null,
    });
  }
});

test('computes region benchmark ignoring undisclosed entries', () => {
  const samples = [
    parseTuitionCourses('초등수학:150000, 중등수학:250000'),
    parseTuitionCourses(' '),
    parseTuitionCourses('수학:350000'),
    parseTuitionCourses('고등수학:450000'),
  ];
  const benchmark = computeRegionBenchmark(samples);
  assert.equal(benchmark.sampleCount, 4);
  assert.equal(benchmark.disclosedCount, 3);
  assert.equal(benchmark.minKrw, 150000);
  // Academy-level medians are [200000, 350000, 450000], so regional median is 350000
  assert.equal(benchmark.medianKrw, 350000);
  assert.equal(benchmark.maxKrw, 450000);
});
