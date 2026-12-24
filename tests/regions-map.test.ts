import test from 'node:test';
import assert from 'node:assert/strict';
import {
  REGION_META,
  SUBJECT_LEAVES,
  SIDO_OFFICES,
  getRegionMeta,
  getSubjectMeta,
  isAcademyLeaf,
} from '../src/lib/regions-map.ts';

test('covers all 56 GenRank education regions with valid NEIS office codes and coordinates', () => {
  const keys = Object.keys(REGION_META);
  assert.equal(keys.length, 56, `expected 56 regions, got ${keys.length}`);
  for (const slug of keys) {
    const r = REGION_META[slug];
    assert.match(r.officeCode, /^[A-Z]\d0$/, `invalid officeCode for ${slug}`);
    assert.ok(r.centerLat > 33 && r.centerLat < 39, `invalid lat for ${slug}`);
    assert.ok(r.centerLng > 124 && r.centerLng < 132, `invalid lng for ${slug}`);
    assert.ok(r.landmarks.length >= 2, `need >=2 landmarks for ${slug}`);
    for (const lm of r.landmarks) {
      assert.ok(lm.name.length > 0);
      assert.ok(lm.lat > 33 && lm.lat < 39);
      assert.ok(lm.lng > 124 && lm.lng < 132);
    }
  }
  assert.equal(getRegionMeta('seoul-gangnam')?.officeCode, 'B10');
  assert.equal(getRegionMeta('seoul-gangnam')?.admstZoneNm, '강남구');
  assert.equal(getRegionMeta('gg-bundang')?.officeCode, 'J10');
  assert.equal(getRegionMeta('gg-bundang')?.admstZoneNm, '성남시');
  assert.equal(getRegionMeta('gg-bundang')?.addressHint, '분당구');
  assert.equal(getRegionMeta('busan')?.admstZoneNm, null);
  assert.equal(getRegionMeta('unknown-place'), null);
});

test('defines all 8 academy subject leaves and 17 provincial education offices', () => {
  assert.equal(Object.keys(SUBJECT_LEAVES).length, 8);
  assert.equal(Object.keys(SIDO_OFFICES).length, 17);
  assert.equal(isAcademyLeaf('services-education-math'), true);
  assert.equal(isAcademyLeaf('services-education-driving'), false);
  assert.equal(getSubjectMeta('services-education-english')?.label, '영어학원');
  assert.equal(getSubjectMeta('non-existent'), null);
});
