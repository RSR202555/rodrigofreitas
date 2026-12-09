import React, { useRef, useState } from 'react';
import { Play, Sparkles, Volume2 } from 'lucide-react';

const formatDuration = (seconds) => {
  if (!Number.isFinite(seconds) || seconds <= 0) return '';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
};

const VideoPlaceholder = () => {
  const videoRef = useRef(null);
  const [hasStarted, setHasStarted] = useState(false);
  const [durationLabel, setDurationLabel] = useState('');

  const handlePlay = () => {
    setHasStarted(true);
    if (videoRef.current) {
      videoRef.current.play().catch(() => {});
    }
  };

  return (
    <div className="relative w-full aspect-[4/3] sm:aspect-video rounded-[2rem] sm:rounded-[2.5rem] overflow-hidden border-4 border-white shadow-[0_30px_60px_-15px_rgba(14,23,32,0.22)] z-10 isolate bg-dark">
      <video
        ref={videoRef}
        src="/VIDEO/VIDEO01.mp4"
        poster="/RODRIGOFREITAS.jpeg"
        preload="metadata"
        playsInline
        controls={hasStarted}
        onLoadedMetadata={(e) => setDurationLabel(formatDuration(e.currentTarget.duration))}
        className={`absolute inset-0 w-full h-full object-contain bg-dark ${hasStarted ? 'z-10' : 'opacity-0 pointer-events-none'}`}
      />

      {!hasStarted && (
        <button
          type="button"
          onClick={handlePlay}
          aria-label="Assistir vídeo de apresentação do método"
          className="absolute inset-0 w-full h-full group cursor-pointer text-left z-20"
        >
          {/* Foto nítida do rosto de Rodrigo Freitas sem desfoque */}
          <img
            src="/RODRIGOFREITAS.jpeg"
            alt="Rodrigo Freitas - Apresentação do Método"
            className="absolute inset-0 w-full h-full object-cover object-[50%_18%] group-hover:scale-105 transition-transform duration-700"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-dark/90 via-dark/25 to-dark/25"></div>

          {/* Topo do Player - Badge */}
          <div className="absolute top-3 left-3 right-3 sm:top-6 sm:left-6 sm:right-6 flex items-center justify-between gap-2 z-20">
            <div className="inline-flex items-center gap-1.5 sm:gap-2 px-3 py-1.5 sm:px-4 sm:py-2 rounded-full bg-dark/55 backdrop-blur-md border border-white/25 text-white text-[10px] sm:text-xs font-bold tracking-wider uppercase">
              <Sparkles size={14} className="text-cta shrink-0" />
              <span>Apresentação do Método</span>
            </div>
            <div className="px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-full bg-dark/55 backdrop-blur-md border border-white/20 text-white/95 text-[10px] sm:text-xs font-medium flex items-center gap-1.5 shrink-0">
              <Volume2 size={14} className="text-cta shrink-0" />
              <span>Áudio disponível</span>
            </div>
          </div>

          {/* Área inferior - Botão Play e Chamada sem cobrir o rosto */}
          <div className="absolute inset-x-0 bottom-7 sm:bottom-10 px-4 sm:px-8 flex flex-col sm:flex-row items-center sm:items-end justify-end sm:justify-start gap-3 sm:gap-5 text-center sm:text-left z-20">
            <div className="relative shrink-0 transform group-hover:scale-110 transition-transform duration-500 ease-out">
              <div className="absolute inset-0 bg-cta rounded-full animate-ping opacity-45 group-hover:opacity-65"></div>
              <div className="relative w-14 h-14 sm:w-20 sm:h-20 bg-white/20 backdrop-blur-md rounded-full flex items-center justify-center shadow-[0_0_35px_rgba(14,110,96,0.55)] border border-white/40">
                <div className="w-10 h-10 sm:w-14 sm:h-14 bg-cta group-hover:bg-cta-hover rounded-full flex items-center justify-center text-white shadow-lg transition-colors">
                  <Play size={22} className="ml-0.5 sm:w-7 sm:h-7" fill="currentColor" />
                </div>
              </div>
            </div>

            <div className="pb-0.5">
              <h3 className="text-white font-heading font-bold text-sm sm:text-xl md:text-2xl leading-tight mb-0.5 sm:mb-1 drop-shadow">
                Veja como funciona o acompanhamento na prática
              </h3>
              <p className="text-emerald-200 text-[10px] sm:text-xs tracking-[0.2em] uppercase font-bold drop-shadow">
                Clique para assistir ao vídeo
              </p>
            </div>
          </div>

          {/* Barra inferior estilo player */}
          <div className="absolute bottom-3 sm:bottom-4 left-4 right-4 sm:left-6 sm:right-6 z-20 flex items-center gap-3 opacity-90 group-hover:opacity-100 transition-opacity">
            <div className="w-full bg-white/25 h-1.5 rounded-full overflow-hidden">
              <div className="bg-cta w-1/3 h-full rounded-full"></div>
            </div>
            {durationLabel && (
              <span className="text-white/90 text-[11px] sm:text-xs font-mono shrink-0">{durationLabel}</span>
            )}
          </div>
        </button>
      )}
    </div>
  );
};

export default VideoPlaceholder;
