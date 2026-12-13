import React, { useEffect, useRef, useState } from 'react';

interface Interactive3DCoreProps {
  size?: number;
  label?: string;
  sublabel?: string;
  active?: boolean;
  onClick?: () => void;
  className?: string;
}

interface Vec3 {
  x: number;
  y: number;
  z: number;
}

const PHI = (1 + Math.sqrt(5)) / 2;

// Regular icosahedron vertices (normalized)
const RAW_VERTICES: Vec3[] = [
  { x: -1, y: PHI, z: 0 },
  { x: 1, y: PHI, z: 0 },
  { x: -1, y: -PHI, z: 0 },
  { x: 1, y: -PHI, z: 0 },
  { x: 0, y: -1, z: PHI },
  { x: 0, y: 1, z: PHI },
  { x: 0, y: -1, z: -PHI },
  { x: 0, y: 1, z: -PHI },
  { x: PHI, y: 0, z: -1 },
  { x: PHI, y: 0, z: 1 },
  { x: -PHI, y: 0, z: -1 },
  { x: -PHI, y: 0, z: 1 },
].map(v => {
  const len = Math.hypot(v.x, v.y, v.z);
  return { x: v.x / len, y: v.y / len, z: v.z / len };
});

const FACES: [number, number, number][] = [
  [0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11],
  [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8],
  [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9],
  [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1],
];

const EDGES: [number, number][] = (() => {
  const seen = new Set<string>();
  const list: [number, number][] = [];
  for (const [a, b, c] of FACES) {
    for (const [u, v] of [[a, b], [b, c], [c, a]]) {
      const key = u < v ? `${u}-${v}` : `${v}-${u}`;
      if (!seen.has(key)) {
        seen.add(key);
        list.push([u, v]);
      }
    }
  }
  return list;
})();

function rotatePoint(p: Vec3, rx: number, ry: number): Vec3 {
  // Rotate around Y
  const cosY = Math.cos(ry);
  const sinY = Math.sin(ry);
  const x1 = p.x * cosY - p.z * sinY;
  const z1 = p.x * sinY + p.z * cosY;

  // Rotate around X
  const cosX = Math.cos(rx);
  const sinX = Math.sin(rx);
  const y2 = p.y * cosX - z1 * sinX;
  const z2 = p.y * sinX + z1 * cosX;

  return { x: x1, y: y2, z: z2 };
}

export const Interactive3DCore: React.FC<Interactive3DCoreProps> = ({
  size = 160,
  label,
  sublabel,
  active = false,
  onClick,
  className = '',
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rotRef = useRef({ x: 0.35, y: 0.4, vx: 0.004, vy: 0.009 });
  const dragRef = useRef<{ dragging: boolean; lastX: number; lastY: number }>({
    dragging: false,
    lastX: 0,
    lastY: 0,
  });
  const hoverRef = useRef(false);
  const pulseRef = useRef(0);
  const [isDragging, setIsDragging] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    ctx.scale(dpr, dpr);

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let rafId = 0;

    const render = () => {
      const isDark = document.documentElement.classList.contains('dark');
      ctx.clearRect(0, 0, size, size);

      if (!dragRef.current.dragging && !reducedMotion) {
        const speedBoost = active ? 1.8 : hoverRef.current ? 1.45 : 1;
        rotRef.current.x += rotRef.current.vx * speedBoost;
        rotRef.current.y += rotRef.current.vy * speedBoost;
      }

      if (pulseRef.current > 0.001) {
        pulseRef.current *= 0.9;
      } else {
        pulseRef.current = 0;
      }

      const cx = size / 2;
      const cy = size / 2;
      const radius = size * 0.29 * (1 + pulseRef.current * 0.14);
      const fov = 3.2;

      // Project vertices
      const transformed = RAW_VERTICES.map(v => {
        const r = rotatePoint(v, rotRef.current.x, rotRef.current.y);
        const scale = fov / (fov - r.z);
        return {
          x: cx + r.x * radius * scale,
          y: cy + r.y * radius * scale,
          z: r.z,
          scale,
        };
      });

      // Soft ambient glow behind core
      const glow = ctx.createRadialGradient(cx, cy, 4, cx, cy, radius * 1.45);
      glow.addColorStop(0, isDark ? 'rgba(179, 182, 154, 0.24)' : 'rgba(163, 166, 139, 0.26)');
      glow.addColorStop(0.55, isDark ? 'rgba(214, 164, 122, 0.10)' : 'rgba(214, 164, 122, 0.12)');
      glow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(cx, cy, radius * 1.45, 0, Math.PI * 2);
      ctx.fill();

      // Orbital ring 1
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(rotRef.current.y * 0.6);
      ctx.scale(1, 0.36);
      ctx.beginPath();
      ctx.arc(0, 0, radius * 1.38, 0, Math.PI * 2);
      ctx.strokeStyle = isDark ? 'rgba(214, 164, 122, 0.35)' : 'rgba(214, 164, 122, 0.55)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.restore();

      // Painter's algorithm for translucent 3D faces
      const sortedFaces = FACES.map(([a, b, c]) => ({
        a,
        b,
        c,
        depth: (transformed[a].z + transformed[b].z + transformed[c].z) / 3,
      })).sort((f1, f2) => f1.depth - f2.depth);

      for (const face of sortedFaces) {
        const pa = transformed[face.a];
        const pb = transformed[face.b];
        const pc = transformed[face.c];
        const shade = Math.max(0.15, Math.min(0.85, (face.depth + 1) / 2));

        ctx.beginPath();
        ctx.moveTo(pa.x, pa.y);
        ctx.lineTo(pb.x, pb.y);
        ctx.lineTo(pc.x, pc.y);
        ctx.closePath();

        if (isDark) {
          ctx.fillStyle = `rgba(179, 182, 154, ${(0.08 + shade * 0.16).toFixed(3)})`;
        } else {
          ctx.fillStyle = `rgba(163, 166, 139, ${(0.10 + shade * 0.22).toFixed(3)})`;
        }
        ctx.fill();
      }

      // Crisp 3D edges
      for (const [u, v] of EDGES) {
        const pu = transformed[u];
        const pv = transformed[v];
        const avgZ = (pu.z + pv.z) / 2;
        const alpha = Math.max(0.2, Math.min(0.9, 0.45 + avgZ * 0.35));

        ctx.beginPath();
        ctx.moveTo(pu.x, pu.y);
        ctx.lineTo(pv.x, pv.y);
        ctx.strokeStyle = isDark
          ? `rgba(244, 241, 233, ${(alpha * 0.65).toFixed(3)})`
          : `rgba(37, 37, 34, ${(alpha * 0.55).toFixed(3)})`;
        ctx.lineWidth = avgZ > 0 ? 1.25 : 0.75;
        ctx.stroke();
      }

      // Glowing vertex nodes
      for (const p of transformed) {
        if (p.z > -0.2) {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.z > 0.3 ? 2.3 : 1.5, 0, Math.PI * 2);
          ctx.fillStyle = p.z > 0.4 ? '#D6A47A' : isDark ? '#B3B69A' : '#252522';
          ctx.fill();
        }
      }

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [size, active]);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    dragRef.current = { dragging: true, lastX: e.clientX, lastY: e.clientY };
    setIsDragging(true);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!dragRef.current.dragging) return;
    const dx = e.clientX - dragRef.current.lastX;
    const dy = e.clientY - dragRef.current.lastY;
    rotRef.current.y += dx * 0.012;
    rotRef.current.x += dy * 0.012;
    dragRef.current.lastX = e.clientX;
    dragRef.current.lastY = e.clientY;
  };

  const handlePointerUp = () => {
    dragRef.current.dragging = false;
    setIsDragging(false);
  };

  return (
    <div className={`relative inline-flex flex-col items-center select-none ${className}`}>
      <canvas
        ref={canvasRef}
        style={{ width: size, height: size }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onPointerEnter={() => {
          hoverRef.current = true;
        }}
        onPointerLeave={() => {
          hoverRef.current = false;
          dragRef.current.dragging = false;
          setIsDragging(false);
        }}
        onClick={() => {
          pulseRef.current = 1;
          onClick?.();
        }}
        className={`touch-none ${isDragging ? 'cursor-grabbing' : 'cursor-grab'}`}
        title="Drag to rotate 3D model • Click to pulse"
      />
      {(label || sublabel) && (
        <div className="text-center -mt-2 pointer-events-none">
          {label && <p className="font-heading text-xs font-semibold text-foreground">{label}</p>}
          {sublabel && <p className="text-[10px] font-mono text-muted-foreground">{sublabel}</p>}
        </div>
      )}
    </div>
  );
};
