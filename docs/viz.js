// Visualization for the Skating Matador player, low to high: blue square (K), red "!", purple
// circle (H), orange "?", green triangle (Z). Lives next to index.html, which loads it on desktop only.
// Uses the page's `media` (the audio element) and `desktop` (the screen test).
(() => {
const style = document.createElement('style');
style.textContent = `
#viz{display:none}
@media (min-width:900px) and (min-height:620px) and (hover:hover) and (pointer:fine){
  #player{max-width:max(240px,calc(100vh - 322px))}
  #viz{display:flex;justify-content:center;align-items:center;justify-content:center;gap:48px;height:116px;position:relative;z-index:1;user-select:none}
  #viz i{pointer-events:none;transition:opacity .1s}   /* grown shapes must not block what is around them */
  #viz.gone:not(.peek) i{opacity:0}
  #viz i{display:flex;align-items:center;justify-content:center;box-sizing:border-box;color:#fff;font:bold 78px/1 ui-monospace,'DejaVu Sans Mono','Liberation Mono',monospace;flex:none;width:60px;height:60px;transform-origin:50% 50%;will-change:transform}
  #viz .circle{background:#9b4de0;border-radius:50%;padding-top:5px}
  #viz .square{background:#3a6ff0;padding-top:5px}
  #viz .triangle{
    height:52px;padding-top:21.3px;font-size:62px;transform-origin:50% 66.667%;position:relative;top:-8.7px}   /* equilateral, turning about its own centre */
  #viz .triangle::before{content:'';position:absolute;inset:0;z-index:-1;background:#2fbf5a;clip-path:polygon(50% 0,100% 100%,0 100%)}   /* clipped apart from the letter, so the Z is not cut off */
  /* 60% of the others, dropped into the gaps: the margins give back all the room they would take */
  #viz .bang,#viz .ask{width:36px;height:36px;margin:0 -42px;position:relative;z-index:1}
  #viz svg{display:block;width:100%;height:100%;overflow:visible}
  #viz .bang{color:#e0303a}
  #viz .ask{color:#f28c28}
  /* f: one column as on a phone, the visualization large. Its box keeps room for the biggest
     shapes, so what follows stays put. The page scrolls to reach the list. */
  main.big{display:block;height:auto;max-width:900px}
  main.big #split{display:none}
  main.big #player{max-width:none}
  main.big #player>:not(#viz){max-width:var(--cover);margin-left:auto;margin-right:auto;transition:max-width .1s}
  main.big #viz{zoom:var(--zoom);height:170px;transition:height .1s}
  main.big #viz.gone{height:0}   /* switched off here: the cover and controls grow into its room */
  main.big #library{display:block;max-width:640px;margin:0 auto}
  main.big #library ol{overflow:visible}
}
`;
document.head.append(style);
const box = document.createElement('div');
box.id = 'viz'; box.setAttribute('aria-hidden', 'true');
const dot = '<circle cx="30" cy="52" r="8.5"/>';
const mark = path => `<svg viewBox="0 0 60 60" fill="currentColor">${path}${dot}</svg>`;
box.innerHTML = '<i class="square">K</i>'
  + `<i class="bang">${mark('<path d="M18 0h24l-7 40h-10z"/>')}</i>`
  + '<i class="circle">H</i>'
  + `<i class="ask">${mark('<path d="M16 17c0-9 6-13 14-13s14 5 14 13c0 11-14 10-14 24" fill="none" stroke="currentColor" stroke-width="13"/>')}</i>`
  + '<i class="triangle">Z</i>';
document.querySelector('#player').append(box);
// Off, the spot keeps its room, so nothing moves. Hovering it shows the shapes for a look,
// a click keeps them, a double-click (or v, see index.html) hides them. Hidden until asked for;
// the choice is remembered here.
box.classList.add('gone');
try { box.classList.toggle('gone', localStorage.getItem('viz') !== 'on'); } catch {}
const FADE = 100;
let fading = 0;                             // keep drawing until then, so it moves while it fades
function set(off, quiet) {
  if (off) fading = performance.now() + FADE;
  box.classList.toggle('gone', off);
  box.classList.remove('peek');             // just hidden: no preview until the mouse comes back
  try { localStorage.setItem('viz', off ? 'off' : 'on'); } catch {}
  if (!quiet) status(`visualization ${off ? 'off' : 'on'}`);
  if (main.classList.contains('big')) measure();
  draw();
}
box.onclick = () => { if (box.classList.contains('gone')) set(false); };
box.ondblclick = () => set(true);
box.addEventListener('viztoggle', () => set(!box.classList.contains('gone')));
box.onmouseenter = () => { box.classList.add('peek'); draw(); };
box.onmouseleave = () => {
  if (box.classList.contains('gone') && box.classList.contains('peek')) fading = performance.now() + FADE;
  box.classList.remove('peek');
};
const hidden = () => box.matches('.gone:not(.peek)') && performance.now() > fading;

// f: the large view. Sizes follow the window: the visualization gets up to 45% of its height,
// and when it is switched off the cover takes that room too.
const main = document.querySelector('main');
function measure() {
  const zoom = Math.max(1, Math.min((main.clientWidth - 32) / 380, innerHeight * 0.45 / 170));
  main.style.setProperty('--zoom', zoom.toFixed(3));
  const taken = box.classList.contains('gone') ? 0 : 170 * zoom;
  main.style.setProperty('--cover', Math.round(Math.max(240, Math.min(main.clientWidth - 32, innerHeight - taken - 190))) + 'px');
}
function large(on) {
  if (on && !desktop.matches) return;
  if (!on && !main.classList.contains('big')) return;
  main.classList.toggle('big', on);
  // the browser goes full screen with it; if it refuses, the large view still works in the window
  if (on) document.documentElement.requestFullscreen?.().catch(() => {});
  else if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  if (!on) { set(true, true); return; }          // leaving the large view puts the visualization away
  measure(); scrollTo(0, 0);
  if (box.classList.contains('gone')) set(false);
}
// Esc in full screen goes to the browser, not to the page: leave the large view along with it
document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) large(false); });
box.addEventListener('vizbig', () => large(!main.classList.contains('big')));
box.addEventListener('vizsmall', () => large(false));
addEventListener('resize', () => { if (!desktop.matches) large(false); else if (main.classList.contains('big')) measure(); });

// Hz, in screen order: square, !, circle, ?, triangle. The marks take the gaps between the others.
const bands = [[40, 160], [160, 255], [255, 1800], [1800, 4000], [4000, 12000]];
// Each turns at a very slightly different rate, so they slide out of step: per 25 s of music
// each gains or loses this many frames (at 60 a second) on the first shape. Screen order.
const DRIFT = [0, 2, -1, 3, 1];
const shapes = [...document.querySelectorAll('#viz i')].map((el, i) => ({ el, band: bands[i], spin: i % 2 ? -1 : 1, rate: 1 + DRIFT[i] / 60 / 25, angle: 0, burst: 0, way: 1, peak: -100, usual: -100, size: 0, big: false }));
const TURN = 13000;                         // ms for one full turn, while the music plays
// Every 24 frames (at 60 a second) one shape, picked at random, rushes for a moment:
// three times its usual angle, either way round.
const EVERY = 24 * 1000 / 60, BURST = 300, RUSH = 3;
const FALL = 0.8;                           // share of the size kept each frame on the way down
// A big hit, into the top 20% of the size range, lets go five times slower until it is down to 20%.
const BIG = 0.8, SMALL = 0.2, SLOW = 5;
const SKEW = 2;                             // above 1, sizes lean small: only strong hits get big
let audio = null, analyser = null, spectrum, drawing = 0, since = 0, last = 0, live = 0;      // live: 0 at rest .. 1 playing
// scale while playing, from quiet to a full hit: [width, height]
const LOW = [0.6, 0.6], HIGH = [1.86, 1.56];

// Only from a click or key press, and the sound is rerouted only once the audio engine
// is really running: routing into a sleeping one would silence the player.
async function listen() {
  if (!desktop.matches || !window.AudioContext) return;
  audio ||= new AudioContext();
  if (audio.state !== 'running') await audio.resume();
  if (analyser || audio.state !== 'running') return;
  analyser = audio.createAnalyser();
  analyser.fftSize = 2048; analyser.smoothingTimeConstant = 0.05;
  spectrum = new Float32Array(analyser.frequencyBinCount);
  audio.createMediaElementSource(media).connect(analyser).connect(audio.destination);
  draw();
}
addEventListener('pointerdown', listen, true);
addEventListener('keydown', listen, true);

function draw() {
  cancelAnimationFrame(drawing);
  if (!analyser || hidden()) { last = 0; return; }
  analyser.getFloatFrequencyData(spectrum);
  const hz = audio.sampleRate / analyser.fftSize;
  let moving = false;
  const now = performance.now();
  const step = !media.paused && last ? Math.min(now - last, 100) : 0;   // ms of turning since the last frame
  since += step;
  if (since >= EVERY) {
    since %= EVERY;
    const s = shapes[Math.floor(Math.random() * shapes.length)];
    s.burst = BURST; s.way = Math.random() < 0.5 ? -1 : 1;
  }
  last = media.paused ? 0 : now;
  live += ((media.paused ? 0 : 1) - live) * 0.15;      // ease between resting size and playing range
  if (live > 0.002 && media.paused) moving = true;
  for (const s of shapes) {
    const from = Math.round(s.band[0] / hz), to = Math.round(s.band[1] / hz);
    let power = 0;
    for (let i = from; i <= to; i++) power += 10 ** (spectrum[i] / 10);
    const db = 10 * Math.log10(power / (to - from + 1));
    s.peak = Math.max(db, s.peak - 0.15, -100);          // follows the song's own loudness
    if (db > -100) s.usual += (db - s.usual) * 0.04;     // recent average: only what rises above it bops
    const hit = media.paused || !(db > -100) ? 0 : Math.min(1, Math.max(0, (db - s.usual) / Math.max(6, s.peak - s.usual)));
    s.size = Math.max(hit, s.size * (s.big ? FALL ** (1 / SLOW) : FALL));   // jumps up at once, drops fast
    const rushed = Math.min(step, s.burst);
    s.burst -= rushed;
    s.angle = (s.angle + (rushed * RUSH * s.way + (step - rushed) * s.spin) * s.rate / TURN * 360) % 360;
    const grow = s.size ** SKEW;                         // 0..1 of the size range, as seen
    if (grow >= BIG) s.big = true; else if (grow <= SMALL) s.big = false;
    const [x, y] = LOW.map((low, k) => 1 - live + live * (low + grow * (HIGH[k] - low)));
    s.el.style.transform = `scale(${x}, ${y}) rotate(${s.angle}deg)`;   // squish stays level
    if (s.size > 0.002) moving = true;
  }
  if (!media.paused || moving) drawing = requestAnimationFrame(draw);
}
media.addEventListener('playing', () => { listen(); draw(); });
})();
