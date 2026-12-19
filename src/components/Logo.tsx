import React from 'react';

interface LogoProps {
  size?: 'sm' | 'md' | 'lg';
  animated?: boolean;
}

export const TurboTropicsLogo: React.FC<LogoProps> = ({ size = 'lg', animated = true }) => {
  const scaleClass =
    size === 'sm'
      ? 'scale-[0.72] sm:scale-75 origin-left'
      : size === 'md'
      ? 'scale-[0.82] sm:scale-90'
      : 'scale-90 sm:scale-100';

  return (
    <div
      className={`relative inline-flex flex-col items-center select-none ${scaleClass} ${
        animated ? 'animate-logo-slam' : ''
      }`}
    >
      {/* Atmospheric backlight glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-6 rounded-full bg-gradient-to-r from-orange-500/25 via-amber-300/20 to-cyan-400/25 blur-2xl"
      />

      {/* Racing Wing Crest */}
      <div className="relative flex items-center gap-2 mb-1 whitespace-nowrap">
        <span className="h-[3px] w-7 sm:w-10 rounded-full bg-gradient-to-r from-transparent to-cyan-400" />
        <span className="font-tech text-[10px] sm:text-xs font-bold tracking-[0.28em] sm:tracking-[0.36em] text-cyan-300 uppercase">
          Championship Arcade Series
        </span>
        <span className="h-[3px] w-7 sm:w-10 rounded-full bg-gradient-to-l from-transparent to-orange-400" />
      </div>

      {/* Main 3D Depth Title */}
      <div className="relative px-3 py-1 whitespace-nowrap">
        {/* Extruded 3D Shadow Layer */}
        <div
          aria-hidden="true"
          className="font-display text-3xl sm:text-6xl md:text-7xl tracking-wider text-orange-950/90 translate-y-[4px] sm:translate-y-[5px] translate-x-[3px] select-none"
        >
          TURBO TROPICS
        </div>

        {/* Highlighted Foreground Gradient Layer */}
        <h1 className="font-display absolute inset-0 px-3 py-1 text-3xl sm:text-6xl md:text-7xl tracking-wider bg-gradient-to-b from-yellow-100 via-orange-400 to-rose-600 bg-clip-text text-transparent drop-shadow-[0_2px_14px_rgba(255,94,26,0.5)]">
          TURBO TROPICS
        </h1>
      </div>

      {/* Sub-banner */}
      <div className="relative mt-1 flex items-center gap-2.5 rounded-full border border-cyan-400/40 bg-slate-950/85 px-5 py-1 shadow-[0_6px_22px_rgba(6,182,212,0.28)] whitespace-nowrap">
        <span className="h-2 w-2 rounded-full bg-orange-500 animate-pulse" />
        <span className="font-tech text-xs sm:text-sm font-bold tracking-[0.3em] text-white uppercase">
          Mayhem Racing
        </span>
        <span className="h-2 w-2 rounded-full bg-cyan-400 animate-pulse" />
      </div>
    </div>
  );
};
