/* lab.js — 브라우저 딥러닝 실험실(작은 신경망 놀이터)
 * 2차원 점 데이터를 분류하는 다층 신경망을 브라우저에서 직접 학습시키고
 * 정확도·손실값의 변화를 관찰한다. 외부 라이브러리 없음. */
(function () {
  'use strict';
  const C1 = '#257de0', C0 = '#f47230';
  const DATASETS = { circle: '원 안/밖', xor: 'XOR(사분면)', gauss: '두 무리', spiral: '나선' };

  function randn() { let u = 0, v = 0; while (!u) u = Math.random(); while (!v) v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
  function makeData(kind, n, noise) {
    const pts = [];
    for (let i = 0; i < n; i++) {
      let x, y, c;
      if (kind === 'circle') {
        c = i % 2; const r = c ? Math.random() * 0.45 : 0.65 + Math.random() * 0.3, a = Math.random() * Math.PI * 2;
        x = r * Math.cos(a); y = r * Math.sin(a);
      } else if (kind === 'xor') {
        x = Math.random() * 2 - 1; y = Math.random() * 2 - 1;
        x += x > 0 ? 0.05 : -0.05; y += y > 0 ? 0.05 : -0.05; c = x * y > 0 ? 1 : 0;
      } else if (kind === 'gauss') {
        c = i % 2; const m = c ? 0.4 : -0.4; x = m + randn() * 0.22; y = m + randn() * 0.22;
      } else {
        c = i % 2; const t = (i / n) * 1.0 * 3 + 0.25, r = t / 3.4, a = t * 2.1 + (c ? Math.PI : 0);
        x = r * Math.cos(a); y = r * Math.sin(a);
      }
      x += randn() * noise; y += randn() * noise;
      pts.push({ x: Math.max(-1, Math.min(1, x)), y: Math.max(-1, Math.min(1, y)), c });
    }
    for (let i = pts.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [pts[i], pts[j]] = [pts[j], pts[i]]; }
    const cut = Math.round(n * 0.7);
    return { train: pts.slice(0, cut), test: pts.slice(cut) };
  }

  /* ── 신경망 ── */
  function makeNet(sizes, act) {
    const W = [], b = [];
    for (let l = 1; l < sizes.length; l++) {
      const s = Math.sqrt(1 / sizes[l - 1]);
      W.push(Array.from({ length: sizes[l] }, () => Array.from({ length: sizes[l - 1] }, () => randn() * s)));
      b.push(new Array(sizes[l]).fill(0));
    }
    return { sizes, W, b, act };
  }
  const A = {
    tanh: { f: Math.tanh, d: (y) => 1 - y * y },
    relu: { f: (z) => z > 0 ? z : 0.01 * z, d: (y) => y > 0 ? 1 : 0.01 }
  };
  function forward(net, x) {
    const acts = [x];
    for (let l = 0; l < net.W.length; l++) {
      const prev = acts[l], out = [], last = l === net.W.length - 1;
      for (let j = 0; j < net.W[l].length; j++) {
        let z = net.b[l][j]; const w = net.W[l][j];
        for (let k = 0; k < prev.length; k++) z += w[k] * prev[k];
        out.push(last ? 1 / (1 + Math.exp(-z)) : A[net.act].f(z));
      }
      acts.push(out);
    }
    return acts;
  }
  function predict(net, x, y) { const a = forward(net, [x, y]); return a[a.length - 1][0]; }
  function trainEpoch(net, data, lr) {
    const gW = net.W.map(m => m.map(r => r.map(() => 0))), gb = net.b.map(r => r.map(() => 0));
    for (const p of data) {
      const acts = forward(net, [p.x, p.y]);
      let delta = [acts[acts.length - 1][0] - p.c]; // 시그모이드 + 교차 엔트로피
      for (let l = net.W.length - 1; l >= 0; l--) {
        const prev = acts[l];
        for (let j = 0; j < delta.length; j++) {
          gb[l][j] += delta[j];
          for (let k = 0; k < prev.length; k++) gW[l][j][k] += delta[j] * prev[k];
        }
        if (l > 0) {
          const nd = new Array(prev.length).fill(0);
          for (let k = 0; k < prev.length; k++) {
            let s = 0; for (let j = 0; j < delta.length; j++) s += net.W[l][j][k] * delta[j];
            nd[k] = s * A[net.act].d(prev[k]);
          }
          delta = nd;
        }
      }
    }
    const n = data.length;
    for (let l = 0; l < net.W.length; l++) for (let j = 0; j < net.W[l].length; j++) {
      net.b[l][j] -= lr * gb[l][j] / n;
      for (let k = 0; k < net.W[l][j].length; k++) net.W[l][j][k] -= lr * gW[l][j][k] / n;
    }
  }
  function evaluate(net, data) {
    let loss = 0, ok = 0;
    for (const p of data) {
      const q = Math.min(1 - 1e-7, Math.max(1e-7, predict(net, p.x, p.y)));
      loss += -(p.c * Math.log(q) + (1 - p.c) * Math.log(1 - q));
      if ((q >= 0.5 ? 1 : 0) === p.c) ok++;
    }
    return { loss: loss / data.length, acc: (ok / data.length) * 100 };
  }

  /* ── 화면 ── */
  function mount(el, onRecord, onSaveRuns) {
    el.innerHTML = `
    <div class="lab">
      <div class="row" style="margin-bottom:6px"><b>🧪 브라우저 딥러닝 실험실</b><span class="muted">점의 색(파랑/주황)을 구분하는 신경망을 직접 학습시켜 보세요. 설정을 바꾸며 정확도·손실값이 어떻게 달라지는지 관찰합니다.</span></div>
      <div class="cols">
        <div>
          <label class="f">데이터 모양</label>
          <select data-k="ds">${Object.entries(DATASETS).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select>
          <label class="f">잡음 <span data-v="noise"></span></label><input type="range" data-k="noise" min="0" max="0.3" step="0.05" value="0.05">
          <label class="f">은닉층 수</label><select data-k="layers"><option value="1">1개</option><option value="2" selected>2개</option><option value="3">3개</option></select>
          <label class="f">층마다 뉴런 수 <span data-v="neurons"></span></label><input type="range" data-k="neurons" min="1" max="12" step="1" value="6">
          <label class="f">활성화 함수</label><select data-k="act"><option value="tanh">tanh</option><option value="relu">ReLU</option></select>
          <label class="f">학습률</label><select data-k="lr"><option>0.01</option><option>0.03</option><option>0.1</option><option selected>0.3</option><option>1</option><option>3</option></select>
          <label class="f">학습 횟수(에포크)</label><select data-k="ep"><option>100</option><option selected>300</option><option>1000</option></select>
          <div class="row" style="margin-top:10px"><button class="pri" data-a="run">▶ 학습 시작</button><button data-a="stop">■ 멈춤</button><button data-a="reset">↺ 새 데이터</button></div>
        </div>
        <div>
          <canvas data-c="field" width="300" height="300"></canvas>
          <div class="legend"><span><i style="background:${C1}"></i>파랑 클래스</span><span><i style="background:${C0}"></i>주황 클래스</span><span>● 훈련 ○ 테스트</span></div>
        </div>
        <div>
          <canvas data-c="loss" width="300" height="170"></canvas>
          <div class="legend"><span><i style="background:${C1}"></i>훈련 손실</span><span><i style="background:${C0}"></i>테스트 손실</span></div>
          <div class="stat">
            <div>에포크<b data-s="ep">0</b></div><div>훈련 정확도<b data-s="tra">-</b></div>
            <div>테스트 정확도<b data-s="tea">-</b></div><div>테스트 손실값<b data-s="tel">-</b></div>
          </div>
          <button data-a="rec" style="width:100%;margin-top:8px" disabled>📋 이 결과를 활동지·보고서 그림에 기록</button>
        </div>
      </div>
      <div data-runs style="margin-top:12px"></div>
    </div>`;
    const $ = s => el.querySelector(s);
    const ctrl = k => $(`[data-k="${k}"]`);
    let data, net, hist = [], epoch = 0, running = false, raf = 0, last = null;
    const cfg = () => ({ ds: ctrl('ds').value, noise: +ctrl('noise').value, layers: +ctrl('layers').value, neurons: +ctrl('neurons').value, act: ctrl('act').value, lr: +ctrl('lr').value, ep: +ctrl('ep').value });
    const showVals = () => { $('[data-v="noise"]').textContent = ctrl('noise').value; $('[data-v="neurons"]').textContent = ctrl('neurons').value; };

    function newData() { const c = cfg(); data = makeData(c.ds, 200, c.noise); newNet(); }
    function newNet() {
      const c = cfg(), sizes = [2]; for (let i = 0; i < c.layers; i++) sizes.push(c.neurons); sizes.push(1);
      net = makeNet(sizes, c.act); hist = []; epoch = 0; last = null; $('[data-a="rec"]').disabled = true; draw(); stats();
    }
    function stats() {
      if (!last) { ['tra', 'tea', 'tel'].forEach(k => $(`[data-s="${k}"]`).textContent = '-'); $('[data-s="ep"]').textContent = epoch; return; }
      $('[data-s="ep"]').textContent = epoch;
      $('[data-s="tra"]').textContent = last.tr.acc.toFixed(1) + '%';
      $('[data-s="tea"]').textContent = last.te.acc.toFixed(1) + '%';
      $('[data-s="tel"]').textContent = last.te.loss.toFixed(3);
    }
    function draw() {
      const cv = $('[data-c="field"]'), g = cv.getContext('2d'), N = 50, cs = cv.width / N;
      for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
        const x = (i + 0.5) / N * 2 - 1, y = 1 - (j + 0.5) / N * 2, p = predict(net, x, y), t = Math.abs(p - 0.5) * 2;
        g.fillStyle = p >= 0.5 ? `rgba(37,125,224,${0.08 + t * 0.32})` : `rgba(244,114,48,${0.08 + t * 0.32})`;
        g.fillRect(i * cs, j * cs, cs + 0.5, cs + 0.5);
      }
      const P = (v) => (v + 1) / 2 * cv.width;
      const dot = (p, test) => {
        g.beginPath(); g.arc(P(p.x), cv.height - P(p.y), 4.5, 0, Math.PI * 2);
        g.lineWidth = 2;
        if (test) { g.fillStyle = '#fff'; g.fill(); g.strokeStyle = p.c ? C1 : C0; g.stroke(); }
        else { g.fillStyle = p.c ? C1 : C0; g.fill(); g.strokeStyle = '#fff'; g.stroke(); }
      };
      data.train.forEach(p => dot(p, false)); data.test.forEach(p => dot(p, true));
      drawLoss();
    }
    function drawLoss() {
      const cv = $('[data-c="loss"]'), g = cv.getContext('2d'), W = cv.width, H = cv.height, L = 34, B = 22, T = 8, R = 8;
      g.clearRect(0, 0, W, H);
      const max = Math.max(0.8, ...hist.map(h => Math.max(h.a, h.b)));
      g.strokeStyle = '#e7e7e7'; g.lineWidth = 1; g.fillStyle = '#5b6474'; g.font = '10px sans-serif';
      for (let k = 0; k <= 4; k++) { const y = T + (H - T - B) * k / 4; g.beginPath(); g.moveTo(L, y); g.lineTo(W - R, y); g.stroke(); g.fillText((max * (1 - k / 4)).toFixed(2), 2, y + 3); }
      g.strokeStyle = '#c2c2c2'; g.beginPath(); g.moveTo(L, H - B); g.lineTo(W - R, H - B); g.stroke();
      const n = Math.max(cfg().ep, hist.length);
      g.fillText('0', L, H - 8); g.fillText(String(n), W - R - 22, H - 8); g.fillText('에포크', W / 2 - 12, H - 8);
      const line = (k, col) => {
        if (hist.length < 2) return;
        g.strokeStyle = col; g.lineWidth = 2; g.lineJoin = 'round'; g.beginPath();
        hist.forEach((h, i) => { const x = L + (W - L - R) * (h.e / n), y = T + (H - T - B) * (1 - h[k] / max); i ? g.lineTo(x, y) : g.moveTo(x, y); });
        g.stroke();
      };
      line('a', C1); line('b', C0);
    }
    function loop() {
      const c = cfg();
      for (let s = 0; s < 5 && epoch < c.ep; s++) { trainEpoch(net, data.train, c.lr); epoch++; }
      const tr = evaluate(net, data.train), te = evaluate(net, data.test);
      last = { tr, te }; hist.push({ e: epoch, a: tr.loss, b: te.loss });
      draw(); stats();
      if (running && epoch < c.ep) raf = requestAnimationFrame(loop);
      else { running = false; $('[data-a="rec"]').disabled = false; addRun(); }
    }
    /* 실험 비교표: 설정을 바꿔 가며 여러 번 학습한 결과를 나란히 비교 */
    const runs = [];
    function snapshot() {
      const c = cfg();
      return { dataset: DATASETS[c.ds], noise: c.noise, layers: c.layers, neurons: c.neurons, act: c.act, lr: c.lr, epoch,
        trainAcc: +last.tr.acc.toFixed(1), testAcc: +last.te.acc.toFixed(1), trainLoss: +last.tr.loss.toFixed(3), testLoss: +last.te.loss.toFixed(3) };
    }
    function snapshotWithFig() { const r = snapshot(); r.fig = makeFig(r); return r; }
    /* 보고서용 그림: 결정 경계 + 손실 그래프 + 설정·결과를 한 장의 JPEG로 (시트 저장 용량 안에 들어가게 압축) */
    function makeFig(r) {
      const W = 720, H = 350, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
      const g = cv.getContext('2d'), F = '"Malgun Gothic","Apple SD Gothic Neo",sans-serif';
      g.fillStyle = '#fff'; g.fillRect(0, 0, W, H);
      g.fillStyle = '#1f2430'; g.font = `700 15px ${F}`;
      g.fillText(`${r.dataset} 데이터(잡음 ${r.noise}) · 은닉층 ${r.layers}개×뉴런 ${r.neurons}개 · ${r.act} · 학습률 ${r.lr} · ${r.epoch}에포크`, 12, 24);
      g.drawImage($('[data-c="field"]'), 12, 40, 270, 270);
      g.strokeStyle = '#d0d4dc'; g.strokeRect(12.5, 40.5, 270, 270);
      g.drawImage($('[data-c="loss"]'), 300, 40, 408, 231);
      g.font = `12px ${F}`; g.fillStyle = '#5b6474';
      g.fillText('결정 경계 (배경색: 예측 · ● 훈련 ○ 테스트)', 12, 332);
      const key = (x, col, t) => { g.fillStyle = col; g.fillRect(x, 279, 12, 12); g.fillStyle = '#5b6474'; g.fillText(t, x + 17, 290); };
      key(310, C1, '훈련 손실'); key(400, C0, '테스트 손실'); g.fillText('(손실 그래프, 가로축: 에포크)', 490, 290);
      g.fillStyle = '#1f2430'; g.font = `700 14px ${F}`;
      g.fillText(`훈련 정확도 ${r.trainAcc}%   테스트 정확도 ${r.testAcc}%   테스트 손실 ${r.testLoss}`, 310, 322);
      for (const q of [0.85, 0.75, 0.65, 0.55, 0.45, 0.35]) { const u = cv.toDataURL('image/jpeg', q); if (u.length <= 44000) return u; }
      return null;
    }
    function addRun() {
      if (!last) return;
      const r = snapshotWithFig(), p = runs[runs.length - 1];
      if (p && JSON.stringify(Object.assign({}, p, { fig: 0 })) === JSON.stringify(Object.assign({}, r, { fig: 0 }))) return;
      runs.push(r); drawRuns();
    }
    const runsTable = () => runs.map(x => Object.assign({}, x, { fig: undefined }));
    function drawRuns() {
      const box = $('[data-runs]'); if (!runs.length) { box.innerHTML = ''; return; }
      const best = Math.max(...runs.map(r => r.testAcc));
      box.innerHTML = `<b>📊 실험 비교표</b> <span class="muted">설정을 하나씩 바꿔 보며 어떤 요인이 결과에 영향을 주는지 찾아보세요. (과적합: 훈련 정확도 ≫ 테스트 정확도)</span>
        <div class="tblwrap" style="margin-top:6px"><table class="score"><thead><tr><th>#</th><th>데이터</th><th>잡음</th><th>은닉층×뉴런</th><th>활성화</th><th>학습률</th><th>에포크</th><th>훈련 정확도</th><th>테스트 정확도</th><th>테스트 손실</th><th></th></tr></thead><tbody>
        ${runs.map((r, i) => `<tr><td>${i + 1}</td><td>${r.dataset}</td><td>${r.noise}</td><td>${r.layers}×${r.neurons}</td><td>${r.act}</td><td>${r.lr}</td><td>${r.epoch}</td>
          <td>${r.trainAcc}%</td><td><b>${r.testAcc}%</b>${r.testAcc === best ? ' 🏆' : ''}${r.trainAcc - r.testAcc >= 10 ? ' <span class="pill warn">과적합?</span>' : ''}</td><td>${r.testLoss}</td>
          <td><button class="sm" data-rec="${i}">기록</button></td></tr>`).join('')}</tbody></table></div>
        ${onSaveRuns ? `<div class="row" style="margin-top:6px"><button class="pri sm" data-a="saveruns">📊 이 비교표를 보고서에 넣기 (${runs.length}개 실험)</button><span class="muted">보고서의 '실험 비교표'에 지금까지 한 실험이 모두 들어가요.</span></div>` : ''}`;
      box.querySelectorAll('[data-rec]').forEach(b => b.onclick = () => onRecord && onRecord(runs[+b.dataset.rec], runsTable()));
      const sb = box.querySelector('[data-a="saveruns"]'); if (sb) sb.onclick = () => onSaveRuns(runsTable(), snapshotWithFig);
    }
    el.addEventListener('input', e => { if (e.target.type === 'range') showVals(); });
    el.addEventListener('change', e => {
      const k = e.target.dataset.k; if (!k) return;
      running = false; cancelAnimationFrame(raf);
      if (k === 'ds' || k === 'noise') newData(); else if (k !== 'lr' && k !== 'ep') newNet();
    });
    $('[data-a="run"]').onclick = () => { if (running) return; if (epoch >= cfg().ep) newNet(); running = true; loop(); };
    $('[data-a="stop"]').onclick = () => { const was = running; running = false; cancelAnimationFrame(raf); if (last) { $('[data-a="rec"]').disabled = false; if (was) addRun(); } };
    $('[data-a="reset"]').onclick = () => { running = false; cancelAnimationFrame(raf); newData(); };
    $('[data-a="rec"]').onclick = () => { if (last && onRecord) onRecord(snapshotWithFig(), runsTable()); };
    showVals(); newData();
  }
  window.Lab = { mount, _test: { makeData, makeNet, trainEpoch, evaluate } };
})();
