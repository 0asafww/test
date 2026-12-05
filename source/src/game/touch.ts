// Mobil dokunmatik kontroller: sanal joystick + kamera sürükleme + eylem butonları.
// Oyunun mevcut girdi modelini (keys / mouse / handleKeyDown) kullanır; ayrı bir oynanış yolu yoktur.
import type { Game } from './Game';

export function isTouchDevice(): boolean {
  try {
    return ('ontouchstart' in window || navigator.maxTouchPoints > 0) && window.matchMedia('(pointer: coarse)').matches;
  } catch { return false; }
}

const CSS = `
#tc{position:fixed;inset:0;z-index:30;pointer-events:none;touch-action:none;-webkit-user-select:none;user-select:none;font-family:Rajdhani,system-ui,sans-serif}
#tc *{-webkit-tap-highlight-color:transparent;touch-action:none}
#tc .zone{position:absolute;pointer-events:auto}
#tc .zl{left:0;bottom:0;width:46%;height:58%}
#tc .zr{right:0;top:0;width:52%;height:100%}
#tc .stick{position:absolute;width:128px;height:128px;margin:-64px 0 0 -64px;border-radius:50%;border:2px solid rgba(255,255,255,.35);background:rgba(20,10,40,.28);display:none}
#tc .knob{position:absolute;left:50%;top:50%;width:58px;height:58px;margin:-29px 0 0 -29px;border-radius:50%;background:rgba(255,80,170,.55);border:2px solid rgba(255,255,255,.7)}
#tc .btn{position:absolute;pointer-events:auto;width:var(--b,62px);height:var(--b,62px);border-radius:50%;display:flex;align-items:center;justify-content:center;
 color:#fff;font-weight:700;font-size:13px;letter-spacing:.04em;background:rgba(20,10,40,.5);border:2px solid rgba(255,255,255,.45);box-shadow:0 0 14px rgba(255,60,160,.25)}
#tc .btn.on{background:rgba(255,60,160,.6);border-color:#fff}
#tc .btn.big{--b:86px;background:rgba(255,40,100,.45)}
#tc .btn.sm{--b:50px;font-size:11px}
#tc .top{position:absolute;pointer-events:auto;top:max(8px,env(safe-area-inset-top));left:50%;transform:translateX(-50%);display:flex;gap:8px}
#tc .top .btn{position:static}
#tc .hint{position:absolute;left:50%;bottom:6px;transform:translateX(-50%);color:#fff9;font-size:11px;pointer-events:none}
`;

export class TouchControls {
  private root: HTMLDivElement;
  private style: HTMLStyleElement;
  private stickEl!: HTMLDivElement; private knob!: HTMLDivElement;
  private movId = -1; private lookId = -1;
  private ox = 0; private oy = 0; private lx = 0; private ly = 0;
  private held = new Set<string>();
  private aimOn = false;
  private btns: Record<string, HTMLDivElement> = {};
  private raf = 0;

  constructor(private g: Game) {
    this.style = document.createElement('style'); this.style.textContent = CSS; document.head.appendChild(this.style);
    const r = (this.root = document.createElement('div')); r.id = 'tc';
    r.innerHTML = `
      <div class="zone zl"></div><div class="zone zr"></div>
      <div class="stick"><div class="knob"></div></div>
      <div class="top"><div class="btn sm" data-a="pause">II</div><div class="btn sm" data-a="cam">KAM</div><div class="btn sm" data-a="radio">♪</div><div class="btn sm" data-a="phone">TEL</div></div>`;
    document.body.appendChild(r);
    this.stickEl = r.querySelector('.stick') as HTMLDivElement; this.knob = r.querySelector('.knob') as HTMLDivElement;
    const mk = (label: string, act: string, cls = '') => {
      const b = document.createElement('div'); b.className = 'btn ' + cls; b.textContent = label; b.dataset.a = act; r.appendChild(b); this.btns[act] = b; return b;
    };
    mk('ATEŞ', 'fire', 'big'); mk('NİŞAN', 'aim'); mk('ZIPLA', 'jump'); mk('E', 'act'); mk('ŞARJ', 'reload', 'sm'); mk('SİLAH', 'weapon', 'sm'); mk('KORNA', 'horn', 'sm'); mk('KOŞ', 'sprint', 'sm');
    this.layout();
    window.addEventListener('resize', this.layout); window.addEventListener('orientationchange', this.layout);
    this.bind();
    const loop = () => { this.refresh(); this.raf = requestAnimationFrame(loop); }; loop();
  }

  private layout = () => {
    const portrait = window.innerHeight > window.innerWidth;
    const pos = (act: string, right: number, bottom: number) => { const b = this.btns[act]; b.style.right = right + 'px'; b.style.bottom = bottom + 'px'; };
    if (portrait) {
      pos('fire', 14, 120); pos('act', 14, 24); pos('jump', 90, 30); pos('aim', 108, 130);
      pos('sprint', 114, 200); pos('reload', 20, 214); pos('weapon', 178, 150); pos('horn', 178, 90);
    } else {
      pos('fire', 20, 50); pos('act', 20, 146); pos('jump', 116, 20); pos('aim', 116, 94);
      pos('sprint', 190, 120); pos('reload', 190, 60); pos('weapon', 190, 180); pos('horn', 190, 8);
    }
    const zl = this.root.querySelector('.zl') as HTMLDivElement, zr = this.root.querySelector('.zr') as HTMLDivElement;
    zl.style.height = portrait ? '38%' : '58%'; zr.style.height = portrait ? '60%' : '100%'; zr.style.width = portrait ? '100%' : '52%';
    zr.style.top = portrait ? '0' : '0';
  };

  private setKey(code: string, down: boolean) {
    if (down) { if (!this.held.has(code)) { this.held.add(code); this.g.keys.add(code); } }
    else if (this.held.delete(code)) this.g.keys.delete(code);
  }

  private bind() {
    const zl = this.root.querySelector('.zl') as HTMLElement, zr = this.root.querySelector('.zr') as HTMLElement;
    zl.addEventListener('pointerdown', (e) => {
      if (this.movId >= 0) return; this.movId = e.pointerId; zl.setPointerCapture(e.pointerId);
      this.ox = e.clientX; this.oy = e.clientY; this.stickEl.style.display = 'block'; this.stickEl.style.left = this.ox + 'px'; this.stickEl.style.top = this.oy + 'px';
      this.knob.style.transform = 'translate(0,0)';
    });
    zl.addEventListener('pointermove', (e) => {
      if (e.pointerId !== this.movId) return;
      let dx = e.clientX - this.ox, dy = e.clientY - this.oy; const R = 56, m = Math.hypot(dx, dy);
      if (m > R) { dx = dx / m * R; dy = dy / m * R; }
      this.knob.style.transform = `translate(${dx}px,${dy}px)`;
      const nx = dx / R, ny = dy / R, T = 0.28;
      this.setKey('KeyW', ny < -T); this.setKey('KeyS', ny > T); this.setKey('KeyA', nx < -T); this.setKey('KeyD', nx > T);
      this.setKey('ShiftLeft', m > R * 0.97 && ny < -0.5);
    });
    const endMove = (e: PointerEvent) => {
      if (e.pointerId !== this.movId) return; this.movId = -1; this.stickEl.style.display = 'none';
      for (const k of ['KeyW', 'KeyS', 'KeyA', 'KeyD', 'ShiftLeft']) this.setKey(k, false);
    };
    zl.addEventListener('pointerup', endMove); zl.addEventListener('pointercancel', endMove);

    zr.addEventListener('pointerdown', (e) => { if (this.lookId >= 0) return; this.lookId = e.pointerId; zr.setPointerCapture(e.pointerId); this.lx = e.clientX; this.ly = e.clientY; });
    zr.addEventListener('pointermove', (e) => {
      if (e.pointerId !== this.lookId) return;
      this.g.touchLook(e.clientX - this.lx, e.clientY - this.ly); this.lx = e.clientX; this.ly = e.clientY;
    });
    const endLook = (e: PointerEvent) => { if (e.pointerId === this.lookId) this.lookId = -1; };
    zr.addEventListener('pointerup', endLook); zr.addEventListener('pointercancel', endLook);

    for (const el of Array.from(this.root.querySelectorAll<HTMLElement>('[data-a]'))) {
      const a = el.dataset.a!;
      el.addEventListener('pointerdown', (e) => { e.preventDefault(); el.setPointerCapture(e.pointerId); this.press(a, true); });
      const up = (e: PointerEvent) => { e.preventDefault(); this.press(a, false); };
      el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    }
  }

  private press(a: string, down: boolean) {
    const g = this.g;
    g.audioResume();
    switch (a) {
      case 'fire': g.touchFire(down); break;
      case 'aim': if (down) { this.aimOn = !this.aimOn; g.touchAim(this.aimOn); } break;
      case 'jump': this.setKey('Space', down); break;
      case 'sprint': this.setKey('ShiftLeft', down); break;
      case 'horn': g.handleKeyDown(down ? 'KeyH' : '__none'); if (!down) g.hornOff(); break;
      case 'act': if (down) { if (g.dialog.active) g.skipDialog(); else g.handleKeyDown('KeyE'); } break;
      case 'reload': if (down) g.handleKeyDown('KeyR'); break;
      case 'weapon': if (down) g.nextWeapon(); break;
      case 'cam': if (down) g.handleKeyDown('KeyV'); break;
      case 'radio': if (down) g.handleKeyDown('KeyQ'); break;
      case 'phone': if (down) g.handleKeyDown('ArrowUp'); break;
      case 'pause': if (down) g.handleKeyDown('Escape'); break;
    }
    this.btns[a]?.classList.toggle('on', down);
  }

  private refresh() {
    const show = this.g.hudMode() === 'playing' && !this.g.phoneOpen;
    this.root.style.display = show ? 'block' : 'none';
    if (this.btns.aim) this.btns.aim.classList.toggle('on', this.aimOn);
    // araçtayken silah/nişan/yürü butonları anlamsız: gizle
    const car = this.g.isInCar();
    for (const k of ['aim', 'reload', 'weapon']) this.btns[k].style.display = car ? 'none' : 'flex';
    this.btns.horn.style.display = car ? 'flex' : 'none';
    this.btns.sprint.style.display = car ? 'none' : 'flex';
    this.btns.jump.textContent = car ? 'EL FRENİ' : 'ZIPLA';
    this.btns.act.textContent = car ? 'İN' : 'E';
  }

  dispose() {
    cancelAnimationFrame(this.raf);
    window.removeEventListener('resize', this.layout); window.removeEventListener('orientationchange', this.layout);
    this.root.remove(); this.style.remove();
  }
}
