import { useState } from 'react';
import { Award, CheckCircle2, BarChart3 } from 'lucide-react';

export default function HeroScene3D({ compact = false }) {
  const [tilt, setTilt] = useState({ x: 8, y: -12 });

  const handleMove = (e) => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({
      x: Number((8 - py * 18).toFixed(2)),
      y: Number((-12 + px * 22).toFixed(2)),
    });
  };

  const handleLeave = () => {
    setTilt({ x: 8, y: -12 });
  };

  return (
    <div
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      className={`scene-3d select-none ${
        compact ? 'w-56 h-40' : 'w-64 h-44'
      } flex items-center justify-center`}
      aria-hidden="true"
    >
      <div
        className="preserve-3d relative w-48 h-32 transition-transform duration-300 ease-out"
        style={{
          transform: `rotateX(${tilt.x}deg) rotateY(${tilt.y}deg)`,
        }}
      >
        {/* Back depth plate */}
        <div
          className="absolute inset-0 rounded-xl bg-[#182E40] border border-white/15 shadow-xl"
          style={{ transform: 'translateZ(-18px) translateX(-10px) translateY(8px)' }}
        />

        {/* Middle layered card */}
        <div
          className="float-3d-card absolute inset-0 rounded-xl bg-white text-[var(--text-primary)] p-3.5 shadow-lg border border-white/60 flex flex-col justify-between"
          style={{ transform: 'translateZ(10px)' }}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <span className="w-5 h-5 rounded-md bg-[var(--accent)] text-[var(--sidebar-bg)] font-bold text-[10px] flex items-center justify-center">
                b.
              </span>
              <span className="text-[11px] font-bold tracking-tight">SAW</span>
            </div>
            <BarChart3 className="w-4 h-4 text-[var(--primary)]" />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-mono font-bold text-[var(--primary)] w-5">
                #1
              </span>
              <div className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden">
                <div className="h-full w-[92%] bg-[var(--primary)] rounded-full" />
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-mono font-bold text-gray-500 w-5">
                #2
              </span>
              <div className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden">
                <div className="h-full w-[78%] bg-[var(--accent)] rounded-full" />
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-mono font-bold text-gray-400 w-5">
                #3
              </span>
              <div className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden">
                <div className="h-full w-[64%] bg-slate-300 rounded-full" />
              </div>
            </div>
          </div>
        </div>

        {/* Floating front 3D trophy badge */}
        <div
          className="float-3d-badge absolute -top-3 -right-4 w-11 h-11 rounded-xl bg-[var(--accent)] text-[var(--sidebar-bg)] shadow-lg flex items-center justify-center border-2 border-white"
          style={{ transform: 'translateZ(34px)' }}
        >
          <Award className="w-5 h-5" />
        </div>

        {/* Floating bottom-left check pill */}
        <div
          className="absolute -bottom-3 -left-3 px-2.5 py-1 rounded-lg bg-[var(--primary)] text-white text-[10px] font-semibold shadow-md border border-white/30 flex items-center gap-1"
          style={{ transform: 'translateZ(26px)' }}
        >
          <CheckCircle2 className="w-3 h-3 text-[var(--accent)]" />
          <span>100%</span>
        </div>
      </div>
    </div>
  );
}
