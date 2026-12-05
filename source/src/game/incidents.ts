import type { Game } from './Game';
import type { Car } from './types';
import { nearestNode, pickNext } from './vehicles';

export type IncidentKind = 'police' | 'ambulance' | 'taxi';
export interface Incident {
  id: number; kind: IncidentKind; label: string; status: 'yolda' | 'olay yerinde' | 'bitti' | 'iptal';
  x: number; z: number; car: Car | null; t: number; stage: number; crew: number[];
}
export interface IncidentView { id: number; label: string; status: string; eta: number }

/** Ortak olay yöneticisi: telefondan gelen çağrı -> gerçek araç + ekip, olay yerinde davranış, ayrılış. */
export class IncidentManager {
  list: Incident[] = [];
  private nid = 1;
  constructor(private g: Game) {}

  views(): IncidentView[] {
    return this.list.filter((i) => i.status !== 'bitti' && i.status !== 'iptal').slice(-4).map((i) => ({
      id: i.id, label: i.label, status: i.status, eta: i.car && i.status === 'yolda' ? Math.max(1, Math.round(Math.hypot(i.car.x - i.x, i.car.z - i.z) / 20)) : 0,
    }));
  }

  /** Aktif aynı tür çağrı var mı? */
  active(kind: IncidentKind) { return this.list.some((i) => i.kind === kind && (i.status === 'yolda' || i.status === 'olay yerinde')); }

  call(kind: IncidentKind): string {
    const g = this.g, pl = g.player;
    if (g.pl.dead) return 'Şu an arama yapamazsın.';
    if (this.active(kind)) return 'Ekip zaten yolda.';
    const spot = g.world.spots.find((s) => s.id === (kind === 'ambulance' ? 'hospital' : 'police'));
    let sx = spot ? spot.x + 12 : pl.x + 120, sz = spot ? spot.z - 3 : pl.z;
    let type: Car['type'] = kind === 'police' ? 'police' : kind === 'ambulance' ? 'ambulance' : 'taxi';
    let car: Car | null = null;
    if (kind === 'ambulance') car = g.cars.find((c) => c.type === 'ambulance' && c.mode === 'idle' && c.driver === 'none' && !c.dead) ?? null;
    if (kind === 'taxi') { sx = pl.x + (Math.random() < 0.5 ? -1 : 1) * 130; sz = pl.z + 40; }
    if (!car) car = g.spawnCar(type, kind === 'taxi' ? 0xf2c230 : kind === 'police' ? 0x15151a : 0xf4f6f8, sx, sz, 0, 'ai', 'dispatch');
    const inc: Incident = { id: this.nid++, kind, label: kind === 'police' ? 'Polis' : kind === 'ambulance' ? 'Ambulans' : 'Taksi', status: 'yolda', x: pl.x, z: pl.z, car, t: 0, stage: 0, crew: [] };
    car.driver = 'ai'; car.mode = 'dispatch'; car.dest = { x: pl.x, z: pl.z };
    const na = nearestNode(car.x), nb = nearestNode(car.z); car.prevA = na; car.prevB = nb; car.nodeA = na; car.nodeB = nb; pickNext(car);
    this.list.push(inc);
    return kind === 'police' ? 'Polis yönlendirildi.' : kind === 'ambulance' ? 'Ambulans yola çıktı.' : 'Taksi yola çıktı.';
  }

  cancel(id: number) {
    const i = this.list.find((q) => q.id === id); if (!i || i.status !== 'yolda') return;
    i.status = 'iptal'; this.release(i);
  }

  private release(i: Incident) {
    const c = i.car; if (!c || c.dead) return;
    c.dest = undefined; c.mode = 'traffic'; c.driver = 'ai';
    const na = nearestNode(c.x), nb = nearestNode(c.z); c.prevA = na; c.prevB = nb; c.nodeA = na; c.nodeB = nb; pickNext(c);
    c.keep = false;
  }

  update(dt: number) {
    const g = this.g, pl = g.player;
    for (const i of this.list) {
      if (i.status === 'bitti' || i.status === 'iptal') continue;
      const c = i.car;
      if (!c || c.dead || !g.cars.includes(c)) { i.status = 'iptal'; if (i.kind !== 'taxi') g.toast(`${i.label} ekibi araçsız kaldı`); continue; }
      i.t += dt;
      if (i.status === 'yolda') {
        if (i.kind === 'taxi') { c.dest = { x: pl.x, z: pl.z }; }
        const d = Math.hypot(c.x - (c.dest?.x ?? i.x), c.z - (c.dest?.z ?? i.z));
        if (d < 17 || i.t > 150) {
          if (i.t > 150 && d >= 17) { c.x = (c.dest?.x ?? i.x) - 10; c.z = (c.dest?.z ?? i.z); }
          i.x = c.dest?.x ?? pl.x; i.z = c.dest?.z ?? pl.z;
          i.status = 'olay yerinde'; i.t = 0; c.driver = 'none'; c.mode = 'idle'; c.dest = undefined; c.keep = true;
          this.arrive(i, c);
        }
      } else if (i.status === 'olay yerinde') {
        this.onScene(i, c, dt);
      }
    }
    if (this.list.length > 20) this.list = this.list.filter((i) => i.status === 'yolda' || i.status === 'olay yerinde');
  }

  private arrive(i: Incident, c: Car) {
    const g = this.g, pl = g.player;
    if (i.kind === 'taxi') { g.toast('Taksi geldi — bin ve sür (60 sn bekler)'); return; }
    const side = (k: number) => ({ x: c.x + Math.cos(c.yaw) * 2.4 * k, z: c.z - Math.sin(c.yaw) * 2.4 * k });
    const kinds = i.kind === 'police' ? (['cop', 'cop'] as const) : (['doc', 'doc'] as const);
    kinds.forEach((k, n) => {
      const p = g.spawnPed(k, side(n ? 1 : -1).x, side(n ? 1 : -1).z, { keep: true, name: k === 'cop' ? 'Memur' : 'Sağlıkçı' });
      p.state = 'idle'; i.crew.push(p.id);
    });
    if (i.kind === 'police') {
      const bodies = g.peds.filter((p) => p.state === 'dead' && p.kind !== 'cop' && Math.hypot(p.x - pl.x, p.z - pl.z) < 60).length;
      if (g.stars > 0) g.toast('Polis olay yerinde — aranıyorsun!');
      else if (bodies) { g.toast(`Polis olay yerini inceliyor (${bodies} ceset)`); }
      else g.toast('Polis geldi: şüpheli bir şey bulamadılar');
    } else {
      const dead = g.peds.filter((p) => p.state === 'dead' && Math.hypot(p.x - pl.x, p.z - pl.z) < 35);
      for (const p of dead) g.removePed(p);
      if (dead.length) g.toast(`Ambulans ${dead.length} kişiyi aldı`);
      else if (pl.hp < 100) g.toast('Sağlıkçılar sana bakıyor...');
      else g.toast('Ambulans geldi: yardıma gerek yok');
    }
  }

  private onScene(i: Incident, c: Car, dt: number) {
    const g = this.g, pl = g.player;
    if (i.kind === 'ambulance' && i.stage === 0 && Math.hypot(c.x - pl.x, c.z - pl.z) < 25 && pl.hp < 100 && i.t > 3) {
      i.stage = 1; pl.hp = 100; const fee = Math.min(g.money, 100); g.money -= fee; g.toast(fee ? `Tedavi tamam · -$${fee}` : 'Tedavi tamam (ücretsiz)');
    }
    const limit = i.kind === 'taxi' ? 60 : i.kind === 'police' ? 40 : 25;
    const using = g.inCar === c;
    if (using) { i.status = 'bitti'; c.keep = false; return; }
    if (i.t > limit) {
      i.status = 'bitti';
      for (const id of i.crew) { const p = g.peds.find((q) => q.id === id); if (p) g.removePed(p); }
      if (i.kind === 'taxi') { g.removeCar(c); return; }
      this.release(i);
    }
    void dt;
  }
}
