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

test('handles comma-formatted amounts, trailing paren digits, discount rows, and 기초1 level accurately', () => {
  const commaParsed = parseTuitionCourses('수학:180,000원, 영어:1,200,000원');
  assert.deepEqual(
    commaParsed.map((c) => c.amountKrw),
    [180000, 1200000],
  );

  // Rejects trailing paren digits concatenation & range concatenation
  assert.deepEqual(parseTuitionCourses('수학:180000 (주3회)'), []);
  assert.deepEqual(parseTuitionCourses('수학:100~200'), []);

  // Excludes non-tuition discount/adjustment lines
  const withoutDiscount = parseTuitionCourses('형제할인:5000, 초등영어:220000, 교재비:15000');
  assert.equal(withoutDiscount.length, 1);
  assert.equal(withoutDiscount[0].courseName, '초등영어');

  // 기초1 / 영어기초2반 must NOT be classified as 초등
  const basic = parseTuitionCourses('바이엘기초1:150000, 영어기초2반:200000, 초1수학:180000');
  assert.deepEqual(
    basic.map((c) => c.level),
    ['일반', '일반', '초등'],
  );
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
