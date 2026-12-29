// Three friends, drawn by hand in code: the example on the first screen, so nobody has to go first. phase 0..1 = one round of laughing and waving.
const KULIT = { sawo: ['#f7c795', '#c8834f', '#7a4527'], langsat: ['#ffdfb8', '#e0a878', '#935d3c'], gelap: ['#e0a06a', '#a3643a', '#5d3420'] };
export function teman(p, w, h, q) {
  const s = w / 600, T = q * 6.2832; p.save(); p.scale(s, s); const H = h / s; p.fillStyle = '#05070f'; p.fillRect(0, 0, 600, H);
  const el = (x, y, rx, ry, c, r = 0) => { p.fillStyle = c; p.beginPath(); p.ellipse(x, y, rx, ry, r, 0, 6.2832); p.fill(); };
  const kulit = (x, y, r, k, dx = -0.25) => { const g = p.createRadialGradient(x + r * dx, y - r * 0.35, r * 0.1, x, y, r * 1.25); KULIT[k].forEach((c, i) => g.addColorStop(i / 2, c)); return g; };
  const orang = (x, y, r, k, o) => {
    const mir = Math.sin(T + o.beda) * 0.05 + (o.miring || 0), naik = Math.sin(T * 2 + o.beda) * 5, tawa = 0.72 + 0.28 * Math.sin(T * 2 + o.beda * 2), kedip = Math.abs(Math.sin(T / 2 + o.beda)) > 0.985 ? 0.12 : 1;
    const g = p.createLinearGradient(x - r, y, x + r, y + r * 3); g.addColorStop(0, o.baju[0]); g.addColorStop(1, o.baju[1]); p.fillStyle = g; p.beginPath(); p.moveTo(x - r * 1.75, H + 20); p.quadraticCurveTo(x - r * 1.7, y + r * 1.42, x - r * 0.45, y + r * 1.2); p.lineTo(x + r * 0.45, y + r * 1.2); p.quadraticCurveTo(x + r * 1.7, y + r * 1.42, x + r * 1.75, H + 20); p.fill();
    p.save(); p.translate(x, y + naik); p.rotate(mir); 
    if (!o.jilbab) { p.fillStyle = KULIT[k][2]; p.fillRect(-r * 0.36, r * 0.6, r * 0.72, r * 0.86); }
    if (o.jilbab) { const j = p.createRadialGradient(-r * 0.4, -r * 0.7, r * 0.2, 0, 0, r * 2.1); j.addColorStop(0, o.jilbab[0]); j.addColorStop(1, o.jilbab[1]); p.fillStyle = j; p.beginPath(); p.ellipse(0, r * 0.04, r * 1.2, r * 1.36, 0, 0, 6.2832); p.fill(); p.beginPath(); p.moveTo(-r * 1.1, r * 0.5); p.quadraticCurveTo(-r * 1.5, r * 1.9, -r * 0.5, r * 2.2); p.quadraticCurveTo(r * 0.8, r * 2.3, r * 1.25, r * 1.6); p.lineTo(r * 1.1, r * 0.4); p.fill(); el(0, r * 0.06, r * 0.93, r * 1.13, '#120a08'); }
    else { el(-r * 0.93, r * 0.08, r * 0.17, r * 0.27, KULIT[k][1]); el(r * 0.93, r * 0.08, r * 0.17, r * 0.27, KULIT[k][1]); }
    el(0, r * 0.05, r * 0.86, r * 1.08, kulit(0, 0, r, k));
    if (o.rambut === 'jambul') { p.fillStyle = '#0a0606'; p.beginPath(); p.moveTo(-r * 0.93, r * 0.02); p.bezierCurveTo(-r * 1.15, -r * 1.3, -r * 0.2, -r * 1.62, r * 0.5, -r * 1.36); p.bezierCurveTo(r * 1.12, -r * 1.2, r * 1.02, -r * 0.3, r * 0.92, r * 0.04); p.bezierCurveTo(r * 0.8, -r * 0.5, r * 0.62, -r * 0.66, r * 0.2, -r * 0.7); p.bezierCurveTo(-r * 0.3, -r * 0.62, -r * 0.7, -r * 0.6, -r * 0.93, r * 0.02); p.fill(); p.strokeStyle = '#8a6f5c'; p.lineWidth = r * 0.03; for (const a of [-0.5, -0.2, 0.12]) { p.beginPath(); p.moveTo(r * a, -r * 1.3); p.quadraticCurveTo(r * (a + 0.4), -r * 1.35, r * (a + 0.62), -r * 0.95); p.stroke(); } }
    if (o.rambut === 'kriwil') for (let i = 0; i < 17; i++) { const a = 3.3 + (i / 16) * 2.85; el(Math.cos(a) * r * 1.0, Math.sin(a) * r * 1.02 - r * 0.02, r * 0.3, r * 0.3, i % 2 ? '#0d0706' : '#1d100c'); }
    p.lineCap = 'round'; const mata = r * 0.36;
    for (const m of [-1, 1]) { el(m * mata, -r * 0.08, r * 0.19, r * 0.125 * kedip, '#fffaf0'); el(m * mata + Math.sin(T) * r * 0.03, -r * 0.075, r * 0.095, r * 0.11 * kedip, '#160b07'); el(m * mata - r * 0.03, -r * 0.115, r * 0.03, r * 0.03 * kedip, '#fff'); p.strokeStyle = '#1b0e09'; p.lineWidth = r * 0.085; p.beginPath(); p.moveTo(m * (mata - r * 0.2), -r * 0.36 - tawa * r * 0.03); p.quadraticCurveTo(m * mata, -r * 0.47 - tawa * r * 0.04, m * (mata + r * 0.22), -r * 0.34); p.stroke(); el(m * r * 0.5, r * 0.34, r * 0.17, r * 0.12, 'rgb(255 120 90/.35)'); }
    p.strokeStyle = KULIT[k][2]; p.lineWidth = r * 0.05; p.beginPath(); p.moveTo(r * 0.03, 0); p.quadraticCurveTo(r * 0.16, r * 0.24, -r * 0.05, r * 0.27); p.stroke(); el(-r * 0.03, r * 0.17, r * 0.06, r * 0.08, KULIT[k][0]);
    p.save(); p.beginPath(); p.moveTo(-r * 0.42, r * 0.45); p.quadraticCurveTo(0, r * 0.53, r * 0.42, r * 0.45); p.quadraticCurveTo(r * 0.34, r * (0.62 + 0.3 * tawa), 0, r * (0.64 + 0.32 * tawa)); p.quadraticCurveTo(-r * 0.34, r * (0.62 + 0.3 * tawa), -r * 0.42, r * 0.45); p.fillStyle = '#4a0d12'; p.fill(); p.clip(); p.fillStyle = '#fffdf6'; p.fillRect(-r * 0.5, r * 0.42, r, r * 0.2); el(0, r * 1.02, r * 0.3, r * 0.2, '#e0566a'); p.restore();
    if (o.kacamata) { p.strokeStyle = '#080506'; p.lineWidth = r * 0.085; for (const m of [-1, 1]) { p.beginPath(); p.roundRect ? p.roundRect(m * mata - r * 0.29, -r * 0.29, r * 0.58, r * 0.45, r * 0.15) : p.rect(m * mata - r * 0.29, -r * 0.29, r * 0.58, r * 0.45); p.stroke(); } p.beginPath(); p.moveTo(-r * 0.08, -r * 0.1); p.lineTo(r * 0.08, -r * 0.1); p.stroke(); }
    if (o.topi) { p.save(); p.translate(r * 0.1, -r * 1.12); p.rotate(0.14); const t = p.createLinearGradient(-r * 0.5, 0, r * 0.5, 0); t.addColorStop(0, '#ff4f6d'); t.addColorStop(0.5, '#ffd34d'); t.addColorStop(1, '#ff4f6d'); p.fillStyle = t; p.beginPath(); p.moveTo(-r * 0.5, 0); p.lineTo(0, -r * 1.15); p.lineTo(r * 0.5, 0); p.fill(); el(0, -r * 1.17, r * 0.14, r * 0.14, '#fff'); p.restore(); }
    p.restore();
  };
  const y = H * 0.47;
  orang(128, y + 38, 82, 'gelap', { beda: 2.1, miring: 0.08, rambut: 'kriwil', baju: ['#2fb7a4', '#0c4a45'] });
  orang(474, y + 30, 84, 'langsat', { beda: 4.2, miring: -0.07, jilbab: ['#ff9fc0', '#a63a68'], baju: ['#ff9fc0', '#8c2f57'] });
  { // a waving hand
    const a = Math.sin(T * 2) * 0.32; p.save(); p.translate(566, y + 60); p.rotate(a); p.fillStyle = KULIT.langsat[0]; p.strokeStyle = KULIT.langsat[0]; p.lineCap = 'round'; p.lineWidth = 15; for (const [i, f] of [-0.5, -0.2, 0.08, 0.36].entries()) { p.beginPath(); p.moveTo(f * 30, -70); p.lineTo(f * 62, -118 + Math.abs(i - 1.4) * 8); p.stroke(); } p.lineWidth = 14; p.beginPath(); p.moveTo(-12, -52); p.lineTo(-40, -76); p.stroke(); el(0, -58, 25, 28, KULIT.langsat[1]); p.lineWidth = 30; p.strokeStyle = '#d9648f'; p.beginPath(); p.moveTo(0, -26); p.lineTo(-8, 80); p.stroke(); p.restore();
  }
  orang(302, y, 100, 'sawo', { beda: 0, rambut: 'jambul', kacamata: true, topi: true, baju: ['#ffb52e', '#a34d09'] });
  p.restore();
}
