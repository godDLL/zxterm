// Visualization for the Skating Matador player: bass, middle and treble as a red circle,
// a green square and a blue triangle. Lives next to index.html, which loads it on desktop only.
// Uses the page's `media` (the audio element) and `desktop` (the screen test).
(() => {
const style = document.createElement('style');
style.textContent = `
#viz{display:none}
@media (min-width:900px) and (min-height:620px) and (hover:hover) and (pointer:fine){
  #player{max-width:max(240px,calc(100vh - 322px));overflow-x:hidden}
  #viz{display:flex;justify-content:center;align-items:center;gap:48px;height:116px;position:relative;z-index:1;pointer-events:none}
  #viz i{width:60px;height:60px;transform-origin:50% 50%;will-change:transform}
  #viz i:nth-child(1){background:#e0303a;border-radius:50%}
  #viz i:nth-child(2){background:#2fbf5a}
  #viz i:nth-child(3){background:#3a6ff0;clip-path:polygon(50% 0,100% 100%,0 100%);
    height:52px;transform-origin:50% 66.667%;position:relative;top:-8.7px}   /* equilateral, turning about its own centre */
}
`;
document.head.append(style);
const box = document.createElement('div');
box.id = 'viz'; box.setAttribute('aria-hidden', 'true');
box.innerHTML = '<i></i><i></i><i></i>';
document.querySelector('#player').append(box);

const bands = [[40, 160], [255, 1800], [4000, 12000]];   // Hz: circle, square, triangle
const shapes = [...document.querySelectorAll('#viz i')].map((el, i) => ({ el, band: bands[i], peak: -100, usual: -100, size: 0, speed: 0 }));
const TURN = 13000;                         // ms for one full turn, while the music plays
let audio = null, analyser = null, spectrum, drawing = 0, angle = 0, last = 0, live = 0;      // live: 0 at rest .. 1 playing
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
  analyser.fftSize = 2048; analyser.smoothingTimeConstant = 0.5;
  spectrum = new Float32Array(analyser.frequencyBinCount);
  audio.createMediaElementSource(media).connect(analyser).connect(audio.destination);
  draw();
}
addEventListener('pointerdown', listen, true);
addEventListener('keydown', listen, true);

function draw() {
  cancelAnimationFrame(drawing);
  if (!analyser) return;
  analyser.getFloatFrequencyData(spectrum);
  const hz = audio.sampleRate / analyser.fftSize;
  let moving = false;
  const now = performance.now();
  if (!media.paused && last) angle = (angle + Math.min(now - last, 100) / TURN * 360) % 360;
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
    s.speed = (s.speed + (hit - s.size) * 0.35) * 0.6;   // a spring, for the squish
    s.size += s.speed;
    const [x, y] = LOW.map((low, k) => 1 - live + live * (low + s.size * (HIGH[k] - low)));
    s.el.style.transform = `scale(${x}, ${y}) rotate(${angle}deg)`;   // squish stays level
    if (Math.abs(s.size) > 0.002 || Math.abs(s.speed) > 0.002) moving = true;
  }
  if (!media.paused || moving) drawing = requestAnimationFrame(draw);
}
media.addEventListener('playing', () => { listen(); draw(); });
})();
