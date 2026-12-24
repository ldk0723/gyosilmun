import type { RegionMeta, SubjectLeafKey, SubjectLeafMeta } from './types.ts';

export const SIDO_OFFICES: Record<string, { code: string; name: string }> = {
  B10: { code: 'B10', name: '서울특별시교육청' },
  C10: { code: 'C10', name: '부산광역시교육청' },
  D10: { code: 'D10', name: '대구광역시교육청' },
  E10: { code: 'E10', name: '인천광역시교육청' },
  F10: { code: 'F10', name: '광주광역시교육청' },
  G10: { code: 'G10', name: '대전광역시교육청' },
  H10: { code: 'H10', name: '울산광역시교육청' },
  I10: { code: 'I10', name: '세종특별자치시교육청' },
  J10: { code: 'J10', name: '경기도교육청' },
  K10: { code: 'K10', name: '강원특별자치도교육청' },
  M10: { code: 'M10', name: '충청북도교육청' },
  N10: { code: 'N10', name: '충청남도교육청' },
  P10: { code: 'P10', name: '전북특별자치도교육청' },
  Q10: { code: 'Q10', name: '전라남도교육청' },
  R10: { code: 'R10', name: '경상북도교육청' },
  S10: { code: 'S10', name: '경상남도교육청' },
  T10: { code: 'T10', name: '제주특별자치도교육청' },
};

export const SUBJECT_LEAVES: Record<SubjectLeafKey, SubjectLeafMeta> = {
  'services-education-english': {
    key: 'services-education-english',
    label: '영어학원',
    shortLabel: '영어',
    description: '초·중·고 내신, 회화, 어학 과정',
    neisBenchmarkKeywords: ['영어교습소', '영어학원'],
    checklistQuestions: [
      '레벨테스트 이후 반 편성 기준과 반 이동(승급) 평가 주기는 어떻게 되나요?',
      '정규 교습비 외에 원서·워크북·온라인 학습 프로그램 비용이 별도로 있나요?',
    ],
  },
  'services-education-math': {
    key: 'services-education-math',
    label: '수학학원',
    shortLabel: '수학',
    description: '개념·심화·내신·수능 수학 과정',
    neisBenchmarkKeywords: ['수학교습소', '수학학원'],
    checklistQuestions: [
      '판서 수업과 개별 문제풀이(클리닉) 시간 비율이 실제 몇 대 몇인가요?',
      '결석 시 보강 방식(영상 대체 여부 vs 대면 보강)과 교재비 별도 여부를 안내해 주세요.',
    ],
  },
  'services-education-art': {
    key: 'services-education-art',
    label: '미술학원',
    shortLabel: '미술',
    description: '아동·취미·예고/미대 입시 미술 과정',
    neisBenchmarkKeywords: ['미술교습소', '미술학원'],
    checklistQuestions: [
      '물감·도화지·클레이 같은 기본 재료비가 월 교습비에 포함되나요?',
      '취미반과 입시반이 분리 운영되는지, 교사 1인당 동시 지도 학생 수는 몇 명인가요?',
    ],
  },
  'services-education-music': {
    key: 'services-education-music',
    label: '음악·피아노학원',
    shortLabel: '음악',
    description: '피아노, 기악, 보컬, 음악 입시 과정',
    neisBenchmarkKeywords: ['음악교습소', '피아노교습소', '음악학원'],
    checklistQuestions: [
      '등원 시간 중 강사 1:1 레슨 시간과 혼자 연습하는 시간이 각각 몇 분인가요?',
      '발표회·콩쿠르 참가가 선택인지, 별도 참가비·반주비·교재비가 있는지 알려주세요.',
    ],
  },
  'services-education-language': {
    key: 'services-education-language',
    label: '어학원',
    shortLabel: '어학',
    description: '회화·토익·제2외국어 집중 과정',
    neisBenchmarkKeywords: ['어학원', '외국어학원'],
    checklistQuestions: [
      '수업 정원과 실제 말하기 발화 시간, 강사 국적·자격 기준을 확인할 수 있나요?',
      '환급반이나 장기 등록 할인이 있다면 중도 해지 시 위약금·공제 기준이 어떻게 되나요?',
    ],
  },
  'services-education-certification': {
    key: 'services-education-certification',
    label: '자격증학원',
    shortLabel: '자격증',
    description: '직업·기술·컴퓨터·실기 자격 과정',
    neisBenchmarkKeywords: ['컴퓨터학원', '요리학원', '미용학원'],
    checklistQuestions: [
      '국민내일배움카드(국비지원) 적용 가능 과정인지, 자비부담금과 실습 재료비는 얼마인가요?',
      '시험 접수 일정과 실기 장비 1인 1대 배정 여부를 확인해 주세요.',
    ],
  },
  'services-education-tutoring': {
    key: 'services-education-tutoring',
    label: '보습·과외학원',
    shortLabel: '보습',
    description: '전 과목 보습·교과 관리·학습 코칭',
    neisBenchmarkKeywords: ['보습학원', '공부방'],
    checklistQuestions: [
      '담당 강사가 직접 수업하는지, 숙제 관리·질의응답을 조교가 맡는지 알려주세요.',
      '과목별 주당 횟수와 시험 기간 추가 수업 시 추가 비용 발생 여부를 확인해 주세요.',
    ],
  },
  'services-education-test-prep': {
    key: 'services-education-test-prep',
    label: '입시학원',
    shortLabel: '입시',
    description: '단과·종합·재수·논술 입시 과정',
    neisBenchmarkKeywords: ['입시학원', '논술학원'],
    checklistQuestions: [
      '월 교습비 외에 모의고사 응시료·자습실 이용료·급식비가 별도 청구되나요?',
      '강사 변경 시 사전 안내 기준과 성적별 반 재편성 주기를 알려주세요.',
    ],
  },
};

function makeRegion(
  slug: string,
  nameKo: string,
  shortName: string,
  level: 'sido' | 'sigungu',
  officeCode: string,
  admstZoneNm: string | null,
  addressHint: string | null,
  centerLat: number,
  centerLng: number,
  landmarks: [string, number, number][],
): RegionMeta {
  return {
    slug,
    nameKo,
    shortName,
    level,
    officeCode,
    officeName: SIDO_OFFICES[officeCode].name,
    admstZoneNm,
    addressHint,
    centerLat,
    centerLng,
    landmarks: landmarks.map(([name, lat, lng]) => ({ name, lat, lng })),
  };
}

export const REGION_META: Record<string, RegionMeta> = {
  // 8 Sido regions
  busan: makeRegion('busan', '부산광역시', '부산', 'sido', 'C10', null, null, 35.1796, 129.0756, [
    ['서면역', 35.1578, 129.0596],
    ['센텀시티역', 35.1689, 129.1317],
    ['동래역', 35.2056, 129.0785],
    ['남천역', 35.1422, 129.1086],
  ]),
  daegu: makeRegion('daegu', '대구광역시', '대구', 'sido', 'D10', null, null, 35.8714, 128.6014, [
    ['반월당역', 35.8648, 128.5933],
    ['범어역', 35.8594, 128.6258],
    ['상인역', 35.8195, 128.5382],
  ]),
  daejeon: makeRegion('daejeon', '대전광역시', '대전', 'sido', 'G10', null, null, 36.3504, 127.3845, [
    ['둔산동(시청역)', 36.3518, 127.3866],
    ['유성온천역', 36.3536, 127.3414],
    ['탄방역', 36.3458, 127.3845],
  ]),
  gwangju: makeRegion('gwangju', '광주광역시', '광주', 'sido', 'F10', null, null, 35.1595, 126.8526, [
    ['상무역', 35.1476, 126.8501],
    ['봉선동', 35.1257, 126.9125],
    ['수완지구', 35.1905, 126.8245],
  ]),
  incheon: makeRegion('incheon', '인천광역시', '인천', 'sido', 'E10', null, null, 37.4563, 126.7052, [
    ['송도센트럴파크역', 37.3932, 126.6383],
    ['부평역', 37.4895, 126.7245],
    ['구월동(인천터미널)', 37.4426, 126.7013],
  ]),
  jeju: makeRegion('jeju', '제주특별자치도', '제주', 'sido', 'T10', null, null, 33.4996, 126.5312, [
    ['제주시 노형동', 33.4857, 126.4795],
    ['제주시청', 33.4998, 126.5305],
    ['서귀포시청', 33.2541, 126.5601],
  ]),
  sejong: makeRegion('sejong', '세종특별자치시', '세종', 'sido', 'I10', null, null, 36.4801, 127.289, [
    ['아름동', 36.5122, 127.2465],
    ['도담동', 36.5162, 127.2602],
    ['보람동(시청)', 36.4799, 127.2891],
  ]),
  ulsan: makeRegion('ulsan', '울산광역시', '울산', 'sido', 'H10', null, null, 35.5384, 129.3114, [
    ['옥동 학원가', 35.5315, 129.2914],
    ['삼산동', 35.5396, 129.3358],
    ['무거동', 35.5453, 129.2611],
  ]),

  // 8 Seoul sigungu
  'seoul-gangnam': makeRegion('seoul-gangnam', '서울 강남구', '강남', 'sigungu', 'B10', '강남구', null, 37.5006, 127.0537, [
    ['대치역', 37.4946, 127.0636],
    ['한티역', 37.4962, 127.0529],
    ['은마아파트입구', 37.4981, 127.0628],
    ['강남역', 37.4979, 127.0276],
    ['압구정역', 37.527, 127.0285],
  ]),
  'seoul-jongno': makeRegion('seoul-jongno', '서울 종로구', '종로', 'sigungu', 'B10', '종로구', null, 37.5704, 126.9831, [
    ['종각역', 37.5701, 126.983],
    ['종로3가역', 37.5704, 126.9918],
    ['혜화역', 37.5823, 127.0019],
  ]),
  'seoul-mapo': makeRegion('seoul-mapo', '서울 마포구', '마포', 'sigungu', 'B10', '마포구', null, 37.5567, 126.924, [
    ['홍대입구역', 37.5572, 126.9245],
    ['마포역', 37.5396, 126.946],
    ['합정역', 37.5496, 126.9137],
    ['공덕역', 37.5441, 126.9516],
  ]),
  'seoul-nowon': makeRegion('seoul-nowon', '서울 노원구', '노원', 'sigungu', 'B10', '노원구', null, 37.6542, 127.0568, [
    ['중계역(은행사거리)', 37.6499, 127.0752],
    ['노원역', 37.6551, 127.0613],
    ['상계역', 37.6609, 127.0734],
  ]),
  'seoul-seocho': makeRegion('seoul-seocho', '서울 서초구', '서초', 'sigungu', 'B10', '서초구', null, 37.4923, 127.0112, [
    ['반포역', 37.5082, 127.0116],
    ['신반포역', 37.5034, 126.9958],
    ['교대역', 37.4934, 127.0141],
    ['양재역', 37.4841, 127.0346],
  ]),
  'seoul-seodaemun': makeRegion('seoul-seodaemun', '서울 서대문구', '서대문', 'sigungu', 'B10', '서대문구', null, 37.5598, 126.9369, [
    ['신촌역', 37.5551, 126.9369],
    ['이대역', 37.5567, 126.946],
    ['홍제역', 37.5889, 126.9442],
  ]),
  'seoul-songpa': makeRegion('seoul-songpa', '서울 송파구', '송파', 'sigungu', 'B10', '송파구', null, 37.5048, 127.1145, [
    ['잠실역', 37.5133, 127.1001],
    ['방이역', 37.5088, 127.1261],
    ['잠실새내역', 37.5117, 127.0862],
    ['문정역', 37.4858, 127.1225],
  ]),
  'seoul-yangcheon': makeRegion('seoul-yangcheon', '서울 양천구', '목동', 'sigungu', 'B10', '양천구', null, 37.5247, 126.875, [
    ['목동역', 37.526, 126.8645],
    ['오목교역', 37.5244, 126.8751],
    ['신목동역', 37.5442, 126.8832],
    ['목동신시가지 7단지', 37.5276, 126.8712],
  ]),

  // 17 Gyeonggi sigungu
  'gg-ansan': makeRegion('gg-ansan', '경기 안산시', '안산', 'sigungu', 'J10', '안산시', null, 37.319, 126.8309, [
    ['중앙역', 37.3159, 126.8386],
    ['고잔역', 37.3168, 126.823],
    ['상록수역', 37.3027, 126.8665],
  ]),
  'gg-anyang': makeRegion('gg-anyang', '경기 안양 동안구(평촌)', '평촌', 'sigungu', 'J10', '안양시', '동안구', 37.3925, 126.9511, [
    ['평촌역', 37.3942, 126.9639],
    ['범계역', 37.3898, 126.9508],
    ['평촌 학원가', 37.3827, 126.9606],
  ]),
  'gg-bucheon': makeRegion('gg-bucheon', '경기 부천시', '부천', 'sigungu', 'J10', '부천시', null, 37.5034, 126.766, [
    ['부천시청역', 37.5046, 126.7635],
    ['상동역', 37.5058, 126.7532],
    ['부천역', 37.484, 126.7828],
  ]),
  'gg-bundang': makeRegion('gg-bundang', '경기 성남 분당구', '분당', 'sigungu', 'J10', '성남시', '분당구', 37.3827, 127.1189, [
    ['수내역', 37.3785, 127.1144],
    ['정자역', 37.367, 127.1081],
    ['서현역', 37.3851, 127.1235],
    ['미금역', 37.3501, 127.1089],
  ]),
  'gg-dongtan': makeRegion('gg-dongtan', '경기 화성(동탄)', '동탄', 'sigungu', 'J10', '화성시', '동탄', 37.2006, 127.0955, [
    ['동탄역', 37.2004, 127.0957],
    ['동탄 북광장', 37.2032, 127.0715],
    ['동탄 호수공원', 37.1695, 127.1052],
  ]),
  'gg-gimpo': makeRegion('gg-gimpo', '경기 김포시', '김포', 'sigungu', 'J10', '김포시', null, 37.6152, 126.7156, [
    ['장기역', 37.6438, 126.6691],
    ['운양역', 37.6537, 126.6844],
    ['사우역', 37.6203, 126.7196],
  ]),
  'gg-gunpo': makeRegion('gg-gunpo', '경기 군포시', '군포', 'sigungu', 'J10', '군포시', null, 37.3616, 126.9352, [
    ['산본역', 37.358, 126.9333],
    ['금정역', 37.3722, 126.9434],
  ]),
  'gg-guri': makeRegion('gg-guri', '경기 구리시', '구리', 'sigungu', 'J10', '구리시', null, 37.5943, 127.1296, [
    ['구리역', 37.6034, 127.1436],
    ['돌다리 사거리', 37.5944, 127.1394],
  ]),
  'gg-gwangmyeong': makeRegion('gg-gwangmyeong', '경기 광명시', '광명', 'sigungu', 'J10', '광명시', null, 37.4786, 126.8644, [
    ['철산역', 37.476, 126.8682],
    ['광명사거리역', 37.4793, 126.8549],
  ]),
  'gg-hanam': makeRegion('gg-hanam', '경기 하남시', '하남', 'sigungu', 'J10', '하남시', null, 37.5393, 127.2148, [
    ['미사역', 37.5634, 127.1932],
    ['하남풍산역', 37.5522, 127.2041],
  ]),
  'gg-ilsan': makeRegion('gg-ilsan', '경기 고양(일산)', '일산', 'sigungu', 'J10', '고양시', '일산', 37.6746, 126.7685, [
    ['주엽역', 37.67, 126.7611],
    ['정발산역', 37.6595, 126.7734],
    ['백마역(학원가)', 37.6584, 126.7945],
    ['후곡마을', 37.6761, 126.769],
  ]),
  'gg-namyangju': makeRegion('gg-namyangju', '경기 남양주시', '남양주', 'sigungu', 'J10', '남양주시', null, 37.636, 127.2165, [
    ['다산역', 37.6251, 127.1516],
    ['평내호평역', 37.6531, 127.2446],
    ['별내역', 37.6419, 127.1269],
  ]),
  'gg-paju': makeRegion('gg-paju', '경기 파주시', '파주', 'sigungu', 'J10', '파주시', null, 37.7599, 126.7752, [
    ['운정역', 37.7259, 126.7676],
    ['야당역', 37.7124, 126.7612],
    ['금촌역', 37.766, 126.7745],
  ]),
  'gg-pyeongtaek': makeRegion('gg-pyeongtaek', '경기 평택시', '평택', 'sigungu', 'J10', '평택시', null, 36.9921, 127.1129, [
    ['평택역', 36.9907, 127.085],
    ['평택지제역', 37.0188, 127.0702],
    ['비전동', 36.9937, 127.1099],
  ]),
  'gg-suwon': makeRegion('gg-suwon', '경기 수원시', '수원', 'sigungu', 'J10', '수원시', null, 37.2636, 127.0286, [
    ['영통역', 37.2515, 127.0714],
    ['광교중앙역', 37.2886, 127.0515],
    ['수원시청역', 37.2618, 127.0306],
    ['화서역', 37.2839, 126.9896],
  ]),
  'gg-uijeongbu': makeRegion('gg-uijeongbu', '경기 의정부시', '의정부', 'sigungu', 'J10', '의정부시', null, 37.7381, 127.0337, [
    ['의정부역', 37.7383, 127.046],
    ['민락동', 37.7453, 127.0937],
    ['회룡역', 37.7247, 127.0473],
  ]),
  'gg-yongin': makeRegion('gg-yongin', '경기 용인시', '용인', 'sigungu', 'J10', '용인시', null, 37.2411, 127.1776, [
    ['수지구청역', 37.3227, 127.095],
    ['죽전역', 37.3249, 127.1074],
    ['동백역', 37.269, 127.1526],
  ]),

  // 23 Metro districts & provincial cities
  'busan-haeundae': makeRegion('busan-haeundae', '부산 해운대구', '해운대', 'sigungu', 'C10', '해운대구', null, 35.1631, 129.1636, [
    ['장산역(좌동)', 35.1699, 129.1769],
    ['센텀시티역', 35.1689, 129.1317],
    ['해운대역', 35.1636, 129.159],
  ]),
  'busan-seomyeon': makeRegion('busan-seomyeon', '부산 부산진구(서면)', '서면', 'sigungu', 'C10', '부산진구', null, 35.1578, 129.0596, [
    ['서면역', 35.1578, 129.0596],
    ['부전역', 35.1641, 129.0604],
  ]),
  'daegu-suseong': makeRegion('daegu-suseong', '대구 수성구', '수성', 'sigungu', 'D10', '수성구', null, 35.8582, 128.6306, [
    ['범어역', 35.8594, 128.6258],
    ['수성구청역', 35.8576, 128.6302],
    ['만촌역', 35.8593, 128.6448],
    ['지산역', 35.8229, 128.6327],
  ]),
  'gwangju-sangmu': makeRegion('gwangju-sangmu', '광주 서구(상무)', '상무', 'sigungu', 'F10', '서구', null, 35.1522, 126.8511, [
    ['상무역', 35.1476, 126.8501],
    ['운천역', 35.1508, 126.8577],
    ['금호지구', 35.1342, 126.8594],
  ]),
  'incheon-bupyeong': makeRegion('incheon-bupyeong', '인천 부평구', '부평', 'sigungu', 'E10', '부평구', null, 37.507, 126.7219, [
    ['부평역', 37.4895, 126.7245],
    ['부평구청역', 37.5082, 126.7204],
    ['삼산체육관역', 37.5064, 126.7422],
  ]),
  'incheon-songdo': makeRegion('incheon-songdo', '인천 연수구(송도)', '송도', 'sigungu', 'E10', '연수구', '송도', 37.3924, 126.642, [
    ['송도센트럴파크역', 37.3932, 126.6383],
    ['인천대입구역', 37.386, 126.6394],
    ['캠퍼스타운역', 37.3879, 126.6615],
  ]),
  asan: makeRegion('asan', '충남 아산시', '아산', 'sigungu', 'N10', '아산시', null, 36.7898, 127.0018, [
    ['온양온천역', 36.7805, 127.0033],
    ['배방역', 36.7776, 127.0531],
  ]),
  changwon: makeRegion('changwon', '경남 창원시', '창원', 'sigungu', 'S10', '창원시', null, 35.228, 128.6811, [
    ['상남동', 35.2225, 128.6838],
    ['창원중앙역', 35.2554, 128.6987],
    ['마산 합성동', 35.2382, 128.5831],
  ]),
  cheonan: makeRegion('cheonan', '충남 천안시', '천안', 'sigungu', 'N10', '천안시', null, 36.8151, 127.1139, [
    ['불당동', 36.8124, 127.1072],
    ['두정역', 36.8336, 127.1489],
    ['신부동', 36.8195, 127.1566],
  ]),
  cheongju: makeRegion('cheongju', '충북 청주시', '청주', 'sigungu', 'M10', '청주시', null, 36.6424, 127.489, [
    ['복대동', 36.6352, 127.4293],
    ['산남동', 36.6152, 127.4658],
    ['오창', 36.7124, 127.4295],
  ]),
  chuncheon: makeRegion('chuncheon', '강원 춘천시', '춘천', 'sigungu', 'K10', '춘천시', null, 37.8813, 127.7298, [
    ['퇴계동', 37.8548, 127.7376],
    ['남춘천역', 37.864, 127.7238],
  ]),
  gangneung: makeRegion('gangneung', '강원 강릉시', '강릉', 'sigungu', 'K10', '강릉시', null, 37.7519, 128.8761, [
    ['교동택지', 37.7689, 128.8825],
    ['강릉역', 37.7636, 128.8989],
  ]),
  gimhae: makeRegion('gimhae', '경남 김해시', '김해', 'sigungu', 'S10', '김해시', null, 35.2285, 128.8894, [
    ['내외동', 35.2367, 128.8673],
    ['장유(율하)', 35.1829, 128.8138],
  ]),
  gumi: makeRegion('gumi', '경북 구미시', '구미', 'sigungu', 'R10', '구미시', null, 36.1195, 128.3446, [
    ['형곡동', 36.1112, 128.3385],
    ['옥계동', 36.1369, 128.4148],
  ]),
  iksan: makeRegion('iksan', '전북 익산시', '익산', 'sigungu', 'P10', '익산시', null, 35.9483, 126.9576, [
    ['영등동', 35.9612, 126.974],
    ['모현동', 35.9502, 126.9378],
  ]),
  jeonju: makeRegion('jeonju', '전북 전주시', '전주', 'sigungu', 'P10', '전주시', null, 35.8242, 127.148, [
    ['서신동', 35.8336, 127.1167],
    ['송천동(에코시티)', 35.8702, 127.1259],
    ['효자동(신시가지)', 35.8147, 127.108],
  ]),
  jinju: makeRegion('jinju', '경남 진주시', '진주', 'sigungu', 'S10', '진주시', null, 35.18, 128.1076, [
    ['평거동', 35.1726, 128.0682],
    ['초전동', 35.1972, 128.1119],
  ]),
  mokpo: makeRegion('mokpo', '전남 목포시', '목포', 'sigungu', 'Q10', '목포시', null, 34.8118, 126.3922, [
    ['하당동', 34.8051, 126.4258],
    ['남악신도시', 34.8149, 126.4622],
  ]),
  pohang: makeRegion('pohang', '경북 포항시', '포항', 'sigungu', 'R10', '포항시', null, 36.019, 129.3435, [
    ['양덕동', 36.0774, 129.3932],
    ['이동(시청)', 36.0204, 129.3432],
  ]),
  suncheon: makeRegion('suncheon', '전남 순천시', '순천', 'sigungu', 'Q10', '순천시', null, 34.9506, 127.4872, [
    ['조례동', 34.9571, 127.5193],
    ['신대지구', 34.9344, 127.5471],
  ]),
  wonju: makeRegion('wonju', '강원 원주시', '원주', 'sigungu', 'K10', '원주시', null, 37.3422, 127.9202, [
    ['무실동', 37.3359, 127.9288],
    ['단계동', 37.3469, 127.9325],
  ]),
  yangsan: makeRegion('yangsan', '경남 양산시', '양산', 'sigungu', 'S10', '양산시', null, 35.335, 129.0372, [
    ['물금(증산역)', 35.3075, 129.012],
    ['중부동', 35.3372, 129.0265],
  ]),
  yeosu: makeRegion('yeosu', '전남 여수시', '여수', 'sigungu', 'Q10', '여수시', null, 34.7604, 127.6622, [
    ['학동(시청)', 34.7604, 127.6622],
    ['웅천지구', 34.7495, 127.6744],
  ]),
};

export function getRegionMeta(slug: string): RegionMeta | null {
  return REGION_META[slug] ?? null;
}

export function getSubjectMeta(leaf: string): SubjectLeafMeta | null {
  return isAcademyLeaf(leaf) ? SUBJECT_LEAVES[leaf] : null;
}

export function isAcademyLeaf(leaf: string): leaf is SubjectLeafKey {
  return Object.prototype.hasOwnProperty.call(SUBJECT_LEAVES, leaf);
}
