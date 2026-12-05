import type { HudState } from './game/types';

const FONT = "'Bebas Neue', Impact, 'Arial Narrow Bold', 'Arial Black', sans-serif";
const BODY = "'Rajdhani', 'Segoe UI', system-ui, sans-serif";
const SPEAKER_COLORS: Record<string, string> = { Kerem: '#38e8ff', Lale: '#ff6fb5', Diego: '#ffa43a' };

export function Controls() {
  const rows: [string, string][] = [
    ['W A S D', 'Yürü / Sür'], ['FARE', 'Kamera'], ['SOL TIK', 'Ateş et'], ['SAĞ TIK', 'Nişan al'],
    ['SHIFT', 'Koş'], ['SPACE', 'Zıpla / El freni'], ['F', 'Araca bin / in'], ['R', 'Şarjör değiştir'],
    ['1 – 5 / TEKERLEK', 'Silah seç'], ['Q', 'Radyo istasyonu'], ['H', 'Korna'], ['V', 'Araç kamerası'],
    ['T', 'Zamanı ileri al'], ['M', 'Sesi kapat'], ['ENTER', 'Diyaloğu geç'], ['ESC / P', 'Duraklat'],
  ];
  return (
    <div className="grid grid-cols-2 gap-x-8 gap-y-1.5 text-sm" style={{ fontFamily: BODY }}>
      {rows.map(([k, v]) => (
        <div key={k} className="flex items-center gap-3">
          <span className="min-w-[96px] rounded border border-white/30 bg-white/10 px-2 py-0.5 text-center text-[12px] font-bold tracking-wider text-white">{k}</span>
          <span className="text-white/80">{v}</span>
        </div>
      ))}
    </div>
  );
}

export function Menu({ onStart, onContinue, hasSave, ready }: { onStart: () => void; onContinue: () => void; hasSave: boolean; ready: boolean }) {
  return (
    <div className="absolute inset-0 z-40 flex items-end justify-start overflow-y-auto"
      style={{ background: 'linear-gradient(90deg, rgba(10,4,30,0.88) 0%, rgba(10,4,30,0.35) 55%, rgba(10,4,30,0) 100%), linear-gradient(0deg, rgba(10,4,30,0.8), rgba(10,4,30,0) 45%)' }}>
      <div className="m-8 mb-10 max-w-3xl md:m-16">
        <div className="mb-2 text-sm tracking-[0.5em] text-cyan-300" style={{ fontFamily: BODY, fontWeight: 700 }}>AÇIK DÜNYA · AKSİYON · HİKAYE</div>
        <h1 className="leading-[0.85] text-transparent" style={{
          fontFamily: FONT, fontSize: 'clamp(56px, min(14vw, 22vh), 190px)', letterSpacing: '0.02em',
          background: 'linear-gradient(180deg,#fff2 0%,#ffd1e8 18%,#ff5fb0 48%,#ff8a3d 78%,#ffc23d 100%)', WebkitBackgroundClip: 'text', backgroundClip: 'text',
          filter: 'drop-shadow(0 0 28px rgba(255,70,170,0.55)) drop-shadow(0 6px 0 rgba(60,0,60,0.6))',
        }}>NEON<br />COAST</h1>
        <div className="mt-3 flex items-center gap-4">
          <div className="h-[3px] w-24 bg-gradient-to-r from-pink-500 to-orange-400" />
          <div className="text-2xl tracking-[0.3em] text-white" style={{ fontFamily: FONT }}>BÖLÜM I · GÜN BATIMI</div>
        </div>
        <p className="mt-5 max-w-xl text-lg leading-snug text-white/85" style={{ fontFamily: BODY }}>
          Altı yıl hapisten sonra Kerem şehre döner. Eski ortağı Lale ile birlikte son bir iş, bir ihanet ve neon ışıklı bir şehir...
          Araba çal, silahlanmış çetelerle çatış, polisten kaç ve büyük vurguyu gerçekleştir.
        </p>
        <button disabled={!ready} onClick={onStart}
          className="group mt-7 inline-flex items-center gap-3 rounded-sm border-2 border-pink-400 bg-pink-500/20 px-10 py-3 text-4xl tracking-widest text-white shadow-[0_0_30px_rgba(255,60,160,0.5)] transition hover:bg-pink-500 hover:shadow-[0_0_50px_rgba(255,60,160,0.9)] disabled:opacity-50"
          style={{ fontFamily: FONT }}>
          {ready ? 'OYUNA BAŞLA' : 'YÜKLENİYOR...'} <span className="transition group-hover:translate-x-1">▶</span>
        </button>
        {hasSave && (
          <button onClick={onContinue} className="ml-3 mt-7 inline-flex items-center gap-3 rounded-sm border-2 border-cyan-300 bg-cyan-500/20 px-8 py-3 text-4xl tracking-widest text-white transition hover:bg-cyan-500" style={{ fontFamily: FONT }}>DEVAM ET</button>
        )}
        <div className="mt-6 hidden rounded border border-white/15 bg-black/35 p-4 backdrop-blur-sm [@media(min-height:780px)]:block"><Controls /></div>
        <div className="mt-3 text-sm text-white/60" style={{ fontFamily: BODY }}>🔊 Ses açık oynamanız önerilir · Tam ekran + masaüstü tarayıcı için tasarlandı</div>
      </div>
    </div>
  );
}

function Stars({ n, flash }: { n: number; flash: boolean }) {
  return (
    <div className="flex gap-1 text-3xl" style={{ textShadow: '0 2px 0 #000' }}>
      {[0, 1, 2, 3, 4].map((i) => (
        <span key={i} className={i < n ? (flash ? 'animate-pulse' : '') : ''}
          style={{ color: i < n ? '#ffd23f' : 'rgba(255,255,255,0.22)', filter: i < n ? 'drop-shadow(0 0 8px rgba(255,210,60,0.9))' : 'none', animation: i < n && flash ? 'blinkStar 0.5s steps(2) infinite' : undefined }}>★</span>
      ))}
    </div>
  );
}

export function Hud({ h, miniRef }: { h: HudState; miniRef: React.RefObject<HTMLCanvasElement | null> }) {
  const playing = h.mode === 'playing' || h.mode === 'dead' || h.mode === 'paused';
  const hide = !playing;
  return (
    <div className="pointer-events-none absolute inset-0 z-20 select-none" style={{ fontFamily: BODY, opacity: hide ? 0 : 1 }}>
      {h.perf && <div className="absolute left-1/2 top-1 -translate-x-1/2 rounded bg-black/70 px-3 py-1 font-mono text-xs text-lime-300">{h.perf}</div>}
      {h.swimming && !h.cine && <div className="absolute left-1/2 top-[56%] -translate-x-1/2 text-xl tracking-widest text-cyan-200" style={{ fontFamily: FONT }}>🏊 YÜZÜYORSUN</div>}
      {h.boss && !h.cine && (
        <div className="absolute left-1/2 top-4 w-[min(520px,70vw)] -translate-x-1/2">
          <div className="mb-1 text-center text-xl tracking-[0.4em] text-red-300" style={{ fontFamily: FONT }}>{h.boss.name}</div>
          <div className="h-3 overflow-hidden rounded-sm border border-black bg-black/60"><div className="h-full bg-gradient-to-r from-red-700 to-red-400" style={{ width: `${h.boss.hp * 100}%` }} /></div>
        </div>
      )}
      {h.arrest > 0.02 && !h.cine && (
        <div className="absolute left-1/2 top-[68%] w-64 -translate-x-1/2 text-center">
          <div className="mb-1 text-lg tracking-widest text-blue-200" style={{ fontFamily: FONT }}>TUTUKLANIYORSUN — HAREKET ET!</div>
          <div className="h-2 overflow-hidden rounded-sm bg-black/60"><div className="h-full bg-blue-400" style={{ width: `${h.arrest * 100}%` }} /></div>
        </div>
      )}
      {h.busted && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/40">
          <div className="text-[min(18vw,200px)] leading-none tracking-[0.08em] text-blue-400" style={{ fontFamily: FONT, textShadow: '0 6px 0 #000, 0 0 50px rgba(60,100,255,0.7)' }}>YAKALANDIN</div>
        </div>
      )}
      {/* hasar & hız efektleri */}
      <div className="absolute inset-0" style={{ background: 'radial-gradient(ellipse at center, rgba(255,0,0,0) 40%, rgba(220,0,20,0.85) 100%)', opacity: h.hurt }} />
      <div className="absolute inset-0" style={{ background: 'radial-gradient(ellipse at center, rgba(255,255,255,0) 55%, rgba(255,255,255,0.35) 100%)', opacity: h.speedFx * 0.6 }} />

      {/* sinematik çubuklar */}
      <div className="absolute left-0 right-0 top-0 bg-black transition-all duration-700" style={{ height: h.cine ? '11vh' : 0 }} />
      <div className="absolute bottom-0 left-0 right-0 bg-black transition-all duration-700" style={{ height: h.cine ? '16vh' : 0 }} />

      {/* sol üst: görev + bildirimler */}
      {!h.cine && (
        <div className="absolute left-5 top-5 w-80">
          {h.mission && (
            <div className="mb-2 inline-block border-l-4 border-yellow-300 bg-black/45 px-3 py-1 text-sm tracking-widest text-yellow-200 backdrop-blur-sm">
              GÖREV · {h.mission.toUpperCase()}
            </div>
          )}
          <div className="flex flex-col gap-1">
            {h.toasts.map((t) => (
              <div key={t.id} className="w-fit rounded-sm bg-black/55 px-3 py-1 text-base font-semibold text-white" style={{ animation: 'slideIn .3s ease-out' }}>{t.text}</div>
            ))}
          </div>
        </div>
      )}

      {/* sağ üst */}
      {!h.cine && (
        <div className="absolute right-6 top-4 flex flex-col items-end gap-0.5">
          <div className="text-xl tracking-widest text-white/90" style={{ fontFamily: FONT, textShadow: '0 2px 0 #000' }}>{h.clock} {h.night > 0.5 ? '🌙' : '☀'}</div>
          <div className="text-5xl text-[#7bd88f]" style={{ fontFamily: FONT, textShadow: '0 3px 0 #000, 0 0 14px rgba(80,220,120,0.4)', letterSpacing: '0.04em' }}>
            ${h.money.toLocaleString('tr-TR')}
          </div>
          <Stars n={h.stars} flash={h.starsFlash} />
          {!h.inCar && (
            <div className="mt-2 flex items-center gap-3 rounded-sm bg-black/45 px-3 py-1.5 backdrop-blur-sm">
              <span className="text-lg tracking-widest text-white" style={{ fontFamily: FONT }}>{h.weapon.name}</span>
              {h.weapon.id !== 0 && (
                <span className="text-2xl font-bold text-yellow-200" style={{ fontFamily: FONT }}>
                  {h.weapon.reloading ? 'ŞARJÖR...' : `${h.weapon.mag} / ${h.weapon.reserve}`}
                </span>
              )}
            </div>
          )}
        </div>
      )}

      {/* sol alt: minimap & can */}
      {(
        <div className="absolute bottom-6 left-6" style={{ visibility: h.cine ? 'hidden' : 'visible' }}>
          <div key={h.areaKey} className="mb-2 text-2xl tracking-[0.2em] text-white" style={{ fontFamily: FONT, textShadow: '0 2px 0 #000', animation: 'areaIn 4s ease-out forwards' }}>{h.area}</div>
          <div className="relative h-[210px] w-[210px] rounded-full border-4 border-white/80 bg-black/50 shadow-[0_0_25px_rgba(0,0,0,0.8)]">
            <canvas ref={miniRef} width={202} height={202} className="rounded-full" />
          </div>
          <div className="mt-2 flex w-[210px] flex-col gap-1">
            <div className="h-3 w-full overflow-hidden rounded-sm border border-black/70 bg-black/60"><div className="h-full bg-gradient-to-r from-green-600 to-green-400 transition-all" style={{ width: `${h.hp}%` }} /></div>
            <div className="h-2 w-full overflow-hidden rounded-sm border border-black/70 bg-black/60"><div className="h-full bg-gradient-to-r from-blue-600 to-sky-400 transition-all" style={{ width: `${h.armor}%` }} /></div>
          </div>
        </div>
      )}

      {/* sağ alt: hız göstergesi */}
      {!h.cine && h.inCar && (
        <div className="absolute bottom-6 right-6 flex flex-col items-end">
          <div className="flex items-end gap-3">
            <div className="text-3xl text-white/70" style={{ fontFamily: FONT }}>{h.gear < 0 ? 'R' : h.gear === 0 ? 'N' : h.gear}</div>
            <div className="text-8xl leading-none text-white" style={{ fontFamily: FONT, textShadow: '0 4px 0 #000, 0 0 18px rgba(255,80,170,0.6)' }}>{h.speed}</div>
            <div className="mb-2 text-xl tracking-widest text-pink-300" style={{ fontFamily: FONT }}>KM/S</div>
          </div>
          <div className="mt-1 h-2 w-56 overflow-hidden rounded-sm border border-black/70 bg-black/60">
            <div className="h-full transition-all" style={{ width: `${h.carHp}%`, background: h.carHp > 40 ? '#7bd88f' : h.carHp > 20 ? '#ffb23f' : '#ff3b3b' }} />
          </div>
          <div className="mt-2 rounded-sm bg-black/50 px-3 py-1 text-sm tracking-widest text-cyan-200">📻 {h.radio} <span className="text-white/40">[Q]</span></div>
        </div>
      )}

      {/* nişangah */}
      {!h.cine && h.armed && h.mode === 'playing' && (
        <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
          <div className="rounded-full border-2 transition-all duration-150" style={{ width: h.aiming ? 14 : 26, height: h.aiming ? 14 : 26, borderColor: h.hit ? '#ff3b3b' : 'rgba(255,255,255,0.85)', boxShadow: '0 0 4px #000' }} />
          <div className="absolute left-1/2 top-1/2 h-1 w-1 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white" />
          {h.hit && <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-3xl font-black text-red-500">✕</div>}
        </div>
      )}

      {/* etkileşim ipucu */}
      {!h.cine && h.prompt && (
        <div className="absolute left-1/2 top-[62%] -translate-x-1/2 rounded bg-black/60 px-4 py-1.5 text-xl font-bold tracking-wide text-white backdrop-blur-sm">{h.prompt}</div>
      )}

      {/* hedef & süre */}
      {!h.cine && h.objective && (
        <div className="absolute bottom-24 left-1/2 flex -translate-x-1/2 flex-col items-center">
          <div className="rounded-sm bg-black/55 px-5 py-1.5 text-xl font-semibold tracking-wide text-yellow-200 backdrop-blur-sm" style={{ textShadow: '0 1px 0 #000' }}>
            ▸ {h.objective}{h.progress ? ` (${h.progress})` : ''}
            {h.timer > 0 && <span className="ml-3 rounded bg-red-600 px-2 text-white">{Math.ceil(h.timer)} sn</span>}
          </div>
        </div>
      )}

      {/* altyazı */}
      {h.subtitle && (
        <div className="absolute left-1/2 w-[min(900px,90vw)] -translate-x-1/2 text-center" style={{ bottom: h.cine ? '3vh' : '9.5rem' }}>
          <div className="inline-block rounded-sm bg-black/60 px-5 py-2 text-xl leading-snug text-white backdrop-blur-sm md:text-2xl" style={{ textShadow: '0 2px 0 #000' }}>
            <span className="mr-2 font-bold" style={{ color: SPEAKER_COLORS[h.subtitle.speaker] || '#fff' }}>{h.subtitle.speaker}:</span>
            {h.subtitle.text}
          </div>
          {h.cine && <div className="mt-1 text-xs tracking-widest text-white/50">[ENTER] GEÇ</div>}
        </div>
      )}

      {/* banner */}
      {h.banner && (
        <div className="absolute left-1/2 top-[24%] -translate-x-1/2 whitespace-nowrap text-center" style={{ animation: 'bannerIn .6s cubic-bezier(.2,1.4,.4,1)' }}>
          <div className="text-5xl tracking-[0.12em] md:text-8xl" style={{
            fontFamily: FONT,
            color: h.banner.kind === 'pass' ? '#ffd23f' : h.banner.kind === 'fail' ? '#ff3b3b' : '#ffffff',
            textShadow: `0 4px 0 #000, 0 0 30px ${h.banner.kind === 'pass' ? 'rgba(255,200,60,0.8)' : h.banner.kind === 'fail' ? 'rgba(255,40,40,0.8)' : 'rgba(255,255,255,0.4)'}`,
          }}>{h.banner.title}</div>
          <div className="mt-1 text-2xl tracking-widest text-white/90" style={{ fontFamily: FONT, textShadow: '0 2px 0 #000' }}>{h.banner.sub}</div>
        </div>
      )}

      {/* öldün */}
      {h.wasted && (
        <div className="absolute inset-0 flex items-center justify-center" style={{ background: 'radial-gradient(ellipse at center, rgba(0,0,0,0) 30%, rgba(0,0,0,0.65) 100%)' }}>
          <div className="text-[min(18vw,220px)] leading-none tracking-[0.08em] text-red-600" style={{ fontFamily: FONT, textShadow: '0 6px 0 #000, 0 0 50px rgba(255,0,0,0.6)', animation: 'wastedIn 1.6s ease-out forwards' }}>ÖLDÜN</div>
        </div>
      )}
    </div>
  );
}

export function Shop({ s, money, onBuy, onClose }: { s: NonNullable<HudState['shop']>; money: number; onBuy: (i: number) => void; onClose: () => void }) {
  return (
    <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/65 backdrop-blur-sm">
      <div className="w-[min(560px,92vw)] rounded border border-cyan-300/50 bg-[#0a1424]/95 p-6 text-white shadow-[0_0_60px_rgba(60,200,255,0.3)]">
        <div className="text-5xl tracking-widest" style={{ fontFamily: FONT }}>{s.title}</div>
        <div className="mb-4 text-lg text-green-300" style={{ fontFamily: BODY }}>Cüzdan: ${money.toLocaleString('tr-TR')}</div>
        <div className="flex flex-col gap-2">
          {s.items.map((it, i) => (
            <button key={it.id} disabled={it.disabled} onClick={() => onBuy(i)}
              className="flex items-center justify-between rounded-sm border border-white/25 px-4 py-2 text-left text-lg transition enabled:hover:bg-cyan-500/30 disabled:opacity-35" style={{ fontFamily: BODY }}>
              <span><span className="mr-2 text-cyan-300">{i + 1}</span>{it.label}{it.note ? <em className="ml-2 text-sm text-white/60">({it.note})</em> : null}</span>
              <span className="text-green-300">{it.price > 0 ? `$${it.price.toLocaleString('tr-TR')}` : 'ÜCRETSİZ'}</span>
            </button>
          ))}
        </div>
        <button onClick={onClose} className="mt-4 rounded-sm border-2 border-white/40 px-6 py-1 text-2xl tracking-widest hover:bg-white/20" style={{ fontFamily: FONT }}>KAPAT [ESC]</button>
      </div>
    </div>
  );
}

export function Pause({ onResume, muted, onMute, gfx, onPreset, onAuto, onScale, onShadows, onBloom }: {
  onResume: () => void; muted: boolean; onMute: () => void; gfx: HudState['gfx'];
  onPreset: (p: 'low' | 'medium' | 'high') => void; onAuto: () => void; onScale: (v: number) => void; onShadows: (v: number) => void; onBloom: () => void;
}) {
  const b = (on: boolean) => `rounded-sm border px-3 py-1 text-lg tracking-widest ${on ? 'border-pink-400 bg-pink-500/40' : 'border-white/30 hover:bg-white/15'}`;
  return (
    <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/65 backdrop-blur-sm">
      <div className="max-w-2xl rounded border border-pink-400/50 bg-[#120a24]/95 p-8 shadow-[0_0_60px_rgba(255,60,160,0.3)]">
        <div className="mb-4 text-6xl tracking-widest text-white" style={{ fontFamily: FONT }}>DURAKLATILDI</div>
        <Controls />
        <div className="mt-4 rounded border border-white/15 p-3 text-white" style={{ fontFamily: BODY }}>
          <div className="mb-2 text-sm tracking-widest text-cyan-300">GRAFİK · {gfx.preset === 'custom' ? 'ÖZEL' : gfx.preset.toUpperCase()} · F3: performans paneli</div>
          <div className="flex flex-wrap gap-2">
            <button className={b(gfx.preset === 'low')} onClick={() => onPreset('low')}>DÜŞÜK</button>
            <button className={b(gfx.preset === 'medium')} onClick={() => onPreset('medium')}>ORTA</button>
            <button className={b(gfx.preset === 'high')} onClick={() => onPreset('high')}>YÜKSEK</button>
            <button className={b(gfx.auto)} onClick={onAuto}>OTOMATİK ÖLÇEK: {gfx.auto ? 'AÇIK' : 'KAPALI'}</button>
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-3 text-base">
            <label>Çözünürlük {Math.round(gfx.scale * 100)}%
              <input type="range" min={50} max={100} step={5} value={Math.round(gfx.scale * 100)} onChange={(e) => onScale(+e.target.value / 100)} className="ml-2 align-middle" /></label>
            <button className={b(gfx.shadows > 0)} onClick={() => onShadows(gfx.shadows > 0 ? 0 : 2)}>GÖLGE: {gfx.shadows > 0 ? 'AÇIK' : 'KAPALI'}</button>
            <button className={b(gfx.bloom)} onClick={onBloom}>BLOOM: {gfx.bloom ? 'AÇIK' : 'KAPALI'}</button>
          </div>
        </div>
        <div className="mt-6 flex gap-3">
          <button onClick={onResume} className="rounded-sm border-2 border-pink-400 bg-pink-500/30 px-8 py-2 text-3xl tracking-widest text-white transition hover:bg-pink-500" style={{ fontFamily: FONT }}>DEVAM ET</button>
          <button onClick={onMute} className="rounded-sm border-2 border-white/40 px-6 py-2 text-3xl tracking-widest text-white transition hover:bg-white/20" style={{ fontFamily: FONT }}>{muted ? '🔇 SES KAPALI' : '🔊 SES AÇIK'}</button>
        </div>
      </div>
    </div>
  );
}
