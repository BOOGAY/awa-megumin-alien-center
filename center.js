(function initAWAExtension() {
  if (window.self !== window.top && !location.pathname.includes('/control-center') && !location.pathname.includes('/community-giveaways') && !location.pathname.includes('/ucf/show')) return;
  function injectScript(fileName) {
    const s = document.createElement('script');
    s.src = chrome.runtime.getURL(fileName);
    s.onload = () => s.remove();
    (document.head || document.documentElement).appendChild(s);}
  injectScript('var.js');
  const collected = { giveawayKeys: [], user_username: '' };
  window.addEventListener('message', (ev) => {
    const msg = ev.data;
    if (!msg || msg.type !== 'AWA_IFRAME_BRIDGE') return;
    const g = msg.detail || {};
    if (Array.isArray(g.giveawayKeys) && g.giveawayKeys.length) collected.giveawayKeys = g.giveawayKeys;
    collected.user_username = g.user_username || collected.user_username;
    window.giveawayKeys = collected.giveawayKeys;
    window.user_username = collected.user_username;});
  let sharedStorageCache = {};
  async function syncCrossSubdomainStorage() {
    if (typeof chrome === 'undefined' || !chrome.storage) return;
    try {
      const data = await new Promise(res => chrome.storage.local.get('awa_shared_storage', res));
      sharedStorageCache = data.awa_shared_storage || {};
      for (const [key, value] of Object.entries(sharedStorageCache)) {
        if (localStorage.getItem(key) !== value) {localStorage.setItem(key, value);}}
      const originalSetItem = Storage.prototype.setItem;
      Storage.prototype.setItem = function(key, value) {
        originalSetItem.call(this, key, value);
        if (this === localStorage) {
          sharedStorageCache[key] = value;
          chrome.storage.local.set({ awa_shared_storage: sharedStorageCache });}};
      const originalRemoveItem = Storage.prototype.removeItem;
      Storage.prototype.removeItem = function(key) {
        originalRemoveItem.call(this, key);
        if (this === localStorage && sharedStorageCache.hasOwnProperty(key)) {
          delete sharedStorageCache[key];
          chrome.storage.local.set({ awa_shared_storage: sharedStorageCache });}};
    } catch (e) {console.warn("Bakuretsu｜Drain Touch Funnel failed", e);}}
  document.addEventListener('AWA_GLOBALS_READY', async (e) => {
    const g = e.detail || {};
    Object.assign(collected, g);
    window.arp_tier = g.arp_tier;
    window.arp_balance = g.arp_balance;
    window.arp_lifetime = g.arp_lifetime;
    window.has_epsilon_rewards = g.has_epsilon_rewards;
    window.epsilon_balance = g.epsilon_balance;
    window.bonusCalendarArp = g.bonusCalendarArp;
    window.artifactLangDiscount = g.artifactLangDiscount;
    window.fragment_balance = g.fragment_balance;
    window.arpMultiplier = g.arpMultiplier;
    window.monthly_logins = g.monthly_logins;
    window.consecutive_logins = g.consecutive_logins;
    window.giveawayKeys = g.giveawayKeys;
    window.user_username = g.user_username;
    window.user_is_logged_in = !!g.user_is_logged_in;
    await syncCrossSubdomainStorage();
    startMeguminCenter();});})();
async function startMeguminCenter() {
  if (window.self !== window.top) return;
  'use strict';
  let currentLang = localStorage.getItem('awa-opt-language') || 'English';
  const amcCN = (zh, fallback) => currentLang === '简体中文' ? zh : fallback;
  function t(key, vars = {}) {
    let str = translations[currentLang]?.[key] || translations.English?.[key] || key;
    for (const [k, v] of Object.entries(vars)) { str = str.replace(new RegExp(`{${k}}`, 'g'), v); }
    return str;}
  const megRoot = document.getElementById('amc-root') || (() => {
    const r = document.createElement('div');
    r.id = 'amc-root';
    document.body.appendChild(r);
    return r;})();
  const toRoot = (el) => { megRoot.appendChild(el); return el; };
  const noEmo = (s) => String(s ?? '').replace(/^(?:[\p{Extended_Pictographic}\uFE0F\u200D]|\s)+/u, '');
  const plain = (s) => noEmo(s).replace(/^[¡¿]/u, '').replace(/[!！\s]+$/u, '').trim();
  const stTag = (kind, label) => `<span class="amc-status amc-status--${kind}">${label}</span>`;
  function rwd(text) {
    const m = String(text ?? '').match(/^\s*(\d+)\s*(?:\+\s*(\d+))?\s*ARP\s*$/i);
    if (!m) return text ?? '';
    const bonus = m[2] && +m[2] > 0 ? `<span class="amc-bonus">+${m[2]}</span>` : '';
    return `<span class="amc-reward"><b>${m[1]}</b>${bonus}</span>`;}
  function gauge(got, cap, unit = 'ARP') {
    const pct = cap > 0 ? Math.min(100, Math.round((got / cap) * 100)) : 0;
    const done = cap > 0 && got >= cap ? ' data-state="done"' : '';
    return `<div class="amc-gauge"><b class="amc-gauge-value">${got}</b><span class="amc-gauge-unit">/${cap} ${unit}</span>` +
      `<div class="amc-meter"${done}><div class="amc-meter-bar"><span style="--amc-pct:${pct}%"></span></div></div></div>`;}
  function marks(html) {
    return String(html ?? '')
      .replace(/🌟\s*/gu, '<i class="amc-mark amc-mark--star"></i>')
      .replace(/💸\s*/gu, '<i class="amc-mark amc-mark--deal"></i>')
      .replace(/🔻\s*/gu, '')
      .replace(/🎮\s*/gu, '<i class="amc-mark amc-mark--steam"></i>')
      .replace(/🧧\s*/gu, '<i class="amc-mark amc-mark--pack"></i>')
      .replace(/🎁\s*/gu, '<i class="amc-mark amc-mark--gift"></i>');}
  function skin(html) {
    return String(html ?? '')
      .replace(/(<summary>|<div class="section-title">)\s*(?:[\p{Extended_Pictographic}\uFE0F\u200D]\s*)+/gu, '$1')
      .replace(/🔻\s*/gu, '<i class="amc-bullet"></i>')
      .replace(/[\u3000\s]*🔸\s*/gu, '<i class="amc-bullet amc-bullet--sub"></i>')
      .replace(/\s*➡️\s*/gu, '<span class="amc-arrow">→</span>');}
  const tmrHtml = (prefix, cls = '', attrs = '') => `<div class="gv-timer-container ${cls}"${attrs}>` +
    ['d', 'h', 'm', 's'].map((k, i) => `<div class="gv-timer-box"><div class="gv-timer-value" id="${prefix}-${k}">--</div>` +
      `<div class="gv-timer-label">${t(['daysShortCaps', 'hrsShortCaps', 'minShortCaps', 'secShortCaps'][i]).charAt(0).toLowerCase()}</div></div>`).join('') +
    `<span class="amc-hero-status">${plain(t('open'))}</span></div>`;
  function gaKind(icon) {
    const type = icon === '💸' ? 'auction' : icon === '🎟️' ? 'sweepstakes' : '';
    return `<span class="ga-type-icon amc-kind" data-type="${type}">${type ? t(type === 'auction' ? 'gaAuction' : 'gaSweep') : ''}</span>`;}
  const GA_ST = {
    '🔑': ['key', 'open', 'gaKey'], '✅': ['available', 'warn', 'stAvail'], '❌': ['missed', 'ended', 'gaMissed'],
    '⌛': ['checking', 'neutral', 'gaChecking'], '❓': ['unknown', 'neutral', 'gaUnknown']};
  function gaTag(icon, state) {
    let [key, kind, label] = GA_ST[icon] || GA_ST['❓'];
    if (icon === '✅' && state === 'claimed') { key = 'entered'; kind = 'open'; label = 'gaEntered'; }
    return { key, html: stTag(kind, t(label)) };}
  function gaCell(cell, icon, state) {
    const r = gaTag(icon, state);
    cell.dataset.state = r.key;
    cell.innerHTML = r.html;
    cell.closest('tr')?.setAttribute('data-state', r.key);}
  const TABS = [
    { id: 'artifacts', key: 'artifacts', icon: 'fa-gem', group: 'daily', link: '/user-artifacts-room' },
    { id: 'arpDetails', key: 'details', icon: 'fa-list-check', group: 'daily', link: '/control-center' },
    { id: 'arpLog', key: 'arpLog', icon: 'fa-coins', group: 'daily', link: '/account/arp-log' },
    { id: 'gameVault', key: 'gameVault', icon: 'fa-vault', group: 'shop', link: '/marketplace/game-vault' },
    { id: 'marketplace', key: 'marketplace', icon: 'fa-store', group: 'shop', link: '/marketplace/' },
    { id: 'battlePass', key: 'battlePass', icon: 'fa-shield-halved', group: 'shop', link: null },
    { id: 'communityGA', key: 'communityGA', icon: 'fa-hand-holding-heart', group: 'giveaways', link: '/community-giveaways' },
    { id: 'giveaways', key: 'GA', icon: 'fa-gift', group: 'giveaways', link: null },
    { id: 'achievements', key: 'achievements', icon: 'fa-trophy', group: 'profile', link: null },
    { id: 'info', key: 'info', icon: 'fa-circle-info', group: 'profile', link: null }];
  const HUD = {
    quests: { key: 'hudQuests', go: 'arpDetails' }, site: { key: 'hudSite', go: 'arpDetails' },
    twitch: { key: 'hudTwitch', go: 'arpDetails' }, steam: { key: 'hudSteam', go: 'arpDetails' },
    gv: { key: 'hudGV', go: 'gameVault' }, artifact: { key: 'hudArt', go: 'artifacts' },
    bp: { key: 'hudBP', go: 'battlePass' }};
  const HUD_KEY = 'amc-hud-daily';
  function twBonus() { return artifactsBonus.twitch || +localStorage.getItem('awa-art-twitch') || 0; }
  const hudBtn = (id) => `<button type="button" class="amc-hud-badge" data-hud="${id}" data-goto="${HUD[id].go}" data-state="empty">` +
    `<span class="amc-hud-label">${t(HUD[id].key)}</span><span class="amc-hud-value">—</span></button>`;
  function hudSave(patch) {
    let d = {};
    try { d = JSON.parse(localStorage.getItem(HUD_KEY) || '{}'); } catch (e) {}
    const ts = Date.now();
    Object.entries(patch).forEach(([k, v]) => { d[k] = { v, ts }; });
    localStorage.setItem(HUD_KEY, JSON.stringify(d));}
  let artifactsBonus = { discord: 0, steam: 0, twitch: 0, timesite: 0, playtime: 0 };
  const SET_KEY = 'amc-art-set';
  function perkAdd(b, x) {
    let m;
    if ((m = x.match(/additional\s+(\d+)\s*ARP\b(?=.*Discord)/i))) b.discord += +m[1];
    if (/Steam quest completions/i.test(x) && (m = x.match(/(\d+)\s*ARP/i))) b.steam += +m[1];
    if ((m = x.match(/Twitch quests by\s*(\d+)/i))) b.twitch += +m[1];
    if ((m = x.match(/Time on Site ARP limit by\s*(\d+)/i))) b.timesite += +m[1];
    if ((m = x.match(/community events by\s*(\d+)%/i))) b.playtime += +m[1];
    if ((m = x.match(/(\d+)\s+(?:additional\s+)?ARP\s+for each daily calendar/i))) b.cal += +m[1];
    if ((m = x.match(/Marketplace\D{0,25}?(\d+)%/i))) b.disc += +m[1];
    if ((m = x.match(/all ARP earned\D{0,25}?(\d+)%/i))) b.all += +m[1];
    return b;}
  function setFx() { try { return JSON.parse(localStorage.getItem(SET_KEY)) || {}; } catch (e) { return {}; } }
  function withSet(k, g) {
    const f = setFx(), c = (f.c || {})[k] || 0, sv = (f.s || {})[k] || 0;
    return sv && g < c + sv - .05 ? g + sv : g;}
  function calB() { return withSet('cal', +window.bonusCalendarArp || 0); }
  function allPct() { return withSet('all', Math.round(((+window.arpMultiplier || 1) - 1) * 1000) / 10); }
  function arpMul() { return 1 + allPct() / 100; }
  function discPct() { return Math.min(100, withSet('disc', Math.round((1 - (+window.artifactLangDiscount || 1)) * 1000) / 10)); }
  let equippedArtifacts = [];
  let currentTab = sessionStorage.getItem('awa-current-tab') || 'artifacts';
  let cachedReminders = null;
  let cacheDate = null;
  const ONE_DAY = 24 * 60 * 60 * 1000;
  const TWO_DAY = ONE_DAY * 2;
  const GH_EVENT = 'https://raw.githubusercontent.com/MeguminShiro/awa-megumin-alien-center/main/event.json';
  const GH_TTL = 60 * 60 * 1000;
  const GH_ARTS = 'https://raw.githubusercontent.com/MeguminShiro/awa-megumin-alien-center/main/artifacts.json';
  let artDb = artDbBuild((() => { try { return JSON.parse(localStorage.getItem('amc-art-db')); } catch (e) { return null; } })());
  function nkey(s) { return String(s || '').toLowerCase().replace(/[`’‘´]/g, "'").replace(/\s+/g, ' ').trim(); }
  function artDbBuild(j) {
    const by = {};
    (j?.families || []).forEach(f => (f.tiers || []).forEach(([r, n, v]) => { by[nkey(n)] = { r, n, f: f.name, k: f.effect, v }; }));
    return { by, sets: j?.sets || [] };}
  async function loadArtDb() {
    const now = Date.now();
    if (Object.keys(artDb.by).length && now - (+localStorage.getItem('amc-art-db_ts') || 0) < GH_TTL) return false;
    try {
      const r = await fetch(GH_ARTS + '?_=' + now, { cache: 'no-store' });
      if (!r.ok) throw new Error(r.status);
      const j = await r.json();
      localStorage.setItem('amc-art-db', JSON.stringify(j));
      localStorage.setItem('amc-art-db_ts', String(now));
      artDb = artDbBuild(j);
      return true;
    } catch (e) { return false; }}
  const GH_VERSION = 'https://raw.githubusercontent.com/MeguminShiro/awa-megumin-alien-center/main/ver.json';
  let CURRENT_VERSION = 'unknown';
  try {
    CURRENT_VERSION = (chrome?.runtime?.getManifest?.() || browser?.runtime?.getManifest?.() || { version: 'unknown' }).version;
  } catch (e) {
    console.warn("Bakuretsu: Lvl not detected. Please reload adventurer card page.");}
  function makeDraggable(widget, handle, key, side = 'left') {
    if (!widget || !handle) return;
    const right = side === 'right';
    const saved = JSON.parse(localStorage.getItem(key));
    if (saved) {
      widget.style.top = saved.top;
      widget.style[side] = saved[side];
      if (right) widget.style.left = 'auto';}
    const pad = right ? 0 : 5;
    const rescue = () => {
      widget.style.transform = 'none';
      const rect = widget.getBoundingClientRect();
      if (rect.height === 0) return;
      const top = parseInt(widget.style.top) || 0;
      const x = parseInt(widget.style[side]) || (right ? 0 : 20);
      if (top < pad) widget.style.top = pad + 'px';
      if (top + rect.height > innerHeight) widget.style.top = Math.max(0, innerHeight - rect.height) + 'px';
      if (x < pad) widget.style[side] = pad + 'px';
      if (x + rect.width > innerWidth) widget.style[side] = Math.max(0, innerWidth - rect.width) + 'px';};
    widget.rescue = rescue;
    setTimeout(rescue, 100);
    window.addEventListener('resize', rescue);
    let ox = 0, oy = 0, dragging = false;
    const pt = e => e.touches ? e.touches[0] : e;
    function startDrag(e) {
      if (e.target.closest('button, a, input, select, .awa-close-btn, .amc-alert')) return;
      if (!right) e.preventDefault();
      dragging = true;
      const rect = widget.getBoundingClientRect(), p = pt(e);
      ox = right ? rect.right - p.clientX : p.clientX - rect.left;
      oy = p.clientY - rect.top;
      if (right) widget.style.left = 'auto';
      widget.style.transform = 'none';
      document.addEventListener('mousemove', onDrag);
      document.addEventListener('mouseup', stopDrag);
      document.addEventListener('touchmove', onDrag);
      document.addEventListener('touchend', stopDrag);}
    function onDrag(e) {
      if (!dragging) return;
      const p = pt(e), rect = widget.getBoundingClientRect();
      const top = Math.min(Math.max(p.clientY - oy, 0), innerHeight - rect.height);
      const x = Math.min(Math.max(right ? innerWidth - p.clientX - ox : p.clientX - ox, 0), innerWidth - rect.width);
      widget.style.top = top + 'px';
      widget.style[side] = x + 'px';}
    function stopDrag() {
      dragging = false;
      localStorage.setItem(key, JSON.stringify({ top: widget.style.top, [side]: widget.style[side] }));
      document.removeEventListener('mousemove', onDrag);
      document.removeEventListener('mouseup', stopDrag);
      document.removeEventListener('touchmove', onDrag);
      document.removeEventListener('touchend', stopDrag);}
    handle.style.cursor = 'move';
    handle.addEventListener('mousedown', startDrag);
    handle.addEventListener('touchstart', startDrag);}
  async function fetchEventConfig() {
    const now = Date.now();
    const stored = localStorage.getItem('awaEventConfig');
    const then = +localStorage.getItem('awaEventConfig_ts') || 0;
    if (stored && now - then < GH_TTL) { return JSON.parse(stored); }
    const r = await fetch(GH_EVENT + '?_=' + now, { cache: 'no-store' });
    if (!r.ok) throw new Error(r.status);
    const j = await r.json();
    localStorage.setItem('awaEventConfig', JSON.stringify(j));
    localStorage.setItem('awaEventConfig_ts', String(now));
    return j;}
  async function fetchGameVaultUnlockDate() {
    const now = Date.now();
    const stored = localStorage.getItem('awaGvUnlockDate');
    const then = +localStorage.getItem('awaGvUnlockDate_ts') || 0;
    if (stored && now - then < GH_TTL) {
      return parseInt(stored, 10);}
    try {
      const res = await fetch(`${location.origin}/marketplace/game-vault`);
      if (!res.ok) throw new Error(res.status);
      const text = await res.text();
      const parser = new DOMParser();
      const doc = parser.parseFromString(text, 'text/html');
      const timerEl = doc.getElementById('game-vault-timer');
      if (timerEl) {
        const unlockStr = timerEl.getAttribute('data-unlock-date');
        if (unlockStr) {
          const val = new Date(unlockStr).getTime();
          if (!isNaN(val)) {
            localStorage.setItem('awaGvUnlockDate', String(val));
            localStorage.setItem('awaGvUnlockDate_ts', String(now));
            return val;}}}
    } catch (e) {
      console.error("Error fetching Game Vault unlock date:", e);}
    if (stored) return parseInt(stored, 10);
    return null;}
  async function fetchVersionInfo() {
    const now = Date.now();
    const stored = localStorage.getItem('awaVersionInfo');
    const then = +localStorage.getItem('awaVersionInfo_ts') || 0;
    if (stored && now - then < GH_TTL) {
      return JSON.parse(stored);
    }
    const r = await fetch(GH_VERSION + '?_=' + now, { cache: 'no-store' });
    if (!r.ok) throw new Error(r.status);
    const j = await r.json();
    localStorage.setItem('awaVersionInfo', JSON.stringify(j));
    localStorage.setItem('awaVersionInfo_ts', String(now));
    return j;}
  const cfg = await fetchEventConfig();
  let chosenTime = null;
  const gvUnlockTime = await fetchGameVaultUnlockDate();
  if (gvUnlockTime && !isNaN(gvUnlockTime)) {
    chosenTime = gvUnlockTime;
	} else {
    chosenTime = getNextMondayMidnightUTC().getTime();}
  const promoTime = new Date(cfg.promoTime).getTime();
  const promoStart = new Date(cfg.promoStart).getTime();
  let communityEventsData = [];
  if (cfg.communityEvents && cfg.communityEvents.length > 0) {
    communityEventsData = cfg.communityEvents.map(ce => ({
      start: new Date(ce.start).getTime(),
      end: new Date(ce.end).getTime(),
      link: (u => `${location.protocol}//${location.host}${u.pathname}${u.search}`)(new URL(ce.link))}));
  } else if (cfg.SCEStart && cfg.SCETime && cfg.SCELinkBase) {
    communityEventsData.push({
      start: new Date(cfg.SCEStart).getTime(),
      end: new Date(cfg.SCETime).getTime(),
      link: (u => `${location.protocol}//${location.host}${u.pathname}${u.search}`)(new URL(cfg.SCELinkBase))});}
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const untag = s => new DOMParser().parseFromString(String(s ?? ''), 'text/html').documentElement.textContent;
  const PLAN_KEY = 'amc-swap-plan';
  const LOCALE = { 'English': 'en', 'Español': 'es', 'Português': 'pt', '日本語': 'ja', '繁體中文': 'zh-TW', '简体中文': 'zh-CN', 'Français': 'fr' };
  const EFF_KEYS = { discord: 'effDiscord', steam: 'effSteam', twitch: 'effTwitch', site: 'effSite', event: 'effEvent', calendar: 'effCalendar', discount: 'effDiscount', all: 'effAll' };
  const EV_KEYS = { steam: 'evSteam', gv: 'evGV', ce: 'evEvent', promo: 'evPromo' };
  let artView = localStorage.getItem('amc-art-view') === 'plan' ? 'plan' : 'overview';
  let planDraft = null;
  const wkMon = () => lastReset(0, true);
  const wkKey = () => new Date(wkMon()).toISOString().slice(0, 10);
  const todayIdx = () => (new Date().getUTCDay() + 6) % 7;
  const dayMs = () => Math.floor(Date.now() / ONE_DAY) * ONE_DAY;
  const wdOf = k => (todayIdx() + k) % 7;
  const dfmt = (ms, o) => new Date(ms).toLocaleDateString(LOCALE[currentLang] || 'en', { ...o, timeZone: 'UTC' });
  const dayName = k => dfmt(dayMs() + k * ONE_DAY, { weekday: 'short' });
  const dayDate = k => dfmt(dayMs() + k * ONE_DAY, { month: 'short', day: 'numeric' });
  const emptyWeek = () => Array.from({ length: 7 }, () => ['', '', '']);
  function planLoad() {
    try {
      const p = JSON.parse(localStorage.getItem(PLAN_KEY) || 'null');
      if (p && Array.isArray(p.d) && p.d.length === 7) return p;
    } catch (e) {}
    return { d: emptyWeek(), remind: false, wk: '' };}
  const planStore = p => localStorage.setItem(PLAN_KEY, JSON.stringify(p));
  const planDirty = () => !!planDraft && JSON.stringify(planDraft.d) !== JSON.stringify(planLoad().d);
  const jget = (k, d) => { try { return JSON.parse(localStorage.getItem(k) || 'null') ?? d; } catch (e) { return d; } };
  const eqNames = () => [0, 1, 2].map(i => jget('awa-artifact-slot-' + i, {}).name || '');
  function slotLeft(i) {
    const s = jget('awa-artifact-slot-' + i, null);
    if (!s || s.status === 'open' || !s.lockTime) return 0;
    return Math.max(0, s.lockTime + ONE_DAY - Date.now());}
  function planResolve(p, eq) {
    const r = [];
    for (let k = 0; k < 7; k++) r.push([0, 1, 2].map(s => p.d[wdOf(k)][s] || (k ? r[k - 1][s] : eq[s])));
    return r;}
  function planSwaps(p, eq) {
    const r = planResolve(p, eq);
    return r.map((row, k) => row.map((v, s) => !!p.d[wdOf(k)][s] && v !== (k ? r[k - 1][s] : eq[s])));}
  function planPending(p) {
    const eq = eqNames(), want = planResolve(p, eq)[0];
    return [0, 1, 2].filter(s => want[s] && eq[s] && want[s] !== eq[s]).map(s => ({ s, want: want[s], left: slotLeft(s) }));}
  function effOf(txt) {
    let m;
    if (/Discord/i.test(txt) && (m = txt.match(/(\d+)\s*ARP/i))) return ['discord', +m[1], ''];
    if (/Steam quest/i.test(txt) && (m = txt.match(/(\d+)\s*ARP/i))) return ['steam', +m[1], ''];
    if ((m = txt.match(/Twitch quests by\s*(\d+)/i))) return ['twitch', +m[1], ''];
    if ((m = txt.match(/Time on Site ARP limit by\s*(\d+)/i))) return ['site', +m[1], ''];
    if ((m = txt.match(/community events by\s*(\d+)\s*%/i))) return ['event', +m[1], '%'];
    if (/calendar/i.test(txt) && (m = txt.match(/(\d+)\s*(%|ARP)?/i))) return ['calendar', +m[1], m[2] === '%' ? '%' : ''];
    if (/discount|price/i.test(txt) && (m = txt.match(/(\d+)\s*%/))) return ['discount', +m[1], '%'];
    return null;}
  const effLabel = e => `${t(EFF_KEYS[e.k])} ${e.v < 0 ? '-' : '+'}${Math.abs(e.v)}${e.u === '%' ? '%' : ' ARP'}`;
  const perkOf = n => jget('amc-art-perks', {})[n] || [];
  function dbEff(k, v) {
    k = { market: 'discount', time: 'site' }[k] || k;
    return EFF_KEYS[k] && !isNaN(+v) ? { k, v: +v, u: ['discount', 'all', 'event'].includes(k) ? '%' : '' } : null;}
  function artFx(n) {
    const d = artDb.by[nkey(n)];
    if (d) {
      const e = dbEff(d.k, d.v);
      return e ? { list: [e], raw: [] } : { list: [], raw: [String(d.v)] };}
    const ps = perkOf(n);
    return {
      list: ps.map(effOf).filter(Boolean).map(e => ({ k: e[0], v: e[0] === 'discount' ? -e[1] : e[1], u: e[2] })),
      raw: ps.filter(x => !effOf(x)).map(x => x.replace(/^\s*When (?:activated|set is active),?\s*(?:this card\s*)?/i, '').trim()).filter(Boolean).map(x => x[0].toUpperCase() + x.slice(1))};}
  function fxHtml(n) {
    const f = artFx(n);
    if (f.list.length) return f.list.map(fxChip).join('');
    if (f.raw.length) return `<span class="amc-plan-fx is-raw" title="${esc(f.raw.join('\n'))}">${esc(f.raw[0])}</span>`;
    return '<span class="amc-plan-fx is-raw">—</span>';}
  const fxChip = e => `<span class="amc-plan-fx${(e.k === 'discount' ? e.v > 0 : e.v < 0) ? ' is-bad' : ''}" data-k="${e.k}">${effLabel(e)}</span>`;
  function setsOn(names) {
    const have = names.filter(Boolean).flatMap(n => [nkey(n), nkey(artDb.by[nkey(n)]?.f)]);
    return artDb.sets.filter(st => (st.artifacts || []).length && st.artifacts.every(m => have.includes(nkey(m))));}
  const stFx = st => (st.effects || []).map(([k, v]) => { const e = dbEff(k, v); return e ? { e } : { raw: String(v) }; });
  const setPlain = st => stFx(st).map(x => x.e ? effLabel(x.e) : x.raw).join(' · ');
  function fxPlain(n) {
    const f = artFx(n);
    return f.list.length ? f.list.map(effLabel).join(' + ') : (f.raw[0] || '—');}
  function planEvents() {
    const d0 = dayMs(), ev = Array.from({ length: 7 }, () => []);
    const add = (k, e) => { if (k >= 0 && k < 7 && !ev[k].includes(e)) ev[k].push(e); };
    const range = (a, b, e) => { for (let k = 0; k < 7; k++) { const st = d0 + k * ONE_DAY; if (a < st + ONE_DAY && b > st) add(k, e); } };
    for (let k = 0; k < 7; k++) if (!wdOf(k)) add(k, 'steam');
    if (chosenTime >= d0 && chosenTime < d0 + 7 * ONE_DAY) add(Math.floor((chosenTime - d0) / ONE_DAY), 'gv');
    communityEventsData.forEach(ce => range(ce.start, ce.end, 'ce'));
    if (promoStart && promoTime) range(promoStart, promoTime, 'promo');
    for (let k = 0; k < 7; k++) if (wdOf(k) === 4) add(k, 'promo');
    return ev;}
  function planHtml() {
    const p = planDraft, eq = eqNames(), r = planResolve(p, eq), sw = planSwaps(p, eq), ev = planEvents();
    const owned = jget('amc-art-owned', []);
    const rows = r.map((cur, k) => {
      const prev = k ? r[k - 1] : eq;
      const cells = cur.map((n, s) => {
        const v = p.d[wdOf(k)][s], warn = sw[k][s] && k > 0 && sw[k - 1][s];
        const tip = warn ? t('planCooldown') : perkOf(n).join('\n');
        return `<div class="amc-plan-cell${sw[k][s] ? (warn ? ' is-warn' : ' is-swap') : ' is-keep'}"><button type="button" class="amc-plan-pick" data-day="${k}" data-slot="${s}" title="${esc(tip)}" aria-haspopup="listbox" aria-label="${esc(dayName(k))} · ${t('planSlot')} ${s + 1}: ${esc(n || '—')}">` +
          `<span>${esc(n || '—')}</span>${v && !owned.includes(v) ? `<em>${t('planNotOwned')}</em>` : ''}<i class="fa-solid fa-chevron-down"></i></button>` +
          (sw[k][s] ? `<div class="amc-plan-delta"><span class="amc-plan-was">${fxHtml(prev[s])}</span><i class="fa-solid fa-arrow-right-long"></i><span class="amc-plan-now">${fxHtml(n)}</span></div>` : '') +
          `</div>`;}).join('');
      const tags = ev[k].map(e => `<span class="amc-plan-ev" data-ev="${e}">${t(EV_KEYS[e])}</span>`).join('');
      const sets = setsOn(cur).map(st => `<div class="amc-plan-set"><i class="fa-solid fa-link"></i><b>${esc(st.name)}</b>${stFx(st).map(x => x.e ? fxChip(x.e) : `<span class="amc-plan-fx is-raw">${esc(x.raw)}</span>`).join('')}</div>`).join('');
      return `<div class="amc-plan-day${k ? '' : ' is-today'}"><div class="amc-plan-dn"><b>${dayName(k)}</b><small>${dayDate(k)}</small><span class="amc-plan-evs">${tags}</span></div>${cells}${sets}</div>`;}).join('');
    const pend = planPending(p);
    const today = pend.length ? pend.map(x => `<span class="amc-plan-todo${x.left ? '' : ' is-ready'}"><span>${t('planSlot')} ${x.s + 1}</span><i class="fa-solid fa-arrow-right-long"></i><b>${esc(x.want)}</b><em>${x.left ? `${t('planAvailIn')} ${fmtLeft(x.left)}` : t('artReady')}</em></span>`).join('') : `<span class="amc-plan-todo is-none">${t('planTodayNone')}</span>`;
    return `<div class="amc-plan" data-dirty="${planDirty() ? 1 : 0}">
      <div class="amc-plan-head"><div class="amc-plan-week"><b>${dfmt(Date.now(), { weekday: 'short', month: 'short', day: 'numeric' })}</b> <small>UTC</small></div>
        <label class="amc-plan-remind"><span>${t('planRemind')}</span><span class="switch"><input type="checkbox" id="planRemind"${planLoad().remind ? ' checked' : ''}><span class="slider"></span></span></label></div>
      ${owned.length ? '' : `<div class="amc-state">${t('planNoArtifacts')}</div>`}
      <div class="amc-plan-today"><span class="amc-plan-kicker">${t('planToday')}</span>${today}</div>
      <div class="amc-plan-grid"><div class="amc-plan-hd"><span></span>${[1, 2, 3].map(n => `<span>${t('planSlot')} ${n}</span>`).join('')}</div>${rows}</div>
      <div class="amc-plan-foot">
        <div class="amc-plan-grp"><button type="button" class="amc-btn-sec" data-act="copy"><i class="fa-regular fa-copy"></i> ${t('planCopy')}</button>
        <button type="button" class="amc-btn-sec" data-act="image"><i class="fa-regular fa-image"></i> ${t('planImage')}</button></div>
        <div class="amc-plan-grp amc-plan-grp--edit"><span class="amc-plan-dirty">${t('planUnsaved')}</span>
        <button type="button" class="amc-btn-sec" data-act="clear">${t('planClear')}</button>
        <button type="button" class="amc-btn-sec" data-act="discard">${t('planDiscard')}</button>
        <button type="button" class="amc-btn-pri" data-act="save"><i class="fa-solid fa-floppy-disk"></i> ${t('planSave')}</button></div>
      </div></div>`;}
  function planRender() {
    pickClose();
    const root = document.getElementById('amc-plan-root');
    if (root) root.innerHTML = planHtml();}
  let pick = null;
  function pickClose() {
    if (!pick) return;
    pick.el.remove();
    document.removeEventListener('pointerdown', pick.out, true);
    document.removeEventListener('scroll', pick.out, true);
    window.removeEventListener('resize', pick.out);
    pick = null;}
  function pickOpen(btn) {
    pickClose();
    const k = +btn.dataset.day, s = +btn.dataset.slot, eq = eqNames(), r = planResolve(planDraft, eq);
    const keep = k ? r[k - 1][s] : eq[s], cur = planDraft.d[wdOf(k)][s];
    const names = jget('amc-art-owned', []).slice();
    if (cur && !names.includes(cur)) names.push(cur);
    const col = new Intl.Collator(LOCALE[currentLang] || 'en', { sensitivity: 'base', numeric: true });
    const sk = n => { const f = artFx(n), e = f.list[0]; return e ? [0, t(EFF_KEYS[e.k]), e.k === 'discount' ? -e.v : e.v] : [f.raw.length ? 1 : 2, f.raw[0] || '', 0]; };
    names.sort((a, b) => { const x = sk(a), y = sk(b); return x[0] - y[0] || col.compare(x[1], y[1]) || x[2] - y[2] || col.compare(a, b); });
    const used = n => [0, 1, 2].find(x => x !== s && r[k][x] === n);
    const li = (v, nm, fx, cls) => `<li role="option" data-v="${esc(v)}" class="${cls}" aria-selected="${v === cur}"><span class="amc-pick-nm">${nm}</span><span class="amc-pick-fx">${fx}</span></li>`;
    const el = document.createElement('div');
    el.className = 'amc-pick';
    el.innerHTML = `<input type="search" class="amc-pick-q" placeholder="${esc(t('planSearch'))}" aria-label="${esc(t('planSearch'))}" autocomplete="off"><ul role="listbox">` +
      li('', esc(t('planNoSwap')), keep ? `<small>${esc(keep)}</small>` : '', 'is-keep' + (cur ? '' : ' is-cur')) +
      names.map(n => { const u = used(n); return li(n, esc(n) + (u === undefined ? '' : ` <small>${t('planSlot')} ${u + 1}</small>`), fxHtml(n), (n === cur ? 'is-cur' : '') + (u === undefined ? '' : ' is-used')); }).join('') +
      `</ul><div class="amc-pick-none" hidden>${t('planNoMatch')}</div>`;
    megRoot.appendChild(el);
    const b = btn.getBoundingClientRect(), w = Math.min(Math.max(b.width, 360), innerWidth - 16);
    const below = innerHeight - b.bottom - 10, above = b.top - 10;
    el.style.width = w + 'px';
    el.style.left = Math.min(Math.max(8, b.left), innerWidth - w - 8) + 'px';
    el.style.maxHeight = Math.min(380, Math.max(below, above)) + 'px';
    if (below >= Math.min(el.scrollHeight, 380) || below >= above) el.style.top = b.bottom + 4 + 'px';
    else el.style.bottom = innerHeight - b.top + 4 + 'px';
    const q = el.querySelector('.amc-pick-q'), items = [...el.querySelectorAll('li')];
    items.forEach(x => { const d = artDb.by[nkey(x.dataset.v)]; x.dataset.q = (x.textContent + ' ' + x.dataset.v + (d ? ` ${d.f} ${d.r}` : '')).toLowerCase(); });
    const vis = () => items.filter(x => !x.hidden);
    const act = x => { items.forEach(y => y.classList.toggle('is-act', y === x)); x?.scrollIntoView({ block: 'nearest' }); };
    const choose = x => {
      planDraft.d[wdOf(k)][s] = x.dataset.v;
      planRender();
      document.querySelector(`#amc-plan-root .amc-plan-pick[data-day="${k}"][data-slot="${s}"]`)?.focus();};
    act(el.querySelector('li.is-cur') || items[0]);
    q.addEventListener('input', () => {
      const v = q.value.trim().toLowerCase();
      items.forEach(x => { x.hidden = !!v && !x.dataset.q.includes(v); });
      el.querySelector('.amc-pick-none').hidden = vis().length > 0;
      act(vis()[0]);});
    el.addEventListener('keydown', e => {
      const v = vis(), i = v.indexOf(el.querySelector('li.is-act'));
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); act(v[(i + (e.key === 'ArrowDown' ? 1 : -1) + v.length) % v.length]); }
      else if (e.key === 'Enter') { e.preventDefault(); if (v[i]) choose(v[i]); }
      else if (e.key === 'Escape') { e.preventDefault(); pickClose(); btn.focus(); }
      else if (e.key === 'Tab') pickClose();});
    el.addEventListener('click', e => { const x = e.target.closest('li'); if (x) choose(x); });
    el.addEventListener('mousemove', e => { const x = e.target.closest('li'); if (x && !x.classList.contains('is-act')) items.forEach(y => y.classList.toggle('is-act', y === x)); });
    const out = e => { if (!el.contains(e.target) && !(e.type === 'pointerdown' && btn.contains(e.target))) pickClose(); };
    pick = { el, out, btn };
    document.addEventListener('pointerdown', out, true);
    document.addEventListener('scroll', out, true);
    window.addEventListener('resize', out);
    q.focus();}
  function planMount(panel) {
    planDraft = planDraft || planLoad();
    panel.innerHTML = `<div id="amc-plan-root">${planHtml()}</div>`;
    const root = panel.querySelector('#amc-plan-root');
    root.addEventListener('change', e => {
      const el = e.target;
      if (el.id !== 'planRemind') return;
      const q = planLoad();
      q.remind = el.checked;
      planStore(q);
      planDraft.remind = el.checked;
      planRender();});
    root.addEventListener('click', async e => {
      const pb = e.target.closest('.amc-plan-pick');
      if (pb) return pick?.btn === pb ? pickClose() : pickOpen(pb);
      const b = e.target.closest('[data-act]');
      if (!b) return;
      const act = b.dataset.act;
      if (act === 'save') {
        const q = planLoad();
        q.d = JSON.parse(JSON.stringify(planDraft.d));
        q.wk = wkKey();
        planStore(q);
        planDraft = planLoad();
        toast(`<i class="fa-solid fa-circle-check"></i> ${t('planSaved')}`);
      } else if (act === 'discard') planDraft = planLoad();
      else if (act === 'clear') planDraft.d = emptyWeek();
      else if (act === 'copy') {
        const ok = await copyText(planText(planDraft));
        toast(ok ? `<i class="fa-solid fa-circle-check"></i> ${t('planCopied')}` : t('planCopyFail'), ok ? null : 'err');
      } else if (act === 'image') return planImage(planDraft);
      planRender();});}
  async function copyText(txt) {
    try { await navigator.clipboard.writeText(txt); return true; } catch (e) {
      const ta = document.createElement('textarea');
      ta.value = txt;
      ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
      document.body.appendChild(ta);
      ta.select();
      let ok = false;
      try { ok = document.execCommand('copy'); } catch (e2) {}
      ta.remove();
      return ok;}}
  function planText(p) {
    const eq = eqNames(), r = planResolve(p, eq), sw = planSwaps(p, eq), q = x => String(x || '—').replace(/`/g, "'");
    const out = [`### :alien: **${t('planTitle')}**｜#${new Date().toISOString().slice(2, 10).replace(/-/g, '')}`,
      `> :school_satchel: ${r[0].map(q).join('｜')}`, `> :sparkles: ${t('planBonuses')}`];
    r[0].forEach(n => out.push(`> \`🔻\`${q(fxPlain(n))}`));
    setsOn(r[0]).forEach(st => out.push(`> \`🔻\`${q(st.name)}｜${q(setPlain(st))}`));
    out.push('');
    for (let k = 0; k < 7; k++) {
      const ch = [0, 1, 2].filter(s => sw[k][s]).map(s => `${t('planSlot')} ${s + 1} → ${q(r[k][s])}`);
      out.push(`\`${dayName(k)}\`｜\`${ch.length ? ch.join('｜') : t('planNoSwap')}\``);}
    return out.join('\n');}
  async function planImage(p) {
    const eq = eqNames(), r = planResolve(p, eq), sw = planSwaps(p, eq), ev = planEvents(), td = 0;
    const W = 920, rowH = 58, top = 104, k = 2, sets = r.map(setsOn), hs = sets.map(x => rowH + x.length * 22);
    const ys = hs.map((_, i) => top + hs.slice(0, i).reduce((a, b) => a + b, 0)), H = ys[6] + hs[6] + 30;
    const F = "'Rajdhani', 'Segoe UI', sans-serif", M = "'JetBrains Mono', Consolas, monospace";
    try { await Promise.all([document.fonts.load(`700 16px Rajdhani`), document.fonts.load(`700 12px 'JetBrains Mono'`)]); } catch (e) {}
    const cv = document.createElement('canvas');
    cv.width = W * k;
    cv.height = H * k;
    const g = cv.getContext('2d');
    g.scale(k, k);
    g.fillStyle = '#07080e';
    g.fillRect(0, 0, W, H);
    g.strokeStyle = 'rgba(130,160,255,.05)';
    for (let x = 0; x < W; x += 22) { g.beginPath(); g.moveTo(x + .5, 0); g.lineTo(x + .5, H); g.stroke(); }
    for (let y = 0; y < H; y += 22) { g.beginPath(); g.moveTo(0, y + .5); g.lineTo(W, y + .5); g.stroke(); }
    const en = g.createLinearGradient(0, 0, W, 0);
    en.addColorStop(0, '#00f2fe'); en.addColorStop(.55, '#5a8dff'); en.addColorStop(1, '#8a5cff');
    g.strokeStyle = en;
    g.lineWidth = 2;
    g.strokeRect(1, 1, W - 2, H - 2);
    g.lineWidth = 1;
    const fit = (s, w) => { s = String(s); if (g.measureText(s).width <= w) return s; while (s && g.measureText(s + '…').width > w) s = s.slice(0, -1); return s + '…'; };
    g.font = `700 13px ${M}`; g.fillStyle = '#00f2fe'; g.fillText('//', 26, 40);
    g.font = `700 24px ${F}`; g.fillStyle = '#eaf2ff'; g.fillText(t('planTitle').toUpperCase(), 52, 42);
    g.font = `600 14px ${F}`; g.fillStyle = '#8e9ab8'; g.fillText(`${dfmt(Date.now(), { weekday: 'short', month: 'short', day: 'numeric' })} (UTC)`, 26, 66);
    const cx = [26, 170, 418, 666], cw = 232, EVC = { steam: '#66c0f4', gv: '#ffd23f', ce: '#c9a8ff', promo: '#34f5a8' };
    g.font = `700 11px ${F}`; g.fillStyle = '#545e7a';
    [1, 2, 3].forEach((n, j) => g.fillText(`${t('planSlot')} ${n}`.toUpperCase(), cx[j + 1], top - 10));
    for (let i = 0; i < 7; i++) {
      const y = ys[i];
      g.fillStyle = i === td ? 'rgba(0,242,254,.07)' : (i % 2 ? 'rgba(255,255,255,.012)' : 'rgba(255,255,255,.03)');
      g.fillRect(16, y, W - 32, hs[i] - 4);
      if (i === td) { g.strokeStyle = 'rgba(0,242,254,.35)'; g.strokeRect(16.5, y + .5, W - 33, hs[i] - 5); }
      sets[i].forEach((st, j) => {
        const sy = y + rowH + j * 22 + 8;
        g.font = `700 13px ${F}`; g.fillStyle = '#c9a8ff';
        const nm = '◆ ' + st.name, nw = g.measureText(nm).width;
        g.fillText(nm, cx[1], sy);
        g.font = `700 11px ${M}`; g.fillStyle = '#8e9ab8';
        g.fillText(fit(setPlain(st), W - 60 - cx[1] - nw), cx[1] + nw + 14, sy);});
      g.font = `700 16px ${F}`; g.fillStyle = '#eaf2ff'; g.fillText(dayName(i), cx[0], y + 23);
      g.font = `700 16px ${F}`; g.fillStyle = '#eaf2ff'; g.fillText(dayName(i), cx[0], y + 23);
      g.font = `600 12px ${F}`; g.fillStyle = '#545e7a'; g.fillText(dayDate(i), cx[0], y + 41);
      let ex = cx[0] + 50;
      g.font = `700 10px ${F}`;
      ev[i].forEach(e => { const s = t(EV_KEYS[e]).toUpperCase(); g.fillStyle = EVC[e]; g.fillText(s, ex, y + 41); ex += g.measureText(s).width + 8; });
      for (let s = 0; s < 3; s++) {
        const x = cx[s + 1], on = sw[i][s];
        if (on) { g.fillStyle = 'rgba(0,242,254,.09)'; g.fillRect(x - 10, y + 6, cw, rowH - 16); g.strokeStyle = 'rgba(0,242,254,.45)'; g.strokeRect(x - 9.5, y + 6.5, cw - 1, rowH - 17); }
        g.font = `${on ? 700 : 600} 15px ${F}`; g.fillStyle = on ? '#eaf2ff' : '#8e9ab8';
        g.fillText(fit(r[i][s] || '—', cw - 22), x, y + 24);
        const fx = r[i][s] ? fxPlain(r[i][s]) : '';
        if (fx && fx !== '—') { g.font = `700 11px ${M}`; g.fillStyle = on ? '#00f2fe' : '#545e7a'; g.fillText(fit(fx, cw - 22), x, y + 41); }}}
    g.font = `600 11px ${F}`; g.fillStyle = '#545e7a';
    const sig = "AWA MEGUMIN'S ALIEN CENTER";
    g.fillText(sig, W - 26 - g.measureText(sig).width, H - 12);
    const blob = await new Promise(res => cv.toBlob(res, 'image/png'));
    try {
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
      toast(`<i class="fa-solid fa-circle-check"></i> ${t('planImgCopied')}`);
    } catch (e) {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `AMC-swap-plan-${new Date().toISOString().slice(0, 10)}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000);
      toast(`<i class="fa-solid fa-download"></i> ${t('planImgSaved')}`);}}
  const planLine = x => `${t('planReminder')} ${t('planSlot')} ${x.s + 1} → <b>${esc(x.want)}</b>${x.left ? ` <em>${t('planAvailIn')} ${fmtLeft(x.left)}</em>` : ''}`;
  function planReminderNodes() {
    const p = planLoad();
    if (!p.remind) return [];
    return planPending(p).map(x => {
      const div = document.createElement('div');
      div.className = 'artifact-reminder plan-reminder';
      div.innerHTML = planLine(x);
      return div;});}
  function alertItems() {
    const p = planLoad();
    return computeReminders().map(n => n.classList.contains('discount-reminder') ? { k: 'danger', key: 'gv', h: n.innerHTML } : { k: 'warn', key: 'steam', h: n.innerHTML })
      .sort((a, b) => (a.k === 'danger' ? 0 : 1) - (b.k === 'danger' ? 0 : 1))
      .concat(p.remind ? planPending(p).map(x => ({ k: 'plan', key: `p${x.s}:${x.want}`, h: planLine(x) })) : []);}
  function updAlert() {
    const el = statusDiv.querySelector('.amc-alert');
    if (!el) return;
    const items = alertItems(), sig = items.map(x => x.key).join('|'), hide = jget('amc-alert-hide', {});
    el.hidden = !items.length || (hide.day === new Date().toISOString().slice(0, 10) && hide.sig === sig);
    if (el.hidden) return;
    el.dataset.sig = sig;
    el.dataset.kind = items[0].k;
    el.setAttribute('aria-label', t('alertLabel'));
    el.querySelector('.amc-alert-ic').className = `amc-alert-ic ${{ danger: 'fa-solid fa-tag', warn: 'fa-brands fa-steam', plan: 'fa-solid fa-gem' }[items[0].k]}`;
    const txt = el.querySelector('.amc-alert-txt');
    if (txt.innerHTML !== items[0].h) txt.innerHTML = items[0].h;
    el.title = items.map(x => x.h.replace(/<[^>]+>/g, '')).join('\n');
    el.querySelector('.amc-alert-more').innerHTML = items.length > 1 ? `<i class="fa-solid fa-bell"></i>${items.length}` : '';
    el.querySelector('.amc-alert-x').title = t('alertHide');}
  function planToast() {
    const p = planLoad(), key = new Date().toISOString().slice(0, 10);
    if (!p.remind || localStorage.getItem('amc-plan-toast') === key) return;
    const ready = planPending(p).filter(x => !x.left);
    if (!ready.length) return;
    localStorage.setItem('amc-plan-toast', key);
    toast(`<i class="fa-solid fa-gem"></i> ${t('planReminder')} ${ready.map(x => `${t('planSlot')} ${x.s + 1} → <b>${esc(x.want)}</b>`).join(' · ')}`, null, 7000);}
  function planWeekPrompt() {
    const p = planLoad();
    if (!p.d.some(row => row.some(Boolean)) || p.wk === wkKey() || document.getElementById('amc-update')) return;
    openDialog(`<div class="amc-upd-kicker">${t('planTab')}</div><h2 class="amc-upd-title">${t('planNewWeekTitle')}</h2><p class="amc-upd-body">${t('planNewWeekBody')}</p>
      <div class="amc-upd-foot"><button type="button" class="amc-upd-later" data-plan="clear">${t('planClear')}</button><button type="button" class="amc-upd-later" data-plan="edit">${t('planEditPlan')}</button><button type="button" class="amc-upd-get" data-plan="keep">${t('planKeepPlan')}</button></div>`,
      () => { const q = planLoad(); if (q.wk !== wkKey()) { q.wk = wkKey(); planStore(q); } });
    document.getElementById('amc-update').addEventListener('click', e => {
      const b = e.target.closest('[data-plan]');
      if (!b) return;
      const q = planLoad();
      if (b.dataset.plan === 'clear') q.d = emptyWeek();
      q.wk = wkKey();
      planStore(q);
      planDraft = null;
      if (b.dataset.plan !== 'edit') return;
      artView = 'plan';
      localStorage.setItem('amc-art-view', 'plan');
      if (statusDiv.classList.contains('minimized')) document.getElementById('toggleButton').click();
      statusDiv.querySelector('.tab-button[data-tab="artifacts"]')?.click();}, true);}
  const faLink = document.createElement('link');
  faLink.rel = 'stylesheet';
  faLink.href = 'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css';
  document.head.appendChild(faLink);
  const fontLink = document.createElement('link');
  fontLink.rel = 'stylesheet';
  fontLink.href = 'https://fonts.googleapis.com/css2?family=Rajdhani:wght@400;500;600;700&family=JetBrains+Mono:wght@400;700&display=swap';
  document.head.appendChild(fontLink);
  function formatCountdown(diff) {
    if (diff <= 0) return plain(t('ended'));
    const totalSeconds = Math.floor(diff / 1000);
    const days = Math.floor(totalSeconds / 86400);
    const hours = Math.floor((totalSeconds % 86400) / 3600);
    const mins = Math.floor((totalSeconds % 3600) / 60);
    if (days > 0) return `${days}D ${hours}H`;
    if (hours > 0) return `${hours}H ${mins}M`;
    return `${mins}M`;}
  function wkStart() {
    const n = new Date();
    const d = new Date(Date.UTC(n.getUTCFullYear(), n.getUTCMonth(), n.getUTCDate()));
    const day = d.getUTCDay();
    if (day === 6) d.setUTCDate(d.getUTCDate() + 6);
    else if (day < 5) d.setUTCDate(d.getUTCDate() + (5 - day));
    return d.getTime();}
  function setTmr(box, prefix, diff) {
    const v = [diff / 86400000, (diff / 3600000) % 24, (diff / 60000) % 60, (diff / 1000) % 60];
    ['d', 'h', 'm', 's'].forEach((k, i) => {
      const el = box.querySelector(`#${prefix}-${k}`);
      if (el) el.textContent = String(Math.max(0, Math.floor(v[i]))).padStart(2, '0');});}
  function getNextUtcHour(hour) {
    const now = new Date();
    const next = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), hour, 0, 0));
    if (next.getTime() <= Date.now()) { next.setUTCDate(next.getUTCDate() + 1); }
    return next;}
  function getNextMondayMidnightUTC() {
    const now = new Date();
    const today = now.getUTCDay();
    const daysUntilMon = (8 - today) % 7 || 7;
    const next = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + daysUntilMon, 0, 0, 0));
    return next;}
  function countdownText(lockTime) {
    const endTime = lockTime + 24 * 60 * 60 * 1000;
    const now = Date.now();
    const remain = endTime - now;
    if (remain <= 0) return t('replaceable');
    const h = Math.floor(remain / 3600000);
    const m = Math.floor((remain % 3600000) / 60000);
    return `⏰ ${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")} ${t('remaining')}`;}
  function updateCountdowns() {
    const now = Date.now();
    const cd00 = formatCountdown(getNextUtcHour(0) - now);
    const cd04 = formatCountdown(getNextUtcHour(4) - now);
    const cdMon = formatCountdown(getNextMondayMidnightUTC() - now);
    megRoot.querySelectorAll('.countdown').forEach(el => {
      switch (el.dataset.type) {
        case 'cd04': el.textContent = cd04; break;
        case 'cdMon': el.textContent = cdMon; break;
        default: el.textContent = cd00; break;}});
    document.querySelectorAll('#equippedTable tbody tr td span.countdown-pre').forEach(span => {
      const tr = span.closest("tr");
      const slotIndex = tr.getAttribute("data-slot");
      if (slotIndex === null) return;
      const prevData = JSON.parse(localStorage.getItem("awa-artifact-slot-" + slotIndex) || "{}");
      if (prevData && prevData.lockTime) {
        const text = countdownText(prevData.lockTime);
        span.textContent = plain(text);
        if (text.startsWith('✅')) {
          span.className = 'countdown-live amc-status amc-status--open';}}});}
  async function loadCommunityEventInfo() {
    if (communityEventsData.length === 0) return;
    for (let idx = 0; idx < communityEventsData.length; idx++) {
      const ce = communityEventsData[idx];
      const statusEl = document.getElementById(`seCommunityEventStatus_${idx}`);
      const timerEl = document.getElementById(`seCommunityEventTimer_${idx}`);
      if (!statusEl || !timerEl) continue;
      statusEl.textContent = "…";
      timerEl.innerHTML = "…";
      timerEl.className = "";
      try {
        const html = await fetch(ce.link, { credentials: "same-origin" }).then(r => r.ok ? r.text() : Promise.reject(r.status));
        const doc = new DOMParser().parseFromString(html, "text/html");
        const startTs = ce.start;
        const endTs = ce.end;
        const now = Date.now();
        if (now < startTs) {
          statusEl.textContent = "";
          timerEl.innerHTML = stTag('pre', formatCountdown(startTs - now));
          continue;}
        if (now > endTs) {
          statusEl.textContent = "";
          timerEl.innerHTML = stTag('ended', plain(t('ended')));
          timerEl.classList.add("countdown-ended");
          continue;}
        const allCells = Array.from(doc.querySelectorAll(".carousel-cell"));
        const unlockedCells = allCells.filter(cell => cell.querySelector("i.fa-square-check.text-success"));
        if (!unlockedCells.length) {
          statusEl.textContent = "";
          timerEl.innerHTML = stTag('live', formatCountdown(endTs - now));
          continue;}
        let sumFrag = 0, sumARP = 0, bonusARP = 0;
        unlockedCells.forEach(c => {
          const txt = c.querySelector("h3")?.textContent || "";
          const val = parseInt(txt.replace(/\D/g, "")) || 0;
          if (/fragment/i.test(txt)) sumFrag += val;
          else sumARP += val;
          const boosted = calculateArp(val, arpMul());
          bonusARP += boosted - val;});
        const lastCell = unlockedCells[unlockedCells.length - 1];
        let mlNum = "?";
        const m = lastCell.querySelector("p:last-child")?.textContent.match(/Milestone\s+(\d+)/);
        if (m) mlNum = m[1];
        statusEl.innerHTML = `<a href="${ce.link}" target="_blank">M${mlNum}</a>`;
        const rewardLine = (sumFrag ? `<span class="amc-reward"><b>${sumFrag}</b><span class="amc-unit">${t('fragment')}</span></span> ` : "") +
          rwd(`${sumARP}${bonusARP ? ` + ${bonusARP}` : ""} ARP`);
        timerEl.innerHTML = `${rewardLine} ${stTag('live', formatCountdown(endTs - now))}`;
      } catch (err) {
        console.debug("SCE error:", err);
        statusEl.textContent = "";
        timerEl.innerHTML = stTag('ended', 'ERR');}}}
  const statusDiv = document.createElement('div');
  statusDiv.id = "arpStatus";
  statusDiv.className = 'amc-widget';
  statusDiv.innerHTML = `
    <div id="amc-header" class="amc-pill">
      <div class="amc-pill-row">
        <span class="amc-grip" aria-hidden="true"></span>
        <div class="top-row"></div>
        <div class="bottom-row"></div>
        <div class="amc-pill-actions">
          <button type="button" id="optionsButton" class="amc-icon-btn" title="${amcCN("设置", "Options")}"><i class="fa-solid fa-gear"></i></button>
          <button type="button" id="toggleButton" class="amc-icon-btn" title="${amcCN("展开小工具", "Show Widget")}"><i class="fa-solid fa-chevron-down"></i></button>
        </div>
      </div>
      <div class="amc-hud">
        <div class="amc-hud-row">${['quests', 'site', 'twitch', 'steam'].map(hudBtn).join('')}</div>
        <div class="amc-hud-row">${['gv', 'artifact', 'bp'].map(hudBtn).join('')}</div>
      </div>
      <div class="amc-alert" role="button" tabindex="0" hidden><i class="amc-alert-ic"></i><span class="amc-alert-txt"></span><span class="amc-alert-more"></span><button type="button" class="amc-alert-x"><i class="fa-solid fa-xmark"></i></button></div>
    </div>
    <div class="contents amc-body">
      <nav class="tabs amc-rail">
        ${['daily', 'shop', 'giveaways', 'profile'].map(g => `<div class="amc-rail-group" data-group="${g}">` +
          TABS.filter(x => x.group === g).map(x => `<button type="button" class="tab-button" data-tab="${x.id}">` +
            `<i class="fa-solid ${x.icon} amc-tab-icon"></i><span class="amc-tab-label"></span></button>`).join('') + `</div>`).join('')}
        <button type="button" class="amc-rail-pin amc-icon-btn" aria-pressed="false" title="Labels"><i class="fa-solid fa-angles-right"></i></button>
      </nav>
      <div id="tabContentMEG" class="tab-content amc-panel"></div>
    </div>`;
  toRoot(statusDiv);
  statusDiv.classList.add('minimized');
  makeDraggable(statusDiv, document.getElementById('amc-header'), 'arpStatus-pos', 'right');
  renderWidget();
  const pinBtn = statusDiv.querySelector('.amc-rail-pin');
  const setPin = (on) => { megRoot.classList.toggle('amc-rail-pinned', on); pinBtn.setAttribute('aria-pressed', String(on)); };
  setPin(localStorage.getItem('amc-ui-rail-pinned') === 'true');
  pinBtn.addEventListener('click', () => {
    const on = !megRoot.classList.contains('amc-rail-pinned');
    setPin(on);
    localStorage.setItem('amc-ui-rail-pinned', String(on));});
  statusDiv.querySelector('.amc-hud').addEventListener('click', (e) => {
    const badge = e.target.closest('.amc-hud-badge');
    if (!badge) return;
    e.stopPropagation();
    if (statusDiv.classList.contains('minimized')) {
      statusDiv.classList.remove('minimized');
      document.getElementById('toggleButton').title = amcCN("收起小工具", 'Hide Widget');}
    const btn = statusDiv.querySelector(`.tab-button[data-tab="${badge.dataset.goto}"]`);
    if (btn) btn.click();
    if (statusDiv.rescue) setTimeout(statusDiv.rescue, 0);});
  const alertEl = statusDiv.querySelector('.amc-alert');
  const alertOpen = e => {
    if (e.target.closest('.amc-alert-x')) {
      localStorage.setItem('amc-alert-hide', JSON.stringify({ day: new Date().toISOString().slice(0, 10), sig: alertEl.dataset.sig }));
      alertEl.hidden = true;
      return;}
    artView = 'overview';
    localStorage.setItem('amc-art-view', 'overview');
    if (statusDiv.classList.contains('minimized')) {
      statusDiv.classList.remove('minimized');
      document.getElementById('toggleButton').title = amcCN("收起小工具", 'Hide Widget');}
    statusDiv.querySelector('.tab-button[data-tab="artifacts"]')?.click();
    if (statusDiv.rescue) setTimeout(statusDiv.rescue, 0);};
  alertEl.addEventListener('click', alertOpen);
  alertEl.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target === alertEl) { e.preventDefault(); alertOpen(e); } });
  function renderWidget() {
    const statusDiv = document.getElementById('arpStatus');
    if (!statusDiv) return;
    const showUkSrp = getPref('awa-opt-uk-srp', false);
    const tier = typeof arp_tier !== 'undefined' ? arp_tier : '';
    const bal = typeof arp_balance !== 'undefined' ? arp_balance : 0;
    statusDiv.querySelector('.top-row').innerHTML = `
      <span class="amc-tier-chip" data-tier="${tier}" title="Tier ${tier}">T<span id="arpTier" class="num">${tier}</span></span>
      <span class="amc-stat amc-stat--hero"><span id="arpBalance" class="amc-num">${bal.toLocaleString()}</span><span class="amc-unit">ARP</span></span>
      ${showUkSrp ? `<span class="amc-stat amc-stat--srp"><span id="srpBalance" class="amc-num">${Math.round(bal / 700).toLocaleString()}</span><span class="amc-unit">SRP</span></span>` : ''}`;
    statusDiv.querySelector('.bottom-row').innerHTML = `
      <span class="amc-stat amc-stat--dim"><span id="arpLifetime" class="amc-num">${typeof arp_lifetime !== 'undefined' ? arp_lifetime.toLocaleString() : ''}</span><span class="amc-unit">${t('lifetimeArp')}</span></span>`;}
  function verNewer(a, b) {
    const pa = String(a).split('.').map(n => parseInt(n, 10) || 0), pb = String(b).split('.').map(n => parseInt(n, 10) || 0);
    for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
      if ((pa[i] || 0) !== (pb[i] || 0)) return (pa[i] || 0) > (pb[i] || 0);}
    return false;}
  function toast(html, kind, ms = 3000) {
    document.getElementById('amc-toast')?.remove();
    const el = document.createElement('div');
    el.id = 'amc-toast';
    if (kind) el.className = 'is-' + kind;
    el.innerHTML = html;
    toRoot(el);
    if (ms) setTimeout(() => el.remove(), ms);}
  const isFx = /Firefox\//.test(navigator.userAgent);
  const GH_REPO = 'https://github.com/MeguminShiro/awa-megumin-alien-center';
  function bgAsk(cmd, ms = 3000) {
    return new Promise(res => {
      const tm = setTimeout(() => res(null), ms);
      const done = v => { clearTimeout(tm); res(v); };
      try { chrome.runtime.sendMessage({ amc: cmd }, r => { void chrome.runtime.lastError; done(r || null); }); }
      catch (e) { done({ dead: true }); }});}
  async function runUpdater(latest) {
    const a = document.createElement('a');
    a.href = `amc-update://v${latest}`;
    a.click();
    toast(`<i class="fa-solid fa-rotate fa-spin"></i> ${t('updRunning')}`, null, 0);
    const t0 = Date.now();
    while (Date.now() - t0 < 120000) {
      await new Promise(r => setTimeout(r, 2000));
      const r = await bgAsk('disk');
      if (!r || r.dead || r.newer) {
        setTimeout(() => location.reload(), r && r.newer ? 1500 : 300);
        return;}}
    toast(`<i class="fa-solid fa-triangle-exclamation"></i> ${t('updNoHelper')} <a href="${GH_REPO}#chromium-one-click-update" target="_blank">${t('updGuide')}</a>`, 'err', 12000);}
  (async () => {
    if (isFx) return;
    const r = await bgAsk('disk');
    if (r && r.newer && Date.now() - (+sessionStorage.getItem('amc-reloaded') || 0) > 60000) {
      sessionStorage.setItem('amc-reloaded', String(Date.now()));
      setTimeout(() => location.reload(), 1500);}})();
  function openDialog(html, onClose) {
    document.getElementById('amc-update')?.remove();
    const box = document.createElement('div');
    box.id = 'amc-update';
    box.innerHTML = `<div class="amc-upd-panel" role="dialog" aria-modal="true"><button type="button" class="amc-icon-btn amc-upd-x" title="Close"><i class="fa-solid fa-xmark"></i></button>${html}</div>`;
    const onKey = e => { if (e.key === 'Escape') close(); };
    const close = () => {
      box.remove();
      document.removeEventListener('keydown', onKey);
      if (onClose) onClose();};
    box.addEventListener('click', e => { if (e.target === box || e.target.closest('.amc-upd-x, .amc-upd-later, .amc-upd-get')) close(); });
    document.addEventListener('keydown', onKey);
    toRoot(box);}
  function showUpdate(data, manual) {
    if (!data || !data.latest) return;
    const outdated = verNewer(data.latest, CURRENT_VERSION);
    document.getElementById('optionsButton')?.classList.toggle('has-update', outdated);
    if (!outdated) {
      if (manual) toast(`<i class="fa-solid fa-circle-check"></i> ${plain(t('youAreUpToDate'))} <b>v${CURRENT_VERSION}</b>`);
      return;}
    if (!manual && localStorage.getItem('amc-update-seen') === data.latest) return;
    const log = Object.entries(data.changelog || {}).map(([name, items]) => {
      const kind = /fix|bug/i.test(name) ? 'fix' : /feat|new/i.test(name) ? 'feat' : 'misc';
      return `<section class="amc-upd-sec" data-kind="${kind}"><h3>${noEmo(name)}<small>${items.length}</small></h3><ul>` +
        items.map(it => {
          const [head, ...rest] = String(it).split(/\s*[｜|]\s*/);
          return rest.length ? `<li><b>${head}</b><span>${rest.join(' · ')}</span></li>` : `<li><span>${head}</span></li>`;}).join('') + `</ul></section>`;}).join('');
    openDialog(`<div class="amc-upd-kicker">${t('updKicker')}</div>
      <h2 class="amc-upd-title">${plain(t('updateAvailable'))}</h2>
      <div class="amc-upd-ver"><span>${t('installed')}</span><b>v${CURRENT_VERSION}</b><i class="fa-solid fa-angles-right"></i><span>${t('latest')}</span><b class="is-new">v${data.latest}</b></div>
      <div class="amc-upd-log">${log}</div>
      <div class="amc-upd-foot">${isFx ? `<span class="amc-upd-note">${t('updFirefox')}</span><button type="button" class="amc-upd-later">${t('updLater')}</button>` :
        `<button type="button" class="amc-upd-later">${t('updLater')}</button><a class="amc-upd-get" href="${data.url}" target="_blank"><i class="fa-solid fa-download"></i> ${t('downloadLatest')}</a>`}</div>`,
      () => localStorage.setItem('amc-update-seen', data.latest));
    if (isFx) return;
    bgAsk('env').then(env => {
      const foot = document.querySelector('#amc-update .amc-upd-foot');
      if (!foot || !env || env.type !== 'development') return;
      const get = foot.querySelector('.amc-upd-get');
      get.className = 'amc-upd-later';
      get.innerHTML = `<i class="fa-solid fa-download"></i> ${t('updManual')}`;
      const now = document.createElement('button');
      now.type = 'button';
      now.className = 'amc-upd-get';
      now.innerHTML = `<i class="fa-solid fa-bolt"></i> ${t('updNow')}`;
      now.addEventListener('click', () => runUpdater(data.latest));
      foot.append(now);});}
  const toggleBtn = document.getElementById("toggleButton");
  toggleBtn.title = amcCN("展开小工具", "Show Widget");
  toggleBtn.addEventListener("click", () => {
    statusDiv.classList.toggle("minimized");
    const isOpen = !statusDiv.classList.contains("minimized");
    toggleBtn.title = isOpen ? amcCN("收起小工具", "Hide Widget") : amcCN("展开小工具", "Show Widget");
    if (isOpen) {
      const defaultTab = localStorage.getItem('awa-opt-default-tab') || 'artifacts';
      const tabBtn = statusDiv.querySelector(`.tab-button[data-tab="${defaultTab}"]`);
      if (tabBtn) tabBtn.click();
      if (statusDiv.rescue) setTimeout(statusDiv.rescue, 0);}});
  if (typeof has_epsilon_rewards !== 'undefined' && has_epsilon_rewards) {
    const drpRow = `<div class="drp-row"><span class="num">${epsilon_balance.toLocaleString()}</span><span class="amc-unit">DRP</span></div>`;
    statusDiv.querySelector(".bottom-row").insertAdjacentHTML('afterend', drpRow);}
  const optsPopup = document.createElement('div');
  const modalOverlay = document.createElement('div');
  modalOverlay.id = 'modalOverlay';
  modalOverlay.className = 'modal-overlay hidden';
  toRoot(modalOverlay);
  optsPopup.id = 'optionsPopup';
  optsPopup.className = 'options-popup hidden';
  optsPopup.innerHTML = `
  <div class="popup-header">
    <span class="options-title-span">${t('optionsTitle')}</span>
    <button type="button" id="checkUpdateBtn">${t('checkUpdate')}</button>
  </div>
  <div class="popup-body">
    <div class="amc-opt-group">
      <div class="amc-opt-group-title lbl-grp-general">${t('grpGeneral')}</div>
      <div class="toggle-row">
        <span class="toggle-label lbl-language">${t('language')}</span>
        <select id="optLanguageSelect">${Object.keys(translations).map(k => `<option value="${k}">${k}</option>`).join('')}</select>
      </div>
      <div class="toggle-row">
        <span class="toggle-label lbl-pill">${t('pillStyle')}</span>
        <div class="amc-segmented" id="optPillStyle"><button type="button" data-value="hud">${t('pillHud')}</button><button type="button" data-value="compact">${t('pillCompact')}</button></div>
      </div>
      <div class="toggle-row">
        <span class="toggle-label lbl-default-tab">${t('defaultTab')}</span>
        <select id="optDefaultTab">${TABS.map(x => `<option value="${x.id}">${plain(t(x.key))}</option>`).join('')}</select>
      </div>
    </div>
    <div class="amc-opt-group">
      <div class="amc-opt-group-title lbl-grp-reminders">${t('grpReminders')}</div>
      <div class="toggle-row">
        <span class="toggle-label lbl-steam-reminder">${t('steamReminder')}</span>
        <label class="switch"><input type="checkbox" id="optSteamToggle"><span class="slider"></span></label>
      </div>
      <div class="toggle-row">
        <span class="toggle-label lbl-discount-reminder">${t('discountReminder')}</span>
        <label class="switch"><input type="checkbox" id="optDiscountToggle"><span class="slider"></span></label>
      </div>
    </div>
    <div class="amc-opt-group">
      <div class="amc-opt-group-title lbl-grp-display">${t('grpDisplay')}</div>
      <div class="toggle-row">
        <span class="toggle-label lbl-theme">${t('themeLabel')}</span>
        <div class="amc-segmented" id="optTheme"><button type="button" data-value="dark">${t('themeDark')}</button><button type="button" data-value="light">${t('themeLight')}</button></div>
      </div>
      <div class="toggle-row">
        <span class="toggle-label lbl-uk-srp">${t('ukSrp')}</span>
        <label class="switch"><input type="checkbox" id="ukSrpToggle"><span class="slider"></span></label>
      </div>
      <div class="toggle-row">
        <span class="toggle-label lbl-font-family">${t('fontFamily')}</span>
        <select id="optFontFamily">
${[['Rajdhani', 'Rajdhani (Default)'], ['Chakra Petch'], ['Exo 2'], ['Titillium Web'], ['Inter'], ['Roboto'], ['Open Sans'], ['Lato'], ['Oswald'], ['Noto Sans TC'], ['Noto Sans JP']]
  .map(([v, l]) => `          <option value="${v}">${l || v}</option>`).join('\n')}
        </select>
      </div>
      <div class="toggle-row">
        <span class="toggle-label lbl-font-size">${t('fontSize')}</span>
        <select id="optFontSize">
${[12, 13, 14, 15, 16, 17, 18, 20, 22].map(n => `          <option value="${n}px">${n}px${n === 14 ? ' (Default)' : ''}</option>`).join('\n')}
        </select>
      </div>
    </div>
  </div>
  <div class="popup-footer">
    <div class="version-label">AWA Megumin's Alien Center v<span id="currentVersion"></span></div>
    <button type="button" id="optsSaveBtn">${t('save')}</button>
  </div>
`;
  toRoot(optsPopup);
  const optsBtn = document.getElementById('optionsButton');
  optsBtn.addEventListener('click', () => {
    modalOverlay.classList.toggle('hidden');
    optsPopup.classList.toggle('hidden');
    if (!optsPopup.classList.contains('hidden') && optsPopup.rescue) {
      setTimeout(optsPopup.rescue, 0);}});
  modalOverlay.addEventListener('click', () => {
    modalOverlay.classList.add('hidden');
    optsPopup.classList.add('hidden');});
  makeDraggable(optsPopup, optsPopup.querySelector('.popup-header'), 'optsPopup-pos');
  const defaultTabSelect = document.getElementById('optDefaultTab');
  defaultTabSelect.value = localStorage.getItem('awa-opt-default-tab') || 'artifacts';
  const fontFamilySelect = document.getElementById('optFontFamily');
  fontFamilySelect.value = localStorage.getItem('awa-opt-font') || 'Rajdhani';
  const fontSizeSelect = document.getElementById('optFontSize');
  fontSizeSelect.value = localStorage.getItem('awa-opt-font-size') || '14px';
  function getPref(k, def) { const v = localStorage.getItem(k); return v === null ? def : v === 'true'; }
  function setPref(k, v) { localStorage.setItem(k, v ? 'true' : 'false'); }
  const toggleSteam = document.getElementById('optSteamToggle');
  const toggleDiscount = document.getElementById('optDiscountToggle');
  const toggleUkSrp = document.getElementById('ukSrpToggle');
  const langSelect = document.getElementById('optLanguageSelect');
  toggleSteam.checked = getPref('awa-opt-steam-reminder', true);
  toggleDiscount.checked = getPref('awa-opt-discount-reminder', true);
  toggleUkSrp.checked = getPref('awa-opt-uk-srp', false);
  langSelect.value = currentLang;
  langSelect.addEventListener('change', (e) => applyLanguage(e.target.value));
  document.getElementById('currentVersion').textContent = CURRENT_VERSION;
  const segSet = (id, val) => optsPopup.querySelectorAll(`#${id} button`).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.value === val)));
  const segGet = (id) => optsPopup.querySelector(`#${id} button[aria-pressed="true"]`)?.dataset.value;
  optsPopup.querySelectorAll('.amc-segmented').forEach(seg => seg.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-value]');
    if (b) segSet(seg.id, b.dataset.value);}));
  segSet('optPillStyle', localStorage.getItem('amc-ui-pill') || 'hud');
  segSet('optTheme', localStorage.getItem('amc-ui-theme') || 'dark');
  function applyModes() {
    megRoot.classList.toggle('amc-compact-pill', localStorage.getItem('amc-ui-pill') === 'compact');
    megRoot.classList.toggle('amc-light', localStorage.getItem('amc-ui-theme') === 'light');}
  applyModes();
  
  function applyFontSettings(family, size) {
    megRoot.style.setProperty('--amc-font-size', size || '14px');
    if (!family || family === 'Rajdhani') {
      megRoot.style.removeProperty('--amc-font');
      return;}
    const linkId = 'awa-font-' + family.replace(/\s+/g, '-');
    if (!document.getElementById(linkId)) {
      const link = document.createElement('link');
      link.id = linkId;
      link.rel = 'stylesheet';
      link.href = `https://fonts.googleapis.com/css2?family=${family.replace(/ /g, '+')}:wght@400;600;700&display=swap`;
      document.head.appendChild(link);}
    megRoot.style.setProperty('--amc-font', `"${family}", 'Rajdhani', 'Segoe UI', sans-serif`);}

  applyLanguage(currentLang);
  applyFontSettings(localStorage.getItem('awa-opt-font'), localStorage.getItem('awa-opt-font-size'));
  document.getElementById('checkUpdateBtn').addEventListener('click', async () => {
    try { showUpdate(await fetchVersionInfo(), true); } catch (err) { console.debug("Version check failed", err); }});
  function applyLanguage(lang) {
    cachedReminders = null;
    currentLang = lang;
    const settingsIcon = megRoot.querySelector('#optionsButton');
    if (settingsIcon) settingsIcon.title = amcCN('设置', 'Options');
    const widgetToggle = megRoot.querySelector('#toggleButton');
    if (widgetToggle) widgetToggle.title = widgetToggle.closest('.minimized')
      ? amcCN('展开小工具', 'Show Widget') : amcCN('收起小工具', 'Hide Widget');
    localStorage.setItem('awa-opt-language', lang);
    const setText = (sel, key) => { const el = megRoot.querySelector(sel); if (el) el.textContent = t(key); };
    setText('#optionsPopup .options-title-span', 'optionsTitle');
    setText('#optionsPopup .lbl-language', 'language');
    setText('#optionsPopup .lbl-steam-reminder', 'steamReminder');
    setText('#optionsPopup .lbl-discount-reminder', 'discountReminder');
    setText('#optionsPopup .lbl-uk-srp', 'ukSrp');
    setText('#optionsPopup .lbl-default-tab', 'defaultTab');
    setText('#optionsPopup .lbl-font-family', 'fontFamily');
    setText('#optionsPopup .lbl-font-size', 'fontSize');
    setText('#optionsPopup .lbl-grp-general', 'grpGeneral');
    setText('#optionsPopup .lbl-grp-reminders', 'grpReminders');
    setText('#optionsPopup .lbl-grp-display', 'grpDisplay');
    setText('#optionsPopup .lbl-pill', 'pillStyle');
    setText('#optPillStyle [data-value="hud"]', 'pillHud');
    setText('#optPillStyle [data-value="compact"]', 'pillCompact');
    setText('#optionsPopup .lbl-theme', 'themeLabel');
    setText('#optTheme [data-value="dark"]', 'themeDark');
    setText('#optTheme [data-value="light"]', 'themeLight');
    setText('#optsSaveBtn', 'save');
    setText('#checkUpdateBtn', 'checkUpdate');
    TABS.forEach(x => {
      const label = plain(t(x.key));
      const btn = statusDiv.querySelector(`.tab-button[data-tab="${x.id}"]`);
      if (btn) {
        btn.title = label;
        btn.setAttribute('aria-label', label);
        const span = btn.querySelector('.amc-tab-label');
        if (span) span.textContent = label;}
      const opt = megRoot.querySelector(`#optDefaultTab option[value="${x.id}"]`);
      if (opt) opt.textContent = label;});
    statusDiv.querySelectorAll('.amc-hud-badge').forEach(b => {
      const lbl = b.querySelector('.amc-hud-label');
      if (lbl) lbl.textContent = t(HUD[b.dataset.hud].key);});
    renderWidget();
    updatetabContentMEG(currentTab);
    renderReminders();}
  document.getElementById('optsSaveBtn').addEventListener('click', () => {
    setPref('awa-opt-steam-reminder', toggleSteam.checked);
    setPref('awa-opt-discount-reminder', toggleDiscount.checked);
    setPref('awa-opt-uk-srp', toggleUkSrp.checked);
    const chosenLang = langSelect.value;
    localStorage.setItem('awa-opt-default-tab', defaultTabSelect.value);
    localStorage.setItem('amc-ui-pill', segGet('optPillStyle') || 'hud');
    localStorage.setItem('amc-ui-theme', segGet('optTheme') || 'dark');
    applyModes();
    const chosenFont = fontFamilySelect.value;
    const chosenSize = fontSizeSelect.value;
    localStorage.setItem('awa-opt-font', chosenFont);
    localStorage.setItem('awa-opt-font-size', chosenSize);
    applyFontSettings(chosenFont, chosenSize);
    applyLanguage(chosenLang);
    modalOverlay.classList.add('hidden');
    optsPopup.classList.add('hidden');
    statusDiv.classList.add('minimized');
    toggleBtn.title = amcCN("展开小工具", "Show Widget");});
  function formatNumber(num) {
    const n = parseFloat(num);
    const f = n.toFixed(2);
    return f.endsWith('.00') ? String(Math.round(n)) : f;}
  function calculateArp(base, multiplier) {
    if (base === 50 && Math.abs(multiplier - 1.1) < 0.001) {return 56;}
    return Math.ceil(base * multiplier);}
  function extractCalendarReward(day, root) {
    const cell = root.querySelector(`.calendar-rewards__day[data-day="${day}"]`);
    if (!cell) return "";
    const rv = cell.querySelector(".calendar-rewards__reward");
    const img = rv.querySelector("img");
    if (img && !img.src.includes("AW-calendar-reward.svg")) {
      const tip = img.dataset.bsTitle || img.getAttribute("data-bs-title") || img.getAttribute("title") || "";
      return tip || cell.textContent.trim();}
    if (img && img.src.includes("AW-calendar-reward.svg")) {
      const base = cell.querySelector("span")?.textContent.trim() || "0";
      const bonusEl = rv.querySelector(".calendar-rewards__reward-bonus")?.textContent.trim();
      if (bonusEl) {
        const sign = bonusEl[0], num = bonusEl.slice(1).trim();
        return `${base} ${sign} ${num} ARP`;}
      return `${base} ARP`;}
    const fragH1 = cell.querySelector("span.calendar-rewards__reward-fragments");
    if (fragH1) { return `${fragH1.textContent.trim()} Fragments`; }
    const tip2 = img?.dataset.bsTitle || img?.getAttribute("title");
    if (tip2) { if (tip2.includes("DRP")) { return `<span class="drp-reward">${tip2}</span>`; } return tip2; }
    return cell.textContent.trim();}
  function reloadCalendarData() {
    const sec = document.getElementById('calendarSection');
    if (!sec) return;
    let loader = sec.querySelector('#calendarLoading');
    if (!loader) {
      loader = document.createElement('div');
      loader.id = 'calendarLoading';
      loader.textContent = amcCN("正在加载日历数据…", 'Loading calendar data…');
      sec.innerHTML = '';
      sec.appendChild(loader);}
    const ifr = document.createElement('iframe');
    Object.assign(ifr.style, {
      position: 'fixed',
      top: 0,
      left: 0,
      width: '1px',
      height: '1px',
      opacity: 0,
      pointerEvents: 'none',
      zIndex: -1});
    ifr.src = `${location.origin}/control-center`;
    document.body.appendChild(ifr);
    const fill = (day, streakN, cal, streakTxt) => {
      sec.querySelector('#calendarLoading').outerHTML = `
                <table class="quest-table">
                  <tr><td>${t('calendarDay')}</td><td>${day}</td><td>${rwd(cal)}</td></tr>
                  <tr><td>${t('loginStreak')}</td><td>${streakN > 0 ? streakN : 0}</td><td>${rwd(streakN > 0 ? streakTxt : t("logoutRelogin"))}</td></tr>
                </table>`;
      document.body.removeChild(ifr);};
    ifr.onload = () => {
      const d = ifr.contentDocument;
      const w = ifr.contentWindow;
      w.scrollTo(0, d.body.scrollHeight);
      let tries = 0;
      (function poll() {
        const dayCount = (w.monthly_logins && w.monthly_logins.count) || 0;
        const streakCount = (w.consecutive_logins && w.consecutive_logins.count) || 0;
        const baseExtra = (w.monthly_logins && w.monthly_logins.extra_arp) || 10;
        const calBonus = calB();
        const langMult = arpMul();
        tries++;
        if (dayCount > 28) {
          const totalCal = Math.ceil((baseExtra + calBonus) * langMult);
          const totalStreak = Math.ceil((streakCount + calBonus) * langMult);
          fill(dayCount, streakCount, `${baseExtra} + ${totalCal - baseExtra} ARP`, `${streakCount} + ${totalStreak - streakCount} ARP`);
          return;}
        const cards = Array.from(d.querySelectorAll('.user-profile__profile-card'));
        const daily = cards.find(c => c.querySelector('h3')?.textContent.includes('28-Day Daily Login Rewards'));
        const streak = cards.find(c => c.querySelector('h3')?.textContent.includes('7-Day Streak Rewards'));
        const dayCell = daily?.querySelector(`.calendar-rewards__day[data-day="${dayCount}"]`);
        if (dayCount > 0 && daily && streak && dayCell) {
          fill(dayCount, streakCount, extractCalendarReward(dayCount, daily), extractCalendarReward(streakCount, streak));
          return;
        } else if (tries < 30) {
          setTimeout(poll, 200);
        } else {
          loader.textContent = t('calendarDataNotFound');
          document.body.removeChild(ifr);}}());};}
  function getFragmentFallback() {
    const el = document.querySelector(".user-status-fragment__balance") ||
      document.querySelector(".fragment-count");
    if (el) {
      const txt = el.textContent.replace(/,/g, "").trim();
      const num = parseInt(txt, 10);
      return isNaN(num) ? 0 : num;}
    return 0;}
  function buildBonusTable() {
    if (!fragment_balance) fragment_balance = getFragmentFallback();
    const items = [
      { id: 'bonusCalendar', label: t('bonusCalendar'), value: calB(), suffix: "ARP", plus: true },
      { id: 'bonusDiscord', label: t('bonusDiscord'), value: artifactsBonus.discord, suffix: "ARP", plus: true },
      { id: 'bonusSteam', label: t('bonusSteam'), value: artifactsBonus.steam, suffix: "ARP", plus: true },
      { id: 'bonusTwitch', label: t('bonusTwitch'), value: artifactsBonus.twitch, suffix: "ARP", plus: true },
      { id: 'bonusTimesite', label: t('bonusTimesite'), value: artifactsBonus.timesite, suffix: "ARP", plus: true },
      { id: 'bonusAllARP', label: t('bonusAllARP'), value: allPct(), suffix: "%", plus: true },
      { id: 'bonusDiscount', label: t('bonusDiscount'), value: discPct(), suffix: "%", plus: false },
      { id: 'bonusPlaytime', label: t('bonusPlaytime'), value: artifactsBonus.playtime, suffix: "%", plus: true },
      { id: 'bonusFrag', label: t('bonusFrag'), value: fragment_balance, suffix: "", plus: null }];
    return `<table class="bonus-table">${items.map(it => {
      let disp = it.value == null
        ? '…'
        : (it.plus === true ? '+' + formatNumber(it.value)
          : it.plus === false ? '-' + formatNumber(it.value)
            : formatNumber(it.value));
      const cls = ((it.plus === true || it.plus === false) && parseFloat(it.value) !== 0)
        ? 'bonus-bg bonus-nonzero'
        : 'bonus-bg';
      return `
         <tr class="bonus-row">
           <td class="bonus-label">${noEmo(it.label)}</td>
           <td class="bonus-value">
             <span id="${it.id}" class="${cls}">${disp}</span>
           </td>
           <td class="bonus-suffix">${it.suffix}</td>
         </tr>
       `;
    }).join('')}</table>`;}
  function buildArtifactsHtml() {
    let html = `<div class="section-title">${t('artifactInfo')}</div>`;
    html += buildBonusTable();
    html += `
  <div class="section-title">
    <a href="https://${location.host}/user-artifacts-room" target="_blank">${noEmo(t('equippedArtifacts'))}</a>
    <button type="button" id="refreshArtifactsBtn" title="H\`erkow Warrior Script"><i class="fa-solid fa-rotate"></i>${t('resetTimer')}</button>
  </div>
  <table id="equippedTable" class="quest-table amc-rows">
    <tbody>
      <tr><td>${t('loadingArtifacts')}</td><td>　</td></tr>
    </tbody>
  </table>`;
    html += `
        <div class="section-title">Artifact Sets</div>
        <div class="awa-artset-grid">
${[['8b85ba9624917a5bde5f67dee4ddd28c', '#ffcb3c', 'First Contact'], ['0d1f6e7b6b2cdb404ada1aa695e53697', '#c084fc', 'The Stanley Excavation'],
   ['bf925468126968e17a44d5346b805810', '#a3e635', 'Zorathian Renaissance'], ['adf1905027b36b4e8e7e0c5271385fea', '#00f2fe', 'Braxtine Garden']]
  .map(([img, c, name]) => `          <a href="#" class="awa-artset-card artset-link" style="--set:${c}" data-img="https://media.alienwarearena.com/media/${img}.png"><span class="artset-name">${name}</span><span class="artset-icon"><i class="fa-solid fa-image"></i></span></a>`).join('\n')}
        </div>
        <div class="amc-artset-hint">Click a set to view its effects and required artifacts.</div>
    `;
    html += `
        <details class="issues-details main-issues" open>
          <summary>${t('artifactIssues')}</summary>
          <div class="issue-item">
            <div class="issue-title">${t('upgradeArtifact')}</div>
            <div class="issue-method">${t('upgradeArtifactDesc')}</div>
          </div>
          <details class="issues-details">
            <summary>${t('baliFAQ')}</summary>
            <div class="issue-item">
              <div class="issue-method">${t('baliFAQDesc')}</div>
            </div>
          </details>
          <details class="issues-details">
            <summary>${t('chaiFAQ')}</summary>
            <div class="issue-item">
              <div class="issue-method">${t('chaiFAQDesc1')}</div>
            </div>
            <div class="issue-item">
              <div class="issue-method">${t('chaiFAQDesc2')}</div>
            </div>
            <div class="issue-item">
              <div class="issue-method">${t('chaiFAQDesc3')}</div>
            </div>
          </details>
          <details class="issues-details">
            <summary>${t('pnFAQ')}</summary>
            <div class="issue-item">
              <div class="issue-method">${t('pnFAQDesc1')}</div>
            </div>
            <div class="issue-item">
              <div class="issue-method">${t('pnFAQDesc2')}</div>
            </div>
            <div class="issue-item">
              <div class="issue-title">${t('pnFAQTitle')}</div>
              <div class="issue-method">${t('pnFAQAnswer')}</div>
            </div>
          </details>
          <details class="issues-details">
            <summary>${t('fluxFAQ')}</summary>
            <div class="issue-item">
              <div class="issue-method">${t('fluxFAQDesc')}</div>
            </div>
          </details>
          <details class="issues-details">
            <summary>${t('discountFAQ')}</summary>
            <div class="issue-item">
              <div class="issue-method">${t('discountFAQDesc')}</div>
            </div>
            <div class="issue-item">
              <div class="issue-title">${t('discountFAQTitle')}</div>
              <div class="issue-method">${t('discountFAQAnswer')}</div>
            </div>
          </details>
        </details>
    `;
    return skin(html);}
  function buildSpecialEventsHtml() {
    let ceRows = "";
    if (communityEventsData.length > 0) {
      communityEventsData.forEach((ce, idx) => {
        ceRows += `
          <tr>
            <td><a href="${ce.link}" target="_blank">${t('communityEvent')}${communityEventsData.length > 1 ? ` ${idx + 1}` : ''}</a></td>
            <td id="seCommunityEventStatus_${idx}">…</td>
            <td id="seCommunityEventTimer_${idx}">…</td>
          </tr>
        `;});
    } else {
      ceRows = `
          <tr>
            <td>${t('communityEvent')}</td>
            <td id="seCommunityEventStatus_0"></td>
            <td id="seCommunityEventTimer_0"></td>
          </tr>
      `;}
    return `
        <div class="section-title">${noEmo(t('specialEvents'))}</div>
        <table class="quest-table amc-rows" id="specialEventsTable">
          <tr>
            <td><a href="https://${location.host}/marketplace/game-vault" target="_blank">${t('gameVault')}</a></td>
            <td id="seGameVaultStatus">…</td>
            <td id="seGameVaultTimer">…</td>
          </tr>
${ceRows}
          <tr>
            <td>${t('promotionalCalendar')}</td>
            <td id="sePromoCalStatus">…</td>
            <td id="sePromoCalTimer">…</td>
          </tr>
          <tr>
            <td>${t('weeklyPromotionalCalendar')}</td>
            <td id="seWeeklyPromoCalStatus">…</td>
            <td id="seWeeklyPromoCalTimer">…</td>
          </tr>
        </table>
      `;}
  function buildArpDetailsHtml() {
    let html = `<div id="questsSection" class="amc-bento"><div class="amc-state">${t('loadingQuests')}</div></div>`;
    html += buildSpecialEventsHtml();
    return html;}
  function buildQuestsTable(data) {
    if (!data.length) return t('noneFound') || "None found.";
    let tbl = `<table class="quest-table">`;
    data.forEach(r => {
      const aocAttr = (r.awardOnClick === "true") ? ' data-award-on-click="true"' : "";
      const qidAttr = r.questId ? ` data-quest-id="${r.questId}"` : "";
      const rewardCell = r.status === "❌" ? "" : rwd(r.reward);
      const titleContent = `<span class="quest-title" ${aocAttr}${qidAttr}>${r.title}</span>`;
      tbl += `<tr data-done="${r.status === "✅" ? 1 : 0}">
        <td>${titleContent}</td>
        <td>${r.status}</td>
        <td>${rewardCell}</td>
      </tr>`;});
    tbl += `</table>`;
    return tbl;}
  function buildQuestsHtml(htmlText) {
    const doc = new DOMParser().parseFromString(htmlText, 'text/html');
    let dailyCard = Array.from(doc.querySelectorAll('.user-profile__profile-card')).find(c => c.textContent.includes("Daily Quests"));
    const dailyRows = [];
    if (dailyCard) {
      dailyCard.querySelectorAll('.card-table-row').forEach(r => {
        const questEl = r.querySelector('.quest-title');
        const title = questEl?.textContent.trim() || t('unknownQuest') || "Unknown Quest";
        const aoc = questEl?.dataset.awardOnClick || questEl?.dataset.awardonclick || "false";
        const qid = questEl?.dataset.questId || questEl?.dataset.questid || "";
        const sp = r.querySelectorAll('span.quest-item-progress');
        let stat = Array.from(sp).some(s => s.textContent.includes("Complete")) ? "✅" : "❌";
        let rewardSpan = null;
        if (sp.length >= 2) {
          rewardSpan = sp[sp.length - 1];
        } else if (sp.length === 1 && !sp[0].textContent.includes("Complete")) {
          rewardSpan = sp[0];}
        let rew = "";
        if (rewardSpan) {
          rew = rewardSpan.textContent.trim().replace(/\s+/g, ' ');
          if (!rew.includes("ARP")) rew += " ARP";
        } else {
          const altReward = r.querySelector('a.text-info');
          if (altReward && altReward.href && altReward.href.includes("my-rewards")) {
            stat = "✅";
            let baseText = altReward.textContent.trim().replace(/\s+/g, ' ');
            let baseMatch = baseText.match(/^(\d+)/);
            if (baseMatch) {
              let base = parseInt(baseMatch[1], 10);
              let multi = arpMul();
              let special = typeof calculateArp === 'function' ? calculateArp(base, multi) : base;
              let extra = special - base;
              rew = extra > 0 ? `${base} + ${extra} ARP` : `${base} ARP`;
            } else {
              rew = baseText;
              if (!rew.includes("ARP")) rew += " ARP";
            }
          }
        }
        dailyRows.push({ title, status: stat, reward: rew, awardOnClick: aoc, questId: qid });});}
    const qd = dailyRows.filter(r => r.status === "✅").length;
    let html = `<div class="amc-bento-card amc-card--quests" data-state="${dailyRows.length && qd === dailyRows.length ? 'done' : 'todo'}">` +
      `<div class="amc-card-head"><span class="amc-card-title">${noEmo(t('dailyQuests'))}</span><span class="countdown" data-type="cd04"></span><span class="amc-card-stat">${qd}/${dailyRows.length}</span></div>` +
      buildQuestsTable(dailyRows) + `</div>`;
    let mArp = htmlText.match(/"timeOnSiteArp":\s*(\d+)/);
    let mCap = htmlText.match(/"timeOnSiteCap":\s*(\d+)/);
    let tos = null;
    if (mArp && mCap) {
      const got = +mArp[1], cap = +mCap[1];
      tos = [got, cap];
      html += `<div class="amc-bento-card amc-card--site timesite-col" data-state="${got >= cap ? 'done' : 'todo'}">` +
        `<div class="amc-card-head"><span class="amc-card-title">${noEmo(t('timeOnSite'))}</span></div>${gauge(got, cap)}</div>`;
    } else {
      html += `<div class="amc-bento-card amc-card--site timesite-col"><div class="amc-card-head"><span class="amc-card-title">${noEmo(t('timeOnSite'))}</span></div>` +
        `<div class="amc-gauge"><b class="amc-gauge-value">—</b></div></div>`;}
    html += `<div class="amc-bento-card amc-card--twitch twitch-col">` +
      `<div class="amc-card-head"><span class="amc-card-title">${noEmo(t('watchTwitch'))}</span></div>` +
      `<i id="openTwitchWidgetBtn" class="fa-solid fa-list-ul" title="Streamer List"></i>` +
      `<div id="twitchDynamicInfo">${t('loadingInfo')}</div></div>`;
    let steamCard = Array.from(doc.querySelectorAll('.user-profile__profile-card')).find(c => c.textContent.includes("Steam Quests"));
    const steamRows = [];
    if (steamCard) {
      steamCard.querySelectorAll('.card-table-row').forEach(r => {
        const td = r.querySelector('.quest-list__quest-details > div');
        const title = td?.textContent.trim() || t('unknownQuest') || "Unknown Quest";
        const st = r.querySelector("[id^='control-center__steam-quest-status']")?.textContent.trim();
        const stat = st === "Complete" ? "✅" : "❌";
        let rw = r.querySelector("[id^='control-center__steam-quest-reward']")?.textContent.trim() || "";
        if (stat === "❌") rw = "";
        steamRows.push({ title, status: stat, reward: rw });});}
    const sd = steamRows.filter(r => r.status === "✅").length;
    html += `<div class="amc-bento-card amc-card--steam" id="amc-steam-card" data-state="${steamRows.length && sd === steamRows.length ? 'done' : 'todo'}">` +
      `<div class="amc-card-head"><span class="amc-card-title">${noEmo(t('steamQuests'))}</span><span class="countdown" data-type="cdMon"></span><span class="amc-card-stat">${sd}/${steamRows.length}</span></div>` +
      buildQuestsTable(steamRows) + `</div>`;
    html += `<div class="amc-cal-strip"><div class="amc-card-head"><span class="amc-card-title">${noEmo(t('dailyCalendar'))}</span><span class="countdown" data-type="cd00"></span></div>` +
      `<div id="calendarSection"><div id="calendarLoading">${t('loadingCalendarData')}</div></div></div>`;
    const hud = {};
    if (dailyCard) hud.quests = [qd, dailyRows.length];
    if (steamCard) hud.steam = [sd, steamRows.length];
    if (tos) hud.site = tos;
    hudSave(hud);
    return html;}
  function buildInfoHtml() {
    const tierNow = typeof arp_tier !== 'undefined' ? +arp_tier : -1;
    const TIERS = [['0/1', 1, 'Lunar', 0], ['2', 2, 'Planetary', 2500], ['3', 3, 'Solar', 7000], ['4', 4, 'Galactic', 12000], ['5', 5, 'Interstellar', 18000]];
    const table = `
      <table class="info-table amc-rows">
        <thead><tr><th>TIER</th><th>${t('name')}</th><th>${t('tierUnlock')}</th></tr></thead>
        <tbody>${TIERS.map(([lbl, n, name, range]) => `<tr${tierNow === n || (n === 1 && tierNow === 0) ? ' class="is-current"' : ''}>` +
          `<td><span class="amc-tier-chip amc-tier-chip--mini" data-tier="${n}">T${lbl}</span></td><td>${name}</td><td>${range.toLocaleString()} <small>ARP</small></td></tr>`).join('')}</tbody>
      </table>
    `;
    const links = `
      <div class="section-title">${t('awaInfos')}</div>
      <div class="info-links">
    <div class="meguscript">ᴍᴇɢᴜꜱᴄʀɪᴩᴛ</div>
    <div><i class="amc-mark amc-mark--gift"></i><a href="https://docs.google.com/spreadsheets/d/1VCzq6Trwc9T_wEsvTANpL7yy8FaJ6psSsKYn4O4riw8/edit?gid=146458480"
               target="_blank" style="color:#01f5ff;text-decoration:none;">AWA Megumin's Tools</a></div>
    <div><i class="amc-mark amc-mark--steam"></i><a href="/ucf/show/2167784/"
               target="_blank" style="color:#01f5ff;text-decoration:none;">Artifact List</a></div>
    <div><i class="amc-mark amc-mark--pack"></i><a href="https://discord.com/channels/97149047281827840/1226927088678867134/1226928672208846868"
               target="_blank" style="color:#01f5ff;text-decoration:none;">Artifact FAQ (Discord)</a></div>
  </div>
      <details class="issues-details main-issues" open>
    <summary>${t('awaFAQ')}</summary>
        <details class="issues-details">
          <summary>${amcCN("⚠️ 每日日历常见问题", "⚠️ Daily Calendar FAQ")}</summary>
          <div class="issue-item">
            <div class="issue-title">${amcCN("看不到 7 天登录奖励或每日登录记录", "Missing 7-Day Login Rewards／Missing Daily Login Entry")}</div>
            <div class="issue-method">${amcCN("🔻 28 天登录日历<i>（即月度日历）</i>中可能有非 ARP 奖励<i>（如边框、碎片等）</i>。", "🔻 Your 28-Day Login <i>(aka Monthly Calendar)</i> has a non-ARP Reward <i>(Eg. Borders, Fragments, etc)</i>")}</div>
            <div class="issue-method">${amcCN("🔻 请<b>退出账号后重新登录</b>。", "🔻 <b>Logout-Relogin</b>.")}</div>
          </div>
        </details>
        <details class="issues-details">
          <summary>${amcCN("⚠️ Steam 任务与社区活动常见问题", "⚠️ Steam Quests &amp; Community Events FAQ")}</summary>
          <div class="issue-item">
            <div class="issue-title">${amcCN("检测不到游戏、无法开始任务或无法参加活动", "Not detecting game / Can't start quest / Can't join event")}</div>
            <div class="issue-method">${amcCN("🔻 <b>运行游戏</b> 6–15 分钟。", "🔻 <b>Play the game</b> for 6–15 min.")}</div>
            <div class="issue-method">${amcCN("🔻 将任意<b>免费游戏或 DLC</b> 添加到游戏库。", "🔻 <b>Add any F2P</b> Game or DLC.")}</div>
            <div class="issue-method">${amcCN("🔻 将 Steam 个人资料设为公开。", "🔻 Set Steam Profile as Public")}</div>
            <div class="issue-method">${amcCN("　🔸 我的个人资料 ➡️ 公开", "　🔸 My Profile ➡️ Public")}</div>
            <div class="issue-method">${amcCN("　🔸 游戏详情 ➡️ 公开", "　🔸 Game Details ➡️ Public")}</div>
            <div class="issue-method">${amcCN("　🔸 取消勾选“始终将我的游戏总时长保密…”", "　🔸 Always keep my total playtime private… ➡️ UNCHECK!")}</div>
            <div class="issue-method">${amcCN("🔻 完成上述操作后，<b>至少等待 1 小时</b>，再点击<b>“检查游戏”</b>。", "🔻 <b>1+ hour</b> after above methods, <b>retry \"Check Game\" button</b>")}</div>
          </div>
          <div class="issue-item">
            <div class="issue-title">${amcCN("1 小时后进度条仍未更新 <i>（仅限 Steam 任务）</i>", "Progress bar no updates after 1 hour <i>(Steam Quests only)</i>")}</div>
            <div class="issue-method">${amcCN("🔻 <b>等待至少 1 小时</b>，再查看进度条是否有变化。", "🔻 <b>Wait 1+ hours</b> to see if progress bar is advancing or not.")}</div>
            <div class="issue-method">${amcCN("🔻 记得<b>退出游戏</b>，以便更新进度。", "🔻 <b>Remember to close game</b> for it to be updated.")}</div>
          </div>
          <div class="issue-item">
            <div class="issue-title">${amcCN("1 小时后进度条仍未更新 <i>（仅限社区活动）</i>", "Progress bar no updates after 1 hour <i>(Community Event only)</i>")}</div>
            <div class="issue-method">${amcCN("🔻 <b>等待 1–2 小时</b>后再查看进度条是否有变化<i>（每小时更新一次）</i>。", "🔻 <b>Wait at least 1–2 hours</b> <i>(updates hourly)</i> to see if progress bar is advancing or not.")}</div>
          </div>
        </details>
      </details>
      `;
    return skin(table + links);}
  function fetchControlCenterData() {
    fetch(`${location.origin}/control-center`, { credentials: 'same-origin' })
      .then(r => r.ok ? r.text() : Promise.reject(r.status))
      .then(txt => {
        const h = document.querySelector('#questsSection').previousElementSibling;
        if (h?.classList.contains('section-title')) h.remove();
        document.getElementById("questsSection").innerHTML = buildQuestsHtml(txt);
        const openBtn = document.getElementById("openTwitchWidgetBtn");
        if (openBtn) {
          openBtn.addEventListener("click", (e) => {
            e.preventDefault();
            createTwitchWidget();});}
        adjustSteamRewards();
        reloadCalendarData();
        updateCountdowns();
        try {
          const ccDoc = new DOMParser().parseFromString(txt, 'text/html');
          
          let s = "";
          let a = 0;
          
          try {
            const liveStatus = document.querySelector("#control-center__twitch-arp-status");
            if (liveStatus) s = liveStatus.textContent.trim();
            const liveArp = document.querySelector("#control-center__twitch-arp");
            if (liveArp) a = +(liveArp.textContent.replace(/,/g, '').trim()) || 0;
          } catch(e) {}

          if (a === 0) {
            const statusEls = ccDoc.querySelectorAll("#control-center__twitch-arp-status, [id^='control-center__twitch-arp-status']");
            for (let el of statusEls) {
              const t = el.textContent.trim();
              if (t) { s = t; break; }
            }
            const arpEls = ccDoc.querySelectorAll("#control-center__twitch-arp, [id^='control-center__twitch-arp']");
            for (let el of arpEls) {
              const v = +(el.textContent.replace(/,/g, '').trim());
              if (v > 0) { a = v; break; }
            }
          }

          if (!s) {
            const matchStatus = txt.match(/id=['"]control-center__twitch-arp-status[^>]*>\s*([^<]+)\s*</i);
            if (matchStatus) s = matchStatus[1].trim();
          }
          if (a === 0) {
            const matchArp = txt.match(/id=['"]control-center__twitch-arp[^>]*>\s*([\d,]+)\s*</i);
            if (matchArp) a = +(matchArp[1].replace(/,/g, '').trim());
          }
          
          if (a === 0) {
            try {
              const scriptMatch = txt.match(/<script[^>]*>([\s\S]*?timeOnSiteArp[\s\S]*?)<\/script>/i);
              if (scriptMatch) {
                const twitchMatch = scriptMatch[1].match(/"[^"]*twitch[^"]*"\s*:\s*(\d+)/i);
                if (twitchMatch) a = +twitchMatch[1];
              }
            } catch(e) {}
            if (a > 0 && !s) s = "Incomplete";
          }

          const tot = 15 + twBonus();
          const tdi = document.getElementById("twitchDynamicInfo");
          if (tdi) {
            tdi.innerHTML = gauge(a, tot);
            tdi.closest('.amc-bento-card')?.setAttribute('data-state', (s === "Complete" || a >= tot) ? 'done' : 'todo');
            if (a > 0 || s) hudSave({ twitch: [a, tot] });
            
            if (a === 0 && !location.pathname.includes('/control-center')) {
              const iframe = document.createElement('iframe');
              iframe.style.display = 'none';
              iframe.src = '/control-center';
              document.body.appendChild(iframe);
              
              let attempts = 0;
              const checkIframe = setInterval(() => {
                try {
                  const iDoc = iframe.contentDocument || iframe.contentWindow.document;
                  const iArp = iDoc.querySelector("#control-center__twitch-arp");
                  if (iArp && iArp.textContent.trim().length > 0) {
                    clearInterval(checkIframe);
                    let iA = +(iArp.textContent.replace(/,/g, '').trim()) || 0;
                    let iS = iDoc.querySelector("#control-center__twitch-arp-status")?.textContent.trim() || "";
                    const liveTdi = document.getElementById("twitchDynamicInfo");
                    if (liveTdi && iA > 0) {
                      liveTdi.innerHTML = gauge(iA, tot);
                      liveTdi.closest('.amc-bento-card')?.setAttribute('data-state', (iS === "Complete" || iA >= tot) ? 'done' : 'todo');
                      hudSave({ twitch: [iA, tot] });
                    }
                    iframe.remove();
                  }
                } catch(e) {}
                
                attempts++;
                if (attempts > 30) {
                  clearInterval(checkIframe);
                  iframe.remove();
                }
              }, 500);
            }
          }
        } catch (e) { console.error(e); }
      })
      .catch(e => {
        console.error(e);
        document.getElementById("questsSection").innerHTML = `<div class="amc-state amc-state--error">${t('errorLoadingQuests') || "Error loading quests."}</div>`;});}
  function adjustSteamRewards() {
    const bonusSteam = artifactsBonus.steam || 0;
    const multi = arpMul();
    const steamTbl = document.querySelector("#amc-steam-card .quest-table");
    if (!steamTbl) return;
    Array.from(steamTbl.rows).forEach(tr => {
      const status = tr.cells[1].textContent.trim();
      const td = tr.cells[2];
      if (status === "❌") {
        td.textContent = "";
        return;}
      let base = parseInt(td.textContent) || 0;
      let special = calculateArp(base + bonusSteam, multi);
      let extra = special - base;
      td.innerHTML = rwd(extra > 0 ? `${base} + ${extra} ARP` : `${base} ARP`);});}
  function getCachedByTier() {
    let cache = {};
    try { cache = JSON.parse(localStorage.getItem('awa_streamer_cache') || '{}'); } catch(e){}
    const result = { hive: [], nexus: [], partners: [] };
    for (const [key, info] of Object.entries(cache)) {
        if (result[info.tier]) {
            result[info.tier].push({ key, display: info.display, tier: info.tier });
        }
    }
    return result;
  }
  function checkTwitchLiveGQL(logins, callback) {
    if (!logins || logins.length === 0) { callback(new Set()); return; }
    const TWITCH_GQL_URL = 'https://gql.twitch.tv/gql';
    const TWITCH_CLIENT_ID = 'kimne78kx3ncx6brgo4mv6wki5h1ko';
    const BATCH_SIZE = 35;
    const batches = [];
    for (let i = 0; i < logins.length; i += BATCH_SIZE) {
        batches.push(logins.slice(i, i + BATCH_SIZE));
    }
    const liveSet = new Set();
    let pending = batches.length;
    batches.forEach(batch => {
        const payload = batch.map(login => ({
            operationName: 'UseLive',
            variables: { login },
            extensions: {
                persistedQuery: {
                    version: 1,
                    sha256Hash: '639d5f11bfb8bf3053b424d9ef650d04c4ced7e955accabb0f238d5238d0cb47'
                }
            }
        }));
        fetch(TWITCH_GQL_URL, {
            method: 'POST',
            headers: {
                'Client-ID': TWITCH_CLIENT_ID,
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(payload)
        }).then(r => r.json()).then(data => {
            (Array.isArray(data) ? data : [data]).forEach(item => {
                const user = item?.data?.user;
                if (user?.stream) liveSet.add(user.login.toLowerCase());
            });
        }).catch(e => {
            console.warn('[AWA] GQL error', e);
        }).finally(() => {
            if (--pending === 0) callback(liveSet);
        });
    });
  }
  function parseAwaPageForTwitch(html) {
      const tempDiv = document.createElement('div');
      tempDiv.innerHTML = html;
      const result = { hive: [], nexus: [], partners: [] };
      let watchCard = null;
      tempDiv.querySelectorAll('.user-profile__profile-card').forEach(card => {
          const h3 = card.querySelector('.user-profile__card-header h3');
          if (h3 && h3.textContent.trim().includes('Watch Twitch')) watchCard = card;
      });
      if (!watchCard) return result;
      const cardBody = watchCard.querySelector('.user-profile__card-body');
      if (!cardBody) return result;
      let currentTier = null;
      let cache = {};
      try { cache = JSON.parse(localStorage.getItem('awa_streamer_cache') || '{}'); } catch(e){}
      for (const row of cardBody.children) {
          const heading = row.querySelector('p.card-table-heading');
          if (heading) {
              const headingText = (heading.childNodes[0]?.textContent ?? '').trim().toLowerCase();
              currentTier = null;
              if      (headingText.includes('hive'))    currentTier = 'hive';
              else if (headingText.includes('nexus'))   currentTier = 'nexus';
              else if (headingText.includes('partner')) currentTier = 'partners';
              continue;
          }
          if (!currentTier || !row.classList.contains('card-table-row')) continue;
          const liveEl = row.querySelector('.quest-list__stream-live');
          const isLive = liveEl && liveEl.textContent.trim() === 'LIVE';
          const linkEl = row.querySelector('.quest-list__stream-thumbnail a[href*="twitch.tv/"]');
          if (!linkEl) continue;
          const match = linkEl.getAttribute('href').match(/twitch\.tv\/([^/?#]+)/i);
          if (!match) continue;
          const displayName = match[1];
          const key = displayName.toLowerCase();
          cache[key] = { display: displayName, tier: currentTier };
          if (!isLive) continue;
          const alreadyExists = Object.values(result).some(list => list.some(s => s.key === key));
          if (!alreadyExists) {
              result[currentTier].push({ display: displayName, key, tier: currentTier });
          }
      }
      localStorage.setItem('awa_streamer_cache', JSON.stringify(cache));
      return result;
  }
  function fetchLiveStreamersAWA(callback) {
      fetch(location.origin + '/quests', { credentials: 'same-origin' })
          .then(r => r.text())
          .then(html => {
              const parsed = parseAwaPageForTwitch(html);
              const parsedTotal = parsed.hive.length + parsed.nexus.length + parsed.partners.length;
              if (parsedTotal > 0) {
                  callback(parsed);
              } else {
                  tryTwitchFallbackGQL(callback);
              }
          })
          .catch(e => {
              console.warn('[AWA Checker] AWA quests page fetch failed:', e);
              tryTwitchFallbackGQL(callback);
          });
  }
  function tryTwitchFallbackGQL(callback) {
      const cached = getCachedByTier();
      const allCached = [...cached.hive, ...cached.nexus, ...cached.partners];
      if (allCached.length === 0) {
          callback({ hive: [], nexus: [], partners: [] });
          return;
      }
      checkTwitchLiveGQL(allCached.map(s => s.key), liveSet => {
          const result = { hive: [], nexus: [], partners: [] };
          allCached.forEach(s => {
              if (liveSet.has(s.key)) result[s.tier].push({ ...s, source: 'twitch' });
          });
          callback(result);
      });
  }
  function createTwitchWidget() {
    if (megRoot.querySelector('.awa-widget')) return;
    const panel = document.createElement("div");
    panel.className = "awa-widget";
    panel.innerHTML = `
      <div class="awa-header">
        <div class="awa-brand" title="${amcCN("AWA Twitch 主播", "AWA Twitch Streamer")}">
          <img src="https://assets.twitch.tv/assets/favicon-32-e29e246c157142c94346.png" alt="Twitch">
          <img src="https://media.alienwarearena.com/images/favicons/favicon.ico" alt="Alienware Arena">
          <span class="awa-title">${amcCN("主播列表", "Streamers")}</span>
        </div>
        <div>
          <span class="awa-close-btn" title="${amcCN("关闭", "Close")}"><i class="fa-solid fa-xmark"></i></span>
        </div>
      </div>
      <div id="awa-tw-body">
        <div class="amc-state">${amcCN("加载中…", "Loading...")}</div>
      </div>
      <div class="awa-buttons">
        <button type="button" id="refreshTwitchBtn"><i class="fa-solid fa-rotate"></i> ${amcCN("刷新", "Refresh")}</button>
      </div>
    `;
    toRoot(panel);
    panel.querySelector(".awa-close-btn").onclick = (e) => {
      e.stopPropagation();
      panel.remove();
    };
    makeDraggable(panel, panel.querySelector(".awa-header"), 'awa-twitch-widget-pos');
    const body = panel.querySelector("#awa-tw-body");
    const refreshBtn = panel.querySelector("#refreshTwitchBtn");

    const TIER_META = {
        hive:     { label: 'HIVE',     cssClass: 'awa-tier-hive',     rank: '#1' },
        nexus:    { label: 'NEXUS',    cssClass: 'awa-tier-nexus',    rank: '#2' },
        partners: { label: 'PARTNERS', cssClass: 'awa-tier-partners', rank: '#3' }
    };

    function renderAllTiers(result) {
      body.innerHTML = '';
      const tiers = ['hive', 'nexus', 'partners'];
      let anyLive = false;
      tiers.forEach(tier => {
        const streamers = result[tier] || [];
        if (streamers.length > 0) anyLive = true;
        const meta = TIER_META[tier];
        const section = document.createElement('div');
        section.className = 'awa-tier-section';
        const header = document.createElement('div');
        header.className = `awa-tier-header ${meta.cssClass}`;
        header.innerHTML = `
          <div class="awa-tier-header-left">
              <span class="awa-tier-arrow">▾</span>
              <span class="awa-tier-label">${meta.label}</span>
              <span class="awa-tier-count">${streamers.length}</span>
              <span class="awa-tier-rank">${meta.rank}</span>
          </div>
        `;
        const list = document.createElement('div');
        list.className = 'awa-tier-body';
        list.style.display = 'block';
        if (streamers.length === 0) {
          const empty = document.createElement('div');
          empty.className = 'awa-tier-empty';
          empty.textContent = amcCN("暂无正在直播的主播", 'No live streamers');
          list.appendChild(empty);
        } else {
          streamers.forEach(s => {
            const row = document.createElement('div');
            row.className = 'awa-streamer-row';
            const gqlBadge = s.source === 'twitch' ? ` <span class="awa-source-badge twitch-live" title="${amcCN("状态来自 Twitch GQL", "Status via Twitch GQL")}">TV</span>` : '';
            row.innerHTML = `
              <span class="awa-streamer-name">${s.display}${gqlBadge}</span>
              <div class="awa-row-actions">
                  <button class="awa-row-btn open-btn" title="${amcCN(`在 Twitch 中打开 ${s.display}`, `Open ${s.display} on Twitch`)}"><i class="fa-solid fa-play"></i></button>
              </div>
            `;
            row.querySelector('.open-btn').onclick = (e) => {
                e.stopPropagation();
                window.open(`https://www.twitch.tv/${s.key}`, '_blank');
            };
            list.appendChild(row);
          });
        }
        let collapsed = false;
        header.onclick = () => { 
            collapsed = !collapsed;
            if (collapsed) { header.classList.add('collapsed'); list.style.display = 'none'; }
            else { header.classList.remove('collapsed'); list.style.display = 'block'; }
        };
        section.appendChild(header);
        section.appendChild(list);
        body.appendChild(section);
      });
      if (!anyLive) {
        body.innerHTML = `<div class="amc-state">${amcCN("当前没有主播正在直播。", "No live streamers found right now.")}</div>`;
      }
    }
    function loadStreamers() {
      body.innerHTML = `<div class="amc-state">${amcCN("检查中…", "Checking...")}</div>`;
      refreshBtn.disabled = true;
      refreshBtn.textContent = amcCN("检查中…", "Checking...");
      fetchLiveStreamersAWA((result) => {
        renderAllTiers(result);
        refreshBtn.disabled = false;
        refreshBtn.innerHTML = amcCN("<i class=\"fa-solid fa-rotate\"></i> 刷新", '<i class="fa-solid fa-rotate"></i> Refresh');
      });
    }
    refreshBtn.onclick = loadStreamers;
    loadStreamers();
  }
  function artFrame(onload) {
    const ifr = document.createElement('iframe');
    ifr.style.display = 'none';
    ifr.src = location.origin + '/user-artifacts-room';
    ifr.setAttribute('sandbox', 'allow-same-origin');
    document.body.appendChild(ifr);
    ifr.onload = () => onload(ifr);}
  function loadArtifactsData() {
    artFrame(ifr => {
      try {
        const doc = ifr.contentDocument;
        const zero = () => ({ discord: 0, steam: 0, twitch: 0, timesite: 0, playtime: 0, cal: 0, disc: 0, all: 0 });
        const newBonus = zero(), sb = zero(), setEls = [];
        const newArtifacts = [];
        const tw = doc.createTreeWalker(doc.body, NodeFilter.SHOW_TEXT);
        for (let nd, on = false, n = 0; (nd = tw.nextNode()) && n < 30;) {
          const x = nd.nodeValue.trim();
          if (!x || nd.parentElement.closest('script,style')) continue;
          if (/^Active Set Perks$/i.test(x)) { on = true; continue; }
          if (!on) continue;
          if (/^(Active Perks|Fragments\b|All Chaotics$)/i.test(x)) break;
          n++; setEls.push(nd.parentElement); perkAdd(sb, x);}
        doc.querySelectorAll('p.perk').forEach(p => {
          if (!setEls.some(e => p.contains(e))) perkAdd(newBonus, p.textContent);});
        localStorage.setItem(SET_KEY, JSON.stringify({ c: { cal: newBonus.cal, disc: newBonus.disc, all: newBonus.all }, s: { cal: sb.cal, disc: sb.disc, all: sb.all } }));
        ['discord', 'steam', 'twitch', 'timesite', 'playtime'].forEach(k => { newBonus[k] += sb[k]; });
        const slots = doc.querySelectorAll(".equipped-artifact-section .slot, .equipped-artifact-container .slot");
        slots.forEach((slot, index) => {
          const nameEl = slot.querySelector(".slot-back .title");
          const statusEl = slot.querySelector(".slot-front .slot-status i");
          if (!nameEl || !statusEl) return;
          const artifactName = nameEl.textContent.trim();
          const isOpen = statusEl.classList.contains("fa-lock-open");
          const isLocked = statusEl.classList.contains("fa-lock");
          const storageKey = "awa-artifact-slot-" + index;
          const prevData = JSON.parse(localStorage.getItem(storageKey) || "{}");
          let txt;
          if (isOpen) {
            txt = t('replaceable');
            localStorage.setItem(storageKey, JSON.stringify({ name: artifactName, status: "open" }));
          } else if (isLocked) {
            if (prevData.name !== artifactName || prevData.status === "open" || !prevData.lockTime) {
              const nowUTC = Date.now();
              localStorage.setItem(storageKey, JSON.stringify({ name: artifactName, status: "lock", lockTime: nowUTC }));
              txt = countdownText(nowUTC);
            } else {
              txt = countdownText(prevData.lockTime);}
          } else {
            txt = t('noreplace');
            if (prevData.name !== artifactName || !prevData.lockTime) {
              localStorage.setItem(storageKey, JSON.stringify({ name: artifactName, status: "lock", lockTime: Date.now() }));}}
          newArtifacts.push({
            title: artifactName,
            timer: txt,
            slot: index});});
        equippedArtifacts = newArtifacts;
        artifactsBonus = newBonus;
        localStorage.setItem('awa-art-twitch', String(newBonus.twitch));
        const perks = jget('amc-art-perks', {}), owned = new Set(newArtifacts.map(a => a.title));
        slots.forEach(slot => {
          const n = slot.querySelector('.slot-back .title')?.textContent.trim();
          const ps = [...slot.querySelectorAll('p.perk')].map(p => p.textContent.trim()).filter(Boolean);
          if (n && ps.length) perks[n] = ps;});
        doc.querySelectorAll('.artifact-list-item[data-title]').forEach(it => {
          const n = it.dataset.title.trim();
          if (!n) return;
          owned.add(n);
          const ps = [...it.querySelectorAll('p.perk, .perk')].map(p => p.textContent.trim()).filter(Boolean);
          const desc = it.dataset.description || it.dataset.perk;
          if (ps.length) perks[n] = ps;
          else if (desc && !perks[n]) perks[n] = [desc];});
        if (owned.size) localStorage.setItem('amc-art-owned', JSON.stringify([...owned].sort((a, b) => a.localeCompare(b))));
        localStorage.setItem('amc-art-perks', JSON.stringify(perks));
        localStorage.setItem('amc-art-ts', String(Date.now()));
      } catch (e) {
        console.error("Artifact data load error:", e);
      } finally {
        document.body.removeChild(ifr);
        const updates = {
          bonusCalendar: calB(),
          bonusDiscord: artifactsBonus.discord,
          bonusSteam: artifactsBonus.steam,
          bonusTwitch: artifactsBonus.twitch,
          bonusTimesite: artifactsBonus.timesite,
          bonusAllARP: allPct(),
          bonusDiscount: -discPct(),
          bonusPlaytime: artifactsBonus.playtime,};
        for (let [id, val] of Object.entries(updates)) {
          const el = document.getElementById(id);
          if (!el) continue;
          el.textContent = (val < 0 || Object.is(val, -0) ? '-' : '+') + formatNumber(Math.abs(val));
          el.classList.toggle('bonus-nonzero', val !== 0);}
        const tbody = document.querySelector('#equippedTable tbody');
        if (tbody) {
          if (equippedArtifacts.length) {
            tbody.innerHTML = equippedArtifacts.map(a => {
              let kind = 'ended', cls = 'countdown-noreplace', label = plain(t('noreplace'));
              if (a.timer.startsWith('✅')) { kind = 'open'; cls = 'countdown-live'; label = plain(t('replaceable')); }
              else if (a.timer.startsWith('⏰')) { kind = 'pre'; cls = 'countdown-pre'; label = plain(a.timer); }
              return `<tr data-slot="${a.slot}"><td>${a.title}</td><td><span class="${cls} amc-status amc-status--${kind}">${label}</span></td></tr>`;
            }).join('');
          } else {
            tbody.innerHTML = `<tr><td colspan="2">${t('noArtifacts')}</td></tr>`;}}
        renderReminders();
        megRoot.dispatchEvent(new Event('amc-art'));}});}
  async function herkowReset() {
    toast(`<i class="fa-solid fa-rotate fa-spin"></i> ${t('resetRunning')}`);
    let el = null;
    for (let i = 0; i < 16 && !el; i++) {
      el = document.querySelector('.artifact-list-item[data-title="H`erkow Warrior Script"]');
      if (!el) await new Promise(r => setTimeout(r, 500));}
    if (!el) {
      document.getElementById('amc-toast')?.remove();
      openDialog(`<div class="amc-upd-kicker">${t('resetTimer')}</div><h2 class="amc-upd-title">H\`erkow Warrior Script</h2>` +
        `<p class="amc-upd-body">${t('herkowMissing')}</p>` +
        `<div class="amc-upd-foot"><button type="button" class="amc-upd-later">${t('updLater')}</button>` +
        `<a class="amc-upd-get" href="${location.origin}/marketplace/" target="_blank"><i class="fa-solid fa-cart-shopping"></i> ${t('herkowBuy')}</a></div>`);
      return;}
    try {
      const r = await fetch("/upgrade-user-artifact", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ artifactId: el.getAttribute("data-id") }), credentials: "include"});
      if (!r.ok) throw new Error(r.status);
      toast(`<i class="fa-solid fa-circle-check"></i> ${t('resetDone')}`);
      setTimeout(() => location.reload(), 1500);
    } catch (e) {
      toast(`<i class="fa-solid fa-triangle-exclamation"></i> ${t('resetFail')}`, 'err');}}
  function computeReminders() {
    const today = new Date().toDateString();
    if (cacheDate === today && cachedReminders) { return cachedReminders; }
    const nodes = [];
    const now = new Date(),
      utc = new Date(now.toUTCString()),
      wd = utc.getUTCDay(),
      diff = chosenTime - utc.getTime();
    if (getPref('awa-opt-steam-reminder', true) && (wd === 6 || wd === 0)) {
      const div = document.createElement('div');
      div.className = 'artifact-reminder steam-reminder';
      div.innerHTML = noEmo(wd === 6 ? t('steamReminderTomorrow') : t('steamReminderToday'));
      nodes.push(div);}
    if (getPref('awa-opt-discount-reminder', true)) {
      if (diff > 0 && diff <= ONE_DAY) {
        const div = document.createElement('div');
        div.className = 'artifact-reminder discount-reminder';
        div.innerHTML = noEmo(t('discountReminderToday'));
        nodes.push(div);
      } else if (diff > ONE_DAY && diff <= TWO_DAY) {
        const div = document.createElement('div');
        div.className = 'artifact-reminder discount-reminder';
        div.innerHTML = noEmo(t('discountReminderTomorrow'));
        nodes.push(div);}}
    cacheDate = today;
    cachedReminders = nodes;
    return nodes;}
  function renderReminders() {
    const tab = document.getElementById('tabContentMEG');
    if (!tab) return;
    tab.querySelectorAll('.artifact-reminder').forEach(el => el.remove());
    if (currentTab !== 'artifacts') return;
    const anchor = tab.querySelector('.issues-details');
    if (!anchor) return;
    computeReminders().concat(planReminderNodes()).forEach(n => tab.insertBefore(n, anchor));}
  function updateSpecialEvents() {
    const nowMs = Date.now();
    const diff = chosenTime - nowMs;
    const gvStatus = document.getElementById("seGameVaultStatus");
    const gvTimer = document.getElementById("seGameVaultTimer");
    if (gvStatus && gvTimer) {
      gvStatus.textContent = "";
      gvTimer.innerHTML = diff > 0 ? stTag('pre', formatCountdown(diff)) : stTag('open', plain(t('open')));}
    const promoRoot = document.getElementById("promotional-calendar-container");
    const peStat = document.getElementById("sePromoCalStatus");
    const peTime = document.getElementById("sePromoCalTimer");
    const pewStat = document.getElementById("seWeeklyPromoCalStatus");
    const pewTime = document.getElementById("seWeeklyPromoCalTimer");
    let rawSum = 0, bonus = 0, claimedCount = 0, totalDays = 0;
    if (promoRoot) {
      const days = Array.from(promoRoot.querySelectorAll(".promotional-calendar__day"));
      const claimed = days.filter(d => d.querySelector(".promotional-calendar__day-claimed"));
      const arpDays = claimed.filter(d => /\d+\s*ARP$/i.test(d.querySelector("h1").textContent));
      rawSum = arpDays.reduce((sum, d) => sum + parseInt(d.querySelector("h1").textContent), 0);
      const cb = calB(), mul = arpMul();
      arpDays.forEach(d => {
        const base = parseInt(d.querySelector("h1").textContent, 10);
        const boosted = calculateArp(base + cb, mul);
        bonus += boosted - base;});
      claimedCount = claimed.length;
      totalDays = days.reduce((m, d) => Math.max(m, +d.dataset.day), 0);
      const key = `awa-notified-promo-day-${claimedCount}`;
      if (claimedCount > 0 && !localStorage.getItem(key)) {
        alert(t('promoCalendarDayAlert', { claimedCount, totalDays }));
        localStorage.setItem(key, '1');
        const detailsBtn = document.querySelector('.tab-button[data-tab="arpDetails"]');
        if (detailsBtn) detailsBtn.classList.add('event-notice-promo');}}
    const nowTs = Date.now();
    const promoRow = (stat, time, start, end, next) => {
      if (!stat || !time) return;
      time.classList.remove("countdown-ended");
      if (promoRoot && nowTs >= start && nowTs < end) {
        stat.innerText = claimedCount;
        time.innerHTML = `${rwd(bonus > 0 ? `${rawSum} + ${bonus} ARP` : `${rawSum} ARP`)} ${stTag('live', formatCountdown(end - nowTs))}`;
        return;}
      stat.textContent = "";
      const target = nowTs < start ? start : next;
      if (target) time.innerHTML = stTag('pre', formatCountdown(target - nowTs));
      else {
        time.innerHTML = stTag('ended', formatCountdown(0));
        time.classList.add("countdown-ended");}};
    const ws = wkStart();
    promoRow(peStat, peTime, promoStart, promoTime, 0);
    promoRow(pewStat, pewTime, ws, ws + ONE_DAY, ws + 7 * ONE_DAY);}
  function updatetabContentMEG(tab) {
    if (tab === 'artifacts' && artView === 'plan') {
      planMount(document.getElementById('tabContentMEG'));
      loadArtifactsData();}
    else if (tab === 'artifacts') {
      document.getElementById('tabContentMEG').innerHTML = buildArtifactsHtml();
      loadArtifactsData();
      const refreshBtn = document.getElementById("refreshArtifactsBtn");
      if (refreshBtn) {
        refreshBtn.addEventListener("click", () => {
          if (location.pathname.startsWith('/user-artifacts-room')) return herkowReset();
          sessionStorage.setItem('amc-herkow', String(Date.now()));
          location.href = `${location.origin}/user-artifacts-room`;});}}
    else if (tab === 'arpDetails') {
      document.getElementById("tabContentMEG").innerHTML = buildArpDetailsHtml();
      fetchControlCenterData();
      reloadCalendarData();
      loadCommunityEventInfo();
      updateSpecialEvents();
      updateCountdowns();}
    else if (tab === 'info') {
      document.getElementById('tabContentMEG').innerHTML = buildInfoHtml();}
    else if (tab === 'gameVault') {
      const container = document.getElementById('tabContentMEG');
      container.innerHTML = `<div id="game-vault"></div>`;
      const last = localStorage.getItem('awa-gv-discount') || 'd15';
      renderGameVaultTab(last);}
    else if (tab === 'marketplace') {
      const container = document.getElementById('tabContentMEG');
      container.innerHTML = '<div id="marketplace"></div>';
      const last = localStorage.getItem('awa-mp-discount') || 'd15';
      renderMarketplaceTab(last);}
    else if (tab === 'battlePass') {
      const container = document.getElementById('tabContentMEG');
      container.innerHTML = '<div id="battle-pass"></div>';
      renderBattlePassTab();}
    else if (tab === 'arpLog') {
      const container = document.getElementById('tabContentMEG');
      container.innerHTML = '<div id="arp-log"></div>';
      renderArpLog(container);}
    else if (tab === 'communityGA') {
      const container = document.getElementById('tabContentMEG');
      container.innerHTML = '<div id="community-ga"></div>';
      renderCommunityGA(container);}
    else if (tab === 'giveaways') {
      const container = document.getElementById('tabContentMEG');
      container.innerHTML = amcCN("<div id=\"ga\">加载中…</div>", '<div id="ga">Loading…</div>');
      renderGiveaways(1);}
    else if (tab === 'achievements') {
      const container = document.getElementById('tabContentMEG');
      container.innerHTML = amcCN("<div id=\"achievements-tab\"><div class=\"amc-state\">加载中…</div></div>", '<div id="achievements-tab"><div class="amc-state">Loading…</div></div>');
      renderAchievementsTab();}
    mountBar(tab);}
  statusDiv.querySelectorAll('.tab-button').forEach(btn => {
    btn.addEventListener('click', () => {
      if (btn.classList.contains('active')) return;
      statusDiv.querySelectorAll('.tab-button').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      currentTab = btn.dataset.tab;
      sessionStorage.setItem('awa-current-tab', currentTab);
      updatetabContentMEG(currentTab);
      btn.classList.remove('event-notice-ce', 'event-notice-promo');});});
  const initialBtn = statusDiv.querySelector(`.tab-button[data-tab="${currentTab}"]`);
  if (initialBtn) {
    initialBtn.classList.add('active');
    updatetabContentMEG(currentTab);
  } else {
    const def = statusDiv.querySelector('.tab-button[data-tab="artifacts"]');
    def.classList.add('active');
    updatetabContentMEG('artifacts');}
  updateDetailsBadge();
  setInterval(updateDetailsBadge, 60000);
  setInterval(() => {
    if (currentTab === 'arpDetails') {
      updateSpecialEvents();
      loadCommunityEventInfo();}}, 300000);
  function updateDetailsBadge() {
    const now = Date.now();
    const btn = document.querySelector('.tab-button[data-tab="arpDetails"]');
    if (!btn) return;
    communityEventsData.forEach(ce => {
      const keyCE = `awa-notified-ce-${ce.start}`;
      if (now >= ce.start && !localStorage.getItem(keyCE)) {
        btn.classList.add('event-notice-ce');
        alert(t('communityEventStarted'));
        localStorage.setItem(keyCE, '1');}});
    const keyP = `awa-notified-promo-${promoStart}`;
    if (now >= promoStart && now < promoTime && !localStorage.getItem(keyP)) {
      btn.classList.add('event-notice-promo');
      alert(t('promotionalCalendarStarted'));
      localStorage.setItem(keyP, '1');}
    const weekStart = wkStart();
    const keyWP = `awa-notified-weekly-promo-${weekStart}`;
    if (now >= weekStart && now < weekStart + 24 * 3600 * 1000 && !localStorage.getItem(keyWP)) {
      btn.classList.add('event-notice-promo');
      alert(t('weeklyPromotionalCalendarStarted'));
      localStorage.setItem(keyWP, '1');}}
  function mountBar(tab) {
    const panel = document.getElementById('tabContentMEG');
    if (!panel) return;
    panel.querySelector(':scope > .amc-toolbar')?.remove();
    const meta = TABS.find(x => x.id === tab);
    if (!meta) return;
    let link = meta.link;
    if (tab === 'achievements' && window.user_username) link = `/member/${window.user_username}/achievements`;
    const title = plain(t(meta.key));
    const bar = document.createElement('div');
    bar.className = 'amc-toolbar';
    bar.innerHTML = `<div class="amc-toolbar-head"><h2 class="amc-toolbar-title">${title}</h2><div class="amc-toolbar-status"></div>` +
      `<div class="amc-toolbar-actions">` +
      (link ? `<a class="amc-icon-btn" href="${location.origin}${link}" target="_blank" title="${title}"><i class="fa-solid fa-arrow-up-right-from-square"></i></a>` : '') +
      `<button type="button" class="amc-icon-btn" data-amc-refresh title="${t('refresh')}"><i class="fa-solid fa-rotate"></i></button></div></div>`;
    panel.prepend(bar);
    bar.querySelector('[data-amc-refresh]').addEventListener('click', () => updatetabContentMEG(tab));
    if (tab !== 'artifacts') return;
    const seg = document.createElement('div');
    seg.className = 'amc-segmented amc-art-view';
    seg.innerHTML = ['overview', 'plan'].map(v => `<button type="button" data-v="${v}" aria-pressed="${artView === v}">${t(v === 'plan' ? 'planTab' : 'planOverview')}</button>`).join('');
    seg.addEventListener('click', e => {
      const b = e.target.closest('button[data-v]');
      if (!b || b.dataset.v === artView) return;
      artView = b.dataset.v;
      localStorage.setItem('amc-art-view', artView);
      updatetabContentMEG('artifacts');});
    bar.querySelector('.amc-toolbar-actions').prepend(seg);}
  function dock(statusEl, ...tools) {
    const bar = document.querySelector('#tabContentMEG > .amc-toolbar');
    if (!bar) return;
    if (statusEl) bar.querySelector('.amc-toolbar-status').replaceChildren(statusEl);
    const act = bar.querySelector('.amc-toolbar-actions');
    tools.filter(Boolean).forEach(el => {
      if (el.id) act.querySelector(`#${el.id}`)?.remove();
      act.prepend(el);});}
  function fmtLeft(ms) {
    const m = Math.max(0, Math.floor(ms / 60000));
    const d = Math.floor(m / 1440), h = Math.floor((m % 1440) / 60), mm = m % 60;
    return d > 0 ? `${d}d ${h}h` : h > 0 ? `${h}h ${mm}m` : `${mm}m`;}
  function lastReset(hour, weekly = false) {
    const now = new Date();
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), hour));
    if (weekly) d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
    if (d.getTime() > now.getTime()) d.setUTCDate(d.getUTCDate() - (weekly ? 7 : 1));
    return d.getTime();}
  const hhmm = ms => `${String(Math.floor(ms / 3600000)).padStart(2, '0')}:${String(Math.floor((ms % 3600000) / 60000)).padStart(2, '0')}`;
  function setHud(id, state, value) {
    const b = statusDiv.querySelector(`.amc-hud-badge[data-hud="${id}"]`);
    if (!b) return;
    if (b.dataset.state !== state) b.dataset.state = state;
    const v = b.querySelector('.amc-hud-value');
    if (v.textContent !== value) v.textContent = value;}
  function updHud() {
    let d = {};
    try { d = JSON.parse(localStorage.getItem(HUD_KEY) || '{}'); } catch (e) {}
    const pair = (k, since) => {
      const e = d[k];
      if (!e || !Array.isArray(e.v) || !e.v[1]) return ['empty', '—'];
      const [a, b] = e.v;
      if (e.ts < since) return ['stale', `${a}/${b}`];
      return [a >= b ? 'done' : 'todo', `${a}/${b}`];};
    setHud('quests', ...pair('quests', lastReset(4)));
    setHud('site', ...pair('site', lastReset(0)));
    setHud('twitch', ...pair('twitch', lastReset(0)));
    setHud('steam', ...pair('steam', lastReset(0, true)));
    const gvLeft = chosenTime - Date.now();
    setHud('gv', gvLeft <= 0 ? 'open' : 'locked', gvLeft <= 0 ? plain(t('open')) : fmtLeft(gvLeft));
    let soonest = null, slots = 0;
    for (let i = 0; i < 6; i++) {
      let s = null;
      try { s = JSON.parse(localStorage.getItem('awa-artifact-slot-' + i) || 'null'); } catch (e) {}
      if (!s || !s.name) continue;
      slots++;
      if (s.status === 'lock' && s.lockTime) {
        const left = s.lockTime + ONE_DAY - Date.now();
        if (left > 0 && (soonest === null || left < soonest)) soonest = left;}}
    if (!slots) setHud('artifact', 'empty', '—');
    else if (soonest === null) setHud('artifact', 'ready', t('artReady'));
    else setHud('artifact', 'wait', hhmm(soonest));
    const pl = planLoad();
    if (pl.remind) {
      const pend = planPending(pl), ready = pend.filter(x => !x.left).length;
      if (ready) setHud('artifact', 'todo', `${t('hudSwap')} ×${ready}`);
      else if (pend.length) setHud('artifact', 'wait', hhmm(Math.min(...pend.map(x => x.left))));}
    updAlert();
    let bp = null;
    try { bp = JSON.parse(localStorage.getItem('amc-hud-bp') || 'null'); } catch (e) {}
    if (!bp || !bp.total) setHud('bp', 'empty', '—');
    else setHud('bp', bp.claimable > 0 ? 'todo' : (bp.reached >= bp.total ? 'done' : 'wait'), `${bp.reached}/${bp.total}`);}
  function bpSnap(data) {
    if (!data || !data.markers || !data.markers.length) return;
    let claimed = {};
    try { claimed = JSON.parse(localStorage.getItem('awa-bp-claimed-idx') || '{}'); } catch (e) {}
    let reached = 0, claimable = 0;
    data.markers.forEach((m, i) => {
      if (m.state === 'unlockable') { reached++; claimable++; }
      else if (m.state === 'claimed' || claimed[i]) reached++;});
    localStorage.setItem('amc-hud-bp', JSON.stringify({ reached, claimable, total: data.markers.length, ts: Date.now() }));}
  async function bpPull() {
    let bp = null;
    try { bp = JSON.parse(localStorage.getItem('amc-hud-bp') || 'null'); } catch (e) {}
    if (bp && Date.now() - bp.ts < 3540000) return;
    bpSnap(await fetchBattlePassData());}
  const DAILY_EVERY = 600000;
  async function pullDaily(minAge = DAILY_EVERY - 60000) {
    let d = {};
    try { d = JSON.parse(localStorage.getItem(HUD_KEY) || '{}'); } catch (e) {}
    if (d.quests && Date.now() - d.quests.ts < minAge) return;
    try {
      const txt = await fetch(`${location.origin}/control-center`, { credentials: 'same-origin' }).then(r => r.ok ? r.text() : Promise.reject(r.status));
      buildQuestsHtml(txt);
      const doc = new DOMParser().parseFromString(txt, 'text/html');
      let a = +(doc.querySelector('#control-center__twitch-arp')?.textContent.replace(/,/g, '').trim()) || 0;
      if (!a) {
        const m = txt.match(/id=['"]control-center__twitch-arp[^>]*>\s*([\d,]+)\s*</i);
        if (m) a = +m[1].replace(/,/g, '');}
      if (a > 0) hudSave({ twitch: [a, 15 + twBonus()] });
    } catch (e) {}}
  setTimeout(() => { pullDaily(120000); bpPull(); }, 4000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) pullDaily(120000); });
  if (location.pathname.startsWith('/user-artifacts-room') && Date.now() - (+sessionStorage.getItem('amc-herkow') || 0) < 60000) {
    sessionStorage.removeItem('amc-herkow');
    herkowReset();}
  setTimeout(async () => {
    try { showUpdate(await fetchVersionInfo(), false); } catch (err) { console.error("Ver check failed", err); }}, 1500);
  setInterval(() => { if (!document.hidden) pullDaily(); }, DAILY_EVERY);
  setInterval(() => { if (!document.hidden) bpPull(); }, 3600000);
  megRoot.addEventListener('amc-art', () => { if (document.getElementById('amc-plan-root')) planRender(); });
  loadArtDb().then(ok => { if (ok && document.getElementById('amc-plan-root')) planRender(); });
  setTimeout(() => {
    planWeekPrompt();
    if (!planLoad().remind) return;
    if (Date.now() - (+localStorage.getItem('amc-art-ts') || 0) > 1800000) {
      megRoot.addEventListener('amc-art', planToast, { once: true });
      loadArtifactsData();
    } else planToast();}, 6000);
  setInterval(() => { if (!document.hidden && planLoad().remind && document.querySelector('.tab-button.active')?.dataset.tab !== 'artifacts') loadArtifactsData(); }, 3600000);
  function tick() {
    updHud();
    if (statusDiv.classList.contains('minimized')) return;
    updateCountdowns();
    updateGameVaultTimer();
    updateMarketplaceCountdowns();}
  tick();
  setInterval(tick, 1000);
  function updateARPBalance() {
    if (typeof arp_balance !== 'undefined') {
      document.getElementById('arpBalance').textContent = arp_balance.toLocaleString();}}
  setInterval(updateARPBalance, 300000);
  updateARPBalance();
  setInterval(() => { if (document.querySelector('.tab-button.active')?.dataset.tab === 'artifacts') { loadArtifactsData(); } }, 300000);
  document.body.addEventListener('click', e => {
    const artLink = e.target.closest('a.artset-link');
    if (artLink) {
      e.preventDefault();
      e.stopImmediatePropagation();
      const imgName = artLink.dataset.img;
      if (!imgName) return;
      const overlay = document.createElement('div');
      overlay.className = 'amc-lightbox';
      const img = document.createElement('img');
      img.src = imgName;
      overlay.appendChild(img);
      toRoot(overlay);
      overlay.onclick = () => overlay.remove();
      return;
    }
    const link = e.target.closest('a.quest-title');
    if (!link || link.dataset.awardOnClick !== 'true') return;
    e.preventDefault();
    e.stopImmediatePropagation();
    const id = link.dataset.questId;
    const href = link.href;
    link.setAttribute('target', '_blank');
    fetch(`/ajax/user/quest-award/${id}`, { credentials: 'include' }).then(r => r.json()).then(json => {
      if (json.success) {
        window.open(href, '_blank');
      } else { alert(t('questFailed')); }
    }).catch(() => { alert(t('networkErrorQuest')); });});
  const DISCOUNT_OPTIONS = [
    { key: 'd2', label: '-2%', factor: 0.98 },
    { key: 'd15', label: '-15%', factor: 0.85 },
    { key: 'd17', label: '-17%', factor: 0.85 * 0.98 },
    { key: 'd22', label: '-22%', factor: 0.85 * 0.95 * 0.98 }];
  function getOptionLabel(label) {return label.replace("Option", t('option'));}
  function priceCtx(key) {
    const useSRP = localStorage.getItem("awa-opt-uk-srp") === "true";
    return { opt: DISCOUNT_OPTIONS.find(x => x.key === key), priceLabel: useSRP ? t("priceSrp") : t("priceArp"), convert: val => useSRP ? Math.round(val / 700) : val };}
  const discSel = (id, key) => `<select id="${id}">${DISCOUNT_OPTIONS.map(x => `<option value="${x.key}"${x.key === key ? ' selected' : ''}>${getOptionLabel(x.label)}</option>`).join('')}</select>`;
  async function fetchGameVaultRows() {
    const res = await fetch(`${location.origin}/ucf/show/2170390/`);
    const text = await res.text();
    const doc = new DOMParser().parseFromString(text, "text/html");
    const vaultTable = Array.from(doc.querySelectorAll("table"))
      .find(tbl => {
        const headers = Array.from(tbl.querySelectorAll("th"))
          .map(th => th.textContent.trim().toUpperCase());
        return headers.includes("GAME") && headers.includes("PLATFORM") && headers.includes("TIER");});
    if (!vaultTable) return [];
    return Array.from(vaultTable.querySelectorAll("tbody tr"))
      .map(tr => {
        const tds = tr.querySelectorAll("td");
        if (tds.length < 4) return null;
        const clean = txt => txt.replace(/\s+/g, " ").trim();
        const gameTd = tds[0];
        const rawText = gameTd.innerText.trim();
        let firstLink = gameTd.querySelector("a")?.href || null;
        let cleanGameName = rawText.replace(/⭐/g, "🌟").replace(/✨/g, "💸");
        if (!cleanGameName.startsWith("Mystery Box")) {
          if (cleanGameName.startsWith("- ")) {
            cleanGameName = "🔻" + cleanGameName.substring(2);
          } else if (cleanGameName.startsWith("-")) {
            cleanGameName = "🔻" + cleanGameName.substring(1).trim();
          } else if (!cleanGameName.startsWith("🔻") && !cleanGameName.startsWith("🌟") && !cleanGameName.startsWith("💸") && !cleanGameName.startsWith("🎮") && !cleanGameName.startsWith("🧧")) {
            cleanGameName = "🔻" + cleanGameName.trim();}}
        let gameHtml = null;
        if (rawText.startsWith("Mystery Box (NA)")) {
          let html = "Mystery Box (NA)";
          const allAnchors = Array.from(gameTd.querySelectorAll("a"));
          const lines = rawText.split("\n").map(l => l.trim()).filter(Boolean);
          for (let i = 1; i < lines.length; i++) {
            const rawLine = lines[i];
            const isStar = rawLine.includes("⭐") || rawLine.includes("🌟");
            const isDollar = rawLine.includes("✨") || rawLine.includes("💸");
            const cleanName = rawLine.replace(/[⭐✨🌟💸]/g, "").replace(/^[-\s]+/, "").trim();
            const prefix = isStar ? "🌟" : (isDollar ? "💸" : "🔻");
            const anchor = allAnchors.find(a => {
              const aText = a.textContent.replace(/[⭐✨🌟💸]/g, "").trim();
              return cleanName.includes(aText) || aText.includes(cleanName);});
            const href = anchor?.href || firstLink;
            html += `<br>${prefix}<a href="${href}" target="_blank">${cleanName}</a>`;}
          gameHtml = html;
        } else if (rawText.startsWith("Mystery Box (Non-NA)")) {
          const lines = rawText.split("\n").map(l => l.trim()).filter(Boolean);
          let html = lines[0];
          for (let i = 1; i < lines.length; i++) {
            const rawLine = lines[i];
            const entry = rawLine.replace(/⭐/g, "🌟").replace(/✨/g, "💸");
            html += `<br>${entry}`;}
          gameHtml = html;
          firstLink = null;}
        return {
          game: cleanGameName,
          link: rawText.startsWith("Mystery Box (Non-NA)") ? null : firstLink,
          gameHtml,
          platform: tds[1].innerText.trim(),
          tier: clean(tds[2].innerText),
          price: parseInt(clean(tds[3].innerText), 10)};})
      .filter(Boolean);}
  function drawGameVault(key, games) {
    const { opt, priceLabel, convert } = priceCtx(key);
    const tableWrap = document.createElement("div");
    tableWrap.className = "game-vault-table";
    tableWrap.innerHTML = `
      <table class="quest-table amc-rows">
        <thead>
          <tr>
            <th>${t("game")}</th>
            <th>${t("platform")}</th>
            <th>TIER</th>
            <th>${priceLabel}</th>
            <th>
              ${t("discount")}<br>
              ${discSel("gv-discount", key)}
            </th>
          </tr>
        </thead>
        <tbody>
          ${games.map(g => `
            <tr data-tier="${g.tier}" data-platform="${g.platform}">
              <td>${marks(g.gameHtml ? g.gameHtml : (g.link ? `<a href="${g.link}" target="_blank">${g.game}</a>` : g.game))}</td>
              <td><span class="amc-plat">${g.platform}</span></td>
              <td><span class="amc-tier">${g.tier}</span></td>
              <td>${convert(g.price)}</td>
              <td>${convert(Math.max(g.price > 0 ? 1 : 0, Math.floor(g.price * opt.factor)))}</td>
            </tr>`).join("")}
        </tbody>
      </table>`;
    return tableWrap;}
  async function fetchMarketplaceItems() {
    try {
      const res = await fetch(`${location.origin}/ucf/show/2173957/`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const text = await res.text();
      const doc = new DOMParser().parseFromString(text, "text/html");
      const table = doc.querySelector("table");
      if (!table) return [];
      const cleanText = (txt) => {
        if (!txt) return "";
        let cleaned = txt.replace(/&nbsp;|\u00a0|[\u3000]/g, " ").replace(/\s+/g, " ").trim();
        cleaned = cleaned.replace(/marketplace/gi, t('marketplace'));
        cleaned = cleaned.replace(/daily calendar/gi, t('dailyCalendarShort'));
        cleaned = cleaned.replace(/fragments/gi, t('fragment'));
        cleaned = cleaned.replace(/(\d+)\s*Days/gi, `$1 ${t('days')}`);
        cleaned = cleaned.replace(/(\d+)\s*Month/gi, "$1 Month");
        cleaned = cleaned.replace(/(\d+)\s*Year/gi, "$1 Year");
        return cleaned;};
      return Array.from(table.querySelectorAll("tbody tr"))
        .map(tr => {
          const tds = tr.querySelectorAll("td");
          if (tds.length < 4) return null;
          return {
            item: tds[0].innerHTML.split(/<br\s*\/?>/i).map(l => cleanText(l.replace(/<[^>]*>/g, ""))).join("<br>"),
            obtain: cleanText(tds[1].innerText),
            priceHtml: tds[2].innerHTML.trim(),
            status: tds[3].innerHTML.trim()};})
        .filter(Boolean);
    } catch (e) {
      console.debug('Error fetching marketplace items:', e);
      return [];}}
  function drawMarketplace(key, items) {
    const { opt, priceLabel, convert } = priceCtx(key);
    const computeDiscount = (priceRaw, factor) => {
      const lines = priceRaw.split(/<br\s*\/?>/i).map(l => {
        const clean = l.replace(/&nbsp;|[\s\u00a0\u3000\u200b,]/g, "").replace(/<[^>]*>/g, "").trim();
        if (/^\d+$/.test(clean)) {
          const val = parseInt(clean, 10);
          const discounted = Math.max(val > 0 ? 1 : 0, Math.floor(val * factor));
          return `<div class="price-val-container"><span class="price-val-numeric">${convert(discounted)}</span></div>`;}
        return `<div class="price-val-container"><span class="price-val-text">-</span></div>`;});
      return lines.join("");};
    const formatPrice = (priceRaw) => {
      const lines = priceRaw.split(/<br\s*\/?>/i).map(l => {
        const clean = l.replace(/&nbsp;|[\s\u00a0\u3000\u200b,]/g, "").replace(/<[^>]*>/g, "").trim();
        if (/^\d+$/.test(clean)) {
          return `<div class="price-val-container"><span class="price-numeric price-val-numeric">${convert(parseInt(clean, 10))}</span></div>`;}
        let displayLine = l.trim();
        if (displayLine.toLowerCase().includes("days") || displayLine.toLowerCase().includes("day")) {
          displayLine = displayLine.replace(/(\d+)\s*Days?/i, `$1 ${t('days')}`);}
        return `<div class="price-val-container"><span class="price-text price-val-text">${displayLine || "-"}</span></div>`;});
      return lines.join("");};
    const processStatus = (statusHtml) => {
      const state = statusHtml.includes("✅") ? "available" : statusHtml.includes("⚠️") ? "upcoming" : statusHtml.includes("❌") ? "unavailable" : "";
      const et = mpUntil(statusHtml);
      const timerAttr = et > 0 ? ` data-until="${et}"` : "";
      if (et === -1) {
        return { state: "expired", html: `<div class="amc-mp-status"><span class="mp-countdown amc-status amc-status--neutral">${plain(t('expired'))}</span></div>` };
      }
      const WORD = { available: 'stAvail', upcoming: 'stSoon', unavailable: 'stUnavail' };
      let content = statusHtml.includes("Days") ? noEmo(statusHtml.replace(/<[^>]*>/g, '').replace(/(\d+)\s*Days/i, `$1 ${t('days')}`)).trim() : "";
      if (!timerAttr && !content && WORD[state]) return { state, html: `<div class="amc-mp-status"><span class="mp-countdown amc-status amc-status--neutral">${t(WORD[state])}</span></div>` };
      return { state, html: `<div class="amc-mp-status"${timerAttr}><span class="mp-countdown">${content}</span></div>` };};
    const getItemColorHtml = (name) => {
      const lines = (name || "").split("<br>");
      return lines.map(line => {
        const lower = line.trim().toLowerCase();
        let color = "#00f2fe";
        if (lower.startsWith("alienware ")) color = "#A3E635";
        else if (lower.includes("gogift")) color = "#ffd700";
        else if (lower.endsWith(" drp")) color = "#ffffff";
        else if (lower.includes("fragments")) color = "#bd93f9";
        let displayLine = line;
        if (lower.includes("fragments")) {
          displayLine = line.replace(/Fragments/i, t('fragment'));
        }
        return `<span style="color:${color};">${displayLine}</span>`;
      }).join("<br>");};
    const getObtainColor = (obs) => {
      const lower = (obs || "").toLowerCase();
      if (lower.includes("calendar") || lower.includes("日曆") || lower.includes("カレンダー")) return "#ff79c6";
      if (lower.includes("market") || lower.includes("市場") || lower.includes("マーケット")) return "#00d8ff";
      return "inherit";};
    const tableWrap = document.createElement("div");
    tableWrap.className = "marketplace-table";
    tableWrap.innerHTML = `
      <table class="quest-table amc-rows">
        <thead>
          <tr>
            <th>${t("item") || "Item"}</th>
            <th>${t("obtain") || "Obtain"}</th>
            <th>${priceLabel}</th>
            <th>
              ${t("discount")}<br>
              ${discSel("mp-discount", key)}
            </th>
            <th>${t("statusLabel") || "Status"}</th>
          </tr>
        </thead>
        <tbody>
          ${items.map(item => { const st = processStatus(item.status); return `
            <tr data-price-raw="${item.priceHtml.replace(/"/g, '&quot;')}" data-state="${st.state}">
              <td>${getItemColorHtml(item.item)}</td>
              <td style="color:${getObtainColor(item.obtain)} !important;">${item.obtain}</td>
              <td>${formatPrice(item.priceHtml)}</td>
              <td class="discount-cell">${computeDiscount(item.priceHtml, opt.factor)}</td>
              <td>${st.html}</td>
            </tr>`; }).join("")}
        </tbody>
      </table>`;
    tableWrap.querySelector("#mp-discount").addEventListener("change", e => {
      const newKey = e.target.value;
      localStorage.setItem("awa-mp-discount", newKey);
      const newOpt = DISCOUNT_OPTIONS.find(x => x.key === newKey);
      tableWrap.querySelectorAll("tbody tr").forEach(tr => {
        const raw = tr.dataset.priceRaw;
        tr.querySelector(".discount-cell").innerHTML = computeDiscount(raw, newOpt.factor);});});
    setTimeout(updateMarketplaceCountdowns, 0);
    return tableWrap;}
  function updateMarketplaceCountdowns() {
    const now = Date.now();
    const u = k => t(k).charAt(0).toLowerCase();
    document.querySelectorAll("#tabContentMEG .marketplace-table [data-until], #tabContentMEG .mp-banner-container [data-until], #tabContentMEG .amc-hero--bp[data-until]").forEach(el => {
      const diff = parseInt(el.dataset.until, 10) - now;
      if (el.closest('.mp-banner-container')) return setTmr(el, 'mp', diff);
      if (el.classList.contains('amc-hero--bp')) return setTmr(el, 'bp', diff);
      const span = el.querySelector(".mp-countdown");
      if (!span) return;
      if (diff <= 0) {
        el.closest('tr')?.setAttribute('data-state', 'expired');
        el.removeAttribute('data-until');
        el.innerHTML = `<span class="mp-countdown amc-status amc-status--neutral">${plain(t('expired'))}</span>`;
        return;}
      const d = Math.floor(diff / 86400000), h = Math.floor((diff % 86400000) / 3600000), m = Math.floor((diff % 3600000) / 60000);
      span.textContent = `${d > 0 ? `${d}${u('daysShortCaps')} ` : ''}${h}${u('hrsShortCaps')} ${m}${u('minShortCaps')}`;});}
  function mpUntil(status) {
    const m = status.match(/Until\s+([A-Z][a-z]{2}\s+\d{2}(?:\s+\d{2}:\d{2})?)/i);
    if (!m) return 0;
    const ds = m[1].includes(":") ? m[1] : `${m[1]} 00:00`;
    const year = new Date().getUTCFullYear();
    let et = new Date(`${ds} ${year} UTC`).getTime();
    if (et < Date.now() - 86400000) {
      if (new Date().getUTCMonth() >= 10 && new Date(et).getUTCMonth() <= 2) et = new Date(`${ds} ${year + 1} UTC`).getTime();
      else return -1;}
    return et;}
  function renderMarketplaceBanner(items) {
    const expiring = items
      .map(item => {
        const et = mpUntil(item.status);
        if (et <= 0) return null;
        return {
          name: item.item,
          until: et,
          isAvailable: item.status.includes("✅")};})
      .filter(x => x && x.until > Date.now())
      .sort((a, b) => a.until - b.until);
    if (!expiring.length) return "";
    const closestDate = expiring[0].until;
    const atClosest = expiring.filter(x => x.until === closestDate);
    const hasAvailable = atClosest.some(x => x.isAvailable);
    const selectedItems = hasAvailable ? atClosest.filter(x => x.isAvailable) : atClosest;
    const totals = {};
    selectedItems.forEach(si => {
      si.name.split(/<br\s*\/?>/gi).forEach(line => {
        const cleaned = line.replace(/<[^>]*>/g, "").trim();
        const match = cleaned.match(/^([\d,]+)\s+(.*)$/);
        if (match) {
          const val = parseInt(match[1].replace(/,/g, ""), 10);
          const unit = match[2].trim();
          totals[unit] = (totals[unit] || 0) + val;
	} else if (cleaned) {totals[cleaned] = (totals[cleaned] || -1);}});});
    const listHtml = Object.entries(totals).map(([unit, val]) => {
      return val === -1 ? unit : `${val.toLocaleString()} ${unit}`;}).join("\n");
    return `
        <div class="mp-banner-container">
            <div class="mp-banner-label">${t('expireSoon').replace(' ', '<br>')}</div>
            <div class="mp-banner-content">${listHtml}</div>
            <div class="mp-banner-right">
                <div class="mp-timer-container" data-until="${closestDate}">${['d', 'h', 'm', 's'].map((k, i) =>
                  `<div class="mp-timer-box"><div class="mp-timer-value" id="mp-${k}">--</div><div class="mp-timer-label">${t(['daysShortCaps', 'hrsShortCaps', 'minShortCaps', 'secShortCaps'][i]).charAt(0).toLowerCase()}</div></div>`).join('')}</div>
                <a href="${location.origin}/marketplace/" target="_blank" class="mp-banner-link-btn" title="${amcCN("前往市场", "Go to Marketplace")}">
                    <i class="fa-solid fa-arrow-up-right-from-square"></i>
                </a>
            </div>
        </div>
      `;}
  async function renderMarketplaceTab(selectedKey = "d15") {
    try {
      const container = document.getElementById("marketplace");
      if (!container) return;
      container.innerHTML = `<div class="amc-state">${t('loadingMarketplace') || 'Loading marketplace...'}</div>`;
      const items = await fetchMarketplaceItems();
      if (!items.length) {
        container.innerHTML = `<div class="amc-state amc-state--error">${t('noMarketplaceData') || 'No data found.'}</div>`;
        return;}
      const bannerHtml = renderMarketplaceBanner(items);
      container.innerHTML = bannerHtml;
      container.appendChild(drawMarketplace(selectedKey, items));
      dock(null, container.querySelector('#mp-discount'));
    } catch (e) {
      console.error("Error loading Marketplace:", e);
      const container = document.getElementById("marketplace");
      if (container) container.textContent = t('errorLoadingMarketplace') || 'Error loading marketplace';}}

  async function getActiveBattlePassUrl() {
    if (location.pathname.startsWith('/control-center/battle-pass/')) {
      return location.pathname;
    }
    const cached = localStorage.getItem('awa-bp-active-url');
    const cachedTs = parseInt(localStorage.getItem('awa-bp-active-url-ts') || '0', 10);
    const cachedSeason = cached ? (cached.match(/battle-pass\/(\d+)/)?.[1] || 0) : 0;
    if (cached && parseInt(cachedSeason, 10) >= 3 && Date.now() - cachedTs < 3600000) {
      return cached;
    }
    try {
      const res = await fetch('/control-center');
      if (res.ok) {
        const html = await res.text();
        const allMatches = [...html.matchAll(/href=["'](\/control-center\/battle-pass\/(\d+))["']/gi)];
        if (allMatches.length) {
          const best = allMatches.reduce((a, b) => parseInt(b[2], 10) > parseInt(a[2], 10) ? b : a);
          const relUrl = best[1];
          localStorage.setItem('awa-bp-active-url', relUrl);
          localStorage.setItem('awa-bp-active-url-ts', String(Date.now()));
          return relUrl;
        }
      }
    } catch (e) {
      console.debug('Error probing control-center for battle-pass:', e);
    }
    return '/control-center/battle-pass/3';
  }

  async function fetchBattlePassData() {
    try {
      let activeUrl = await getActiveBattlePassUrl();
      let res = await fetch(activeUrl);

      if (res.redirected && !res.url.includes('/battle-pass/')) {
        localStorage.removeItem('awa-bp-active-url');
        activeUrl = '/control-center/battle-pass/3';
        res = await fetch(activeUrl);
      }

      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      let text = await res.text();
      let doc = new DOMParser().parseFromString(text, "text/html");
      let markersList = Array.from(doc.querySelectorAll(".bp-marker"));

      if (markersList.length === 0 && !activeUrl.includes('/battle-pass/3')) {
        localStorage.removeItem('awa-bp-active-url');
        activeUrl = '/control-center/battle-pass/3';
        const fbRes = await fetch(activeUrl);
        if (fbRes.ok) {
          text = await fbRes.text();
          doc = new DOMParser().parseFromString(text, "text/html");
          markersList = Array.from(doc.querySelectorAll(".bp-marker"));
        }
      }

      const tokensCount = doc.querySelector(".bp-header__token-count")?.textContent.trim() || "0";
      const tokensTotal = doc.querySelector(".bp-header__token-total")?.textContent.trim() || "0";
      const countdown = doc.querySelector(".bp-header__countdown")?.getAttribute("data-countdown") || "";

      let milestoneArpMap = {};
      try { milestoneArpMap = JSON.parse(localStorage.getItem('awa-bp-milestone-arp') || '{}'); } catch(e) {}
      const seasonMatch = activeUrl.match(/battle-pass\/(\d+)/);
      const seasonKey = seasonMatch ? seasonMatch[1] : '3';

      const markers = markersList.map((m, idx) => {
        const title = m.getAttribute("title") || m.querySelector(".bp-popup__title")?.textContent.trim() || "";
        const state = m.getAttribute("data-state") || "";
        const progressText = m.querySelector(".bp-popup__progress-text")?.textContent.trim() || "";

        let arpVal = m.querySelector(".bp-popup__arp")?.textContent.trim().replace(/[^0-9]/g, "") || "";
        if (!arpVal && progressText) {
          const slashMatch = progressText.match(/\/(\d+)/);
          if (slashMatch) arpVal = slashMatch[1];
        }

        const cacheKey = `${seasonKey}_${idx}`;
        if (arpVal) {
          milestoneArpMap[cacheKey] = arpVal;
        } else if (milestoneArpMap[cacheKey]) {
          arpVal = milestoneArpMap[cacheKey];
        } else if (idx === 0) {
          arpVal = "0";
        }

        return {
          title,
          state,
          requiredArp: parseInt(arpVal, 10) || 0,
          progressText
        };
      });

      try { localStorage.setItem('awa-bp-milestone-arp', JSON.stringify(milestoneArpMap)); } catch(e) {}

      return { url: activeUrl, tokensCount, tokensTotal, countdown, markers };
    } catch (e) {
      console.debug('Error fetching battle pass items:', e);
      return null;
    }
  }
  async function fetchBattlePassForumPost() {
    try {
      if (!cfg || !cfg.bpForumId) {
        return { progressItems: [], shopItems: [] };
      }
      const url = `${location.origin}/ucf/show/${cfg.bpForumId}/`;
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const text = await res.text();
      const doc = new DOMParser().parseFromString(text, "text/html");
      const tables = Array.from(doc.querySelectorAll('figure table'));
      const cleanText = (td) => td.textContent
        .replace(/[\uFE33\uFE34\u007C\uFF5C\u2758\u2502\u254E]/g, '')
        .trim();
      const stripBang = (s) => s.replace(/^[\u2757!\s]+/, '').replace(/[\u2757]/g, '').trim();
      const progressItems = [];
      if (tables[0]) {
        Array.from(tables[0].querySelectorAll('tbody tr')).forEach(tr => {
          const cells = tr.querySelectorAll('td');
          if (cells.length >= 2) {
            const totalArp = parseInt(cells[0].textContent.replace(/[^0-9]/g, '').trim(), 10);
            const rawName = stripBang(cleanText(cells[1]));
            if (!rawName || !/[a-zA-Z]/.test(rawName)) return;
            const name = rawName.replace(/(\d+)\s*Battle\s*Tokens?/gi, '$1 \uD83C\uDFC5');
            progressItems.push({ totalArp, name });
          }
        });
      }
      const shopItems = [];
      if (tables[1]) {
        Array.from(tables[1].querySelectorAll('tbody tr')).forEach(tr => {
          const cells = tr.querySelectorAll('td');
          if (cells.length >= 2) {
            const tokens = cells[0].textContent.replace(/[^0-9]/g, '').trim();
            const rawText = cleanText(cells[1]);
            if (!rawText || !/[a-zA-Z]/.test(rawText)) return;
            const hasGame = /\u2757/.test(rawText);
            const reward = stripBang(rawText);
            if (tokens && reward && reward.length > 1)
              shopItems.push({ tokens: parseInt(tokens, 10), reward: hasGame ? '\uD83C\uDFAE ' + reward : reward });
          }
        });
      }
      return { progressItems, shopItems };
    } catch (e) {
      console.debug('Error fetching battle pass forum post:', e);
      return { progressItems: [], shopItems: [] };
    }
  }

  function drawBattlePass(data, forumData) {
    const wrap = document.createElement("div");
    let targetTime = 0;
    if (data.countdown) targetTime = new Date(data.countdown).getTime();
    const timerAttr = targetTime > 0 ? ` data-until="${targetTime}"` : "";
    const tokensCount = parseInt(data.tokensCount, 10) || 0;
    const tokensTotal = parseInt(data.tokensTotal, 10) || 135;
    const progressPct = Math.min(100, Math.round((tokensCount / tokensTotal) * 100));
    const progressItems = (forumData && forumData.progressItems) || [];
    const shopItems = (forumData && forumData.shopItems) || [];
    let cachedClaimed = {};
    try { cachedClaimed = JSON.parse(localStorage.getItem('awa-bp-claimed-idx') || '{}'); } catch(e) {}
    data.markers.forEach((m, i) => { if (m.state === 'claimed') cachedClaimed[i] = true; });
    try { localStorage.setItem('awa-bp-claimed-idx', JSON.stringify(cachedClaimed)); } catch(e) {}
    const tok = (s) => marks(String(s || '')).replace(/(\d+)\s*(?:Battle\s*Tokens?|\uD83C\uDFC5)/gi, '<span class="amc-token">$1</span>');
    const bpUrl = data.url ? (data.url.startsWith('http') ? data.url : `${location.origin}${data.url}`) : `${location.origin}/control-center/battle-pass/3`;
    let html = tmrHtml('bp', 'amc-hero--bp', timerAttr) +
      `<a href="${location.origin}/battle-store" target="_blank" class="amc-icon-btn amc-bp-store" title="Battle Store"><i class="fa-solid fa-store"></i></a>`;
    let msDone = 0;
    data.markers.forEach((m, i) => { if (m.state === 'claimed' || m.state === 'unlockable' || cachedClaimed[i]) msDone++; });
    const msTotal = data.markers.length;
    const msPct = msTotal ? Math.round((msDone / msTotal) * 100) : 0;
    const card = (cls, label, got, tot, pct) => `<a href="${bpUrl}" target="_blank" class="amc-progress-card${cls}">
        <div class="amc-progress-card-label"><span>${label}</span><span>↗</span></div>
        <div class="amc-progress-card-value">${got} <span class="amc-progress-total">/ ${tot}</span></div>
        <div class="amc-meter amc-meter--fine"><div class="amc-meter-bar"><span style="--amc-pct:${pct}%"></span></div><span class="amc-meter-text">${pct}%</span></div>
      </a>`;
    html += `<div class="amc-bp-summary">${card(' amc-progress-card--tok', t('bpTokens'), tokensCount, tokensTotal, progressPct)}${card(' amc-progress-card--ms', t('bpMilestones'), msDone, msTotal, msPct)}</div>`;
    html += `<details class="bp-section" open>
      <summary class="bp-section-summary"><span class="bp-section-title">${t('bpMilestones')}</span></summary>
      <div class="bp-section-content">
        <table class="bp-list-table">
          <thead><tr><th>ARP</th><th>Reward</th><th></th></tr></thead>
          <tbody>`;
    data.markers.forEach((m, i) => {
      const forumItem = progressItems[i];
      const displayTitle = tok((forumItem && forumItem.name) ? forumItem.name : (m.title || ''));
      const displayArp = (m.requiredArp !== undefined && m.requiredArp !== null) ? m.requiredArp : '';
      let tag = '', rowClass, progressBadge = '';
      if (m.state === 'claimed' || cachedClaimed[i]) { tag = stTag('open', t('bpClaimed')); rowClass = 'bp-row-claimed'; }
      else if (m.state === 'unlockable') { tag = stTag('warn', t('bpClaim')); rowClass = 'bp-row-claimable'; }
      else if (m.state === 'in_progress') {
        tag = stTag('next', t('bpNext')); rowClass = 'bp-row-next';
        if (m.progressText) progressBadge = `<span class="bp-progress-badge">${m.progressText}</span>`;
      } else { rowClass = 'bp-row-locked'; }
      html += `<tr class="${rowClass}"><td class="bp-arp-cell">${displayArp}</td><td class="bp-title-cell">${displayTitle}${progressBadge}</td><td class="bp-icon-cell">${tag}</td></tr>`;
    });
    html += `</tbody></table></div></details>`;
    if (shopItems.length) {
      html += `<details class="bp-section">
        <summary class="bp-section-summary"><span class="bp-section-title">BP Store</span></summary>
        <div class="bp-section-content">
          <table class="bp-list-table">
            <thead><tr><th>Tokens</th><th>Reward</th></tr></thead>
            <tbody>`;
      shopItems.forEach(s => {
        html += `<tr><td class="bp-arp-cell"><span class="amc-token">${s.tokens}</span></td><td class="bp-title-cell">${marks(s.reward)}</td></tr>`;
      });
      html += `</tbody></table></div></details>`;
    }
    wrap.innerHTML = html;
    return wrap;
  }

  async function renderBattlePassTab() {
    const container = document.getElementById("battle-pass");
    if (!container) return;
    try {
      container.innerHTML = `<div class="amc-state">${t('loadingBattlePass') || 'Loading Battle Pass...'}</div>`;
      const [data, forumData] = await Promise.all([fetchBattlePassData(), fetchBattlePassForumPost()]);
      if (!data || !data.markers.length) {
        container.innerHTML = `<div class="amc-state amc-state--error">${t('noBattlePassData') || 'No data found.'}</div>`;
        return;
      }
      container.innerHTML = "";
      container.appendChild(drawBattlePass(data, forumData));
      dock(container.querySelector('.amc-hero--bp'), container.querySelector('.amc-bp-store'));
      bpSnap(data);
      setTimeout(updateMarketplaceCountdowns, 0);
    } catch (e) {
      console.error("Error loading Battle Pass:", e);
      if (container) container.textContent = t('errorLoadingBattlePass') || 'Error loading Battle Pass';
    }
  }
  function updateGameVaultTimer() {
    const box = document.querySelector('#tabContentMEG .gv-timer-container:not(.amc-hero--bp)');
    if (!box) return;
    const diff = chosenTime - Date.now();
    box.classList.toggle('is-open', diff <= 0);
    if (diff <= 0) return;
    setTmr(box, 'gv', diff);
    box.querySelectorAll('.gv-timer-box').forEach(b => b.classList.toggle('urgent', diff < ONE_DAY));}
  async function renderGameVaultTab(selectedKey = "d15") {
    try {
      const container = document.getElementById("game-vault");
      if (!container) return;
      if (!container.querySelector('.game-vault-table')) {
        container.innerHTML = `<div class="amc-state">${t('initGameVaultStatus')}</div>`;}
      const games = await fetchGameVaultRows();
      if (!games.length) {
        container.innerHTML = `<div class="amc-state">${t('noGameVaultData')}</div>`;
        return;}
      container.innerHTML = tmrHtml('gv');
      container.appendChild(drawGameVault(selectedKey, games));
      const gvSel = container.querySelector("#gv-discount");
      gvSel.addEventListener("change", e => {
        const key = e.target.value;
        localStorage.setItem("awa-gv-discount", key);
        renderGameVaultTab(key);});
      dock(container.querySelector('.gv-timer-container'), gvSel);
      updateGameVaultTimer();
    } catch (e) {
      console.error("Error loading Game Vault:", e);
      const container = document.getElementById("game-vault");
      if (container) container.innerHTML = `<div class="amc-state amc-state--error">${t('errorLoadingGameVault')}</div>`;}}
  document.addEventListener('click', function (e) {
    const summary = e.target.closest('summary');
    if (!summary) return;
    const details = summary.parentElement;
    if (!details || !details.classList.contains('issues-details')) return;
    if (details.classList.contains('main-issues')) {
      if (!details.open) {
        details.open = true;}
      e.preventDefault();
      e.stopPropagation();
      return;}
    if (!details.open) {
      const container = details.parentElement;
      if (container) {
        const others = container.querySelectorAll(':scope > details.issues-details');
        others.forEach(d => {
          if (d !== details && !d.classList.contains('main-issues')) {
            d.removeAttribute('open');}});}}});
  function renderArpLog(container) {
    container.innerHTML = `
        <div class="arp-controls">
            <input type="date" id="arp-start" class="arp-input">
            <span class="amc-range-sep">${t('to')}</span>
            <input type="date" id="arp-end" class="arp-input">
            <button id="arp-load" class="arp-load-btn">${t('load')}</button>
        </div>
        <div id="arp-results"></div>
    `;
    const now = new Date();
    const utcYear = now.getUTCFullYear();
    const utcMonth = now.getUTCMonth();
    const start = new Date(Date.UTC(utcYear, utcMonth, 1));
    const end = new Date(Date.UTC(utcYear, utcMonth + 1, 0));
    document.getElementById("arp-start").value = start.toISOString().split("T")[0];
    document.getElementById("arp-end").value = end.toISOString().split("T")[0];
    document.getElementById("arp-load").addEventListener("click", async () => {
      const from = document.getElementById("arp-start").value;
      const to = document.getElementById("arp-end").value;
      const url = `${location.origin}/account/arp-log?from=${from}&to=${to}&max=500000`;
      const resp = await fetch(url, { credentials: "include" });
      const html = await resp.text();
      const doc = new DOMParser().parseFromString(html, "text/html");
      const rows = doc.querySelectorAll(".card-table-row");
      const entries = [];
      rows.forEach(row => {
        const action = row.querySelector(".col-lg-5, .col-4")?.innerText.trim();
        const arp = row.querySelector(".text-center")?.innerText.trim();
        const date = row.querySelector(".justify-content-end")?.innerText.trim();
        if (action && arp && date) entries.push({ action, arp: parseInt(arp, 10), date });});
      renderArpAccordion(entries);});}
  function renderArpAccordion(entries) {
    const priorityMap = {
      "Daily Login Calendar": 1,
      "Daily Login Streak": 2,
      "Complete Minigame": 3,
      "Time on Site": 4,
      "Twitch Passive": 5,
      "Discord Poll": 6,
      "Steam Quest": 7};
    const grouped = {};
    entries.forEach(e => {
      if (!grouped[e.date]) grouped[e.date] = [];
      grouped[e.date].push(e);});
    const container = document.getElementById("arp-results");
    container.innerHTML = "";
    const sortedDates = Object.keys(grouped).sort((a, b) => b.localeCompare(a));
    const mx = Math.max(1, ...sortedDates.map(d => Math.abs(grouped[d].reduce((sum, i) => sum + i.arp, 0))));
    sortedDates.forEach(date => {
      const items = grouped[date];
      items.sort((a, b) => {
        const pA = priorityMap[a.action] || 999;
        const pB = priorityMap[b.action] || 999;
        if (pA !== pB) return pA - pB;
        return a.action.localeCompare(b.action);});
      const total = items.reduce((sum, i) => sum + i.arp, 0);
      const row = document.createElement("div");
      row.className = "arp-list-row" + (total < 0 ? " is-negative" : "");
      row.innerHTML = `
                <div class="arp-row-header">
                    <span class="arp-date">${date}</span>
                    <span class="amc-daybar"><span style="--amc-pct:${Math.round(Math.abs(total) / mx * 100)}%"></span></span>
                    <span class="arp-total">${total} ARP <i class="fa-solid fa-caret-right"></i></span>
                </div>
                <div class="arp-row-details" style="display:none;"></div>
            `;
      const detailsDiv = row.querySelector(".arp-row-details");
      items.forEach(item => {
        const detailItem = document.createElement("div");
        detailItem.className = "arp-detail-item" + (item.arp < 0 ? " is-negative" : "");
        detailItem.innerHTML = `<span>${item.action}</span><span>${item.arp}</span>`;
        detailsDiv.appendChild(detailItem);});
      const header = row.querySelector(".arp-row-header");
      const icon = header.querySelector("i");
      header.addEventListener("click", () => {
        const isOpen = detailsDiv.style.display === "block";
        detailsDiv.style.display = isOpen ? "none" : "block";
        icon.className = isOpen ? "fa-solid fa-caret-right" : "fa-solid fa-caret-down";
        row.classList.toggle("open", !isOpen);});
      container.appendChild(row);});}
  function parseUtcDate(dateStr) {
    if (!dateStr || typeof dateStr !== "string") return null;
    const m = dateStr.match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})(?::(\d{2}))?$/);
    if (!m) return null;
    const [, y, mo, d, h, mi] = m;
    return new Date(Date.UTC(+y, +mo - 1, +d, +h, +mi));}
  function countdownString(targetDate) {
    const nowUtcMs = Date.now();
    const diffMs = targetDate.getTime() - nowUtcMs;
    if (diffMs <= 0) return "expired";
    const diffMinutes = Math.floor(diffMs / 60000);
    const hours = Math.floor(diffMinutes / 60);
    const minutes = diffMinutes % 60;
    const days = Math.floor(hours / 24);
    if (days > 0) return `${days}d ${hours % 24}h`;
    return `${hours}h ${minutes}m`;}
  function saveCache(key, data) {
    try {
      localStorage.setItem(key, JSON.stringify({
        timestamp: Date.now(),
        data: data
      }));
    } catch (e) { console.error("Cache save failed", e); }}
  function loadCache(key) {
    try {
      const item = localStorage.getItem(key);
      if (!item) return null;
      return JSON.parse(item).data;
    } catch (e) { return null; }}
  function detectGiveawayType(title) {
    if (title.includes("Blind Auction")) return "💸";
    if (title.includes("Sweepstakes")) return "🎟️";
    return "";}
  async function gaInfo(id) {
    try {
      const res = await fetch(`${location.origin}/community-giveaways/${String(id).split(':')[0]}`, { headers: { accept: "text/html" }, credentials: "include" });
      if (!res.ok) return { type: "", entered: false };
      const html = await res.text();
      const doc = new DOMParser().parseFromString(html, "text/html");
      return { type: detectGiveawayType(html), entered: /entered/i.test(doc.querySelector(".giveaway-status")?.textContent || "") };
    } catch { return { type: "", entered: false }; }}
  const GA_GITHUB_URL = 'https://raw.githubusercontent.com/MeguminShiro/awa-megumin-alien-center/main/data/ga_list.json';
  const GA_LIST_CACHE_KEY = 'awa_gh_ga_list';
  const GA_LIST_TIME_KEY  = 'awa_gh_ga_list_ts';
  const GA_USER_STATE_KEY = 'awa_ga_user_states';
  function getGAUserStates()             { try { return JSON.parse(localStorage.getItem(GA_USER_STATE_KEY)) || {}; } catch { return {}; } }
  function saveGAUserState(id, state)    { const s = getGAUserStates(); s[id] = state; localStorage.setItem(GA_USER_STATE_KEY, JSON.stringify(s)); }
  async function getGAMasterList() {
      const cached = localStorage.getItem(GA_LIST_CACHE_KEY);
      const ts     = localStorage.getItem(GA_LIST_TIME_KEY);
      if (cached && ts && (Date.now() - parseInt(ts)) < 86400000) {
          try { return JSON.parse(cached); } catch(e) {}
      }
      try {
          const res  = await fetch(GA_GITHUB_URL);
          if (!res.ok) throw new Error("HTTP error " + res.status);
          const json = await res.json();
          localStorage.setItem(GA_LIST_CACHE_KEY, JSON.stringify(json));
          localStorage.setItem(GA_LIST_TIME_KEY,  Date.now().toString());
          return json;
      } catch (e) {
          console.error("Error fetching GA Master List:", e);
          if (cached) { try { return JSON.parse(cached); } catch(e) {} }
          return { giveaways: {} };
      }
  }
  const GA_COOKIE_NAME = "awa_claimed_giveaways";
  const GIVEAWAY_KEYS_CACHE_KEY = "awa_giveaway_keys_cache";
  const PAGE_SIZE = 15;
  function getClaimedFromCookie() {
    const raw = document.cookie.split("; ").find(r => r.trim().startsWith(GA_COOKIE_NAME + "="));
    if (!raw) return [];
    try { return JSON.parse(decodeURIComponent(raw.split("=")[1])); }
    catch { return []; }}
  function saveClaimedToCookie(ids) {
    const expires = new Date();
    expires.setFullYear(expires.getFullYear() + 1);
    document.cookie = `${GA_COOKIE_NAME}=${encodeURIComponent(JSON.stringify(ids))}; expires=${expires.toUTCString()}; path=/`;}
  function buildGiveawayKeysMapFromWindow(win) {
    if (!win || !Array.isArray(win.giveawayKeys)) return {};
    return win.giveawayKeys.reduce((acc, e) => {
      acc[e.giveaway_id] = {
        status: e.status,
        remaining: typeof e.remaining === "number" ? e.remaining : null};
      return acc;}, {});}
  async function ensureGiveawayKeys(firstIdForBootstrap) {
    if (window.giveawayKeys && Object.keys(window.giveawayKeys).length > 2) {
      return buildGiveawayKeysMapFromWindow(window);}
    const cached = localStorage.getItem(GIVEAWAY_KEYS_CACHE_KEY);
    if (cached) {
      const parsed = JSON.parse(cached);
      if (Date.now() - (parsed.ts || 0) < 30 * 60 * 1000) return parsed.map;}
    if (!firstIdForBootstrap) return {};
    return new Promise(resolve => {
      const ifr = document.createElement("iframe");
      ifr.style.cssText = "display:none;width:1px;height:1px;opacity:0;";
      ifr.src = `${location.origin}/community-giveaways/${firstIdForBootstrap}`;
      document.body.appendChild(ifr);
      let waited = 0;
      const poll = setInterval(() => {
        try {
          const iw = ifr.contentWindow;
          const m = buildGiveawayKeysMapFromWindow(iw);
          if (Object.keys(m).length) {
            clearInterval(poll);
            document.body.removeChild(ifr);
            localStorage.setItem(GIVEAWAY_KEYS_CACHE_KEY, JSON.stringify({ ts: Date.now(), map: m }));
            resolve(m);
          }} catch { }
        waited += 500;
        if (waited >= 8000) {
          clearInterval(poll);
          if (ifr.parentNode) document.body.removeChild(ifr);
          resolve({});}}, 500);});}
  async function fetchCommunityGAs() {
    const seen = new Set(), merged = [];
    for (let page = 1; page <= 5; page++) {
      try {
        const res = await fetch(`${location.origin}/esi/featured-tile-data/CommunityGiveaway${page > 1 ? `/${page}` : ''}`, {
          headers: { "accept": "*/*", "x-requested-with": "XMLHttpRequest" }, credentials: "include"});
        const data = await res.json();
        const items = Array.isArray(data?.data) ? data.data : (Array.isArray(data) ? data : []);
        if (!items.length) break;
        items.forEach(it => {
          const id = String(it.id).split(':')[0];
          if (!seen.has(id)) { seen.add(id); merged.push(it); }});
        await new Promise(r => setTimeout(r, 200));
      } catch (e) { break; }}
    return merged;}

  async function renderCommunityGA(container) {
    const mount = container.querySelector('#community-ga');
    if (!mount) return;
    mount.innerHTML = `
    <table class="awa-table community-ga-table amc-rows">
      <thead>
        <tr>
          <th>${currentLang === 'English' ? 'GA' : t('GA')}</th>
          <th>Tier</th>
          <th>${t('host') || 'Host'}</th>
          <th>${t('ends') || 'Ends'}</th>
        </tr>
      </thead>
      <tbody></tbody>
    </table>
  `;
    const tbody = mount.querySelector('tbody');
    const renderRows = (items) => {
      tbody.innerHTML = "";
      const nowUtcMs = Date.now();
      const active = items
        .map(g => ({ g, closesUtc: parseUtcDate(g.closesAt) }))
        .filter(x => x.closesUtc && x.closesUtc.getTime() > nowUtcMs);
      active.sort((a, b) => {
        const ad = a.closesUtc.getTime();
        const bd = b.closesUtc.getTime();
        if (ad !== bd) return ad - bd;
        return (a.g.title || "").localeCompare(b.g.title || "");});
      for (const { g } of active) {
        const url = `${location.origin}/community-giveaways/${String(g.id).split(':')[0]}`;
        const row = document.createElement('tr');
        row.setAttribute("data-ga-id", g.id);
        let typeIcon = detectGiveawayType(g.title);
        if (g.detectedType) typeIcon = g.detectedType;
        const isEntered = g.userHasEntered;
        const timeStr = countdownString(parseUtcDate(g.closesAt));
        const urg = parseUtcDate(g.closesAt).getTime() - Date.now() < 3600000 ? ' is-urgent' : '';
        if (isEntered) row.classList.add('entered-ga');
        row.setAttribute('data-tier', (g.tier || 1) + '+');
        row.innerHTML = `
          <td><a href="${url}" target="_blank">${gaKind(typeIcon)}${esc(untag(g.title))}</a>${g.rg ? `<span class="amc-ga-rg">${g.rg.join(' ').toUpperCase()}</span>` : ''}</td>
          <td>${+g.tier || 1}+</td>
          <td>${esc(untag(g.creator?.username))}</td>
          <td><span class="amc-ends${urg}">${timeStr}</span></td>
        `;
        tbody.appendChild(row);}};
    const cachedData = loadCache('awa-community-ga');
    if (cachedData) renderRows(cachedData);
    let allGiveaways = await fetchCommunityGAs();
    if (cachedData) {
      const nowUtcMs = Date.now();
      cachedData.forEach(cachedItem => {
        const closesUtc = parseUtcDate(cachedItem.closesAt);
        if (!closesUtc || closesUtc.getTime() <= nowUtcMs) return;
        const cleanId = String(cachedItem.id).split(':')[0];
        const exists = allGiveaways.find(a => String(a.id).split(':')[0] === cleanId);
        if (exists) {
          if (cachedItem.detectedType) { exists.detectedType = cachedItem.detectedType; exists.detectedTypeChecked = true; }
          if (cachedItem.userHasEntered) { exists.userHasEntered = true; }
        } else {
          allGiveaways.push(cachedItem);
        }
      });
    }
    renderRows(allGiveaways);
    saveCache('awa-community-ga', allGiveaways);
    const runBackgroundChecks = async () => {
      const delay = (ms) => new Promise(r => setTimeout(r, ms));
      for (const item of allGiveaways) {
        if (item.userHasEntered && item.detectedTypeChecked) continue;
        try {
          await delay(500);
          const row = tbody.querySelector(`tr[data-ga-id="${item.id}"]`);
          if (!row) continue;
          const info = await gaInfo(item.id);
          const icon = info.type;
          if (icon !== item.detectedType) {
            item.detectedType = icon;
            item.detectedTypeChecked = true;
            const iconEl = row.querySelector('.ga-type-icon');
            if (iconEl) iconEl.outerHTML = gaKind(icon);}
          if (!item.userHasEntered) {
            if (info.entered) {
              item.userHasEntered = true;
              row.classList.add('entered-ga');}}
          saveCache('awa-community-ga', allGiveaways);
        } catch (e) { console.warn("Background check failed for", item.id); }}};
    runBackgroundChecks();}
  let dynamicStartsWithList = [];
  const STARTS_WITH_LIST_URL = "https://raw.githubusercontent.com/MeguminShiro/awa-megumin-alien-center/main/galist.txt";
  async function updateStartsWithList() {
    if (!STARTS_WITH_LIST_URL || STARTS_WITH_LIST_URL.includes("YOUR_USERNAME")) return;
    try {
      const cachedStr = localStorage.getItem('awa-starts-with-list-cache');
      if (cachedStr) {
        const cached = JSON.parse(cachedStr);
        if (Date.now() - cached.timestamp < 24 * 60 * 60 * 1000) {
          if (cached.data && cached.data.length > 0) {
            dynamicStartsWithList = cached.data;}
          return;}}
      const res = await fetch(STARTS_WITH_LIST_URL);
      if (res.ok) {
        const text = await res.text();
        const list = text.split('\n').map(s => s.trim().toLowerCase()).filter(s => s.length > 0);
        if (list.length > 0) {
          dynamicStartsWithList = list;
          localStorage.setItem('awa-starts-with-list-cache', JSON.stringify({
            timestamp: Date.now(),
            data: list}));}}} catch (e) {console.warn("Failed to update startsWith list from external source", e);}}
  updateStartsWithList();
  function formatTitle(rawTitle) {
    let title = rawTitle.replace(/ Key Giveaway$/, "").replace(/ Giveaway$/, "");
    if (title.endsWith(" Steam Playtest")) return `🎮 Steam｜${title.replace(/ Steam Playtest$/, "")} Playtest`;
    if (title.endsWith(" Steam Game Key")) return `🎮 Steam｜${title.replace(/ Steam Game Key$/, "")}`;
    if (title.endsWith(" Steam Game")) return `🎮 Steam｜${title.replace(/ Steam Game$/, "")}`;
    if (title.endsWith(" Steam")) return `🎮 Steam｜${title.replace(/ Steam$/, "")}`;
    if (title.endsWith(" DLC")) return `🧧 DLC｜${title.replace(/ DLC$/, "")}`;
    if (title.endsWith(" Epic Game") || title.endsWith(" Epic Games")) return `🎮 Epic Games｜${title.replace(/ Epic (Game|Games)$/, "")}`;
    const startsWithList = dynamicStartsWithList || [];
    for (const prefix of startsWithList) {
      if (title.toLowerCase().startsWith(prefix)) {
        let rest = title.slice(prefix.length);
        rest = rest.trimStart();
        rest = rest.replace(/^:\s*/, "");
        const originalPrefix = title.substring(0, prefix.length);
        if (!rest) {return `🧧 ${originalPrefix}`;}
        return `🧧 ${originalPrefix}｜${rest}`;}}
    if (title.endsWith(" Exclusive Alienware Game Pack")) return `🧧 ${title.replace(/ Exclusive Alienware Game Pack$/, "｜Exclusive Alienware Game Pack")}`;
    if (title.endsWith(" Exclusive Game Pack")) return `🧧 ${title.replace(/ Exclusive Game Pack$/, "｜Exclusive Game Pack")}`;
    if (title.endsWith(" Alienware Game Pack")) return `🧧 ${title.replace(/ Alienware Game Pack$/, "｜Alienware Game Pack")}`;
    if (title.endsWith(" Game Pack")) return `🧧 ${title.replace(/ Game Pack$/, "｜Game Pack")}`;
    return title;}
  async function renderGiveaways(page = 1) {
    if (typeof page !== "number") page = 1;
    const container = document.querySelector("#ga");
    if (!container) return;
    container.innerHTML = `<div class="amc-state">${t('initGiveawayStatus')} <span id="ga-progress">0%</span></div>`;
    const progressEl = container.querySelector("#ga-progress");
    let p = 0;
    const progTimer = setInterval(() => {
      p = Math.min(95, p + 5);
      if (progressEl) progressEl.textContent = `${p}%`;}, 150);
    const renderPagination = (totalPages) => {
      return `
        <div class="awa-pagination-container">
          <div class="awa-pagination">
            <button type="button" id="awa-ga-page-home" title="${t('backToPage1')}"><i class="fa-solid fa-backward-step"></i></button>
            <button type="button" id="awa-ga-prev" ${page <= 1 ? "disabled" : ""} title="${t('prev')}">«</button>
            <span>${t('Page')} ${page} / ${totalPages}</span>
            <button type="button" id="awa-ga-next" ${page >= totalPages ? "disabled" : ""} title="${t('next')}">»</button>
            <input id="awa-ga-page-input" type="number" min="1" max="${totalPages}" placeholder="#">
            <button type="button" id="awa-ga-page-go">${t('Go')}</button>
          </div>
        </div>
      `;};
    const attachPageEvents = (totalPages) => {
      container.querySelector("#awa-ga-prev")?.addEventListener("click", () => renderGiveaways(page - 1));
      container.querySelector("#awa-ga-next")?.addEventListener("click", () => renderGiveaways(page + 1));
      const input = container.querySelector("#awa-ga-page-input");
      const goBtn = container.querySelector("#awa-ga-page-go");
      const homeBtn = container.querySelector("#awa-ga-page-home");
      goBtn?.addEventListener("click", () => {
        const val = parseInt(input?.value, 10);
        if (Number.isFinite(val) && val > 0 && val <= totalPages) renderGiveaways(val);});
      input?.addEventListener("keydown", e => {if (e.key === "Enter") goBtn?.click();});
      homeBtn?.addEventListener("click", () => renderGiveaways(1));};
    const renderGAList = (items, totalPages) => {
      const gkMap = window._currentGkMap || {};
      const claimedIds = getClaimedFromCookie();
      const userStates = getGAUserStates();
      container.innerHTML = "";
      let html = `
        <table class="awa-giveaways-table amc-rows">
          <thead><tr><th>GA</th><th>Tier</th><th>${t('statusLabel') || 'Status'}</th></tr></thead>
          <tbody>
      `;
      items.forEach(item => {
        const title = formatTitle(item.title);
        const link = `${location.origin}/ucf/show/${item.id}/`;
        const gk = gkMap[item.id];
        let status = "⌛";
        let claimed = false;
        
        let localState = userStates[item.id];
        if (gk?.status === "assigned" || claimedIds.includes(parseInt(item.id)) || localState === "claimed") {
          status = "🔑";
          claimed = true;
          if (!claimedIds.includes(parseInt(item.id))) {
            claimedIds.push(parseInt(item.id));
            saveClaimedToCookie(claimedIds);}
          if (localState !== "claimed" && window.user_is_logged_in) {
             saveGAUserState(item.id, "claimed");}}
        else if (localState === "missed") {
          status = "❌";
        }

        let tierLabel = '1+';
        if (item.arp) tierLabel = item.arp;
        else if (item.tier) tierLabel = item.tier;

        const gst = gaTag(status, claimed ? 'claimed' : localState);
        const tierCell = item.arp ? `${String(item.arp).replace(/\s*ARP\s*$/i, '')} <small>ARP</small>` : tierLabel;
        html += `
          <tr data-ga-id="${item.id}" data-tier="${tierLabel}" ${item.arp ? `data-arp="${item.arp}"` : ''} data-state="${gst.key}" class="${claimed ? 'claimed-ga' : ''}">
            <td><a href="${link}" target="_blank">${marks(title)}</a></td>
            <td class="ga-tier-cell">${tierCell}</td>
            <td class="ga-status-cell" data-id="${item.id}" data-url="${link}" data-state="${gst.key}">${gst.html}</td>
          </tr>
        `;});
      html += `</tbody></table>`;
      container.innerHTML = html;
      container.innerHTML += renderPagination(totalPages);
      attachPageEvents(totalPages);};
    const delay = (ms) => new Promise(r => setTimeout(r, ms));
    try {
      const masterList = await getGAMasterList();
      const giveawaysObj = masterList.giveaways || {};
      const gaArray = Object.keys(giveawaysObj).map(id => {
          return { id: id, ...giveawaysObj[id] };
      }).sort((a, b) => parseInt(b.id) - parseInt(a.id));

      if (gaArray.length > 0) {
        const firstId = gaArray[0].id;
        ensureGiveawayKeys(firstId).then(gkMap => {
          window._currentGkMap = gkMap;
          const totalPages = Math.ceil(gaArray.length / PAGE_SIZE) || 1;
          const startIdx = (page - 1) * PAGE_SIZE;
          const pageItems = gaArray.slice(startIdx, startIdx + PAGE_SIZE);
          
          renderGAList(pageItems, totalPages);
          runBackgroundChecks();});
      } else {
        clearInterval(progTimer);
        container.textContent = t('noGameVaultData') || "No giveaways found.";
      }
    } catch (err) {
      clearInterval(progTimer);
      console.error("Error loading giveaways:", err);
      container.textContent = amcCN("抽奖数据加载失败。", "Error loading giveaways.");}
    async function runBackgroundChecks() {
      const cells = Array.from(container.querySelectorAll(".ga-status-cell"));
      if (!cells.length) return;
      clearInterval(progTimer);
      if (progressEl) progressEl.textContent = "100%";
      const claimedIds = getClaimedFromCookie();
      const promises = cells.map(async (cell, index) => {
        const id = cell.dataset.id;
        const isAlreadyClaimed = (cell.dataset.state === 'key');
        if (isAlreadyClaimed) return;
        if (!window.user_is_logged_in) {
            gaCell(cell, "❓");
            return;}
        const row = cell.closest('tr');
        await delay(index * 100);
        const cleanId = String(id).split(':')[0];
        const iframe = document.createElement("iframe");
        iframe.style.display = "none";
        iframe.src = `${location.origin}/ucf/show/${cleanId}/`;
        document.body.appendChild(iframe);
        return new Promise(resolve => {
          let resolved = false;
          const finish = (statusIcon, state) => {
            if (resolved) return;
            resolved = true;
            if (statusIcon) gaCell(cell, statusIcon, state);
            if (state) saveGAUserState(id, state);
            if (iframe.parentNode) document.body.removeChild(iframe);
            resolve();
          };
          iframe.onload = () => {
            const processData = () => {
              if (resolved) return;
              try {
                const doc = iframe.contentDocument || iframe.contentWindow.document;
                const notifyContainer = doc.querySelector('[data-notify="container"]');
                const hasNotify = !!notifyContainer;
                const notifyText = notifyContainer ? notifyContainer.innerText : "";
                const html = doc.body.innerHTML;
                const text = doc.body.innerText;
                const claimed = hasNotify || /already claimed/i.test(text) || !!doc.getElementById('key-claimed') || doc.querySelector('.key-code') || (notifyText.toLowerCase().includes("key:"));
                const entered = /already entered/i.test(text);
                if (claimed) {
                  row.classList.add('claimed-ga');
                  if (!claimedIds.includes(parseInt(id))) {
                    claimedIds.push(parseInt(id));
                    saveClaimedToCookie(claimedIds);}
                  finish("🔑", "claimed");
                } else if (entered) {finish("✅", "claimed");
                } else {
                  const isOutOfStock = /out of stock/i.test(text) || /no keys remaining/i.test(text) || /all keys claimed/i.test(text) || /no more keys left/i.test(text) || html.includes("All out!");
                  finish(isOutOfStock ? "❌" : "✅", isOutOfStock ? "missed" : null);}
              } catch (e) {
                console.warn("BG check error for item:", id, e);
                finish("❓", null);}};
            const checkReady = setInterval(() => {
              if (resolved) {
                clearInterval(checkReady);
                return;}
              try {
                const iWin = iframe.contentWindow;
                if (iWin && iWin.jQuery && iWin.jQuery.active === 0) {
                  clearInterval(checkReady);
                  setTimeout(processData, 100);}
              } catch (e) { }}, 100);
            setTimeout(() => {
              if (!resolved) {
                clearInterval(checkReady);
                processData();}}, 2500);};
          setTimeout(() => finish(null, null), 10000);});});
      await Promise.all(promises);}}
  ; (function () {
    const TOUR_READY = false;
    if (!TOUR_READY || !window.user_is_logged_in) return;
    const TOUR_KEY = 'awaMeguminTour';
    if (localStorage.getItem(TOUR_KEY)) return;
    const steps = [
      {
        selector: '#toggleButton',
        title: '👽 Welcome to Megumin\'s Alien Center!',
        content: 'Click “+” to expand the tool.',
        mustClick: true,
        avatarUrl: 'https://lh3.googleusercontent.com/pw/AP1GczNkQ3foGURi5H71qrQhKoqXqmlxeAYKbdEIiSlSCY6qQANAI5JYyTZF-tot6k-r5ba5rsbeBvUqF04CdLBUxjQ5AiBvV0T4SAxFOQwaehX83OePSGc=w2400',
        avatarPosition: 'left',
        action: null,
        cleanup: null},
      {
        selector: '.tab-button[data-tab="artifacts"]',
        title: "t('tourArtifactsTitle')",
        content: 'View your Artifacts bonuses and manage equipped artifacts here.',
        mustClick: false,
        avatarUrl: 'AVATAR_URL_STEP_1',
        avatarPosition: 'right',
        action: () => document.querySelector('.tab-button[data-tab="artifacts"]').click(),
        cleanup: null},
      {
        selector: 'a[href*="/user-artifacts-room"]',
        title: '⚙️ Equipped Artifacts',
        content: 'Click to visit your Artifact Room and swap Artifacts.',
        mustClick: false,
        avatarUrl: 'AVATAR_URL_STEP_2',
        avatarPosition: 'left',
        action: null,
        cleanup: null},
      {
        selector: 'details.issues-details.main-issues',
        title: '⚠️ Have issues with Artifacts?',
        content: 'This panel holds FAQs. Let\'s see what\'s in here.',
        mustClick: false,
        avatarUrl: 'AVATAR_URL_STEP_3',
        avatarPosition: 'right',
        action: () => {
          document.querySelector('.tab-button[data-tab="artifacts"]').click();
          const main = document.querySelector('details.issues-details.main-issues');
          if (main) main.open = true;},
        cleanup: () => {
          const main = document.querySelector('details.issues-details.main-issues');
          if (main) main.open = false;}},
      {
        selector: 'details.issues-details.main-issues > details.issues-details',
        title: '📙 FAQ',
        content: 'Several FAQs to answer your questions.',
        mustClick: false,
        avatarUrl: 'AVATAR_URL_STEP_4',
        avatarPosition: 'left',
        action: () => {
          document.querySelector('.tab-button[data-tab="artifacts"]').click();
          const main = document.querySelector('details.issues-details.main-issues');
          if (main) main.open = true;
          const sub = main.querySelector('details.issues-details');
          if (sub) sub.open = true;},
        cleanup: () => {
          const sub = document.querySelector('details.issues-details.main-issues > details.issues-details');
          if (sub) sub.open = false;}},
      {
        selector: '.tab-button[data-tab="arpDetails"]',
        title: '🛸 Details Tab',
        content: 'Track events, quests, and other daily activities here.',
        mustClick: false,
        avatarUrl: 'AVATAR_URL_STEP_5',
        avatarPosition: 'right',
        action: () => {document.querySelector('.tab-button[data-tab="arpDetails"]').click();},
        cleanup: () => {
          const main = document.querySelector('details.issues-details.main-issues');
          if (main) main.open = false;},
        waitFor: () => new Promise(resolve => {
          const poll = () => {
            if (document.querySelector('#specialEventsTable')) resolve();
            else setTimeout(poll, 200);};
          poll();})},
      {
        selector: '#specialEventsTable',
        title: '📢 Special Events',
        content: 'You can visit Game Vault & Community Event by clicking on the titles here.',
        mustClick: false,
        avatarUrl: 'AVATAR_URL_STEP_6',
        avatarPosition: 'left',
        action: null,
        cleanup: null},
      {
        selector: '#tabContent .section-title a[href*="/control-center"]',
        title: '📺 Watch Twitch',
        content: 'Click to visit Control Center and see current live streamers.',
        mustClick: false,
        avatarUrl: 'AVATAR_URL_STEP_7',
        avatarPosition: 'right',
        action: null,
        cleanup: null,
        waitFor: () => new Promise(resolve => {
          const poll = () => {
            if (document.querySelector('#tabContent .section-title a[href*="/control-center"]'))
              resolve();
            else setTimeout(poll, 200);
          };
          poll();
        })},
      {
        selector: '.tab-button[data-tab="info"]',
        title: 'ℹ️ Info Tab',
        content: 'You missed the Tier info? Here they are with many useful AWA related links.',
        mustClick: false,
        avatarUrl: 'AVATAR_URL_STEP_8',
        avatarPosition: 'left',
        action: () => document.querySelector('.tab-button[data-tab="info"]').click(),
        cleanup: () => {
          document.querySelector('.tab-button[data-tab="arpDetails"]').click();
        },
        waitFor: () => new Promise(resolve => {
          const poll = () => {
            if (document.querySelector('.info-links')) resolve();
            else setTimeout(poll, 200);
          };
          poll();
        })},
      {
        selector: '.info-links',
        title: '🖥️ AWA Infos',
        content: 'Quick links to useful AWA tools & infos.',
        mustClick: false,
        avatarUrl: 'AVATAR_URL_STEP_9',
        avatarPosition: 'right',
        action: null,
        cleanup: null},
      {
        selector: 'details.issues-details > summary',
        title: '❔ AWA FAQs',
        content: 'Some common issues solution can be found here.',
        mustClick: false,
        avatarUrl: 'AVATAR_URL_STEP_10',
        avatarPosition: 'left',
        action: () => {
          const first = document.querySelector('details.issues-details > summary');
          first?.parentElement && (first.parentElement.open = true);},
        cleanup: () => {
          const first = document.querySelector('details.issues-details > summary');
          first?.parentElement && (first.parentElement.open = false);}},
      {
        selector: '#toggleButton',
        title: '🎉 And... that\'s ALL!',
        content: 'Hope it clears up things and enjoy exploring AWA with Megumin! 💟',
        mustClick: false,
        avatarUrl: 'AVATAR_URL_STEP_11',
        avatarPosition: 'right',
        action: () => {
          const w = document.getElementById('arpStatus');
          if (!w.classList.contains('minimized')) {
            w.classList.add('minimized');}
          steps[idx].state = { minimized: true };},
        cleanup: null}];
    const tourStyles = `
    .tour-overlay {
      position:fixed; top:0; left:0; width:100vw; height:100vh;
      background:rgba(0,0,0,0.6); z-index:9998; pointer-events:none;
    }
    .tour-highlight {
      position:relative!important; z-index:9999!important;
      box-shadow:0 0 0 3px #FFD700;
      animation:tourPulse 1.2s infinite ease-in-out;
    }
    @keyframes tourPulse {
      0%,100%{box-shadow:0 0 0 3px #FFD700;}
      50%   {box-shadow:0 0 0 8px #FFD70044;}
    }
    .tour-tooltip {
      position:absolute; z-index:9999;
      background:#111; color:#EEE;
      border:2px solid #FFD700;
      border-radius:10px;
      padding:16px; max-width:380px;
      display:flex; align-items:flex-start;
      pointer-events:all; font-family:'Segoe UI',sans-serif;
      box-shadow:0 4px 12px rgba(0,0,0,0.8);
    }
    .tour-tooltip.avatar-right { flex-direction:row-reverse; }
    .tour-avatar {
      width:120px; height:120px;
      background-size:cover; background-position:center;
      margin:0 16px 0 0; flex-shrink:0; border-radius:8px;
    }
    .tour-title {
      color:#FFD700; font-size:18px; font-weight:bold;
      margin:0 0 10px;
    }
    .tour-content {
      font-size:15px; line-height:1.4; margin:0;
    }
    .tour-nav {
      margin-top:14px; text-align:right;
    }
    .tour-nav button {
      background:rgba(255,215,0,0.2); border:1px solid #FFD700;
      width:36px; height:36px; border-radius:6px;
      font-size:18px; color:#FFD700; cursor:pointer;
      margin-left:10px; display:inline-flex;
      align-items:center; justify-content:center;
      transition:background .2s;
    }
    .tour-nav button:hover:not(:disabled) {
      background:rgba(255,215,0,0.4);
    }
    .tour-nav button:disabled {
      opacity:0.3; cursor:default;
    }
    `;
    const styleEl = document.createElement('style');
    styleEl.textContent = tourStyles;
    document.head.appendChild(styleEl);
    const overlay = document.createElement('div');
    overlay.className = 'tour-overlay';
    const tip = document.createElement('div');
    tip.className = 'tour-tooltip';
    tip.innerHTML = `
    <div class="tour-avatar"></div>
    <div style="flex:1">
      <div class="tour-title"></div>
      <div class="tour-content"></div>
      <div class="tour-nav">
        <button class="tour-prev">&lt;</button>
        <button class="tour-next">&gt;</button>
      </div>
    </div>
  `;
    document.body.append(overlay, tip);
    let idx = 0;
    const prevBtn = tip.querySelector('.tour-prev');
    const nextBtn = tip.querySelector('.tour-next');
    async function goTo(n) {
      const prev = idx;
      const prevStep = steps[prev];
      idx = n;
      if (n < prev && prevStep.cleanup) {
        prevStep.cleanup();}
      const step = steps[idx];
      step.action?.();
      if (step.waitFor) {
        nextBtn.disabled = true;
        await step.waitFor();
        nextBtn.disabled = false;}
      show();}
    function show() {
      if (idx === 0) {
        const w = document.getElementById('arpStatus');
        if (!w.classList.contains('minimized')) {
          document.querySelector('#toggleButton').click();}}
      document.querySelectorAll('.tour-highlight').forEach(el => {
        el.classList.remove('tour-highlight');});
      const s = steps[idx];
      if (idx === steps.length - 1) {
        const prevState = s.state || {};
        if (!prevState.minimized) {
          const w = document.getElementById('arpStatus');
          if (!w.classList.contains('minimized')) {
            document.querySelector('#toggleButton').click();}
          s.state = { minimized: true };}}
      if (idx > 0 && idx < steps.length - 1) {
        const w = document.getElementById('arpStatus');
        if (w.classList.contains('minimized')) {
          document.querySelector('#toggleButton').click();}}
      const el = document.querySelector(s.selector);
      if (!el) { return finish(); }
      el.classList.add('tour-highlight');
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      tip.querySelector('.tour-title').textContent = s.title;
      tip.querySelector('.tour-content').textContent = s.content;
      const avatarDiv = tip.querySelector('.tour-avatar');
      avatarDiv.style.backgroundImage = s.avatarUrl
        ? `url('${s.avatarUrl}')`
        : '';
      tip.classList.toggle('avatar-right', s.avatarPosition === 'right');
      prevBtn.disabled = (idx === 0);
      nextBtn.textContent = (idx === steps.length - 1 ? '💥' : '>');
      const M = 8;
      const wr = document.getElementById('arpStatus').getBoundingClientRect();
      const er = el.getBoundingClientRect();
      tip.style.left = '0px';
      tip.style.top = '0px';
      const tr = tip.getBoundingClientRect();
      let left, top;
      if (s.selector.includes('issues-details')) {
        left = window.scrollX + wr.left - tr.width - M;
        top = window.scrollY + er.top;
      } else {
        left = window.scrollX + wr.left - tr.width - M;
        top = window.scrollY + (idx === 0 ? er.top : er.bottom + M);}
      tip.style.left = `${left}px`;
      tip.style.top = `${top}px`;
      if (s.mustClick) {
        nextBtn.disabled = true;
        el.addEventListener('click', () => {
          nextBtn.disabled = false;
          setTimeout(() => goTo(idx + 1), 200);}, { once: true });}}
    function prev() {
      if (idx > 0) goTo(idx - 1).catch(console.error);}
    function next() {
      if (idx === steps.length - 1) return finish();
      goTo(idx + 1).catch(console.error);}
    function finish() {
      steps[idx].cleanup?.();
      overlay.remove();
      tip.remove();
      document.querySelectorAll('.tour-highlight')
        .forEach(el => el.classList.remove('tour-highlight'));
      localStorage.setItem(TOUR_KEY, '1');}
    prevBtn.addEventListener('click', prev);
    nextBtn.addEventListener('click', next);
    setTimeout(() => goTo(0), 300);})();
  const ACHIEVEMENT_MAP = {
    'ach_desc_add_first_border': 'Add your first border',
    'ach_desc_add_background_header_image': 'Add a background (Header image)',
    'ach_desc_visit_the_hive_page': 'Visit the Hive page',
    'ach_desc_visit_the_faq_page': 'Visit the FAQ page',
    'ach_desc_spend_1_hour_on_awa': 'Spend 1 hour on AWA',
    'ach_desc_post_a_relay': 'Post a Relay',
    'ach_desc_connect_discord': 'Connect Discord',
    'ach_desc_connect_your_twitch_account': 'Connect your Twitch account',
    'ach_desc_connect_your_steam_account': 'Connect your Steam account',
    'ach_desc_enter_a_comm_event': 'Enter a Comm Event',
    'ach_desc_make_your_first_purchase_in_the_marketplace': 'Make your first purchase in the Marketplace',
    'ach_desc_add_about_me': 'Add about me',
    'ach_desc_use_5_different_borders': 'Use 5 different borders',
    'ach_desc_use_10_different_borders': 'Use 10 different borders',
    'ach_desc_use_25_different_borders': 'Use 25 different borders',
    'ach_desc_change_your_border_once_a_day_for_a_week': 'Change your border once a day for a week',
    'ach_desc_change_your_border_once_a_month_for_a_year': 'Change your border once a month for a year',
    'ach_desc_change_your_avatar_once_a_month_for_1_year': 'Change your avatar once a month for 1 year',
    'ach_desc_change_your_avatar_once_a_month_for_3_months': 'Change your avatar once a month for 3 months',
    'ach_desc_change_your_avatar_once_a_month_for_6_months': 'Change your avatar once a month for 6 months',
    'ach_desc_enter_game_vault': 'Enter Game-Vault',
    'ach_desc_enter_game_vault_5_times': 'Enter Game-Vault 5 times',
    'ach_desc_enter_game_vault_12_times': 'Enter Game-Vault 12 times',
    'ach_desc_enter_game_vault_24_times': 'Enter Game-Vault 24 times',
    'ach_desc_get_1_game_from_game_vault': 'Get 1 game from game vault',
    'ach_desc_get_5_games_from_game_vault': 'Get 5 games from game vault',
    'ach_desc_get_10_games_from_game_vault': 'Get 10 games from game vault',
    'ach_desc_read_10_news_articles': 'Read 10 News Articles',
    'ach_desc_read_100_news_articles': 'Read 100 News Articles',
    'ach_desc_read_1000_news_articles': 'Read 1000 News Articles',
    'ach_desc_watch_10_videos': 'Watch 10 Videos',
    'ach_desc_watch_100_videos': 'Watch 100 Videos',
    'ach_desc_watch_1000_videos': 'Watch 1000 Videos',
    'ach_desc_comment_on_a_relay': 'Comment on a relay',
    'ach_desc_post_a_relay_small': 'Post a relay',
    'ach_desc_post_10_relays': 'Post 10 Relays',
    'ach_desc_post_50_relays': 'Post 50 relays',
    'ach_desc_react_to_a_relay': 'React to a relay',
    'ach_desc_react_to_10_relays': 'React to 10 relays',
    'ach_desc_react_to_50_relays': 'React to 50 relays',
    'ach_desc_react_to_100_relays': 'React to 100 relays',
    'ach_desc_vote_on_your_first_arena_connect_poll': 'Vote on your first Arena Connect Poll',
    'ach_desc_vote_on_10_arena_connect_polls': 'Vote on 10 Arena Connect polls',
    'ach_desc_vote_on_50_arena_connect_polls': 'Vote on 50 Arena Connect polls',
    'ach_desc_vote_on_100_arena_connect_polls': 'Vote on 100 Arena Connect polls',
    'ach_desc_vote_on_500_arena_connect_polls': 'Vote on 500 Arena Connect polls',
    'ach_desc_play_all_3_steam_quests': 'Play all 3 Steam quests',
    'ach_desc_play_all_3_steam_quests_5_times': 'Play all 3 Steam quests 5 times',
    'ach_desc_play_all_3_steam_quests_10_times': 'Play all 3 Steam quests 10 times',
    'ach_desc_play_all_3_steam_quests_20_times': 'Play all 3 Steam quests 20 times',
    'ach_desc_play_all_3_steam_quests_50_times': 'Play all 3 Steam quests 50 times',
    'ach_desc_steam_play_10_hours': 'Steam: Play 10 hours',
    'ach_desc_steam_play_50_hours': 'Steam: Play 50 hours',
    'ach_desc_steam_play_125_hours': 'Steam: Play 125 hours',
    'ach_desc_steam_play_500_hours': 'Steam: Play 500 hours',
    'ach_desc_steam_play_1000_hours': 'Steam: Play 1000 hours',
    'ach_desc_steam_play_2500_hours': 'Steam: Play 2500 hours',
    'ach_desc_steam_play_10000_hours': 'Steam: Play 10000 hours',
    'ach_desc_steam_play_10_steam_quests': 'Steam: Play 10 Steam Quests',
    'ach_desc_steam_play_25_steam_quests': 'Steam: Play 25 Steam Quests',
    'ach_desc_steam_play_50_steam_quests': 'Steam: Play 50 Steam Quests',
    'ach_desc_steam_play_100_steam_quests': 'Steam: Play 100 Steam Quests',
    'ach_desc_steam_play_365_steam_quests': 'Steam: Play 365 Steam Quests',
    'ach_desc_watch_10_hours_of_twitch_tv_on_hive_channels': 'Watch 10 hours of Twitch.tv on Hive channels',
    'ach_desc_watch_100_hours_of_twitch_tv_on_hive_channels': 'Watch 100 Hours of Twitch.tv on Hive channels',
    'ach_desc_watch_1000_hours_of_twitch_tv_on_hive_channels': 'Watch 1000 Hours of Twitch.tv on Hive channels',
    'ach_desc_watch_10_hours_of_twitch_on_nexus_channels': 'Watch 10 hours of Twitch on Nexus channels',
    'ach_desc_watch_100_hours_of_twitch_on_nexus_channels': 'Watch 100 hours of Twitch on Nexus channels',
    'ach_desc_watch_1000_hours_of_twitch_tv_on_nexus_channels': 'Watch 1000 Hours of Twitch.tv on Nexus channels',
    'ach_desc_be_a_member_for_1_year': 'Be a member for 1 year',
    'ach_desc_be_a_member_for_2_years': 'Be a member for 2 years',
    'ach_desc_be_a_member_for_3_years': 'Be a member for 3 years',
    'ach_desc_be_a_member_for_4_years': 'Be a member for 4 years',
    'ach_desc_be_a_member_for_5_years': 'Be a member for 5 years',
    'ach_desc_be_a_member_for_6_years': 'Be a member for 6 years',
    'ach_desc_be_a_member_for_7_years': 'Be a member for 7 years',
    'ach_desc_be_a_member_for_8_years': 'Be a  member for 8 years',
    'ach_desc_be_a_member_for_9_years': 'Be a member for 9 years',
    'ach_desc_be_a_member_for_10_years': 'Be a member for 10 years',
    'ach_desc_get_your_first_border_from_calendar_rewards': 'Get your first border from Calendar rewards',
    'ach_desc_get_all_the_borders_from_a_monthly_calendar': 'Get all the borders from a monthly calendar',
    'ach_desc_get_all_borders_from_calendar_for_3_months': 'Get all borders from calendar for 3 months',
    'ach_desc_get_all_borders_from_calendar_for_6_months': 'Get all borders from calendar for 6 months',
    'ach_desc_get_all_borders_from_calendar_for_1_year': 'Get all borders from calendar for 1 year',
    'ach_desc_receive_all_28_day_rewards_in_a_single_month': 'Receive all 28-day rewards in a single month',
    'ach_desc_receive_all_28_day_rewards_for_3_months': 'Receive all 28-day rewards for 3 months',
    'ach_desc_receive_all_28_day_rewards_for_6_months': 'Receive all 28-day rewards for 6 months',
    'ach_desc_receive_all_28_day_rewards_for_1_year': 'Receive all 28-day rewards for 1 year',
    'ach_desc_reach_tier_2': 'Reach Tier 2',
    'ach_desc_reach_tier_3': 'Reach Tier 3',
    'ach_desc_reach_tier_4': 'Reach Tier 4',
    'ach_desc_reach_tier_5': 'Reach Tier 5',
    'ach_desc_finish_all_required_personal_hours_for_a_community_event': 'Finish all required personal hours for a community event',
    'ach_desc_finish_20_personal_hours_for_community_events': 'Finish 20 personal hours for community events',
    'ach_desc_finish_50_personal_hours_for_community_events': 'Finish 50 personal hours for community events',
    'ach_desc_finish_100_personal_hours_for_community_events': 'Finish 100 personal hours for community events',
    'ach_desc_participate_in_a_community_event': 'Participate in a Community Event',
    'ach_desc_participate_in_2_community_events': 'Participate in 2 Community Events',
    'ach_desc_participate_in_5_community_events': 'Participate in 5 Community Events',
    'ach_desc_participate_in_10_community_events': 'Participate in 10 Community Events',
    'ach_desc_participate_in_20_community_events': 'Participate in 20 Community Events',
    'ach_desc_earn_5_fragments': 'Earn 5 fragments',
    'ach_desc_earn_15_fragments': 'Earn 15 fragments',
    'ach_desc_earn_30_fragments': 'Earn 30 fragments',
    'ach_desc_earn_50_fragments': 'Earn 50 fragments',
    'ach_desc_equip_an_artifact': 'Equip an artifact',
    'ach_desc_equip_5_artifacts': 'Equip 5 artifacts',
    'ach_desc_equip_15_artifacts': 'Equip 15 artifacts',
    'ach_desc_fully_upgrade_an_artifact': 'Fully Upgrade an artifact',
    'ach_desc_fully_upgrade_3_artifacts': 'Fully Upgrade 3 artifacts',
    'ach_desc_fully_upgrade_5_artifacts': 'Fully Upgrade 5 artifacts',
    'ach_desc_spend_100_arp': 'Spend 100 ARP',
    'ach_desc_spend_1000_arp': 'Spend 1000 ARP',
    'ach_desc_spend_5000_arp': 'Spend 5000 ARP',
    'ach_desc_spend_10000_arp': 'Spend 10000 ARP',
    'ach_desc_upgrade_an_artifact': 'Upgrade an artifact',
    'ach_desc_upgrade_3_artifacts': 'Upgrade 3 artifacts',
    'ach_desc_upgrade_7_artifacts': 'Upgrade  7 Artifacts'
  };
  async function renderAchievementsTab() {
    const container = document.getElementById('achievements-tab');
    if (!window.user_username) {
      container.innerHTML = amcCN("<div class=\"amc-state amc-state--error\">未找到用户名。</div>", '<div class="amc-state amc-state--error">User username not found.</div>');
      return;}
    const achUrl = `https://${location.host}/member/${window.user_username}/achievements`;
    const ONBOARDING_LIST = [
      { sub: 'ach_sub_avatar' },
      'ach_desc_add_first_border',
      'ach_desc_add_background_header_image',
      { sub: 'ach_sub_perks' },
      'ach_desc_visit_the_hive_page',
      'ach_desc_visit_the_faq_page',
      { sub: 'ach_sub_levelup' },
      'ach_desc_spend_1_hour_on_awa',
      { sub: 'ach_sub_comm' },
      'ach_desc_post_a_relay',
      'ach_desc_connect_discord',
      { sub: 'ach_sub_conn' },
      'ach_desc_connect_your_twitch_account',
      'ach_desc_connect_your_steam_account',
      { sub: 'ach_sub_team' },
      'ach_desc_enter_a_comm_event',
      { sub: 'ach_sub_econ' },
      'ach_desc_make_your_first_purchase_in_the_marketplace',
    ];
    const CATEGORY_LISTS = [
      {
        name: 'ach_cat_avatar', items: [
          'ach_desc_add_about_me',
          'ach_desc_use_5_different_borders',
          'ach_desc_use_10_different_borders',
          'ach_desc_use_25_different_borders',
          'ach_desc_change_your_border_once_a_day_for_a_week',
          'ach_desc_change_your_border_once_a_month_for_a_year',
          'ach_desc_change_your_avatar_once_a_month_for_1_year',
          'ach_desc_change_your_avatar_once_a_month_for_3_months',
          'ach_desc_change_your_avatar_once_a_month_for_6_months',
        ]},
      {
        name: 'ach_cat_perks', items: [
          'ach_desc_enter_game_vault',
          'ach_desc_enter_game_vault_5_times',
          'ach_desc_enter_game_vault_12_times',
          'ach_desc_enter_game_vault_24_times',
          'ach_desc_get_1_game_from_game_vault',
          'ach_desc_get_5_games_from_game_vault',
          'ach_desc_get_10_games_from_game_vault',
          'ach_desc_read_10_news_articles',
          'ach_desc_read_100_news_articles',
          'ach_desc_read_1000_news_articles',
          'ach_desc_watch_10_videos',
          'ach_desc_watch_100_videos',
          'ach_desc_watch_1000_videos',
        ]},
      {
        name: 'ach_cat_comm', items: [
          'ach_desc_comment_on_a_relay',
          'ach_desc_post_a_relay_small',
          'ach_desc_post_10_relays',
          'ach_desc_post_50_relays',
          'ach_desc_react_to_a_relay',
          'ach_desc_react_to_10_relays',
          'ach_desc_react_to_50_relays',
          'ach_desc_react_to_100_relays',
          'ach_desc_vote_on_your_first_arena_connect_poll',
          'ach_desc_vote_on_10_arena_connect_polls',
          'ach_desc_vote_on_50_arena_connect_polls',
          'ach_desc_vote_on_100_arena_connect_polls',
          'ach_desc_vote_on_500_arena_connect_polls',
        ]},
      {
        name: 'ach_cat_conn', items: [
          'ach_desc_play_all_3_steam_quests',
          'ach_desc_play_all_3_steam_quests_5_times',
          'ach_desc_play_all_3_steam_quests_10_times',
          'ach_desc_play_all_3_steam_quests_20_times',
          'ach_desc_play_all_3_steam_quests_50_times',
          'ach_desc_steam_play_10_hours',
          'ach_desc_steam_play_50_hours',
          'ach_desc_steam_play_125_hours',
          'ach_desc_steam_play_500_hours',
          'ach_desc_steam_play_1000_hours',
          'ach_desc_steam_play_2500_hours',
          'ach_desc_steam_play_10000_hours',
          'ach_desc_steam_play_10_steam_quests',
          'ach_desc_steam_play_25_steam_quests',
          'ach_desc_steam_play_50_steam_quests',
          'ach_desc_steam_play_100_steam_quests',
          'ach_desc_steam_play_365_steam_quests',
          'ach_desc_watch_10_hours_of_twitch_tv_on_hive_channels',
          'ach_desc_watch_100_hours_of_twitch_tv_on_hive_channels',
          'ach_desc_watch_1000_hours_of_twitch_tv_on_hive_channels',
          'ach_desc_watch_10_hours_of_twitch_on_nexus_channels',
          'ach_desc_watch_100_hours_of_twitch_on_nexus_channels',
          'ach_desc_watch_1000_hours_of_twitch_tv_on_nexus_channels',
        ]},
      {
        name: 'ach_cat_levelup', items: [
          'ach_desc_be_a_member_for_1_year',
          'ach_desc_be_a_member_for_2_years',
          'ach_desc_be_a_member_for_3_years',
          'ach_desc_be_a_member_for_4_years',
          'ach_desc_be_a_member_for_5_years',
          'ach_desc_be_a_member_for_6_years',
          'ach_desc_be_a_member_for_7_years',
          'ach_desc_be_a_member_for_8_years',
          'ach_desc_be_a_member_for_9_years',
          'ach_desc_be_a_member_for_10_years',
          'ach_desc_get_your_first_border_from_calendar_rewards',
          'ach_desc_get_all_the_borders_from_a_monthly_calendar',
          'ach_desc_get_all_borders_from_calendar_for_3_months',
          'ach_desc_get_all_borders_from_calendar_for_6_months',
          'ach_desc_get_all_borders_from_calendar_for_1_year',
          'ach_desc_receive_all_28_day_rewards_in_a_single_month',
          'ach_desc_receive_all_28_day_rewards_for_3_months',
          'ach_desc_receive_all_28_day_rewards_for_6_months',
          'ach_desc_receive_all_28_day_rewards_for_1_year',
          'ach_desc_reach_tier_2',
          'ach_desc_reach_tier_3',
          'ach_desc_reach_tier_4',
          'ach_desc_reach_tier_5',
        ]},
      {
        name: 'ach_cat_team', items: [
          'ach_desc_finish_all_required_personal_hours_for_a_community_event',
          'ach_desc_finish_20_personal_hours_for_community_events',
          'ach_desc_finish_50_personal_hours_for_community_events',
          'ach_desc_finish_100_personal_hours_for_community_events',
          'ach_desc_participate_in_a_community_event',
          'ach_desc_participate_in_2_community_events',
          'ach_desc_participate_in_5_community_events',
          'ach_desc_participate_in_10_community_events',
          'ach_desc_participate_in_20_community_events',
        ]},
      {
        name: 'ach_cat_econ', items: [
          'ach_desc_earn_5_fragments',
          'ach_desc_earn_15_fragments',
          'ach_desc_earn_30_fragments',
          'ach_desc_earn_50_fragments',
          'ach_desc_equip_an_artifact',
          'ach_desc_equip_5_artifacts',
          'ach_desc_equip_15_artifacts',
          'ach_desc_fully_upgrade_an_artifact',
          'ach_desc_fully_upgrade_3_artifacts',
          'ach_desc_fully_upgrade_5_artifacts',
          'ach_desc_spend_100_arp',
          'ach_desc_spend_1000_arp',
          'ach_desc_spend_5000_arp',
          'ach_desc_spend_10000_arp',
          'ach_desc_upgrade_an_artifact',
          'ach_desc_upgrade_3_artifacts',
          'ach_desc_upgrade_7_artifacts',
        ]},];
    try {
      const r = await fetch(achUrl, { credentials: 'same-origin' });
      if (!r.ok) throw new Error(r.status);
      const text = await r.text();
      const doc = new DOMParser().parseFromString(text, 'text/html');
      const isVerified = !!doc.querySelector('.verified-member-badge')
        || Array.from(doc.querySelectorAll('h3')).some(h => /VERIFIED\s+MEMBER/i.test(h.textContent));
      let overallDone = 0, overallTotal = 0;
      const progressH3 = Array.from(doc.querySelectorAll('h3')).find(h => /\d+\s*\/\s*\d+\s*ACHIEVEMENT/i.test(h.textContent));
      if (progressH3) {
        const m = progressH3.textContent.match(/(\d+)\s*\/\s*(\d+)/);
        if (m) { overallDone = parseInt(m[1]); overallTotal = parseInt(m[2]); }}
      const pct = overallTotal > 0 ? Math.round((overallDone / overallTotal) * 100) : 0;
      const doneSet = new Set();
      doc.querySelectorAll('.achievement-card:not(.unachieved)').forEach(card => {
        const descEl = card.querySelector('.achievement-description-text');
        if (descEl && descEl.textContent.trim()) {
          doneSet.add(descEl.textContent.trim().toLowerCase());}});
      const norm = s => s.trim().toLowerCase();
      function renderRows(list, allDone) {
        return list.map(entry => {
          if (typeof entry === 'object' && entry.sub) return `<div class="amc-ach-sub">${t(entry.sub)}</div>`;
          const canonicalName = ACHIEVEMENT_MAP[entry] || entry;
          const done = allDone || doneSet.has(norm(canonicalName));
          return `<div class="amc-ach-row${done ? ' is-done' : ''}">${t(entry)}</div>`;}).join('');}
      const palette = ['#01eafc', '#ffd700', '#a78bfa', '#34d399', '#fb923c', '#60a5fa', '#f472b6', '#94a3b8'];
      function renderBlock(name, list, note, accent, allDone) {
        const titles = list.filter(e => typeof e === 'string');
        const done = allDone ? titles.length : titles.filter(tKey => doneSet.has(norm(ACHIEVEMENT_MAP[tKey] || tKey))).length;
        const total = titles.length;
        const cp = total ? Math.round((done / total) * 100) : 0;
        return `<details class="ach-cat${total && done === total ? ' is-complete' : ''}" style="--amc-cat:${accent}">` +
          `<summary><span class="amc-ach-name">${t(name)}${note ? `<span class="amc-ach-note">${note}</span>` : ''}</span>` +
          `<span class="amc-ach-bar"><span style="--amc-pct:${cp}%"></span></span><span class="amc-ach-count">${done} / ${total}</span></summary>` +
          `<div class="amc-ach-rows">${renderRows(list, allDone)}</div></details>`;}
      let html = `<div class="amc-ach-summary">` +
        `<a class="amc-progress-card" href="${achUrl}" target="_blank"><div class="amc-progress-card-label"><span>${t('ach_ui_global_completion')}</span><span>↗</span></div>` +
        `<div class="amc-progress-card-value">${overallDone} <span class="amc-progress-total">/ ${overallTotal}</span></div>` +
        (overallTotal > 0 ? `<div class="amc-meter amc-meter--fine"><div class="amc-meter-bar"><span style="--amc-pct:${pct}%"></span></div><span class="amc-meter-text">${pct}%</span></div>` : '') +
        `</a><div class="amc-ach-verified${isVerified ? ' is-verified' : ''}"><span>${t('ach_ui_verified_member')}</span><span class="amc-ach-verified-icon">${isVerified ? '✓' : '✕'}</span></div></div>`;
      html += renderBlock('ach_ui_onboarding', ONBOARDING_LIST, t('ach_ui_verified_req'), '#a78bfa', isVerified);
      html += `<div class="amc-section-label">${t('ach_ui_categories')}</div>`;
      CATEGORY_LISTS.forEach((cat, i) => {
        html += renderBlock(cat.name, cat.items, '', palette[i % palette.length], false);});
      container.innerHTML = html;
    } catch (e) {
      console.error(e);
      container.innerHTML = amcCN("<div class=\"amc-state amc-state--error\">成就数据加载失败。</div>", '<div class="amc-state amc-state--error">Error loading achievements.</div>');}}}
