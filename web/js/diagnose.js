/* SURVEY.md 3장, 4장의 판정 규칙. 화면과 관계없는 순수 함수만 둔다. */
const BASE_Q = ['Q2', 'Q3', 'Q4', 'Q5', 'Q6', 'Q7'], TIE_ORDER = ['E1', 'E2', 'Q5', 'Q6', 'Q2', 'Q3', 'Q4', 'Q7'];
const WEIGHT = { Q2: 2, Q3: 1, Q4: 1, Q5: 2, Q6: 2, Q7: 1, E1: 2, E2: 2 };
function score(ans, ids) {
  const s = { S: 0, W: 0, N: 0 };
  ids.forEach(q => { if (ans[q] in s) s[ans[q]] += WEIGHT[q]; });
  const v = Object.values(s).sort((a, b) => b - a);
  return { s, total: v[0] + v[1] + v[2], gap: v[0] - v[1] };
}
function needsExtra(ans) { const r = score(ans, BASE_Q); return r.total < 5 || r.gap <= 1; }
function diagnose(ans) {
  const ids = needsExtra(ans) ? BASE_Q.concat('E1', 'E2') : BASE_Q;
  const { s, total, gap } = score(ans, ids);
  if (total < 3) return { level: 'none', type: null, second: null, silhouette: silhouette(ans) };
  const pick = pool => {
    const max = Math.max(...pool.map(t => s[t])), top = pool.filter(t => s[t] === max);
    return top.length === 1 ? top[0] : ans[TIE_ORDER.find(q => ids.includes(q) && top.includes(ans[q]))];
  };
  const type = pick(['S', 'W', 'N']);
  const rest = ['S', 'W', 'N'].filter(t => t !== type && s[t] > 0);
  return {
    level: total >= 5 && gap >= 2 ? 'clear' : 'mixed', type, second: rest.length ? pick(rest) : null, silhouette: silhouette(ans),
    reasons: ids.filter(q => ans[q] === type).sort((a, b) => WEIGHT[b] - WEIGHT[a]).slice(0, 3)
  };
}
function silhouette(a) {
  if (a.Q9 === 'round') return 'round';
  if (a.Q8 === 'shoulder') return 'inv';
  if (a.Q8 === 'hip') return 'tri';
  if (a.Q8 === 'same' && a.Q9 === 'clear') return 'hour';
  if (a.Q8 === 'same' && (a.Q9 === 'bit' || a.Q9 === 'flat')) return 'rect';
  return null;
}
/* 키 입력 확인: ok 그대로 저장, ask 되묻기, bad 다시 입력 */
function checkHeight(raw) {
  const n = parseFloat(String(raw).replace(',', '.').replace(/[^\d.]/g, ''));
  if (!n) return { r: 'bad' };
  if (n >= 130 && n <= 200) return { r: 'ok', v: Math.round(n) };
  const fix = Math.round(n < 3 ? n * 100 : n >= 1000 ? n / 10 : n);
  return fix >= 100 && fix <= 230 ? { r: 'ask', v: fix } : { r: 'bad' };
}
if (typeof module !== 'undefined') module.exports = { diagnose, needsExtra, silhouette, checkHeight };
