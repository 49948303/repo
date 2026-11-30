/*!
 * frost · algoritmika auto answer (CS OLED Edition v4.0)
 * made by frost — https://guns.lol/frostqqq
 *
 * GitHub / DevTools Konsolundan işə sal:
 * Apple Hello Intro -> Açar (az2026) -> CS Minimalist OLED GUI (Main / Credits).
 */
(function () {
  'use strict';

  var NS = '__frost_algo__';
  try {
    if (window[NS] && typeof window[NS].destroy === 'function') window[NS].destroy();
  } catch (e) { /* ignore */ }

  // ───────────────────────── config ─────────────────────────
  const ACCESS_KEY = 'az2026';
  const LINK = 'https://guns.lol/frostqqq';
  const DEFAULT_MODEL = 'gemini-3.6-flash';
  const FALLBACK_MODELS = [
    'gemini-3.5-flash-lite',
    'gemini-3.8-flash',
    'gemini-3.1-flash-lite',
    'gemini-2.5-flash',
    'gemini-2.5-flash-lite'
  ];
  const STORE = 'frost.algo.csoled.v4';
  const SLOTS_STORE = 'frost.algo.slots.v4';
  const HELLO_D = 'M36 222 C78 205 112 120 132 46 C140 16 172 18 162 62 C152 108 128 172 122 208 C120 226 100 222 106 192 C112 160 128 138 152 134 C180 130 196 156 188 184 C184 204 196 216 214 198 C230 184 238 152 258 142 C282 130 296 160 268 176 C248 186 226 192 232 208 C238 224 272 216 294 190 C308 172 320 96 338 48 C346 20 378 22 368 66 C360 110 340 172 342 204 C344 224 368 214 386 190 C400 172 412 96 430 48 C438 20 470 22 460 66 C452 110 432 172 434 204 C436 224 460 214 476 186 C484 170 500 148 522 146 C554 144 564 196 528 208 C500 216 482 186 498 160 C512 140 552 130 596 150';

  const DEFAULTS = {
    key: '',
    model: DEFAULT_MODEL,
    remember: true,
    submit: false,
    autoNext: true,
    autoRetry: true,
    skipSolved: true,
    humanize: true,
    vision: true,
    explain: true,
    customHint: '',
    delay: 1.0,
    maxPerMin: 6,
    cps: 11,
    accent: 'frost',
    rgbBar: true,
    snow: true,
    opacity: 100,
    wmAlpha: 4,
    hudWm: true,
    esp: true,
    sounds: true,
    confetti: true,
    menuKey: 'Insert',
    solveKey: 'F8',
    panicKey: 'End',
    unlockCopy: false,
    scratchpad: '',
    snakeBest: 0,
    frosty: false
  };

  function readCfg() {
    try { return JSON.parse(localStorage.getItem(STORE) || '{}') || {}; }
    catch (e) { return {}; }
  }
  const cfg = Object.assign({}, DEFAULTS, readCfg());

  function saveCfg() {
    try {
      const c = Object.assign({}, cfg);
      if (!c.remember) c.key = '';
      localStorage.setItem(STORE, JSON.stringify(c));
    } catch (e) { /* storage blocked */ }
  }

  const S = {
    auto: false,
    busy: false,
    unlocked: false,
    destroyed: false,
    minimized: false,
    panic: false,
    solved: 0,
    lessonSolved: 0,
    tab: 'main',
    sub: 'solver',
    calls: 0,
    cacheHits: 0,
    abort: false,
    pauseUntil: 0,
    lastCode: '',
    statusLabel: 'HAZIR'
  };
  const REDUCED = (function () {
    try { return matchMedia('(prefers-reduced-motion: reduce)').matches; }
    catch (e) { return false; }
  })();

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const jit = (ms) => (cfg.humanize ? ms * (0.75 + Math.random() * 0.5) : ms);
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  // ───────────────────────── WebAudio micro-SFX ─────────────────────────
  let audioCtx = null;
  function playSfx(kind) {
    if (!cfg.sounds) return;
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      if (!audioCtx) audioCtx = new Ctx();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      const now = audioCtx.currentTime;
      const tone = (freq, dur, vol, delay, type) => {
        const o = audioCtx.createOscillator();
        const g = audioCtx.createGain();
        o.type = type || 'sine';
        o.frequency.setValueAtTime(freq, now + (delay || 0));
        g.gain.setValueAtTime(0.0001, now + (delay || 0));
        g.gain.exponentialRampToValueAtTime(vol, now + (delay || 0) + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0001, now + (delay || 0) + dur);
        o.connect(g);
        g.connect(audioCtx.destination);
        o.start(now + (delay || 0));
        o.stop(now + (delay || 0) + dur + 0.02);
      };
      if (kind === 'tick') tone(740, 0.045, 0.032, 0, 'triangle');
      else if (kind === 'unlock') { tone(523.25, 0.14, 0.06, 0); tone(659.25, 0.16, 0.06, 0.07); tone(783.99, 0.24, 0.07, 0.14); }
      else if (kind === 'ok') { tone(660, 0.11, 0.05, 0); tone(880, 0.16, 0.055, 0.08); }
      else if (kind === 'err') { tone(240, 0.14, 0.045, 0, 'sawtooth'); tone(190, 0.18, 0.04, 0.09, 'sawtooth'); }
    } catch (e) { /* audio blocked */ }
  }

  // ───────────────────────── CS OLED CSS ─────────────────────────
  const CSS = `
:host{all:initial}
*,*::before,*::after{box-sizing:border-box}
h2,h3,p{margin:0}
.r{
  --bg:#000000;
  --rail:#050507;
  --panel:#07070a;
  --inp:#0b0c10;
  --line:#171820;
  --line2:#242632;
  --text:#eef2f7;
  --mute:#828b9c;
  --dim:#4d5463;
  --acc:#5cc8ff;
  --acc2:#e5a93c;
  --acc-dim:rgba(92,200,255,.14);
  --ok:#4be38f;
  --bad:#ff4d6d;
  --warn:#f5b942;
  --think:#a78bfa;
  --wm-a:.035;
  position:fixed;inset:0;pointer-events:none;color:var(--text);
  font:400 12px/1.4 "Inter","Segoe UI Variable Text","Segoe UI",system-ui,-apple-system,sans-serif;
  -webkit-font-smoothing:antialiased;
}
.r :where(button){all:unset;box-sizing:border-box;cursor:pointer;-webkit-tap-highlight-color:transparent}
.r :where(input,select,textarea){font:inherit;color:inherit;background:none;border:0;outline:0;margin:0}
.r button:focus-visible,.r input[type=checkbox]:focus-visible,.rng:focus-visible{outline:1px solid var(--acc);outline-offset:2px}
[hidden]{display:none!important}

/* Apple Hello OLED intro */
.intro{
  position:absolute;inset:0;pointer-events:auto;cursor:pointer;
  display:grid;place-items:center;
  background:radial-gradient(60% 55% at 50% 45%,#090b10 0%,#000000 72%);
  transition:opacity .7s ease,transform .85s cubic-bezier(.4,0,.2,1);
  z-index:20;
}
.intro.out{opacity:0;transform:scale(1.04);pointer-events:none}
.hello{width:min(720px,84vw);height:auto;overflow:visible;margin-top:-4vh}
.hello path{fill:none;stroke-linecap:round;stroke-linejoin:round}
.hs{stroke-width:6.5}
.hgl{stroke-width:14;opacity:.45}
.tip{fill:#ffffff}
.cap{
  position:absolute;left:0;right:0;bottom:10vh;text-align:center;
  font:600 10.5px/1 ui-monospace,SFMono-Regular,Consolas,monospace;
  letter-spacing:.42em;text-transform:uppercase;color:#6c768a;
  opacity:0;transition:opacity 1s ease .4s;
}
.intro.on .cap{opacity:.9}

/* OLED veil + Key Gate */
.veil{
  position:absolute;inset:0;background:rgba(0,0,0,.86);
  backdrop-filter:blur(7px);-webkit-backdrop-filter:blur(7px);
  opacity:0;pointer-events:none;transition:opacity .5s ease;z-index:15;
}
.veil.on{opacity:1;pointer-events:auto}
.stage{position:absolute;inset:0;display:grid;place-items:center;pointer-events:none;z-index:16}

.oled-box{
  background:var(--bg);
  border:1px solid var(--line2);
  box-shadow:0 32px 95px rgba(0,0,0,.96),0 0 0 1px rgba(255,255,255,.025);
}
.oled-box::before{
  content:"";position:absolute;left:0;right:0;top:0;height:2px;
  background:linear-gradient(90deg,var(--acc),var(--acc2));
  z-index:8;
}
.r[data-rgb="1"] .oled-box::before{
  background:linear-gradient(90deg,#ff4d6d,#f5b942,#4be38f,#5cc8ff,#a78bfa,#ff4d6d);
  background-size:200% 100%;
  animation:rgbbar 4.5s linear infinite;
}
@keyframes rgbbar{to{background-position:200% 0}}

.key{
  pointer-events:auto;width:min(350px,92vw);padding:26px 22px 18px;
  border-radius:2px;text-align:center;position:relative;overflow:hidden;
}
.key.drop{animation:drop .8s cubic-bezier(.2,.75,.2,1) both}
.key.leave{animation:leave .4s cubic-bezier(.5,0,.8,.4) forwards}
.key.shake{animation:shake .42s cubic-bezier(.36,.07,.19,.97)}
@keyframes drop{
  0%{transform:translateY(-110vh)}
  64%{transform:translateY(12px)}
  84%{transform:translateY(-4px)}
  100%{transform:none}
}
@keyframes leave{to{transform:translateY(-20px) scale(.96);opacity:0}}
@keyframes shake{
  10%,90%{transform:translateX(-2px)}
  20%,80%{transform:translateX(4px)}
  30%,50%,70%{transform:translateX(-7px)}
  40%,60%{transform:translateX(7px)}
}

.lock{
  width:36px;height:36px;margin:0 auto 10px;display:block;fill:none;
  stroke:var(--acc);stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round;
  transition:stroke .25s;
}
.lock rect{fill:var(--acc-dim)}
.lock circle{fill:currentColor;stroke:none}
.lock .shackle{transform-origin:27px 22px;transition:transform .45s cubic-bezier(.3,1.5,.5,1)}
.key.ok .lock{stroke:var(--ok)}
.key.ok .lock .shackle{transform:translateY(-4px) rotate(26deg)}
.key h2{font:700 13px/1.2 ui-monospace,SFMono-Regular,Consolas,monospace;letter-spacing:.18em;text-transform:uppercase}
.key p{color:var(--mute);margin-top:5px;font-size:11.5px}
.kin{
  margin:15px 0 6px;border-radius:2px;background:var(--inp);
  border:1px solid var(--line2);transition:border-color .2s,box-shadow .2s;
}
.kin:focus-within{border-color:var(--acc);box-shadow:0 0 0 1px var(--acc)}
.key.bad .kin{border-color:var(--bad);box-shadow:0 0 0 1px var(--bad)}
.key.ok .kin{border-color:var(--ok);box-shadow:0 0 0 1px var(--ok)}
.kin input{
  width:100%;padding:9px 12px;text-align:center;
  font:700 14px/1.2 ui-monospace,SFMono-Regular,Consolas,monospace;
  letter-spacing:.28em;
}
.kin input::placeholder{letter-spacing:.14em;color:var(--dim);font-weight:400;font-size:11.5px}
.kmsg{min-height:16px;font-size:11px;color:var(--mute);margin-bottom:10px}
.kmsg.bad{color:var(--bad)}
.kmsg.ok{color:var(--ok)}
.kwm{margin-top:14px;font:600 9.5px/1 ui-monospace,SFMono-Regular,Consolas,monospace;letter-spacing:.28em;text-transform:uppercase;color:var(--dim)}

/* Buttons */
.btn{
  display:inline-flex;align-items:center;justify-content:center;gap:6px;
  padding:7px 12px;border-radius:2px;font:600 11px/1.2 ui-monospace,SFMono-Regular,Consolas,monospace;
  letter-spacing:.08em;text-transform:uppercase;
  background:var(--acc);color:#02050a;border:1px solid transparent;
  transition:filter .16s,transform .12s,background .16s,border-color .16s;
}
.btn:hover{filter:brightness(1.1)}
.btn:active{transform:translateY(1px)}
.btn.stop{background:var(--bad);color:#120206}
.btn.soft{background:var(--inp);color:var(--text);border:1px solid var(--line2)}
.btn.soft:hover{border-color:var(--acc);color:var(--acc);filter:none}
.btn.sm{padding:5px 9px;font-size:10px}
.key .btn{width:100%;padding:9px 14px}

/* ─── CS Minimalist OLED Main Window ─── */
.win{
  position:absolute;pointer-events:auto;border-radius:2px;
  display:grid;grid-template-columns:138px 1fr;overflow:hidden;
  transition:opacity .2s ease;z-index:12;
}
.win.drop{animation:drop .75s cubic-bezier(.2,.75,.2,1) both}
.win.mini{animation:mini .25s cubic-bezier(.5,0,.8,.4) forwards;pointer-events:none}
@keyframes mini{to{transform:translate(26vw,36vh) scale(.12);opacity:0}}
:host([data-busy]) .win{opacity:.18;pointer-events:none}

/* Left Skeet/Neverlose-style Tab Rail */
.rail{
  position:relative;z-index:2;
  padding:12px 0 10px;display:flex;flex-direction:column;
  border-right:1px solid var(--line);background:var(--rail);
}
.brand{
  display:flex;align-items:center;gap:8px;padding:4px 12px 12px;
  border-bottom:1px solid var(--line);margin-bottom:8px;cursor:grab;user-select:none;
}
.brand svg{
  width:16px;height:16px;stroke:var(--acc);fill:none;stroke-width:1.9;
  stroke-linecap:round;stroke-linejoin:round;flex:none;
  transition:transform .6s cubic-bezier(.3,1.2,.5,1);
}
.brand:hover svg{transform:rotate(60deg)}
.brand-txt{line-height:1.1}
.brand-txt b{font:700 13px/1.1 ui-monospace,SFMono-Regular,Consolas,monospace;letter-spacing:.12em;text-transform:uppercase;display:block}
.brand-txt small{font:500 9px/1.2 ui-monospace,SFMono-Regular,Consolas,monospace;color:var(--dim);letter-spacing:.12em;text-transform:uppercase}

.tabs{position:relative;display:flex;flex-direction:column;gap:2px;padding:0 6px}
.ind{
  position:absolute;left:6px;top:0;right:6px;height:34px;border-radius:2px;
  background:var(--acc-dim);border:1px solid rgba(255,255,255,.06);
  border-left:2px solid var(--acc);
  transition:transform .26s cubic-bezier(.25,1.25,.5,1);
  pointer-events:none;
}
.tab{
  position:relative;height:34px;padding:0 10px;display:flex;align-items:center;gap:8px;
  border-radius:2px;font:600 11px/1 ui-monospace,SFMono-Regular,Consolas,monospace;
  letter-spacing:.1em;text-transform:uppercase;color:var(--mute);transition:color .18s;
}
.tab:hover,.tab.on{color:var(--text)}
.tab svg{width:13px;height:13px;stroke:currentColor;fill:none;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round;opacity:.85}

.rail-stats{
  margin:12px 10px 0;padding:8px 9px;border:1px solid var(--line);background:var(--bg);border-radius:2px;
  font:500 10px/1.6 ui-monospace,SFMono-Regular,Consolas,monospace;color:var(--dim);
}
.rail-stats div{display:flex;justify-content:space-between}
.rail-stats b{color:var(--mute);font-weight:600}

.railfoot{
  margin-top:auto;padding:9px 12px 0;border-top:1px solid var(--line);
  font:500 9.5px/1.5 ui-monospace,SFMono-Regular,Consolas,monospace;color:var(--dim);
}
.railfoot span{display:block;color:var(--mute);letter-spacing:.1em;text-transform:uppercase}

/* Content Area */
.content{position:relative;display:flex;flex-direction:column;min-width:0;min-height:0;background:var(--bg)}
.snow{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:0}
.top{
  position:relative;z-index:3;display:flex;align-items:center;justify-content:space-between;
  padding:8px 10px 8px 14px;border-bottom:1px solid var(--line);background:rgba(3,3,5,.92);
  cursor:grab;user-select:none;
}
.status{display:flex;align-items:center;gap:7px;font:600 10.5px/1 ui-monospace,SFMono-Regular,Consolas,monospace;letter-spacing:.06em;color:var(--mute)}
.dot{width:6px;height:6px;border-radius:50%;background:var(--dim);transition:background .2s}
.dot.scan{background:var(--acc);box-shadow:0 0 8px var(--acc);animation:pulse 1s infinite}
.dot.think{background:var(--think);box-shadow:0 0 8px var(--think);animation:pulse .85s infinite}
.dot.act{background:var(--warn);box-shadow:0 0 8px var(--warn);animation:pulse .65s infinite}
.dot.ok{background:var(--ok);box-shadow:0 0 6px var(--ok)}
.dot.err{background:var(--bad);box-shadow:0 0 6px var(--bad)}
@keyframes pulse{0%,100%{opacity:1}50%{opacity:.35}}

.top-r{display:flex;align-items:center;gap:8px}
.wm-pill{
  font:600 9.5px/1 ui-monospace,SFMono-Regular,Consolas,monospace;
  letter-spacing:.14em;text-transform:uppercase;color:var(--dim);
  padding:4px 7px;border:1px solid var(--line);border-radius:2px;background:var(--bg);
}
.ctl{display:flex;gap:3px}
.ctl button{
  width:22px;height:22px;border-radius:2px;display:grid;place-items:center;
  color:var(--mute);border:1px solid transparent;transition:background .15s,color .15s,border-color .15s;
}
.ctl button:hover{background:var(--inp);border-color:var(--line2);color:var(--text)}
.ctl svg{width:11px;height:11px;stroke:currentColor;fill:none;stroke-width:2;stroke-linecap:round}

/* Sub-tabs bar inside Main */
.subtabs{
  position:relative;z-index:2;display:flex;align-items:center;gap:2px;
  padding:6px 14px 0;border-bottom:1px solid var(--line);background:rgba(3,3,5,.92);
}
.stab{
  position:relative;padding:6px 12px 7px;
  font:600 10.5px/1 ui-monospace,SFMono-Regular,Consolas,monospace;
  letter-spacing:.1em;text-transform:uppercase;color:var(--mute);
  border-bottom:2px solid transparent;margin-bottom:-1px;transition:color .15s,border-color .15s;
}
.stab:hover{color:var(--text)}
.stab.on{color:var(--acc);border-bottom-color:var(--acc)}

.panes{position:relative;flex:1;min-height:0;z-index:1}
.pane{
  position:absolute;inset:0;padding:12px 14px 28px;overflow:auto;
  opacity:0;visibility:hidden;transform:translateY(4px);pointer-events:none;
  transition:opacity .18s ease,transform .22s cubic-bezier(.2,.8,.2,1),visibility 0s .22s;
  scrollbar-width:thin;scrollbar-color:#1f212b transparent;
}
.pane.on{
  opacity:1;visibility:visible;transform:none;pointer-events:auto;
  transition:opacity .18s ease,transform .22s cubic-bezier(.2,.8,.2,1),visibility 0s;
}
.subpane{display:none;flex-direction:column;gap:10px}
.subpane.on{display:flex}

/* Watermark */
.wm{position:absolute;inset:0;overflow:hidden;pointer-events:none;z-index:0}
.wm span{
  position:absolute;font:700 20px/1 ui-monospace,SFMono-Regular,Consolas,monospace;
  letter-spacing:.16em;text-transform:uppercase;color:#ffffff;opacity:var(--wm-a);
  transform:rotate(-18deg);white-space:nowrap;
}
.sig{
  position:absolute;right:12px;bottom:6px;z-index:3;
  font:600 9.5px/1 ui-monospace,SFMono-Regular,Consolas,monospace;
  letter-spacing:.22em;text-transform:uppercase;color:var(--dim);pointer-events:none;
}

/* ─── CS Groupboxes & Controls ─── */
.cols{display:grid;grid-template-columns:1fr 1fr;gap:10px;align-items:start}
.col{display:flex;flex-direction:column;gap:10px;min-width:0}
.grp{
  position:relative;border:1px solid var(--line);background:rgba(7,7,10,.92);
  border-radius:2px;padding:13px 11px 10px;margin-top:4px;
}
.grp.live{border-color:rgba(92,200,255,.45)}
.grp-t{
  position:absolute;top:-7px;left:9px;padding:0 5px;background:var(--bg);
  font:700 9.5px/14px ui-monospace,SFMono-Regular,Consolas,monospace;
  letter-spacing:.13em;text-transform:uppercase;color:var(--mute);
}
.grp.live .grp-t{color:var(--acc)}

/* CS Check row */
.ck{
  display:flex;align-items:center;justify-content:space-between;gap:8px;
  padding:4px 0;cursor:pointer;user-select:none;width:100%;
}
.ck-l{display:flex;align-items:center;gap:8px;min-width:0}
.ck-box{
  width:13px;height:13px;border-radius:2px;flex:none;
  border:1px solid var(--line2);background:var(--inp);
  display:grid;place-items:center;transition:background .14s,border-color .14s,box-shadow .14s;
}
.ck[aria-checked="true"] .ck-box{
  background:var(--acc);border-color:var(--acc);box-shadow:0 0 8px var(--acc-dim);
}
.ck-box svg{width:9px;height:9px;stroke:#000;fill:none;stroke-width:2.6;stroke-linecap:round;stroke-linejoin:round;opacity:0;transform:scale(.6);transition:opacity .12s,transform .12s}
.ck[aria-checked="true"] .ck-box svg{opacity:1;transform:none}
.ck-txt{font-size:11.5px;color:var(--mute);transition:color .14s;text-align:left}
.ck:hover .ck-txt,.ck[aria-checked="true"] .ck-txt{color:var(--text)}
.ck-tag{
  font:600 9.5px/1 ui-monospace,SFMono-Regular,Consolas,monospace;
  color:var(--dim);border:1px solid var(--line);padding:2px 5px;border-radius:2px;background:var(--bg);flex:none;
}

/* CS Slider row */
.sl{padding:5px 0 3px}
.sl-h{display:flex;justify-content:space-between;align-items:center;margin-bottom:5px}
.sl-h span{font-size:11px;color:var(--mute)}
.sl-h b{font:600 10.5px/1 ui-monospace,SFMono-Regular,Consolas,monospace;color:var(--acc)}
.rng{
  --p:50%;width:100%;-webkit-appearance:none;appearance:none;height:4px;border-radius:1px;
  background:linear-gradient(90deg,var(--acc) var(--p),#181a22 var(--p));cursor:pointer;
}
.rng::-webkit-slider-thumb{
  -webkit-appearance:none;width:10px;height:10px;border-radius:1px;
  background:#ffffff;border:1px solid var(--acc);box-shadow:0 0 6px rgba(0,0,0,.9);
}
.rng::-moz-range-thumb{width:10px;height:10px;border-radius:1px;background:#fff;border:1px solid var(--acc)}

/* CS Input / Select / Textarea */
.fld{margin-top:6px}
.fld:first-of-type{margin-top:2px}
.fld-l{display:flex;justify-content:space-between;font:600 10px/1.2 ui-monospace,SFMono-Regular,Consolas,monospace;color:var(--dim);letter-spacing:.06em;text-transform:uppercase;margin-bottom:4px}
.inp{
  display:flex;align-items:center;border-radius:2px;background:var(--inp);
  border:1px solid var(--line);transition:border-color .16s;
}
.inp:focus-within{border-color:var(--acc)}
.inp.flash{animation:shake .42s;border-color:var(--bad)}
.inp.bad{border-color:var(--bad)}
.inp input,.inp select,.inp textarea{
  flex:1;min-width:0;padding:6px 8px;font:500 11.5px/1.25 ui-monospace,SFMono-Regular,Consolas,monospace;
  background:transparent;color:var(--text);
}
.inp textarea{resize:vertical;min-height:58px;max-height:140px;line-height:1.4}
.inp select option{background:#090a0e;color:var(--text)}
.eye{padding:0 8px;color:var(--mute);display:grid;place-items:center}
.eye:hover{color:var(--acc)}
.eye svg{width:13px;height:13px;stroke:currentColor;fill:none;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}

.chips{display:flex;flex-wrap:wrap;gap:4px;margin-top:6px}
.chip{
  padding:3px 7px;border-radius:2px;border:1px solid var(--line);background:var(--bg);
  font:600 9.5px/1.2 ui-monospace,SFMono-Regular,Consolas,monospace;color:var(--mute);
  transition:border-color .15s,color .15s,background .15s;
}
.chip:hover{border-color:var(--line2);color:var(--text)}
.chip.on{border-color:var(--acc);color:var(--acc);background:var(--acc-dim)}

.btn-row{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px}
.btn-row .btn{flex:1;min-width:80px}

/* Console & Mini Chat */
.log-wrap{display:flex;flex-direction:column}
.log-bar{display:flex;align-items:center;justify-content:space-between;margin-bottom:6px;gap:6px}
.log-bar span{font:600 10px/1 ui-monospace,SFMono-Regular,Consolas,monospace;color:var(--dim);letter-spacing:.08em;text-transform:uppercase}
.log{
  height:122px;overflow:auto;padding:7px 9px;border-radius:2px;
  background:#020203;border:1px solid var(--line);
  font:11px/1.48 ui-monospace,SFMono-Regular,Consolas,monospace;
  scrollbar-width:thin;scrollbar-color:#1f212b transparent;
}
.chat-out{
  margin-top:6px;min-height:46px;max-height:110px;overflow:auto;padding:7px 9px;
  border-radius:2px;background:#020203;border:1px solid var(--line);
  font:11px/1.45 ui-monospace,SFMono-Regular,Consolas,monospace;color:var(--text);
  white-space:pre-wrap;scrollbar-width:thin;scrollbar-color:#1f212b transparent;
}
.ln{color:var(--mute);animation:lnin .2s ease both;word-break:break-word}
.ln .t{color:var(--dim);margin-right:6px}
.ln.ok{color:var(--ok)}
.ln.err{color:var(--bad)}
.ln.info{color:var(--acc)}
.ln.dim{color:#687182}
@keyframes lnin{from{opacity:0;transform:translateY(2px)}to{opacity:1;transform:none}}

/* Tools: Logic + Bitwise/ASCII + Converter + Snake + Pomodoro */
.lhint{color:var(--dim);font:10.5px/1.4 ui-monospace,SFMono-Regular,Consolas,monospace;margin-top:5px}
.lerr{color:var(--bad);font-size:11px;margin-top:4px;min-height:15px}
.tblwrap{
  margin-top:6px;max-height:126px;overflow:auto;border-radius:2px;
  border:1px solid var(--line);background:#020203;
  scrollbar-width:thin;scrollbar-color:#1f212b transparent;
}
.tbl{border-collapse:collapse;width:100%;font:11px/1.3 ui-monospace,SFMono-Regular,Consolas,monospace;text-align:center}
.tbl th{position:sticky;top:0;background:#0a0b10;color:var(--mute);padding:5px 7px;border-bottom:1px solid var(--line)}
.tbl td{padding:3.5px 7px;border-bottom:1px solid rgba(255,255,255,.04)}
.tbl td.t1{color:var(--ok)}
.tbl td.t0{color:var(--dim)}
.tbl .res{border-left:1px solid var(--line);font-weight:700}

.conv{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-top:4px}
.bw-row{display:grid;grid-template-columns:1fr 56px 1fr;gap:5px;align-items:center}
.bw-res{margin-top:6px;padding:6px 8px;background:#020203;border:1px solid var(--line);border-radius:2px;font:600 10.5px/1.4 ui-monospace,SFMono-Regular,Consolas,monospace;color:var(--acc)}

.play{display:flex;gap:10px;align-items:flex-start}
#snake{width:210px;height:140px;border-radius:2px;background:#020203;border:1px solid var(--line);outline:0;display:block;flex:none}
#snake:focus{border-color:var(--acc)}
.side{flex:1;display:flex;flex-direction:column;gap:6px;min-width:0}
.stat{display:flex;justify-content:space-between;font:600 10.5px/1.2 ui-monospace,SFMono-Regular,Consolas,monospace;color:var(--mute)}
.stat b{color:var(--acc)}

.pomo{display:flex;align-items:center;gap:10px;padding:4px 0}
.pomo .time{font:700 19px/1 ui-monospace,SFMono-Regular,Consolas,monospace;color:var(--text);min-width:64px}
.pomo .mode{font:600 10px/1 ui-monospace,SFMono-Regular,Consolas,monospace;color:var(--mute);text-transform:uppercase;min-width:44px}
.pomo .bar{flex:1;height:4px;border-radius:1px;background:#161820;overflow:hidden}
.pomo .bar i{display:block;height:100%;width:0;background:var(--acc);transition:width .4s linear}

/* Visuals: swatches */
.swatches{display:flex;gap:7px;flex-wrap:wrap;margin-top:4px}
.sws{width:20px;height:20px;border-radius:2px;border:1px solid var(--line2);transition:transform .16s,border-color .16s}
.sws:hover{transform:scale(1.12)}
.sws.on{border-color:#fff;box-shadow:0 0 10px rgba(255,255,255,.35)}

/* Credits Tab */
.credit-hero{
  position:relative;padding:18px;border-radius:2px;background:var(--panel);border:1px solid var(--line);
  display:flex;align-items:center;justify-content:space-between;gap:14px;overflow:hidden;
}
.credit-l{display:flex;align-items:center;gap:14px}
.avatar{
  width:48px;height:48px;border-radius:2px;display:grid;place-items:center;
  font:700 22px/1 ui-monospace,SFMono-Regular,Consolas,monospace;
  background:#020204;border:1px solid var(--acc);color:var(--acc);
  box-shadow:0 0 20px var(--acc-dim);
}
.credit-l b{font:700 16px/1.2 ui-monospace,SFMono-Regular,Consolas,monospace;display:block;letter-spacing:.08em;text-transform:uppercase}
.credit-l small{font:500 11px/1.4 ui-monospace,SFMono-Regular,Consolas,monospace;color:var(--mute)}
.gun{
  position:relative;display:inline-flex;align-items:center;gap:8px;
  padding:10px 18px;border-radius:2px;font:700 11.5px/1 ui-monospace,SFMono-Regular,Consolas,monospace;
  letter-spacing:.1em;text-transform:uppercase;
  background:var(--acc);color:#02050a;overflow:hidden;
  transition:filter .18s,transform .14s,box-shadow .2s;
}
.gun::before{
  content:"";position:absolute;inset:0;
  background:linear-gradient(105deg,transparent 25%,rgba(255,255,255,.45) 50%,transparent 75%);
  transform:translateX(-120%);transition:transform .55s ease;
}
.gun:hover{filter:brightness(1.1);box-shadow:0 0 22px var(--acc-dim)}
.gun:hover::before{transform:translateX(120%)}
.gun svg{width:14px;height:14px;stroke:currentColor;fill:none;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}

/* Floating Screen CS Watermark HUD */
.hud-wm{
  position:fixed;top:12px;right:14px;z-index:10;pointer-events:none;
  display:flex;align-items:center;gap:8px;padding:5px 10px;
  background:rgba(0,0,0,.92);border:1px solid var(--line2);border-top:2px solid var(--acc);
  border-radius:2px;font:600 10.5px/1 ui-monospace,SFMono-Regular,Consolas,monospace;
  color:var(--mute);box-shadow:0 10px 28px rgba(0,0,0,.85);
}
.hud-wm b{color:var(--text)}
.hud-wm i{font-style:normal;color:var(--dim)}
.hud-wm .on-badge{color:var(--ok)}

/* Minimized OLED Status Pill */
.pill{
  position:absolute;right:16px;bottom:16px;pointer-events:auto;z-index:12;
  padding:7px 14px;border-radius:2px;background:#000000;
  border:1px solid var(--line2);border-left:2px solid var(--acc);
  color:var(--text);font:700 10.5px/1 ui-monospace,SFMono-Regular,Consolas,monospace;
  letter-spacing:.1em;text-transform:uppercase;box-shadow:0 12px 32px rgba(0,0,0,.92);
  animation:pillin .3s cubic-bezier(.3,1.4,.5,1) both;
}
.pill:hover{border-color:var(--acc);color:var(--acc)}
@keyframes pillin{from{transform:scale(.5);opacity:0}to{transform:none;opacity:1}}

/* ESP Overlay & Toast & Confetti */
.esp{position:fixed;inset:0;pointer-events:none;z-index:8}
.esp-box{
  position:fixed;border:1px solid var(--acc);background:rgba(92,200,255,.04);
  box-shadow:0 0 8px rgba(92,200,255,.22);border-radius:1px;
}
.esp-lbl{
  position:absolute;top:-14px;left:-1px;padding:1px 4px;background:var(--acc);color:#000;
  font:700 8.5px/11px ui-monospace,SFMono-Regular,Consolas,monospace;white-space:nowrap;
}
.toast-wrap{position:fixed;left:16px;bottom:16px;z-index:14;display:flex;flex-direction:column;gap:5px;pointer-events:none;max-width:340px}
.toast{
  padding:7px 10px;background:rgba(0,0,0,.94);border:1px solid var(--line2);border-left:2px solid var(--acc);
  border-radius:2px;font:500 11px/1.35 ui-monospace,SFMono-Regular,Consolas,monospace;color:var(--text);
  box-shadow:0 10px 26px rgba(0,0,0,.88);animation:lnin .2s ease both;
}
.toast.ok{border-left-color:var(--ok)}
.toast.err{border-left-color:var(--bad)}
.fx{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:25}

/* Ghost cursor: shows where the bot is about to click/drag */
.ghostcur{position:absolute;left:0;top:0;width:0;height:0;pointer-events:none;z-index:30;opacity:0;transition:opacity .25s ease}
.ghostcur::before{content:"";position:absolute;left:-7px;top:-7px;width:14px;height:14px;border-radius:50%;background:radial-gradient(circle,#fff 0%,var(--acc) 70%);box-shadow:0 0 10px var(--acc),0 0 2px #fff}
.ghostcur::after{content:"";position:absolute;left:-16px;top:-16px;width:32px;height:32px;border-radius:50%;border:2px solid var(--acc);opacity:0;transform:scale(.4)}
.ghostcur.clk::after{animation:ghostpulse .45s ease-out}
@keyframes ghostpulse{0%{opacity:.9;transform:scale(.3)}100%{opacity:0;transform:scale(1.5)}}

/* ESP v2: dashed box for the drop target, solid box + label for the actual answer */
.esp-dest{opacity:.65;border-style:dashed}

/* Frosty Mod: hidden settings row, briefly glows when revealed with C */
.grp.secret{animation:secretglow .9s ease both}
@keyframes secretglow{0%{border-color:var(--acc);box-shadow:0 0 16px var(--acc-dim)}100%{border-color:var(--line);box-shadow:none}}
@media (prefers-reduced-motion:reduce){.key.drop,.win.drop{animation-duration:.01s}}
`;

  // ───────────────────────── markup ─────────────────────────
  const TPL = `
<div class="intro" id="intro">
  <svg class="hello" viewBox="0 0 640 290" aria-hidden="true">
    <defs>
      <linearGradient id="hg" gradientUnits="userSpaceOnUse" x1="30" y1="0" x2="610" y2="0">
        <stop offset="0" stop-color="#ff9a3c"/><stop offset=".28" stop-color="#ff4f9a"/>
        <stop offset=".55" stop-color="#a06bff"/><stop offset=".8" stop-color="#4ea8ff"/>
        <stop offset="1" stop-color="#38e0c0"/>
      </linearGradient>
      <filter id="hb" x="-10%" y="-25%" width="120%" height="150%"><feGaussianBlur stdDeviation="8"/></filter>
    </defs>
    <path id="hGlow" class="hgl" stroke="url(#hg)" filter="url(#hb)" d="${HELLO_D}"/>
    <path id="hStroke" class="hs" stroke="url(#hg)" d="${HELLO_D}"/>
    <circle id="hTip" class="tip" r="5.5" cx="36" cy="222" opacity="0"/>
  </svg>
  <div class="cap">made by frost</div>
</div>

<div class="veil" id="veil"></div>

<div class="stage" id="keyStage" hidden>
  <div class="key oled-box" id="keyCard">
    <svg class="lock" viewBox="0 0 48 48" aria-hidden="true">
      <path class="shackle" d="M16 22v-6a8 8 0 0 1 16 0v6"/>
      <rect x="11" y="22" width="26" height="20" rx="2"/>
      <circle cx="24" cy="32" r="2.3"/>
    </svg>
    <h2>frost.algo // auth</h2>
    <p>Davam etmək üçün açarı daxil et</p>
    <div class="kin"><input id="keyIn" type="text" autocomplete="off" spellcheck="false" placeholder="açar" maxlength="24"></div>
    <div class="kmsg" id="kMsg"></div>
    <button class="btn" id="keyGo">Daxil ol</button>
    <div class="kwm">made by frost</div>
  </div>
</div>

<div class="hud-wm" id="hudWm" hidden>
  <b>frost.algo</b><i>|</i><span>made by frost</span><i>|</i><span id="hudAuto">AUTO: OFF</span><i>|</i><span id="hudSolved">0 solved</span><i>|</i><span id="hudTime">00:00:00</span>
</div>
<div class="esp" id="espLayer"></div>
<div class="toast-wrap" id="toasts"></div>

<div class="win oled-box" id="win" hidden>
  <aside class="rail">
    <div class="brand dragh">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2v20M4.2 7l15.6 10M4.2 17L19.8 7M9.4 3.9L12 6.4l2.6-2.5M9.4 20.1L12 17.6l2.6 2.5"/></svg>
      <div class="brand-txt"><b>frost</b><small>cs.oled v4</small></div>
    </div>

    <nav class="tabs" id="tabs">
      <span class="ind" id="ind"></span>
      <button class="tab on" data-tab="main">
        <svg viewBox="0 0 24 24"><path d="M4 6h16M4 12h10M4 18h14"/></svg>
        <span>Main</span>
      </button>
      <button class="tab" data-tab="credits">
        <svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 20c1.6-3.6 4.8-5 8-5s6.4 1.4 8 5"/></svg>
        <span>Credits</span>
      </button>
    </nav>

    <div class="rail-stats">
      <div><span>Həll</span><b id="stSolved">0</b></div>
      <div><span>Dərs</span><b id="stLesson">0</b></div>
      <div><span>Sorğu</span><b id="stCalls">0</b></div>
      <div><span>Keş</span><b id="stCache">0</b></div>
    </div>

    <div class="railfoot">
      <span>made by frost</span>
      <div id="railBind">INS · menyu</div>
      <div id="railPanic">END · panic</div>
    </div>
  </aside>

  <section class="content">
    <canvas class="snow" id="snowCv"></canvas>
    <header class="top dragh">
      <div class="status"><i class="dot" id="dot"></i><span id="statusTxt">HAZIR</span></div>
      <div class="top-r">
        <span class="wm-pill">made by frost</span>
        <div class="ctl">
          <button id="btnMin" aria-label="Kiçilt"><svg viewBox="0 0 24 24"><path d="M5 12h14"/></svg></button>
          <button id="btnClose" aria-label="Bağla"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
        </div>
      </div>
    </header>

    <div class="subtabs" id="subtabs">
      <button class="stab on" data-sub="solver">Solver</button>
      <button class="stab" data-sub="tools">Tools</button>
      <button class="stab" data-sub="visuals">Visuals</button>
    </div>

    <div class="wm" id="wm"></div>

    <div class="panes">
      <!-- MAIN TAB -->
      <div class="pane on" data-pane="main">
        <!-- Subtab 1: Solver -->
        <div class="subpane on" data-subpane="solver">
          <div class="cols">
            <div class="col">
              <div class="grp" id="autoCard">
                <span class="grp-t">Automation</span>
                <button class="ck" id="ckAuto" role="switch" aria-checked="false"><span class="ck-l"><span class="ck-box"><svg viewBox="0 0 12 12"><path d="M2 6l3 3 5-6"/></svg></span><span class="ck-txt">Auto Answer (Auto-Pilot)</span></span><span class="ck-tag">LIVE</span></button>
                <button class="ck" id="ckSubmit" role="switch" aria-checked="false"><span class="ck-l"><span class="ck-box"><svg viewBox="0 0 12 12"><path d="M2 6l3 3 5-6"/></svg></span><span class="ck-txt">Auto Submit (Yoxla)</span></span></button>
                <button class="ck" id="ckAutoNext" role="switch" aria-checked="true"><span class="ck-l"><span class="ck-box"><svg viewBox="0 0 12 12"><path d="M2 6l3 3 5-6"/></svg></span><span class="ck-txt">Auto Next (Növbəti)</span></span></button>
                <button class="ck" id="ckRetry" role="switch" aria-checked="true"><span class="ck-l"><span class="ck-box"><svg viewBox="0 0 12 12"><path d="M2 6l3 3 5-6"/></svg></span><span class="ck-txt">Səhv olarsa düzəlt (Retry)</span></span><span class="ck-tag">AI</span></button>
                <button class="ck" id="ckSkipSolved" role="switch" aria-checked="true"><span class="ck-l"><span class="ck-box"><svg viewBox="0 0 12 12"><path d="M2 6l3 3 5-6"/></svg></span><span class="ck-txt">Eyni sualı təkrarlama</span></span></button>
                <button class="ck" id="ckHumanize" role="switch" aria-checked="true"><span class="ck-l"><span class="ck-box"><svg viewBox="0 0 12 12"><path d="M2 6l3 3 5-6"/></svg></span><span class="ck-txt">Humanize (təbii gecikmə)</span></span></button>
                <button class="ck" id="ckVision" role="switch" aria-checked="true"><span class="ck-l"><span class="ck-box"><svg viewBox="0 0 12 12"><path d="M2 6l3 3 5-6"/></svg></span><span class="ck-txt">Vision (şəkil / diaqram)</span></span><span class="ck-tag">IMG</span></button>
                <button class="ck" id="ckExplain" role="switch" aria-checked="true"><span class="ck-l"><span class="ck-box"><svg viewBox="0 0 12 12"><path d="M2 6l3 3 5-6"/></svg></span><span class="ck-txt">Toast bildirişlər</span></span></button>
                <div class="btn-row">
                  <button class="btn" id="btnSolve">İndi həll et</button>
                  <button class="btn soft" id="btnPreview">Önizləmə</button>
                </div>
              </div>

              <div class="grp">
                <span class="grp-t">Timing &amp; Speed</span>
                <div class="sl"><div class="sl-h"><span>Gecikmə</span><b id="delayTxt"></b></div><input class="rng" id="delay" type="range" min="0" max="6" step="0.2"></div>
                <div class="sl"><div class="sl-h"><span>API limiti</span><b id="limitTxt"></b></div><input class="rng" id="limit" type="range" min="1" max="20" step="1"></div>
                <div class="sl"><div class="sl-h"><span>Klaviatura sürəti</span><b id="cpsTxt"></b></div><input class="rng" id="cps" type="range" min="3" max="40" step="1"></div>
              </div>
            </div>

            <div class="col">
              <div class="grp">
                <span class="grp-t">Gemini Engine</span>
                <div class="fld">
                  <div class="fld-l"><span>API Key</span><span id="keyState">boş</span></div>
                  <div class="inp" id="keyBox">
                    <input id="apiKey" type="password" placeholder="AIza..." autocomplete="off" spellcheck="false">
                    <button class="eye" id="eye" aria-label="Göstər"><svg viewBox="0 0 24 24"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg></button>
                  </div>
                </div>
                <div class="fld">
                  <div class="fld-l"><span>Model</span><span>auto-fallback</span></div>
                  <div class="inp"><input id="model" type="text" autocomplete="off" spellcheck="false"></div>
                  <div class="chips" id="modelChips">
                    <button class="chip" data-m="gemini-3.6-flash">3.6-flash</button>
                    <button class="chip" data-m="gemini-2.5-flash">2.5-flash</button>
                    <button class="chip" data-m="gemini-2.5-flash-lite">2.5-lite</button>
                  </div>
                </div>
                <div class="fld">
                  <div class="fld-l"><span>Əlavə göstəriş</span></div>
                  <div class="inp"><input id="customHint" type="text" placeholder="məs: Python 3 istifadə et" autocomplete="off" spellcheck="false"></div>
                </div>
                <button class="ck" id="ckRemember" role="switch" aria-checked="true" style="margin-top:6px"><span class="ck-l"><span class="ck-box"><svg viewBox="0 0 12 12"><path d="M2 6l3 3 5-6"/></svg></span><span class="ck-txt">Açarı yadda saxla</span></span></button>
                <div class="btn-row">
                  <button class="btn soft sm" id="btnTestApi">API yoxla</button>
                  <button class="btn soft sm" id="btnClearCache">Keşi sıfırla</button>
                </div>
              </div>

              <div class="grp log-wrap">
                <span class="grp-t">Console</span>
                <div class="log-bar">
                  <span>Telemetry</span>
                  <div style="display:flex;gap:4px">
                    <button class="btn soft sm" id="btnCopyCode">Kod</button>
                    <button class="btn soft sm" id="btnSnap">Snap</button>
                    <button class="btn soft sm" id="btnClearLog">Sil</button>
                  </div>
                </div>
                <div class="log" id="log"></div>
              </div>
            </div>
          </div>
        </div>

        <!-- Subtab 2: Tools -->
        <div class="subpane" data-subpane="tools">
          <div class="cols">
            <div class="col">
              <div class="grp">
                <span class="grp-t">Ask Gemini (Mini Chat)</span>
                <div style="display:flex;gap:6px">
                  <div class="inp" style="flex:1"><input id="chatIn" type="text" placeholder="Sual və ya Python kodu soruş…" spellcheck="false"></div>
                  <button class="btn sm" id="btnChat">Soruş</button>
                </div>
                <div class="chat-out" id="chatOut">Cavab burada görünəcək…</div>
              </div>

              <div class="grp">
                <span class="grp-t">Truth Table (Məntiq)</span>
                <div style="display:flex;gap:6px">
                  <div class="inp" style="flex:1"><input id="lgExpr" type="text" placeholder="A and (B or not C)" spellcheck="false" autocomplete="off"></div>
                  <button class="btn sm" id="lgGo">Qur</button>
                </div>
                <div class="lhint">and, or, not, xor, ->, &lt;-> (və, vəya, deyil)</div>
                <div class="lerr" id="lgErr"></div>
                <div class="tblwrap" id="lgOut" hidden></div>
                <div style="display:flex;align-items:center;justify-content:space-between;margin-top:6px" id="lgActs" hidden>
                  <span class="lhint" id="lgInfo" style="margin:0"></span>
                  <button class="btn soft sm" id="lgCopy">Kopyala</button>
                </div>
              </div>

              <div class="grp">
                <span class="grp-t">Say Sistemləri (2/8/10/16)</span>
                <div class="conv">
                  <div class="fld" style="margin:0"><div class="fld-l"><span>Dec (10)</span></div><div class="inp"><input id="cv10" type="text" inputmode="numeric" placeholder="255" spellcheck="false"></div></div>
                  <div class="fld" style="margin:0"><div class="fld-l"><span>Bin (2)</span></div><div class="inp"><input id="cv2" type="text" placeholder="1111 1111" spellcheck="false"></div></div>
                  <div class="fld" style="margin:0"><div class="fld-l"><span>Oct (8)</span></div><div class="inp"><input id="cv8" type="text" placeholder="377" spellcheck="false"></div></div>
                  <div class="fld" style="margin:0"><div class="fld-l"><span>Hex (16)</span></div><div class="inp"><input id="cv16" type="text" placeholder="FF" spellcheck="false"></div></div>
                </div>
              </div>
            </div>

            <div class="col">
              <div class="grp">
                <span class="grp-t">Bitwise &amp; ASCII</span>
                <div class="bw-row">
                  <div class="inp"><input id="bwA" type="text" value="12" placeholder="A"></div>
                  <div class="inp"><select id="bwOp"><option value="&amp;">AND</option><option value="|">OR</option><option value="^">XOR</option><option value="&lt;&lt;">&lt;&lt;</option><option value="&gt;&gt;">&gt;&gt;</option></select></div>
                  <div class="inp"><input id="bwB" type="text" value="5" placeholder="B"></div>
                </div>
                <div class="bw-res" id="bwOut">DEC: 4 | BIN: 0100 | HEX: 0x4</div>
                <div class="conv" style="margin-top:6px">
                  <div class="fld" style="margin:0"><div class="fld-l"><span>Mətn / Simvol</span></div><div class="inp"><input id="ascChar" type="text" placeholder="A" spellcheck="false"></div></div>
                  <div class="fld" style="margin:0"><div class="fld-l"><span>ASCII Dec</span></div><div class="inp"><input id="ascDec" type="text" placeholder="65" spellcheck="false"></div></div>
                </div>
                <div class="lhint" id="ascHex">HEX: 41 · BIN: 01000001</div>
              </div>

              <div class="grp">
                <span class="grp-t">Platforma &amp; Scratchpad</span>
                <button class="ck" id="ckUnlockCopy" role="switch" aria-checked="false"><span class="ck-l"><span class="ck-box"><svg viewBox="0 0 12 12"><path d="M2 6l3 3 5-6"/></svg></span><span class="ck-txt">Copy / Paste blokunu aç</span></span><span class="ck-tag">DOM</span></button>
                <div class="btn-row" style="margin-top:4px">
                  <button class="btn soft sm" id="btnScanEsp">Səhifə + Frame skan</button>
                  <button class="btn soft sm" id="btnTypingNow">Klaviatura məşqi</button>
                </div>
                <div class="lhint" id="scanSummary">Hələ skan edilməyib.</div>
                <div class="fld" style="margin-top:7px">
                  <div class="fld-l"><span>Qeydlər / Kodlar (Auto-Save)</span><span id="padLen">0</span></div>
                  <div class="inp"><textarea id="scratchpad" placeholder="Python şablonları və ya qeydlər…"></textarea></div>
                </div>
              </div>

              <div class="grp">
                <span class="grp-t">Pomodoro &amp; OLED Snake</span>
                <div class="pomo">
                  <div class="time" id="pmTime">25:00</div>
                  <div class="mode" id="pmMode">Fokus</div>
                  <div class="bar"><i id="pmBar"></i></div>
                  <button class="btn sm" id="pmGo">Başla</button>
                  <button class="btn soft sm" id="pmReset">Sıfırla</button>
                </div>
                <div class="play" style="margin-top:8px">
                  <canvas id="snake" width="210" height="140" tabindex="0" aria-label="Snake"></canvas>
                  <div class="side">
                    <div class="stat"><span>XAL</span><b id="snScore">0</b></div>
                    <div class="stat"><span>REKORD</span><b id="snBest">0</b></div>
                    <button class="btn sm" id="snGo">Başla</button>
                    <div class="lhint" style="margin:0">WASD / Oxlar</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Subtab 3: Visuals & Presets -->
        <div class="subpane" data-subpane="visuals">
          <div class="cols">
            <div class="col">
              <div class="grp">
                <span class="grp-t">OLED Theme &amp; FX</span>
                <div class="fld-l" style="margin-top:2px"><span>Accent Rəngi</span><span id="accName">frost</span></div>
                <div class="swatches" id="swatches"></div>
                <button class="ck" id="ckRgb" role="switch" aria-checked="true" style="margin-top:8px"><span class="ck-l"><span class="ck-box"><svg viewBox="0 0 12 12"><path d="M2 6l3 3 5-6"/></svg></span><span class="ck-txt">Skeet RGB üst xətt</span></span></button>
                <button class="ck" id="ckSnow" role="switch" aria-checked="true"><span class="ck-l"><span class="ck-box"><svg viewBox="0 0 12 12"><path d="M2 6l3 3 5-6"/></svg></span><span class="ck-txt">OLED Frost hissəcikləri</span></span></button>
                <div class="sl"><div class="sl-h"><span>Menyu şəffaflığı</span><b id="opTxt">100%</b></div><input class="rng" id="rngOpacity" type="range" min="65" max="100" step="1"></div>
                <div class="sl"><div class="sl-h"><span>Watermark parlaqlığı</span><b id="wmTxt">4%</b></div><input class="rng" id="rngWm" type="range" min="0" max="12" step="1"></div>
              </div>

              <div class="grp">
                <span class="grp-t">HUD &amp; Effects</span>
                <button class="ck" id="ckHudWm" role="switch" aria-checked="true"><span class="ck-l"><span class="ck-box"><svg viewBox="0 0 12 12"><path d="M2 6l3 3 5-6"/></svg></span><span class="ck-txt">Ekran Watermark HUD</span></span></button>
                <button class="ck" id="ckEsp" role="switch" aria-checked="true"><span class="ck-l"><span class="ck-box"><svg viewBox="0 0 12 12"><path d="M2 6l3 3 5-6"/></svg></span><span class="ck-txt">Element ESP (çərçivə göstər)</span></span></button>
                <button class="ck" id="ckSounds" role="switch" aria-checked="true"><span class="ck-l"><span class="ck-box"><svg viewBox="0 0 12 12"><path d="M2 6l3 3 5-6"/></svg></span><span class="ck-txt">Menyu səs effektləri</span></span></button>
                <button class="ck" id="ckConfetti" role="switch" aria-checked="true"><span class="ck-l"><span class="ck-box"><svg viewBox="0 0 12 12"><path d="M2 6l3 3 5-6"/></svg></span><span class="ck-txt">Həll olunanda konfeti</span></span></button>
                <div class="btn-row"><button class="btn soft sm" id="btnConfetti">Konfeti sına</button></div>
              </div>

              <div class="grp" id="grpFrosty" hidden>
                <span class="grp-t">•••</span>
                <button class="ck" id="ckFrosty" role="switch" aria-checked="false"><span class="ck-l"><span class="ck-box"><svg viewBox="0 0 12 12"><path d="M2 6l3 3 5-6"/></svg></span><span class="ck-txt">FROSTY MOD</span></span><span class="ck-tag">P</span></button>
                <div class="lhint">Aktiv olanda ekranda heç nə görünmür (ESP, kursor, toast, HUD) — sualı yalnız <b style="color:var(--acc)">P</b> həll edir. Bu paneli yenidən çağırmaq üçün <b style="color:var(--acc)">C</b> bas.</div>
              </div>
            </div>

            <div class="col">
              <div class="grp">
                <span class="grp-t">CS Mode Presets &amp; Slots</span>
                <div class="btn-row" style="margin-top:2px">
                  <button class="btn soft sm" id="preLegit">Legit</button>
                  <button class="btn soft sm" id="preRage">Rage</button>
                  <button class="btn soft sm" id="preManual">Manual</button>
                </div>
                <div class="lhint">Slotlara yaddaşa ver / yüklə:</div>
                <div class="btn-row" style="margin-top:5px">
                  <button class="btn soft sm" data-save-slot="1">Save 1</button>
                  <button class="btn soft sm" data-save-slot="2">Save 2</button>
                  <button class="btn soft sm" data-save-slot="3">Save 3</button>
                </div>
                <div class="btn-row" style="margin-top:4px">
                  <button class="btn soft sm" data-load-slot="1">Load 1</button>
                  <button class="btn soft sm" data-load-slot="2">Load 2</button>
                  <button class="btn soft sm" data-load-slot="3">Load 3</button>
                </div>
              </div>

              <div class="grp">
                <span class="grp-t">Keybinds &amp; Panic</span>
                <div class="fld">
                  <div class="fld-l"><span>Menyu aç / gizlət</span></div>
                  <div class="inp"><select id="selMenuKey"><option value="Insert">Insert</option><option value="Home">Home</option><option value="Backquote">~ / \`</option><option value="\\">\\</option></select></div>
                </div>
                <div class="fld">
                  <div class="fld-l"><span>İndi həll et</span></div>
                  <div class="inp"><select id="selSolveKey"><option value="F8">F8</option><option value="F9">F9</option><option value="F4">F4</option><option value="None">Söndür</option></select></div>
                </div>
                <div class="fld">
                  <div class="fld-l"><span>Panic Hide (Shift+Key = Unload)</span></div>
                  <div class="inp"><select id="selPanicKey"><option value="End">End</option><option value="Delete">Delete</option><option value="Pause">Pause</option><option value="None">Söndür</option></select></div>
                </div>
              </div>

              <div class="grp">
                <span class="grp-t">Config Backup</span>
                <div class="btn-row" style="margin-top:2px">
                  <button class="btn soft sm" id="btnExportCfg">Export JSON</button>
                  <button class="btn soft sm" id="btnImportCfg">Import JSON</button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- CREDITS TAB -->
      <div class="pane" data-pane="credits">
        <div class="credit-hero">
          <div class="credit-l">
            <div class="avatar">f</div>
            <div>
              <b>frost</b>
              <small>developer · made by frost · guns.lol/frostqqq</small>
            </div>
          </div>
          <button class="gun" id="btnGun">
            <span>gunslol</span>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 4h6v6"/><path d="M20 4l-9 9"/><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg>
          </button>
        </div>

        <div class="cols" style="margin-top:10px">
          <div class="grp">
            <span class="grp-t">Project Info</span>
            <div class="lhint" style="margin-top:0;line-height:1.7">
              <b style="color:var(--text)">Ad:</b> frost · algoritmika CS OLED<br>
              <b style="color:var(--text)">Versiya:</b> 4.1.0<br>
              <b style="color:var(--text)">Platforma:</b> learn.algoritmika.az<br>
              <b style="color:var(--text)">Link:</b> https://guns.lol/frostqqq
            </div>
          </div>
          <div class="grp">
            <span class="grp-t">Shortcuts &amp; Features</span>
            <div class="lhint" style="margin-top:0;line-height:1.7">
              <b style="color:var(--acc)">Insert</b> — Menyu gizlət / göstər<br>
              <b style="color:var(--acc)">F8</b> — İndi həll et<br>
              <b style="color:var(--acc)">End / Shift+End</b> — Panic gizlət / bağla<br>
              <b style="color:var(--acc)">Vision + Retry + Iframe</b> — Tam avtomatika
            </div>
          </div>
        </div>
      </div>
    </div>

    <div class="sig">made by frost</div>
  </section>
</div>

<button class="pill" id="pill" hidden>frost · READY</button>
`;

  // ───────────────────────── mount (shadow DOM) ─────────────────────────
  const host = document.createElement('div');
  host.id = 'frost-algo-host';
  host.style.cssText = 'all:initial;position:fixed;inset:0;z-index:2147483647;pointer-events:none;';
  const root = host.attachShadow({ mode: 'open' });
  try {
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(CSS);
    root.adoptedStyleSheets = [sheet];
  } catch (e) {
    const st = document.createElement('style');
    st.textContent = CSS;
    root.appendChild(st);
  }
  const wrap = document.createElement('div');
  wrap.className = 'r';
  const parsed = new DOMParser().parseFromString('<body>' + TPL + '</body>', 'text/html').body;
  while (parsed.firstChild) wrap.appendChild(parsed.firstChild);
  root.appendChild(wrap);
  document.documentElement.appendChild(host);

  const $ = (s) => root.querySelector(s);
  const $$ = (s) => Array.from(root.querySelectorAll(s));

  ['keydown', 'keyup', 'keypress'].forEach((t) => root.addEventListener(t, (e) => e.stopPropagation()));

  // ───────────────────────── UI refs & helpers ─────────────────────────
  const el = {
    intro: $('#intro'),
    veil: $('#veil'),
    keyStage: $('#keyStage'),
    keyCard: $('#keyCard'),
    keyIn: $('#keyIn'),
    kMsg: $('#kMsg'),
    keyGo: $('#keyGo'),
    win: $('#win'),
    ind: $('#ind'),
    dot: $('#dot'),
    statusTxt: $('#statusTxt'),
    autoCard: $('#autoCard'),
    apiKey: $('#apiKey'),
    keyState: $('#keyState'),
    keyBox: $('#keyBox'),
    model: $('#model'),
    customHint: $('#customHint'),
    delay: $('#delay'),
    delayTxt: $('#delayTxt'),
    limit: $('#limit'),
    limitTxt: $('#limitTxt'),
    cps: $('#cps'),
    cpsTxt: $('#cpsTxt'),
    log: $('#log'),
    pill: $('#pill'),
    wm: $('#wm'),
    hudWm: $('#hudWm'),
    hudAuto: $('#hudAuto'),
    hudSolved: $('#hudSolved'),
    hudTime: $('#hudTime'),
    espLayer: $('#espLayer'),
    toasts: $('#toasts'),
    stSolved: $('#stSolved'),
    stLesson: $('#stLesson'),
    stCalls: $('#stCalls'),
    stCache: $('#stCache'),
    railBind: $('#railBind'),
    railPanic: $('#railPanic'),
    snowCv: $('#snowCv')
  };

  function updatePill() {
    if (S.busy) el.pill.textContent = 'frost · ' + S.statusLabel;
    else if (S.auto) el.pill.textContent = 'frost · AUTO (' + S.solved + ')';
    else el.pill.textContent = 'frost · ' + S.solved + ' SOLVED';
  }

  function log(type, msg) {
    const d = document.createElement('div');
    d.className = 'ln ' + type;
    const t = document.createElement('span');
    t.className = 't';
    const n = new Date();
    t.textContent = [n.getHours(), n.getMinutes(), n.getSeconds()].map((v) => String(v).padStart(2, '0')).join(':');
    d.appendChild(t);
    d.appendChild(document.createTextNode(msg));
    el.log.appendChild(d);
    while (el.log.children.length > 100) el.log.firstChild.remove();
    el.log.scrollTop = el.log.scrollHeight;
  }

  function toast(kind, msg) {
    if (!cfg.explain || cfg.frosty || S.destroyed || S.panic) return;
    const t = document.createElement('div');
    t.className = 'toast ' + (kind || '');
    t.textContent = msg;
    el.toasts.appendChild(t);
    while (el.toasts.children.length > 4) el.toasts.firstChild.remove();
    setTimeout(() => { try { t.remove(); } catch (e) { /* ignore */ } }, 4200);
  }

  function setStatus(kind, text) {
    S.statusLabel = text;
    el.dot.className = 'dot ' + kind;
    el.statusTxt.textContent = text;
    updatePill();
  }
  function ghost(on) { host.toggleAttribute('data-busy', !!on); }
  function setCheck(btn, on) { btn.setAttribute('aria-checked', on ? 'true' : 'false'); }
  function updateStats() {
    el.stSolved.textContent = String(S.solved);
    el.stLesson.textContent = String(S.lessonSolved);
    el.stCalls.textContent = String(S.calls);
    el.stCache.textContent = String(S.cacheHits);
    el.hudSolved.textContent = S.solved + ' solved';
    updatePill();
  }
  function flashKeyBox() {
    el.keyBox.classList.remove('flash');
    void el.keyBox.offsetWidth;
    el.keyBox.classList.add('flash');
    el.apiKey.focus();
  }
  function syncSliderFill(rng) {
    const min = parseFloat(rng.min || 0), max = parseFloat(rng.max || 100), val = parseFloat(rng.value || 0);
    const pct = max > min ? ((val - min) / (max - min)) * 100 : 0;
    rng.style.setProperty('--p', pct.toFixed(1) + '%');
  }

  // Watermark grid
  (function buildWatermark() {
    for (let r = 0; r < 6; r++) {
      for (let c = 0; c < 4; c++) {
        const s = document.createElement('span');
        s.textContent = 'made by frost';
        s.style.left = (c * 230 - 40 + (r % 2) * 100) + 'px';
        s.style.top = (r * 92 + 16) + 'px';
        el.wm.appendChild(s);
      }
    }
  })();

  const hudTimer = setInterval(() => {
    if (S.destroyed) return;
    const n = new Date();
    el.hudTime.textContent = [n.getHours(), n.getMinutes(), n.getSeconds()].map((v) => String(v).padStart(2, '0')).join(':');
  }, 1000);

  // ───────────────────────── OLED Frost Particles ─────────────────────────
  let snowRaf = null;
  const flakes = Array.from({ length: 34 }, () => ({
    x: Math.random(), y: Math.random(), r: Math.random() * 1.6 + 0.6,
    vy: Math.random() * 0.28 + 0.14, vx: (Math.random() - 0.5) * 0.12, a: Math.random() * 0.35 + 0.12
  }));
  function tickSnow() {
    snowRaf = null;
    if (S.destroyed || !cfg.snow || !S.unlocked || S.minimized || S.panic || cfg.frosty || REDUCED) {
      const g = el.snowCv.getContext('2d');
      g.clearRect(0, 0, el.snowCv.width, el.snowCv.height);
      return;
    }
    const cv = el.snowCv;
    const rect = cv.parentElement.getBoundingClientRect();
    if (rect.width > 10 && (cv.width !== Math.round(rect.width) || cv.height !== Math.round(rect.height))) {
      cv.width = Math.round(rect.width);
      cv.height = Math.round(rect.height);
    }
    const g = cv.getContext('2d');
    const w = cv.width, h = cv.height;
    g.clearRect(0, 0, w, h);
    const acc = (ACCENTS[cfg.accent] || ACCENTS.frost).acc;
    for (const f of flakes) {
      f.y += f.vy / Math.max(200, h);
      f.x += f.vx / Math.max(200, w);
      if (f.y > 1) { f.y = -0.02; f.x = Math.random(); }
      if (f.x < 0) f.x = 1; else if (f.x > 1) f.x = 0;
      g.globalAlpha = f.a;
      g.fillStyle = f.r > 1.5 ? acc : '#ffffff';
      g.beginPath();
      g.arc(f.x * w, f.y * h, f.r, 0, Math.PI * 2);
      g.fill();
    }
    snowRaf = requestAnimationFrame(tickSnow);
  }
  function ensureSnow() {
    if (cfg.snow && S.unlocked && !S.minimized && !S.panic && !cfg.frosty && !REDUCED && !snowRaf) {
      snowRaf = requestAnimationFrame(tickSnow);
    }
  }

  // ───────────────────────── Visuals & Theme ─────────────────────────
  const ACCENTS = {
    frost:   { acc: '#5cc8ff', acc2: '#e5a93c', dim: 'rgba(92,200,255,.14)' },
    cs2gold: { acc: '#e5a93c', acc2: '#ff6b4a', dim: 'rgba(229,169,60,.15)' },
    skeet:   { acc: '#9ee838', acc2: '#4be38f', dim: 'rgba(158,232,56,.14)' },
    crimson: { acc: '#ff4d6d', acc2: '#ff8e53', dim: 'rgba(255,77,109,.15)' },
    violet:  { acc: '#a78bfa', acc2: '#5cc8ff', dim: 'rgba(167,139,250,.15)' },
    mono:    { acc: '#e6ebf5', acc2: '#8b95a8', dim: 'rgba(230,235,245,.12)' }
  };

  function applyVisuals() {
    const a = ACCENTS[cfg.accent] || ACCENTS.frost;
    wrap.style.setProperty('--acc', a.acc);
    wrap.style.setProperty('--acc2', a.acc2);
    wrap.style.setProperty('--acc-dim', a.dim);
    wrap.style.setProperty('--wm-a', (clamp(Number(cfg.wmAlpha) || 0, 0, 12) / 100).toFixed(3));
    wrap.setAttribute('data-rgb', cfg.rgbBar ? '1' : '0');
    el.win.style.opacity = String(clamp(Number(cfg.opacity) || 100, 65, 100) / 100);
    el.hudWm.hidden = !(S.unlocked && cfg.hudWm && !S.panic && !cfg.frosty);
    $('#accName').textContent = ACCENTS[cfg.accent] ? cfg.accent : 'frost';
    $$('.sws').forEach((b) => b.classList.toggle('on', b.dataset.acc === (ACCENTS[cfg.accent] ? cfg.accent : 'frost')));
    const mk = cfg.menuKey === 'Backquote' ? '`' : cfg.menuKey;
    el.railBind.textContent = mk + ' · menyu';
    el.railPanic.textContent = cfg.panicKey + ' · panic';
    ensureSnow();
  }

  Object.keys(ACCENTS).forEach((name) => {
    const b = document.createElement('button');
    b.className = 'sws';
    b.dataset.acc = name;
    b.title = name;
    b.style.background = 'linear-gradient(135deg,' + ACCENTS[name].acc + ',' + ACCENTS[name].acc2 + ')';
    b.addEventListener('click', () => {
      playSfx('tick');
      cfg.accent = name;
      saveCfg();
      applyVisuals();
    });
    $('#swatches').appendChild(b);
  });

  // ───────────────────────── Apple Hello Intro ─────────────────────────
  let skipIntro = false;
  function playHello() {
    return new Promise((resolve) => {
      const stroke = $('#hStroke'), glow = $('#hGlow'), tip = $('#hTip');
      const len = stroke.getTotalLength();
      [stroke, glow].forEach((p) => {
        p.style.strokeDasharray = String(len);
        p.style.strokeDashoffset = String(len);
      });
      const dur = REDUCED ? 650 : 2800;
      const start = performance.now() + 260;
      const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
      const skip = () => { skipIntro = true; };
      el.intro.addEventListener('click', skip);
      let finished = false;
      const finish = async () => {
        if (finished) return;
        finished = true;
        tip.setAttribute('opacity', '0');
        stroke.style.strokeDashoffset = '0';
        glow.style.strokeDashoffset = '0';
        el.intro.classList.add('on');
        await sleep(skipIntro ? 90 : 800);
        el.intro.classList.add('out');
        await sleep(skipIntro ? 220 : 700);
        el.intro.remove();
        resolve();
      };
      const frame = (now) => {
        if (S.destroyed) return resolve();
        if (skipIntro) return finish();
        const t = clamp((now - start) / dur, 0, 1);
        const p = ease(t);
        stroke.style.strokeDashoffset = String(len * (1 - p));
        glow.style.strokeDashoffset = String(len * (1 - p));
        if (t > 0 && t < 1) {
          const pt = stroke.getPointAtLength(p * len);
          tip.setAttribute('cx', pt.x);
          tip.setAttribute('cy', pt.y);
          tip.setAttribute('opacity', '1');
        }
        if (t < 1) requestAnimationFrame(frame);
        else finish();
      };
      requestAnimationFrame(frame);
    });
  }

  // ───────────────────────── Key Gate (az2026) ─────────────────────────
  function showKeyCard() {
    el.veil.classList.add('on');
    el.keyStage.hidden = false;
    el.keyCard.classList.add('drop');
    setTimeout(() => { if (!S.destroyed) el.keyIn.focus(); }, 760);
  }
  async function tryKey() {
    if (S.unlocked) return;
    const v = el.keyIn.value.trim().toLowerCase();
    if (v === ACCESS_KEY) {
      S.unlocked = true;
      playSfx('unlock');
      el.keyCard.classList.remove('bad');
      el.keyCard.classList.add('ok');
      el.kMsg.className = 'kmsg ok';
      el.kMsg.textContent = 'Açar təsdiqləndi';
      await sleep(700);
      el.keyCard.classList.remove('drop');
      el.keyCard.classList.add('leave');
      el.veil.classList.remove('on');
      await sleep(400);
      el.keyStage.hidden = true;
      openWindow();
    } else {
      playSfx('err');
      el.keyCard.classList.remove('drop', 'shake');
      void el.keyCard.offsetWidth;
      el.keyCard.classList.add('bad', 'shake');
      el.kMsg.className = 'kmsg bad';
      el.kMsg.textContent = v ? 'Açar yanlışdır. Yenidən yoxla.' : 'Əvvəlcə açarı yaz.';
      el.keyIn.select();
    }
  }
  el.keyGo.addEventListener('click', tryKey);
  el.keyIn.addEventListener('keydown', (e) => { if (e.key === 'Enter') tryKey(); });
  el.keyIn.addEventListener('input', () => {
    el.keyCard.classList.remove('bad');
    if (el.kMsg.classList.contains('bad')) {
      el.kMsg.textContent = '';
      el.kMsg.className = 'kmsg';
    }
  });

  // ───────────────────────── Window, Drag, Tabs, Panic ─────────────────────────
  function placeWindow() {
    const w = Math.min(780, innerWidth - 20);
    const h = Math.min(560, innerHeight - 20);
    el.win.style.width = w + 'px';
    el.win.style.height = h + 'px';
    el.win.style.left = Math.max(10, (innerWidth - w) / 2) + 'px';
    el.win.style.top = Math.max(10, (innerHeight - h) / 2) + 'px';
  }
  function openWindow() {
    placeWindow();
    el.win.hidden = false;
    applyVisuals();
    moveIndicator('main');
    log('info', 'frost.algo CS OLED v4 hazırdır. API açarını daxil et və ya lokal alətlərdən istifadə et.');
    if (cfg.frosty) {
      hideEverything();   // Frosty Mod was already on from a previous run: never flash the window open.
    } else {
      el.win.classList.add('drop');
      toast('ok', 'Xoş gəldin, frost!');
      if (!cfg.key) setTimeout(() => { if (!S.destroyed) el.apiKey.focus(); }, 800);
    }
  }
  function minimize() {
    S.minimized = true;
    el.win.classList.remove('drop');
    el.win.classList.add('mini');
    if (!S.panic) el.pill.hidden = false;
  }
  function restore() {
    S.minimized = false;
    el.pill.hidden = true;
    el.win.classList.remove('mini');
    el.win.classList.remove('drop');
    void el.win.offsetWidth;
    el.win.classList.add('drop');
    ensureSnow();
  }

  // ───────────────────────── Frosty Mod (hidden stealth mode) ─────────────────────────
  let frostyRevealed = false;
  function revealFrosty() {
    const grp = $('#grpFrosty');
    grp.hidden = false;
    if (S.minimized || el.win.hidden) {
      S.minimized = false;
      el.win.hidden = false;
      el.win.classList.remove('mini');
      void el.win.offsetWidth;
      el.win.classList.add('drop');
      el.pill.hidden = true;
      ensureSnow();
    }
    showTab('main');
    showSub('visuals');
    grp.classList.remove('secret');
    void grp.offsetWidth;
    grp.classList.add('secret');
    setTimeout(() => grp.classList.remove('secret'), 900);
    playSfx(frostyRevealed ? 'tick' : 'unlock');
    frostyRevealed = true;
  }
  function hideEverything() {
    el.win.classList.remove('drop');
    el.win.classList.add('mini');
    S.minimized = true;
    setTimeout(() => { if (cfg.frosty && !S.destroyed) el.win.hidden = true; }, 200);
    el.pill.hidden = true;
    el.hudWm.hidden = true;
    clearESP();
    ghostCur.hide();
  }
  function applyFrosty(on) {
    if (on) {
      log('ok', 'FROSTY MOD aktiv: ekranda heç nə görünməyəcək, P = sakit həll.');
      setTimeout(() => { if (cfg.frosty) hideEverything(); }, 450);
    } else {
      log('dim', 'FROSTY MOD söndürüldü.');
    }
  }

  function togglePanic() {
    S.panic = !S.panic;
    if (S.panic) {
      el.win.hidden = true;
      el.pill.hidden = true;
      el.hudWm.hidden = true;
      el.toasts.hidden = true;
      clearESP();
    } else {
      el.toasts.hidden = false;
      el.hudWm.hidden = !cfg.hudWm;
      if (S.minimized) { el.win.hidden = false; el.pill.hidden = false; }
      else { el.win.hidden = false; el.pill.hidden = true; ensureSnow(); }
    }
  }
  $('#btnMin').addEventListener('click', () => { playSfx('tick'); minimize(); });
  el.pill.addEventListener('click', () => { playSfx('tick'); restore(); });
  $('#btnClose').addEventListener('click', () => { playSfx('tick'); destroy(); });

  $$('.dragh').forEach((h) => {
    h.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || e.target.closest('button,input,select,textarea')) return;
      const r = el.win.getBoundingClientRect();
      const dx = e.clientX - r.left, dy = e.clientY - r.top;
      h.setPointerCapture(e.pointerId);
      const mv = (ev) => {
        el.win.style.left = clamp(ev.clientX - dx, 80 - r.width, innerWidth - 80) + 'px';
        el.win.style.top = clamp(ev.clientY - dy, 0, innerHeight - 40) + 'px';
      };
      const up = () => { h.removeEventListener('pointermove', mv); h.removeEventListener('pointerup', up); };
      h.addEventListener('pointermove', mv);
      h.addEventListener('pointerup', up);
    });
  });

  function onHotkey(e) {
    if (!S.unlocked || S.destroyed) return;
    // Real keys are retargeted to the host from outside the shadow tree; composedPath()[0] gives the true focused node.
    const deep = e.composedPath ? e.composedPath()[0] : e.target;
    const editable = !!(deep && (deep.tagName === 'INPUT' || deep.tagName === 'TEXTAREA' || deep.isContentEditable || (deep.closest && deep.closest('.monaco-editor'))));
    // Secret settings reveal (works even while minimized/panicked/frosty-hidden; never fires while typing).
    if (!editable && (e.key === 'c' || e.key === 'C')) { e.preventDefault(); revealFrosty(); return; }
    // Frosty Mod's own silent solve hotkey — only live once Frosty Mod is on.
    if (!editable && cfg.frosty && (e.key === 'p' || e.key === 'P')) {
      e.preventDefault();
      if (S.busy) S.abort = true;
      else solve(true, null, false);
      return;
    }
    if (cfg.panicKey !== 'None' && e.key === cfg.panicKey) {
      e.preventDefault();
      if (e.shiftKey) { destroy(); return; }
      togglePanic();
      return;
    }
    if (S.panic) return;
    if (e.key === cfg.menuKey || (cfg.menuKey === 'Backquote' && e.code === 'Backquote')) {
      if (cfg.frosty) return;   // Frosty Mod keeps the menu key dead; use C to bring the panel back.
      if (S.minimized) restore(); else minimize();
    } else if (cfg.solveKey !== 'None' && e.key === cfg.solveKey) {
      e.preventDefault();
      if (S.busy) { S.abort = true; log('dim', 'Dayandırılır…'); }
      else solve(true, null, false);
    }
  }
  window.addEventListener('keydown', onHotkey, true);
  function onResize() { if (!el.win.hidden && !S.panic) placeWindow(); }
  window.addEventListener('resize', onResize);

  const TAB_ORDER = ['main', 'credits'];
  function moveIndicator(name) {
    const idx = Math.max(0, TAB_ORDER.indexOf(name));
    el.ind.style.transform = 'translateY(' + (idx * 36) + 'px)';
  }
  function showTab(name) {
    S.tab = name;
    playSfx('tick');
    $$('.tab').forEach((b) => b.classList.toggle('on', b.dataset.tab === name));
    $$('.pane').forEach((p) => p.classList.toggle('on', p.dataset.pane === name));
    $('#subtabs').hidden = name !== 'main';
    moveIndicator(name);
    if (name !== 'main' || S.sub !== 'tools') snakeApi.pause();
  }
  $$('.tab').forEach((b) => b.addEventListener('click', () => showTab(b.dataset.tab)));

  function showSub(name) {
    S.sub = name;
    playSfx('tick');
    $$('.stab').forEach((b) => b.classList.toggle('on', b.dataset.sub === name));
    $$('.subpane').forEach((p) => p.classList.toggle('on', p.dataset.subpane === name));
    if (name !== 'tools') snakeApi.pause();
  }
  $$('.stab').forEach((b) => b.addEventListener('click', () => showSub(b.dataset.sub)));

  $('#btnGun').addEventListener('click', () => {
    playSfx('tick');
    try { window.open(LINK, '_blank', 'noopener,noreferrer'); }
    catch (e) { /* popup blocked */ }
  });

  // ───────────────────────── ESP Overlay & Confetti ─────────────────────────
  let espClearT = null;
  function clearESP() {
    clearTimeout(espClearT);
    el.espLayer.textContent = '';
  }
  function drawESP(items, actions, ms) {
    clearESP();
    if (!cfg.esp || cfg.frosty || S.panic || !items || !items.length) return;
    const byId = new Map(items.map((i) => [i.id, i]));
    const hasActions = Array.isArray(actions) && actions.length > 0;
    const ansMap = new Map();   // id -> label text to show on its box
    const destMap = new Set();  // dropzone ids that are a drag destination (shown dashed if not also an answer)
    if (hasActions) {
      let order = 0;
      actions.forEach((a) => {
        order++;
        if (a.op === 'type' || a.op === 'select') ansMap.set(a.id, a.value);
        else if (a.op === 'click') ansMap.set(a.id, '✓');
        else if (a.op === 'drag') {
          const dst = byId.get(a.to);
          ansMap.set(a.from, '#' + order + (dst && dst.label ? ' → ' + dst.label.slice(0, 18) : ''));
          destMap.add(a.to);
        }
      });
    }
    for (const it of items) {
      if (it.kind === 'button') continue;
      let label, isDest = false;
      if (hasActions) {
        const ans = ansMap.get(it.id);
        isDest = destMap.has(it.id) && ans === undefined;
        if (ans === undefined && !isDest) continue;
        label = isDest ? 'HƏDƏF' : String(ans).slice(0, 40);
      } else {
        label = it.id + ' · ' + it.kind;   // plain scan (no answer yet): generic id+kind, every element
      }
      const r = it.rect;
      if (!r || r[2] < 4 || r[3] < 4) continue;
      const box = document.createElement('div');
      box.className = 'esp-box' + (isDest ? ' esp-dest' : '');
      box.style.left = r[0] + 'px';
      box.style.top = r[1] + 'px';
      box.style.width = r[2] + 'px';
      box.style.height = r[3] + 'px';
      const lbl = document.createElement('div');
      lbl.className = 'esp-lbl';
      lbl.textContent = label;
      box.appendChild(lbl);
      el.espLayer.appendChild(box);
    }
    if (ms) espClearT = setTimeout(clearESP, ms);
  }

  function confetti() {
    if (S.destroyed || S.panic || cfg.frosty || REDUCED) return;
    const cv = document.createElement('canvas');
    cv.className = 'fx';
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = innerWidth * dpr;
    cv.height = innerHeight * dpr;
    wrap.appendChild(cv);
    const g = cv.getContext('2d');
    g.scale(dpr, dpr);
    const a = ACCENTS[cfg.accent] || ACCENTS.frost;
    const colors = [a.acc, a.acc2, '#4be38f', '#a78bfa', '#ffffff'];
    const x0 = innerWidth / 2, y0 = innerHeight * 0.38;
    const parts = Array.from({ length: 95 }, () => ({
      x: x0, y: y0,
      vx: (Math.random() - 0.5) * 14, vy: -Math.random() * 12 - 3,
      w: Math.random() * 6 + 3, h: Math.random() * 4 + 2,
      c: colors[Math.floor(Math.random() * colors.length)],
      r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.38, life: 1
    }));
    let last = performance.now();
    (function frame(now) {
      if (S.destroyed || S.panic) { cv.remove(); return; }
      const dt = Math.min(34, now - last) / 16.7;
      last = now;
      g.clearRect(0, 0, innerWidth, innerHeight);
      let alive = 0;
      for (const p of parts) {
        p.vy += 0.35 * dt; p.vx *= 0.994; p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt; p.life -= 0.0085 * dt;
        if (p.life <= 0 || p.y > innerHeight + 20) continue;
        alive++;
        g.save();
        g.globalAlpha = Math.max(0, Math.min(1, p.life * 1.5));
        g.translate(p.x, p.y);
        g.rotate(p.r);
        g.fillStyle = p.c;
        g.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        g.restore();
      }
      if (alive) requestAnimationFrame(frame);
      else cv.remove();
    })(last);
  }

  // ───────────────────────── Copy/Paste Unlocker ─────────────────────────
  let unlockCss = null;
  const UNLOCK_EVTS = ['copy', 'cut', 'paste', 'contextmenu', 'selectstart'];
  function unlockListener(e) {
    if (e.target === host || host.contains(e.target)) return;
    e.stopPropagation();
  }
  function applyUnlockCopy(on) {
    cfg.unlockCopy = !!on;
    setCheck($('#ckUnlockCopy'), cfg.unlockCopy);
    if (cfg.unlockCopy) {
      if (!unlockCss) {
        unlockCss = document.createElement('style');
        unlockCss.id = 'frost-unlock-css';
        unlockCss.textContent = '*{user-select:text!important;-webkit-user-select:text!important;}';
        (document.head || document.documentElement).appendChild(unlockCss);
      }
      UNLOCK_EVTS.forEach((ev) => window.addEventListener(ev, unlockListener, true));
    } else {
      if (unlockCss) { try { unlockCss.remove(); } catch (e) { /* ignore */ } unlockCss = null; }
      UNLOCK_EVTS.forEach((ev) => window.removeEventListener(ev, unlockListener, true));
    }
  }

  // ───────────────────────── Multi-Doc / Same-Origin Iframe Scanner ─────────────────────────
  function getScanDocs() {
    const out = [{ doc: document, ox: 0, oy: 0, frame: null }];
    for (const ifr of document.querySelectorAll('iframe')) {
      try {
        if (!shown(ifr)) continue;
        const d = ifr.contentDocument;
        if (!d || !d.body) continue;
        const r = ifr.getBoundingClientRect();
        out.push({ doc: d, ox: r.left, oy: r.top, frame: ifr });
      } catch (e) { /* cross-origin iframe */ }
    }
    return out;
  }

  const SKIP_TAGS = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEMPLATE', 'svg', 'SVG', 'IFRAME', 'CANVAS', 'HEAD', 'META', 'LINK', 'OBJECT', 'AUDIO', 'VIDEO']);
  const DRAG_SEL = '[draggable="true"],[data-rbd-draggable-id],[data-rfd-draggable-id],[aria-roledescription="sortable"],[aria-roledescription="draggable"],[data-dnd-draggable],[data-draggable]';
  const DROP_SEL = '[data-rbd-droppable-id],[data-rfd-droppable-id],[data-droppable],[data-dnd-droppable]';
  const DRAG_TOK = /^(draggable|drag|drag[-_]?item|dragitem|sortable[-_]?item|sortable|dnd[-_]?item|draggable[-_]?item|ui-draggable|react-draggable)$/;
  const DROP_TOK = /^(gap|target|dest|destination|zone|droppable|dropbox|drop[-_]?area|drop[-_]?target)$|(^|[-_])(slot|blank|dropzone|zone)($|[-_\d])/;
  const TEXT_TYPES = ['', 'text', 'number', 'search', 'tel', 'email', 'url'];

  const normTxt = (e, max) => (((e.innerText || e.textContent || '') + '').replace(/\s+/g, ' ').trim()).slice(0, max || 120);
  function shown(e) {
    if (!e || !e.isConnected) return false;
    const r = e.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) return false;
    const cs = (e.ownerDocument.defaultView || window).getComputedStyle(e);
    return cs.visibility !== 'hidden' && cs.display !== 'none' && parseFloat(cs.opacity) > 0.02;
  }
  function tokens(e) {
    const c = typeof e.className === 'string' ? e.className : ((e.className && e.className.baseVal) || '');
    return (c + ' ' + (e.id || '')).toLowerCase().split(/\s+/).filter(Boolean);
  }
  function inChrome(e) { return !!e.closest('nav,header,footer,[role="navigation"],[role="banner"],[role="contentinfo"],[role="menubar"]'); }

  function classify(e) {
    const tag = e.tagName;
    if (tag === 'INPUT') {
      const t = (e.type || 'text').toLowerCase();
      if (t === 'radio') return 'radio';
      if (t === 'checkbox') return 'checkbox';
      if (TEXT_TYPES.indexOf(t) >= 0) return 'input';
      return null;
    }
    if (tag === 'TEXTAREA') return 'textarea';
    if (tag === 'SELECT') return 'select';
    const ce = e.getAttribute('contenteditable');
    if (ce === '' || ce === 'true' || ce === 'plaintext-only') return 'textarea';
    const role = e.getAttribute('role');
    if (role === 'radio' || role === 'menuitemradio') return 'radio';
    if (role === 'checkbox') return 'checkbox';
    if (role === 'option') return 'option';
    if (e.matches(DRAG_SEL)) return 'draggable';
    const tk = tokens(e);
    if (tk.some((t) => DRAG_TOK.test(t))) return 'draggable';
    if (e.matches(DROP_SEL)) return 'dropzone';
    if (tk.some((t) => DROP_TOK.test(t) || (/drop/.test(t) && !/drop-?down|drop-?shadow|dropcap|dropped|dropping|dropover/.test(t)))) return 'dropzone';
    if (tag === 'BUTTON' || role === 'button' || (tag === 'INPUT' && /^(button|submit)$/i.test(e.type))) return 'button';
    if (/^(DIV|SECTION|LI|SPAN|TD|P|ARTICLE|IMG|FIGURE|A)$/.test(tag) && e.children.length <= 8) {
      const w = e.ownerDocument.defaultView || window;
      const cs = w.getComputedStyle(e);
      if (/^(grab|grabbing|move)$/.test(cs.cursor) && !(e.parentElement && w.getComputedStyle(e.parentElement).cursor === cs.cursor)) return 'draggable';
      if (tag === 'IMG' || tag === 'A' || tag === 'FIGURE') return null;
      if ((cs.borderTopStyle === 'dashed' || cs.borderLeftStyle === 'dashed' || cs.outlineStyle === 'dashed') && parseFloat(cs.borderTopWidth || 0) + parseFloat(cs.borderLeftWidth || 0) + parseFloat(cs.outlineWidth || 0) > 0) return 'dropzone';
    }
    return null;
  }

  function labelOfInput(e) {
    let t = '';
    try { if (e.labels && e.labels.length) t = normTxt(e.labels[0], 80); } catch (x) { /* ignore */ }
    if (!t) t = e.getAttribute('aria-label') || '';
    if (!t && e.getAttribute('aria-labelledby')) {
      const l = e.ownerDocument.getElementById(e.getAttribute('aria-labelledby'));
      if (l) t = normTxt(l, 80);
    }
    if (!t) t = e.getAttribute('title') || '';
    return (t || '').trim().slice(0, 80);
  }
  function choiceLabel(e) {
    let lab = null;
    if (e.tagName === 'INPUT') {
      lab = e.closest('label');
      if (!lab && e.id) {
        try { lab = e.ownerDocument.querySelector('label[for="' + CSS.escape(e.id) + '"]'); }
        catch (x) { /* ignore */ }
      }
    }
    let t = lab ? normTxt(lab, 80) : normTxt(e, 80);
    if (!t) t = e.getAttribute('aria-label') || '';
    if (!t && e.nextElementSibling) t = normTxt(e.nextElementSibling, 80);
    if (!t && e.nextSibling && e.nextSibling.nodeType === 3) t = (e.nextSibling.nodeValue || '').trim().slice(0, 80);
    return { lab, text: (t || '').trim() };
  }
  const hash = (s) => {
    let h = 5381;
    for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
    return (h >>> 0).toString(36);
  };

  function extractImages(docs) {
    if (!cfg.vision) return [];
    const out = [];
    const seen = new Set();
    for (const dInfo of docs) {
      const imgs = Array.from(dInfo.doc.body.querySelectorAll('img,canvas'));
      for (const node of imgs) {
        if (out.length >= 3) return out;
        if (node.closest('#frost-algo-host,nav,header,footer,[role="navigation"]')) continue;
        if (!shown(node)) continue;
        const r = node.getBoundingClientRect();
        if (r.width < 48 || r.height < 48) continue;
        try {
          if (node.tagName === 'CANVAS') {
            const url = node.toDataURL('image/png');
            const b64 = url.split(',')[1];
            if (b64 && b64.length < 400000 && !seen.has(b64.slice(0, 64))) {
              seen.add(b64.slice(0, 64));
              out.push({ mimeType: 'image/png', data: b64 });
            }
          } else if (node.complete && node.naturalWidth > 40) {
            const src = node.currentSrc || node.src || '';
            if (src.startsWith('data:image/')) {
              const m = /^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/.exec(src);
              if (m && m[2].length < 400000 && !seen.has(m[2].slice(0, 64))) {
                seen.add(m[2].slice(0, 64));
                out.push({ mimeType: m[1], data: m[2] });
              }
            } else {
              const scale = Math.min(1, 960 / node.naturalWidth);
              const cw = Math.max(1, Math.round(node.naturalWidth * scale));
              const ch = Math.max(1, Math.round(node.naturalHeight * scale));
              const cv = document.createElement('canvas');
              cv.width = cw; cv.height = ch;
              cv.getContext('2d').drawImage(node, 0, 0, cw, ch);
              const url = cv.toDataURL('image/jpeg', 0.8);
              const b64 = url.split(',')[1];
              if (b64 && b64.length < 350000 && !seen.has(b64.slice(0, 64))) {
                seen.add(b64.slice(0, 64));
                out.push({ mimeType: 'image/jpeg', data: b64 });
              }
            }
          }
        } catch (e) { /* tainted image */ }
      }
    }
    return out;
  }

  function collect() {
    const docs = getScanDocs();
    const docByDom = new Map(docs.map((d) => [d.doc, d]));
    const reg = new Map();
    const elId = new Map();
    const items = [];
    const claimed = new Set();
    const counters = new Map();
    let n = 0;
    const nth = (k) => { const c = counters.get(k) || 0; counters.set(k, c + 1); return c; };
    const rectOf = (e, dInfo) => {
      const r = e.getBoundingClientRect();
      return [Math.round(r.left + dInfo.ox), Math.round(r.top + dInfo.oy), Math.round(r.width), Math.round(r.height)];
    };
    const claimedAbove = (e) => { for (let p = e; p; p = p.parentElement) if (claimed.has(p)) return true; return false; };
    const containsClaimed = (e) => { for (const c of claimed) if (c !== e && e.contains(c)) return true; return false; };
    const add = (kind, e, click, label, dInfo, extra) => {
      const id = 'f' + (++n);
      const key = kind === 'dropzone' ? 'dropzone|#' + nth('dz') : kind + '|' + label + '|' + nth(kind + '|' + label);
      const ent = { id, el: e, click: click || e, kind, label, key, ox: dInfo.ox, oy: dInfo.oy };
      reg.set(id, ent);
      elId.set(e, id);
      if (click && click !== e) elId.set(click, id);
      claimed.add(e);
      if (click) claimed.add(click);
      items.push(Object.assign({ id, kind, label, rect: rectOf(click || e, dInfo) }, extra || {}));
      return ent;
    };
    const dragAncestor = (e) => {
      for (let p = e.parentElement; p; p = p.parentElement) {
        const i = elId.get(p);
        if (i && reg.get(i).kind === 'draggable') return true;
      }
      return false;
    };

    for (const dInfo of docs) {
      for (const ed of dInfo.doc.querySelectorAll('.monaco-editor')) {
        if (ed.classList.contains('typing-pattern') || ed.classList.contains('typing-editor')) continue;
        if (!shown(ed) || ed.closest('[aria-readonly="true"]')) continue;
        const api = monacoApi(ed);
        const val = (api && api.getValue ? api.getValue() : monacoText(ed)) || '';
        add('code', ed, ed, 'code editor', dInfo, { value: val });
      }

      const all = Array.from(dInfo.doc.body.querySelectorAll('*')).slice(0, 4000);
      for (const e of all) {
        if (SKIP_TAGS.has(e.tagName) || claimedAbove(e)) continue;
        if (e.closest('#frost-algo-host,.monaco-editor')) continue;
        const kind = classify(e);
        if (!kind || kind === 'button') continue;
        if (kind === 'input' || kind === 'textarea') {
          if (!shown(e) || e.disabled || e.readOnly) continue;
          const isCE = !('value' in e);
          add(kind, e, e, labelOfInput(e), dInfo, {
            value: (isCE ? e.textContent : e.value) || '',
            placeholder: e.placeholder || '',
            inputType: e.type || 'text'
          });
        } else if (kind === 'select') {
          if (!shown(e) || e.disabled) continue;
          add(kind, e, e, labelOfInput(e), dInfo, {
            options: Array.from(e.options).map((o) => o.text.trim()),
            selected: e.selectedOptions[0] ? e.selectedOptions[0].text.trim() : ''
          });
        } else if (kind === 'radio' || kind === 'checkbox') {
          const c = choiceLabel(e);
          const click = [c.lab, e].find((x) => x && shown(x));
          if (!click || e.disabled) continue;
          const checked = e.tagName === 'INPUT' ? e.checked : e.getAttribute('aria-checked') === 'true';
          add(kind, e, click, c.text, dInfo, { checked, group: e.name || '' });
          if (c.lab) claimed.add(c.lab);
        } else if (kind === 'option') {
          if (!shown(e)) continue;
          add(kind, e, e, normTxt(e, 80), dInfo, { selected: e.getAttribute('aria-selected') === 'true' });
        } else if (kind === 'draggable') {
          if (!shown(e) || dragAncestor(e)) continue;
          const img = e.querySelector('img');
          add(kind, e, e, normTxt(e, 80) || (img && img.alt) || e.getAttribute('aria-label') || '', dInfo);
        } else if (kind === 'dropzone') {
          if (!shown(e)) continue;
          add(kind, e, e, normTxt(e, 60), dInfo);
        }
      }

      const w = dInfo.doc.defaultView || window;
      const cur = new Map();
      const cursorOf = (e) => { if (!cur.has(e)) cur.set(e, w.getComputedStyle(e).cursor); return cur.get(e); };
      let nb = 0, nc = 0;
      const vpArea = innerWidth * innerHeight;
      for (const e of all) {
        if (SKIP_TAGS.has(e.tagName) || e.tagName === 'A' || claimedAbove(e)) continue;
        if (e.closest('#frost-algo-host,.monaco-editor')) continue;
        const role = e.getAttribute('role');
        const isBtn = e.tagName === 'BUTTON' || role === 'button' || (e.tagName === 'INPUT' && /^(button|submit)$/i.test(e.type));
        if (isBtn) {
          if (nb >= 25 || e.disabled || !shown(e) || inChrome(e)) continue;
          const label = normTxt(e, 60) || e.value || e.getAttribute('aria-label') || '';
          if (!label) continue;
          add('button', e, e, label, dInfo, { disabled: false });
          nb++;
          continue;
        }
        if (nc >= 60 || cursorOf(e) !== 'pointer') continue;
        if (e.parentElement && cursorOf(e.parentElement) === 'pointer') continue;
        if (inChrome(e) || containsClaimed(e) || !shown(e)) continue;
        const r = e.getBoundingClientRect();
        if (r.width * r.height > vpArea * 0.6) continue;
        const img = e.querySelector('img');
        // An icon-only clickable (no text of its own, e.g. a bare SVG checkmark or an empty "circle" to
        // connect) still has a nearby accessible name one level up, in the row/wrapper that holds it.
        const label = normTxt(e, 80) || (img && (img.alt || (img.getAttribute('src') || '').split('/').pop())) || (e.parentElement && normTxt(e.parentElement, 80)) || '';
        if (!label) continue;
        add('clickable', e, e, label, dInfo);
        nc++;
      }
    }

    const info = new Map(items.map((i) => [i.id, i]));
    for (const ent of reg.values()) {
      if (ent.kind !== 'draggable') continue;
      for (let p = ent.el.parentElement; p; p = p.parentElement) {
        const zid = elId.get(p);
        if (zid && reg.get(zid).kind === 'dropzone') { info.get(ent.id).in = zid; break; }
      }
    }

    const LIMIT = 9500;
    let out = '';
    const emitted = new Set();
    const mark = (id) => {
      const it = info.get(id);
      return ' ⟦' + id + ' ' + it.kind + (it.label ? ' "' + it.label.replace(/"/g, "'") + '"' : '') + '⟧ ';
    };
    function walk(node) {
      if (out.length > LIMIT) return;
      if (node.nodeType === 3) {
        const t = node.nodeValue.replace(/\s+/g, ' ');
        if (t.trim()) out += t; else if (out && !/\s$/.test(out)) out += ' ';
        return;
      }
      if (node.nodeType !== 1) return;
      const e = node;
      if (e.id === 'frost-algo-host') return;
      if (e.tagName === 'IFRAME') {
        try {
          if (e.contentDocument && e.contentDocument.body && docByDom.has(e.contentDocument)) {
            out += '\n[frame]\n';
            walk(e.contentDocument.body);
            out += '\n[/frame]\n';
          }
        } catch (x) { /* ignore */ }
        return;
      }
      if (SKIP_TAGS.has(e.tagName) || e.matches('nav,[role="navigation"],footer')) return;
      const id = elId.get(e);
      if (id) {
        if (emitted.has(id)) return;
        emitted.add(id);
        if (info.get(id).kind === 'dropzone') {
          out += ' ⟦' + id + ' dropzone⟧{';
          e.childNodes.forEach(walk);
          out += '} ';
        } else out += mark(id);
        return;
      }
      if (e.tagName === 'IMG') {
        out += ' [img: ' + (e.alt || (e.getAttribute('src') || '').split('/').pop().split('?')[0] || '?') + '] ';
        return;
      }
      const w = e.ownerDocument.defaultView || window;
      const cs = w.getComputedStyle(e);
      if (cs.display === 'none' || cs.visibility === 'hidden') return;
      const blk = !(cs.display.indexOf('inline') === 0 || cs.display === 'contents');
      if (blk) out += '\n';
      e.childNodes.forEach(walk);
      if (blk) out += '\n';
    }
    walk(document.body);
    const text = out.replace(/[ \t]+/g, ' ').replace(/ ?\n ?/g, '\n').replace(/\n{3,}/g, '\n\n').trim();

    let sigText = text;
    for (let k = 0; k < 6; k++) {
      const nx = sigText.replace(/⟦f\d+ dropzone⟧\{[^{}]*\}/g, '⟦dz⟧');
      if (nx === sigText) break;
      sigText = nx;
    }
    sigText = sigText.replace(/⟦[^⟧]*⟧/g, '⟦⟧').replace(/\b\d{1,2}:\d{2}(:\d{2})?\b/g, '');
    const sig = hash(sigText + '|' + items.filter((i) => i.kind !== 'dropzone' && i.kind !== 'button').map((i) => i.kind + ':' + i.label).sort().join(';'));
    const images = extractImages(docs);
    return { reg, items, text, sig, images, frames: docs.length - 1, answerable: items.some((i) => i.kind !== 'button') };
  }

  // ───────────────────────── Gemini API & Mini-Chat ─────────────────────────
  const SYS = `You solve interactive school exercises (programming, computer science, maths, logic) that are shown on a web page, for a student platform.
You receive JSON: {"page":{"url","title","text","hint?","retryContext?"},"elements":[...]} and optionally attached page images.
"text" is the visible page text. Interactive elements are marked inline as ⟦id kind "label"⟧ (a dropzone is ⟦id dropzone⟧{its current content}). "elements" is the catalog with state (value, checked, selected, options, in = dropzone id, rect = [x,y,w,h]).
If "retryContext" is provided, the previous attempt was marked wrong — carefully re-read the problem and output the corrected actions.
Work out the correct answer(s) and reply with ONLY one JSON object:
{"question":"<short restatement>","kind":"input|single|multi|dragdrop|matching|ordering|select|code|none","reasoning":"<max 25 words>","actions":[ ... ]}
Allowed actions (use only ids from the catalog, in the order they must be executed):
 {"op":"type","id":"<input/textarea/code id>","value":"<text or full code to enter>"}
 {"op":"select","id":"<select id>","value":"<visible option text>"}
 {"op":"click","id":"<radio/checkbox/option/clickable id>"}
 {"op":"drag","from":"<draggable id>","to":"<dropzone id, or another draggable id whose position it should take>"}
Rules:
- Be correct above all: compute maths, trace code, inspect attached images if any, and read the question carefully before answering.
- Single choice: one click on the right option. Multiple choice: click every correct option, nothing else. Skip options that already have the right state.
- Fill in the blank / text answers: one "type" per input, exact minimal answer (no extra words, keep code syntax and case exactly). Numbers without units unless asked.
- Code editor (kind="code"): one "type" with the complete, valid solution code preserving exact indentation and newlines.
- Drag and drop: one "drag" per draggable that must move, from the draggable to the dropzone it belongs in. Omit draggables that already sit in the right dropzone.
- Matching: if the items are draggable use "drag". If the UI matches by clicking, click the first item of a pair and then its partner, pair by pair.
- Ordering / sorting: output drags in the sequence that produces the final order.
- Never click navigation, menu, check, submit or next buttons; the app handles those itself. Only click buttons that are themselves the answer options.
- If there is no question to answer, return {"kind":"none","actions":[]}.
Answer in the language of the question. Output JSON only, no markdown.`;

  const callTimes = [];
  const modelBlock = new Map();
  function explainHttp(status, body) {
    const m = (body && body.error && body.error.message) || '';
    if (status === 400 && /api key/i.test(m)) return 'Gemini API açarı yanlışdır.';
    if (status === 403) return 'Gemini icazə vermədi (403): açarı və ya region məhdudiyyətini yoxla.';
    if (status === 429) return 'Gemini limiti doldu (429).';
    return 'Gemini xətası ' + status + (m ? ': ' + m.slice(0, 140) : '');
  }
  function retryAfterOf(j) {
    try {
      const d = ((j && j.error && j.error.details) || []).find((x) => x && x.retryDelay);
      if (d) { const m = String(d.retryDelay).match(/([\d.]+)s/); if (m) return Math.ceil(parseFloat(m[1])); }
    } catch (e) { /* ignore */ }
    const m2 = ((j && j.error && j.error.message) || '').match(/retry in ([\d.]+)s/i);
    return m2 ? Math.ceil(parseFloat(m2[1])) : 0;
  }
  async function callRawModel(model, body) {
    const url = 'https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(model) + ':generateContent';
    for (let attempt = 0; attempt < 2; attempt++) {
      let res;
      S.calls++; callTimes.push(Date.now()); updateStats();
      try {
        res = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-goog-api-key': cfg.key },
          body: JSON.stringify(body)
        });
      } catch (e) {
        throw Object.assign(new Error('Gemini-yə qoşulmaq alınmadı (şəbəkə və ya CSP məhdudiyyəti).'), { fatal: true });
      }
      let j = null;
      try { j = await res.json(); } catch (e) { /* not json */ }
      if (res.ok) {
        const resParts = j && j.candidates && j.candidates[0] && j.candidates[0].content && j.candidates[0].content.parts;
        const text = resParts ? resParts.map((p) => p.text || '').join('') : '';
        if (!text) throw new Error('Gemini boş cavab qaytardı.');
        return text;
      }
      if (res.status === 429) {
        throw Object.assign(new Error(explainHttp(429, j)), {
          status: 429,
          daily: /per.?day/i.test(JSON.stringify(j || {})),
          retryAfter: retryAfterOf(j)
        });
      }
      if (res.status >= 500 && attempt === 0) { await sleep(1500); continue; }
      throw Object.assign(new Error(explainHttp(res.status, j)), { status: res.status });
    }
    throw new Error('Gemini cavab vermədi.');
  }
  function parseJson(text) {
    const clean = text.trim().replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '');
    try { return JSON.parse(clean); } catch (e) { /* cut out object */ }
    const a = clean.indexOf('{'), b = clean.lastIndexOf('}');
    if (a >= 0 && b > a) {
      try { return JSON.parse(clean.slice(a, b + 1)); } catch (e) { /* fallthrough */ }
    }
    throw new Error('Gemini cavabı JSON deyil.');
  }
  async function runModelChain(makeBody) {
    const primary = String(cfg.model || '').trim().replace(/^models\//i, '').toLowerCase().replace(/\s+/g, '-') || DEFAULT_MODEL;
    const chain = [primary].concat(FALLBACK_MODELS.filter((m) => m !== primary));
    let soonest = Infinity;
    for (const m of chain) {
      const until = modelBlock.get(m) || 0;
      if (until > Date.now()) { if (until - Date.now() < 3500e3) soonest = Math.min(soonest, until); continue; }
      try { return await callRawModel(m, makeBody()); } catch (e) {
        if (e.status === 404 || (e.status === 400 && /model/i.test(e.message))) {
          modelBlock.set(m, Date.now() + 3600e3);
          log('dim', m + ' mövcud deyil, növbəti model…');
          continue;
        }
        if (e.status === 429) {
          const wait = e.daily ? 3600e3 : Math.max(20, e.retryAfter || 60) * 1000;
          modelBlock.set(m, Date.now() + wait);
          if (!e.daily) soonest = Math.min(soonest, Date.now() + wait);
          log('dim', m + ' limitdədir, növbəti model…');
          continue;
        }
        throw e;
      }
    }
    const secs = soonest < Infinity ? Math.max(5, Math.ceil((soonest - Date.now()) / 1000)) : 1800;
    S.pauseUntil = Date.now() + secs * 1000;
    throw Object.assign(new Error('Bütün modellər limitdədir. ' + (secs >= 1800 ? 'Gündəlik kvota bitib.' : secs + ' san sonra yenidən.')), { rateLimited: true, secs });
  }
  async function askGemini(task, retryContext) {
    const text = await runModelChain(() => {
      const payload = {
        page: {
          url: location.host + location.pathname,
          title: document.title,
          text: task.text,
          hint: cfg.customHint || undefined,
          retryContext: retryContext || undefined
        },
        elements: task.items
      };
      const parts = [{ text: JSON.stringify(payload) }];
      if (task.images && task.images.length) {
        for (const img of task.images) parts.push({ inlineData: { mimeType: img.mimeType, data: img.data } });
      }
      return {
        systemInstruction: { parts: [{ text: SYS }] },
        contents: [{ role: 'user', parts }],
        generationConfig: { responseMimeType: 'application/json' }
      };
    });
    return parseJson(text);
  }
  async function askChat(promptText) {
    return await runModelChain(() => ({
      systemInstruction: { parts: [{ text: 'You are a concise, helpful programming and CS tutor. Answer clearly and directly in the user\'s language.' }] },
      contents: [{ role: 'user', parts: [{ text: promptText }] }]
    }));
  }

  // ───────────────────────── Executor ─────────────────────────
  const center = (e) => { const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };
  const bringIntoView = (e) => { try { e.scrollIntoView({ block: 'center', inline: 'center' }); } catch (x) { /* ignore */ } };
  const ownerWin = (e) => (e && e.ownerDocument && e.ownerDocument.defaultView) || window;
  const mkPointer = (e, type, x, y, buttons) => new PointerEvent(type, { bubbles: true, cancelable: true, composed: true, view: ownerWin(e), clientX: x, clientY: y, pointerId: 1, pointerType: 'mouse', isPrimary: true, button: 0, buttons });
  const mkMouse = (e, type, x, y, buttons) => new MouseEvent(type, { bubbles: true, cancelable: true, composed: true, view: ownerWin(e), clientX: x, clientY: y, button: 0, buttons });

  // ───────────────────────── Ghost Cursor (visual trail of the bot's clicks/drags) ─────────────────────────
  const ghostCur = (function () {
    let node = null, curX = null, curY = null, raf = null;
    const suppressed = () => cfg.frosty || S.panic || REDUCED || S.destroyed;
    function ensure() { if (!node) { node = document.createElement('div'); node.className = 'ghostcur'; wrap.appendChild(node); } return node; }
    function paint(x, y) { const n = ensure(); n.style.transform = 'translate(' + x + 'px,' + y + 'px)'; n.style.opacity = '1'; curX = x; curY = y; }
    function setPos(x, y) { if (suppressed()) return; paint(x, y); }
    function moveTo(x, y, dur) {
      return new Promise((res) => {
        if (suppressed()) { curX = x; curY = y; return res(); }
        ensure();
        const sx = curX == null ? x : curX, sy = curY == null ? y : curY;
        if (sx === x && sy === y) { paint(x, y); return res(); }
        const t0 = performance.now(), d = Math.max(60, dur || 240);
        cancelAnimationFrame(raf);
        const frame = (now) => {
          const t = clamp((now - t0) / d, 0, 1);
          const k = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
          paint(sx + (x - sx) * k, sy + (y - sy) * k);
          if (t < 1 && !S.destroyed) raf = requestAnimationFrame(frame); else res();
        };
        raf = requestAnimationFrame(frame);
      });
    }
    function pulse() { if (suppressed() || !node) return; node.classList.remove('clk'); void node.offsetWidth; node.classList.add('clk'); }
    function hide() { if (node) node.style.opacity = '0'; }
    return { moveTo, setPos, pulse, hide };
  })();

  async function clickEl(e) {
    bringIntoView(e);
    await sleep(100);
    const c = center(e);
    await ghostCur.moveTo(c.x, c.y, 220);
    ghostCur.pulse();
    ['pointerover', 'pointerenter'].forEach((t) => e.dispatchEvent(mkPointer(e, t, c.x, c.y, 0)));
    ['mouseover', 'mouseenter', 'mousemove'].forEach((t) => e.dispatchEvent(mkMouse(e, t, c.x, c.y, 0)));
    e.dispatchEvent(mkPointer(e, 'pointerdown', c.x, c.y, 1));
    e.dispatchEvent(mkMouse(e, 'mousedown', c.x, c.y, 1));
    if (typeof e.focus === 'function') { try { e.focus({ preventScroll: true }); } catch (x) { /* ignore */ } }
    await sleep(35 + Math.random() * 55);
    e.dispatchEvent(mkPointer(e, 'pointerup', c.x, c.y, 0));
    e.dispatchEvent(mkMouse(e, 'mouseup', c.x, c.y, 0));
    e.click();
  }

  async function writeMonacoCode(ed, value) {
    bringIntoView(ed);
    await sleep(90);
    const cEd = center(ed);
    await ghostCur.moveTo(cEd.x, cEd.y, 220);
    ghostCur.pulse();
    S.lastCode = value;
    const api = monacoApi(ed);
    if (api && api.setValue) {
      if (api.getValue && api.getValue() === value) return false;
      api.setValue(value);
      return true;
    }
    const ta = ed.querySelector('textarea.inputarea');
    if (!ta) throw new Error('Monaco textarea tapılmadı');
    ta.focus({ preventScroll: true });
    const d = ed.ownerDocument;
    try { d.execCommand('selectAll', false); } catch (x) { /* ignore */ }
    try { d.execCommand('insertText', false, value); } catch (x) { /* ignore */ }
    return true;
  }

  async function typeInto(e, value) {
    bringIntoView(e);
    await sleep(90);
    const cIn = center(e);
    await ghostCur.moveTo(cIn.x, cIn.y, 220);
    ghostCur.pulse();
    if (value.includes('\n')) S.lastCode = value;
    e.focus({ preventScroll: true });
    const isCE = !('value' in e);
    const read = () => (isCE ? e.textContent : e.value);
    if (read() === value) return false;
    const w = ownerWin(e);
    let setter = null;
    if (!isCE) {
      const proto = e.tagName === 'TEXTAREA' ? w.HTMLTextAreaElement.prototype : w.HTMLInputElement.prototype;
      setter = Object.getOwnPropertyDescriptor(proto, 'value').set;
    }
    const write = (v) => { if (isCE) e.textContent = v; else setter.call(e, v); };
    write('');
    e.dispatchEvent(new Event('input', { bubbles: true }));
    if (value.length <= 60 && cfg.delay > 0) {
      let acc = '';
      for (const ch of value) {
        acc += ch;
        e.dispatchEvent(new KeyboardEvent('keydown', { key: ch, bubbles: true }));
        write(acc);
        e.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText', data: ch }));
        e.dispatchEvent(new KeyboardEvent('keyup', { key: ch, bubbles: true }));
        await sleep(cfg.humanize ? 16 + Math.random() * 34 : 10);
      }
    } else {
      write(value);
      e.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText', data: value }));
    }
    e.dispatchEvent(new Event('change', { bubbles: true }));
    await sleep(60);
    if (read() !== value) {
      e.focus();
      if (!isCE && e.select) e.select();
      try { e.ownerDocument.execCommand('insertText', false, value); } catch (x) { /* ignore */ }
      e.dispatchEvent(new Event('change', { bubbles: true }));
    }
    try { e.blur(); } catch (x) { /* ignore */ }
    return true;
  }

  async function selectOption(e, value) {
    if (e.tagName !== 'SELECT') throw new Error('bu element select deyil');
    const v = String(value).trim().toLowerCase();
    const opts = Array.from(e.options);
    const opt = opts.find((o) => o.text.trim().toLowerCase() === v)
      || opts.find((o) => o.value.toLowerCase() === v)
      || opts.find((o) => o.text.toLowerCase().indexOf(v) >= 0);
    if (!opt) throw new Error('variant tapılmadı: ' + value);
    bringIntoView(e);
    await sleep(90);
    const cSel = center(e);
    await ghostCur.moveTo(cSel.x, cSel.y, 220);
    ghostCur.pulse();
    e.focus({ preventScroll: true });
    Object.getOwnPropertyDescriptor(ownerWin(e).HTMLSelectElement.prototype, 'value').set.call(e, opt.value);
    e.dispatchEvent(new Event('input', { bubbles: true }));
    e.dispatchEvent(new Event('change', { bubbles: true }));
  }

  async function html5Drag(src, dst) {
    const dt = new DataTransfer();
    const a = center(src), b = center(dst);
    const w = ownerWin(src), d = src.ownerDocument;
    const ev = (t, x, y) => new DragEvent(t, { bubbles: true, cancelable: true, composed: true, view: w, clientX: x, clientY: y, dataTransfer: dt });
    await ghostCur.moveTo(a.x, a.y, 200);
    ghostCur.pulse();
    src.dispatchEvent(ev('dragstart', a.x, a.y));
    await sleep(50);
    await ghostCur.moveTo(b.x, b.y, 260);
    src.dispatchEvent(ev('drag', a.x, a.y));
    const hit = d.elementFromPoint(b.x, b.y);
    const tgt = hit && dst.contains(hit) ? hit : dst;
    tgt.dispatchEvent(ev('dragenter', b.x, b.y));
    tgt.dispatchEvent(ev('dragover', b.x, b.y));
    await sleep(60);
    tgt.dispatchEvent(ev('dragover', b.x, b.y));
    tgt.dispatchEvent(ev('drop', b.x, b.y));
    ghostCur.pulse();
    src.dispatchEvent(ev('dragend', b.x, b.y));
  }

  async function pointerDrag(src, dst) {
    const a = center(src), b = center(dst);
    const d = src.ownerDocument;
    const under = (x, y) => d.elementFromPoint(x, y) || d.body;
    await ghostCur.moveTo(a.x, a.y, 200);
    ghostCur.pulse();
    src.dispatchEvent(mkPointer(src, 'pointerdown', a.x, a.y, 1));
    src.dispatchEvent(mkMouse(src, 'mousedown', a.x, a.y, 1));
    await sleep(70);
    const steps = 16;
    for (let i = 1; i <= steps; i++) {
      const t = i / steps, k = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      const x = a.x + (b.x - a.x) * k, y = a.y + (b.y - a.y) * k;
      const tgt = under(x, y);
      tgt.dispatchEvent(mkPointer(tgt, 'pointermove', x, y, 1));
      tgt.dispatchEvent(mkMouse(tgt, 'mousemove', x, y, 1));
      ghostCur.setPos(x, y);
      await sleep(14 + Math.random() * 14);
    }
    const end = under(b.x, b.y);
    end.dispatchEvent(mkPointer(end, 'pointerup', b.x, b.y, 0));
    end.dispatchEvent(mkMouse(end, 'mouseup', b.x, b.y, 0));
    ghostCur.pulse();
  }

  async function dragTo(src, dst) {
    if (src === dst) return 'same';
    if (dst.contains(src)) return 'already';
    bringIntoView(src);
    await sleep(90);
    const rd = dst.getBoundingClientRect();
    if (rd.bottom < 0 || rd.top > innerHeight) { bringIntoView(dst); await sleep(90); }
    const snap = () => {
      const r = src.getBoundingClientRect();
      return { parent: src.parentElement, x: Math.round(r.left), y: Math.round(r.top), dl: dst.innerHTML.length };
    };
    const before = snap();
    const bodyBefore = hash(src.ownerDocument.body.innerHTML);
    const changed = () => {
      if (!src.isConnected || !dst.isConnected || dst.contains(src)) return true;
      const s = snap();
      return s.parent !== before.parent || Math.abs(s.x - before.x) > 3 || Math.abs(s.y - before.y) > 3 || s.dl !== before.dl;
    };
    const order = (src.draggable === true ? ['html5', 'pointer'] : ['pointer', 'html5']).concat(['click']);
    for (const m of order) {
      if (m === 'html5') await html5Drag(src, dst);
      else if (m === 'pointer') await pointerDrag(src, dst);
      else { await clickEl(src); await sleep(240); await clickEl(dst); }
      await sleep(360);
      if (changed()) return m;
    }
    return hash(src.ownerDocument.body.innerHTML) !== bodyBefore ? 'unverified' : 'nochange';
  }

  function isChecked(ent) {
    const e = ent.el;
    return e.tagName === 'INPUT' ? e.checked : e.getAttribute('aria-checked') === 'true';
  }

  async function doAction(a, get) {
    if (a.op === 'type') {
      const ent = get(a.id);
      if (ent.kind === 'code') {
        const changed = await writeMonacoCode(ent.el, a.value);
        return (changed ? 'kod yazıldı' : 'kod artıq düzdür') + ': ' + a.value.split('\n')[0].slice(0, 40);
      }
      const changed = await typeInto(ent.el, a.value);
      return (changed ? 'yazıldı' : 'artıq düzdür') + ': ' + (ent.label || ent.kind) + ' ← ' + a.value;
    }
    if (a.op === 'select') {
      const ent = get(a.id);
      await selectOption(ent.el, a.value);
      return 'seçildi: ' + (ent.label || 'select') + ' ← ' + a.value;
    }
    if (a.op === 'click') {
      const ent = get(a.id);
      if ((ent.kind === 'radio' || ent.kind === 'checkbox') && isChecked(ent)) return 'artıq seçilib: ' + ent.label;
      await clickEl(ent.click || ent.el);
      return 'klik: ' + (ent.label || ent.kind);
    }
    if (a.op === 'drag') {
      const s = get(a.from), d = get(a.to);
      const how = await dragTo(s.el, d.el);
      if (how === 'nochange') throw new Error('sürüşdürmə təsir etmədi: ' + (s.label || s.kind));
      return (how === 'already' ? 'artıq yerindədir: ' : how === 'unverified' ? 'sürüşdürüldü: ' : 'sürüşdürüldü (' + how + '): ') + (s.label || s.kind);
    }
    throw new Error('naməlum əməliyyat: ' + a.op);
  }

  function sanitize(actions, reg) {
    const out = [];
    if (!Array.isArray(actions)) return out;
    for (const a of actions) {
      if (!a || typeof a !== 'object') continue;
      const op = String(a.op || '').toLowerCase();
      if (op === 'drag' && reg.has(a.from) && reg.has(a.to)) out.push({ op, from: a.from, to: a.to });
      else if ((op === 'type' || op === 'select') && reg.has(a.id) && a.value !== undefined && a.value !== null) out.push({ op, id: a.id, value: String(a.value) });
      else if (op === 'click' && reg.has(a.id)) out.push({ op, id: a.id });
    }
    return out;
  }

  async function runActions(actions, task) {
    const keys = new Map();
    task.reg.forEach((v, id) => keys.set(id, v.key));
    let byKey = new Map();
    task.reg.forEach((v) => byKey.set(v.key, v));
    const get = (id) => {
      const key = keys.get(id);
      if (!key) throw new Error('naməlum id: ' + id);
      let ent = byKey.get(key);
      if (!ent || !ent.el.isConnected) {
        const t2 = collect();
        byKey = new Map();
        t2.reg.forEach((v) => byKey.set(v.key, v));
        ent = byKey.get(key);
      }
      if (!ent) throw new Error('element artıq səhifədə yoxdur (' + id + ')');
      return ent;
    };
    let ok = 0, fail = 0;
    for (const a of actions) {
      if (S.destroyed || S.abort) break;
      try { log('dim', await doAction(a, get)); ok++; }
      catch (e) { fail++; log('err', 'alınmadı: ' + e.message); }
      await sleep(jit(Math.max(0, cfg.delay) * 1000));
    }
    ghostCur.hide();
    return { ok, fail };
  }

  const SUBMIT_RX = /^(yoxla|cavabı yoxla|yoxlayın|təsdiq( et)?|göndər|cavabla|check|check answer|submit|verify)$/i;
  const NEXT_RX = /(növbəti|novbeti|davam et|davam|next|continue|sonrakı|bitir|finish)/i;
  const FINISH_RX = /(dərs bitdi|təbriklər|lesson complete|completed|100%)/i;
  const WRONG_RX = /(səhv|yanlış|düzdür deyil|yenidən yoxla|wrong|incorrect|try again|error)/i;

  function findButton(rx) {
    for (const dInfo of getScanDocs()) {
      const c = Array.from(dInfo.doc.querySelectorAll('button,[role="button"],input[type="submit"],input[type="button"]'));
      const hit = c.find((b) => !b.closest('#frost-algo-host') && !b.disabled && b.getAttribute('aria-disabled') !== 'true' && shown(b) && rx.test((normTxt(b, 40) || b.value || '').trim()));
      if (hit) return hit;
    }
    return null;
  }

  // Some lesson types use an icon-only div (no text, so the generic scanner skips it) as the single
  // check-and-advance control, e.g. <div type="done" data-qa-button-enabled="true">…svg…</div>.
  function findAdvanceButton(doc) {
    const scope = doc || document;
    const direct = scope.querySelector('[type="done"],[data-qa-id$="-button"][data-qa-button-enabled]');
    if (direct && shown(direct) && direct.getAttribute('data-qa-button-enabled') !== 'false' && direct.getAttribute('aria-disabled') !== 'true') return direct;
    return findButton(SUBMIT_RX) || findButton(NEXT_RX);
  }

  function detectWrongFeedback() {
    for (const dInfo of getScanDocs()) {
      const nodes = dInfo.doc.querySelectorAll('[class*="error"],[class*="wrong"],[class*="incorrect"],[class*="fail"],[role="alert"]');
      for (const n of nodes) {
        if (n.closest('#frost-algo-host') || !shown(n)) continue;
        const txt = normTxt(n, 140);
        if (txt && WRONG_RX.test(txt)) return txt;
      }
    }
    return '';
  }

  async function autoSubmit() {
    await sleep(jit(450 + cfg.delay * 250));
    let submitted = false, nextClicked = false, wrongHint = '';
    if (cfg.submit) {
      const b = findButton(SUBMIT_RX);
      if (b) {
        submitted = true;
        log('info', 'Yoxla düyməsi basılır');
        await clickEl(b);
        await sleep(1450);
        const nxt = findButton(NEXT_RX);
        if (!nxt) wrongHint = detectWrongFeedback();
      }
    }
    if (cfg.autoNext && !wrongHint) {
      const b2 = findButton(NEXT_RX);
      if (b2) {
        nextClicked = true;
        log('info', 'Növbəti düyməsi basılır');
        await clickEl(b2);
      }
    }
    return { submitted, nextClicked, wrongHint };
  }

  // ───────────────────────── Keyboard Trainer (local + iframe-aware) ─────────────────────────
  const AZ_CODE = { 'ə': ['Quote', 222], 'ü': ['KeyW', 87], 'ö': ['BracketLeft', 219], 'ğ': ['BracketRight', 221], 'ı': ['Semicolon', 186], 'ç': ['Comma', 188], 'ş': ['Period', 190], '.': ['Slash', 191], '-': ['Minus', 189], '=': ['Equal', 187], ' ': ['Space', 32], '\n': ['Enter', 13] };
  function keyFor(ch) {
    const lower = ch.toLocaleLowerCase('az');
    const hit = AZ_CODE[lower];
    let code = '', kc = 0;
    if (hit) { code = hit[0]; kc = hit[1]; }
    else if (/^[a-z]$/.test(lower)) { code = 'Key' + lower.toUpperCase(); kc = lower.toUpperCase().charCodeAt(0); }
    else if (/^[0-9]$/.test(ch)) { code = 'Digit' + ch; kc = 48 + Number(ch); }
    else kc = ch.charCodeAt(0);
    return { key: ch === '\n' ? 'Enter' : ch, code, kc, shift: ch !== lower, ch: ch.codePointAt(0) };
  }
  function fireKey(type, o, target) {
    const w = ownerWin(target);
    const ev = new KeyboardEvent(type, {
      key: o.key, code: o.code, keyCode: o.kc, which: o.kc,
      charCode: type === 'keypress' ? o.ch : 0,
      shiftKey: !!o.shift, bubbles: true, cancelable: true, composed: true, view: w
    });
    try {
      Object.defineProperty(ev, 'keyCode', { get: () => o.kc });
      Object.defineProperty(ev, 'which', { get: () => o.kc });
      if (type === 'keypress') Object.defineProperty(ev, 'charCode', { get: () => o.ch });
    } catch (x) { /* ignore */ }
    return target.dispatchEvent(ev);
  }
  function keyTarget(strat) {
    if (strat === 1) return document;
    if (strat === 2) return window;
    const a = document.activeElement;
    return (!a || a === host || a === document.documentElement) ? document.body : a;
  }
  async function pressChar(ch, strat, forced) {
    const o = keyFor(ch);
    const t = forced || keyTarget(strat || 0);
    if (o.shift) fireKey('keydown', { key: 'Shift', code: 'ShiftLeft', kc: 16, shift: true, ch: 0 }, t);
    const d = fireKey('keydown', o, t);
    const p = fireKey('keypress', o, t);
    if (d && p && ch !== '\n') {
      const w = ownerWin(t);
      if ((t.tagName === 'INPUT' || t.tagName === 'TEXTAREA') && !t.readOnly) {
        const proto = t.tagName === 'TEXTAREA' ? w.HTMLTextAreaElement.prototype : w.HTMLInputElement.prototype;
        Object.getOwnPropertyDescriptor(proto, 'value').set.call(t, t.value + ch);
        t.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText', data: ch }));
      } else if (t.isContentEditable) {
        try { t.ownerDocument.execCommand('insertText', false, ch); } catch (x) { /* ignore */ }
      }
    }
    fireKey('keyup', o, t);
    if (o.shift) fireKey('keyup', { key: 'Shift', code: 'ShiftLeft', kc: 16, shift: false, ch: 0 }, t);
  }
  function pressSpecial(name, t) {
    const map = { Backspace: ['Backspace', 8], Delete: ['Delete', 46] };
    const o = { key: name, code: map[name][0], kc: map[name][1], shift: false, ch: 0 };
    fireKey('keydown', o, t);
    fireKey('keyup', o, t);
  }
  function monacoText(ed) {
    const vl = ed.querySelector('.view-lines');
    if (!vl) return '';
    return Array.from(vl.querySelectorAll('.view-line'))
      .map((l) => ({ top: parseFloat(l.style.top) || 0, text: (l.textContent || '').replace(/\u00a0/g, ' ') }))
      .sort((a, b) => a.top - b.top)
      .map((l) => l.text).join('\n');
  }
  function monacoApi(domEl) {
    try {
      const w = ownerWin(domEl);
      const m = w.monaco;
      if (!m || !m.editor || !m.editor.getEditors) return null;
      return m.editor.getEditors().find((e) => e.getDomNode && e.getDomNode() === domEl) || null;
    } catch (x) { return null; }
  }
  function detectMonacoTyping() {
    for (const dInfo of getScanDocs()) {
      const pat = dInfo.doc.querySelector('.monaco-editor.typing-pattern');
      const edt = dInfo.doc.querySelector('.monaco-editor.typing-editor');
      if (!pat || !edt) continue;
      const ta = edt.querySelector('textarea.inputarea');
      if (!ta) continue;
      const pApi = monacoApi(pat);
      const target = (pApi && pApi.getValue ? pApi.getValue() : monacoText(pat)).replace(/\r\n/g, '\n');
      if (target.trim()) return { mode: 'monaco', pat, edt, ta, target, text: target, count: target.length, sig: hash('monaco:' + target) };
    }
    return null;
  }
  async function runMonacoTyping(tr) {
    const cps = clamp(Number(cfg.cps) || 11, 2, 40);
    const target = tr.target;
    const api = monacoApi(tr.edt);
    const read = () => (api && api.getValue ? api.getValue() : monacoText(tr.edt));
    let typed = read();
    if (!target.startsWith(typed)) {
      if (api && api.setValue) api.setValue('');
      else {
        tr.ta.focus({ preventScroll: true });
        for (let i = 0; i < typed.length + 2; i++) pressSpecial('Backspace', tr.ta);
        await sleep(280);
      }
      typed = read();
      if (!target.startsWith(typed)) throw new Error('Redaktoru təmizləmək alınmadı.');
    }
    log('info', 'Klaviatura məşqi: ' + (target.length - typed.length) + ' simvol, ' + cps + ' cps (0 API)');
    setStatus('act', 'YAZILIR…');
    try { tr.edt.scrollIntoView({ block: 'center' }); } catch (x) { /* ignore */ }
    let written = 0, fails = 0, viaApi = false;
    while (typed.length < target.length && !S.abort && !S.destroyed) {
      const ch = target[typed.length];
      if (tr.ta.ownerDocument.activeElement !== tr.ta) tr.ta.focus({ preventScroll: true });
      if (viaApi) api.trigger('frost', 'type', { text: ch }); else await pressChar(ch, 0, tr.ta);
      let now = typed;
      for (let w = 0; w < 20; w++) { await sleep(30); now = read(); if (now !== typed) break; }
      if (now === typed) {
        fails++;
        if (fails === 2 && api && api.trigger) {
          api.trigger('frost', 'type', { text: ch });
          await sleep(60);
          now = read();
          if (now !== typed) viaApi = true;
        }
        if (now === typed) {
          if (fails >= 4) throw new Error('Redaktor düymə basışlarını qəbul etmədi.');
          continue;
        }
      }
      fails = 0;
      if (!target.startsWith(now)) {
        if (api && api.setValue && target.startsWith(typed)) {
          api.setValue(typed);
          await sleep(80);
          now = read();
          if (!target.startsWith(now)) throw new Error('Redaktor gözlənilməz mətn yazdı.');
        } else throw new Error('Redaktor gözlənilməz mətn yazdı.');
      }
      typed = now;
      written++;
      await sleep(jit(1000 / cps) * (ch === ' ' ? 1.25 : 1));
    }
    log('ok', 'Yazıldı: ' + written + ' simvol');
    return written;
  }

  const LEAF_BAD = /^(SCRIPT|STYLE|NOSCRIPT|SVG|svg|INPUT|TEXTAREA|SELECT|BUTTON|KBD|A|OPTION|IMG|CANVAS|IFRAME|BR)$/;
  function isLeaf1(e) {
    if (e.children.length || LEAF_BAD.test(e.tagName)) return false;
    const t = e.textContent;
    if (!t || t.length !== 1) return false;
    if (e.closest('#frost-algo-host,button,[role="button"],kbd,a,nav,select,.monaco-editor')) return false;
    const cs = ownerWin(e).getComputedStyle(e);
    return cs.display !== 'none' && cs.visibility !== 'hidden';
  }
  function lcaOf(a, b) {
    const s = new Set();
    for (let p = a; p; p = p.parentElement) s.add(p);
    for (let p = b; p; p = p.parentElement) if (s.has(p)) return p;
    return a.ownerDocument.body;
  }
  function detectLeafTyping() {
    for (const dInfo of getScanDocs()) {
      const cand = [];
      for (const e of dInfo.doc.body.querySelectorAll('*')) {
        if (!isLeaf1(e) || /^[\s\u00a0]$/.test(e.textContent)) continue;
        const r = e.getBoundingClientRect();
        if (r.width < 1 || r.height < 1) continue;
        cand.push({ el: e, ch: e.textContent, top: r.top, bottom: r.bottom });
      }
      if (cand.length < 10) continue;
      cand.sort((a, b) => a.top - b.top);
      const clusters = [];
      for (const c of cand) {
        const last = clusters[clusters.length - 1];
        if (last && c.top <= last.bottom + 45) { last.items.push(c); last.bottom = Math.max(last.bottom, c.bottom); }
        else clusters.push({ items: [c], bottom: c.bottom });
      }
      let best = null;
      for (const cl of clusters) {
        const n = cl.items.length;
        if (n < 10) continue;
        const chars = cl.items.map((x) => x.ch);
        const letters = chars.filter((c) => /\p{L}/u.test(c)).length;
        const distinct = new Set(chars.map((c) => c.toLowerCase())).size;
        if (letters / n < 0.55 || distinct / n > 0.8) continue;
        if (!best || n > best.items.length) best = cl;
      }
      if (!best) continue;
      const ordered = best.items.map((x) => x.el).sort((a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
      const rootEl = lcaOf(ordered[0], ordered[ordered.length - 1]);
      const leaves = Array.from(rootEl.querySelectorAll('*')).filter(isLeaf1);
      if (leaves.length < 10) continue;
      const text = leaves.map((e) => e.textContent).join('');
      return { root: rootEl, leaves, text, sig: hash(text) };
    }
    return null;
  }
  function detectTyping() { return detectMonacoTyping() || detectLeafTyping(); }
  function styleSig(e) {
    const c = ownerWin(e).getComputedStyle(e);
    return [c.color, c.backgroundColor, c.fontWeight, c.textDecorationLine, c.borderTopWidth, c.borderTopColor, c.outlineWidth, c.boxShadow, c.opacity].join('|');
  }
  const CUR_RX = /(^|[-_\s])(cur|current|active|caret|cursor|next|focus|focused|now)($|[-_\s])/i;
  function currentIndex(leaves) {
    const cls = (e) => (typeof e.className === 'string' ? e.className : '');
    const hint = leaves.findIndex((e) => CUR_RX.test(cls(e)) || (e.parentElement && CUR_RX.test(cls(e.parentElement)) && e.parentElement.children.length === 1));
    if (hint >= 0) return hint;
    const sigs = leaves.map(styleSig);
    const last = sigs[sigs.length - 1];
    let u = sigs.length;
    while (u > 0 && sigs[u - 1] === last) u--;
    return u <= 1 ? 0 : u - 1;
  }
  function gapBetween(a, b) {
    try { const r = a.ownerDocument.createRange(); r.setStartAfter(a); r.setEndBefore(b); return r.toString(); }
    catch (e) { return ''; }
  }
  async function runTyping(tr) {
    if (tr.mode === 'monaco') return runMonacoTyping(tr);
    const cps = clamp(Number(cfg.cps) || 11, 2, 40);
    let leaves = tr.leaves;
    let k = currentIndex(leaves);
    log('info', 'Klaviatura məşqi: ' + leaves.length + ' simvol, ' + cps + ' cps (0 API)');
    setStatus('act', 'YAZILIR…');
    try {
      const inp = leaves[0].ownerDocument.querySelector('input:not([type="hidden"]):not([type="checkbox"]):not([type="radio"]):not([type="button"]):not([type="submit"]),textarea');
      if (inp) inp.focus({ preventScroll: true });
    } catch (x) { /* ignore */ }
    let strat = 0, blind = false, typed = 0, misses = 0;
    while (k < leaves.length && !S.abort && !S.destroyed) {
      const leaf = leaves[k];
      if (!leaf.isConnected) {
        const t2 = detectLeafTyping();
        if (!t2) break;
        leaves = t2.leaves;
        k = currentIndex(leaves);
        if (k >= leaves.length) break;
        continue;
      }
      let ch = leaf.textContent;
      if (ch === '\u00a0') ch = ' ';
      if (/^[↵⏎↩¶]$/.test(ch)) ch = '\n';
      const next = leaves[k + 1];
      const before = styleSig(leaf), beforeNext = next ? styleSig(next) : '';
      const advanced = () => !leaf.isConnected || styleSig(leaf) !== before || (next && next.isConnected && styleSig(next) !== beforeNext);
      const waitMoved = async () => { for (let w = 0; w < 10; w++) { await sleep(40); if (advanced()) return true; } return false; };
      await pressChar(ch, strat);
      let moved = blind || await waitMoved();
      if (!moved && typed === 0) {
        for (const s2 of [1, 2]) { await pressChar(ch, s2); if (await waitMoved()) { strat = s2; moved = true; break; } }
      }
      if (!moved) {
        misses++;
        if (typed === 0 || misses >= 3) { blind = true; log('err', 'Səhifə düymə basışına cavab verməyə bilər.'); }
      }
      typed++;
      if (next && /^[ \u00a0]$/.test(gapBetween(leaf, next))) { await sleep(jit(1000 / cps)); await pressChar(' ', strat); }
      k++;
      await sleep(jit(1000 / cps) * (ch === ' ' ? 1.25 : 1));
    }
    log('ok', 'Yazıldı: ' + typed + ' simvol');
    return typed;
  }
  function describeTyping() {
    const tr = detectTyping();
    if (!tr) return { found: false, monacoEditors: document.querySelectorAll('.monaco-editor').length };
    return tr.mode === 'monaco'
      ? { found: true, mode: 'monaco', chars: tr.count, text: tr.text.slice(0, 160) }
      : { found: true, mode: 'leaves', chars: tr.leaves.length, text: tr.text.slice(0, 160), currentIndex: currentIndex(tr.leaves) };
  }
  function hasFields() {
    for (const dInfo of getScanDocs()) {
      const any = Array.from(dInfo.doc.querySelectorAll('input:not([type="hidden"]):not([type="button"]):not([type="submit"]),textarea,select,[contenteditable="true"],.monaco-editor:not(.typing-pattern):not(.typing-editor)')).some((f) => !f.closest('#frost-algo-host') && shown(f) && !f.closest('.monaco-editor textarea'));
      if (any) return true;
    }
    return false;
  }

  // ───────────────────────── Reveal-on-submit inputs (0 API: type a probe, submit, read the leaked answer) ─────────────────────────
  // Some lesson types wrap the answer input in a container that carries a "correctvalue" attribute, empty
  // until the first check — after checking (right or wrong), the platform fills it in with the real answer.
  function findRevealInputs(doc) {
    const out = [];
    for (const sp of doc.querySelectorAll('[correctvalue]')) {
      if (sp.closest('#frost-algo-host')) continue;
      const inp = sp.querySelector('input,textarea');
      if (!inp || !shown(inp)) continue;
      if (inp.disabled || inp.getAttribute('data-qa-input-enabled') === 'false') continue;
      if (inp.getAttribute('verificationstatus') === 'correct' || inp.getAttribute('data-qa-input-status') === 'correct') continue;
      out.push({ span: sp, input: inp });
    }
    return out;
  }
  function detectRevealInputs() {
    for (const dInfo of getScanDocs()) {
      const items = findRevealInputs(dInfo.doc);
      if (items.length) return { items, doc: dInfo.doc };
    }
    return null;
  }
  const REVEAL_PROBE = 'FROST';
  async function trySolveRevealInput() {
    const found = detectRevealInputs();
    if (!found) return null;
    const { items, doc } = found;
    const readVal = (sp) => (sp.getAttribute('correctvalue') || '').trim();
    if (items.some((it) => !readVal(it.span))) {
      log('info', 'Yerli üsul (0 API): ' + items.length + ' boşluq, sınaq göndərilir…');
      for (const it of items) if (!readVal(it.span)) await typeInto(it.input, REVEAL_PROBE);
      const btn = findAdvanceButton(doc);
      if (!btn) throw new Error('İrəliləmə düyməsi tapılmadı (sınaq göndərilə bilmədi).');
      await clickEl(btn);
      for (let i = 0; i < 50 && !S.abort && !S.destroyed; i++) {
        await sleep(100);
        if (items.every((it) => readVal(it.span))) break;
      }
    }
    let filled = 0;
    for (const it of items) {
      const correct = readVal(it.span);
      if (!correct) continue;
      if ((it.input.value || '').trim().toLowerCase() !== correct.toLowerCase()) await typeInto(it.input, correct);
      filled++;
    }
    const missing = items.length - filled;
    if (missing > 0) throw new Error('Doğru cavab açılmadı (' + missing + '/' + items.length + ').');
    const btn2 = findAdvanceButton(doc);
    if (btn2) { await sleep(jit(300)); await clickEl(btn2); }
    return { total: items.length, filled };
  }

  // ───────────────────────── Ordering/matching puzzles that leak the pairing via a shared "activecolor" ─────────────────────────
  // Each row has a left item (data-qa-id="isItemRight-false") and a right item (data-qa-id="isItemRight-true"),
  // each holding a small circle with an "activecolor" — identical on both sides only for the correct pair.
  function findActiveColorPairs(doc) {
    const leftWraps = Array.from(doc.querySelectorAll('[data-qa-id="isItemRight-false"]'));
    const rightWraps = Array.from(doc.querySelectorAll('[data-qa-id="isItemRight-true"]'));
    if (!leftWraps.length || !rightWraps.length) return null;
    const side = (wraps) => wraps.map((w) => {
      const circle = w.querySelector('[activecolor]');
      return circle && shown(circle) ? { wrap: w, circle, color: circle.getAttribute('activecolor'), label: normTxt(w, 60) } : null;
    }).filter(Boolean);
    const lefts = side(leftWraps), rights = side(rightWraps);
    if (!lefts.length || !rights.length) return null;
    const used = new Set();
    const pairs = [];
    for (const l of lefts) {
      const r = rights.find((x) => x.color && x.color === l.color && !used.has(x));
      if (r) { used.add(r); pairs.push({ left: l, right: r }); }
    }
    return pairs.length ? pairs : null;
  }
  function detectOrderingPairs() {
    for (const dInfo of getScanDocs()) { const p = findActiveColorPairs(dInfo.doc); if (p) return p; }
    return null;
  }
  async function trySolveOrderingPairs() {
    for (const dInfo of getScanDocs()) {
      const pairs = findActiveColorPairs(dInfo.doc);
      if (!pairs) continue;
      const lineCount = () => dInfo.doc.querySelectorAll('svg path, svg line, svg polyline').length;
      log('info', 'Yerli üsul (0 API): sıralama/uyğunlaşdırma tapmacası, ' + pairs.length + ' cüt rəng-açarı ilə tapıldı…');
      let connected = 0;
      for (let i = 0; i < pairs.length; i++) {
        if (S.abort || S.destroyed) break;
        const p = pairs[i];
        const before = lineCount();
        await clickEl(p.left.circle);
        await sleep(160);
        await clickEl(p.right.circle);
        await sleep(jit(320));
        if (lineCount() <= before) {                      // click-click didn't draw a line: try a press-drag gesture instead
          await pointerDrag(p.left.circle, p.right.circle);
          await sleep(jit(320));
        }
        if (lineCount() > before) { connected++; log('dim', 'Bağlandı: ' + p.left.label + ' → ' + p.right.label); }
        else {
          log('dim', 'Cüt bağlanmadı (sxemi fərqli ola bilər): ' + p.left.label + ' → ' + p.right.label);
          if (i === 0) break;   // first pair already failed both click and drag: the whole mechanism is different, stop wasting time
        }
      }
      if (connected === 0) return null;   // couldn't drive this widget at all — let Gemini try as a fallback instead
      log('ok', 'Sıralama: ' + connected + '/' + pairs.length + ' cüt bağlandı (0 API)');
      if ((cfg.submit || cfg.autoNext) && !S.abort) await autoSubmit();
      return { total: pairs.length, connected };
    }
    return null;
  }

  // ───────────────────────── Solve Loop, Retry & Preview ─────────────────────────
  const answerCache = new Map();
  const toKeyActions = (acts, reg) => acts.map((a) => {
    const k = (id) => reg.get(id).key;
    return a.op === 'drag' ? { op: 'drag', from: k(a.from), to: k(a.to) } : { op: a.op, id: k(a.id), value: a.value };
  });
  function fromKeyActions(kacts, reg) {
    const byKey = new Map();
    reg.forEach((v) => byKey.set(v.key, v.id));
    const out = [];
    for (const a of kacts) {
      if (a.op === 'drag') {
        if (byKey.has(a.from) && byKey.has(a.to)) out.push({ op: 'drag', from: byKey.get(a.from), to: byKey.get(a.to) });
      } else if (byKey.has(a.id)) out.push(Object.assign({}, a, { id: byKey.get(a.id) }));
    }
    return out.length === kacts.length ? out : null;
  }
  function gateWait() {
    const now = Date.now();
    while (callTimes.length && now - callTimes[0] > 60000) callTimes.shift();
    const cap = Math.max(1, Number(cfg.maxPerMin) || 6);
    return callTimes.length < cap ? 0 : callTimes[0] + 60000 - now;
  }
  const btnSolve = $('#btnSolve');
  function setStopBtn(on) { btnSolve.textContent = on ? 'Dayandır' : 'İndi həll et'; btnSolve.classList.toggle('stop', on); }
  const idleText = () => (S.auto ? 'SUAL GÖZLƏNİLİR…' : 'HAZIR');
  const toIdleLater = () => setTimeout(() => { if (!S.busy && !S.destroyed) setStatus('idle', idleText()); }, 2600);

  async function solve(manual, pre, dryRun) {
    if (S.busy || S.destroyed) return 'skip';
    S.busy = true; S.abort = false; setStopBtn(true);
    try {
      setStatus('scan', 'SKAN EDİLİR…');
      await sleep(90);
      const tr = hasFields() ? null : detectTyping();
      if (tr && !dryRun) {
        const n = await runTyping(tr);
        if (n > 0) {
          S.solved++; S.lessonSolved++; updateStats(); playSfx('ok');
          if (cfg.confetti) confetti();
          toast('ok', 'Klaviatura məşqi tamamlandı (' + n + ' simvol)');
        }
        if ((cfg.submit || cfg.autoNext) && !S.abort) await autoSubmit();
        setStatus('ok', S.abort ? 'DAYANDIRILDI' : 'TAMAMLANDI');
        toIdleLater();
        return 'typing';
      }
      if (!dryRun) {
        try {
          const rv = await trySolveRevealInput();
          if (rv) {
            S.solved += rv.filled; S.lessonSolved += rv.filled; updateStats(); playSfx('ok');
            if (cfg.confetti) confetti();
            log('ok', 'Yerli üsulla həll edildi: ' + rv.filled + '/' + rv.total + ' boşluq (0 API)');
            toast('ok', 'Yerli üsulla həll edildi (API işlənmədi)');
            setStatus('ok', 'TAMAMLANDI (yerli)');
            toIdleLater();
            return 'ok';
          }
        } catch (e) {
          log('err', 'Yerli üsul alınmadı: ' + e.message);
          setStatus('err', 'XƏTA');
          toIdleLater();
          return 'error';
        }
        try {
          const op = await trySolveOrderingPairs();
          if (op) {
            S.solved++; S.lessonSolved++; updateStats(); playSfx('ok');
            if (cfg.confetti) confetti();
            toast('ok', 'Yerli üsulla həll edildi (API işlənmədi)');
            setStatus('ok', 'TAMAMLANDI (yerli)');
            toIdleLater();
            return 'ok';
          }
        } catch (e) {
          log('err', 'Sıralama tapmacası (yerli üsul) xətası: ' + e.message + ' — Gemini-yə keçilir.');
        }
      }
      if (!cfg.key) {
        flashKeyBox(); playSfx('err');
        log('err', 'Bu sual üçün Gemini API açarı lazımdır.');
        setStatus('idle', idleText());
        return 'nokey';
      }
      let task = pre || collect();
      if (!task.answerable) {
        if (S.auto && FINISH_RX.test(task.text.slice(0, 800))) {
          setAuto(false);
          log('ok', 'Dərs tamamlandı! Auto-Pilot dayandırıldı.');
          toast('ok', 'Dərs bitdi!');
        } else {
          log('dim', 'Ekranda cavablandırıla bilən sual tapılmadı.');
        }
        setStatus('idle', idleText());
        return 'none';
      }
      let actions = null;
      const cached = (manual || !cfg.skipSolved) ? null : answerCache.get(task.sig);
      if (cached) {
        actions = fromKeyActions(cached, task.reg);
        if (actions) { S.cacheHits++; updateStats(); log('info', 'Cavab keşdən götürüldü (0 API)'); }
      }
      if (!actions) {
        log('info', task.items.length + ' element' + (task.frames ? ' · ' + task.frames + ' frame' : '') + (task.images && task.images.length ? ' · ' + task.images.length + ' şəkil' : '') + ' göndərilir');
        setStatus('think', 'GEMINI DÜŞÜNÜR…');
        const t0 = performance.now();
        const res = await askGemini(task, null);
        const ms = Math.round(performance.now() - t0);
        actions = sanitize(res && res.actions, task.reg);
        const infoMsg = (res && res.kind ? res.kind : '?') + ' · ' + actions.length + ' əməliyyat · ' + ms + 'ms' + (res && res.reasoning ? ' · ' + String(res.reasoning).slice(0, 110) : '');
        log('ok', infoMsg);
        if (res && res.reasoning) toast('', res.reasoning);
        try { answerCache.set(task.sig, toKeyActions(actions, task.reg)); } catch (x) { /* ignore */ }
      }
      drawESP(task.items, actions, dryRun ? 6000 : 3500);
      if (dryRun) {
        actions.forEach((a) => log('info', '[ÖNİZLƏMƏ] ' + JSON.stringify(a)));
        setStatus('ok', 'ÖNİZLƏMƏ HAZIR');
        toIdleLater();
        return 'ok';
      }
      if (!actions.length) { setStatus('ok', 'CAVAB LAZIM DEYİL'); toIdleLater(); return 'none'; }
      setStatus('act', 'CAVAB YAZILIR…');
      ghost(true);
      let r = await runActions(actions, task);
      ghost(false);
      if ((cfg.submit || cfg.autoNext) && r.ok && !S.abort) {
        const sub = await autoSubmit();
        if (sub.wrongHint && cfg.autoRetry && !S.abort) {
          log('err', 'Səhv aşkarlandı ("' + sub.wrongHint.slice(0, 50) + '"). Özünü düzəltmə işə düşür…');
          setStatus('think', 'YENİDƏN DÜŞÜNÜR…');
          task = collect();
          const res2 = await askGemini(task, { previousActions: actions, feedback: sub.wrongHint });
          const acts2 = sanitize(res2 && res2.actions, task.reg);
          if (acts2.length) {
            log('info', 'Düzəliş: ' + acts2.length + ' əməliyyat');
            try { answerCache.set(task.sig, toKeyActions(acts2, task.reg)); } catch (x) { /* ignore */ }
            drawESP(task.items, acts2, 3000);
            setStatus('act', 'DÜZƏLİŞ YAZILIR…');
            ghost(true);
            r = await runActions(acts2, task);
            ghost(false);
            if ((cfg.submit || cfg.autoNext) && r.ok && !S.abort) await autoSubmit();
          }
        }
      }
      if (r.ok) {
        S.solved++; S.lessonSolved++; updateStats(); playSfx('ok');
        if (!r.fail && cfg.confetti) confetti();
      }
      setStatus(r.fail && !r.ok ? 'err' : 'ok', r.fail ? r.ok + ' UĞURLU, ' + r.fail + ' SƏHV' : 'TAMAMLANDI');
      toIdleLater();
      return r.fail ? 'partial' : 'ok';
    } catch (e) {
      ghost(false); playSfx('err');
      log('err', (e && e.message) || String(e));
      toast('err', (e && e.message) || 'Xəta');
      if (e && e.rateLimited) {
        setStatus('err', 'LİMİT: ' + (e.secs >= 1800 ? 'GÜNDƏLİK' : e.secs + 's'));
        return 'limit';
      }
      setStatus('err', 'XƏTA');
      return 'error';
    } finally {
      S.busy = false; ghost(false); setStopBtn(false);
    }
  }

  // ───────────────────────── Auto Watcher ─────────────────────────
  let mo = null, pollT = null, debT = null, cooldown = 0, warnedNoKey = false, gateLogged = 0;
  const attempts = new Map();
  function schedule(ms) { clearTimeout(debT); debT = setTimeout(tick, ms); }
  async function tick() {
    if (!S.auto || S.busy || S.destroyed || !S.unlocked || cfg.frosty) return;
    if (Date.now() < S.pauseUntil || Date.now() < cooldown) return;
    let key, task = null, tr = null;
    try {
      tr = hasFields() ? null : detectTyping();
      if (tr) key = 'typing:' + tr.sig;
      else { task = collect(); if (!task.answerable) return; key = task.sig; }
    } catch (e) { return; }
    const rec = attempts.get(key);
    if (cfg.skipSolved && rec && (rec.ok || rec.n >= 2 || Date.now() - rec.last < 12000)) return;
    const revealable = !tr && (!!detectRevealInputs() || !!detectOrderingPairs());
    if (!tr && !revealable) {
      if (!cfg.key) {
        if (!warnedNoKey) { warnedNoKey = true; log('err', 'API açarı yoxdur: yalnız klaviatura məşqləri və yerli üsul işləyir.'); }
        return;
      }
      if (!answerCache.has(key)) {
        const w = gateWait();
        if (w > 0) {
          schedule(Math.min(w + 300, 20000));
          if (Date.now() - gateLogged > 20000) {
            gateLogged = Date.now();
            log('dim', 'Dəqiqəlik limit: ' + Math.ceil(w / 1000) + ' san gözlənilir.');
          }
          return;
        }
      }
    }
    const st = await solve(false, task, false);
    cooldown = Date.now() + 2500;
    if (st === 'limit' || st === 'skip' || st === 'nokey') return;
    const r = attempts.get(key) || { n: 0, last: 0, ok: false };
    r.n++; r.last = Date.now(); r.ok = (st === 'ok' || st === 'typing' || st === 'none');
    attempts.set(key, r);
  }
  function startWatch() {
    if (mo) return;
    mo = new MutationObserver((ms) => { if (ms.every((m) => m.target === host)) return; schedule(900); });
    mo.observe(document.documentElement, { childList: true, subtree: true, characterData: true });
    pollT = setInterval(() => schedule(0), 3000);
  }
  function stopWatch() {
    if (mo) { mo.disconnect(); mo = null; }
    clearInterval(pollT); pollT = null;
    clearTimeout(debT);
  }
  function setAuto(on) {
    S.auto = on;
    setCheck($('#ckAuto'), on);
    el.autoCard.classList.toggle('live', on);
    el.hudAuto.textContent = on ? 'AUTO: ON' : 'AUTO: OFF';
    el.hudAuto.classList.toggle('on-badge', on);
    updatePill();
    if (on) {
      log('ok', 'Auto-Pilot aktivdir');
      setStatus('idle', 'SUAL GÖZLƏNİLİR…');
      warnedNoKey = false;
      startWatch();
      schedule(250);
    } else {
      S.abort = true;
      stopWatch();
      log('dim', 'Auto-Pilot dayandırıldı');
      setStatus('idle', 'HAZIR');
    }
  }

  // ───────────────────────── Diagnostics / Snapshot ─────────────────────────
  function snapshot() {
    const t = collect();
    const clone = document.body.cloneNode(true);
    clone.querySelectorAll('#frost-algo-host,script,style,svg,noscript,link,meta,iframe,canvas').forEach((n) => n.remove());
    clone.querySelectorAll('*').forEach((n) => {
      Array.from(n.attributes).forEach((a) => {
        if (!/^(class|id|draggable|role|type|name|placeholder|data-[\w-]+|aria-[\w-]+|for|contenteditable|tabindex|disabled|checked)$/.test(a.name)) n.removeAttribute(a.name);
        else if (a.value.length > 60) n.setAttribute(a.name, a.value.slice(0, 60));
      });
    });
    let html = clone.innerHTML.replace(/\s+/g, ' ');
    if (html.length > 14000) html = html.slice(0, 14000) + ' …[kəsildi]';
    return JSON.stringify({
      v: 4,
      page: location.host + location.pathname,
      found: t.items.map((i) => i.kind + ':' + i.label).slice(0, 80),
      frames: t.frames,
      images: t.images.length,
      typing: describeTyping(),
      text: t.text.slice(0, 2500),
      html
    }, null, 1);
  }

  // ───────────────────────── Settings Wiring + Presets & Slots ─────────────────────────
  function wireCheck(sel, prop, onChange) {
    const b = $(sel);
    setCheck(b, !!cfg[prop]);
    b.addEventListener('click', () => {
      playSfx('tick');
      cfg[prop] = !cfg[prop];
      setCheck(b, cfg[prop]);
      saveCfg();
      if (onChange) onChange(cfg[prop]);
    });
  }
  const sliderSyncers = [];
  function wireSlider(sel, prop, txtSel, fmtFn, onChange) {
    const r = $(sel), t = $(txtSel);
    const upd = () => { r.value = String(cfg[prop]); t.textContent = fmtFn(cfg[prop]); syncSliderFill(r); };
    sliderSyncers.push(upd);
    upd();
    r.addEventListener('input', () => {
      cfg[prop] = parseFloat(r.value);
      t.textContent = fmtFn(cfg[prop]);
      syncSliderFill(r);
      saveCfg();
      if (onChange) onChange(cfg[prop]);
    });
  }

  function syncAllControls() {
    el.apiKey.value = cfg.key || '';
    el.model.value = cfg.model || DEFAULT_MODEL;
    el.customHint.value = cfg.customHint || '';
    $('#selMenuKey').value = cfg.menuKey || 'Insert';
    $('#selSolveKey').value = cfg.solveKey || 'F8';
    $('#selPanicKey').value = cfg.panicKey || 'End';
    $('#scratchpad').value = cfg.scratchpad || '';
    $('#padLen').textContent = String((cfg.scratchpad || '').length);
    setCheck($('#ckSubmit'), !!cfg.submit);
    setCheck($('#ckAutoNext'), !!cfg.autoNext);
    setCheck($('#ckRetry'), !!cfg.autoRetry);
    setCheck($('#ckSkipSolved'), !!cfg.skipSolved);
    setCheck($('#ckHumanize'), !!cfg.humanize);
    setCheck($('#ckVision'), !!cfg.vision);
    setCheck($('#ckExplain'), !!cfg.explain);
    setCheck($('#ckRemember'), !!cfg.remember);
    setCheck($('#ckRgb'), !!cfg.rgbBar);
    setCheck($('#ckSnow'), !!cfg.snow);
    setCheck($('#ckHudWm'), !!cfg.hudWm);
    setCheck($('#ckEsp'), !!cfg.esp);
    setCheck($('#ckSounds'), !!cfg.sounds);
    setCheck($('#ckConfetti'), !!cfg.confetti);
    setCheck($('#ckFrosty'), !!cfg.frosty);
    applyUnlockCopy(cfg.unlockCopy);
    sliderSyncers.forEach((fn) => fn());
    syncKeyState();
    syncModelChips();
    applyVisuals();
  }

  function syncModelChips() {
    const cur = (cfg.model || DEFAULT_MODEL).trim();
    $$('#modelChips .chip').forEach((c) => c.classList.toggle('on', c.dataset.m === cur));
  }
  function syncKeyState() {
    const k = (cfg.key || '').trim();
    el.keyState.textContent = k ? 'hazır (' + k.length + ' sim)' : 'boş';
    el.keyState.style.color = k ? 'var(--ok)' : 'var(--dim)';
  }

  el.apiKey.addEventListener('input', () => { cfg.key = el.apiKey.value.trim(); saveCfg(); S.pauseUntil = 0; syncKeyState(); });
  el.model.addEventListener('input', () => { cfg.model = el.model.value.trim() || DEFAULT_MODEL; saveCfg(); syncModelChips(); });
  el.customHint.addEventListener('input', () => { cfg.customHint = el.customHint.value.trim(); saveCfg(); });
  $$('#modelChips .chip').forEach((c) => c.addEventListener('click', () => {
    playSfx('tick');
    cfg.model = c.dataset.m;
    el.model.value = cfg.model;
    saveCfg();
    syncModelChips();
  }));
  $('#eye').addEventListener('click', () => { playSfx('tick'); el.apiKey.type = el.apiKey.type === 'password' ? 'text' : 'password'; });

  $('#ckAuto').addEventListener('click', () => { playSfx('tick'); setAuto(!S.auto); });
  wireCheck('#ckSubmit', 'submit');
  wireCheck('#ckAutoNext', 'autoNext');
  wireCheck('#ckRetry', 'autoRetry');
  wireCheck('#ckSkipSolved', 'skipSolved');
  wireCheck('#ckHumanize', 'humanize');
  wireCheck('#ckVision', 'vision');
  wireCheck('#ckExplain', 'explain');
  wireCheck('#ckRemember', 'remember');
  wireCheck('#ckRgb', 'rgbBar', () => applyVisuals());
  wireCheck('#ckSnow', 'snow', () => ensureSnow());
  wireCheck('#ckHudWm', 'hudWm', () => applyVisuals());
  wireCheck('#ckEsp', 'esp', (v) => { if (!v) clearESP(); });
  wireCheck('#ckSounds', 'sounds');
  wireCheck('#ckConfetti', 'confetti');
  wireCheck('#ckUnlockCopy', 'unlockCopy', (v) => {
    applyUnlockCopy(v);
    log('info', 'Copy/Paste bloku ' + (v ? 'açıldı' : 'normala qaytarıldı'));
  });
  wireCheck('#ckFrosty', 'frosty', applyFrosty);

  wireSlider('#delay', 'delay', '#delayTxt', (v) => Number(v).toFixed(1) + ' s');
  wireSlider('#limit', 'maxPerMin', '#limitTxt', (v) => Math.round(v) + ' / dəq');
  wireSlider('#cps', 'cps', '#cpsTxt', (v) => Math.round(v) + ' cps');
  wireSlider('#rngOpacity', 'opacity', '#opTxt', (v) => Math.round(v) + '%', () => applyVisuals());
  wireSlider('#rngWm', 'wmAlpha', '#wmTxt', (v) => Math.round(v) + '%', () => applyVisuals());

  syncAllControls();
  updateStats();

  $('#selMenuKey').addEventListener('change', (e) => { cfg.menuKey = e.target.value; saveCfg(); applyVisuals(); });
  $('#selSolveKey').addEventListener('change', (e) => { cfg.solveKey = e.target.value; saveCfg(); });
  $('#selPanicKey').addEventListener('change', (e) => { cfg.panicKey = e.target.value; saveCfg(); applyVisuals(); });

  // Presets & Slots
  function applyPreset(name, patch) {
    playSfx('tick');
    Object.assign(cfg, patch);
    saveCfg();
    syncAllControls();
    log('ok', 'Preset tətbiq olundu: ' + name);
    toast('ok', 'Preset: ' + name);
  }
  $('#preLegit').addEventListener('click', () => applyPreset('Legit', { delay: 1.4, cps: 9, humanize: true, submit: true, autoNext: false, autoRetry: true }));
  $('#preRage').addEventListener('click', () => applyPreset('Rage', { delay: 0.1, cps: 34, humanize: false, submit: true, autoNext: true, autoRetry: true }));
  $('#preManual').addEventListener('click', () => applyPreset('Manual', { delay: 0.6, cps: 14, humanize: true, submit: false, autoNext: false, autoRetry: false }));

  function readSlots() { try { return JSON.parse(localStorage.getItem(SLOTS_STORE) || '{}') || {}; } catch (e) { return {}; } }
  $$('[data-save-slot]').forEach((b) => b.addEventListener('click', () => {
    playSfx('tick');
    const id = b.dataset.saveSlot;
    const slots = readSlots();
    const copy = Object.assign({}, cfg);
    delete copy.key;
    delete copy.frosty;
    slots[id] = copy;
    try { localStorage.setItem(SLOTS_STORE, JSON.stringify(slots)); } catch (e) { /* ignore */ }
    toast('ok', 'Slot ' + id + ' saxlandı');
    log('ok', 'Config Slot ' + id + ' yadda saxlandı.');
  }));
  $$('[data-load-slot]').forEach((b) => b.addEventListener('click', () => {
    playSfx('tick');
    const id = b.dataset.loadSlot;
    const slots = readSlots();
    if (!slots[id]) { toast('err', 'Slot ' + id + ' boşdur'); return; }
    Object.assign(cfg, slots[id]);
    saveCfg();
    syncAllControls();
    toast('ok', 'Slot ' + id + ' yükləndi');
    log('ok', 'Config Slot ' + id + ' yükləndi.');
  }));

  btnSolve.addEventListener('click', () => {
    playSfx('tick');
    if (S.busy) { S.abort = true; log('dim', 'Dayandırılır…'); }
    else solve(true, null, false);
  });
  $('#btnPreview').addEventListener('click', () => { playSfx('tick'); solve(true, null, true); });
  $('#btnClearLog').addEventListener('click', () => { playSfx('tick'); el.log.textContent = ''; });
  $('#btnClearCache').addEventListener('click', () => {
    playSfx('tick');
    answerCache.clear();
    attempts.clear();
    log('info', 'Keş və cəhd tarixçəsi sıfırlandı.');
    toast('ok', 'Keş təmizləndi');
  });
  $('#btnCopyCode').addEventListener('click', async () => {
    playSfx('tick');
    if (!S.lastCode) { toast('err', 'Hələ kod yazılmayıb'); return; }
    try { await navigator.clipboard.writeText(S.lastCode); toast('ok', 'Son kod kopyalandı'); }
    catch (e) { log('err', 'Panoya yazmaq olmadı.'); }
  });
  $('#btnSnap').addEventListener('click', async () => {
    playSfx('tick');
    const txt = snapshot();
    try { await navigator.clipboard.writeText(txt); toast('ok', 'Snapshot kopyalandı'); log('ok', 'DOM snapshot panoya kopyalandı.'); }
    catch (e) { log('err', 'Kopyalamaq olmadı (konsolda __frost_algo__.snapshot() yazın).'); }
  });
  $('#btnTestApi').addEventListener('click', async () => {
    playSfx('tick');
    if (!cfg.key) { flashKeyBox(); log('err', 'Əvvəlcə API açarını yaz.'); return; }
    const m = String(cfg.model || DEFAULT_MODEL).trim();
    log('info', 'API yoxlanılır (' + m + ')…');
    try {
      const res = await fetch('https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(m) + '?key=' + encodeURIComponent(cfg.key));
      if (res.ok) { playSfx('ok'); log('ok', 'API açarı və model (' + m + ') işləkdir!'); toast('ok', 'API OK'); }
      else { const j = await res.json().catch(() => ({})); playSfx('err'); log('err', explainHttp(res.status, j)); }
    } catch (e) { playSfx('err'); log('err', 'Şəbəkə xətası: Gemini API əlçatan deyil.'); }
  });

  $('#btnScanEsp').addEventListener('click', () => {
    playSfx('tick');
    const t = collect();
    drawESP(t.items, null, 4500);
    const counts = {};
    t.items.forEach((i) => { counts[i.kind] = (counts[i.kind] || 0) + 1; });
    const desc = Object.keys(counts).map((k) => k + ':' + counts[k]).join(' · ') || 'element tapılmadı';
    $('#scanSummary').textContent = desc + (t.frames ? ' · frame:' + t.frames : '') + (t.images.length ? ' · img:' + t.images.length : '');
    log('info', 'Skan: ' + desc);
  });
  $('#btnTypingNow').addEventListener('click', () => {
    playSfx('tick');
    const tr = detectTyping();
    if (!tr) { log('err', 'Ekranda klaviatura məşqi tapılmadı.'); toast('err', 'Klaviatura məşqi yoxdur'); return; }
    solve(true, null, false);
  });
  $('#btnConfetti').addEventListener('click', () => { playSfx('ok'); confetti(); });

  $('#btnExportCfg').addEventListener('click', async () => {
    playSfx('tick');
    const safe = Object.assign({}, cfg, { key: '', frosty: false });
    const txt = JSON.stringify(safe, null, 2);
    try { await navigator.clipboard.writeText(txt); toast('ok', 'Config JSON kopyalandı'); log('ok', 'Config JSON kopyalandı.'); }
    catch (e) { log('err', 'Panoya yazmaq alınmadı.'); }
  });
  $('#btnImportCfg').addEventListener('click', () => {
    playSfx('tick');
    const raw = prompt('Config JSON-u yapışdır:');
    if (!raw) return;
    try {
      const obj = JSON.parse(raw);
      delete obj.key;
      delete obj.frosty;
      Object.assign(cfg, obj);
      saveCfg();
      syncAllControls();
      toast('ok', 'Config bərpa olundu');
      log('ok', 'Config JSON tətbiq edildi.');
    } catch (e) { toast('err', 'Yanlış JSON'); log('err', 'Config JSON oxunmadı.'); }
  });

  // ───────────────────────── Tools: Mini Chat, Scratchpad, Bitwise, ASCII ─────────────────────────
  async function sendMiniChat() {
    const inp = $('#chatIn'), out = $('#chatOut');
    const q = inp.value.trim();
    if (!q) return;
    if (!cfg.key) { flashKeyBox(); out.textContent = 'Əvvəlcə Solver tabında Gemini API açarını daxil et.'; return; }
    playSfx('tick');
    out.textContent = 'Gemini düşünür…';
    try {
      const ans = await askChat(q);
      out.textContent = ans.trim();
      playSfx('ok');
    } catch (e) {
      out.textContent = 'Xəta: ' + ((e && e.message) || String(e));
      playSfx('err');
    }
  }
  $('#btnChat').addEventListener('click', sendMiniChat);
  $('#chatIn').addEventListener('keydown', (e) => { if (e.key === 'Enter') sendMiniChat(); });

  $('#scratchpad').addEventListener('input', (e) => {
    cfg.scratchpad = e.target.value;
    $('#padLen').textContent = String(cfg.scratchpad.length);
    saveCfg();
  });

  function updateBitwise() {
    const a = parseInt($('#bwA').value, 10) || 0;
    const b = parseInt($('#bwB').value, 10) || 0;
    const op = $('#bwOp').value;
    let res = 0;
    if (op === '&') res = a & b;
    else if (op === '|') res = a | b;
    else if (op === '^') res = a ^ b;
    else if (op === '<<') res = a << b;
    else if (op === '>>') res = a >> b;
    $('#bwOut').textContent = 'DEC: ' + res + ' | BIN: ' + (res >>> 0).toString(2) + ' | HEX: 0x' + (res >>> 0).toString(16).toUpperCase();
  }
  $('#bwA').addEventListener('input', updateBitwise);
  $('#bwB').addEventListener('input', updateBitwise);
  $('#bwOp').addEventListener('change', updateBitwise);
  updateBitwise();

  $('#ascChar').addEventListener('input', (e) => {
    const v = e.target.value;
    if (!v) { $('#ascDec').value = ''; $('#ascHex').textContent = 'HEX: — · BIN: —'; return; }
    const codes = Array.from(v).map((c) => c.codePointAt(0));
    $('#ascDec').value = codes.join(' ');
    $('#ascHex').textContent = 'HEX: ' + codes.map((c) => c.toString(16).toUpperCase()).join(' ') + ' · BIN: ' + codes.map((c) => c.toString(2).padStart(8, '0')).join(' ');
  });
  $('#ascDec').addEventListener('input', (e) => {
    const nums = e.target.value.trim().split(/[\s,]+/).filter(Boolean).map((n) => parseInt(n, 10)).filter((n) => !isNaN(n) && n >= 0 && n <= 1114111);
    if (!nums.length) { $('#ascChar').value = ''; $('#ascHex').textContent = 'HEX: — · BIN: —'; return; }
    $('#ascChar').value = nums.map((n) => String.fromCodePoint(n)).join('');
    $('#ascHex').textContent = 'HEX: ' + nums.map((c) => c.toString(16).toUpperCase()).join(' ') + ' · BIN: ' + nums.map((c) => c.toString(2).padStart(8, '0')).join(' ');
  });

  // ───────────────────────── Tools: Truth Table + Number Bases ─────────────────────────
  const LG = (function () {
    const WORDS = { and: 'and', 'və': 'and', ve: 'and', or: 'or', veya: 'or', 'vəya': 'or', not: 'not', deyil: 'not', 'dəyil': 'not', yox: 'not', xor: 'xor', nand: 'nand', nor: 'nor', xnor: 'xnor', imp: 'imp', eqv: 'eqv', 'true': 1, 'false': 0, 'doğru': 1, yalan: 0 };
    const SYMS = [['<->', 'eqv'], ['<=>', 'eqv'], ['↔', 'eqv'], ['⇔', 'eqv'], ['->', 'imp'], ['=>', 'imp'], ['→', 'imp'], ['⇒', 'imp'], ['&&', 'and'], ['||', 'or'], ['==', 'eqv'], ['&', 'and'], ['∧', 'and'], ['*', 'and'], ['·', 'and'], ['|', 'or'], ['∨', 'or'], ['+', 'or'], ['!', 'not'], ['~', 'not'], ['¬', 'not'], ['^', 'xor'], ['⊕', 'xor'], ['⊼', 'nand'], ['⊽', 'nor'], ['(', '('], [')', ')'], ['=', 'eqv']];
    const SHOW = { and: '∧', or: '∨', xor: '⊕', nand: '⊼', nor: '⊽', imp: '→', eqv: '↔' };
    const fail = (msg, pos) => Object.assign(new Error(msg + (pos != null ? ' (mövqe ' + (pos + 1) + ')' : '')), { logic: true });

    function tokenize(src) {
      const out = [];
      let i = 0;
      while (i < src.length) {
        if (/\s/.test(src[i])) { i++; continue; }
        const hit = SYMS.find((s) => src.startsWith(s[0], i));
        if (hit) { out.push({ t: hit[1], pos: i }); i += hit[0].length; continue; }
        const m = /^(?:[\p{L}_][\p{L}\p{N}_]*|\d+)/u.exec(src.slice(i));
        if (!m) throw fail('Tanınmayan simvol "' + src[i] + '"', i);
        const w = m[0];
        const key = WORDS[w.toLowerCase()] !== undefined ? w.toLowerCase() : w.toLocaleLowerCase('az');
        if (/^\d+$/.test(w)) {
          if (w !== '0' && w !== '1') throw fail('Yalnız 0 və 1 sabitləri olar', i);
          out.push({ t: 'const', v: w === '1', pos: i });
        } else if (WORDS[key] === 1 || WORDS[key] === 0) out.push({ t: 'const', v: WORDS[key] === 1, pos: i });
        else if (WORDS[key]) out.push({ t: WORDS[key], pos: i });
        else out.push({ t: 'var', n: w, pos: i });
        i += w.length;
      }
      return out;
    }

    function parse(tokens) {
      let p = 0;
      const more = () => p < tokens.length;
      function atom() {
        const k = tokens[p];
        if (!k) throw fail('İfadə tamamlanmayıb');
        if (k.t === 'var') { p++; return { t: 'var', n: k.n }; }
        if (k.t === 'const') { p++; return { t: 'const', v: k.v }; }
        if (k.t === 'not') { p++; return { t: 'not', a: atom() }; }
        if (k.t === '(') {
          p++;
          const e = eqv();
          if (!tokens[p] || tokens[p].t !== ')') throw fail('")" çatışmır', k.pos);
          p++;
          return e;
        }
        throw fail('Burada operator gözlənilmirdi', k.pos);
      }
      const level = (ops, next, map) => function () {
        let l = next();
        while (tokens[p] && ops.indexOf(tokens[p].t) >= 0) {
          const op = tokens[p++].t;
          l = { t: 'bin', op: (map && map[op]) || op, a: l, b: next() };
        }
        return l;
      };
      const and_ = level(['and', 'nand'], atom);
      const xor_ = level(['xor', 'xnor'], and_, { xnor: 'eqv' });
      const or_ = level(['or', 'nor'], xor_);
      function imp_() {
        const l = or_();
        if (tokens[p] && tokens[p].t === 'imp') { p++; return { t: 'bin', op: 'imp', a: l, b: imp_() }; }
        return l;
      }
      const eqv = level(['eqv'], imp_);
      const ast = eqv();
      if (more()) throw fail('Artıq simvol', tokens[p].pos);
      return ast;
    }

    function ev(n, env) {
      if (n.t === 'var') return env[n.n];
      if (n.t === 'const') return n.v;
      if (n.t === 'not') return !ev(n.a, env);
      const a = ev(n.a, env), b = ev(n.b, env);
      switch (n.op) {
        case 'and': return a && b;
        case 'or': return a || b;
        case 'xor': return a !== b;
        case 'nand': return !(a && b);
        case 'nor': return !(a || b);
        case 'imp': return !a || b;
        default: return a === b;
      }
    }
    function str(n) {
      const w = (x) => (x.t === 'bin' ? '(' + str(x) + ')' : str(x));
      if (n.t === 'var') return n.n;
      if (n.t === 'const') return n.v ? '1' : '0';
      if (n.t === 'not') return '¬' + w(n.a);
      return w(n.a) + ' ' + SHOW[n.op] + ' ' + w(n.b);
    }

    function table(src) {
      if (!src.trim()) throw fail('İfadə yaz');
      const ast = parse(tokenize(src));
      const vars = [], cols = [], seen = new Set();
      (function walk(n) {
        if (n.t === 'var') { if (vars.indexOf(n.n) < 0) vars.push(n.n); return; }
        if (n.t === 'const') return;
        walk(n.a);
        if (n.t === 'bin') walk(n.b);
        const label = str(n);
        if (!seen.has(label)) { seen.add(label); cols.push({ label, node: n }); }
      })(ast);
      if (!cols.length) cols.push({ label: str(ast), node: ast });
      if (vars.length > 8) throw fail('Ən çox 8 dəyişən dəstəklənir');
      const shownCols = cols.length > 10 ? [cols[cols.length - 1]] : cols;
      const n = 1 << vars.length;
      const rows = [];
      for (let r = 0; r < n; r++) {
        const env = {};
        vars.forEach((v, i) => { env[v] = !!((r >> (vars.length - 1 - i)) & 1); });
        rows.push({ vars: vars.map((v) => (env[v] ? 1 : 0)), vals: shownCols.map((c) => (ev(c.node, env) ? 1 : 0)) });
      }
      return { vars, cols: shownCols.map((c) => c.label), rows };
    }
    return { table };
  })();

  (function logicUi() {
    const input = $('#lgExpr'), out = $('#lgOut'), err = $('#lgErr'), acts = $('#lgActs'), info = $('#lgInfo');
    let last = null;
    function run(showErr) {
      const src = input.value;
      err.textContent = '';
      if (!src.trim()) { out.hidden = true; acts.hidden = true; return; }
      try {
        const t = LG.table(src);
        last = t;
        out.textContent = '';
        const tbl = document.createElement('table');
        tbl.className = 'tbl';
        const hr = tbl.createTHead().insertRow();
        t.vars.forEach((v) => { const th = document.createElement('th'); th.textContent = v; hr.appendChild(th); });
        t.cols.forEach((c, i) => { const th = document.createElement('th'); th.textContent = c; if (i === t.cols.length - 1) th.className = 'res'; hr.appendChild(th); });
        const body = tbl.createTBody();
        t.rows.forEach((r) => {
          const tr = body.insertRow();
          r.vars.forEach((v) => { const td = tr.insertCell(); td.textContent = v; td.className = v ? 't1' : 't0'; });
          r.vals.forEach((v, i) => { const td = tr.insertCell(); td.textContent = v; td.className = (v ? 't1' : 't0') + (i === r.vals.length - 1 ? ' res' : ''); });
        });
        out.appendChild(tbl);
        out.hidden = false; acts.hidden = false;
        const fin = t.rows.map((r) => r.vals[r.vals.length - 1]);
        const ones = fin.reduce((a, b) => a + b, 0);
        info.textContent = ones === fin.length ? 'Tautologiya (1)' : ones === 0 ? 'Ziddiyyət (0)' : ones + '/' + fin.length + ' sətirdə 1';
      } catch (e) {
        out.hidden = true; acts.hidden = true; last = null;
        if (showErr || !(e && e.logic)) err.textContent = (e && e.message) || String(e);
      }
    }
    input.addEventListener('input', () => run(false));
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') run(true); });
    $('#lgGo').addEventListener('click', () => { playSfx('tick'); run(true); });
    $('#lgCopy').addEventListener('click', async () => {
      if (!last) return;
      const text = [last.vars.concat(last.cols).join('\t')].concat(last.rows.map((r) => r.vars.concat(r.vals).join('\t'))).join('\n');
      try { await navigator.clipboard.writeText(text); toast('ok', 'Cədvəl kopyalandı'); } catch (e) { /* ignore */ }
    });

    const fields = [2, 8, 10, 16].map((b) => ({ b, input: $('#cv' + b), box: $('#cv' + b).parentElement }));
    const DIG = '0123456789abcdef';
    function toBig(text, base) {
      let s = text.replace(/[\s_]/g, '').toLowerCase(), neg = false;
      if (s[0] === '-') { neg = true; s = s.slice(1); }
      if (!s) return null;
      let v = 0n;
      for (const ch of s) {
        const d = DIG.indexOf(ch);
        if (d < 0 || d >= base) return undefined;
        v = v * BigInt(base) + BigInt(d);
      }
      return neg ? -v : v;
    }
    function fmt(v, base) {
      const neg = v < 0n;
      let s = (neg ? -v : v).toString(base).toUpperCase();
      if (base === 2) s = s.replace(/(?=(\d{4})+$)/g, ' ').trim();
      return (neg ? '-' : '') + s;
    }
    fields.forEach((f) => f.input.addEventListener('input', () => {
      const raw = f.input.value;
      if (raw.length > 80) { f.box.classList.add('bad'); return; }
      const v = toBig(raw, f.b);
      f.box.classList.toggle('bad', v === undefined);
      if (v === undefined) return;
      fields.forEach((o) => { if (o !== f) o.input.value = v === null ? '' : fmt(v, o.b); });
    }));
  })();

  // ───────────────────────── Tools: OLED Snake & Pomodoro ─────────────────────────
  const snakeApi = (function () {
    const cv = $('#snake');
    const COLS = 15, ROWS = 10, CELL = 14;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = COLS * CELL * dpr;
    cv.height = ROWS * CELL * dpr;
    const g = cv.getContext('2d');
    g.scale(dpr, dpr);
    const scoreEl = $('#snScore'), bestEl = $('#snBest'), goBtn = $('#snGo');
    let snake, dir, nextDir, food, score, timer = null, over = false;
    bestEl.textContent = String(cfg.snakeBest || 0);
    const rnd = (n) => Math.floor(Math.random() * n);
    function place() {
      do { food = { x: rnd(COLS), y: rnd(ROWS) }; } while (snake.some((s) => s.x === food.x && s.y === food.y));
    }
    function reset() {
      snake = [{ x: 7, y: 5 }, { x: 6, y: 5 }, { x: 5, y: 5 }];
      dir = { x: 1, y: 0 }; nextDir = dir; score = 0; over = false;
      scoreEl.textContent = '0';
      place(); draw();
    }
    function draw(msg) {
      const a = ACCENTS[cfg.accent] || ACCENTS.frost;
      g.fillStyle = '#020203';
      g.fillRect(0, 0, COLS * CELL, ROWS * CELL);
      g.strokeStyle = 'rgba(255,255,255,.04)';
      g.lineWidth = 1;
      for (let x = 1; x < COLS; x++) { g.beginPath(); g.moveTo(x * CELL, 0); g.lineTo(x * CELL, ROWS * CELL); g.stroke(); }
      for (let y = 1; y < ROWS; y++) { g.beginPath(); g.moveTo(0, y * CELL); g.lineTo(COLS * CELL, y * CELL); g.stroke(); }
      g.fillStyle = a.acc2;
      g.fillRect(food.x * CELL + 2, food.y * CELL + 2, CELL - 4, CELL - 4);
      snake.forEach((s, i) => {
        g.fillStyle = i === 0 ? '#ffffff' : a.acc;
        g.globalAlpha = i === 0 ? 1 : Math.max(0.35, 1 - i * 0.045);
        g.fillRect(s.x * CELL + 1, s.y * CELL + 1, CELL - 2, CELL - 2);
      });
      g.globalAlpha = 1;
      if (msg) {
        g.fillStyle = 'rgba(0,0,0,.74)';
        g.fillRect(0, 0, COLS * CELL, ROWS * CELL);
        g.fillStyle = '#eef2f7';
        g.textAlign = 'center';
        g.font = '700 13px ui-monospace,monospace';
        g.fillText(msg, (COLS * CELL) / 2, (ROWS * CELL) / 2 + 4);
      }
    }
    function stopTimer() { if (timer) { clearInterval(timer); timer = null; } goBtn.textContent = over ? 'Yenidən' : 'Başla'; }
    function end() {
      over = true; stopTimer(); playSfx('err');
      if (score > (cfg.snakeBest || 0)) { cfg.snakeBest = score; saveCfg(); bestEl.textContent = String(score); }
      draw('BITDI · ' + score);
    }
    function step() {
      dir = nextDir;
      const h = { x: snake[0].x + dir.x, y: snake[0].y + dir.y };
      if (h.x < 0 || h.y < 0 || h.x >= COLS || h.y >= ROWS || snake.some((s) => s.x === h.x && s.y === h.y)) return end();
      snake.unshift(h);
      if (h.x === food.x && h.y === food.y) { score++; scoreEl.textContent = String(score); playSfx('tick'); place(); }
      else snake.pop();
      draw();
    }
    function start() {
      if (S.destroyed) return;
      if (over) reset();
      if (timer) return;
      timer = setInterval(step, 115);
      goBtn.textContent = 'Pauza';
      cv.focus();
    }
    function pause() { if (timer) { stopTimer(); draw('PAUZA'); } }
    const toggle = () => (timer ? pause() : start());
    const DIRS = { ArrowUp: [0, -1], w: [0, -1], W: [0, -1], ArrowDown: [0, 1], s: [0, 1], S: [0, 1], ArrowLeft: [-1, 0], a: [-1, 0], A: [-1, 0], ArrowRight: [1, 0], d: [1, 0], D: [1, 0] };
    cv.addEventListener('keydown', (e) => {
      if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); toggle(); return; }
      const d = DIRS[e.key];
      if (!d) return;
      e.preventDefault();
      if (!timer) start();
      if (d[0] !== -dir.x || d[1] !== -dir.y) nextDir = { x: d[0], y: d[1] };
    });
    cv.addEventListener('click', () => { cv.focus(); if (!timer) start(); });
    cv.addEventListener('blur', () => { if (timer) pause(); });
    goBtn.addEventListener('click', toggle);
    reset(); draw('SNAKE');
    return { pause };
  })();

  const pomoApi = (function () {
    const timeEl = $('#pmTime'), modeEl = $('#pmMode'), barEl = $('#pmBar'), goBtn = $('#pmGo');
    const P = { focus: 25 * 60, rest: 5 * 60 };
    let mode = 'focus', left = P.focus, total = P.focus, timer = null;
    const draw = () => {
      timeEl.textContent = String(Math.floor(left / 60)).padStart(2, '0') + ':' + String(left % 60).padStart(2, '0');
      modeEl.textContent = mode === 'focus' ? 'Fokus' : 'Fasilə';
      barEl.style.width = (100 * (1 - left / total)) + '%';
      goBtn.textContent = timer ? 'Pauza' : 'Başla';
    };
    function stop() { if (timer) { clearInterval(timer); timer = null; } }
    function tickOnce() {
      left--;
      if (left <= 0) {
        stop(); playSfx('unlock');
        if (cfg.confetti) confetti();
        toast('ok', mode === 'focus' ? 'Fokus bitdi! Fasilə vaxtı.' : 'Fasilə bitdi!');
        mode = mode === 'focus' ? 'rest' : 'focus';
        total = left = P[mode];
      }
      draw();
    }
    goBtn.addEventListener('click', () => { playSfx('tick'); if (timer) stop(); else timer = setInterval(tickOnce, 1000); draw(); });
    $('#pmReset').addEventListener('click', () => { playSfx('tick'); stop(); mode = 'focus'; total = left = P.focus; draw(); });
    draw();
    return { stop };
  })();

  // ───────────────────────── Lifecycle ─────────────────────────
  function destroy() {
    if (S.destroyed) return;
    S.destroyed = true;
    S.auto = false;
    stopWatch();
    clearESP();
    clearInterval(hudTimer);
    if (snowRaf) cancelAnimationFrame(snowRaf);
    try { snakeApi.pause(); pomoApi.stop(); } catch (e) { /* ignore */ }
    applyUnlockCopy(false);
    window.removeEventListener('keydown', onHotkey, true);
    window.removeEventListener('resize', onResize);
    try { host.remove(); } catch (e) { /* ignore */ }
    try { delete window[NS]; } catch (e) { window[NS] = undefined; }
  }

  window[NS] = {
    version: '4.1.0',
    destroy,
    solve: function () { return solve(true, null, false); },
    preview: function () { return solve(true, null, true); },
    collect,
    snapshot,
    typing: describeTyping,
    reveal: function () { const d = detectRevealInputs(); return d ? { found: true, count: d.items.length } : { found: false }; },
    ordering: function () { const p = detectOrderingPairs(); return p ? { found: true, pairs: p.map((x) => x.left.label + ' → ' + x.right.label) } : { found: false }; },
    logic: LG,
    cfg,
    S
  };

  (async function boot() {
    await playHello();
    if (S.destroyed) return;
    showKeyCard();
  })();
})();
