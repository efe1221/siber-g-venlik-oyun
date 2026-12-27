import { useEffect, useRef, useState } from 'react';

interface UtopianBinaryBackgroundProps {
  intensity?: 'hero' | 'workspace';
}

const BACKDROP_IMAGE_URL = '/src/assets/images/utopian_cyber_horizon_1798374817788.jpg';

export function UtopianBinaryBackground({
  intensity = 'workspace',
}: UtopianBinaryBackgroundProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [imgFailed, setImgFailed] = useState(false);
  const isHero = intensity === 'hero';

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let elapsedMs = 0;
    let lastTime = performance.now();
    let rafId = 0;

    // Precompute exact color ramp from MatrixRainRenderer in cyber_simulator_grafik.py
    const rowColors: string[] = [];
    for (let rowIdx = 0; rowIdx < 15; rowIdx++) {
      if (rowIdx === 0) {
        rowColors.push('rgb(96, 245, 255)');
      } else {
        const g = Math.min(255, 112 + rowIdx * 7);
        rowColors.push(`rgb(34, ${g}, 154)`);
      }
    }

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const drawFrame = () => {
      ctx.clearRect(0, 0, width, height);
      ctx.font = '500 13px "IBM Plex Mono", Consolas, monospace';
      ctx.textBaseline = 'top';
      ctx.textAlign = 'left';
      ctx.globalAlpha = isHero ? 0.34 : 0.22;

      const colStep = isHero ? 20 : 28;
      const topY = isHero ? 0 : 96;
      const rainHeight = Math.max(100, height - topY);
      const ticks = Math.floor(elapsedMs);

      let colIdx = 0;
      for (let xPos = 8; xPos < width; xPos += colStep) {
        const speed = 22 + ((colIdx * 17) % 48);
        const streamHeight = 140 + ((colIdx * 53) % 260);
        const rowCount = 6 + ((colIdx * 7) % 12);
        const rowSpacing = 12 + ((colIdx * 3) % 7);
        const xJitter = (colIdx * 5) % 5;
        const yStart =
          ((Math.floor(ticks / speed) + colIdx * 43) %
            (rainHeight + streamHeight)) -
          streamHeight;

        for (let rowIdx = 0; rowIdx < rowCount; rowIdx++) {
          const yPos = topY + yStart + rowIdx * rowSpacing;
          if (yPos < topY - 14 || yPos >= height) continue;
          const val =
            (colIdx * 7 + rowIdx * 11 + Math.floor(ticks / 270)) % 5 !== 0
              ? '1'
              : '0';
          ctx.fillStyle = rowColors[rowIdx % 15];
          ctx.fillText(val, xPos + xJitter, yPos + ((rowIdx + colIdx) % 3));
        }
        colIdx += 1;
      }

      ctx.globalAlpha = 1;
    };

    resize();
    drawFrame();

    if (!prefersReducedMotion) {
      let accumulated = 0;
      const tick = (now: number) => {
        const dt = Math.min(0.08, Math.max(0.001, (now - lastTime) / 1000));
        lastTime = now;
        elapsedMs += dt * 1000;
        accumulated += dt * 1000;
        if (accumulated >= 42) {
          accumulated = 0;
          drawFrame();
        }
        rafId = window.requestAnimationFrame(tick);
      };
      rafId = window.requestAnimationFrame(tick);
    }

    window.addEventListener('resize', resize);
    return () => {
      window.removeEventListener('resize', resize);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [isHero]);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 select-none overflow-hidden bg-[#05122A]"
    >
      {!imgFailed ? (
        <img
          src={BACKDROP_IMAGE_URL}
          alt=""
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className={`h-full w-full object-cover object-center transition-opacity duration-500 ${
            isHero ? 'opacity-65' : 'opacity-26'
          }`}
        />
      ) : (
        <div className="h-full w-full bg-gradient-to-br from-[#030C1E] via-[#05122A] to-[#0B2642]" />
      )}

      {/* Horizontal fade inspired by LoginScene shade ramp in cyber_simulator_grafik.py */}
      <div
        className="absolute inset-0"
        style={{
          background: isHero
            ? 'linear-gradient(90deg, rgba(2, 12, 30, 0.84) 0%, rgba(2, 12, 30, 0.72) 48%, rgba(2, 12, 30, 0.34) 76%, rgba(2, 12, 30, 0.48) 100%), linear-gradient(180deg, rgba(3, 12, 30, 0.45) 0%, rgba(5, 18, 42, 0.25) 50%, rgba(3, 12, 30, 0.78) 100%)'
            : 'linear-gradient(180deg, rgba(2, 12, 29, 0.86) 0%, rgba(3, 14, 30, 0.78) 55%, rgba(2, 12, 29, 0.92) 100%)',
        }}
      />

      {/* Live cyan/blue 0-1 Matrix Rain canvas */}
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
    </div>
  );
}
