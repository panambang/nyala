// Shared by all pages: the frame loop, the sound button, pausing, and the message for old browsers.
export function loop(stage, clock, frame, onResize) {
  let last = 0, dead = false;
  const tick = (p) => {
    if (dead) return;
    requestAnimationFrame(tick);
    const dt = (p - last) / 1000; last = p;
    if (stage.watch(dt)) onResize(true);
    frame(clock.now(), Math.min(0.1, Math.max(0, dt)));
  };
  requestAnimationFrame(tick);
  let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => onResize(false), 90); });
  return () => { dead = true; };
}

export function soundButton(btn, sound) {
  const set = (off) => { sound.mute(off); btn.setAttribute('aria-pressed', off); btn.setAttribute('aria-label', off ? 'Nyalakan suara' : 'Matikan suara'); try { localStorage.setItem('nyala-bisu', off ? '1' : ''); } catch { /* private mode */ } };
  let off = false; try { off = localStorage.getItem('nyala-bisu') === '1'; } catch { /* private mode */ }
  set(off);
  btn.addEventListener('click', () => set(btn.getAttribute('aria-pressed') !== 'true'));
}

// Phones unlock sound only when a finger LIFTS (a tap), never when it lands. Tries again at every tap until the sound really runs,
// and brings it back after a phone call. fn runs once, when there is sound.
export function bangunkan(sound, fn) {
  let busy = false;
  const go = async () => {
    if (sound.started) { if (sound.ctx && sound.ctx.state !== 'running') sound.ctx.resume().catch(() => {}); return; }
    if (busy) return; busy = true; await sound.unlock(); busy = false; if (sound.started || !(sound.off || sound.ctx.state === 'running')) return; sound.started = true; fn?.();
  };
  for (const e of ['pointerup', 'touchend', 'click', 'keydown']) addEventListener(e, go, { capture: true, passive: true });
}

// leaving the page pauses sound, and with it the picture
export function pauseWhenHidden(sound) {
  document.addEventListener('visibilitychange', () => { if (!sound.ctx || !sound.started) return; document.hidden ? sound.ctx.suspend() : sound.ctx.resume(); });
}

export async function stayAwake() { try { return await navigator.wakeLock?.request('screen'); } catch { return null; } }

export function sorry(why = '') {
  const d = document.createElement('div'); d.className = 'maaf'; d.setAttribute('role', 'alert');
  const h = document.createElement('h1'), p = document.createElement('p');
  h.textContent = 'Kembang apinya nggak mau nyala';
  p.textContent = why || 'Browser ini belum mendukung grafiknya. Coba buka link ini di Chrome atau Safari versi terbaru.';
  const b = document.createElement('button'); b.className = 'tombol'; b.textContent = 'Coba lagi'; b.onclick = () => location.reload();
  d.append(h, p, b); document.body.append(d);
}

export const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ?uji = test mode: nothing moves by itself, nyala.to(seconds) steps the page to a moment
export function start({ sky, stage = sky?.stage, sound, clock, frame, onResize, extra = {} }) {
  const parts = Object.defineProperties({ sky, stage, sound, clock, frame }, Object.getOwnPropertyDescriptors(extra));
  if (!new URLSearchParams(location.search).has('uji')) { loop(stage, clock, frame, onResize); if (location.hostname === 'localhost') window.nyala = parts; return; }
  let T = 0; clock.now = () => T; sound.muted = true;
  window.nyala = Object.defineProperties({ to(t, dt = 1 / 30) { while (T < t - 1e-6) { T = Math.min(t, T + dt); frame(T, dt); } return T; } }, Object.getOwnPropertyDescriptors(parts));
  frame(0, 0);
}

// offline copy for the next visit (only on the real site, not while developing)
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
