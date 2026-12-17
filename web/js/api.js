/* Supabase와 주고받는 일은 모두 여기서 한다. */
const API = (() => {
  const CACHE = 'codi-content', QUEUE = 'codi-queue';
  const load = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
  const keep = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* 저장이 막혀도 화면은 동작한다 */ } };
  const role = () => { try { return JSON.parse(atob(SUPABASE_KEY.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).role; } catch { return ''; } };
  const problem = !SUPABASE_URL || !SUPABASE_KEY ? 'empty' : SUPABASE_KEY.startsWith('sb_secret_') || role() === 'service_role' ? 'secret' : '';
  const rpc = async (name, body, opt = {}) => {
    const stop = new AbortController(), t = setTimeout(() => stop.abort(), 12000);
    try {
      const r = await fetch(`${SUPABASE_URL.trim().replace(/(\/rest\/v1)?\/*$/, '')}/rest/v1/rpc/${name}`, { method: 'POST', headers: { apikey: SUPABASE_KEY.trim(), 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: stop.signal, ...opt });
      if (!r.ok) throw Object.assign(new Error(`${name} ${r.status}`), { status: r.status });
      return r.status === 204 ? null : await r.json().catch(() => null);
    } finally { clearTimeout(t); }
  };
  /* 콘텐츠: 저장해 둔 것이 있으면 바로 쓰고, 새 내용은 뒤에서 받아 다음 방문에 쓴다. */
  async function content() {
    const fetchNew = async () => { const c = await rpc('content', {}); if (!c || !c.types || !c.looks) throw new Error('empty content'); keep(CACHE, { url: SUPABASE_URL, c }); return c; };
    const old = load(CACHE);
    if (old && old.url === SUPABASE_URL && old.c) { fetchNew().catch(() => {}); return old.c; }
    return fetchNew();
  }
  /* 익명 기록: 보내지 못하면 기기에 두었다가 다시 보낸다. 서버가 거절한 기록은 버린다. */
  let busy = false;
  async function flush() {
    if (busy || problem) return; busy = true;
    try {
      for (let q = load(QUEUE) || []; q.length; q = load(QUEUE) || []) {
        try { await rpc('log_event', q[0], { keepalive: true }); } catch (e) { if (!(e.status >= 400 && e.status < 500) || e.status === 429 || e.status === 408) return; }
        keep(QUEUE, (load(QUEUE) || []).slice(1));
      }
    } finally { busy = false; }
  }
  function log(run, name, target = '', value = '') { keep(QUEUE, (load(QUEUE) || []).concat({ p_run: run, p_name: name, p_target: target, p_value: value }).slice(-60)); flush(); }
  return { problem, content, log, flush, forget: () => keep(QUEUE, []) };
})();
