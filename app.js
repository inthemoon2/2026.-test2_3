'use strict';
/* ═════════════ 공통 ═════════════ */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const DEMO = !!window.DemoBackend;
const API_URL = ((window.APP_CONFIG || {}).API_URL || '').trim();
const S = { token: null, role: null, me: null, cfg: null, ws: null, quiz: null, timers: [] };

async function call(action, payload = {}) {
  if (S.token) payload.token = S.token;
  if (DEMO) {
    await sleep(60);
    const r = window.DemoBackend.api(action, JSON.parse(JSON.stringify(payload)));
    if (!r.ok) throw new Error(r.error); return r.data;
  }
  if (!API_URL) throw new Error('config.js에 API_URL(Apps Script 웹앱 주소)이 설정되지 않았습니다.');
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), /^(tAiGrade|tAiKeyTest|tResetLeaves|tGradeExport|tGradeImport)$/.test(action) ? 180000 : 30000);
  let res;
  try {
    // text/plain: 사전 요청(preflight) 없이 Apps Script로 보내기 위함
    res = await fetch(API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action, payload }), signal: ctl.signal, redirect: 'follow' });
  } catch (e) { throw new Error('서버(Apps Script)에 연결할 수 없습니다. 인터넷 연결 또는 웹앱 배포(새 버전, 액세스: 모든 사용자)를 확인하세요.'); }
  finally { clearTimeout(t); }
  const r = await res.json().catch(() => null);
  if (!r) throw new Error('서버 응답 오류 (웹앱 배포 설정을 확인하세요)');
  if (!r.ok) throw new Error(r.error);
  return r.data;
}
function toast(msg, err) {
  const t = document.createElement('div'); t.className = 'toast' + (err ? ' err' : ''); t.textContent = msg;
  document.body.appendChild(t); setTimeout(() => t.remove(), err ? 4200 : 2400);
}
function confetti(n = 90) {
  const cols = ['#2f5bea', '#7b4fe0', '#f47230', '#00b894', '#f2a600', '#ee7fac'];
  for (let i = 0; i < n; i++) {
    const c = document.createElement('i'); c.className = 'confetti';
    c.style.left = Math.random() * 100 + 'vw'; c.style.background = cols[i % cols.length];
    c.style.animationDuration = 1.8 + Math.random() * 1.6 + 's'; c.style.animationDelay = Math.random() * 0.5 + 's';
    document.body.appendChild(c); setTimeout(() => c.remove(), 4200);
  }
}
function clearTimers() { S.timers.forEach(t => clearInterval(t)); S.timers = []; }
function fmtTime(ms) { if (!ms) return '-'; return new Date(Number(ms)).toLocaleString('ko-KR', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit' }); }
function store(k, v) { try { if (v === undefined) return JSON.parse(localStorage.getItem(k) || 'null'); localStorage.setItem(k, JSON.stringify(v)); } catch (e) { return null; } }
function sess(v) { try { if (v === undefined) return JSON.parse(sessionStorage.getItem('dl_sess') || 'null'); if (v === null) sessionStorage.removeItem('dl_sess'); else sessionStorage.setItem('dl_sess', JSON.stringify(v)); } catch (e) { return null; } }
function modal(html, opts = {}) {
  const o = document.createElement('div'); o.className = 'overlay'; o.innerHTML = `<div class="panel ${opts.full ? 'full' : opts.big ? 'big' : ''}">${html}</div>`;
  $('#layer').appendChild(o); return o;
}
function confirmBox(msg, okText = '확인') {
  return new Promise(res => {
    const o = modal(`<p style="white-space:pre-line">${esc(msg)}</p><div class="row" style="justify-content:center;margin-top:14px"><button data-v="0">취소</button><button class="pri" data-v="1">${esc(okText)}</button></div>`);
    $$('button', o).forEach(b => b.onclick = () => { o.remove(); res(b.dataset.v === '1'); });
  });
}
/* 한/영 키가 한글 상태에서 입력한 비밀번호를 영문 자판 값으로 되돌림 (예: ㅅㄷㅁ초ㄷㄱ → teacher) */
const KO_CHO = 'rRseEfaqQtTdwWczxvg'.split('');
const KO_JUNG = ['k', 'o', 'i', 'O', 'j', 'p', 'u', 'P', 'h', 'hk', 'ho', 'hl', 'y', 'n', 'nj', 'np', 'nl', 'b', 'm', 'ml', 'l'];
const KO_JONG = ['', 'r', 'R', 'rt', 's', 'sw', 'sg', 'e', 'f', 'fr', 'fa', 'fq', 'ft', 'fx', 'fv', 'fg', 'a', 'q', 'qt', 't', 'T', 'd', 'w', 'c', 'z', 'x', 'v', 'g'];
const KO_COMPAT = { 'ㄱ': 'r', 'ㄲ': 'R', 'ㄳ': 'rt', 'ㄴ': 's', 'ㄵ': 'sw', 'ㄶ': 'sg', 'ㄷ': 'e', 'ㄸ': 'E', 'ㄹ': 'f', 'ㄺ': 'fr', 'ㄻ': 'fa', 'ㄼ': 'fq', 'ㄽ': 'ft', 'ㄾ': 'fx', 'ㄿ': 'fv', 'ㅀ': 'fg', 'ㅁ': 'a', 'ㅂ': 'q', 'ㅃ': 'Q', 'ㅄ': 'qt', 'ㅅ': 't', 'ㅆ': 'T', 'ㅇ': 'd', 'ㅈ': 'w', 'ㅉ': 'W', 'ㅊ': 'c', 'ㅋ': 'z', 'ㅌ': 'x', 'ㅍ': 'v', 'ㅎ': 'g' };
'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ'.split('').forEach((v, i) => KO_COMPAT[v] = KO_JUNG[i]);
function koToEn(str) {
  return [...String(str)].map(ch => {
    const c = ch.charCodeAt(0);
    if (c >= 0xAC00 && c <= 0xD7A3) { const n = c - 0xAC00; return KO_CHO[Math.floor(n / 588)] + KO_JUNG[Math.floor((n % 588) / 28)] + KO_JONG[n % 28]; }
    return KO_COMPAT[ch] || ch;
  }).join('');
}
const hasKo = v => /[\u3131-\u318E\uAC00-\uD7A3]/.test(v);
/* 교사 비밀번호 확인: 그대로 시도 → 틀렸고 한글이 섞였으면 영문 자판 값으로 한 번 더 */
async function callWithPw(action, pw, extra = {}) {
  pw = String(pw || '').trim();
  try { return await call(action, Object.assign({ password: pw }, extra)); }
  catch (e) {
    if (hasKo(pw) && /비밀번호/.test(e.message)) return await call(action, Object.assign({ password: koToEn(pw) }, extra));
    throw e;
  }
}
/* ── 자체 비밀번호 입력 칸 ──
 * 브라우저 입력칸(type=password 등)을 쓰지 않고, 눌린 '물리 키'(e.code)를 직접 읽는다.
 * → 한/영 상태, 한글 입력기(IME), 키보드 보안 프로그램과 상관없이 영문·숫자가 입력되고 백스페이스로 지워진다. */
const SECRET = {};
function secretBox(id, opt = {}) {
  SECRET[id] = { v: '', show: false, digits: !!opt.digits, max: opt.max || 40, enter: opt.enter || null };
  const pad = ''; // 화면 숫자 패드 제거(키보드로만 입력)
  return `<div class="row" style="flex-wrap:nowrap;gap:6px"><div class="secret" id="${id}" tabindex="0" role="textbox" aria-label="${esc(opt.label || '비밀번호')}"><span class="sv"></span><span class="caret"></span><span class="ph">${esc(opt.ph || '여기를 누르고 입력')}</span></div>
    <button type="button" class="sm" data-eye="${id}">👁 보기</button></div>${pad}`;
}
function secretVal(id) { return SECRET[id] ? SECRET[id].v : ''; }
function secretSet(id, v) {
  const st = SECRET[id], el = document.getElementById(id); if (!st || !el) return;
  st.v = v.slice(0, st.max);
  $('.sv', el).textContent = st.show ? st.v : '●'.repeat(st.v.length);
  $('.ph', el).style.display = st.v ? 'none' : '';
}
const CODE_SHIFT = { Digit1: '!', Digit2: '@', Digit3: '#', Digit4: '$', Digit5: '%', Digit6: '^', Digit7: '&', Digit8: '*', Digit9: '(', Digit0: ')', Minus: '_', Equal: '+', Period: '>', Comma: '<', Slash: '?' };
const CODE_PLAIN = { Minus: '-', Equal: '=', Period: '.', Comma: ',', Slash: '/', Space: ' ' };
function keyChar(e) {
  const c = e.code || '';
  if (/^Key[A-Z]$/.test(c)) { const l = c.slice(3).toLowerCase(); return (e.shiftKey !== e.getModifierState('CapsLock')) ? l.toUpperCase() : l; }
  if (/^Digit\d$/.test(c)) return e.shiftKey ? CODE_SHIFT[c] : c.slice(5);
  if (/^Numpad\d$/.test(c)) return c.slice(6);
  if (e.shiftKey && CODE_SHIFT[c]) return CODE_SHIFT[c];
  if (CODE_PLAIN[c]) return CODE_PLAIN[c];
  if (e.key && e.key.length === 1 && e.key.charCodeAt(0) < 128) return e.key; // 코드가 없는 환경 대비
  return '';
}
document.addEventListener('keydown', e => {
  const el = e.target.closest && e.target.closest('.secret'); if (!el) return;
  const st = SECRET[el.id]; if (!st) return;
  if (e.key === 'Tab') return;
  if (e.ctrlKey || e.metaKey || e.altKey) { if ((e.key || '').toLowerCase() === 'v') return; e.preventDefault(); return; }
  e.preventDefault();
  if (e.key === 'Enter' || e.code === 'Enter' || e.code === 'NumpadEnter') { if (st.enter) st.enter(); return; }
  if (e.code === 'Backspace' || e.key === 'Backspace') return secretSet(el.id, st.v.slice(0, -1));
  if (e.code === 'Delete' || e.code === 'Escape') return secretSet(el.id, '');
  const ch = keyChar(e); if (!ch) return;
  if (st.digits && !/\d/.test(ch)) return;
  secretSet(el.id, st.v + ch);
});
document.addEventListener('paste', e => {
  const el = e.target.closest && e.target.closest('.secret'); if (!el || !SECRET[el.id] || (S.quiz && S.quiz.active)) return;
  e.preventDefault(); let t = (e.clipboardData && e.clipboardData.getData('text') || '').trim();
  if (SECRET[el.id].digits) t = t.replace(/\D/g, ''); secretSet(el.id, SECRET[el.id].v + t);
});
document.addEventListener('click', e => {
  const k = e.target.closest('[data-sk]');
  if (k) { const id = k.dataset.sk, v = secretVal(id), key = k.dataset.k; secretSet(id, key === '⌫' ? v.slice(0, -1) : key === 'C' ? '' : v + key); return; }
  const b = e.target.closest('[data-eye]'); if (!b || !SECRET[b.dataset.eye]) return;
  const st = SECRET[b.dataset.eye]; st.show = !st.show; secretSet(b.dataset.eye, st.v);
  b.textContent = st.show ? '🙈 숨기기' : '👁 보기'; document.getElementById(b.dataset.eye).focus();
});
function setWho(html) { $('#who').innerHTML = html; }
/* 교사 화면: 오른쪽 아래 '맨 위로' 버튼 (교사 화면에서만 보임) */
(function addToTop() {
  const b = document.createElement('button');
  b.id = 'toTop'; b.type = 'button'; b.title = '맨 위로'; b.setAttribute('aria-label', '맨 위로 이동');
  b.innerHTML = '▲<span>맨 위로</span>';
  b.onclick = () => { window.scrollTo({ top: 0, behavior: 'smooth' }); const t = document.getElementById('tbl'); };
  document.body.appendChild(b);
  const setH = () => { const h = document.querySelector('header.top'); if (h) document.documentElement.style.setProperty('--hdrH', Math.round(h.getBoundingClientRect().height) + 'px'); };
  setH(); window.addEventListener('resize', setH);
})();
function logout() { S.token = null; S.role = null; clearTimers(); detachGuards(); sess(null); renderLogin(); }

/* ═════════════ 시작 · 로그인 ═════════════ */
async function boot() {
  if (DEMO) { $('#modeTag').textContent = '데모 모드(이 브라우저에만 저장)'; $('#modeTag').classList.remove('hidden'); }
  try { S.cfg = await call('config'); }
  catch (e) { $('#app').innerHTML = `<div class="card"><h2>연결 오류</h2><p>${esc(e.message)}</p></div>`; return; }
  const saved = sess();
  if (saved) {
    S.token = saved.token; S.role = saved.role;
    try {
      if (saved.role === 'teacher') return renderTeacher();
      S.me = await call('me');
      if (S.me.quizStatus === 'inprogress') return startQuiz(true);
      return renderStudentHome();
    } catch (e) { S.token = null; sess(null); }
  }
  renderLogin();
}

function renderLogin(tab = 'student') {
  setWho(''); $('#app').className = '';
  $('#app').innerHTML = `
  <div class="card hero" style="max-width:720px;margin:10px auto 16px">
    <h2 style="font-size:22px">딥러닝으로 세상의 문제를 풀어 보자</h2>
    <p style="margin:0 0 6px">컴퓨터 비전·자연어 처리·음성 인식 중 한 분야를 골라 핵심 기술의 원리와 발전 흐름을 조사하고, 딥러닝 모델을 직접 실습해 결과를 수치로 분석합니다.</p>
    <p class="muted" style="margin:0"><b>1차시</b> 정보 검색 + 활동지 작성 + 실험실 · <b>2차시</b> 내 활동지 기반 이해도 평가</p>
  </div>
  <div class="card" style="max-width:420px;margin:0 auto">
    <div class="tabs"><button data-t="student" class="${tab === 'student' ? 'on' : ''}">학생</button><button data-t="teacher" class="${tab === 'teacher' ? 'on' : ''}">교사</button></div>
    ${tab === 'student' ? `
      <label class="f">학번 (숫자 4자리, 예: 2315)</label><input type="text" id="lid" inputmode="numeric" maxlength="4" autocomplete="off">
      <label class="f">비밀번호 (숫자 4자리) — 칸을 누르고 키보드로 입력</label>${secretBox('lpin', { digits: true, max: 4, label: '학생 비밀번호' })}
      <p class="muted">처음 접속하면 입력한 비밀번호가 등록됩니다. 2차시에도 같은 비밀번호를 사용하니 꼭 기억하세요.</p>
      <button class="pri" id="lgo" style="width:100%">시작하기</button>` : `
      <label class="f">교사 비밀번호 — 칸을 누르고 입력 (한/영 상태와 상관없이 영문으로 입력돼요)</label>${secretBox('tpw', { label: '교사 비밀번호' })}
      <p class="muted">${DEMO ? '데모 비밀번호: teacher1234' : 'Apps Script 스크립트 속성 TEACHER_PASSWORD 값 · 👁 보기로 입력한 글자를 확인할 수 있어요'}</p>
      <button class="pri" id="tgo" style="width:100%">교사 화면 열기</button>`}
  </div>`;
  $$('.tabs button').forEach(b => b.onclick = () => renderLogin(b.dataset.t));
  if (tab === 'student') {
    const go = async () => {
      $('#lgo').disabled = true;
      try {
        const r = await call('studentLogin', { id: $('#lid').value, pin: secretVal('lpin') });
        S.token = r.token; S.role = 'student'; S.me = r.me; sess({ token: r.token, role: 'student' });
        if (S.me.quizStatus === 'inprogress') startQuiz(true); else renderStudentHome();
      } catch (e) { toast(e.message, true); $('#lgo').disabled = false; }
    };
    $('#lgo').onclick = go; SECRET.lpin.enter = go;
    $('#lid').oninput = e => { e.target.value = e.target.value.replace(/\D/g, ''); if (e.target.value.length === 4) $('#lpin').focus(); };
  } else {
    const go = async () => {
      try {
        const r = await callWithPw('teacherLogin', secretVal('tpw'));
        S.token = r.token; S.role = 'teacher'; sess({ token: r.token, role: 'teacher' });
        renderTeacher();
      } catch (e) { toast(e.message, true); }
    };
    $('#tgo').onclick = go; SECRET.tpw.enter = go; $('#tpw').focus();
  }
}

/* ═════════════ 학생 홈 ═════════════ */
async function renderStudentHome() {
  clearTimers(); detachGuards();
  try { S.me = await call('me'); } catch (e) { return logout(); }
  const m = S.me, st = m.settings, prog = progressOf(m.ws);
  setWho(`학번 <b>${esc(m.id)}</b> <button class="sm" id="lo">로그아웃</button>`); $('#lo').onclick = logout;
  $('#app').className = '';
  const wsState = m.wsSubmitted ? '<span class="pill ok">제출 완료</span>' : (m.wsSaved ? '<span class="pill warn">작성 중</span>' : '<span class="pill">미작성</span>');
  const qState = { none: '<span class="pill">미응시</span>', inprogress: '<span class="pill warn">응시 중</span>', submitted: '<span class="pill ok">제출 완료</span>' }[m.quizStatus];
  $('#app').innerHTML = `
  <div class="card hero"><h2 style="font-size:21px">${esc(m.id)}님, 반가워요 👋</h2>
    <p class="muted" style="margin:0">${m.ws.topic ? '내 탐구 주제: <b style="color:#fff">' + esc(m.ws.topic) + '</b>' : '아직 탐구 주제를 정하지 않았어요. 1차시 활동지에서 분야와 주제를 먼저 골라 보세요.'}</p></div>
  <div class="steps2">
    <div class="card stepcard"><span class="num">1</span><h2>1차시 · 활동지 ${wsState}</h2>
      <div class="row" style="margin:6px 0 10px"><div class="ring" style="--p:${prog.pct}"><span>${prog.pct}%</span></div>
        <div class="muted">완성 항목 ${prog.on}/${prog.total}개${prog.on ? ' · 📄 보고서 PDF를 만들 수 있어요' : ''}<br>${m.wsSaved ? '마지막 저장 ' + fmtTime(m.wsSaved) : '자동 저장됩니다'}</div></div>
      <button class="pri" id="goWs">${m.wsSubmitted || !st.wsOpen ? '활동지 보기' : '활동지 이어서 쓰기'}</button>
      ${!st.wsOpen && !m.wsSubmitted ? '<p class="muted">지금은 작성 시간이 아닙니다(읽기 전용).</p>' : ''}
    </div>
    <div class="card stepcard"><span class="num">2</span><h2>2차시 · 이해도 평가 ${qState}</h2>
      <p class="muted">핵심 기술 원리·실생활 적용 사례·딥러닝 활용 탐구에 대한 서술형 5문항을 풉니다. 활동지는 볼 수 없고, 다른 창 이동·복사·붙여넣기는 이탈로 기록됩니다.</p>
      ${m.quizStatus === 'submitted' ? `<p>🎉 제출 완료! 수고했어요. <button class="sm" id="rf">새로고침</button></p>${m.quizResult ? '<ul>' + m.quizResult.filter(r => r.quiz && r.quiz !== '-').map(r => `<li>${esc(r.name)}: ${esc(r.quiz)} 정답</li>`).join('') + '</ul>' : ''}`
        : m.quizStatus === 'inprogress' ? `<button class="pri" id="goResume">⏱ 이어서 풀기</button>`
        : st.quizOpen ? `<button class="pri" id="goQuiz">이해도 평가 안내 보기</button>` : '<p class="muted">선생님이 평가를 열면 시작할 수 있습니다. <button class="sm" id="rf">새로고침</button></p>'}
    </div>
  </div>`;
  $('#goWs').onclick = renderWorksheet;
  if ($('#goQuiz')) $('#goQuiz').onclick = quizIntro;
  if ($('#goResume')) $('#goResume').onclick = () => startQuiz(true);
  if ($('#rf')) $('#rf').onclick = renderStudentHome;
}

/* ═════════════ 활동지 ═════════════ */
const FIELD_HINT = {
  cv: { tech: 'CNN(합성곱 신경망), 객체 탐지(YOLO), 이미지 분할(U-Net), 비전 트랜스포머(ViT), 생성 모델(GAN·확산 모델) 등', prac: 'Teachable Machine 이미지 프로젝트, Colab에서 Keras로 MNIST·CIFAR-10 분류 등',
    s1: ['CNN 합성곱 원리', '풀링 층 역할', 'YOLO 객체 탐지 원리', 'Vision Transformer 원리'], s2: ['컴퓨터 비전 발전 역사', 'AlexNet 이미지넷 2012', '컴퓨터 비전 실생활 활용 사례', '컴퓨터 비전 최신 동향'], s3: ['Teachable Machine 이미지 분류', 'Keras MNIST 분류 Colab'] },
  nlp: { tech: 'RNN·LSTM, 워드 임베딩(Word2Vec), 어텐션·트랜스포머, BERT, GPT 등', prac: 'Colab 영화 리뷰 감성 분석(IMDB), Hugging Face 파이프라인으로 감성 분석·요약 등',
    s1: ['RNN LSTM 원리', '워드 임베딩 원리', '트랜스포머 셀프 어텐션 원리', 'BERT GPT 차이'], s2: ['자연어 처리 발전 역사', 'Attention is All You Need 2017', '자연어 처리 실생활 활용 사례', '대규모 언어 모델 최신 동향'], s3: ['Keras IMDB 감성 분석 Colab', 'Hugging Face pipeline 감성 분석'] },
  speech: { tech: '스펙트로그램·MFCC 특징 추출, RNN·CTC 기반 음성 인식, 트랜스포머 기반 음성 인식(Whisper), 음성 합성(TTS) 등', prac: 'Teachable Machine 오디오 프로젝트, Colab 음성 명령어 인식(Speech Commands) 등',
    s1: ['MFCC 스펙트로그램 원리', 'CTC 음성 인식 원리', 'Whisper 음성 인식 원리', 'TTS 음성 합성 원리'], s2: ['음성 인식 기술 발전 역사', '음성 인식 실생활 활용 사례', '음성 AI 최신 동향'], s3: ['Teachable Machine 오디오 프로젝트', 'TensorFlow speech commands 튜토리얼'] }
};
function searchChips(key) {
  const h = FIELD_HINT[S.ws.field]; if (!h || !h[key]) return '';
  return `<div class="search-chips"><span class="muted">🔎 검색해 보기:</span>${h[key].map(q => `<a href="https://www.google.com/search?q=${encodeURIComponent(q)}" target="_blank" rel="noopener">${esc(q)}</a>`).join('')}</div>`;
}
function rubricGuide(e) { const rb = S.cfg.rubric[e]; return `<div class="guide"><b>만점(${rb.max}점) 기준</b> ${esc(rb.desc[0])}</div>`; }
function getPath(o, p) { const v = p.split('.').reduce((a, k) => a == null ? '' : a[k], o); return v == null ? '' : v; }
function setPath(o, p, v) { const ks = p.split('.'); let a = o; ks.slice(0, -1).forEach(k => a = a[k]); a[ks[ks.length - 1]] = v; }
let PRINT = false;
function F(path, label, opt = {}) {
  const v = getPath(S.ws, path), ro = opt.ro ? 'disabled' : '';
  if (PRINT) {
    let t = v; if (opt.sel) { const hit = opt.sel.find(([k]) => k === v); t = hit ? hit[1] : ''; }
    return `${label ? `<label class="f">${esc(label)}</label>` : ''}<div class="pv${opt.ta ? ' ta' : ''}">${esc(t) || '&nbsp;'}</div>`;
  }
  const ph = opt.ph ? `placeholder="${esc(opt.ph)}"` : '';
  const lab = label ? `<label class="f">${esc(label)}</label>` : '';
  if (opt.ta) return `${lab}<textarea data-p="${path}" ${ro} ${ph} style="${opt.h ? 'min-height:' + opt.h + 'px' : ''}">${esc(v)}</textarea>${opt.ro ? '' : `<div class="cnt" data-c="${path}"></div>`}`;
  if (opt.sel) return `${lab}<select data-p="${path}" ${ro}><option value="">선택</option>${opt.sel.map(([k, t]) => `<option value="${k}" ${v === k ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select>`;
  return `${lab}<input type="text" data-p="${path}" value="${esc(v)}" ${ro} ${ph}${opt.max ? ` maxlength="${opt.max}"` : ''}>`;
}

const L = v => String(v || '').replace(/\s/g, '').length;
function checks(w) {
  if (!w) return [];
  const techs = w.techs.filter(t => L(t.name) && L(t.principle) >= 40).length;
  const ev = w.timeline.filter(t => /\d/.test(t.year) && L(t.event)).length;
  return [
    { sec: 0, ic: '🎯', t: '분야·탐구 주제 정하기', ok: !!w.field && L(w.topic) >= 5 },
    { sec: 1, ic: '🔬', t: `핵심 기술 3개 원리 서술 (${techs}/3)`, ok: techs >= 3 },
    { sec: 1, ic: '⚖️', t: '공통점·차이점 비교', ok: L(w.compare.common) >= 10 && L(w.compare.diff) >= 10 },
    { sec: 1, ic: '🧩', t: '비교 근거 2가지', ok: [w.compare.g1, w.compare.g2].filter(g => L(g) >= 15).length >= 2 },
    { sec: 2, ic: '🕰️', t: `발전 흐름 3개 이상 (${ev})`, ok: ev >= 3 },
    { sec: 2, ic: '🏙️', t: '실생활 사례 2가지', ok: w.cases.filter(c => L(c.name) && L(c.desc) >= 20).length >= 2 },
    { sec: 2, ic: '🔭', t: '동향·전망과 근거 2가지', ok: L(w.trend) >= 20 && L(w.future) >= 20 && [w.tg1, w.tg2].filter(g => L(g) >= 15).length >= 2 },
    { sec: 3, ic: '🧪', t: '직접 실습 + 결과 수치', ok: !!w.practice.codeMode && L(w.practice.process) >= 30 && [w.practice.acc, w.practice.loss, w.practice.otherVal].some(v => /\d/.test(v)) },
    { sec: 3, ic: '💡', t: '결과의 의미와 한계점', ok: [w.mean1, w.mean2].some(g => L(g) >= 15) && [w.lim1, w.lim2].some(g => L(g) >= 15) }
  ];
}
function progressOf(w) { const c = checks(w), on = c.filter(x => x.ok).length; return { on, total: c.length, pct: c.length ? Math.round(on / c.length * 100) : 0 }; }
const SECS = ['기본 정보', '핵심 기술 원리', '발전 흐름·사례', '딥러닝 탐구'];

function worksheetHtml(ro) {
  const w = S.ws, h = FIELD_HINT[w.field] || { tech: '분야를 먼저 선택하면 예시가 표시됩니다.', prac: '' };
  const o = (x = {}) => Object.assign({ ro }, x);
  return `
  <div class="card" id="sec0">
    <div class="sec-h"><h2>0. 기본 정보</h2></div>
    <div class="grid2">
      <div>${F('field', '선택 분야', o({ sel: [['cv', '👁️ 컴퓨터 비전'], ['nlp', '💬 자연어 처리'], ['speech', '🎙️ 음성 인식']] }))}</div>
      <div>${F('topic', '탐구 주제(보고서 제목)', o({ ph: '예) CNN은 어떻게 고양이와 개를 구별할까?' }))}</div>
    </div>
  </div>

  <div class="card" id="sec1">
    <div class="sec-h"><h2>1. 핵심 기술 원리 분석</h2><span class="pts">25점</span></div>
    ${rubricGuide(0)}
    <p class="muted" data-hint="tech">예시 기술: ${esc(h.tech)}</p>
    ${ro ? '' : `<div data-chips="s1">${searchChips('s1')}</div>`}
    ${[0, 1, 2].map(i => `<div class="box"><div class="t">핵심 기술 ${i + 1}</div>
      ${F(`techs.${i}.name`, '기술 이름', o())}
      ${F(`techs.${i}.principle`, '작동 원리 (기능 나열이 아니라 "어떻게" 동작하는지 내 말로)', o({ ta: 1, ph: '입력 → 처리 과정 → 출력 순서로, 어떤 계산/구조가 핵심인지 설명' }))}</div>`).join('')}
    <div class="box"><div class="t">기술 간 비교·분석</div>
      <svg class="venn" viewBox="0 0 560 210" data-venn></svg>
      <div class="vennin">
        <div class="t2">① 다이어그램에 들어갈 짧은 말 <span class="muted">(단어·짧은 구절, 15자 이내)</span></div>
        <div class="grid3">
          <div>${F('compare.diffKw1', '기술 1만의 특징 (왼쪽)', o({ max: 15, ph: '예) 작은 필터로 국소 특징' }))}</div>
          <div>${F('compare.commonKw', '공통점 (가운데)', o({ max: 15, ph: '예) 이미지로 특징 학습' }))}</div>
          <div>${F('compare.diffKw2', '기술 2만의 특징 (오른쪽)', o({ max: 15, ph: '예) 패치 간 전체 관계' }))}</div>
        </div>
        <div class="t2" style="margin-top:10px">② 자세한 설명</div>
        <div class="grid2"><div>${F('compare.common', '공통점 (자세히)', o({ ta: 1, ph: '비교한 기술들이 공통으로 가진 특징을 문장으로' }))}</div><div>${F('compare.diff', '차이점 (자세히)', o({ ta: 1, ph: '기술마다 무엇이 어떻게 다른지 문장으로' }))}</div></div>
      </div>
      <div class="grid2"><div>${F('compare.g1', '비교 근거 ①', o({ ta: 1, ph: '왜 그렇게 말할 수 있는지 (구조·데이터·성능 등)' }))}</div><div>${F('compare.g2', '비교 근거 ②', o({ ta: 1 }))}</div></div>
    </div>
  </div>

  <div class="card" id="sec2">
    <div class="sec-h"><h2>2. 기술 발전 흐름 및 활용 사례</h2><span class="pts">30점</span></div>
    ${rubricGuide(1)}
    ${ro ? '' : `<div data-chips="s2">${searchChips('s2')}</div>`}
    <div class="box"><div class="t">발전 흐름 (연도를 넣으면 타임라인에 바로 표시돼요)</div>
      <div class="tl2" data-tl></div><div data-tlwarn></div>
      ${[0, 1, 2, 3, 4].map(i => `<div class="grid3" style="grid-template-columns:110px 1fr 1fr">
        <div>${F(`timeline.${i}.year`, i ? '' : '연도', o({ ph: '예) 2012' }))}</div>
        <div>${F(`timeline.${i}.event`, i ? '' : '사건·기술', o())}</div>
        <div>${F(`timeline.${i}.meaning`, i ? '' : '의미(무엇이 달라졌나)', o())}</div></div>`).join('')}
    </div>
    ${[0, 1].map(i => `<div class="box"><div class="t">실생활 적용 사례 ${i + 1}</div>
      ${F(`cases.${i}.name`, '사례 이름', o())}
      ${F(`cases.${i}.desc`, '어떤 기술이 어떻게 활용되는지', o({ ta: 1 }))}</div>`).join('')}
    <div class="box"><div class="t">최신 동향과 향후 전망</div>
      <div class="grid2"><div>${F('trend', '최신 동향', o({ ta: 1 }))}</div><div>${F('future', '향후 전망', o({ ta: 1 }))}</div></div>
      <div class="grid2"><div>${F('tg1', '동향·전망의 근거 ①', o({ ta: 1, ph: '통계, 기사, 연구 결과 등' }))}</div><div>${F('tg2', '동향·전망의 근거 ②', o({ ta: 1 }))}</div></div>
    </div>
  </div>

  <div class="card" id="sec3">
    <div class="sec-h"><h2>3. 딥러닝 활용 탐구 (직접 실습)</h2><span class="pts">30점</span></div>
    ${rubricGuide(2)}
    <p class="muted" data-hint="prac">${h.prac ? '실습 예시: ' + esc(h.prac) + ' · 또는 아래 브라우저 실험실' : ''}</p>
    ${ro ? '' : `<div data-chips="s3">${searchChips('s3')}</div>
    <div class="row" style="margin:8px 0"><button id="labBtn">🧪 브라우저 딥러닝 실험실 열기</button><span class="muted">신경망 설정을 바꿔 가며 정확도·손실값을 직접 측정해 볼 수 있어요.</span></div>
    <div id="labBox" class="hidden" style="margin-bottom:12px"></div>`}
    ${ro && !L(S.ws.practice.colab) ? '' : `<div class="box"><div class="t">📓 코랩(Colab) 등 다른 도구로 실습했다면</div>
      ${F('practice.colab', '코랩 노트북 공유 링크', o({ ph: 'https://colab.research.google.com/drive/...' }))}
      ${ro ? '' : `<p class="muted" style="margin:4px 0 0" data-colabmsg>코랩에서 <b>공유 → 일반 액세스: 링크가 있는 모든 사용자(뷰어)</b>로 바꾼 뒤 링크를 복사해 붙여 넣으세요.</p>
      <div class="upbox" id="upBox" tabindex="0">
        <button id="upBtn">🖼 결과 그림 올리기</button>
        <span class="muted">정확도·손실 그래프, 실행 결과 화면 등을 캡처(<b>Win+Shift+S</b>)한 뒤 이 상자를 누르고 <b>Ctrl+V</b>로 붙여 넣어도 돼요.</span>
        <input type="file" id="upFile" accept="image/*" class="hidden">
      </div>`}
    </div>`}
    <div class="box"><div class="t">🖼 보고서에 들어갈 실험 그림 (최대 2개)</div><div id="figPanel"></div></div>
    <div class="grid2">
      <div>${F('practice.tool', '실습 도구·환경', o({ ph: '예) Teachable Machine / Google Colab + Keras' }))}</div>
      <div>${F('practice.data', '사용한 데이터', o({ ph: '예) 직접 찍은 사진 3종류 각 50장' }))}</div>
    </div>
    ${F('practice.process', '실습 과정 (모델·학습 설정·내가 바꿔 본 것)', o({ ta: 1, h: 100 }))}
    <div class="grid2">
      <div>${F('practice.codeMode', '실습 방식', o({ sel: [['lab', '브라우저 딥러닝 실험실'], ['colab', '코랩(Colab)에서 직접 작성']] }))}</div>
      <div></div>
    </div>
    <div class="box"><div class="t">결과 수치</div>
      <div class="grid3" style="grid-template-columns:1fr 1fr 1fr 1fr">
        <div>${F('practice.acc', '정확도(%)', o({ ph: '예) 87.5' }))}</div>
        <div>${F('practice.loss', '손실값(loss)', o({ ph: '예) 0.32' }))}</div>
        <div>${F('practice.otherName', '기타 지표 이름', o({ ph: '예) 훈련 정확도' }))}</div>
        <div>${F('practice.otherVal', '기타 지표 값', o())}</div>
      </div></div>
    <div class="grid2"><div>${F('mean1', '결과의 의미 ①', o({ ta: 1 }))}</div><div>${F('mean2', '결과의 의미 ②', o({ ta: 1 }))}</div></div>
    <div class="grid2"><div>${F('lim1', '한계점 ①', o({ ta: 1 }))}</div><div>${F('lim2', '한계점 ②', o({ ta: 1 }))}</div></div>
  </div>`;
}

/* 시각 요소: 타임라인 · 벤 다이어그램 */
/* 기술 발전 타임라인 그림 (SVG) — 연도순 정렬, 위·아래 번갈아 카드 배치 */
function timelineSvg(timeline) {
  const ev = timeline.map(t => ({ y: parseInt(t.year, 10), e: String(t.event || '').trim(), m: String(t.meaning || '').trim() }))
    .filter(t => !isNaN(t.y) && t.e).sort((a, b) => a.y - b.y);
  const W = 680;
  if (!ev.length) return `<svg viewBox="0 0 ${W} 80" class="tlsvg"><line x1="20" y1="40" x2="${W - 20}" y2="40" stroke="#cfd6e6" stroke-width="3"/><text x="${W / 2}" y="68" text-anchor="middle" font-size="13" fill="#5b6474">연도와 사건을 입력하면 타임라인이 그려져요.</text></svg>`;
  const n = ev.length, step = n > 1 ? (W - 160) / (n - 1) : 0, cw = Math.min(170, n > 1 ? step * 2 - 16 : 220);
  const perLine = Math.max(6, Math.floor((cw - 16) / 12.5));
  // 띄어쓰기 단위로 줄바꿈 (단어 중간에서 끊지 않음)
  const wrapW = (txt, n, max) => {
    const out = []; let cur = '';
    String(txt || '').trim().split(/\s+/).filter(Boolean).forEach(w => {
      while (w.length > n) { if (cur) { out.push(cur); cur = ''; } out.push(w.slice(0, n)); w = w.slice(n); }
      if (!cur) cur = w; else if ((cur + ' ' + w).length <= n) cur += ' ' + w; else { out.push(cur); cur = w; }
    });
    if (cur) out.push(cur);
    if (out.length > max) { out.length = max; out[max - 1] = out[max - 1].slice(0, n - 1) + '…'; }
    return out;
  };
  const cards = ev.map(t => { const el = wrapW(t.e, perLine, 2), ml = wrapW(t.m, perLine + 2, 2); return { el, ml, h: 16 + el.length * 16 + (ml.length ? 4 + ml.length * 14 : 0) }; });
  const upH = Math.max(0, ...cards.filter((_, k) => k % 2 === 0).map(c => c.h)), dnH = Math.max(0, ...cards.filter((_, k) => k % 2 === 1).map(c => c.h));
  const AX = 10 + upH + 26, H = AX + (dnH ? 26 + dnH : 30) + 10;
  const parts = [`<defs><marker id="tlArr" markerWidth="10" markerHeight="10" refX="8" refY="5" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="#9aa6bd"/></marker></defs>`,
    `<line x1="20" y1="${AX}" x2="${W - 14}" y2="${AX}" stroke="#9aa6bd" stroke-width="3" marker-end="url(#tlArr)"/>`];
  ev.forEach((t, k) => {
    const x = n > 1 ? 80 + step * k : W / 2, up = k % 2 === 0;
    const { el, ml, h: ch } = cards[k];
    const cy = up ? AX - 26 - ch : AX + 26, cx = Math.max(4, Math.min(W - cw - 4, x - cw / 2));
    parts.push(`<line x1="${x}" y1="${AX}" x2="${x}" y2="${up ? cy + ch : cy}" stroke="#257de0" stroke-width="1.5" stroke-dasharray="3 3"/>`);
    parts.push(`<rect x="${cx}" y="${cy}" width="${cw}" height="${ch}" rx="8" fill="#eef4fd" stroke="#257de0" stroke-width="1.2"/>`);
    el.forEach((l, i) => parts.push(`<text x="${cx + cw / 2}" y="${cy + 20 + i * 16}" text-anchor="middle" font-size="13" font-weight="700" fill="#1f2430">${esc(l)}</text>`));
    ml.forEach((l, i) => parts.push(`<text x="${cx + cw / 2}" y="${cy + 20 + el.length * 16 + 2 + i * 14}" text-anchor="middle" font-size="11.5" fill="#5b6474">${esc(l)}</text>`));
    parts.push(`<circle cx="${x}" cy="${AX}" r="8" fill="#257de0" stroke="#fff" stroke-width="3"/>`);
    parts.push(`<text x="${x}" y="${up ? AX + 24 : AX - 14}" text-anchor="middle" font-size="14" font-weight="800" fill="#257de0">${t.y}</text>`);
  });
  return `<svg viewBox="0 0 ${W} ${H}" class="tlsvg" xmlns="http://www.w3.org/2000/svg" font-family="Malgun Gothic, Apple SD Gothic Neo, sans-serif">${parts.join('')}</svg>`;
}
function drawTimeline(root) {
  const box = $('[data-tl]', root); if (!box) return;
  const ev = S.ws.timeline.map((t, i) => ({ y: parseInt(t.year, 10), e: t.event, i })).filter(t => !isNaN(t.y) && L(t.e));
  const warn = $('[data-tlwarn]', root);
  box.innerHTML = timelineSvg(S.ws.timeline);
  if (!ev.length) { warn.innerHTML = ''; return; }
  const ordered = ev.every((t, k) => k === 0 || t.y >= ev[k - 1].y);
  warn.innerHTML = ordered ? '' : `<div class="row"><span class="warnline">⚠ 입력 순서가 연도 순서와 달라요. 발전 흐름은 시간 순서대로 써야 해요.</span>${root.dataset.ro ? '' : '<button class="sm" id="tlSort">연도순으로 정렬</button>'}</div>`;
  const b = $('#tlSort', root);
  if (b) b.onclick = () => {
    const rows = S.ws.timeline.slice();
    const filled = rows.filter(t => !isNaN(parseInt(t.year, 10))).sort((a, c) => parseInt(a.year, 10) - parseInt(c.year, 10));
    const rest = rows.filter(t => isNaN(parseInt(t.year, 10)));
    S.ws.timeline = filled.concat(rest);
    S.ws.timeline.forEach((t, i) => ['year', 'event', 'meaning'].forEach(k => { const el = $(`[data-p="timeline.${i}.${k}"]`, root); if (el) el.value = t[k]; }));
    markDirty(); drawTimeline(root);
  };
}
function wrapText(t, n, lines) {
  t = String(t || '').trim(); const out = [];
  while (t && out.length < lines) { out.push(t.slice(0, n)); t = t.slice(n); }
  if (t && out.length) out[out.length - 1] = out[out.length - 1].slice(0, n - 1) + '…';
  return out;
}
/* 띄어쓰기 단위로 줄바꿈 (한 단어가 n자보다 길면 그 단어만 잘라 냄) */
function wrapWords(t, n, lines) {
  const words = String(t || '').trim().split(/\s+/).filter(Boolean), out = [];
  let cur = '';
  for (let w of words) {
    while (w.length > n) { if (cur) { out.push(cur); cur = ''; } out.push(w.slice(0, n)); w = w.slice(n); }
    if (!cur) cur = w; else if ((cur + ' ' + w).length <= n) cur += ' ' + w; else { out.push(cur); cur = w; }
  }
  if (cur) out.push(cur);
  if (out.length > lines) { const keep = out.slice(0, lines); keep[lines - 1] = keep[lines - 1].slice(0, n - 1) + '…'; return keep; }
  return out;
}
function drawVenn(root) {
  const svg = $('[data-venn]', root); if (!svg) return;
  const a = S.ws.techs[0].name || '기술 1', b = S.ws.techs[1].name || '기술 2';
  const cp = S.ws.compare, c3 = S.ws.techs[2].name;
  const com = wrapWords(cp.commonKw || cp.common, 7, 3), dA = wrapWords(cp.diffKw1, 8, 3), dB = wrapWords(cp.diffKw2, 8, 3);
  const tx2 = (lines, x, y) => lines.map((l, i) => `<text x="${x}" y="${y + i * 16}" text-anchor="middle" font-size="12" fill="#1d2433">${esc(l)}</text>`).join('');
  const tx = (lines, x, y) => lines.map((l, i) => `<text x="${x}" y="${y + i * 17}" text-anchor="middle" font-size="13" fill="#1d2433">${esc(l)}</text>`).join('');
  svg.innerHTML = `
    <circle cx="225" cy="105" r="100" fill="rgba(37,125,224,.13)" stroke="#257de0" stroke-width="2"/>
    <circle cx="335" cy="105" r="100" fill="rgba(244,114,48,.13)" stroke="#f47230" stroke-width="2"/>
    <text x="170" y="68" text-anchor="middle" font-size="14" font-weight="700" fill="#1d2433">${esc(String(a).slice(0, 8))}</text>
    <text x="390" y="68" text-anchor="middle" font-size="14" font-weight="700" fill="#1d2433">${esc(String(b).slice(0, 8))}</text>
    ${dA.length ? tx2(dA, 170, 96) : '<text x="170" y="100" text-anchor="middle" font-size="11" fill="#5b6474">고유한 특징</text>'}
    ${dB.length ? tx2(dB, 390, 96) : '<text x="390" y="100" text-anchor="middle" font-size="11" fill="#5b6474">고유한 특징</text>'}
    <text x="280" y="56" text-anchor="middle" font-size="12" font-weight="700" fill="#5b6474">공통점</text>
    ${com.length ? tx(com, 280, 90) : '<text x="280" y="100" text-anchor="middle" font-size="12" fill="#5b6474">(아래 입력)</text>'}
    ${c3 ? `<text x="280" y="204" text-anchor="middle" font-size="11" fill="#5b6474">기술 3 「${esc(String(c3).slice(0, 12))}」도 비교 근거에 활용해 보세요</text>` : ''}`;
}

let saveTimer = null, dirty = false, prevOn = null;
function markDirty() {
  dirty = true; const st = $('#sst'); if (st) st.textContent = '입력 중…';
  store('dl_ws_' + S.me.id, { at: Date.now(), ws: S.ws });
  clearTimeout(saveTimer); saveTimer = setTimeout(saveWs, 2500);
  updateProgress();
}
function updateProgress() {
  const c = checks(S.ws), on = c.filter(x => x.ok).length, pct = Math.round(on / c.length * 100);
  const bar = $('#wsbar'); if (bar) bar.style.width = pct + '%';
  const pt = $('#wspct'); if (pt) pt.textContent = `${pct}% · 완성 항목 ${on}/${c.length}`;
  SECS.forEach((_, s) => {
    const a = $(`#wsnav a[data-s="${s}"]`); if (!a) return;
    const mine = c.filter(x => x.sec === s), ok = mine.filter(x => x.ok).length;
    a.classList.toggle('done', ok === mine.length); a.classList.toggle('part', ok > 0 && ok < mine.length);
  });
  renderReportCard(c);
  if (prevOn && on === c.length && prevOn.some(v => !v)) toast('📄 활동지를 모두 채웠어요! 맨 아래에서 보고서 PDF를 만들 수 있어요.');
  prevOn = c.map(x => x.ok);
}

async function renderWorksheet() {
  clearTimers(); detachGuards();
  S.me = await call('me');
  S.ws = S.me.ws;
  const ro = S.me.wsSubmitted || !S.me.settings.wsOpen;
  const bk = store('dl_ws_' + S.me.id);
  if (!ro && bk && bk.at > (S.me.wsSaved || 0) && JSON.stringify(bk.ws) !== JSON.stringify(S.ws)) {
    if (await confirmBox('이 컴퓨터에 서버보다 최근에 입력한 내용이 남아 있습니다. 불러올까요?', '불러오기')) S.ws = bk.ws;
  }
  setWho(`학번 <b>${esc(S.me.id)}</b> <button class="sm" id="home">처음으로</button>`);
  $('#home').onclick = async () => { if (dirty) await saveWs(); renderStudentHome(); };
  $('#app').innerHTML = `
    <div class="wsnav" id="wsnav"><div class="row" style="justify-content:space-between;margin-bottom:4px"><b>활동지 진행도</b><span class="muted" id="wspct"></span></div>
      <div class="bar"><i id="wsbar" style="width:0"></i></div>
      <div class="chips">${SECS.map((t, s) => `<a href="#sec${s}" data-s="${s}"><b>${s}</b>${t}</a>`).join('')}<a href="#secR"><b>📄</b>보고서</a></div></div>
    ${ro ? '<div class="card" style="background:var(--warn-soft)">읽기 전용입니다. ' + (S.me.wsSubmitted ? '이미 제출했습니다.' : '작성 시간이 아닙니다.') + '</div>' : ''}
    <div id="wsRoot" ${ro ? 'data-ro="1"' : ''}>${worksheetHtml(ro)}</div>
    <div class="card" id="secR"></div>
    ${ro ? '' : `<div class="savebar"><span class="st" id="sst">${S.me.wsSaved ? '저장됨 ' + fmtTime(S.me.wsSaved) : '아직 저장 전'}</span>
      <button id="saveNow" style="margin-left:auto">지금 저장</button><button class="pri" id="submitWs">최종 제출</button></div>`}`;
  const root = $('#wsRoot');
  S.figs = S.me.figs || [null, null]; renderFigPanel(ro); if (!ro) bindUpload(root);
  prevOn = null; updateProgress(); drawTimeline(root); drawVenn(root);
  $$('a[href^="#sec"]').forEach(a => a.onclick = e => { e.preventDefault(); const t = $(a.getAttribute('href')); if (t) t.scrollIntoView({ behavior: 'smooth' }); });
  if (ro) return;
  const onInput = e => {
    const p = e.target.dataset.p; if (!p) return;
    setPath(S.ws, p, e.target.value);
    if (p === 'field') refreshFieldHints(root);
    if (p.startsWith('timeline')) drawTimeline(root);
    if (p.startsWith('compare') || /^techs\.[01]\.name/.test(p)) drawVenn(root);
    updCount(e.target); markDirty();
  };
  root.addEventListener('input', onInput);
  root.addEventListener('change', e => e.target.tagName === 'SELECT' && onInput(e));
  $$('textarea[data-p]').forEach(updCount);
  $('#saveNow').onclick = saveWs;
  $('#labBtn').onclick = () => {
    const box = $('#labBox'); const open = box.classList.toggle('hidden') === false;
    $('#labBtn').textContent = open ? '🧪 실험실 닫기' : '🧪 브라우저 딥러닝 실험실 열기';
    if (open && !box.dataset.on) { box.dataset.on = 1; window.Lab.mount(box, recordLab, saveLabRuns); }
  };
  $('#submitWs').onclick = async () => {
    const p = progressOf(S.ws);
    if (!await confirmBox(`완성 항목 ${p.on}/${p.total}개를 채웠어요.${p.on < p.total ? '\n다 채우지 않아도 제출할 수 있지만, 빈 항목은 점수가 낮아질 수 있어요.' : ''}\n최종 제출하면 더 이상 수정할 수 없습니다.\n(2차시 이해도 평가를 시작해도 자동으로 제출 처리됩니다.)\n제출할까요?`, '제출')) return;
    try { await call('submitWs', { ws: S.ws }); dirty = false; confetti(); toast('제출되었습니다. 수고했어요!'); renderStudentHome(); } catch (e) { toast(e.message, true); }
  };
}
/* ── 보고서 그림(실험실 결과) ── */
function figCaption(f) { if (f.src === 'upload') return f.caption || '직접 실습 결과 화면'; const m = f.meta || {}; return `${m.dataset} 데이터 분류 실험 (은닉층 ${m.layers}개×뉴런 ${m.neurons}개, ${m.act}, 학습률 ${m.lr}, ${m.epoch}에포크) — 테스트 정확도 ${m.testAcc}%`; }
function figPanelHtml(figs, ro) {
  figs = figs || [null, null];
  return figs.some(Boolean)
    ? `<div class="figgrid">${figs.map((f, i) => f ? `<figure class="figthumb"><img src="${f.img}" alt="실험 그림 ${i + 1}"><figcaption><b>그림 ${i + 1}.</b> ${esc(figCaption(f))}</figcaption>
        ${ro ? '' : `<button class="sm" data-delfig="${i}">삭제</button>`}</figure>` : `<div class="figempty">그림 ${i + 1} 자리 (비어 있음)</div>`).join('')}</div>`
    : '<p class="muted" style="margin:0">아직 없어요. 실험실에서 학습한 뒤 <b>📋 기록</b>을 누르거나, 위의 <b>🖼 결과 그림 올리기</b>로 코랩 실행 결과를 올리면 보고서에 그림으로 들어갑니다.</p>';
}
function renderFigPanel(ro) {
  const el = $('#figPanel'); if (!el) return;
  el.innerHTML = figPanelHtml(S.figs, ro);
  $$('[data-delfig]', el).forEach(b => b.onclick = async () => {
    if (!await confirmBox(`그림 ${+b.dataset.delfig + 1}을 보고서에서 뺄까요?`, '삭제')) return;
    try { S.figs = (await call('delFig', { slot: +b.dataset.delfig })).figs; renderFigPanel(ro); } catch (e) { toast(e.message, true); }
  });
}
async function pickFigSlot() {
  const figs = S.figs || [null, null];
  const slot = figs[0] ? (figs[1] ? -1 : 1) : 0;
  if (slot >= 0) return slot;
  return new Promise(res => {
    const o = modal(`<p>보고서 그림이 이미 2개예요. 이 결과로 어느 그림을 바꿀까요?</p>
      <div class="row" style="justify-content:center;margin-top:12px"><button data-v="-1">바꾸지 않음</button><button data-v="0">그림 1 바꾸기</button><button class="pri" data-v="1">그림 2 바꾸기</button></div>`);
    $$('button', o).forEach(b => b.onclick = () => { o.remove(); res(+b.dataset.v); });
  });
}
/* 올린 그림을 시트 칸 한도(45,000자) 안의 JPEG로 줄임 */
function shrinkImage(file) {
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(file), im = new Image();
    im.onload = () => {
      URL.revokeObjectURL(url);
      const cv = document.createElement('canvas'), g = cv.getContext('2d');
      for (const w of [1000, 860, 720, 600, 480, 380]) {
        const sc = Math.min(1, w / im.width); cv.width = Math.round(im.width * sc); cv.height = Math.round(im.height * sc);
        g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height); g.drawImage(im, 0, 0, cv.width, cv.height);
        for (const q of [0.85, 0.72, 0.6, 0.5, 0.4]) { const d = cv.toDataURL('image/jpeg', q); if (d.length <= 44000) return res(d); }
      }
      rej(new Error('그림이 너무 커요. 필요한 부분만 잘라서 다시 올려 주세요.'));
    };
    im.onerror = () => { URL.revokeObjectURL(url); rej(new Error('그림 파일을 읽지 못했어요. PNG나 JPG로 올려 주세요.')); };
    im.src = url;
  });
}
async function uploadFig(file) {
  if (!file || !/^image\//.test(file.type)) return toast('그림 파일(PNG, JPG)만 올릴 수 있어요.', true);
  let img; try { img = await shrinkImage(file); } catch (e) { return toast(e.message, true); }
  const caption = await new Promise(res => {
    const o = modal(`<h3 style="margin-top:0">그림 설명 쓰기</h3><img src="${img}" style="max-width:100%;max-height:240px;display:block;margin:0 auto 10px;border:1px solid #dde">
      <label class="f">보고서에 함께 실릴 설명 (무엇을 보여 주는 그림인지)</label>
      <input id="capIn" maxlength="120" placeholder="예) 에포크별 정확도·손실 그래프 (에포크 20 → 테스트 정확도 91%)">
      <div class="row" style="justify-content:center;margin-top:12px"><button data-v="0">취소</button><button class="pri" data-v="1">보고서 그림으로 저장</button></div>`);
    const inp = $('#capIn', o); inp.focus();
    $$('button', o).forEach(b => b.onclick = () => {
      if (b.dataset.v === '1' && inp.value.trim().length < 5) return toast('그림 설명을 5자 이상 써 주세요.', true);
      o.remove(); res(b.dataset.v === '1' ? inp.value.trim() : null);
    });
  });
  if (caption == null) return;
  const slot = await pickFigSlot(); if (slot < 0) return;
  try {
    S.figs = (await call('saveFig', { slot, fig: { img, caption, src: 'upload', meta: {}, runs: [] } })).figs;
    renderFigPanel(false); toast(`그림 ${slot + 1}로 저장했어요. 보고서에 들어갑니다.`);
  } catch (e) { toast(e.message, true); }
}
function bindUpload(root) {
  const box = $('#upBox', root); if (!box) return;
  const fi = $('#upFile', root);
  $('#upBtn', root).onclick = () => fi.click();
  fi.onchange = () => { const f = fi.files[0]; fi.value = ''; uploadFig(f); };
  box.addEventListener('paste', e => {
    const it = [...((e.clipboardData && e.clipboardData.items) || [])].find(x => x.type.startsWith('image/'));
    if (!it) return toast('붙여 넣은 내용에 그림이 없어요. 먼저 화면을 캡처해 주세요.', true);
    e.preventDefault(); uploadFig(it.getAsFile());
  });
  box.addEventListener('dragover', e => { e.preventDefault(); box.classList.add('on'); });
  box.addEventListener('dragleave', () => box.classList.remove('on'));
  box.addEventListener('drop', e => { e.preventDefault(); box.classList.remove('on'); uploadFig(e.dataTransfer.files[0]); });
}
async function saveLabFig(r, runs) {
  if (!r.fig) return toast('그림을 만들지 못했어요. 수치만 기록합니다.', true);
  const slot = await pickFigSlot(); if (slot < 0) return;
  const meta = Object.assign({}, r); delete meta.fig;
  try {
    S.figs = (await call('saveFig', { slot, fig: { img: r.fig, meta, runs: runs || [] } })).figs;
    renderFigPanel(false); toast(`그림 ${slot + 1}로 저장했어요. 보고서에 들어갑니다.`);
  } catch (e) { toast(e.message, true); }
}

/* 실험 비교표를 보고서에 넣기: 실험실 그림이 있으면 그 그림에 실험 목록을 합쳐 저장, 없으면 가장 좋은 결과를 먼저 기록 */
const runKey = r => [r.dataset, r.layers, r.neurons, r.act, r.lr, r.epoch, r.testAcc, r.testLoss].join('|');
function mergeRuns(...lists) {
  const seen = new Set(), out = [];
  lists.flat().forEach(r => { if (!r || r.testAcc == null) return; const k = runKey(r); if (!seen.has(k)) { seen.add(k); out.push(r); } });
  return out;
}
async function saveLabRuns(runs, current) {
  const figs = S.figs || [null, null], slots = [0, 1].filter(i => figs[i] && figs[i].src !== 'upload');
  if (!slots.length) {
    const cur = current();
    if (!await confirmBox('보고서에 실험실 그림이 아직 없어요. 지금 화면의 결과를 그림으로 기록하면서 비교표도 함께 넣을까요?', '기록')) return;
    return recordLab(cur, runs);
  }
  const slot = slots.sort((a, b) => (figs[b].runs || []).length - (figs[a].runs || []).length)[0], f = figs[slot];
  const merged = mergeRuns(f.runs || [], runs);
  const keep = merged.slice(-10);
  try {
    S.figs = (await call('saveFig', { slot, fig: { img: f.img, meta: f.meta, runs: keep, caption: f.caption } })).figs;
    renderFigPanel(false);
    toast(`실험 ${keep.length}개를 보고서 비교표에 넣었어요.` + (merged.length > 10 ? ' (최근 10개까지 저장돼요)' : ''));
  } catch (e) { toast(e.message, true); }
}

async function recordLab(r, runs) {
  const msg = `실험 결과를 '3. 딥러닝 활용 탐구'에 기록할까요?\n테스트 정확도 ${r.testAcc}% · 테스트 손실값 ${r.testLoss} · 훈련 정확도 ${r.trainAcc}%\n(결과 수치 칸은 덮어쓰고, 실습 과정에는 설정이 추가됩니다. 결정 경계·손실 그래프는 보고서 그림으로 저장돼요. 결과의 의미·한계는 직접 써야 해요.)`;
  if (!await confirmBox(msg, '기록')) return;
  await saveLabFig(r, runs);
  const p = S.ws.practice;
  if (!L(p.tool)) p.tool = '브라우저 딥러닝 실험실(신경망 놀이터)';
  if (!L(p.data)) p.data = `'${r.dataset}' 모양 점 데이터 200개 (훈련 140개, 테스트 60개), 잡음 ${r.noise}`;
  p.process = (p.process ? p.process.trim() + '\n' : '') + `[실험] ${r.dataset} 데이터 / 은닉층 ${r.layers}개 × 뉴런 ${r.neurons}개, 활성화 ${r.act}, 학습률 ${r.lr}, ${r.epoch}에포크 → 테스트 정확도 ${r.testAcc}%, 손실 ${r.testLoss}`;
  p.acc = String(r.testAcc); p.loss = String(r.testLoss); p.otherName = '훈련 정확도(%)'; p.otherVal = String(r.trainAcc);
  if (!p.codeMode) p.codeMode = 'lab';
  ['tool', 'data', 'process', 'acc', 'loss', 'otherName', 'otherVal', 'codeMode'].forEach(k => { const el = $(`[data-p="practice.${k}"]`); if (el) { el.value = p[k]; updCount(el); } });
  markDirty(); toast('실습 칸에 기록했어요. 결과의 의미와 한계를 써 보세요!');
  $('[data-p="mean1"]').scrollIntoView({ behavior: 'smooth', block: 'center' });
}
function renderReportCard(c) {
  const el = $('#secR'); if (!el) return;
  const left = c.filter(x => !x.ok);
  el.innerHTML = `<h2>📄 내 탐구 보고서 (PDF)</h2>` + (left.length
    ? `<p class="muted">지금까지 쓴 내용으로 보고서 PDF를 만들 수 있어요. 아직 비었거나 부족한 항목이 ${left.length}개 있어요(보고서에는 빈칸으로 나와요):</p>
       <ul class="todo">${left.map(x => `<li><a href="#sec${x.sec}">${esc(x.t)}</a></li>`).join('')}</ul>
       <button class="pri" id="rptBtn">📄 보고서 미리보기·PDF 만들기</button>`
    : `<p class="muted">모든 항목을 채웠어요! 활동지 내용과 실험실 그림으로 보고서를 만듭니다. 미리보기에서 확인한 뒤 PDF로 내려받으세요.</p>
       <button class="pri" id="rptBtn">📄 보고서 미리보기·PDF 만들기</button>`);
  $$('.todo a', el).forEach(a => a.onclick = e => { e.preventDefault(); const t = $(a.getAttribute('href')); if (t) t.scrollIntoView({ behavior: 'smooth' }); });
  const b = $('#rptBtn', el); if (b) b.onclick = async () => { if (dirty) await saveWs(); openReport(S.ws, S.figs, S.me.id); };
}
function refreshFieldHints(root) {
  const h = FIELD_HINT[S.ws.field]; if (!h) return;
  const t = $('[data-hint="tech"]', root); if (t) t.textContent = '예시 기술: ' + h.tech;
  const p = $('[data-hint="prac"]', root); if (p) p.textContent = '실습 예시: ' + h.prac + ' · 또는 아래 브라우저 실험실';
  ['s1', 's2', 's3'].forEach(k => { const c = $(`[data-chips="${k}"]`, root); if (c) c.innerHTML = searchChips(k); });
}
function updCount(el) {
  if (el.tagName !== 'TEXTAREA') return;
  const c = $(`[data-c="${el.dataset.p}"]`); if (c) c.textContent = el.value.replace(/\s/g, '').length + '자 (공백 제외)';
}
async function saveWs() {
  clearTimeout(saveTimer);
  try { const r = await call('saveWs', { ws: S.ws }); dirty = false; const st = $('#sst'); if (st) st.textContent = '✓ 저장됨 ' + fmtTime(r.saved); }
  catch (e) { const st = $('#sst'); if (st) st.textContent = '저장 실패 — ' + e.message; toast(e.message, true); }
}
window.addEventListener('beforeunload', e => { const dv = $('#detailOv'); if (dirty || (dv && dv.rvDirty()) || (S.quiz && S.quiz.active)) { e.preventDefault(); e.returnValue = ''; } });

/* ═════════════ 이해도 평가 ═════════════ */
function quizIntro() {
  const st = S.me.settings;
  $('#app').innerHTML = `<div class="card">
    <h2>2차시 · 이해도 평가 안내</h2>
    <ul>
      <li><b>서술형 5문항</b>입니다. ① 핵심 기술 3가지와 원리 ② 기술 간 공통점·차이점과 근거 ③ 실생활 적용 사례에 쓰인 기술과 활용 방법 ④ 딥러닝 실험 기록 ⑤ 결과의 의미와 한계</li>
      <li>1차시에 내가 쓴 활동지 내용과 비교해 채점합니다. 활동지는 볼 수 없으니 <b>이해한 내용을 내 말로</b> 쓰세요.</li>
      <li>'보고서 작성·발표'는 문제가 없고, 활동지를 제출하면 15점입니다. 활동지에 빈 항목이 있으면 급간별로 점수가 내려갑니다.</li>
      <li>제한 시간은 <b>${st.quizMinutes}분</b>이며, 시간이 끝나면 자동 제출됩니다.</li>
      <li>핵심 기술 원리 / 기술 발전 흐름·활용 사례 / 딥러닝 활용 탐구 점수는 <b>여기에 쓴 답안</b>으로 정합니다. 답을 하나도 쓰지 않은 평가 요소는 <b>최하점</b>입니다.</li>
      <li>다른 탭·창으로 이동, 전체화면 해제, 복사·붙여넣기, 새로고침은 <b>이탈로 기록</b>됩니다.</li>
      <li>이탈이 <b>${st.leaveLimit}회</b> 기록되면 평가가 잠기고, 선생님이 확인 후 해제합니다. 실수로 이탈했다면 손을 들고 선생님께 말하세요.</li>
      <li>시작하면 활동지는 자동으로 제출되어 더 이상 수정할 수 없습니다.</li>
    </ul>
    <label class="switch"><input type="checkbox" id="agree"> 위 내용을 확인했고, 스스로의 힘으로 응시하겠습니다.</label>
    <div class="row" style="margin-top:14px"><button id="back">돌아가기</button><button class="pri" id="start" disabled>시작하기 (전체화면)</button></div>
  </div>`;
  $('#agree').onchange = e => $('#start').disabled = !e.target.checked;
  $('#back').onclick = renderStudentHome;
  $('#start').onclick = () => startQuiz(false);
}
async function enterFullscreen() {
  try { if (document.documentElement.requestFullscreen && !document.fullscreenElement) { await document.documentElement.requestFullscreen(); return true; } } catch (e) { }
  return !!document.fullscreenElement;
}

const EL_NAME = ['핵심 기술 원리', '발전 흐름·사례', '딥러닝 활용 탐구', '보고서'];
async function startQuiz(resume) {
  clearTimers();
  let fs = false;
  if (!resume) fs = await enterFullscreen();
  let d;
  try { d = await call('startQuiz', { resume: !!resume }); }
  catch (e) { toast(e.message, true); if (document.fullscreenElement) document.exitFullscreen().catch(() => { }); return renderStudentHome(); }
  S.quiz = { active: true, q: d.questions, ans: d.answers || {}, touched: {}, deadline: d.deadline, offset: d.now - Date.now(), lock: d.lock, fs, saveT: null };
  Object.keys(S.quiz.ans).forEach(k => S.quiz.touched[k] = true);
  setWho(`학번 <b>${esc(S.me.id)}</b> · 남은 시간 <span class="timer" id="timer">--:--</span>`);
  $('#app').className = '';
  $('#app').innerHTML = `<div class="quiz">
    <div class="qprog"><div class="row"><div class="qdots" id="qdots">${d.questions.map((q, i) => `<a href="#q_${q.id}" data-q="${q.id}">${i + 1}</a>`).join('')}</div>
      <span class="muted" style="margin-left:auto">답한 문항 <b id="qans">0</b>/${d.questions.length} · 이탈 <b id="lcnt">${d.lock.sinceUnlock}</b>/${d.lock.limit}</span>
      ${fs ? '' : '<button class="sm" id="fsBtn">전체화면</button>'}</div></div>
    ${d.questions.map((q, i) => questionHtml(q, i)).join('')}
    </div>
    <div class="savebar"><span class="st" id="qsst">${Object.keys(d.answers || {}).length ? '이전에 저장한 답안을 불러왔어요' : '아직 저장 전'}</span>
      <span class="muted">· 입력하면 자동 저장돼요</span>
      <button id="qsave" style="margin-left:auto">💾 저장</button><button class="pri" id="qsub">✅ 답안 제출</button></div>`;
  if ($('#fsBtn')) $('#fsBtn').onclick = async () => { S.quiz.fs = await enterFullscreen(); if (S.quiz.fs) $('#fsBtn').remove(); };
  d.questions.forEach(q => { fillAnswer(q, S.quiz.ans[q.id]); if (q.type === 'order') bindSort(q); });
  $$('#qdots a').forEach(a => a.onclick = e => { e.preventDefault(); $('#q_' + a.dataset.q).scrollIntoView({ behavior: 'smooth' }); });
  const quiz = $('.quiz');
  quiz.addEventListener('input', onAnswer); quiz.addEventListener('change', onAnswer);
  quiz.addEventListener('click', e => {
    const b = e.target.closest('.chipset button'); if (!b) return;
    $$('button', b.parentElement).forEach(x => x.classList.toggle('on', x === b)); onAnswer({ target: b });
  });
  $('#qsave').onclick = () => saveAnswersNow(true);
  $('#qsub').onclick = async () => {
    const n = answeredCount(), t = S.quiz.q.length;
    const left = Math.max(0, Math.floor((S.quiz.deadline - (Date.now() + S.quiz.offset)) / 60000));
    if (await confirmBox((n < t ? `아직 ${t - n}문항에 답하지 않았어요.\n` : '') + `남은 시간이 ${left}분 있어요. 지금 제출할까요?\n제출 후에는 수정할 수 없습니다.`, '제출')) submitQuiz();
  };
  updateDots();
  attachGuards();
  tick(); S.timers.push(setInterval(tick, 1000));
  S.timers.push(setInterval(pollStatus, 20000));
  if (d.lock.locked) showLock();
  if (resume) toast('재접속이 이탈로 기록되었습니다.', true);
}
function questionHtml(q, i) {
  let body = '';
  if (q.type === 'mc') body = q.options.map((o, k) => `<label class="opt"><input type="radio" name="${q.id}" value="${k}"> <span>${k + 1}) ${esc(o)}</span></label>`).join('');
  if (q.type === 'match') body = q.items.map((t, k) => `<div class="item"><div>📄 ${esc(t)}</div><div class="chipset" data-q="${q.id}" data-k="${k}">${q.options.map(o => `<button type="button" data-v="${esc(o)}">${esc(o)}</button>`).join('')}</div></div>`).join('');
  if (q.type === 'order') body = `<p class="muted" style="margin:0 0 4px">카드를 끌어서 옮기거나 ▲▼ 버튼으로 순서를 바꾸세요. 위가 가장 먼저입니다.</p><ul class="sortlist" data-q="${q.id}">${q.items.map((t, k) => `<li draggable="true" data-k="${k}"><span class="rk"></span><span class="tx">${esc(t)}</span><span class="mv"><button type="button" data-mv="-1">▲</button><button type="button" data-mv="1">▼</button></span></li>`).join('')}</ul>`;
  if (q.type === 'keyword') body = `<textarea data-q="${q.id}" spellcheck="false" autocomplete="off" placeholder="내 말로 직접 작성하세요" style="min-height:90px"></textarea>`;
  if (q.type === 'essay') body = `${q.guide ? `<div class="guide" style="margin-top:4px">💡 ${esc(q.guide)}</div>` : ''}${(q.parts || []).map((pt, k) =>
    `<label class="f">${esc(pt.label)}</label><textarea data-q="${q.id}" data-k="${k}" spellcheck="false" autocomplete="off" placeholder="${esc(pt.ph || '')}" style="min-height:${q.parts.length > 3 ? 64 : 80}px"></textarea>`).join('')}`;
  return `<div class="q" id="q_${q.id}" data-qid="${q.id}"><div class="qn">${i + 1}. <span class="pill">${EL_NAME[q.el]}</span> ${esc(q.prompt)}</div>${body}</div>`;
}
function renumber(ul) { $$('li', ul).forEach((li, i) => $('.rk', li).textContent = i + 1); }
function bindSort(q) {
  const ul = $(`.sortlist[data-q="${q.id}"]`); let drag = null;
  renumber(ul);
  const changed = () => { renumber(ul); S.quiz.touched[q.id] = true; onAnswer({ target: ul }); };
  ul.addEventListener('dragstart', e => { drag = e.target.closest('li'); drag.classList.add('drag'); e.dataTransfer.effectAllowed = 'move'; try { e.dataTransfer.setData('text/x-order', '1'); } catch (x) { } });
  ul.addEventListener('dragend', () => { if (drag) drag.classList.remove('drag'); $$('li', ul).forEach(l => l.classList.remove('over')); drag = null; });
  ul.addEventListener('dragover', e => { e.preventDefault(); const li = e.target.closest('li'); $$('li', ul).forEach(l => l.classList.toggle('over', l === li && l !== drag)); });
  ul.addEventListener('drop', e => { e.preventDefault(); e.stopPropagation(); const li = e.target.closest('li'); if (drag && li && li !== drag) { ul.insertBefore(drag, li); changed(); } });
  ul.addEventListener('click', e => {
    const b = e.target.closest('[data-mv]'); if (!b) return;
    const li = b.closest('li'), dir = +b.dataset.mv;
    if (dir < 0 && li.previousElementSibling) ul.insertBefore(li, li.previousElementSibling);
    if (dir > 0 && li.nextElementSibling) ul.insertBefore(li.nextElementSibling, li);
    changed();
  });
}
function fillAnswer(q, a) {
  if (a == null) return;
  const box = $(`#q_${q.id}`);
  if (q.type === 'mc') { const r = $(`input[value="${a}"]`, box); if (r) r.checked = true; }
  if (q.type === 'match') $$('.chipset', box).forEach(cs => $$('button', cs).forEach(b => b.classList.toggle('on', b.dataset.v === a[cs.dataset.k])));
  if (q.type === 'order' && Array.isArray(a) && a.every(x => x)) {
    const ul = $('.sortlist', box), lis = $$('li', ul);
    lis.slice().sort((x, y) => Number(a[x.dataset.k]) - Number(a[y.dataset.k])).forEach(li => ul.appendChild(li));
  }
  if (q.type === 'keyword') $('textarea', box).value = a;
  if (q.type === 'essay' && Array.isArray(a)) $$('textarea', box).forEach(t => { t.value = a[+t.dataset.k] || ''; });
}
function readAnswer(q) {
  const box = $(`#q_${q.id}`);
  if (q.type === 'mc') { const r = $('input:checked', box); return r ? Number(r.value) : null; }
  if (q.type === 'match') return $$('.chipset', box).map(cs => { const b = $('button.on', cs); return b ? b.dataset.v : ''; });
  if (q.type === 'order') { const r = []; $$('li', box).forEach((li, i) => r[+li.dataset.k] = String(i + 1)); return r; }
  if (q.type === 'essay') return $$('textarea', box).map(t => t.value);
  return $('textarea', box).value;
}
function isAnswered(q) {
  const a = readAnswer(q);
  if (q.type === 'mc') return a !== null;
  if (q.type === 'match') return a.every(x => x);
  if (q.type === 'order') return !!S.quiz.touched[q.id];
  if (q.type === 'essay') return a.every(x => x.trim().length > 0);
  return a.trim().length > 0;
}
function answeredCount() { return S.quiz.q.filter(isAnswered).length; }
function updateDots() {
  if (!S.quiz) return;
  S.quiz.q.forEach(q => { const ok = isAnswered(q); $(`#qdots a[data-q="${q.id}"]`).classList.toggle('ans', ok); $(`#q_${q.id}`).classList.toggle('answered', ok); });
  $('#qans').textContent = answeredCount();
}
function onAnswer() {
  if (!S.quiz) return;
  S.quiz.q.forEach(q => S.quiz.ans[q.id] = readAnswer(q));
  updateDots();
  clearTimeout(S.quiz.saveT);
  const st = $('#qsst'); if (st) st.textContent = '입력 중…';
  S.quiz.saveT = setTimeout(() => saveAnswersNow(false), 1500);
}
/* 답안 저장 (자동 1.5초 후 / 💾 저장 버튼) */
async function saveAnswersNow(manual) {
  if (!S.quiz || !S.quiz.active) return;
  clearTimeout(S.quiz.saveT);
  S.quiz.q.forEach(q => S.quiz.ans[q.id] = readAnswer(q));
  const st = $('#qsst'), btn = $('#qsave');
  if (btn) btn.disabled = true;
  try {
    const r = await call('saveAnswers', { answers: S.quiz.ans });
    if (r.autoSubmitted) return afterSubmit();
    if (st) st.textContent = '✓ 저장됨 ' + fmtTime(r.saved || Date.now());
    if (manual) toast('답안을 저장했어요.');
  } catch (e) { if (st) st.textContent = '저장 실패 — ' + e.message; toast(e.message, true); }
  finally { if (btn) btn.disabled = false; }
}
function tick() {
  if (!S.quiz) return;
  const left = S.quiz.deadline - (Date.now() + S.quiz.offset);
  const el = $('#timer'); if (!el) return;
  const s = Math.max(0, Math.floor(left / 1000));
  el.textContent = String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
  el.classList.toggle('low', s < 120);
  if (left <= 0 && S.quiz.active && !S.quiz.submitting) { toast('시간이 끝나 자동 제출합니다.'); submitQuiz(); }
}
async function pollStatus() {
  if (!S.quiz || !S.quiz.active) return;
  try {
    const r = await call('quizStatus');
    if (r.status === 'submitted') return afterSubmit();
    S.quiz.deadline = r.deadline; S.quiz.offset = r.now - Date.now();
    updateLock(r.lock);
  } catch (e) { }
}
async function submitQuiz() {
  if (!S.quiz || S.quiz.submitting) return;
  S.quiz.submitting = true;
  S.quiz.q.forEach(q => S.quiz.ans[q.id] = readAnswer(q));
  try { await call('submitQuiz', { answers: S.quiz.ans }); afterSubmit(); }
  catch (e) { S.quiz.submitting = false; toast(e.message, true); }
}
function afterSubmit() {
  if (!S.quiz) return;
  S.quiz.active = false; S.quiz = null; detachGuards(); clearTimers(); clearInterval(lockPoll);
  $('#layer').innerHTML = '';
  if (document.fullscreenElement) document.exitFullscreen().catch(() => { });
  confetti(); toast('제출되었습니다. 수고했어요!'); renderStudentHome();
}

/* ── 이탈 감지 ── */
let lastLeave = 0, guardsOn = false;
const G = {
  vis: () => { if (document.hidden) leave('탭 전환·창 최소화'); },
  blur: () => setTimeout(() => { if (!document.hasFocus() && !document.hidden) leave('다른 창 클릭(포커스 이탈)'); }, 250),
  fs: () => { if (S.quiz && S.quiz.fs && !document.fullscreenElement) { leave('전체화면 해제'); S.quiz.fs = false; } },
  copy: e => { e.preventDefault(); report('복사 시도'); },
  cut: e => { e.preventDefault(); report('잘라내기 시도'); },
  paste: e => { e.preventDefault(); report('붙여넣기 시도'); },
  drop: e => { if (e.dataTransfer && [...(e.dataTransfer.types || [])].includes('text/x-order')) return; e.preventDefault(); report('끌어다 놓기 시도'); },
  ctx: e => e.preventDefault(),
  key: e => {
    const k = (e.key || '').toLowerCase(), mod = e.ctrlKey || e.metaKey;
    if (k === 'f12' || (mod && e.shiftKey && ['i', 'j', 'c'].includes(k))) { e.preventDefault(); if (e.type === 'keydown') report('개발자 도구 시도'); return; }
    if (mod && ['a', 'p', 's', 'u', 'f', 'g', 'h', 'n', 't'].includes(k)) e.preventDefault();
    if (k === 'printscreen' && e.type === 'keyup') report('화면 캡처 시도');
  }
};
function attachGuards() {
  if (guardsOn) return; guardsOn = true;
  document.addEventListener('visibilitychange', G.vis); window.addEventListener('blur', G.blur);
  document.addEventListener('fullscreenchange', G.fs);
  ['copy', 'cut', 'paste', 'drop'].forEach(t => document.addEventListener(t, G[t], true));
  document.addEventListener('contextmenu', G.ctx, true); document.addEventListener('keydown', G.key, true); document.addEventListener('keyup', G.key, true);
}
function detachGuards() {
  if (!guardsOn) return; guardsOn = false;
  document.removeEventListener('visibilitychange', G.vis); window.removeEventListener('blur', G.blur);
  document.removeEventListener('fullscreenchange', G.fs);
  ['copy', 'cut', 'paste', 'drop'].forEach(t => document.removeEventListener(t, G[t], true));
  document.removeEventListener('contextmenu', G.ctx, true); document.removeEventListener('keydown', G.key, true); document.removeEventListener('keyup', G.key, true);
}
function leave(type) { const n = Date.now(); if (n - lastLeave < 2500) return; lastLeave = n; report(type); }
async function report(type) {
  if (!S.quiz || !S.quiz.active || S.quiz.submitting) return;
  try {
    const r = await call('quizEvent', { type });
    if (r.ignored) return;
    updateLock(r);
    if (!r.locked) warnModal(type, r);
  } catch (e) { }
}
function warnModal(type, r) {
  $$('#layer .overlay.warn').forEach(x => x.remove());
  const o = modal(`<div class="lockicon">⚠️</div><h2>이탈이 감지되었습니다</h2><p><b>${esc(type)}</b><br>이탈 기록 ${r.sinceUnlock} / ${r.limit}회 — ${r.limit}회가 되면 평가가 잠깁니다.</p><p class="muted">실수였다면 선생님께 알리세요. 선생님이 확인 후 인정 처리할 수 있습니다.</p><button class="pri" id="wok">계속 응시</button>`);
  o.classList.add('warn');
  $('#wok', o).onclick = async () => { o.remove(); if (S.quiz && !document.fullscreenElement) S.quiz.fs = await enterFullscreen(); };
}
function updateLock(l) {
  if (!S.quiz) return;
  S.quiz.lock = l; const c = $('#lcnt'); if (c) c.textContent = l.sinceUnlock;
  if (l.locked) showLock(); else hideLock();
}
let lockPoll = null;
function showLock() {
  if ($('#lockOv')) return;
  $$('#layer .overlay.warn').forEach(x => x.remove());
  const o = modal(`<div class="lockicon">🔒</div><h2>평가가 잠겼습니다</h2>
    <p>이탈이 ${S.quiz.lock.limit}회 기록되었습니다.<br><b>손을 들어 선생님께 알리세요.</b></p>
    <p class="muted">선생님이 교사 화면에서 해제하거나, 이 자리에서 교사 비밀번호로 해제할 수 있습니다. 잠긴 동안에도 시간은 흐릅니다.</p>
    <div style="text-align:left;border-top:1px solid var(--line);padding-top:10px;margin-top:10px">
      <label class="f">교사 비밀번호 (선생님 입력)</label>${secretBox('ulpw', { label: '교사 비밀번호' })}
      <label class="switch" style="margin:6px 0"><input type="checkbox" id="ulex" checked> 마지막 이탈을 실수로 인정(횟수에서 제외)</label>
      <button class="pri" id="ulgo" style="width:100%">잠금 해제</button></div>`);
  o.id = 'lockOv';
  $('#ulgo', o).onclick = async () => {
    try { const r = await callWithPw('unlockOnDevice', secretVal('ulpw'), { excuseLast: $('#ulex', o).checked }); updateLock(r); toast('잠금이 해제되었습니다.'); }
    catch (e) { toast(e.message, true); }
  };
  clearInterval(lockPoll); lockPoll = setInterval(pollStatus, 5000);
}
function hideLock() { const o = $('#lockOv'); if (o) { o.remove(); clearInterval(lockPoll); enterFullscreen().then(v => { if (S.quiz) S.quiz.fs = v; }); } }

/* ═════════════ 교사 화면 ═════════════ */
const T = { data: null, filter: '', cls: '', auto: true };
async function renderTeacher() {
  clearTimers();
  setWho(`교사 <button class="sm" id="lo">로그아웃</button>`); $('#lo').onclick = logout;
  $('#app').className = 'wide';
  $('#app').innerHTML = `<div class="card" id="setCard"></div>
    <div class="card" id="liveCard"></div>
    <div class="card" id="leaveCard"></div>
    <div class="card" id="missCard"></div>
    <div class="card" id="aiCard"></div>
    <div class="card"><div class="charts"><div class="chart" id="chHist"></div><div class="chart" id="chEl"></div></div></div>
    <div class="card"><div class="row" style="margin-bottom:8px">
      <h2 style="margin:0">학생별 점수 현황</h2>
      <input type="text" id="flt" placeholder="학번 검색 (예: 1803)" style="width:180px;margin-left:12px" value="${esc(T.filter)}">
      <label class="switch"><input type="checkbox" id="autoR" ${T.auto ? 'checked' : ''}> 15초 자동 새로고침</label>
      <span style="margin-left:auto" class="row"><button id="rf">새로고침</button><button id="csv">CSV 내려받기</button>${DEMO ? '' : '<button id="sheetOut">점수표 시트에 저장</button>'}</span></div>
      <div class="legend"><span class="sc"><span class="a">가 = 가채점(자동)</span></span><span class="sc"><span class="r">재 = 교사 재검</span></span><span>이해 = 이해도 평가 정답 수</span><span><b>= 최종(재검이 있으면 재검)</b></span></div>
      <div class="clsbar" id="clsBar"></div>
      <div class="tblwrap tall" id="tbl">불러오는 중…</div></div>`;
  $('#flt').oninput = e => { T.filter = e.target.value.trim(); drawTable(); };
  $('#autoR').onchange = e => { T.auto = e.target.checked; };
  $('#rf').onclick = loadTeacher;
  $('#csv').onclick = downloadCsv;
  if ($('#sheetOut')) $('#sheetOut').onclick = async () => { try { await call('tScoreSheet'); toast('구글 시트 「점수표」 탭에 저장했습니다.'); } catch (e) { toast(e.message, true); } };
  S.timers.push(setInterval(() => { if (T.auto && !$('#detailOv')) loadTeacher(); }, 15000));
  await loadTeacher();
  initAi();
}
async function loadTeacher() {
  try { T.data = await call('tList'); } catch (e) { toast(e.message, true); if (/로그인/.test(e.message)) logout(); return; }
  drawSettings(); drawLive(); drawLeaves(); drawMissing(); drawAi(); drawCharts(); drawTable();
}
function drawSettings() {
  const st = T.data.settings, list = T.data.students;
  const c = list.reduce((a, s) => { a.ws += s.wsSubmitted ? 1 : 0; a.ing += s.quizStatus === 'inprogress' ? 1 : 0; a.done += s.quizStatus === 'submitted' ? 1 : 0; a.lock += s.locked ? 1 : 0; return a; }, { ws: 0, ing: 0, done: 0, lock: 0 });
  const avg = list.length ? (list.reduce((a, s) => a + s.score.totals.final, 0) / list.length).toFixed(1) : '-';
  $('#setCard').innerHTML = `<div class="row" style="gap:18px">
    <h2 style="margin:0">평가 운영</h2>
    <label class="switch"><input type="checkbox" data-s="wsOpen" ${st.wsOpen ? 'checked' : ''}> 1차시 활동지 작성 열기</label>
    <label class="switch"><input type="checkbox" data-s="quizOpen" ${st.quizOpen ? 'checked' : ''}> 2차시 이해도 평가 열기</label>
    <label class="switch">제한 시간 <input type="number" data-s="quizMinutes" value="${st.quizMinutes}" style="width:70px">분</label>
    <label class="switch">이탈 허용 <input type="number" data-s="leaveLimit" value="${st.leaveLimit}" style="width:60px">회</label>
    <label class="switch">서술형 핵심어 <input type="number" data-s="keywordMinHits" value="${st.keywordMinHits}" style="width:60px">개 이상 정답</label>
    <label class="switch"><input type="checkbox" data-s="showQuizResult" ${st.showQuizResult ? 'checked' : ''}> 학생에게 이해도 결과 공개</label>
  </div>
  <div class="kpis">
    <div class="kpi"><div class="v">${list.length}</div><div class="k">접속 학생</div></div>
    <div class="kpi"><div class="v">${c.ws}</div><div class="k">활동지 제출</div></div>
    <div class="kpi"><div class="v">${c.ing}</div><div class="k">이해도 응시 중</div></div>
    <div class="kpi"><div class="v">${c.done}</div><div class="k">이해도 제출</div></div>
    <div class="kpi ${c.lock ? 'alert' : ''}"><div class="v">${c.lock}</div><div class="k">🔒 잠김</div></div>
    <div class="kpi"><div class="v">${avg}</div><div class="k">평균 최종 점수</div></div>
  </div>
  ${costBar()}
  <p class="muted" style="margin:8px 0 0">활동지가 없는 학생은 기본 점수 ${T.data.baseScore}점</p>`;
  if ($('#krw')) $('#krw').onchange = e => { const v = Number(e.target.value); if (v >= 500 && v <= 5000) store('dl_krw', v); drawSettings(); drawAiTest(); };
  $$('[data-s]', $('#setCard')).forEach(el => el.onchange = async () => {
    const v = el.type === 'checkbox' ? el.checked : Number(el.value);
    try { await call('tSettings', { settings: { [el.dataset.s]: v } }); toast('설정 저장됨'); loadTeacher(); } catch (e) { toast(e.message, true); }
  });
}
/* ── AI 채점 비용: 실제 응답의 토큰 수 × 공식 단가 (환율은 교사가 입력) ── */
const krwRate = () => store('dl_krw') || 1400;
const money = usd => { if (usd == null) return '단가 미등록'; const w = usd * krwRate(); return `$${usd < 1 ? usd.toFixed(4) : usd.toFixed(2)} (약 ${w < 100 ? w.toFixed(1) : Math.round(w).toLocaleString()}원)`; };
function costBar() {
  const c = T.data.aiTotal; if (!c) return '';
  const done = T.data.students.filter(s => s.quizStatus === 'submitted'), paid = done.filter(s => s.aiUsd != null), left = done.filter(s => !s.aiAt).length;
  const test = aiRef();
  const avg = test ? test.cost.usd : paid.length ? paid.reduce((a, s) => a + s.aiUsd, 0) / paid.length : null;
  return `<div class="costbar"><span>💰 <b>AI 채점 비용</b></span>
    <span>지금까지 <b class="big">${money(c.usd)}</b> · 호출 ${c.calls}회</span>
    <span>학생 1명당 <b>${avg == null ? '시험 전' : money(avg)}</b></span>
    <span>남은 ${left}명 예상 <b>${avg == null ? '-' : money(avg * left)}</b></span>
    <label class="muted">1달러 = <input type="number" id="krw" value="${krwRate()}" min="500" max="5000">원</label>
    ${c.unpriced ? `<span class="bad-t">단가를 모르는 모델 ${c.unpriced}회는 금액에서 빠짐</span>` : ''}
    <span class="muted">${esc(c.priceDate)} 공식 단가로 계산한 추정치(세금 제외)</span></div>`;
}
/* ── 이탈 학생 모아 보기 + 선택한 학생 횟수 초기화 ── */
function drawLeaves() {
  const sel = T.leaveSel = T.leaveSel || new Set();
  const list = T.data.students.filter(s => s.score.leaves > 0 || s.locked);
  const ids = new Set(list.map(s => s.id)); [...sel].forEach(id => { if (!ids.has(id)) sel.delete(id); });
  const el = $('#leaveCard');
  el.innerHTML = `<h2>🚪 이탈한 학생 <span class="muted">(${list.length}명)</span></h2>
    ${list.length ? `<p class="muted">학생을 체크하고 초기화하면 이탈 횟수가 0이 되고, 잠긴 학생은 잠금도 풀려요. 이탈 기록은 지워지지 않고 '인정'으로 남아요.</p>
    <div class="row" style="margin-bottom:10px"><label class="switch"><input type="checkbox" id="lvAll"> 모두 선택</label>
      <button class="pri" id="lvReset"></button></div>
    <div class="lvlist">${list.map(s => `<label class="lv ${s.locked ? 'lock' : ''}"><input type="checkbox" data-lv="${esc(s.id)}" ${sel.has(s.id) ? 'checked' : ''}>
      <b>${esc(s.id)}</b> <span>이탈 ${s.score.leaves}회</span>${s.locked ? ' <span class="pill bad">🔒 잠김</span>' : ''}</label>`).join('')}</div>`
    : '<p class="muted">이탈한 학생이 없습니다.</p>'}`;
  if (!list.length) return;
  const sync = () => {
    const b = $('#lvReset'); b.disabled = !sel.size || T.lvBusy; b.textContent = T.lvBusy ? '초기화하는 중…' : `선택한 ${sel.size}명 이탈 횟수 초기화`;
    $('#lvAll').checked = sel.size === list.length;
  };
  $$('[data-lv]', el).forEach(c => c.onchange = () => { c.checked ? sel.add(c.dataset.lv) : sel.delete(c.dataset.lv); sync(); });
  $('#lvAll').onchange = e => { list.forEach(s => e.target.checked ? sel.add(s.id) : sel.delete(s.id)); $$('[data-lv]', el).forEach(c => c.checked = e.target.checked); sync(); };
  $('#lvReset').onclick = async () => {
    const pick = [...sel];
    if (!await confirmBox(`${pick.length}명의 이탈 횟수를 0으로 초기화할까요?\n${pick.join(', ')}\n잠긴 학생은 잠금도 함께 풀려요.`)) return;
    T.lvBusy = true; sync();
    try {
      let n = 0;
      for (let i = 0; i < pick.length; i += 10) n += (await call('tResetLeaves', { ids: pick.slice(i, i + 10) })).count;
      sel.clear(); toast(`${n}명의 이탈 횟수를 초기화했습니다.`);
    } catch (e) { toast(/알 수 없는 요청/.test(e.message) ? 'Apps Script를 새 버전으로 배포한 뒤 사용할 수 있어요.' : e.message, true); }
    T.lvBusy = false; await loadTeacher();
  };
  sync();
}
/* ── AI 채점 ── */
async function initAi() {
  $('#aiCard').innerHTML = `<h2>🤖 이해도 평가 AI 채점</h2><div id="aiBody" class="muted">API 키 목록을 불러오는 중…</div>`;
  let r;
  try { r = await call('tAiKeys'); }
  catch (e) { if ($('#aiBody')) $('#aiBody').textContent = /알 수 없는 요청/.test(e.message) ? 'Apps Script를 새 버전으로 배포하면 사용할 수 있어요.' : e.message; return; }
  if (!$('#aiBody')) return;
  $('#aiBody').className = '';
  $('#aiBody').innerHTML = `<p class="muted">AI가 서술형 답안의 <b>뜻</b>을 판단해요. 학번은 보내지 않고 답안(고르면 활동지 내용도)만 보내요.</p>
    <div class="row" style="margin-bottom:8px"><label class="switch">보낼 내용 <select id="aiMode" style="width:auto"><option value="ws">활동지 + 답안 (활동지와 비교)</option><option value="answer">답안만 (비용 절약)</option></select></label>
      <label class="switch">모델 <select id="aiModel" style="width:auto"></select></label></div>
    <div class="aitest"><b>🧪 1명만 비용 시험</b> <label class="switch">학번 <input type="text" id="atId" value="1101" maxlength="4" inputmode="numeric" style="width:80px"></label><button id="atGo">비용 시험</button>
      <span class="muted">위에서 고른 내용·모델로 <b>1번만</b> 호출해요. 모델을 바꿔 다시 누르면 아래에 쌓여 비교할 수 있어요. 점수는 바뀌지 않아요.</span><div id="atOut"></div></div>
    <div class="row"><button class="pri" id="aiNew"></button><button id="aiRe"></button><button class="danger hidden" id="aiStop">중단</button>
      <label class="switch"><input type="checkbox" id="aiUse"> AI 채점 결과를 점수에 사용 <span class="muted">(끄면 핵심어 채점)</span></label></div>
    <div class="aiprog hidden" id="aiProg"><div class="pbar"><i></i></div><div class="muted" id="aiMsg"></div></div>
    <div id="aiFail"></div>
    <div class="gfile"><b>📁 파일로 채점</b> <span class="muted">— API 키 없이, Claude에게 파일을 주고 채점을 맡길 때 사용해요. 학번 대신 임의 코드가 들어가요.</span>
      <div class="row" style="margin-top:8px"><select id="gfCls" style="width:auto"></select>
        <label class="switch"><input type="checkbox" id="gfNew" checked> 이미 AI 채점한 학생 제외</label>
        <button id="gfOut">⬇ 채점용 파일 내려받기</button><button id="gfIn">⬆ 채점 결과 불러오기</button><input type="file" id="gfFile" accept=".json,application/json" class="hidden"></div></div>
    <details id="aiKeyBox"><summary>🔑 API 키 관리 <span id="aiKeyN"></span></summary>
      <p class="muted">키를 여러 개 등록하면 번갈아 쓰고, 한 키가 한도를 넘거나 오류가 나면 다음 키로 자동으로 넘어가요. 키는 선생님의 Apps Script 안에만 저장돼요.</p>
      <div id="aiKeys"></div>
      <label class="f">API 키 추가 (한 줄에 하나씩, 여러 개 가능)</label><textarea id="aiKeyIn" rows="3" spellcheck="false" autocomplete="off" placeholder="여기에 키를 붙여 넣으세요"></textarea>
      <div class="row" style="margin-top:8px"><label class="switch">종류 <select id="aiPv" style="width:auto"><option value="">자동 구분</option><option value="gemini">Gemini</option><option value="openai">OpenAI</option><option value="claude">Claude</option></select></label>
        <label class="switch">모델 <input type="text" id="aiMd" placeholder="비우면 기본 모델" style="width:190px"></label><button class="pri" id="aiAdd">키 추가</button></div>
    </details>`;
  T.ai = { keys: r.keys, models: r.models || [], busy: false, stop: false };
  if (!r.keys.length) $('#aiKeyBox').open = true;
  $('#aiUse').onchange = async e => { try { await call('tSettings', { settings: { aiGrade: e.target.checked } }); toast('설정 저장됨'); loadTeacher(); } catch (x) { toast(x.message, true); } };
  $('#aiAdd').onclick = async () => {
    const b = $('#aiAdd'); b.disabled = true;
    try { const x = await call('tAiKeyAdd', { keys: $('#aiKeyIn').value, provider: $('#aiPv').value, model: $('#aiMd').value.trim() }); T.ai.keys = x.keys; $('#aiKeyIn').value = ''; $('#aiMd').value = ''; toast(`키 ${x.added}개를 추가했습니다. [연결 확인]을 눌러 보세요.`); drawAiKeys(); drawAi(); }
    catch (x) { toast(x.message, true); }
    b.disabled = false;
  };
  $('#gfOut').onclick = exportGrading; $('#gfCls').onchange = drawAi; $('#gfNew').onchange = drawAi;
  $('#gfIn').onclick = () => $('#gfFile').click();
  $('#gfFile').onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (f) importGrading(f); };
  $('#aiMode').value = aiMode(); $('#aiMode').onchange = e => { store('dl_aimode', e.target.value); drawSettings(); };
  $('#aiModel').onchange = e => { store('dl_aimodel', e.target.value); drawSettings(); };
  $('#atGo').onclick = runAiTest; drawAiTest();
  $('#aiNew').onclick = () => runAi(false); $('#aiRe').onclick = () => runAi(true);
  $('#aiStop').onclick = () => { T.ai.stop = true; $('#aiStop').disabled = true; };
  drawAiKeys(); drawAi();
}
const AI_Q = ['q1', 'q2', 'q5', 'q3', 'q4'], MODE_NAME = { ws: '활동지 + 답안', answer: '답안만' };
const aiMode = () => store('dl_aimode') || 'ws';
// 고른 모델: 그 회사 키가 없으면 '' (키에 설정된 모델)
const aiModel = () => { const m = T.ai && T.ai.models.find(x => x.id === store('dl_aimodel')); return m && T.ai.keys.some(k => k.provider === m.provider) ? m.id : ''; };
const aiOpt = () => ({ mode: aiMode(), model: aiModel() });
const aiRef = () => T.aiTest && T.aiTest.rows.find(r => r.mode === aiMode() && r.sel === aiModel() && r.cost && r.cost.usd != null);
/* 고른 내용·모델로 1번 채점해 비용과 판정을 본다 (저장하지 않음). 결과는 쌓아서 비교한다 */
async function runAiTest() {
  // 이전 서버는 시험 표시를 무시하고 점수를 저장하므로 호출하지 않는다
  if (!T.data.aiTotal) return toast('Apps Script의 Logic을 새 버전으로 배포한 뒤 사용할 수 있어요.', true);
  const id = $('#atId').value.trim(), s = T.data.students.find(x => x.id === id), mode = aiMode(), sel = aiModel();
  if (!T.ai.keys.length) return toast('먼저 API 키를 등록하세요.', true);
  if (!s) return toast(`학번 ${id} 학생을 찾을 수 없습니다.`, true);
  if (s.quizStatus !== 'submitted') return toast(`학번 ${id} 학생은 이해도 평가를 제출하지 않았습니다.`, true);
  if (!await confirmBox(`학번 ${id}의 답안으로 비용을 시험할까요?\n모델: ${sel || '키에 설정된 모델'} / 보낼 내용: ${MODE_NAME[mode]}\nAI를 1번 호출하며 실제 요금이 나와요.\n학번은 보내지 않고, 점수도 바뀌지 않아요.`)) return;
  const b = $('#atGo'); b.disabled = true; b.textContent = '채점 중…';
  if (!T.aiTest || T.aiTest.id !== id) T.aiTest = { id, rows: [] };
  try {
    const r = await call('tAiGrade', { id, dry: true, mode, model: sel });
    T.aiTest.rows = T.aiTest.rows.filter(x => x.mode !== mode || x.sel !== sel).concat({ mode, sel, ...r }); T.data.aiTotal = r.total; drawAiTest(); drawSettings();
  } catch (e) { toast(gfErr(e), true); }
  if ($('#atGo')) { $('#atGo').disabled = false; $('#atGo').textContent = '비용 시험'; }
  await refreshAiKeys(); loadTeacher();
}
async function refreshAiKeys() { try { T.ai.keys = (await call('tAiKeys')).keys; if ($('#aiKeys')) drawAiKeys(); } catch (e) { /* 누적 비용 표시만 늦어짐 */ } }
function drawAiTest() {
  const el = $('#atOut'), t = T.aiTest; if (!el) return;
  if (!t || !t.rows.length) { el.innerHTML = ''; return; }
  const n = T.data.students.filter(s => s.quizStatus === 'submitted').length;
  const diff = AI_Q.filter(q => new Set(t.rows.filter(r => r.results[q]).map(r => r.results[q].ok)).size > 1);
  el.innerHTML = `<div class="scrollx"><table class="score" style="margin-top:8px"><thead><tr><th>학번 ${esc(t.id)}</th><th>모델</th><th>보낸 토큰</th><th>받은 토큰<br>(생각 포함)</th><th>1명 비용</th><th>제출한 ${n}명 모두 채점하면</th><th>서술형 판정</th></tr></thead><tbody>
    ${t.rows.map(r => `<tr><td><b>${MODE_NAME[r.mode]}</b></td>${r.cost ? `<td>${esc(r.cost.model)}</td><td>${r.cost.in.toLocaleString()}</td><td>${r.cost.out.toLocaleString()}</td><td><b>${money(r.cost.usd)}</b></td><td>${money(r.cost.usd == null ? null : r.cost.usd * n)}</td>` : `<td colspan="5">${r.by === '무응답' ? '답안이 모두 비어 있어 AI를 부르지 않음 (비용 없음)' : '응답에 사용량이 없어 비용을 계산하지 못함'}</td>`}
      <td>${AI_Q.filter(q => r.results[q]).map(q => `<span title="${esc(r.results[q].detail)}">${r.results[q].ok ? '⭕' : '❌'}${r.results[q].check ? '<b class="bad-t">?</b>' : ''}</span>`).join(' ')}</td></tr>`).join('')}</tbody></table></div>
    <p class="muted">${t.rows.length > 1 ? (diff.length ? `<b class="bad-t">판정이 서로 다른 문항: ${diff.map(q => AI_Q.indexOf(q) + 1).join(', ')}번</b> ` : '모든 문항의 판정이 같아요. ') : ''}⭕❌에 마우스를 올리면 판정 이유가 보여요. '?'는 교사 확인 권장입니다.</p>`;
}
function drawAiKeys() {
  const ks = T.ai.keys;
  const ms = T.ai.models.filter(m => ks.some(k => k.provider === m.provider)).sort((a, b) => a.out - b.out || a.in - b.in);
  // 어림값: 보내는 토큰 3,600 · 받는 토큰 1,500으로 가정
  $('#aiModel').innerHTML = '<option value="">키에 설정된 모델</option>' + ms.map(m => { const w = (m.in * 3600 + m.out * 1500) / 1e6 * krwRate(); return `<option value="${esc(m.id)}">${esc(m.id)} — 1명 약 ${w < 10 ? w.toFixed(1) : Math.round(w)}원(어림)</option>`; }).join('');
  $('#aiModel').value = aiModel();
  $('#aiKeyN').textContent = `(${ks.length}개 등록)`;
  $('#aiKeys').innerHTML = ks.length ? `<table class="score"><thead><tr><th>종류</th><th>모델</th><th>키</th><th>누적 비용</th><th></th></tr></thead><tbody>${ks.map(k => `<tr><td>${esc(k.providerName)}</td><td>${esc(k.model)}</td><td>${esc(k.mask)}</td><td>${k.used ? `${money(k.used.usd)}<br><span class="muted">${k.used.calls}회</span>` : '-'}</td>
    <td><button class="sm" data-kt="${esc(k.id)}">연결 확인</button> <button class="sm danger" data-kd="${esc(k.id)}">삭제</button></td></tr>`).join('')}</tbody></table>` : '<p>등록된 키가 없습니다.</p>';
  $$('[data-kt]').forEach(b => b.onclick = async () => {
    b.disabled = true; b.textContent = '확인 중…';
    try { await call('tAiKeyTest', { id: b.dataset.kt }); b.textContent = '✅ 정상'; } catch (e) { b.textContent = '❌ 다시 확인'; toast(e.message, true); }
    b.disabled = false;
  });
  $$('[data-kd]').forEach(b => b.onclick = async () => {
    if (!await confirmBox('이 API 키를 목록에서 삭제할까요?\n이 키의 누적 비용 기록도 함께 지워져요.')) return;
    try { T.ai.keys = (await call('tAiKeyDel', { id: b.dataset.kd })).keys; drawAiKeys(); drawAi(); loadTeacher(); } catch (e) { toast(e.message, true); }
  });
}
function drawAi() {
  if (!T.ai || !$('#aiNew')) return;
  const done = T.data.students.filter(s => s.quizStatus === 'submitted'), left = done.filter(s => !s.aiAt), off = T.ai.busy || !T.ai.keys.length;
  $('#aiNew').textContent = `아직 안 한 ${left.length}명 AI 채점`; $('#aiNew').disabled = off || !left.length;
  $('#aiRe').textContent = `제출한 ${done.length}명 전체 다시 채점`; $('#aiRe').disabled = off || !done.length;
  $('#aiUse').checked = T.data.settings.aiGrade !== false;
  const sel = $('#gfCls'), cur = sel.value, cs = [...new Set(done.map(s => clsOf(s.id)))].sort();
  sel.innerHTML = '<option value="">전체 반</option>' + cs.map(c => `<option value="${esc(c)}">${esc(clsName(c))}</option>`).join('');
  sel.value = cs.includes(cur) ? cur : '';
  if (!T.gfBusy) { const n = gradingIds().length; $('#gfOut').textContent = `⬇ 채점용 파일 내려받기 (${n}명)`; $('#gfOut').disabled = !n; }
}
function gradingIds() {
  const c = $('#gfCls').value, only = $('#gfNew').checked;
  return T.data.students.filter(s => s.quizStatus === 'submitted' && (!c || clsOf(s.id) === c) && (!only || !s.aiAt)).map(s => s.id);
}
const gfErr = e => /알 수 없는 요청/.test(e.message) ? 'Apps Script의 Logic을 새 버전으로 배포한 뒤 사용할 수 있어요.' : e.message;
async function exportGrading() {
  const ids = gradingIds(), c = $('#gfCls').value;
  if (!await confirmBox(`${ids.length}명의 답안을 채점용 파일로 내려받을까요?\n학번·전화번호·이메일은 가려지지만, 답안에 쓴 이름은 남을 수 있어요.\n이 파일을 Claude에게 주면 내용이 Anthropic 서버로 전송돼요.`)) return;
  T.gfBusy = true; $('#gfOut').disabled = true; $('#gfOut').textContent = '파일을 만드는 중…';
  try {
    const r = await call('tGradeExport', { ids });
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(r, null, 1)], { type: 'application/json' }));
    a.download = `채점용_${c ? clsName(c).replace(' ', '') : '전체'}_${new Date().toLocaleDateString('sv-SE')}.json`; a.click();
    toast(`${r.students.length}명의 답안을 내려받았습니다. 다운로드 폴더를 확인하세요.`);
  } catch (e) { toast(gfErr(e), true); }
  T.gfBusy = false; drawAi();
}
async function importGrading(file) {
  let list;
  try { list = JSON.parse(await file.text()).results; } catch (e) { list = null; }
  if (!Array.isArray(list) || !list.length || !list.every(x => x && x.code && Array.isArray(x.results))) return toast('채점 결과 파일이 아닙니다. 이름이 "채점결과_"로 시작하는 파일을 고르세요.', true);
  if (!await confirmBox(`${list.length}명의 채점 결과를 점수에 반영할까요?\n이미 AI 채점한 학생은 새 결과로 바뀌고, 선생님이 직접 바꾼 판정은 그대로 유지돼요.`)) return;
  const b = $('#gfIn'), sum = { saved: 0, unknown: 0, bad: 0 }; b.disabled = true;
  try {
    for (let i = 0; i < list.length; i += 10) {
      b.textContent = `반영하는 중… (${i}/${list.length})`;
      const r = await call('tGradeImport', { results: list.slice(i, i + 10) });
      Object.keys(sum).forEach(k => sum[k] += r[k]);
    }
    $('#aiFail').innerHTML = `<div class="ans"><b>채점 결과 반영: ${sum.saved}명 완료</b>${sum.unknown ? `<br>${sum.unknown}명은 파일을 받은 뒤 다시 제출했거나 교사 비밀번호가 바뀌어 반영하지 않았어요. 채점용 파일을 다시 받아 주세요.` : ''}${sum.bad ? `<br>${sum.bad}명은 빠진 문항이 있어 반영하지 않았어요.` : ''}</div>`;
  } catch (e) { toast(gfErr(e) + (sum.saved ? ` (${sum.saved}명까지 반영됨)` : ''), true); }
  b.disabled = false; b.textContent = '⬆ 채점 결과 불러오기'; await loadTeacher();
}
async function gradeOneAi(id) {
  for (let n = 0; ; n++) {
    try { return await call('tAiGrade', { id, ...aiOpt() }); }
    catch (e) { if (n >= 2 || T.ai.stop || !/잠시 후 다시/.test(e.message)) throw e; await sleep(20000); } // 한도 초과면 20초 쉬고 다시
  }
}
async function runAi(all) {
  const ids = T.data.students.filter(s => s.quizStatus === 'submitted' && (all || !s.aiAt)).map(s => s.id);
  if (!ids.length) return;
  const ref = aiRef(), kn = a0 => a0.filter(k => !aiModel() || k.provider === T.ai.models.find(m => m.id === aiModel()).provider).length;
  if (!await confirmBox(`${ids.length}명의 이해도 평가를 AI로 채점할까요?\n모델: ${aiModel() || '키에 설정된 모델'} / 보낼 내용: ${MODE_NAME[aiMode()]}\n${ref ? `예상 비용: ${money(ref.cost.usd * ids.length)}` : '예상 비용을 보려면 먼저 1명 비용 시험을 해 보세요.'}\n학생 1명당 API를 한 번 사용하며, 유료 키는 요금이 나올 수 있어요.\n선생님이 직접 바꾼 정답·오답 판정은 그대로 유지돼요.`)) return;
  const a = T.ai, fails = []; let next = 0, done = 0;
  a.busy = true; a.stop = false; drawAi();
  $('#aiProg').classList.remove('hidden'); $('#aiStop').classList.remove('hidden'); $('#aiStop').disabled = false; $('#aiFail').innerHTML = '';
  const show = () => { if (!$('#aiMsg')) return; $('#aiProg i').style.width = Math.round(done / ids.length * 100) + '%'; $('#aiMsg').textContent = `${done}/${ids.length}명 처리${fails.length ? ` · 실패 ${fails.length}명` : ''} — 끝날 때까지 이 창을 닫지 마세요.`; };
  show();
  const work = async () => { while (next < ids.length && !a.stop && S.role === 'teacher') { const id = ids[next++]; try { await gradeOneAi(id); } catch (e) { fails.push({ id, m: e.message }); } done++; show(); } };
  await Promise.all(Array.from({ length: Math.min(3, kn(a.keys)) }, work));
  a.busy = false;
  if (!$('#aiMsg')) return;
  $('#aiStop').classList.add('hidden');
  $('#aiMsg').textContent = `${a.stop ? '중단함' : '완료'}: ${done - fails.length}명 채점${fails.length ? `, ${fails.length}명 실패(기존 점수 유지)` : ''}`;
  $('#aiFail').innerHTML = fails.length ? `<div class="ans"><b class="bad-t">실패한 학생: ${fails.map(f => esc(f.id)).join(', ')}</b><br>${esc(fails[0].m)}</div>` : '';
  await loadTeacher();
}
function drawLive() {
  const now = T.data.now, list = T.data.students.filter(s => s.quizStatus === 'inprogress' || s.locked);
  $('#liveCard').innerHTML = `<h2>📡 실시간 응시 현황 <span class="muted">(응시 중 ${list.length}명)</span></h2>
    ${list.length ? `<div class="live">${list.map(s => {
      const left = s.deadline ? Math.max(0, Math.round((s.deadline - now) / 60000)) : '-';
      const pct = s.totalQ ? Math.round(s.answered / s.totalQ * 100) : 0;
      return `<div class="st ${s.locked ? 'lock' : ''}" data-id="${esc(s.id)}"><b>${esc(s.id)}</b> ${s.locked ? '<span class="pill bad">🔒 잠김</span>' : ''}
        <div class="muted">답 ${s.answered}/${s.totalQ} · 남은 ${left}분 · 이탈 ${s.score.leaves}</div><div class="pbar"><i style="width:${pct}%"></i></div></div>`;
    }).join('')}</div>` : '<p class="muted">지금 응시 중인 학생이 없습니다.</p>'}`;
  $$('#liveCard .st').forEach(x => x.onclick = () => openDetail(x.dataset.id));
}
/* 빠진 학생 모아 보기: 반(학번 앞 2자리)에 참여한 학생이 1명이라도 있을 때만 그 반을 확인한다.
 * 반 전체가 아직 참여하지 않은 경우(수업 전)는 표시하지 않는다. */
function parseRoster(txt) {
  const ids = new Set();
  String(txt || '').split(/[,\n]+/).map(t => t.trim()).filter(Boolean).forEach(t => {
    const m = t.match(/^(\d{4})\s*[-~]\s*(\d{4})$/);
    if (m) { const a = +m[1], b = +m[2]; if (b >= a && b - a <= 60) for (let i = a; i <= b; i++) ids.add(String(i).padStart(4, '0')); }
    else if (/^\d{4}$/.test(t)) ids.add(t);
  });
  return ids;
}
function missingByClass() {
  const list = T.data.students, roster = parseRoster(T.data.settings.roster), gone = new Set(T.data.excluded || []);
  const byCls = {};
  list.forEach(s => { (byCls[s.id.slice(0, 2)] = byCls[s.id.slice(0, 2)] || []).push(s); });
  return Object.keys(byCls).sort().map(cls => {
    const st = byCls[cls], have = new Set(st.map(s => s.id));
    let expected = [...roster].filter(id => id.slice(0, 2) === cls), guessed = false;
    if (!expected.length) {   // 명단이 없으면 이 반에서 가장 큰 번호까지 빈 번호를 확인
      guessed = true; const mx = Math.max(...st.map(s => +s.id.slice(2)));
      for (let n = 1; n <= mx; n++) expected.push(cls + String(n).padStart(2, '0'));
    }
    expected = expected.filter(id => !gone.has(id));
    const absent = expected.filter(id => !have.has(id)).sort();
    const anyWs = st.some(s => s.wsSubmitted), anyQuiz = st.some(s => s.quizStatus === 'submitted');
    const noWs = anyWs ? st.filter(s => !s.wsSubmitted).map(s => s.id) : [];
    const noQuiz = anyQuiz ? st.filter(s => s.quizStatus === 'none').map(s => s.id) : [];
    const quizIng = anyQuiz ? st.filter(s => s.quizStatus === 'inprogress').map(s => s.id) : [];
    return { cls, total: expected.length, joined: st.length, guessed, absent, noWs, noQuiz, quizIng };
  });
}
function drawMissing() {
  const rows = missingByClass(), st = T.data.settings, gone = T.data.excluded || [];
  const chips = (ids, click) => ids.length ? ids.map(id => `<span class="mchip${click ? ' go' : ''}" ${click ? `data-id="${esc(id)}"` : ''}>${esc(id)}</span>`).join('') : '<span class="muted">없음</span>';
  const n = rows.reduce((a, r) => a + r.absent.length + r.noWs.length + r.noQuiz.length, 0);
  $('#missCard').innerHTML = `<div class="row"><h2 style="margin:0">🙋 빠진 학생 모아 보기 <span class="muted">(${n}명)</span></h2>
      <button class="sm" id="missCopy" style="margin-left:auto">목록 복사</button></div>
    <p class="muted" style="margin:6px 0">한 명이라도 참여한 반만 확인합니다. <b>미접속</b>=한 번도 들어오지 않음(결석 등), <b>활동지 미제출</b>=같은 반에 제출한 학생이 있는데 아직 안 냄, <b>이해도 미응시</b>=같은 반에 응시를 마친 학생이 있는데 아직 시작 안 함.<br>학번을 누르면 상태를 고치거나 전학으로 빈 번호(궐번)를 삭제할 수 있어요.</p>
    <div class="row" style="margin-bottom:8px"><label class="f" style="margin:0">반별 학번 범위</label>
      <input type="text" id="rosterIn" value="${esc(st.roster || '')}" placeholder="예) 1801-1828, 1901-1927  (반마다 첫 번호-끝 번호)" style="flex:1;min-width:260px">
      <button class="sm" id="rosterSave">저장</button></div>
    ${rows.length ? `<table class="score miss"><thead><tr><th>반</th><th>참여</th><th>미접속</th><th>활동지 미제출</th><th>이해도 미응시</th></tr></thead><tbody>
      ${rows.map(r => `<tr><td><b>${esc(r.cls)}xx</b></td><td>${r.joined}/${r.total}${r.guessed ? '<div class="muted" style="font-size:11px">범위 미입력: 가장 큰 번호까지</div>' : ''}</td>
        <td>${chips(r.absent, true)}</td><td>${chips(r.noWs, true)}</td>
        <td>${chips(r.noQuiz, true)}${r.quizIng.length ? `<div class="muted" style="font-size:12px;margin-top:4px">응시 중: ${r.quizIng.map(esc).join(', ')}</div>` : ''}</td></tr>`).join('')}
      </tbody></table>` : '<p class="muted">아직 참여한 학생이 없습니다.</p>'}
    ${gone.length ? `<div class="row" style="margin-top:10px"><b style="font-size:13.5px">🗑 삭제한 학번(궐번)</b>${gone.map(id => `<span class="mchip go" data-back="${esc(id)}" title="누르면 되돌립니다">${esc(id)} ↩</span>`).join('')}<span class="muted">누르면 명단으로 되돌립니다.</span></div>` : ''}`;
  $$('#missCard .mchip[data-id]').forEach(x => x.onclick = () => { const s = T.data.students.find(v => v.id === x.dataset.id); s ? openDetail(s.id) : editStatus(x.dataset.id, null); });
  $$('#missCard [data-back]').forEach(x => x.onclick = async () => {
    if (!await confirmBox(`학번 ${x.dataset.back}을(를) 명단으로 되돌릴까요?`)) return;
    try { await call('tExclude', { id: x.dataset.back, on: false }); toast('명단으로 되돌렸습니다.'); } catch (e) { toast(gfErr(e), true); }
    loadTeacher();
  });
  $('#rosterSave').onclick = async () => {
    const v = $('#rosterIn').value.trim();
    try { const r = await call('tSettings', { settings: { roster: v } }); T.data.settings = r.settings || T.data.settings; T.data.settings.roster = (r.settings && r.settings.roster !== undefined) ? r.settings.roster : v; toast('반별 학번 범위를 저장했어요.'); drawMissing(); } catch (e) { toast(e.message, true); }
  };
  $('#missCopy').onclick = () => {
    const txt = rows.map(r => `[${r.cls}xx] 미접속: ${r.absent.join(', ') || '없음'} / 활동지 미제출: ${r.noWs.join(', ') || '없음'} / 이해도 미응시: ${r.noQuiz.join(', ') || '없음'}`).join('\n');
    (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(() => toast('목록을 복사했어요.'), () => modal(`<textarea style="width:100%;height:200px">${esc(txt)}</textarea><div class="row" style="justify-content:center;margin-top:10px"><button onclick="this.closest('.overlay').remove()">닫기</button></div>`));
  };
}
/* 차트: 막대만 사용, 한 축, 마우스 올리면 값 표시 */
function chartTip(root) {
  let tip = $('.tip', root); if (!tip) { tip = document.createElement('div'); tip.className = 'tip hidden'; root.appendChild(tip); }
  $$('[data-tip]', root).forEach(r => {
    r.onmousemove = e => { tip.textContent = r.dataset.tip; tip.style.left = e.clientX + 12 + 'px'; tip.style.top = e.clientY - 30 + 'px'; tip.classList.remove('hidden'); };
    r.onmouseleave = () => tip.classList.add('hidden');
  });
}
function drawCharts() {
  const list = T.data.students, rb = T.data.rubric;
  // ① 최종 점수 분포
  const bins = [[30, 49], [50, 59], [60, 69], [70, 79], [80, 89], [90, 100]];
  const cnt = bins.map(([a, b]) => list.filter(s => s.score.totals.final >= a && s.score.totals.final <= b).length);
  const W = 460, H = 220, Lm = 30, B = 28, Tm = 16, mx = Math.max(1, ...cnt), bw = (W - Lm - 10) / bins.length;
  const yT = Math.max(1, Math.ceil(mx / 4));
  let g = '';
  for (let v = 0; v <= mx; v += yT) { const y = H - B - (H - B - Tm) * v / mx; g += `<line x1="${Lm}" x2="${W - 6}" y1="${y}" y2="${y}" stroke="var(--grid)"/><text x="${Lm - 6}" y="${y + 4}" font-size="11" text-anchor="end" fill="#5b6474">${v}</text>`; }
  const bars = cnt.map((c, i) => { const h = (H - B - Tm) * c / mx, x = Lm + i * bw + 5, y = H - B - h, w = bw - 10, r = Math.min(4, h);
    return `<path d="M${x},${H - B} V${y + r} Q${x},${y} ${x + r},${y} H${x + w - r} Q${x + w},${y} ${x + w},${y + r} V${H - B} Z" fill="var(--s1)" data-tip="${bins[i][0]}~${bins[i][1]}점: ${c}명"/>
      ${c ? `<text x="${x + w / 2}" y="${y - 4}" font-size="11" text-anchor="middle" fill="#1d2433">${c}</text>` : ''}
      <text x="${x + w / 2}" y="${H - 10}" font-size="11" text-anchor="middle" fill="#5b6474">${bins[i][0]}~${bins[i][1] === 100 ? 100 : bins[i][1]}</text>`; }).join('');
  $('#chHist').innerHTML = `<h3 style="margin-top:0">최종 점수 분포 <span class="muted">(${list.length}명)</span></h3>
    <svg viewBox="0 0 ${W} ${H}">${g}<line x1="${Lm}" x2="${W - 6}" y1="${H - B}" y2="${H - B}" stroke="var(--axis)"/>${bars}</svg>`;
  // ② 평가 요소별 평균 (만점 대비 %) — 가채점 vs 최종
  const avgPct = (e, k) => list.length ? list.reduce((a, s) => a + s.score.elements[e][k], 0) / list.length / rb[e].max * 100 : 0;
  const rows = rb.map((r, e) => ({ n: r.name, a: avgPct(e, 'auto'), f: avgPct(e, 'final') }));
  const H2 = 220, gw = (W - Lm - 10) / rows.length, bw2 = Math.min(28, gw / 2 - 8);
  let g2 = '';
  [0, 25, 50, 75, 100].forEach(v => { const y = H2 - B - (H2 - B - Tm) * v / 100; g2 += `<line x1="${Lm}" x2="${W - 6}" y1="${y}" y2="${y}" stroke="var(--grid)"/><text x="${Lm - 6}" y="${y + 4}" font-size="11" text-anchor="end" fill="#5b6474">${v}</text>`; });
  const bar2 = (x, v, col, tip) => { const h = (H2 - B - Tm) * v / 100, y = H2 - B - h, r = Math.min(4, h);
    return `<path d="M${x},${H2 - B} V${y + r} Q${x},${y} ${x + r},${y} H${x + bw2 - r} Q${x + bw2},${y} ${x + bw2},${y + r} V${H2 - B} Z" fill="${col}" data-tip="${tip}"/>`; };
  const b2 = rows.map((r, i) => { const cx = Lm + i * gw + gw / 2;
    return bar2(cx - bw2 - 1, r.a, 'var(--s1)', `${r.n} 가채점 평균 ${r.a.toFixed(0)}%`) + bar2(cx + 1, r.f, 'var(--s2)', `${r.n} 최종 평균 ${r.f.toFixed(0)}%`) +
      `<text x="${cx}" y="${H2 - 10}" font-size="11" text-anchor="middle" fill="#5b6474">${esc(r.n.split(' ')[0] + ' ' + (r.n.split(' ')[1] || ''))}</text>`; }).join('');
  $('#chEl').innerHTML = `<h3 style="margin-top:0">평가 요소별 평균 (만점 대비 %)</h3>
    <div class="legend"><span><i style="background:var(--s1)"></i>가채점</span><span><i style="background:var(--s2)"></i>최종(교사 재검 반영)</span></div>
    <svg viewBox="0 0 ${W} ${H2}">${g2}<line x1="${Lm}" x2="${W - 6}" y1="${H2 - B}" y2="${H2 - B}" stroke="var(--axis)"/>${b2}</svg>`;
  chartTip($('#chHist')); chartTip($('#chEl'));
}
function scoreCell(e) {
  return `<div class="sc"><span class="a">가 ${e.auto}</span>${e.review != null ? ` · <span class="r">재 ${e.review}</span>` : ''}<br>
    ${e.quiz != null ? `이해 ${e.quiz}` : '<span class="a">이해 -</span>'}<br><span class="f">= ${e.final}</span></div>`;
}
const FIELD_SHORT = { cv: '비전', nlp: '자연어', speech: '음성' };
function drawTable() {
  const rb = T.data.rubric;
  drawClassBar();
  const rows = shownStudents();
  const qs = s => s.locked ? '<span class="pill bad">🔒 잠김</span>' : { none: '<span class="pill">미응시</span>', inprogress: '<span class="pill warn">응시 중</span>', submitted: '<span class="pill ok">제출</span>' }[s.quizStatus];
  const ED = '<br><button class="sm ed">✎ 수정</button>';
  $('#tbl').innerHTML = rows.length ? `<table class="score"><thead><tr>
    <th>학번</th><th>분야</th><th>활동지</th><th>이해도</th><th>이탈</th>
    ${rb.map(r => `<th>${esc(r.name)}<br><span class="muted">${r.max}점 (${r.levels.join('/')})</span></th>`).join('')}
    <th>가채점<br>총점</th><th>최종</th></tr></thead><tbody>
    ${rows.map(s => `<tr class="click" data-id="${esc(s.id)}">
      <td><b>${esc(s.id)}</b></td><td>${esc(FIELD_SHORT[s.field] || '-')}</td>
      <td>${s.wsSubmitted ? '<span class="pill ok">제출</span>' : s.wsSaved ? '<span class="pill warn">작성 중</span>' : '<span class="pill">없음</span>'}${s.wsSubmitted ? '' : ED}</td>
      <td>${qs(s)}${s.quizStatus === 'none' ? ED : ''}${s.aiAt ? `<br><span class="pill pri">AI</span>${s.aiCheck ? `<br><span class="pill warn">확인 ${s.aiCheck}</span>` : ''}` : ''}</td><td>${s.score.leaves ? `<b style="color:var(--bad)">${s.score.leaves}</b>` : 0}${s.score.leavesAll > s.score.leaves ? `<br><span class="muted">(+${s.score.leavesAll - s.score.leaves} 인정)</span>` : ''}</td>
      ${s.score.elements.map(e => `<td>${scoreCell(e)}</td>`).join('')}
      <td>${s.score.totals.auto}</td>
      <td style="font-weight:800;font-size:15px">${s.score.totals.final}${s.score.baseApplied ? '<br><span class="muted">기본점수</span>' : ''}</td></tr>`).join('')}
    </tbody></table>` : `<p style="padding:16px">${T.data.students.length ? '조건에 맞는 학생이 없습니다.' : '아직 접속한 학생이 없습니다.'}</p>`;
  $$('#tbl tr.click').forEach(tr => tr.onclick = e => e.target.closest('.ed') ? editStatus(tr.dataset.id, T.data.students.find(s => s.id === tr.dataset.id)) : openDetail(tr.dataset.id));
}
/* 반별 보기: 학번 앞 2자리(학년+반)로 구분 */
const clsOf = id => String(id).slice(0, 2);
const clsName = c => `${c[0]}학년 ${c[1]}반`;
function shownStudents() { return T.data.students.filter(s => (!T.cls || clsOf(s.id) === T.cls) && (!T.filter || s.id.includes(T.filter))); }
function drawClassBar() {
  const all = T.data.students, cs = [...new Set(all.map(s => clsOf(s.id)))].sort();
  if (T.cls && !cs.includes(T.cls)) T.cls = '';
  const rows = shownStudents(), avg = rows.length ? (rows.reduce((a, s) => a + s.score.totals.final, 0) / rows.length).toFixed(1) : '-';
  $('#clsBar').innerHTML = `<button data-c="" class="${T.cls ? '' : 'on'}" aria-pressed="${!T.cls}">전체 <span>${all.length}</span></button>` +
    cs.map(c => `<button data-c="${esc(c)}" class="${T.cls === c ? 'on' : ''}" aria-pressed="${T.cls === c}">${esc(clsName(c))} <span>${all.filter(s => clsOf(s.id) === c).length}</span></button>`).join('') +
    `<div class="clssum">${T.cls ? esc(clsName(T.cls)) : '전체'}${T.filter ? ` · "${esc(T.filter)}" 검색` : ''}: <b>${rows.length}명</b> · 활동지 제출 <b>${rows.filter(s => s.wsSubmitted).length}</b> · 이해도 제출 <b>${rows.filter(s => s.quizStatus === 'submitted').length}</b> · 평균 최종 점수 <b>${avg}</b></div>`;
  $$('#clsBar button').forEach(b => b.onclick = () => { T.cls = b.dataset.c; drawTable(); });
  $('#csv').textContent = T.cls || T.filter ? `CSV 내려받기 (${rows.length}명)` : 'CSV 내려받기';
}
function downloadCsv() {
  const rb = T.data.rubric, H = ['학번', '분야', '활동지', '이해도평가', '이탈(인정제외)'];
  rb.forEach(r => H.push(r.name + ' 가채점', r.name + ' 재검', r.name + ' 이해도', r.name + ' 최종'));
  H.push('가채점 총점', '최종 점수', '교사 메모');
  const Ls = [H];
  shownStudents().forEach(s => {
    const r = [s.id, s.field || '', s.wsSubmitted ? '제출' : '미제출', s.quizStatus, s.score.leaves];
    s.score.elements.forEach(e => r.push(e.auto, e.review == null ? '' : e.review, e.quiz || '', e.final));
    r.push(s.score.totals.auto, s.score.totals.final, s.memo || '');
    Ls.push(r);
  });
  const csv = '﻿' + Ls.map(r => r.map(v => { v = String(v == null ? '' : v); if (/^[=+\-@]/.test(v) && isNaN(Number(v))) v = "'" + v; return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }).join(',')).join('\n');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
  a.download = '딥러닝수행평가_점수_' + (T.cls ? clsName(T.cls).replace(' ', '') + '_' : '') + new Date().toISOString().slice(0, 10) + '.csv'; a.click();
}

/* 재검 점수·메모 자동 저장: 요청은 한 번에 하나씩 순서대로 보낸다(늦게 도착한 옛 값이 새 값을 덮지 않게) */
let rvChain = Promise.resolve();
async function openDetail(id) {
  let d;
  const before = $('#detailOv'); if (before) await before.rvFlush();
  try { d = await call('tDetail', { id }); } catch (e) { return toast(e.message, true); }
  const rb = T.data.rubric, sc = d.score, q = d.quiz || {}, rv = (d.review && d.review.levels) || [null, null, null, null];
  const noQuiz = !q.status || q.status === 'none', canReopen = d.wsSubmitted && noQuiz;
  // 같은 학생을 다시 그릴 때(판정 변경 등) 스크롤 위치와 아직 저장되지 않은 재검 점수·메모를 유지
  const old = $('#detailOv'), same = old && old.dataset.id === d.id ? { dirty: old.rvDirty(), top: $$('.gd-col', old).map(c => c.scrollTop), lv: $$('[data-rv]', old).map(x => x.value), memo: $('#memo', old).value } : null;
  $$('#detailOv').forEach(x => { x.rvStop(); x.remove(); });
  const o = modal(`<div class="detail gd">
    <div class="row gd-head"><h2 style="margin:0">학번 ${esc(d.id)}</h2>
      <span class="pill">${esc((d.fields || {})[d.ws && d.ws.field] || '분야 미선택')}</span>
      <span class="muted">${esc(d.ws && d.ws.topic)}</span>
      <span class="row gd-btns"><button id="dEdit">✎ 상태 수정 · 궐번 삭제</button>
      ${canReopen ? '<button data-act="tReopenWs">🔓 활동지 제출 해제</button>' : ''}
      <button id="dRpt">📄 보고서</button>${/^https:\/\/[^\s"'<>]+$/.test(((d.ws || {}).practice || {}).colab || '') ? `<a class="btnlink" href="${esc(d.ws.practice.colab)}" target="_blank" rel="noopener">📓 코랩 열기</a>` : ''}<button id="dx">닫기 ✕</button></span></div>
    <div class="gd-cols">

    <section class="gd-col">
    <h3 class="gd-t">① 학생 답안 · 이해도 평가 ${({ none: '<span class="pill">미응시</span>', inprogress: '<span class="pill warn">응시 중</span>', submitted: '<span class="pill ok">제출</span>' })[q.status || 'none']} ${q.locked ? '<span class="pill bad">🔒 잠김</span>' : ''}</h3>
    <p class="muted">시작 ${fmtTime(q.startedAt)} · 마감 ${fmtTime(q.deadline)} · 제출 ${fmtTime(q.submittedAt)}${q.unlocks ? ` · 잠금 해제 ${q.unlocks}회` : ''}${q.ai ? ` · AI 채점 ${fmtTime(q.ai.at)} (${esc(q.ai.by)})${q.ai.cost ? ` · 비용 ${money(q.ai.cost.usd)}` : ''}` : ''}</p>
    ${q.manual ? '<p class="guide">선생님이 <b>응시 처리</b>한 학생입니다. 답안이 없어 1~3번 기준이 최하점이니, 맞은 문항을 정답 처리로 바꾸거나 오른쪽에서 재검 점수를 고르세요.</p>' : ''}
    <div class="row">
      ${q.locked ? '<button class="pri" data-act="tUnlock">잠금 해제</button>' : ''}
      ${q.status === 'inprogress' || q.status === 'submitted' ? `<span class="addmin">추가 시간 <input type="number" id="addMin" min="1" max="60" step="1" value="5" style="width:64px">분
        <button data-act="tAddTime" ${q.status === 'submitted' ? 'data-reopen="1"' : ''}>⏱ ${q.status === 'submitted' ? '추가 시간 주기(다시 풀기)' : '시간 늘리기'}</button></span>` : ''}
      ${q.status === 'submitted' ? `<button id="aiOne">🤖 AI로 ${q.ai ? '다시 ' : ''}채점</button>` : ''}
      ${q.status === 'inprogress' ? '<button data-act="tForceSubmit">강제 제출</button>' : ''}
      ${!noQuiz ? '<button class="danger" data-act="tResetQuiz">응시 초기화(재응시)</button>' : ''}
      ${canReopen ? '<button data-act="tReopenWs">활동지 제출 취소(다시 수정 허용)</button>' : ''}
      <button data-act="tResetPin">학생 비밀번호 초기화</button>
    </div>
    ${(q.questions || []).map((x, i) => quizReview(x, i, d)).join('') || '<p class="muted">아직 이해도 평가 답안이 없습니다.</p>'}

    <h3>이탈 기록 (${sc.leaves}회 반영 / 전체 ${sc.leavesAll}회)</h3>
    ${(d.events || []).length ? `<table><thead><tr><th>시각</th><th>유형</th><th>실수 인정(횟수 제외)</th></tr></thead><tbody>
      ${d.events.map((ev, i) => `<tr><td>${fmtTime(ev.t)}</td><td class="l">${esc(ev.type)}${ev.note ? ` <span class="muted">(${esc(ev.note)})</span>` : ''}</td>
      <td><label class="switch" style="justify-content:center"><input type="checkbox" data-ex="${i}" ${ev.excused ? 'checked' : ''}> 인정</label></td></tr>`).join('')}</tbody></table>`
      : '<p class="muted">기록 없음</p>'}
    <p class="muted">이탈 기록은 점수에 직접 반영되지 않으며, 잠금 판단과 교사 확인용입니다. 인정 처리한 기록은 횟수에서 빠집니다.</p>
    </section>

    <section class="gd-col gd-rep">
    <h3 class="gd-t">② 학생이 작성한 보고서 · 활동지 ${d.wsSubmitted ? '<span class="pill ok">제출</span>' : '<span class="pill">미제출</span>'} <span class="muted">마지막 저장 ${fmtTime(d.wsSaved)}</span></h3>
    <div id="wsView" data-ro="1"></div>
    </section>

    <section class="gd-col gd-score">
    <h3 class="gd-t">③ 가채점 · 교사 재검</h3>
    <div class="gd-sum"><div>가채점<b id="sumA">${sc.totals.auto}</b></div><div class="fin">최종<b id="sumF">${sc.totals.final}</b></div></div>
    ${sc.baseApplied ? `<p class="muted" id="baseNote">활동지가 없어 기본 점수 ${T.data.baseScore}점이 적용되었습니다. 재검 점수를 입력하면 그 점수로 계산합니다.</p>` : ''}
    ${rb.map((r, e) => { const x = sc.elements[e]; return `<div class="gd-el">
      <div class="gd-n"><b>${esc(r.name)}</b> <span class="muted">${r.max}점</span></div>
      <div class="gd-v"><span>가채점(자동) <b class="gd-a">${x.auto}</b></span><span>이해도 정답 <b>${x.quiz != null ? x.quiz : '-'}</b></span><span>최종 <b class="gd-f">${x.final}</b></span></div>
      <label class="gd-rv">교사 재검 <select data-rv="${e}"><option value="">가채점 유지</option>${r.levels.map((lv, k) => `<option value="${k}" ${rv[e] === k ? 'selected' : ''}>${lv}점</option>`).join('')}</select></label>
      <div class="muted gd-d" data-rvd="${e}"></div>
      <ul class="reasons">${sc.autoReasons[e].map(t => `<li>${esc(t)}</li>`).join('')}</ul></div>`; }).join('')}
    <label class="f">교사 메모 (발표 평가 근거 등)</label><textarea id="memo" maxlength="1000">${esc((d.review && d.review.memo) || '')}</textarea>
    <p class="muted">채점 방법: 1~3번 기준은 이해도 평가 답안으로, 4번 기준은 보고서 제출 여부와 빈 항목 수(1~3개 12점, 4~6개 9점, 7개 이상 6점)로 가채점합니다. 문항마다 점수를 매기지 않고, 그 기준의 문항을 함께 보고 평가 기준표의 한 급간에 맞춥니다. 답을 하나도 쓰지 않은 기준은 최하점입니다. 재검 점수를 고르면 그 점수가 최종 점수가 됩니다.</p>
    <div class="gd-save"><span id="rvSt" aria-live="polite"></span><button class="sm" id="saveRv" style="margin-left:auto;white-space:nowrap;flex:none">지금 저장</button></div>
    </section>
    </div>
  </div>`, { full: true });
  o.dataset.id = d.id;
  o.id = 'detailOv';
  const keep = S.ws; S.ws = d.ws;
  const wv = $('#wsView', o); wv.innerHTML = d.ws ? worksheetHtml(true) : '없음';
  if (d.ws) { drawTimeline(wv); drawVenn(wv); $('#figPanel', wv).innerHTML = d.fig1 || d.fig2 ? figPanelHtml([d.fig1 || null, d.fig2 || null], true) : '<p class="muted" style="margin:0">올린 그림이 없습니다.</p>'; }
  S.ws = keep;
  let closing = false;
  const close = async () => {
    if (closing) return; closing = true;
    const ok = await o.rvFlush() || await confirmBox('재검 점수·메모를 저장하지 못했어요. 저장하지 않고 닫을까요?', '저장하지 않고 닫기');
    closing = false; if (!ok) return;
    o.rvStop(); o.remove(); loadTeacher();
  };
  $('#dEdit', o).onclick = async () => await o.rvFlush() && editStatus(id, { wsSubmitted: !!d.wsSubmitted, quizStatus: q.status || 'none', score: sc }, gone => { if (!gone) return openDetail(id); o.rvStop(); o.remove(); loadTeacher(); });
  $('#dx', o).onclick = close;
  $('#dRpt', o).onclick = () => (d.ws && d.ws.techs) ? openReport(d.ws || {}, [d.fig1 || null, d.fig2 || null], d.id) : toast('작성한 활동지가 없습니다.', true);
  o.addEventListener('click', e => { if (e.target === o) close(); });
  const showRvDesc = () => $$('[data-rv]', o).forEach(sel => { const e = +sel.dataset.rv; $(`[data-rvd="${e}"]`, o).textContent = sel.value === '' ? '' : rb[e].desc[+sel.value]; });
  // 자동 저장: 점수를 고르면 곧바로, 메모는 입력을 멈추면 저장한다
  const rvNow = () => JSON.stringify({ levels: $$('[data-rv]', o).map(x => x.value === '' ? null : Number(x.value)), memo: $('#memo', o).value });
  let rvSaved = rvNow(), rvTimer = null, rvOff = false;
  const rvSt = (msg, bad) => { const el = $('#rvSt', o); el.textContent = msg; el.className = bad ? 'warnline' : 'muted'; };
  const rvSave = async () => { // 실패하면 false
    const v = rvNow(); if (rvOff || v === rvSaved) return true;
    rvSt('저장하는 중…');
    try { await call('tReview', { id, ...JSON.parse(v) }); }
    catch (e) { rvSt('저장 실패 — ' + e.message, true); if (!rvOff) rvLater(10000); return false; }
    rvSaved = v;
    if (rvNow() === v) rvSt('✓ 자동 저장됨 ' + fmtTime(Date.now()));
    // 화면을 다시 그리지 않고(메모 입력이 끊기지 않게) 점수 숫자만 새로 고친다
    call('tDetail', { id }).then(n => {
      if (rvOff || rvSaved !== v) return;
      $('#sumA', o).textContent = n.score.totals.auto; $('#sumF', o).textContent = n.score.totals.final;
      n.score.elements.forEach((x, e) => { $$('.gd-a', o)[e].textContent = x.auto; $$('.gd-f', o)[e].textContent = x.final; });
      if ($('#baseNote', o)) $('#baseNote', o).classList.toggle('hidden', !n.score.baseApplied);
    }).catch(() => {});
    return true;
  };
  const rvLater = ms => { clearTimeout(rvTimer); rvTimer = setTimeout(() => o.rvFlush(), ms); };
  o.rvDirty = () => !rvOff && rvNow() !== rvSaved;
  o.rvFlush = async () => { // 바뀐 내용을 모두 저장한다. 실패하면 false
    let ok;
    do { clearTimeout(rvTimer); ok = await (rvChain = rvChain.then(rvSave)); } while (ok && o.rvDirty());
    return ok;
  };
  o.rvStop = () => { rvOff = true; clearTimeout(rvTimer); };
  const sync = ms => { showRvDesc(); if (o.rvDirty()) { rvSt('저장 전…'); rvLater(ms); } };
  rvSt('고치면 자동으로 저장돼요');
  if (same) {
    if (same.dirty) { $$('[data-rv]', o).forEach((x, k) => x.value = same.lv[k]); $('#memo', o).value = same.memo; }
    $$('.gd-col', o).forEach((c, k) => c.scrollTop = same.top[k]);
  }
  $$('[data-rv]', o).forEach(sel => sel.onchange = () => sync(300));
  $('#memo', o).oninput = () => sync(1500); $('#memo', o).onchange = () => sync(0);
  sync(300);
  if ($('#aiOne', o)) $('#aiOne', o).onclick = async () => {
    const b = $('#aiOne', o); b.disabled = true; b.textContent = '🤖 채점하는 중…';
    try { await call('tAiGrade', { id, ...aiOpt() }); toast('AI 채점을 마쳤습니다.'); openDetail(id); } catch (e) { toast(e.message, true); b.disabled = false; b.textContent = '🤖 AI로 채점'; }
  };
  $('#saveRv', o).onclick = async () => { if (await o.rvFlush()) toast('저장했습니다.'); };
  const ACT_MSG = { tReopenWs: '이 학생의 활동지 제출을 해제할까요?\n학생이 다시 수정하고 다시 제출할 수 있어요. (교사 화면에서 "1차시 활동지 작성 열기"가 켜져 있어야 학생이 수정할 수 있어요.)', tResetQuiz: '이해도 평가를 초기화하면 이 학생은 새 문항으로 다시 응시합니다(기존 기록은 이력으로 보관). 진행할까요?', tForceSubmit: '현재까지의 답으로 제출 처리할까요?', tResetPin: '학생 비밀번호를 초기화할까요? 학생이 다음 로그인 때 입력하는 번호가 새 비밀번호가 됩니다.' };
  $$('[data-act]', o).forEach(b => b.onclick = async () => {
    const a = b.dataset.act;
    let min = 5;
    if (a === 'tAddTime') {
      min = Math.round(Number($('#addMin', o).value));
      if (!(min >= 1 && min <= 60)) return toast('추가 시간은 1~60분 사이로 입력하세요.', true);
    }
    if (b.dataset.reopen && !await confirmBox(`이미 제출한 학생에게 ${min}분을 더 줄까요?\n답안은 그대로 남고 '응시 중'으로 바뀌어요. 학생이 다시 접속해 이어서 풀고 다시 제출하면 새로 채점돼요. (2차시 평가가 닫혀 있어도 이 학생은 이어서 풀 수 있어요.)`)) return;
    if (ACT_MSG[a] && !await confirmBox(ACT_MSG[a])) return;
    try { await call(a, { id, minutes: min }); toast('처리했습니다.'); openDetail(id); } catch (e) { toast(e.message, true); }
  });
  $$('[data-ex]', o).forEach(cb => cb.onchange = async () => {
    try { await call('tExcuse', { id, index: +cb.dataset.ex, excused: cb.checked, note: cb.checked ? '교사 인정' : '' }); openDetail(id); } catch (e) { toast(e.message, true); }
  });
  $$('[data-ov]', o).forEach(sel => sel.onchange = async () => {
    const v = sel.value === '' ? null : sel.value === '1';
    try { await call('tOverride', { id, qid: sel.dataset.ov, value: v }); openDetail(id); } catch (e) { toast(e.message, true); }
  });
}
/* 미제출·미응시·미접속 학생의 상태를 교사가 직접 고치거나, 전학 등으로 빈 번호(궐번)를 명단에서 뺀다.
 * st = 현재 상태(없으면 한 번도 접속하지 않은 학번), done(gone) = 끝난 뒤 호출 */
function editStatus(id, st, done = () => loadTeacher()) {
  const opt = (v, t, cur) => `<option value="${v}" ${v === cur ? 'selected' : ''}>${t}</option>`;
  const ws0 = st && st.wsSubmitted ? 'y' : 'n', q0 = st ? st.quizStatus : 'none';
  const o = modal(`<h2>학번 ${esc(id)} 상태 수정</h2>
    ${st ? `<div class="grid2" style="text-align:left">
      <div><label class="f">활동지</label><select id="esWs">${opt('n', '미제출', ws0)}${opt('y', '제출', ws0)}</select></div>
      <div><label class="f">이해도 평가</label><select id="esQ">${opt('none', '미응시', q0)}${q0 === 'inprogress' ? opt('inprogress', '응시 중', q0) : ''}${opt('submitted', '제출(응시함)', q0)}</select></div></div>`
    : '<p class="muted">아직 한 번도 접속하지 않은 학번입니다. 등록하면 점수표에 나타나 제출 상태와 점수를 입력할 수 있어요.</p>'}
    <div class="row" style="justify-content:center;margin-top:16px"><button class="danger" id="esDel">🗑 궐번(전학)으로 삭제</button><button id="esNo" style="margin-left:auto">취소</button><button class="pri" id="esOk">${st ? '저장' : '학생 등록'}</button></div>`);
  const run = async (steps, msg, gone) => {
    $$('button', o).forEach(b => b.disabled = true);
    try { for (const [a, p] of steps) await call(a, { id, ...p }); toast(msg); } catch (e) { toast(gfErr(e), true); }
    o.remove(); done(gone);
  };
  $('#esNo', o).onclick = () => o.remove();
  $('#esDel', o).onclick = async () => {
    if (await confirmBox(`학번 ${id}을(를) 궐번으로 삭제할까요?\n학생 목록, 통계, 점수표에서 빠지고 이 학번으로 로그인할 수 없어요.\n작성한 내용은 구글 시트에 남으며, '빠진 학생 모아 보기'의 삭제한 학번에서 되돌릴 수 있어요.`, '삭제')) run([['tExclude', { on: true }]], `${id}을(를) 명단에서 삭제했습니다.`, true);
  };
  $('#esOk', o).onclick = async () => {
    if (!st) return run([['tAddStudent']], `${id} 학생을 등록했습니다.`);
    const ws = $('#esWs', o).value, qz = $('#esQ', o).value, steps = [], warn = [];
    if (ws === 'n' && ws0 === 'y' && qz !== 'none') return toast('이해도 평가를 시작한 학생은 활동지를 미제출로 바꿀 수 없어요. 이해도 평가도 미응시로 바꿔 주세요.', true);
    if (qz !== q0) {
      if (qz === 'none') { steps.push(['tResetQuiz']); warn.push('이해도 평가 답안과 이탈 기록이 초기화됩니다(기존 기록은 이력으로 보관).'); }
      else if (q0 === 'inprogress') { steps.push(['tForceSubmit']); warn.push('지금까지 쓴 답으로 이해도 평가를 제출 처리합니다.'); }
      else { steps.push(['tMarkQuiz']); warn.push('이해도 답안이 비어 있어 1~3번 기준은 최하점입니다. 채점 화면에서 문항을 정답 처리하거나 재검 점수를 고르세요.'); }
    }
    if (ws !== ws0) {
      steps.push([ws === 'y' ? 'tMarkWs' : 'tReopenWs']);
      if (ws === 'y') warn.push(st.score.wsEmpty ? `활동지 내용이 비어 있습니다. 제출 처리하면 기본 점수 ${T.data.baseScore}점 대신 기준별 최하점의 합으로 계산되니 재검 점수를 확인하세요.` : '보고서 작성 및 발표 가채점이 제출 기준(15점, 빈 항목이 있으면 급간별 차감)으로 바뀌고, 학생은 활동지를 더 수정할 수 없어요.');
      else warn.push('학생이 활동지를 다시 수정하고 제출할 수 있게 됩니다.');
    }
    if (!steps.length) return o.remove();
    if (await confirmBox(`학번 ${id}의 상태를 바꿀까요?\n\n${warn.map(w => '· ' + w).join('\n')}`)) run(steps, '상태를 수정했습니다.');
  };
}
function quizReview(q, i, d) {
  const a = (d.answers || {})[q.id], res = ((d.quiz || {}).results || {})[q.id], ov = ((d.quiz || {}).overrides || {})[q.id];
  const submitted = (d.quiz || {}).status === 'submitted';
  const final = d.score.quizOk[q.id], ai = (((d.quiz || {}).ai || {}).results || {})[q.id];
  const useAi = ai && T.data.settings.aiGrade !== false, mark = r => r && r.ok ? '<span class="ok-t">정답</span>' : '<span class="bad-t">오답</span>';
  const picked = a !== null && a !== undefined && a !== '' ? Number(a) : -1;
  let body = '';
  if (q.type === 'mc') body = q.options.map((op, k) => `<div>${k === q.key ? '✅' : (picked === k ? '❌' : '▫️')} ${k + 1}) ${esc(op)} ${picked === k ? '<b>← 학생 선택</b>' : ''}</div>`).join('');
  if (q.type === 'match') body = q.items.map((t, k) => `<div class="ans" style="margin:4px 0">${esc(t)}<br>→ 학생: <b class="${(a || [])[k] === q.key[k] ? 'ok-t' : 'bad-t'}">${esc((a || [])[k] || '미선택')}</b> / 정답: ${esc(q.key[k])}</div>`).join('');
  if (q.type === 'order') body = q.items.map((t, k) => ({ t, k, r: Number((a || [])[k]) || 99 })).sort((x, y) => x.r - y.r).map(x => `<div>${x.r === 99 ? '-' : x.r}번째 · ${esc(x.t)} <span class="muted">(연도 ${esc(q.key[x.k])})</span></div>`).join('');
  if (q.type === 'keyword') body = `<div class="ans">${esc(a || '(무응답)')}</div>`;
  if (q.type === 'essay') body = (q.parts || []).map((pt, k) => `<div style="margin:6px 0 2px"><b>${esc(pt.label)}</b></div><div class="ans">${esc((Array.isArray(a) && a[k]) || '(무응답)')}</div>`).join('');
  return `<div class="q" style="margin-top:8px"><div class="qn">${i + 1}. <span class="pill">${EL_NAME[q.el]}</span> <span class="pill">${{ mc: '객관식', match: '원리-기술 연결', order: '순서 배열', keyword: '서술형(핵심어 자동채점)', essay: '서술형' }[q.type]}</span> ${esc(q.prompt)}</div>
    ${body}
    ${submitted ? `${ai ? `<div style="margin-top:8px">🤖 AI 채점: ${mark(ai)} ${ai.check ? '<span class="pill warn">교사 확인 권장</span>' : ''} ${esc(ai.detail)}</div>` : ''}
      <div class="row" style="margin-top:8px"><span class="${useAi ? 'muted' : ''}">핵심어 채점${useAi ? '(참고용)' : ''}: ${mark(res)}</span> ${res && res.detail ? `<span class="muted">${esc(res.detail)}</span>` : ''}
      <span style="margin-left:auto">교사 판정
      <select data-ov="${q.id}" style="width:auto"><option value="" ${ov == null ? 'selected' : ''}>자동채점 따름</option><option value="1" ${ov === true ? 'selected' : ''}>정답 처리</option><option value="0" ${ov === false ? 'selected' : ''}>오답 처리</option></select>
      → ${final ? '<span class="ok-t">정답</span>' : '<span class="bad-t">오답</span>'}</span></div>` : ''}</div>`;
}

/* ───────── 탐구 보고서: 미리보기 · PDF 내려받기 · 인쇄 ───────── */
const FIELD_FULL = { cv: '컴퓨터 비전', nlp: '자연어 처리', speech: '음성 인식' };
const PDF_LIBS = [
  'https://cdn.jsdelivr.net/npm/html2canvas@1.4.1/dist/html2canvas.min.js',
  'https://cdn.jsdelivr.net/npm/jspdf@2.5.1/dist/jspdf.umd.min.js'
];
/* 보고서 실험 비교표: 두 그림에 저장된 실험 목록 + 그림 자체의 결과 + 실습 과정 칸의 [실험] 기록을 모두 모음 */
function procRuns(text) {
  const re = /\[실험\]\s*(.+?)\s*데이터\s*\/\s*은닉층\s*(\d+)개\s*×\s*뉴런\s*(\d+)개,\s*활성화\s*(\S+),\s*학습률\s*([\d.]+),\s*(\d+)에포크\s*→\s*테스트 정확도\s*([\d.]+)%,\s*손실\s*([\d.]+)/g;
  const out = []; let m;
  while ((m = re.exec(String(text || '')))) out.push({ dataset: m[1], noise: null, layers: +m[2], neurons: +m[3], act: m[4], lr: +m[5], epoch: +m[6], trainAcc: null, testAcc: +m[7], testLoss: +m[8] });
  return out;
}
function runsTableHtml(figs, w) {
  const fl = (figs || []).filter(f => f && f.src !== 'upload');
  const all = mergeRuns(...fl.map(f => f.runs || []), fl.map(f => f.meta), procRuns(((w || {}).practice || {}).process));
  // 실습 과정 칸에서 읽은 기록은 잡음·훈련 정확도가 없으니, 같은 실험이 그림 쪽에 있으면 그쪽만 남김
  const runs = all.filter((r, i) => r.trainAcc != null || !all.some((x, j) => j !== i && x.trainAcc != null && runKey(x) === runKey(r)));
  if (runs.length < 2) return '';
  const t = v => esc(v == null || v === '' ? '-' : v), pct = v => v == null || v === '' ? '-' : esc(v) + '%';
  return `<div class="box"><div class="t">📊 실험 비교표 (설정을 바꿔 가며 학습한 결과)</div>
    <table class="score rp-runs"><thead><tr><th>#</th><th>데이터</th><th>잡음</th><th>은닉층×뉴런</th><th>활성화</th><th>학습률</th><th>에포크</th><th>훈련 정확도</th><th>테스트 정확도</th><th>테스트 손실</th></tr></thead><tbody>
    ${runs.map((r, i) => `<tr><td>${i + 1}</td><td>${t(r.dataset)}</td><td>${t(r.noise)}</td><td>${t(r.layers)}×${t(r.neurons)}</td><td>${t(r.act)}</td><td>${t(r.lr)}</td><td>${t(r.epoch)}</td><td>${pct(r.trainAcc)}</td><td><b>${pct(r.testAcc)}</b></td><td>${t(r.testLoss)}</td></tr>`).join('')}
    </tbody></table></div>`;
}
function reportHtml(w, figs, id) {
  const keep = S.ws; S.ws = w; PRINT = true;
  let body;
  try { body = worksheetHtml(true); } finally { PRINT = false; S.ws = keep; }
  body = body.replace('<div id="figPanel"></div>', figPanelHtml(figs, true) + '</div>' + runsTableHtml(figs, w) + '<div>');
  return `<div class="rp-title">
      <div class="rp-kicker">딥러닝 탐구 보고서 · ${esc(FIELD_FULL[w.field] || '')}</div>
      <h1>${esc(w.topic || '(탐구 주제 미입력)')}</h1>
      <div class="rp-meta">학번 ${esc(id)} · 작성일 ${new Date().toLocaleDateString('ko-KR')}</div></div>${body}`;
}
function openReport(w, figs, id) {
  $$('.rptov').forEach(x => x.remove());
  const ov = document.createElement('div'); ov.className = 'rptov';
  ov.innerHTML = `<div class="rpt-bar"><b>📄 보고서 미리보기</b><span class="muted" id="rptMsg">내용을 확인한 뒤 PDF로 내려받으세요.</span>
      <button class="pri" id="rptPdf" style="margin-left:auto">📥 PDF 내려받기</button><button id="rptPrint">🖨 인쇄</button><button id="rptClose">닫기 ✕</button></div>
    <div class="rpt-scroll"><div class="paper" data-ro="1">${reportHtml(w, figs, id)}</div></div>`;
  document.body.appendChild(ov);
  { const keep = S.ws; S.ws = w; try { const pp = $('.paper', ov); drawVenn(pp); drawTimeline(pp); } finally { S.ws = keep; } }
  $('#rptClose', ov).onclick = () => ov.remove();
  $('#rptPrint', ov).onclick = () => {
    document.body.classList.add('printing');
    const done = () => { document.body.classList.remove('printing'); window.removeEventListener('afterprint', done); };
    window.addEventListener('afterprint', done); window.print(); setTimeout(done, 1500);
  };
  $('#rptPdf', ov).onclick = async () => {
    const btn = $('#rptPdf', ov), msg = $('#rptMsg', ov);
    btn.disabled = true; btn.textContent = 'PDF 만드는 중…';
    try { await makePdf($('.paper', ov), `딥러닝보고서_${id}.pdf`, n => { msg.textContent = `페이지를 그리는 중… (${n})`; }); msg.textContent = 'PDF를 내려받았어요. 다운로드 폴더를 확인하세요.'; }
    catch (e) { console.error(e); msg.textContent = 'PDF 도구를 불러오지 못했어요. [🖨 인쇄]를 누르고 대상을 "PDF로 저장"으로 고르세요.'; toast('PDF를 만들지 못했어요. 인쇄 → PDF로 저장을 이용하세요.', true); }
    btn.disabled = false; btn.textContent = '📥 PDF 내려받기';
  };
}
function loadScript(src) {
  return new Promise((res, rej) => {
    if ([...document.scripts].some(x => x.src === src && x.dataset.ok)) return res();
    const sc = document.createElement('script'); sc.src = src;
    sc.onload = () => { sc.dataset.ok = 1; res(); }; sc.onerror = () => { sc.remove(); rej(new Error('스크립트를 불러오지 못함: ' + src)); };
    document.head.appendChild(sc);
  });
}
async function makePdf(paper, filename, onStep) {
  for (const src of PDF_LIBS) await loadScript(src);
  onStep && onStep('화면을 그리는 중');
  const PW = 210, PH = 297, M = 12;
  const scale = paper.scrollHeight * 2 > 30000 ? 30000 / paper.scrollHeight : 2;
  const cv = await window.html2canvas(paper, { scale, backgroundColor: '#ffffff', logging: false, windowWidth: Math.max(1100, document.documentElement.clientWidth) });
  const pxPerMm = paper.offsetWidth / PW;                 // 화면 px → mm (종이 폭 = A4 폭)
  const top0 = paper.getBoundingClientRect().top;
  // 페이지를 나눠도 되는 위치(상자·문단·표 줄의 아래 끝)
  const cuts = [...new Set($$('.rp-title, .card, .box, .grid2, .grid3, .pv, .figthumb, .figgrid, tr, .tlsvg, svg.venn', paper)
    .map(e => Math.round(e.getBoundingClientRect().bottom - top0 + 4)))].sort((a, b) => a - b);
  const total = paper.scrollHeight, firstH = (PH - M) * pxPerMm, nextH = (PH - 2 * M) * pxPerMm;
  const doc = new window.jspdf.jsPDF({ unit: 'mm', format: 'a4', compress: true });
  let start = 0, page = 0;
  while (start < total - 2) {
    const room = page ? nextH : firstH;
    let end = start + room;
    if (end < total) { const ok = cuts.filter(c => c > start + room * 0.35 && c <= end); if (ok.length) end = ok[ok.length - 1]; }
    else end = total;
    const sy = Math.round(start * scale), sh = Math.min(cv.height - sy, Math.round((end - start) * scale));
    if (sh <= 0) break;
    const part = document.createElement('canvas'); part.width = cv.width; part.height = sh;
    const g = part.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, part.width, sh); g.drawImage(cv, 0, sy, cv.width, sh, 0, 0, cv.width, sh);
    if (page) doc.addPage();
    doc.addImage(part.toDataURL('image/jpeg', 0.88), 'JPEG', 0, page ? M : 0, PW, sh / scale / pxPerMm);
    onStep && onStep(`${page + 1}쪽`);
    start = end; page++;
  }
  const n = doc.getNumberOfPages();
  for (let i = 1; i <= n; i++) { doc.setPage(i); doc.setFontSize(9); doc.setTextColor(140); doc.text(`- ${i} / ${n} -`, PW / 2, PH - 5, { align: 'center' }); }
  doc.save(filename);
}

boot();
