/* 설문 문항과, 서버에서 받은 콘텐츠를 화면이 쓰기 좋은 모양으로 바꾸는 코드.
   문항은 판정 규칙(diagnose.js), 비교 그림(art.js)과 짝이 맞아야 해서 코드에 둔다. 코디와 팁은 모두 Supabase에 있다. */
const AGES = { a20: '20대 이하', a30: '30대', a40: '40대', a50: '50대 이상' };
/* 설문. 선택지 순서는 질문마다 다르다 (SURVEY.md 1장). reason은 결과 화면의 판정 이유. */
const Q = [
  { id: 'Q1', kind: 'height', t: '키가 어떻게 되나요?', s: '옷의 기장을 추천할 때만 써요.' },
  { id: 'Q2', w: 2, t: '쇄골이 어떻게 보이나요?', o: [['W', '가늘게 보여요'], ['N', '굵고 뚜렷하게 보여요'], ['S', '거의 드러나지 않아요']], r: { S: '쇄골이 거의 드러나지 않아요', W: '쇄골이 가늘게 보여요', N: '쇄골이 굵고 뚜렷해요' } },
  { id: 'Q3', w: 1, t: '손목은 어떤 모양에 가까운가요?', o: [['S', '도톰하고 둥글어요'], ['W', '얇고 납작해요'], ['N', '손목뼈가 눈에 띄게 튀어나왔어요']], r: { S: '손목이 도톰하고 둥글어요', W: '손목이 얇고 납작해요', N: '손목뼈가 눈에 띄어요' } },
  { id: 'Q4', w: 1, t: '손은 어떤 느낌인가요?', o: [['N', '손가락 마디나 힘줄이 뚜렷해요'], ['S', '손바닥이 도톰해요'], ['W', '손바닥이 얇고 평평해요']], r: { S: '손바닥이 도톰해요', W: '손바닥이 얇고 평평해요', N: '손가락 마디가 뚜렷해요' } },
  { id: 'Q5', w: 2, t: '옆에서 본 상체는 어떤가요?', o: [['W', '얇고 평평한 편이에요'], ['S', '가슴 쪽에 입체감이 있어요'], ['N', '두께보다 어깨와 뼈대가 먼저 보여요']], r: { S: '상체에 입체감이 있어요', W: '상체가 얇고 평평한 편이에요', N: '어깨와 뼈대가 먼저 보여요' } },
  { id: 'Q6', w: 2, t: '허리부터 엉덩이까지는 어떤가요?', o: [['S', '허리 위치가 높고 엉덩이 윗부분이 도톰해요'], ['N', '굴곡보다 골반뼈가 먼저 느껴져요'], ['W', '허리 위치가 낮고 엉덩이 아래쪽이 도톰해요']], r: { S: '허리 위치가 높은 편이에요', W: '허리 위치가 낮고 아래쪽이 도톰해요', N: '골반뼈가 먼저 느껴져요' } },
  { id: 'Q7', w: 1, t: '무릎은 어떻게 보이나요?', o: [['N', '크고 뼈가 뚜렷해요'], ['W', '둥글게 나와 보여요'], ['S', '작고 눈에 띄지 않아요']], r: { S: '무릎이 작고 눈에 띄지 않아요', W: '무릎이 둥글게 보여요', N: '무릎뼈가 뚜렷해요' } },
  { id: 'Q8', t: '정면에서 볼 때 어깨와 골반 중 어디가 더 넓어 보이나요?', o: [['shoulder', '어깨'], ['same', '비슷해요'], ['hip', '골반']] },
  { id: 'Q9', t: '허리선은 어떤가요?', o: [['clear', '뚜렷하게 들어가요'], ['bit', '조금 들어가요'], ['flat', '거의 일자예요'], ['round', '허리 쪽이 둥근 편이에요']] },
  { id: 'Q10', kind: 'multi', t: '스타일링할 때 신경 쓰이는 부분이 있나요?', s: '최대 3개까지 고를 수 있어요.' },
  { id: 'E1', w: 2, extra: true, t: '살이 붙으면 어디에서 먼저 티가 나나요?', o: [['W', '엉덩이나 허벅지'], ['S', '배나 상체'], ['N', '특정 부위보다 전체적으로']], r: { S: '살이 붙으면 상체에 먼저 티가 나요', W: '살이 붙으면 하체에 먼저 티가 나요', N: '살이 붙어도 전체적으로 고르게 보여요' } },
  { id: 'E2', w: 2, extra: true, t: '몸에 맞는 기본 티셔츠를 입으면 어떤가요?', o: [['N', '어깨나 뼈대가 도드라져 보여요'], ['S', '가슴 주변이 꽉 차 보여요'], ['W', '상체가 허전해 보여요']], r: { S: '기본 티셔츠를 입으면 가슴 주변이 꽉 차 보여요', W: '기본 티셔츠를 입으면 상체에 여유가 남아요', N: '기본 티셔츠를 입으면 어깨선이 도드라져요' } }
];


let TYPES = {}, SITS = {}, STYLES = [], LOOK = {}, ITEMS = {}, CONCERNS = {}, SILS = {}, HEIGHTS = [];
const TIPS = {};
/* 글에 < 나 " 가 들어 있어도 화면 구조가 깨지지 않게 바꾼다 */
const clean = v => typeof v === 'string' ? v.replace(/</g, '＜').replace(/>/g, '＞').replace(/"/g, '”') : Array.isArray(v) ? v.map(clean) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, clean(x)])) : v;
function useContent(raw) {
  const c = clean(raw), by = (kind, f) => c.extra_tips.filter(t => t.kind === kind).map(f);
  SITS = Object.fromEntries(c.situations.map(s => [s.id, { name: s.name, full: s.full_name, desc: s.description }]));
  STYLES = c.styles.map(s => ({ id: s.id, name: s.name, short: s.short, desc: s.description }));
  const label = l => l.style ? (STYLES.find(s => s.id === l.style) || {}).name : SITS[l.situation].full;
  LOOK = {}; ITEMS = {};
  c.looks.filter(label).forEach(l => {
    const items = l.items.map(i => { const id = `${l.id}-${i.sort}`; ITEMS[id] = { ...i, search: `${i.color} ${i.name}` }; return id; });
    LOOK[l.id] = { id: l.id, type: l.body_type, sit: l.situation, style: l.style, label: label(l), title: l.title, why: l.why, avoid: l.avoid, details: l.details, notes: l.notes, image: l.image, source: l.source_url, items };
  });
  TYPES = Object.fromEntries(c.types.map(t => {
    const first = Object.values(LOOK).find(l => l.type === t.id);
    return [t.id, { ...t, hero: LOOK[t.hero_look] ? t.hero_look : first && first.id, fits: [[t.fit_good_look, t.fit_good_why], [t.fit_bad_look, t.fit_bad_why]] }];
  }));
  c.age_tips.forEach(t => { TIPS[[t.body_type, t.situation || t.style, t.age]] = t.tip; });
  CONCERNS = Object.fromEntries(by('concern', t => [t.id, [t.label, t.tip]]));
  SILS = Object.fromEntries(by('silhouette', t => [t.id, [t.label, t.tip]]));
  HEIGHTS = by('height', t => [t.max_height, t.tip]);
  if (Object.values(TYPES).some(t => !t.hero)) throw new Error('타입마다 코디가 한 벌 이상 필요해요');
}
const getLook = id => Object.hasOwn(LOOK, id) ? LOOK[id] : null;
const sitLooks = (t, s) => Object.values(LOOK).filter(l => l.type === t && l.sit === s);
