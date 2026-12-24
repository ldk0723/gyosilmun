import test from 'node:test';
import assert from 'node:assert/strict';
import {
  hasConcretePriceMention,
  classifyCitationBucket,
  analyzeQuestionResponses,
  buildGenRankLinks,
} from '../src/lib/citation-analyzer.ts';

test('detects real tuition mentions without false-matching 학원, scholarships, or discounts', () => {
  assert.equal(hasConcretePriceMention('강남 수학학원 추천합니다. 원장 직강입니다.'), false);
  assert.equal(hasConcretePriceMention('월 수강료는 상담 후 안내됩니다.'), false);
  assert.equal(hasConcretePriceMention('1000만원 장학금 지원이 있습니다.'), false);
  assert.equal(hasConcretePriceMention('첫 달 교육비 5만원 할인 이벤트'), false);
  assert.equal(hasConcretePriceMention('체험수업은 약 3만 5천 원입니다.'), false);
  assert.equal(hasConcretePriceMention('내일배움카드 300만원 국비지원 과정'), false);
  assert.equal(hasConcretePriceMention('월 28만원 수준입니다.'), true);
  assert.equal(hasConcretePriceMention('월 25만~30만 수준입니다.'), true);
  assert.equal(hasConcretePriceMention('수강료는 320,000원입니다.'), true);
  assert.equal(hasConcretePriceMention('월 350000원 정도입니다.'), true);
  assert.equal(hasConcretePriceMention('회당 5천원 정도 추가됩니다.'), true);
});

test('classifies citation domains into 6 transparent buckets', () => {
  assert.equal(classifyCitationBucket('blog.naver.com', 'portal'), 'blogPortal');
  assert.equal(classifyCitationBucket('map.naver.com', 'directory'), 'mapDirectory');
  assert.equal(classifyCitationBucket('m.place.naver.com', 'directory'), 'mapDirectory');
  assert.equal(classifyCitationBucket('kin.naver.com', 'community'), 'community');
  assert.equal(classifyCitationBucket('sen.go.kr', 'public'), 'officialOrMedia');
  assert.equal(classifyCitationBucket('youtube.com', 'social'), 'videoSocial');
  assert.equal(classifyCitationBucket('example-academy.kr', 'other'), 'other');
});

test('analyzes question responses and deduplicates citations per answer', () => {
  const result = analyzeQuestionResponses([
    {
      model_id: 'openai/gpt-6-luna',
      status: 'ok',
      response_text: '대치동 수학학원입니다. 비용은 문의하세요.',
      citations: [
        { domain: 'blog.naver.com', type: 'portal', url: 'https://blog.naver.com/a/1' },
        { domain: 'blog.naver.com', type: 'portal', url: 'https://blog.naver.com/a/1' },
        { domain: 'map.naver.com', type: 'directory', url: 'https://map.naver.com/p/1' },
      ],
    },
    {
      model_id: 'google/gemini-3.5-flash-lite',
      status: 'ok',
      response_text: '월 30만원 정도이며 유튜브 설명회가 있습니다.',
      citations: [
        { domain: 'youtube.com', type: 'social', url: 'https://youtube.com/watch?v=1' },
      ],
    },
    {
      model_id: 'anthropic/claude-haiku-5.5',
      status: 'empty',
      response_text: '',
      citations: [],
    },
  ]);

  assert.equal(result.validResponseCount, 2);
  assert.equal(result.priceMentionCount, 1);
  assert.equal(result.citations.totalCitations, 3);
  assert.equal(result.citations.buckets.blogPortal, 1);
  assert.equal(result.citations.buckets.mapDirectory, 1);
  assert.equal(result.citations.buckets.videoSocial, 1);
  assert.equal(result.citations.publicCitationCount, 0);
  assert.ok(Math.abs(result.citations.blogDirectoryRate - 2 / 3) < 0.001);
});

test('builds authentic GenRank.com deep links', () => {
  const links = buildGenRankLinks({
    questionSlug: 'services-education-math--seoul-gangnam',
    leafKey: 'services-education-math',
    regionSlug: 'seoul-gangnam',
    entitySlug: '준토에듀수학학원',
  });
  assert.equal(
    links.questionUrl,
    'https://www.genrank.com/ko-kr/q/services-education-math--seoul-gangnam',
  );
  assert.equal(
    links.categoryRegionUrl,
    'https://www.genrank.com/ko-kr/c/services-education-math/r/seoul-gangnam',
  );
  assert.equal(
    links.categoryUrl,
    'https://www.genrank.com/ko-kr/c/services-education-math',
  );
  assert.equal(
    links.entityUrl,
    'https://www.genrank.com/ko-kr/e/%EC%A4%80%ED%86%A0%EC%97%90%EB%93%80%EC%88%98%ED%95%99%ED%95%99%EC%9B%90',
  );
});
