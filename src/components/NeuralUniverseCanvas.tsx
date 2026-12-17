import React, { useEffect, useRef } from 'react';

interface NeuralUniverseCanvasProps {
  reducedMotion?: boolean;
  className?: string;
}

interface Vec3 {
  x: number;
  y: number;
  z: number;
}

const VERTICES: Vec3[] = [
  { x: 0, y: 1.25, z: 0 },
  { x: 0, y: -1.25, z: 0 },
  { x: 1.25, y: 0, z: 0 },
  { x: -1.25, y: 0, z: 0 },
  { x: 0, y: 0, z: 1.25 },
  { x: 0, y: 0, z: -1.25 },
  // Outer orbital neural nodes
  { x: 1.85, y: 0.75, z: 0.6 },
  { x: -1.75, y: -0.7, z: 0.8 },
  { x: 0.65, y: -1.55, z: -0.9 },
  { x: -0.8, y: 1.5, z: -0.75 },
];

const EDGES: [number, number][] = [
  [0, 2], [0, 3], [0, 4], [0, 5],
  [1, 2], [1, 3], [1, 4], [1, 5],
  [2, 4], [4, 3], [3, 5], [5, 2],
  [0, 9], [2, 6], [3, 7], [1, 8], [6, 9], [7, 8],
];

export const NeuralUniverseCanvas: React.FC<NeuralUniverseCanvasProps> = ({
  reducedMotion = false,
  className = '',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    let angleY = 0.45;
    let angleX = 0.25;
    let lastTime = performance.now();
    let slowFrames = 0;
    let simplified = reducedMotion;

    const draw = (now: number) => {
      const dt = now - lastTime;
      lastTime = now;
      if (dt > 50) {
        slowFrames += 1;
        if (slowFrames > 6) simplified = true;
      }

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      const width = Math.max(200, Math.floor(rect.width));
      const height = Math.max(200, Math.floor(rect.height));
      if (canvas.width !== width * dpr || canvas.height !== height * dpr) {
        canvas.width = width * dpr;
        canvas.height = height * dpr;
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, width, height);

      if (!simplified) {
        angleY += 0.0065;
        angleX += 0.0022;
      }

      const cosY = Math.cos(angleY);
      const sinY = Math.sin(angleY);
      const cosX = Math.cos(angleX);
      const sinX = Math.sin(angleX);

      const scale = Math.min(width, height) * 0.27;
      const cx = width / 2;
      const cy = height / 2;

      const projected = VERTICES.map((v) => {
        const x1 = v.x * cosY - v.z * sinY;
        const z1 = v.z * cosY + v.x * sinY;
        const y2 = v.y * cosX - z1 * sinX;
        const z2 = z1 * cosX + v.y * sinX;
        const perspective = 4.2 / (4.2 - z2);
        return {
          sx: cx + x1 * scale * perspective,
          sy: cy + y2 * scale * perspective,
          z: z2,
          p: perspective,
        };
      });

      // Subtle orbital ellipse
      ctx.beginPath();
      ctx.ellipse(cx, cy, scale * 1.65, scale * 0.62, -0.32, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(99, 102, 241, 0.28)';
      ctx.lineWidth = 1.25;
      ctx.stroke();

      // Edges
      for (const [i, j] of EDGES) {
        const a = projected[i];
        const b = projected[j];
        const avgDepth = (a.z + b.z) / 2;
        const alpha = Math.max(0.18, Math.min(0.8, 0.45 + avgDepth * 0.18));
        ctx.beginPath();
        ctx.moveTo(a.sx, a.sy);
        ctx.lineTo(b.sx, b.sy);
        ctx.strokeStyle = i >= 6 || j >= 6
          ? `rgba(139, 92, 246, ${alpha})`
          : `rgba(56, 189, 248, ${alpha})`;
        ctx.lineWidth = i < 6 && j < 6 ? 1.8 : 1.1;
        ctx.stroke();
      }

      // Nodes
      projected.forEach((pt, idx) => {
        const radius = (idx < 6 ? 5.2 : 4.2) * pt.p;
        ctx.beginPath();
        ctx.arc(pt.sx, pt.sy, radius, 0, Math.PI * 2);
        ctx.fillStyle = idx < 6 ? '#38BDF8' : '#A78BFA';
        ctx.fill();
        ctx.beginPath();
        ctx.arc(pt.sx, pt.sy, radius * 0.42, 0, Math.PI * 2);
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
      });

      ctx.restore();

      if (!simplified) {
        animId = requestAnimationFrame(draw);
      }
    };

    animId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(animId);
  }, [reducedMotion]);

  return (
    <canvas
      ref={canvasRef}
      data-testid="neural-universe-canvas"
      className={`w-full h-full block ${className}`}
      aria-label="Interactive 3D geometric neural network concept visualization"
    />
  );
};
