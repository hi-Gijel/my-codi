/* 화면과 이동. 주소의 # 뒤 이름이 화면을 정하므로 뒤로 가기가 그대로 동작한다. */
(() => {
'use strict';
const $ = s => document.querySelector(s), app = $('#app'), dlg = $('#dlg');
const KEY = 'codi-v1';
const read = (k, d) => { try { return { ...d, ...JSON.parse(localStorage.getItem(k) || '{}') }; } catch { return d; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* 저장이 막혀도 이번 방문 동안은 쓸 수 있다 */ } };
const fresh = () => ({ ans: {}, step: 0, result: null, override: null, view: null, age: null, sit: null, own: {}, fb: {}, tried: {}, edit: false, run: null, want: [] });
let st = read(KEY, fresh());
const save = () => write(KEY, st);

/* ---------- 익명 이용 기록: 키, 답변, 결과 타입, 고민 부위, 나이대, 가진 아이템은 보내지 않는다 ---------- */
const uuid = () => { const b = crypto.getRandomValues(new Uint8Array(16)); b[6] = b[6] & 15 | 64; b[8] = b[8] & 63 | 128; return [...b].map((x, i) => ([4, 6, 8, 10].includes(i) ? '-' : '') + x.toString(16).padStart(2, '0')).join(''); };
const newRun = () => ({ id: uuid(), at: Date.now(), sent: [] });
function ev(name, target, value) {
  if (!st.run) st.run = newRun();
  if (target === undefined) { if (st.run.sent.includes(name)) return; st.run.sent.push(name); }
  save(); API.log(st.run.id, name, target, value);
}

/* ---------- 작은 조각 ---------- */
const myType = () => st.override || (st.result && st.result.type);
const viewType = () => st.view || myType();
const img = id => LOOK[id].image, itemImg = id => ITEMS[id].image;
const cors = src => /^https?:/.test(src) ? 'crossorigin="anonymous"' : ''; // 다른 주소의 사진도 이미지로 저장할 수 있게 한다
const thumb = (src, alt = '') => `<img src="${src}" alt="${alt}" loading="lazy">`;
const tape = n => { // 눈금 간격을 화면 폭에 맞춰 진행 위치와 항상 일치시킨다
  const w = Math.min(480, document.documentElement.clientWidth), u = w / n; let d = '', b = '', t = '';
  for (let i = 0; i <= n * 5; i++) { const x = (i * u / 5).toFixed(1); if (i % 5) d += `M${x} 0V9`; else { b += `M${x} 0V16`; if (i && i / 5 < n) t += `<text x="${x}" y="33" text-anchor="middle" font-size="14" font-weight="700">${i / 5}</text>`; } }
  return `<svg class="tape" viewBox="0 0 ${w} 40" preserveAspectRatio="xMinYMin slice" aria-hidden="true" fill="#3f0c22"><path d="${d}" stroke="#3f0c22" stroke-width="1.2"/><path d="${b}" stroke="#3f0c22" stroke-width="2"/>${t}</svg>`;
};
const vtape = () => { let d = '', t = ''; for (let i = 0; i < 255; i++) { const y = i * 7.8; d += `M34 ${y}h${i % 5 ? -8 : -14}`; if (i && i % 5 === 0) t += `<text transform="translate(8 ${y}) rotate(90)" text-anchor="middle" font-size="14" font-weight="700">${i / 5}</text>`; } return `<div class="vt" aria-hidden="true"><svg viewBox="0 0 34 2000" fill="#3f0c22"><path d="${d}" stroke="#3f0c22" stroke-width="1.5"/>${t}</svg></div>`; };
const nav = (back = true, right = true) => `<div class="nav">${back ? '<button data-a="back">이전</button>' : '<span></span>'}${right ? '<a href="#my">내 코디</a>' : ''}</div>`;

/* 메모: 사진 크기에 대한 비율(10이 끝)로 저장한 자리에 놓아 화면 폭이 달라져도 같은 곳을 가리킨다 */
function photo(look, max = 5, eager = true) {
  const ns = look.notes.slice(0, max), alt = look.items.filter(i => ITEMS[i].in_photo).map(i => `${ITEMS[i].color} ${ITEMS[i].name}`).join(', ') + ' 차림. 얼굴은 나오지 않는 사진';
  const line = ([, side, y, tx, ty]) => { const x0 = side === 'l' ? 70 : 320, y0 = y * 56, x1 = tx * 39, y1 = ty * 56; return `M${x0} ${y0} Q${(x0 + x1) / 2} ${(y0 + y1) / 2 + (y1 >= y0 ? -12 : 12)} ${x1} ${y1}`; };
  return `<div class="photo wait"><img src="${img(look.id)}" ${cors(img(look.id))} alt="${alt}" width="1170" height="1680" ${eager ? '' : 'loading="lazy"'}>
<svg viewBox="0 0 390 560" aria-hidden="true">${ns.map((n, i) => `<g style="--i:${i}" fill="none" stroke-linecap="round"><path d="${line(n)}" stroke="#fff" stroke-width="5"/><path d="${line(n)}" stroke="#7b1c3e" stroke-width="2"/></g>`).join('')}</svg>
${ns.map((n, i) => `<span class="memo" style="${n[1] === 'l' ? 'left' : 'right'}:3%;top:calc(${(n[2] * 14.36).toFixed(1)}cqw - .7em);rotate:${[-3, 2, -2, 3, -2][i]}deg;--i:${i}">${n[0]}</span>`).join('')}</div>`;
}
const credit = '<p class="credit">스타일 참고용 사진이에요. 사진 속 인물은 이 서비스와 관계가 없어요. <a href="#photos">사진 출처</a></p>';
const ageTip = (t, group) => st.age ? TIPS[[t, group, st.age]] : null;
function personalTips() {
  const a = st.ans, out = [];
  (a.Q10 || []).filter(c => c !== 'none').forEach(c => CONCERNS[c] && out.push(CONCERNS[c]));
  if (st.result && SILS[st.result.silhouette]) out.push(['전체 균형', SILS[st.result.silhouette][1]]);
  const h = a.Q1 > 0 && HEIGHTS.find(h => a.Q1 <= h[0]); if (h) out.push(['기장', h[1]]);
  return out;
}
const tipList = t => `<dl class="tips">${t.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>`;
const fbRow = id => `<div class="fb"><button class="chip" data-a="fb" data-id="${id}" data-v="good" aria-pressed="${st.fb[id] === 'good'}">마음에 들어요</button><button class="chip" data-a="fb" data-id="${id}" data-v="bad" aria-pressed="${st.fb[id] === 'bad'}">별로예요</button></div>`;

/* ---------- 설문 ---------- */
const BASE = Q.filter(q => !q.extra), EXTRA = Q.filter(q => q.extra);
const steps = () => needsExtra(st.ans) && st.step >= BASE.length ? BASE.concat(EXTRA) : BASE;
const answered = q => q.kind === 'height' ? st.ans.Q1 !== undefined : q.kind === 'multi' ? (st.ans.Q10 || []).length > 0 : st.ans[q.id] !== undefined;
let pendingHeight = null;

function survey(n) {
  const all = Q, i = Math.min(Math.max(n - 1, 0), all.length - 1), q = all[i];
  const total = i >= BASE.length ? 12 : 10, at = (i + 1) / total * 100;
  let body = '';
  if (q.kind === 'height') {
    body = `<form class="stack" data-f="height"><label class="hgt"><input id="height" name="height" inputmode="decimal" autocomplete="off" placeholder="160" aria-label="키, 센티미터" aria-describedby="herr" value="${st.ans.Q1 > 0 ? st.ans.Q1 : ''}"><span>cm</span></label><div id="herr" aria-live="polite"></div></form>`;
  } else if (q.kind === 'multi') {
    const v = st.ans.Q10 || [];
    body = `<div class="grid2">${Object.keys(CONCERNS).map(k => `<button class="chip" data-a="multi" data-v="${k}" aria-pressed="${v.includes(k)}">${CONCERNS[k][0]}</button>`).join('')}</div>`;
  } else {
    const v = st.ans[q.id];
    body = `<div class="opts" role="radiogroup" aria-label="${q.t}">${q.o.map(([k, t]) => `<button class="opt" role="radio" data-a="pick" data-v="${k}" aria-checked="${v === k}"><span class="art">${ART(q.id, k)}</span><span>${t}</span></button>`).join('')}<button class="opt" role="radio" data-a="pick" data-v="?" aria-checked="${v === '?'}"><span class="art q" aria-hidden="true">?</span><span>잘 모르겠어요</span></button></div>`;
  }
  return `<div class="prog" style="--one:${100 / (i + 1)}%">${tape(total)}<div class="old" style="width:${at}%"><div style="width:${100 / at * 100}%">${tape(total)}</div></div><div class="now" style="left:${at}%"></div></div>
<div class="nav"><button data-a="back">${st.edit ? '취소' : '이전'}</button><span>${st.edit ? '답변 고치기' : `${total}개 중 ${i + 1}번째`}</span></div>
<div class="in stack" style="padding-bottom:20px"><div><h1 tabindex="-1">${q.t}</h1><p style="margin-top:8px">${q.s || (i === 1 ? '거울을 보며 가장 가까운 것을 골라주세요.<br>정답은 없어요.' : '가장 가까운 것을 골라주세요.')}</p></div>${body}</div>
<div class="bar"><div style="flex:1">${q.kind === 'height' ? `<button class="btn" data-a="height">${st.edit ? '저장' : '다음'}</button><button class="txt full" data-a="skip">건너뛰기</button>` : `<button class="btn" data-a="next" aria-disabled="${!answered(q)}">${answered(q) ? (st.edit ? '저장' : i === 11 || (i === 9 && !needsExtra(st.ans)) ? '결과 보기' : '다음') : '하나를 골라주세요'}</button>`}</div></div>`;
}
function finish() {
  const was = !!st.result;
  st.result = diagnose(st.ans); st.override = null; st.view = null; st.edit = false; st.step = Q.length; save();
  if (st.run) ev('done', undefined, String(Math.min(999999, Math.round((Date.now() - st.run.at) / 1000))));
  go(st.result.type ? 'result' : 'choose', was);
}
function nextStep(i) {
  const extraLeft = needsExtra(st.ans) && EXTRA.some(q => !answered(q));
  if (st.edit) return extraLeft && i < 10 ? (st.edit = false, save(), go('extra')) : finish();
  if (i < 9) { st.step = Math.max(st.step, i + 1); save(); return go('survey-' + (i + 2)); }
  if (i === 9) { if (needsExtra(st.ans)) { st.step = 10; save(); return go('extra'); } return finish(); }
  if (i === 10) { st.step = 11; save(); return go('survey-12'); }
  finish();
}

/* ---------- 화면 ---------- */
const typeTitle = () => {
  const r = st.result, t = myType();
  if (st.override || !r || r.level === 'none') return [`${TYPES[t].name} 타입`, ''];
  if (r.level === 'clear') return [`${TYPES[t].name} 타입`, ''];
  return r.second ? [`${TYPES[r.second].name}에 가까운 ${TYPES[t].name} 타입`, 'long'] : [`${TYPES[t].name} 타입에 가까워요`, 'long'];
};
const itemRow = (id, extra = '') => { const i = ITEMS[id]; return `<div class="item"><img src="${itemImg(id)}" alt="" width="104" height="104" loading="lazy"><div><h3>${i.color} ${i.name}</h3><p>${i.note}</p>${extra}</div></div>`; };

/* 가진 아이템: 종류와 색상이 같으면 같은 옷으로 본다 (PRD F10) */
const okey = id => ITEMS[id].kind + '|' + ITEMS[id].color;
const owned = id => (st.own[okey(id)] || {}).v;
const haveCount = l => l.items.filter(i => owned(i) === 'y').length;

const V = {
  photos() {
    return `${tape(10)}${nav()}<div class="in stack" style="padding-top:8px;padding-bottom:28px"><h1 tabindex="-1">사진 출처</h1><p>사진은 <a href="https://www.pexels.com/license/" target="_blank" rel="noopener">Pexels 이용 조건</a>에 따라 썼어요. 사진 속 인물은 이 서비스와 관계가 없고, 특정 체형으로 진단받은 사람이 아니에요.</p><ul class="rows">${[...Object.values(LOOK).map(l => [l.source, l.image, l.title]), ...Object.values(ITEMS).map(i => [i.source_url, i.image, i.search])].filter(x => x[0]).map(([u, src, t]) => `<li><a class="row" href="${u}" target="_blank" rel="noopener">${thumb(src)}<span><b>${t}</b>${u.replace(/^https?:\/\/(www\.)?|\/$/g, '')}</span></a></li>`).join('')}</ul></div>`;
  },
  home() {
    const back = !!(st.result && myType()), mid = !back && Object.keys(st.ans).length > 0, l = getLook('W-daily-1') || getLook(TYPES.W.hero);
    const c = back ? ['다시 오셨네요', '지난번 코디를<br>이어서 볼까요?', '이 기기에서 한 테스트 결과가 남아 있어요.', '<a class="btn" href="#result">이전 결과 보기</a><button class="txt full" data-a="start">새로 진단하기</button>']
      : mid ? ['체형 타입 테스트', '하던 테스트가<br>남아 있어요', '멈춘 곳부터 바로 이어서 할 수 있어요.', '<button class="btn" data-a="resume">이어서 하기</button><button class="txt full" data-a="start">처음부터 하기</button>']
      : ['체형 타입 테스트', '사진처럼 입었는데<br>왜 나만 어색할까?', '옷이 아니라 선의 위치가 달라서예요.', '<button class="btn" data-a="start">1분 테스트 시작</button><p class="tiny center">설치와 로그인 없이, 몸무게는 묻지 않아요</p>'];
    return `<div class="home">${vtape()}<div class="top">${photo(l, 4)}</div><div class="txtbox"><p class="small wine">${c[0]}</p><h1 tabindex="-1">${c[1]}</h1><p>${c[2]}</p><div class="act">${c[3]}<p class="tiny center">지금은 여성 코디만 보여드려요</p></div></div></div>`;
  },
  survey(n) { return survey(+n || 1); },
  extra() {
    return `${tape(12)}${nav(true, false)}<div class="in stack" style="padding-top:12px"><h1 tabindex="-1">거의 다 왔어요!</h1><p>더 정확한 결과를 위해 2가지만 더 물어볼게요.</p><p class="box">지금까지의 답이 두 타입에 걸쳐 있거나, 잘 모르겠다는 답이 많을 때만 묻는 질문이에요.</p></div><div class="bar"><a class="btn" href="#survey-11">2가지 더 답하기</a></div>`;
  },
  choose() {
    return `${tape(10)}${nav()}<div class="in stack" style="padding-top:8px;padding-bottom:28px"><div><h1 tabindex="-1">아직 가까운 타입을 찾지 못했어요</h1><p style="margin-top:8px">괜찮아요. 설명을 보고 가장 나와 비슷한 타입을 골라주세요.</p></div><div class="rows">${Object.keys(TYPES).map(t => `<button class="row" data-a="settype" data-v="${t}">${thumb(img(TYPES[t].hero))}<span><b>${TYPES[t].name}</b>${TYPES[t].intro}</span></button>`).join('')}</div><a class="btn line" href="#edit">답변을 고쳐서 다시 보기</a></div>`;
  },
  result() { return typePage(myType(), true); },
  type(t) { return typePage(TYPES[t] ? t : myType(), t === myType()); },
  situation() {
    const t = viewType();
    return `${tape(10)}${nav()}<div class="in stack" style="padding-top:8px;padding-bottom:24px"><div><h1 tabindex="-1">이번 주에 어떤 옷이 필요하세요?</h1><p style="margin-top:8px">${TYPES[t].name} 타입에 맞는 코디를 골라뒀어요.</p></div>
<div class="grid2" role="radiogroup" aria-label="상황">${Object.entries(SITS).map(([k, s], i) => `<button class="card" role="radio" data-a="sit" data-v="${k}" aria-checked="${st.sit === k}">${thumb(sitThumb(t, k))}<b>${s.name}</b><small>${s.desc}</small></button>`).join('')}</div>
<div><h2 style="font-size:20px">나이대도 알려주세요</h2><p class="small" style="margin:4px 0 12px">고르지 않아도 괜찮아요. 나이대 팁만 빠져요.</p>${ageChips()}</div></div>
<div class="bar"><button class="btn" data-a="looks" aria-disabled="${!st.sit}">${st.sit ? `${SITS[st.sit].name} 코디 ${sitLooks(t, st.sit).length}벌 보기` : '필요한 옷을 골라주세요'}</button></div>`;
  },
  looks(sit, n) {
    if (!SITS[sit]) sit = SITS[st.sit] ? st.sit : Object.keys(SITS)[0];
    const t = viewType(), all = sitLooks(t, sit), checked = all.some(l => l.items.some(i => owned(i)));
    const list = checked ? [...all].sort((a, b) => haveCount(b) - haveCount(a)) : all, l = all.find(x => x.id === `${t}-${sit}-${n}`) || list[0];
    if (!l) return `${tape(10)}${nav()}<div class="in stack" style="padding-top:8px"><h1 tabindex="-1">코디를 준비하고 있어요</h1><p>다른 상황의 코디를 먼저 둘러보세요.</p><a class="btn" href="#situation">다른 상황 보기</a></div>`;
    const yes = l.items.filter(i => owned(i) === 'y'), no = l.items.filter(i => owned(i) === 'n'), tip = ageTip(t, sit), tips = personalTips();
    let sum = '';
    if (yes.length) sum = `<p class="box" role="status"><strong>${l.items.length}개 중 ${yes.length}개가 있어요</strong>${no.length ? `${no.map(i => ITEMS[i].name).join(', ')}만 더하면 완성돼요.` : yes.length === l.items.length ? '지금 바로 입을 수 있는 코디예요.' : '나머지도 옷장에서 찾아보세요.'}</p>`;
    else if (no.length === l.items.length) { const best = [...l.items].sort((a, b) => uses(t, b) - uses(t, a))[0]; sum = `<p class="box" role="status"><strong>${ITEMS[best].color} ${ITEMS[best].name}부터 시작해 보세요</strong>${TYPES[t].name} 타입 코디 ${uses(t, best)}벌에 쓸 수 있어요.</p>`; }
    return `${nav()}<nav class="tabs" aria-label="상황">${Object.entries(SITS).map(([k, s]) => `<a href="#looks-${k}" data-r ${k === sit ? 'aria-current="page"' : ''}>${s.name}</a>`).join('')}</nav>
${st.view && st.view !== myType() ? `<div class="in" style="padding-top:8px;display:flex;justify-content:space-between;align-items:center;gap:8px"><span class="small">${TYPES[t].name} 타입 코디를 보는 중이에요</span><button class="txt small" data-a="mine">내 타입으로</button></div>` : ''}
<div class="three">${list.map((x, i) => `<a href="#looks-${sit}-${x.id.split('-')[2]}" data-r ${x.id === l.id ? 'aria-current="true"' : ''}>${thumb(img(x.id))}<span>${x.title}${checked ? `<br><b class="wine">${haveCount(x)}개 있어요</b>` : ''}</span></a>`).join('')}</div>
<div class="in" style="padding-top:20px;padding-bottom:14px"><h1 tabindex="-1" style="font-size:25px;line-height:1.3">${l.title}</h1><p style="margin-top:6px">${l.why}</p></div>
${photo(l)}${credit}
<div class="in stack" style="padding-top:20px;padding-bottom:28px">
${tip ? `<p class="box"><strong>${AGES[st.age]} ${SITS[sit].name}룩 팁</strong>${tip}</p>` : `<div><p class="small" style="margin-bottom:8px">나이대를 고르면 팁을 하나 더 알려드려요.</p>${ageChips()}</div>`}
<div><h2>어떤 옷이 있나요?</h2><p class="small" style="margin:4px 0 14px">가진 옷을 표시하면 바로 입기 쉬운 코디부터 보여드려요.</p>${sum}<div class="stack" style="gap:14px;margin-top:14px">${l.items.map(i => { const o = st.own[okey(i)]; return itemRow(i, `${o && o.v === 'y' && o.from !== l.id ? '<p class="tiny wine">비슷한 옷이 이미 있어요</p>' : ''}<div class="have"><button data-a="own" data-id="${i}" data-l="${l.id}" data-v="y" aria-pressed="${owned(i) === 'y'}" aria-label="${ITEMS[i].name} 있어요">있어요</button><button data-a="own" data-id="${i}" data-l="${l.id}" data-v="n" aria-pressed="${owned(i) === 'n'}" aria-label="${ITEMS[i].name} 없어요">없어요</button></div>`); }).join('')}</div></div>
<p class="box"><strong>아쉬운 핏</strong>${l.avoid}</p>
${tips.length ? `<div><h2 style="margin-bottom:12px">나를 위한 한 끗</h2>${tipList(tips)}</div>` : ''}
<details class="box"><summary style="min-height:30px;font-weight:700;cursor:pointer">비슷한 옷을 찾을 때 쓸 검색어</summary><div class="chips" style="margin-top:10px">${l.items.map(i => `<button class="chip" style="background:#fff" data-a="copy" data-v="${ITEMS[i].search}">${ITEMS[i].search}</button>`).join('')}</div></details>
<div><h2 style="font-size:20px;margin-bottom:10px">이 코디 어땠나요?</h2>${fbRow(l.id)}</div>
<div><h2>추구하는 패션이 있나요?</h2><p style="margin:4px 0 14px">같은 패션도 내 체형에 맞게 입는 법이 있어요.</p><div class="scr">${STYLES.filter(s => getLook(`${t}-style-${s.id}`)).map(s => `<a href="#style-${s.id}">${thumb(img(`${t}-style-${s.id}`))}<span>${s.name}</span></a>`).join('')}</div></div>
</div>
<div class="bar"><a class="btn line side" href="#share-${l.id}" style="min-height:58px">공유</a><button class="btn" data-a="try" data-id="${l.id}" aria-pressed="${!!st.tried[l.id]}">${st.tried[l.id] ? '입어볼 코디에 담았어요' : '이대로 입어볼래요'}</button></div>`;
  },
  style(id) {
    const t = viewType(), on = STYLES.filter(s => getLook(`${t}-style-${s.id}`)), s = on.find(x => x.id === id) || on[0]; if (!s) return V.situation();
    const l = getLook(`${t}-style-${s.id}`), tip = ageTip(t, s.id);
    return `${nav()}<nav class="tabs" aria-label="패션 스타일">${on.map(x => `<a href="#style-${x.id}" data-r ${x === s ? 'aria-current="page"' : ''}>${x.short}</a>`).join('')}</nav>
<div class="in" style="padding-top:18px;padding-bottom:14px"><p class="small wine">${TYPES[t].name} × ${s.name}</p><h1 tabindex="-1">${l.title}</h1><p style="margin-top:6px">${s.desc}을 ${TYPES[t].name} 타입에 맞게 바꿨어요.</p></div>
${photo(l)}${credit}
<div class="in stack" style="padding-top:20px;padding-bottom:28px">
<div><h2 style="margin-bottom:12px">이 디테일만 바꿔보세요</h2>${tipList(l.details)}</div>
<div><h2 style="font-size:20px;margin-bottom:10px">나이대에 맞추면</h2>${ageChips()}${tip ? `<p class="box" style="margin-top:12px" role="status"><strong>${AGES[st.age]} ${s.name}</strong>${tip}</p>` : '<p class="small" style="margin-top:10px">나이대를 고르면 더 잘 어울리게 입는 팁을 알려드려요.</p>'}</div>
<p class="box"><strong>아쉬운 핏</strong>${l.avoid}</p>
<div><h2 style="margin-bottom:14px">이렇게 구성했어요</h2><div class="stack" style="gap:14px">${l.items.map(i => itemRow(i)).join('')}</div></div>
<div><h2 style="font-size:20px;margin-bottom:10px">이 코디 어땠나요?</h2>${fbRow(l.id)}</div></div>
<div class="bar"><a class="btn" href="#share-${l.id}">이 코디 공유하기</a></div>`;
  },
  share(...p) {
    const c = shareInfo(p.join('-')); if (!c) return V.home();
    return `<div class="nav"><button data-a="back">이전</button><span>공유 카드</span></div><div class="in stack" style="gap:14px;padding-bottom:24px;flex:1">${card(c)}<p class="center small" style="font-weight:500">키와 고민 부위, 나이대는 카드에 담기지 않아요</p><div class="two" style="margin-top:auto"><button class="btn ink" data-a="share" data-id="${c.key}">친구에게 공유</button><button class="btn wht" data-a="link" data-id="${c.key}">링크 복사</button></div><div class="two" style="gap:0"><button class="txt" data-a="saveimg" data-id="${c.key}">이미지로 저장</button><a class="txt" href="#friend-${c.key}">친구가 볼 화면</a></div></div>`;
  },
  friend(...p) {
    const c = shareInfo(p.join('-')); if (!c) return V.home();
    return `${tape(10)}<div class="in stack" style="padding-top:20px;padding-bottom:24px"><div><p class="small wine">친구의 결과예요</p><h1 tabindex="-1">친구는 ${TYPES[c.type].name} 타입,<br>나는 어떤 타입일까요?</h1></div></div>${photo(c.look, 3)}${credit}
<div class="in stack" style="padding-top:18px;padding-bottom:28px"><div><p class="wine">${c.label}</p><h2>${c.title}</h2></div><p>${TYPES[c.type].intro}</p>${goodbad(c.type)}<p class="box">같은 옷도 체형마다 어울리는 선이 달라요. 내 결과는 다를 수 있어요.</p></div><div class="bar"><button class="btn" data-a="start">나도 1분 만에 해보기</button></div>`;
  },
  my() {
    const t = myType(), tried = Object.keys(st.tried).filter(i => st.tried[i] && getLook(i)), liked = Object.keys(st.fb).filter(i => getLook(i) && st.fb[i] === 'good' && !st.tried[i]);
    const rows = ids => `<div class="rows">${ids.map(i => { const l = getLook(i); return `<button class="row" data-a="open" data-id="${i}">${thumb(img(i))}<span><b>${l.title}</b>${TYPES[l.type].name} × ${l.label}</span></button>`; }).join('')}</div>`;
    return `${tape(10)}${nav(true, false)}<div class="in stack" style="padding-top:8px;padding-bottom:32px;gap:28px"><h1 tabindex="-1">내 코디</h1>
${t ? `<a class="row" style="border-top:1px solid var(--line)" href="#result">${thumb(img(TYPES[t].hero))}<span><b>${typeTitle()[0]}</b>내 체형 결과 보기</span></a>` : '<p>아직 테스트 결과가 없어요. 1분이면 확인할 수 있어요.</p>'}
<div><h2 style="margin-bottom:10px">입어볼 코디</h2>${tried.length ? rows(tried) : '<p>마음에 드는 코디에서 "이대로 입어볼래요"를 누르면 여기에 모여요.</p>'}</div>
${liked.length ? `<div><h2 style="margin-bottom:10px">마음에 든 코디</h2>${rows(liked)}</div>` : ''}
<div><h2 style="margin-bottom:6px">내 정보</h2><p class="small">결과는 이 기기에만 저장돼요. 브라우저 기록을 지우거나 기기를 바꾸면 사라져요.</p><p class="small" style="margin-top:8px">서비스를 고치는 데 쓰려고 완료, 공유, 코디 평가 같은 이용 기록만 이름 없이 서버에 남겨요. 키, 설문 답변, 고민 부위, 나이대, 가진 옷은 보내지 않아요.</p><div class="rows" style="margin-top:12px">${t ? '<a class="row" href="#edit"><span><b>답변 고치기</b>바꾸고 싶은 답만 고쳐요</span></a>' : ''}<button class="row" data-a="start"><span><b>${t ? '다시 진단하기' : '테스트 시작하기'}</b>처음부터 답해요</span></button><button class="row" data-a="askclear"><span><b>내 정보 지우기</b>답변, 결과, 표시한 옷을 모두 지워요</span></button></div></div></div>
${t ? '<div class="bar"><a class="btn" href="#situation">상황별 코디 보기</a></div>' : ''}`;
  },
  edit() {
    const ex = needsExtra(st.ans), txt = q => { const a = st.ans[q.id]; if (q.kind === 'height') return a > 0 ? a + 'cm' : '건너뛰었어요'; if (q.kind === 'multi') return (a || []).map(k => CONCERNS[k][0]).join(', ') || '아직 답하지 않았어요'; return a === '?' ? '잘 모르겠어요' : a ? q.o.find(o => o[0] === a)[1] : '아직 답하지 않았어요'; };
    return `${tape(10)}${nav()}<div class="in stack" style="padding-top:8px;padding-bottom:32px"><div><h1 tabindex="-1">답변 고치기</h1><p style="margin-top:8px">고치면 결과도 바로 다시 계산해요.</p></div><div class="rows">${Q.filter(q => !q.extra || ex).map(q => `<button class="row" data-a="editq" data-v="${Q.indexOf(q) + 1}"><span>${q.t}<b>${txt(q)}</b></span></button>`).join('')}</div></div>`;
  },
  more() {
    const w = st.want;
    const b = (k, t, d, p) => `<div class="box stack" style="gap:10px;padding:18px"><div><h2 style="font-size:20px">${t}</h2><p style="margin-top:4px">${d}</p></div><ul class="why small">${p.map(x => `<li>${x}</li>`).join('')}</ul><button class="btn line" data-a="want" data-v="${k}" aria-pressed="${w.includes(k)}">${w.includes(k) ? '의견 고마워요' : '생기면 써볼래요'}</button></div>`;
    return `${tape(10)}${nav()}<div class="in stack" style="padding-top:8px;padding-bottom:32px"><div><h1 tabindex="-1">더 정확하게 보기</h1><p style="margin-top:8px">아직 준비하고 있는 기능이에요. 필요한지 알려주시면 먼저 만들게요.</p></div>${b('size', '치수 추가', '어깨, 가슴, 허리, 골반 둘레로 실루엣을 더 정확하게 확인해요.', ['재는 방법을 그림으로 알려드려요', '이 기기에만 저장해요'])}${b('photo', '사진 추가', '옷을 입은 전신 사진으로 설문 결과를 보완해요.', ['분석이 끝나면 바로 지워요', '사진이 없어도 모든 코디를 볼 수 있어요'])}</div>`;
  }
};
const sitThumb = (t, k) => { const a = sitLooks(t, k); return img((a.find(l => l.id !== TYPES[t].hero) || a[0] || { id: TYPES[t].hero }).id); };
const ageChips = () => `<div class="grid4" role="group" aria-label="나이대">${Object.entries(AGES).map(([k, n]) => `<button class="chip" data-a="age" data-v="${k}" aria-pressed="${st.age === k}">${n}</button>`).join('')}</div>`;
const goodbad = t => `<dl class="tips"><div><dt>잘 맞는 선</dt><dd>${TYPES[t].good}</dd></div><div><dt>아쉬운 선</dt><dd>${TYPES[t].avoid}</dd></div></dl>`;
const uses = (t, id) => Object.values(LOOK).filter(l => l.type === t && l.sit && l.items.some(i => okey(i) === okey(id))).length;

function typePage(t, mine) {
  const T = TYPES[t], l = getLook(T.hero), r = st.result || {}, [title, cls] = mine ? typeTitle() : [`${T.name} 타입`, ''], auto = mine && !st.override && r.reasons && r.reasons.length;
  const others = Object.keys(TYPES).filter(x => x !== t).sort((a, b) => (b === r.second) - (a === r.second));
  return `${tape(10)}${nav()}<div class="in type" style="padding-top:4px;padding-bottom:20px"><p>${mine ? '내 체형은' : '다른 타입 둘러보기'}</p><h1 tabindex="-1" class="${cls}">${title}</h1><p style="margin-top:8px">${T.short}.</p>${mine && SILS[r.silhouette] ? `<p style="margin-top:10px"><span class="tag">실루엣은 ${SILS[r.silhouette][0]}</span></p>` : ''}</div>
${photo(l)}${credit}
<div class="in stack" style="padding-top:20px;padding-bottom:28px"><h2>${T.lead}</h2>
<div class="stack" style="gap:12px">${l.items.map(i => itemRow(i)).join('')}</div>
${T.fits.every(f => getLook(f[0])) ? `<div><h2 style="font-size:20px;margin-bottom:10px">핏을 비교해 보세요</h2><div class="fits">${T.fits.map(([id, why], i) => `<figure class="${i ? 'no' : ''}"><img src="${img(id)}" alt="${getLook(id).items.map(x => ITEMS[x].color + ' ' + ITEMS[x].name).join(', ')} 차림" loading="lazy"><figcaption><b>${i ? '아쉬운 핏' : '잘 맞는 핏'}</b>${why}</figcaption></figure>`).join('')}</div></div>` : ''}
${auto ? `<div><h2 style="font-size:20px;margin-bottom:8px">이렇게 답해주셨어요</h2><ul class="why">${r.reasons.map(q => `<li>${Q.find(x => x.id === q).r[t]}</li>`).join('')}</ul></div>` : mine ? `<p>${T.intro}</p>` : `<p>${T.intro}</p><button class="btn line" data-a="settype" data-v="${t}">이 타입이 나와 더 비슷해요</button>`}
${mine ? `<a class="txt full" href="#share-${t}">내 결과 카드 공유하기</a>` : ''}
<div><h2 style="font-size:20px">다른 타입 코디도 보기</h2><p class="small" style="margin:4px 0 10px">결과가 나와 다르게 느껴지면 다른 타입도 확인해 보세요.</p><div class="rows">${others.map(x => `<a class="row" href="#${x === myType() ? 'result' : 'type-' + x}">${thumb(img(TYPES[x].hero))}<span><b>${TYPES[x].name}${x === myType() ? ' (내 타입)' : mine && x === r.second ? ' (두 번째로 가까워요)' : ''}</b>${TYPES[x].short}</span></a>`).join('')}${mine ? '<a class="row" href="#more"><span><b>더 정확하게 보기</b>치수나 사진을 더하는 기능을 준비하고 있어요</span></a>' : ''}</div></div>
<p class="tiny">스타일 참고용이며 과학적·의학적 진단이 아니에요. 결과는 이 기기에만 저장돼요. 임신 등으로 체형이 변하는 중이라면 결과가 다를 수 있어요.</p></div>
<div class="bar"><button class="btn" data-a="tosit" data-v="${t}">상황별 코디 보기</button></div>`;
}

/* ---------- 공유 ---------- */
function shareInfo(key) {
  if (TYPES[key]) return { key, type: key, look: getLook(TYPES[key].hero), label: `${TYPES[key].name} 타입`, title: TYPES[key].nick };
  const l = getLook(key); return l && { key, type: l.type, look: l, label: `${TYPES[l.type].name} × ${l.label}`, title: l.title };
}
const card = c => `<div class="sharecard">${photo(c.look, 3)}<div class="t"><p class="wine">${c.label}</p><h1 tabindex="-1">${c.title}</h1><p style="margin-top:4px"><strong>잘 맞는 선</strong> ${TYPES[c.type].good}<br><strong>아쉬운 선</strong> ${TYPES[c.type].avoid}</p><p class="tiny">스타일 참고용 사진</p></div></div>`;
const linkOf = key => location.href.split(/[?#]/)[0] + '#friend-' + key;
async function copy(text, ok) {
  let done = false;
  try { await navigator.clipboard.writeText(text); done = true; } catch {
    const a = document.createElement('textarea'); a.value = text; a.style.cssText = 'position:fixed;opacity:0'; document.body.append(a); a.select(); try { done = document.execCommand('copy'); } catch { /* 아래에서 직접 복사를 안내한다 */ } a.remove();
  }
  if (done) toast(ok); else open(`<h2>길게 눌러 복사해 주세요</h2><p class="box" style="overflow-wrap:anywhere;user-select:all;-webkit-user-select:all"></p><button class="btn" data-a="close">닫기</button>`, d => { d.querySelector('.box').textContent = text; });
}
async function saveImage(key) {
  const c = shareInfo(key), P = document.querySelector('.sharecard .photo img');
  try {
    await document.fonts.ready; if (!P.naturalWidth) throw 0;
    const W = 1080, S = W / 342, cv = document.createElement('canvas'), x = cv.getContext('2d'); cv.width = W; cv.height = Math.round(610 * S); x.scale(S, S);
    x.fillStyle = '#fff'; x.fillRect(0, 0, 342, 610); x.save(); x.beginPath(); x.rect(0, 0, 342, 440); x.clip(); x.drawImage(P, 0, 0, 342, 491); x.scale(342 / 390, 342 / 390);
    document.querySelectorAll('.sharecard .photo svg path').forEach(p => { x.strokeStyle = p.getAttribute('stroke'); x.lineWidth = p.getAttribute('stroke-width'); x.lineCap = 'round'; x.stroke(new Path2D(p.getAttribute('d'))); }); x.restore();
    const box = P.parentNode, k = 342 / box.clientWidth;
    document.querySelectorAll('.sharecard .memo').forEach(m => { const w = m.offsetWidth * k, h = m.offsetHeight * k; x.save(); x.translate(m.offsetLeft * k + w / 2, m.offsetTop * k + h / 2); x.rotate(parseFloat(m.style.rotate) * Math.PI / 180); x.shadowColor = 'rgba(63,12,34,.25)'; x.shadowBlur = 12; x.shadowOffsetY = 5; x.fillStyle = '#fff'; x.fillRect(-w / 2, -h / 2, w, h); x.shadowColor = 'transparent'; x.fillStyle = '#3f0c22'; x.font = `${parseFloat(getComputedStyle(m).fontSize) * k}px 'Nanum Pen Script'`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(m.textContent, 0, 1); x.restore(); });
    const T = (t, y, f, col = '#3f0c22') => { x.fillStyle = col; x.font = `${f} 'IBM Plex Sans KR', sans-serif`; x.fillText(t, 20, y); };
    T(c.label, 470, '500 16px', '#7b1c3e'); let fs = 28; x.font = `700 ${fs}px 'IBM Plex Sans KR'`; while (x.measureText(c.title).width > 302) x.font = `700 ${--fs}px 'IBM Plex Sans KR'`; T(c.title, 504, `700 ${fs}px`);
    T('잘 맞는 선', 538, '700 15px'); T('아쉬운 선', 562, '700 15px'); x.font = "400 15px 'IBM Plex Sans KR', sans-serif"; x.fillText(TYPES[c.type].good, 96, 538); x.fillText(TYPES[c.type].avoid, 96, 562); T('스타일 참고용 사진', 590, '400 12px');
    const url = cv.toDataURL('image/png');
    open(`<h2>이미지를 길게 눌러 저장하세요</h2><img alt="${c.label}, ${c.title} 공유 카드" src="${url}" style="width:100%;max-height:58vh;object-fit:contain;background:var(--tape)"><a class="btn" download="codi-card.png" href="${url}">파일로 저장</a><button class="txt full" data-a="close">닫기</button>`);
  } catch { open('<h2>이미지를 만들지 못했어요</h2><p>지금 연 방식에서는 브라우저가 이미지 저장을 막고 있어요. 화면을 캡처하거나 링크를 복사해 주세요.</p><button class="btn" data-a="close">확인</button>'); }
}

/* ---------- 공통 동작 ---------- */
let tt; const toast = m => { const e = $('#toast'); e.textContent = m; e.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => e.classList.remove('on'), 2400); };
const open = (h, fn) => { dlg.innerHTML = `<div class="stack">${h}</div>`; if (fn) fn(dlg); if (!dlg.open) dlg.showModal(); };
let lock = 0; const go = (h, rep) => { if (rep) { history.replaceState(null, '', '#' + h); render(); } else if (location.hash === '#' + h) render(); else location.hash = h; };
const NEED = ['result', 'type', 'situation', 'looks', 'style', 'edit', 'more'];
function render(keep) {
  let [name, ...p] = (location.hash.slice(1) || 'home').split('-');
  if (!Object.hasOwn(V, name)) name = 'home';
  if (NEED.includes(name) && !myType() && !(name === 'edit' && st.result)) { name = 'home'; history.replaceState(null, '', '#home'); }
  if (name === 'choose' && !st.result) name = 'home';
  if (name === 'extra' && !needsExtra(st.ans)) name = 'home';
  if (name === 'survey') { // 앞 질문에 답하지 않고 주소로 건너뛴 경우 멈춘 곳으로 보낸다
    const n = +p[0] || 1, first = Q.findIndex(q => !answered(q)); if (first >= 0 && n - 1 > first) { p = [first + 1]; history.replaceState(null, '', '#survey-' + p[0]); }
  } else if (st.edit) { st.edit = false; save(); }
  const y = scrollY; app.className = (name === 'share' ? 'yellow ' : '') + (keep ? 'still' : '');
  const act = keep && document.activeElement && document.activeElement.dataset ? { ...document.activeElement.dataset } : null;
  app.innerHTML = `<div class="page" style="display:flex;flex-direction:column;flex:1">${V[name](...p)}</div>`;
  app.querySelectorAll('.photo img').forEach(watch);
  if (keep) { scrollTo(0, y); if (act && act.a) { const e = [...app.querySelectorAll(`[data-a="${act.a}"]`)].find(b => b.dataset.v === act.v && b.dataset.id === act.id); if (e) e.focus({ preventScroll: true }); } }
  else { if (!render.hold) scrollTo(0, 0); const h = app.querySelector('h1'); if (h && render.n) h.focus({ preventScroll: true }); if (h) document.title = h.textContent + ' | 체형 타입 테스트'; }
  app.querySelectorAll('.tabs [aria-current]').forEach(e => { e.parentNode.scrollLeft = e.offsetLeft - e.parentNode.offsetWidth / 2 + e.offsetWidth / 2; });
  render.hold = false; render.n = 1;
  if (name === 'looks') ev('looks');
  if (name === 'style') ev('styles');
}
function watch(im) {
  const box = im.parentNode, ok = () => box.classList.remove('wait');
  const bad = () => { if (box.querySelector('.retry')) return; const d = document.createElement('div'); d.className = 'retry'; d.innerHTML = '<p>사진을 불러오지 못했어요</p><button class="btn line" data-a="retry">다시 불러오기</button>'; box.append(d); };
  im.addEventListener('load', ok); im.addEventListener('error', bad);
  if (im.complete) im.naturalWidth ? ok() : bad();
}
function heightSubmit() {
  const raw = $('#height').value, c = checkHeight(raw), e = $('#herr');
  if (c.r === 'ok') { st.ans.Q1 = c.v; save(); return nextStep(0); }
  if (c.r === 'ask') { pendingHeight = c.v; e.innerHTML = `<div class="box stack" style="gap:10px"><p><strong>${c.v}cm가 맞나요?</strong></p><div class="two"><button type="button" class="btn line" data-a="hok">네, 맞아요</button><button type="button" class="btn line" data-a="hno">다시 입력</button></div></div>`; return; }
  e.innerHTML = '<p class="err">센티미터로 적어주세요. 예를 들어 160처럼 적거나, 건너뛰어도 괜찮아요.</p>'; $('#height').focus();
}
const A = {
  back() { if (history.length > 1 && render.n) history.back(); else go('home'); },
  start(d) {
    if (myType() && location.hash.startsWith('#friend') && !d.ok) return open('<h2>이 기기에 이전 결과가 있어요</h2><p>새로 진단하면 이전 결과는 사라져요.</p><a class="btn" href="#result">내 결과 보기</a><button class="txt full" data-a="start" data-ok="1">새로 진단하기</button>');
    st = fresh(); st.run = newRun(); ev('start'); go('survey-1');
  },
  resume() { const i = BASE.findIndex(q => !answered(q)); go(i >= 0 ? 'survey-' + (i + 1) : 'extra'); },
  pick(d) { const i = qi(); st.ans[Q[i].id] = d.v; save(); render(true); },
  multi(d) { let v = st.ans.Q10 || []; if (d.v === 'none') v = v.includes('none') ? [] : ['none']; else { v = v.filter(x => x !== 'none'); if (v.includes(d.v)) v = v.filter(x => x !== d.v); else if (v.length >= 3) return toast('3개까지 고를 수 있어요. 하나를 먼저 해제해 주세요.'); else v = [...v, d.v]; } st.ans.Q10 = v; save(); render(true); },
  next() { const i = qi(); if (!answered(Q[i])) return toast('가장 가까운 것을 하나 골라주세요'); nextStep(i); },
  height: heightSubmit,
  hok() { st.ans.Q1 = pendingHeight; save(); nextStep(0); }, hno() { $('#herr').innerHTML = ''; $('#height').focus(); $('#height').select(); },
  skip() { st.ans.Q1 = 0; save(); nextStep(0); },
  editq(d) { go('survey-' + d.v); st.edit = true; save(); },
  settype(d) { st.override = d.v; st.view = null; save(); toast(`${TYPES[d.v].name} 타입으로 보여드릴게요`); go('result'); },
  tosit(d) { st.view = d.v === myType() ? null : d.v; save(); go('situation'); },
  mine() { st.view = null; save(); render(); },
  sit(d) { st.sit = d.v; save(); render(true); },
  age(d) { st.age = st.age === d.v ? null : d.v; save(); render(true); },
  looks() { if (!st.sit) return toast('이번 주에 필요한 옷을 먼저 골라주세요'); go('looks-' + st.sit); },
  own(d) { const k = okey(d.id), o = st.own[k]; if (!/-\d$/.test(location.hash)) history.replaceState(null, '', `#looks-${d.l.split('-')[1]}-${d.l.split('-')[2]}`); if (o && o.v === d.v) delete st.own[k]; else st.own[k] = { v: d.v, from: d.l }; save(); render(true); },
  fb(d) { const was = st.fb[d.id]; st.fb[d.id] = was === d.v ? null : d.v; save(); ev('feedback', d.id, st.fb[d.id] || ''); if (st.fb[d.id]) toast(d.v === 'good' ? '내 코디에 담아뒀어요' : '알려주셔서 고마워요'); render(true); },
  try(d) { st.tried[d.id] = !st.tried[d.id]; save(); ev('try', d.id, st.tried[d.id] ? 'yes' : ''); toast(st.tried[d.id] ? '내 코디에 담았어요. 입기 전에 다시 꺼내 보세요.' : '입어볼 코디에서 뺐어요'); render(true); },
  want(d) { st.want = st.want.includes(d.v) ? st.want.filter(x => x !== d.v) : [...st.want, d.v]; ev('want', d.v, st.want.includes(d.v) ? 'yes' : ''); render(true); },
  open(d) { const [t, g, k] = d.id.split('-'); st.view = t === myType() ? null : t; save(); go(g === 'style' ? 'style-' + k : `looks-${g}-${k}`); },
  copy(d) { copy(d.v, '검색어를 복사했어요'); },
  async share(d) {
    ev('share'); const c = shareInfo(d.id);
    if (navigator.share) { try { await navigator.share({ title: '체형 타입 테스트', text: `${c.label}, ${c.title}`, url: linkOf(d.id) }); return; } catch (e) { if (e.name === 'AbortError') return; } }
    copy(linkOf(d.id), '링크를 복사했어요. 친구에게 붙여넣어 주세요.');
  },
  link(d) { ev('share'); copy(linkOf(d.id), '링크를 복사했어요'); },
  saveimg(d) { ev('share'); return saveImage(d.id); },
  retry(d, b) { const box = b.closest('.photo'), im = box.querySelector('img'); b.closest('.retry').remove(); im.src = im.src.split('?')[0] + '?r=' + Date.now(); },
  close() { dlg.close(); },
  reload() { location.reload(); },
  askclear() { open('<h2>내 정보를 지울까요?</h2><p>답변과 결과, 표시한 옷, 담아둔 코디가 모두 사라지고 되돌릴 수 없어요.</p><button class="btn" data-a="clear">모두 지우기</button><button class="txt full" data-a="close">그대로 두기</button>'); },
  clear() { dlg.close(); API.forget(); st = fresh(); save(); toast('모두 지웠어요'); go('home'); }
};
const qi = () => (+location.hash.split('-')[1] || 1) - 1;
/* 화면을 옮기는 동작은 짧은 시간에 여러 번 눌러도 한 번만 처리한다 */
const ONCE = ['back', 'start', 'resume', 'next', 'height', 'hok', 'skip', 'settype', 'tosit', 'looks', 'open', 'editq', 'share', 'saveimg', 'clear'];
document.addEventListener('click', e => {
  const b = e.target.closest('[data-a]'), r = e.target.closest('a[data-r]');
  if (r) { e.preventDefault(); const h = r.getAttribute('href'); render.hold = r.closest('.three') !== null; if (SITS[h.split('-')[1]]) { st.sit = h.split('-')[1]; save(); } go(h.slice(1), true); return; }
  if (!b) return;
  const n = b.dataset.a; if (ONCE.includes(n)) { if (Date.now() < lock) return; lock = Date.now() + 350; }
  A[n](b.dataset, b);
});
document.addEventListener('submit', e => { e.preventDefault(); if (e.target.dataset.f === 'height') heightSubmit(); });
addEventListener('hashchange', () => { if (dlg.open) dlg.close(); if (ready) render(); });
addEventListener('online', () => API.flush());
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
/* ---------- 시작 ---------- */
let ready = false;
const notice = (h, p, extra = '') => { app.innerHTML = `<div class="page" style="display:flex;flex-direction:column;flex:1">${tape(10)}<div class="in stack" style="padding-top:32px"><h1>${h}</h1><p>${p}</p>${extra}</div></div>`; };
async function boot() {
  if (API.problem === 'secret') return notice('비밀 키가 들어 있어요', 'js/config.js에 secret 또는 service_role 키가 있어요. 이 키는 모든 데이터를 바꿀 수 있으니 배포하지 말고, publishable 키로 바꿔주세요. 이미 올렸다면 Supabase에서 키를 새로 발급하세요.');
  if (API.problem) return notice('연결 정보가 필요해요', 'js/config.js에 Supabase 주소와 publishable 키를 넣으면 시작돼요. 자세한 순서는 README.md에 있어요.');
  try { useContent(await API.content()); } catch (e) { console.error(e); return notice('코디를 불러오지 못했어요', '인터넷 연결을 확인하고 다시 시도해 주세요. 답변은 이 기기에 그대로 남아 있어요.', '<button class="btn" data-a="reload">다시 불러오기</button>'); }
  ready = true; render(); API.flush();
}
boot();
})();
