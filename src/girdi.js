// Girdi: klavye + fare, yalnız fare, oyun kolu, dokunmatik
import { G } from './g.js';
import { clamp, damp } from './yardimci.js';

export class Girdi {
  constructor(tuval) {
    this.t = new Set(); this.f = { sol: false, sag: false }; this.fare = { x: 0, y: 0 }; this.x = this.y = 0; this.atil = this.zaman = this.bomba = false; this.ates = this.fuze = false; this.hedef = null; this.dk = { id: null, x: 0, y: 0 }; this.dug = {}; this.kolB = {}; this.kol = false;
    const oyunda = () => G.kip === 'oyun';
    addEventListener('keydown', e => { if (e.repeat) { if (oyunda() && ['Space', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault(); return; } G.ses?.baslat(); if (G.tusOlay?.(e)) { e.preventDefault(); return; } this.t.add(e.code); if (oyunda()) { if (e.code === 'Space') { this.atilBas = true; e.preventDefault(); } if (e.code === 'KeyE' || e.code === 'KeyQ' || e.code === 'KeyF') this.bombaBas = true; if (e.code.startsWith('Arrow') || e.code === 'Tab') e.preventDefault(); } });
    addEventListener('keyup', e => this.t.delete(e.code));
    addEventListener('blur', () => { this.t.clear(); this.f.sol = this.f.sag = false; if (oyunda() && !G.test) G.duraklat?.(); });
    document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && oyunda() && !G.test) G.duraklat?.(); }); // tam ekranda Esc tuşunu tarayıcı yutar: çıkış duraklatma sayılır
    const yer = e => { this.fare.x = (e.clientX / innerWidth) * 2 - 1; this.fare.y = 1 - (e.clientY / innerHeight) * 2; };
    addEventListener('pointermove', e => { if (e.pointerType === 'touch') { if (e.pointerId === this.dk.id) { const k = 2.1 * G.sinir.x / Math.min(innerWidth, 900) * 2; this.dk.x += (e.clientX - this.dk.px) * k; this.dk.y -= (e.clientY - this.dk.py) * k; this.dk.px = e.clientX; this.dk.py = e.clientY; } return; } this.kol = false; yer(e); });
    // menüdeki ilk dokunuş da sayılır: ipuçları ve düğmeler baştan dokunmatiğe göre gelir; fareye dönülürse geri alınır
    addEventListener('pointerdown', e => { if (e.pointerType === 'touch') this.dokunAc(); else if (e.pointerType === 'mouse' && this.dokunmatik) { this.dokunmatik = false; document.body.classList.remove('dokunmatik'); } }, true);
    tuval.addEventListener('pointerdown', e => { G.ses?.baslat(); if (e.pointerType === 'touch') { this.dokunAc(); if (this.dk.id === null) { this.dk.id = e.pointerId; this.dk.px = e.clientX; this.dk.py = e.clientY; } return; } yer(e); if (e.button === 0) this.f.sol = true; if (e.button === 2) this.f.sag = true; if (e.button === 1) { this.bombaBas = true; e.preventDefault(); } });
    addEventListener('pointerup', e => { if (e.pointerId === this.dk.id) this.dk.id = null; if (e.button === 0) this.f.sol = false; if (e.button === 2) this.f.sag = false; });
    addEventListener('pointercancel', e => { if (e.pointerId === this.dk.id) this.dk.id = null; });
    addEventListener('contextmenu', e => e.preventDefault());
    for (const b of document.querySelectorAll('#dokun button')) { const k = b.dataset.d; b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); if (k === 'atil') this.atilBas = true; else if (k === 'bomba') this.bombaBas = true; else if (k === 'dur') G.duraklat?.(); else this.dug[k] = true; }); for (const o of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(o, () => { this.dug[k] = false; }); }
  }
  dokunAc() { if (!this.dokunmatik) { this.dokunmatik = true; document.body.classList.add('dokunmatik'); this.dk.x = G.oyuncu?.p.x || 0; this.dk.y = G.oyuncu?.p.y || 0; } }
  guncelle(dt) {
    const h = (...k) => k.some(a => this.t.has(a)); this.x = (h('KeyD', 'ArrowRight') ? 1 : 0) - (h('KeyA', 'ArrowLeft') ? 1 : 0); this.y = (h('KeyW', 'ArrowUp') ? 1 : 0) - (h('KeyS', 'ArrowDown') ? 1 : 0);
    if (G.ayar.tersY) this.y = -this.y; this.ates = this.f.sol || G.ayar.oto || this.dokunmatik; this.fuze = this.f.sag || h('KeyR') || !!this.dug.fuze; /* Ctrl kullanılmaz: Ctrl+W sekmeyi kapatır */ this.zaman = h('ShiftLeft', 'ShiftRight') || !!this.dug.zaman; this.atil = !!this.atilBas; this.bomba = !!this.bombaBas; this.atilBas = this.bombaBas = false; this.hedef = null;
    if (this.dokunmatik) { const s = G.sinir, o = G.oyuncu; if (o.atil > 0) { this.dk.x += o.p.x - this.ox; this.dk.y += o.p.y - this.oy; } this.ox = o.p.x; this.oy = o.p.y; /* parmağın hedefi atılmayla birlikte kayar, yoksa gemi geri döner */ this.dk.x = clamp(this.dk.x, -s.x, s.x); this.dk.y = clamp(this.dk.y, s.y0, s.y1); this.hedef = { x: this.dk.x, y: this.dk.y }; if (this.dk.id === null && (this.x || this.y)) this.hedef = null; }
    else if (G.ayar.kontrol === 'fare' && !this.x && !this.y) { const s = G.sinir; this.hedef = { x: clamp(this.fare.x * s.x * 1.25, -s.x, s.x), y: clamp((s.y0 + s.y1) / 2 + this.fare.y * (s.y1 - s.y0) * 0.62, s.y0, s.y1) }; }
    // oyun kolu
    const p = [...(navigator.getGamepads?.() || [])].find(Boolean); if (p) {
      const ob = v => (Math.abs(v) < 0.16 ? 0 : v), b = i => p.buttons[i]?.pressed, y = i => { const v = b(i), o = this.kolB[i]; this.kolB[i] = v; return v && !o; }; const lx = ob(p.axes[0] || 0), ly = ob(p.axes[1] || 0), rx = ob(p.axes[2] || 0), ry = ob(p.axes[3] || 0);
      if (lx || ly) { this.x = lx; this.y = -ly; this.kol = true; this.hedef = null; } if (rx || ry) { this.kol = true; this.fare.x = clamp(this.fare.x + rx * dt * 1.7, -0.95, 0.95); this.fare.y = clamp(this.fare.y - ry * dt * 2.1, -0.95, 0.95); } else if (this.kol) { this.fare.x = damp(this.fare.x, 0, 0.5, dt); this.fare.y = damp(this.fare.y, 0.05, 0.5, dt); }
      if (b(7)) { this.ates = true; this.kol = true; } if (b(6)) this.fuze = true; if (b(4)) this.zaman = true; if (y(0) | y(5)) this.atil = true; if (y(2) | y(3)) this.bomba = true; if (y(9)) G.kip === 'oyun' ? G.duraklat() : G.tusOlay?.({ code: 'Escape' }); if (G.kip !== 'oyun') { if (y(14)) G.odakGez?.(-1); if (y(15)) G.odakGez?.(1); if (y(12)) G.odakGez?.(-1); if (y(13)) G.odakGez?.(1); if (this.atil) { document.activeElement?.click?.(); this.atil = false; } }
    }
  }
}
