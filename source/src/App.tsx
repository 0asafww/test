import { useEffect, useRef, useState } from 'react';
import { Game } from './game/Game';
import { isTouchDevice } from './game/touch';
import { loadGlbAssets } from './game/glbmodels';
import type { HudState } from './game/types';
import { Hud, Menu, Pause, Shop } from './Hud';
import { Phone } from './Phone';

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const miniRef = useRef<HTMLCanvasElement>(null);
  const gameRef = useRef<Game | null>(null);
  const [hud, setHud] = useState<HudState | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let game: Game | null = null;
    let dead = false;
    const t = setTimeout(async () => {
      try {
        if (!canvasRef.current) return;
        await loadGlbAssets();
        if (dead) return;
        game = new Game(canvasRef.current, () => miniRef.current, setHud);
        gameRef.current = game;
        (window as unknown as { __game?: Game }).__game = game;
        game.start();
      } catch (e) {
        console.error(e);
        setError(String((e as Error)?.message || e));
      }
    }, 60);
    return () => {
      dead = true;
      clearTimeout(t);
      game?.dispose();
      gameRef.current = null;
    };
  }, []);

  const touch = isTouchDevice();
  const mode = hud?.mode ?? 'loading';
  return (
    <div className="fixed inset-0 overflow-hidden bg-black">
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
      {hud && (touch
        ? <div className="absolute left-0 top-0" style={{ transform: 'scale(0.58)', transformOrigin: '0 0', width: '172.4%', height: '172.4%', pointerEvents: 'none' }}><Hud h={hud} miniRef={miniRef} /></div>
        : <Hud h={hud} miniRef={miniRef} />)}
      {hud && mode === 'playing' && <Phone h={hud} game={gameRef.current} />}
      {!hud && (
        <>
          <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-[#0a0418] text-white">
            <div className="animate-pulse text-6xl tracking-[0.3em]" style={{ fontFamily: "'Bebas Neue', Impact, sans-serif" }}>NEON COAST</div>
            <div className="mt-3 text-sm tracking-[0.4em] text-pink-300">ŞEHİR OLUŞTURULUYOR...</div>
            {error && <div className="mt-6 max-w-lg text-center text-red-400">WebGL başlatılamadı: {error}</div>}
          </div>
        </>
      )}
      {hud && mode === 'menu' && <Menu ready hasSave={hud.hasSave} onStart={() => gameRef.current?.beginStory()} onContinue={() => gameRef.current?.continueGame()} />}
      {hud && mode === 'paused' && hud.shop && (
        <Shop s={hud.shop} money={hud.money} onBuy={(i) => gameRef.current?.shopBuyIndex(i)} onClose={() => gameRef.current?.closeShop()} />
      )}
      {hud && mode === 'paused' && !hud.shop && (
        <Pause onResume={() => gameRef.current?.resume()} muted={hud.muted} onMute={() => gameRef.current?.setMuted(!hud.muted)} gfx={hud.gfx}
          onPreset={(p) => gameRef.current?.setPreset(p)} onAuto={() => gameRef.current?.setGfx({ auto: !hud.gfx.auto })}
          onScale={(v) => gameRef.current?.setGfx({ scale: v })} onShadows={(v) => gameRef.current?.setGfx({ shadows: v })}
          onBloom={() => gameRef.current?.setGfx({ bloom: !hud.gfx.bloom })} />
      )}
    </div>
  );
}
