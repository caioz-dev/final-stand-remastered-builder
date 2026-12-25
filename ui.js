/* Camada visual: cartões, barras de status e aura verde.
   Os cálculos ficam em calc.js e app.js; aqui só lemos o resultado. */
(function () {
  'use strict';

  const $ = id => document.getElementById(id);
  const root = document.documentElement;
  const STATS = FSCalc.STATS;
  const TEXT = { pt: { pause: 'Pausar', play: 'Animar' }, en: { pause: 'Pause', play: 'Animate' } };
  const BAR = { kiMax: 'var(--ki-color)', kiDmg: 'var(--ki-color)', kiResistance: 'var(--ki-color)', meleeDmg: 'var(--melee-color)', meleeResistance: 'var(--melee-color)' };

  root.classList.add('ui');

  function picker(selectId, titleId) {
    const select = $(selectId), box = $(selectId + '-picker');
    let signature = '';
    box.setAttribute('role', 'radiogroup');
    box.setAttribute('aria-labelledby', titleId);
    box.addEventListener('change', e => {
      e.stopPropagation();
      select.value = e.target.value;
      select.dispatchEvent(new Event('change', { bubbles: true }));
    });
    return function sync() {
      const options = [...select.options].filter(o => o.value);
      const next = options.map(o => o.value + o.textContent).join('|');
      if (next !== signature) {
        signature = next;
        box.textContent = '';
        for (const o of options) {
          const label = document.createElement('label');
          label.className = 'chip';
          const input = document.createElement('input');
          input.type = 'radio';
          input.name = selectId + '-choice';
          input.value = o.value;
          const face = document.createElement('span');
          face.appendChild(document.createTextNode(o.textContent));
          label.append(input, face);
          box.appendChild(label);
        }
      }
      box.querySelectorAll('input').forEach(i => { i.checked = i.value === select.value; });
    };
  }
  const syncRace = picker('race', 'card1Title');
  const syncSubrace = picker('subrace', 'subraceCardTitle');
  const syncTransform = picker('transform', 'transformCardTitle');

  /* ---------- Menu das etapas ---------- */
  const nav = $('steps');
  const steps = [...document.querySelectorAll('.card')].map((card, i) => {
    if (!card.id) card.id = 'step-' + i;
    const link = document.createElement('a');
    link.href = '#' + card.id;
    nav.appendChild(link);
    return { card, link };
  });
  function markStep() {
    const open = steps.filter(s => !s.card.classList.contains('hidden'));
    const end = scrollY + innerHeight >= root.scrollHeight - 4;
    const now = end ? open[open.length - 1] : open.filter(s => s.card.getBoundingClientRect().top < innerHeight * .4).pop() || open[0];
    steps.forEach(s => {
      s.link.classList.toggle('now', s === now);
      if (s === now) s.link.setAttribute('aria-current', 'step'); else s.link.removeAttribute('aria-current');
    });
  }
  function syncSteps() {
    nav.setAttribute('aria-label', root.lang === 'en' ? 'Steps' : 'Etapas');
    steps.forEach(s => {
      s.link.textContent = s.card.querySelector('.card-title').textContent;
      s.link.hidden = s.card.classList.contains('hidden');
      s.link.style.display = s.link.hidden ? 'none' : '';
    });
    markStep();
  }
  addEventListener('scroll', markStep, { passive: true });

  const meter = $('meter');
  for (let i = 0; i < 12; i++) meter.appendChild(document.createElement('i'));

  /* ---------- Aura verde nas laterais da janela (WebGL2) ---------- */
  const FRAG = `#version 300 es
  precision highp float;
  uniform vec2 uSize; uniform float uRoom, uSide, uTime, uHeat, uBurst, uPx;
  out vec4 o;
  float h(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
  float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
    return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
  void main(){
    vec2 p = gl_FragCoord.xy/uPx;
    float side = uSide;
    float d = side > 0. ? p.x : uSize.x - p.x;         // distância até a borda da janela
    float room = uRoom;
    float t = uTime*(1. + uHeat*.8 + uBurst);
    float y = (p.y - d*1.9)/100.;                      // línguas inclinadas para cima
    float a = n(vec2(y*1.15 - t*1.1, side*7. + d*.004));
    float b = n(vec2(y*2.7 - t*1.9, side*13. + d*.008));
    float ridge = (1.-abs(2.*a-1.))*.7 + (1.-abs(2.*b-1.))*.3;
    float reach = min(room*.8, 70. + 150.*uHeat + 70.*uBurst);
    float f = (reach*(.12 + pow(ridge,1.7)) - d)/reach;
    float w = max(fwidth(f), 1e-3);
    float outer = smoothstep(-w,w,f), mid = smoothstep(-w,w,f-.24), core = smoothstep(-w,w,f-.5);
    float rim = outer*(1.-smoothstep(w*1.2,w*3.,f));
    float glow = exp(-max(-f,0.)*3.2)*.16;
    vec3 g = vec3(0.,.902,.463);
    float al = max(glow, outer*.2 + mid*.2 + core*.26 + rim*.55);
    vec3 c = mix(g, vec3(.75,1.,.87), core*.45 + rim*.25);
    o = vec4(c*al, al)*(1.-smoothstep(uSize.x*.7, uSize.x, d));
  }`;
  // Uma faixa de cada lado: atrás da janela a aura não aparece, então não é desenhada
  const auras = [...document.querySelectorAll('.aura')].map((canvas, i) => {
    const aura = { canvas, side: i ? 1 : -1, gl: canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false }), u: {}, ok: false };
    aura.ok = initGL(aura);
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); aura.ok = false; });
    canvas.addEventListener('webglcontextrestored', () => { aura.ok = initGL(aura); resize(); });
    return aura;
  });
  function initGL({ gl, u, side }) {
    if (!gl) return false;
    const sh = (type, src) => { const x = gl.createShader(type); gl.shaderSource(x, src); gl.compileShader(x); return x; };
    const prog = gl.createProgram();
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, '#version 300 es\nvoid main(){ vec2 p = vec2((gl_VertexID<<1)&2, gl_VertexID&2); gl_Position = vec4(p*2.-1.,0,1); }'));
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { console.warn(gl.getProgramInfoLog(prog)); return false; }
    gl.useProgram(prog);
    ['uSize', 'uRoom', 'uSide', 'uTime', 'uHeat', 'uBurst', 'uPx'].forEach(k => { u[k] = gl.getUniformLocation(prog, k); });
    gl.uniform1f(u.uSide, side);
    return true;
  }

  let motion = true;
  try { motion = localStorage.getItem('fsAnim') !== 'off'; } catch (e) { /* sem armazenamento */ }
  let shown = true, frame = 0, last = 0, time = 5, heat = .1, heatTo = .1, burst = 0, lastForm = 'none';

  function resize() {
    shown = innerWidth > 760;
    if (!shown) return;
    const scale = Math.min(devicePixelRatio || 1, 1.5) * .75, h = innerHeight;
    const win = document.querySelector('.stats-window').getBoundingClientRect();
    const room = win.left, w = Math.ceil(Math.min(room, 340));
    auras.forEach(({ canvas, gl, u, side, ok }) => {
      if (!ok || w < 1) return;
      canvas.style.width = w + 'px';
      canvas.style.left = (side > 0 ? win.right : win.left - w) + 'px';
      canvas.width = Math.round(w * scale);
      canvas.height = Math.round(h * scale);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(u.uSize, w, h);
      gl.uniform1f(u.uRoom, room);
      gl.uniform1f(u.uPx, scale);
    });
    last = 0;
    wake();
  }
  function tick(now) {
    frame = 0;
    if (!shown) return;
    if (motion && !document.hidden) wake();
    const gap = now - last;
    if (motion && gap < 31) return;      // 30 quadros por segundo bastam para a aura
    last = now;
    const dt = Math.min(gap / 1000, .05);
    if (motion) {
      time += dt;
      heat += (heatTo - heat) * Math.min(1, dt * 4);
      burst *= Math.exp(-dt * 2.6);
    } else { heat = heatTo; burst = 0; }
    auras.forEach(({ gl, u, ok }) => {
      if (!ok) return;
      gl.uniform1f(u.uTime, time);
      gl.uniform1f(u.uHeat, heat);
      gl.uniform1f(u.uBurst, burst);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    });
  }
  function wake() { if (!frame) frame = requestAnimationFrame(tick); }

  $('motionToggle').addEventListener('click', () => {
    motion = !motion;
    try { localStorage.setItem('fsAnim', motion ? 'on' : 'off'); } catch (e) { /* sem armazenamento */ }
  });
  document.addEventListener('visibilitychange', wake);
  addEventListener('resize', resize);

  /* ---------- Sincronizar com a calculadora ---------- */
  function sync() {
    syncRace(); syncSubrace(); syncTransform();
    root.classList.toggle('still', !motion);
    $('motionToggle').textContent = TEXT[root.lang === 'en' ? 'en' : 'pt'][motion ? 'pause' : 'play'];

    const values = STATS.map(k => parseInt($('final-' + k).textContent, 10) || 0);
    const top = Math.max(10, ...values);
    STATS.forEach((k, i) => {
      const row = $('points-' + k).parentElement;
      row.style.setProperty('--v', values[i] / top);
      row.style.setProperty('--bar', BAR[k] || 'var(--accent)');
    });
    heatTo = Math.min(1, .08 + Math.log1p(values.reduce((a, b) => a + b, 0)) / Math.log1p(5000) * .92);

    [...meter.children].forEach((el, i) => el.classList.toggle('on', values.some(v => v > 0) && i < Math.round(heatTo * 12)));
    syncSteps();

    const form = $('transform').value;
    if (form !== lastForm && form !== 'none') burst = 1;
    lastForm = form;

    const level = $('level');
    level.style.setProperty('--p', (level.value - level.min) / (level.max - level.min) * 100 + '%');

    // O + de todas as linhas apaga junto quando os pontos acabam
    const used = STATS.reduce((a, k) => a + (parseInt($('points-' + k).value, 10) || 0), 0);
    const spent = used >= FSCalc.getTotalPoints($('race').value, parseInt(level.value, 10) || 1);
    document.querySelectorAll('.stat-input-row .btn:last-of-type').forEach(b => { b.disabled = spent; });
    wake();
  }
  ['input', 'change', 'click'].forEach(type => document.addEventListener(type, e => {
    // Nos cartões, o select só muda no change; sincronizar antes desfaria o clique
    if (e.target.closest && e.target.closest('.picker')) return;
    sync();
  }));

  // Segurar + ou − repete o clique
  let hold = 0;
  const release = () => { clearTimeout(hold); hold = 0; };
  document.addEventListener('pointerdown', e => {
    const btn = e.target.closest && e.target.closest('.stat-input-row .btn');
    if (!btn || e.button) return;
    release();
    const repeat = () => { if (btn.disabled || !btn.isConnected) return; btn.click(); hold = setTimeout(repeat, 45); };
    hold = setTimeout(repeat, 420);
  });
  ['pointerup', 'pointercancel', 'blur'].forEach(t => addEventListener(t, release));

  sync();
  resize();
})();
