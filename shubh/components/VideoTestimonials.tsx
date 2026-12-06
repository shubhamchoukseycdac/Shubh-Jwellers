"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Maximize2, Volume2, VolumeX } from "lucide-react";
import type { TestimonialVideo } from "@/lib/types";

/**
 * Customer feedback videos as a rotating album: the centre video plays, the others wait on either side.
 * Swipe, use the arrows, press the arrow keys, or tap a side video to bring it to the centre.
 */
export default function VideoTestimonials({ videos }: { videos: TestimonialVideo[] }) {
  const [i, setI] = useState(0);
  const [muted, setMuted] = useState(true);
  const refs = useRef<(HTMLVideoElement | null)[]>([]);
  const drag = useRef<{ x: number; moved: boolean } | null>(null);
  const n = videos.length;

  const go = useCallback((d: number) => setI((c) => (c + d + n) % n), [n]);

  // only the centre video plays; the rest stay paused (saves data and battery)
  useEffect(() => {
    refs.current!.forEach((v, k) => {
      if (!v) return;
      if (k === i) { v.muted = muted; v.play().catch(() => undefined); }
      else v.pause();
    });
  }, [i, muted]);

  if (!n) return null;

  // shortest way round the circle, so the album can turn endlessly
  const offsetOf = (k: number) => { let o = k - i; if (o > n / 2) o -= n; if (o < -n / 2) o += n; return o; };

  const onDown = (e: React.PointerEvent) => { drag.current = { x: e.clientX, moved: false }; };
  const onUp = (e: React.PointerEvent) => {
    const d = drag.current; drag.current = null;
    if (!d) return;
    const dx = e.clientX - d.x;
    if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
  };

  return (
    <div className="relative select-none outline-none" tabIndex={0} role="region" aria-roledescription="carousel" aria-label="Customer videos"
      onKeyDown={(e) => { if (e.key === "ArrowLeft") go(-1); if (e.key === "ArrowRight") go(1); }}>
      <div className="vt-stage" onPointerDown={onDown} onPointerUp={onUp} onPointerCancel={() => { drag.current = null; }} style={{ touchAction: "pan-y" }}>
        {videos.map((v, k) => {
          const o = offsetOf(k);
          const a = Math.abs(o);
          if (a > 3) return null;
          const centre = o === 0;
          return (
            <div key={v.id} className="vt-card" aria-hidden={!centre}
              style={{ ["--o" as string]: o, ["--a" as string]: a, zIndex: 10 - a, opacity: a > 2 ? 0 : 1 - a * 0.12 } as React.CSSProperties}
              onClick={() => { if (!centre) go(o); }}>
              <video ref={(el: HTMLVideoElement | null) => { refs.current![k] = el; }} src={`${v.video_url}#t=0.2`} poster={v.poster_url ?? undefined}
                muted={centre ? muted : true} loop playsInline preload={a <= 1 ? "auto" : "metadata"}
                className="h-full w-full object-cover" controls={false} />
              <span className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/55 via-transparent to-black/60" />
              {!centre && <span className="absolute inset-0 bg-black/25" />}
              {centre && (
                <>
                  <p className="absolute inset-x-3 top-3 line-clamp-2 pr-20 text-left text-[13px] font-medium leading-snug text-white">
                    {v.title}{v.customer_name ? <span className="block text-[11px] font-normal text-white/80">{v.customer_name}</span> : null}
                  </p>
                  <div className="absolute right-2.5 top-2.5 flex gap-1.5">
                    <button aria-label={muted ? "Turn sound on" : "Turn sound off"} onClick={(e) => { e.stopPropagation(); setMuted((m) => !m); }}
                      className="grid h-8 w-8 place-items-center rounded-full bg-black/40 text-white backdrop-blur-sm">{muted ? <VolumeX size={16} /> : <Volume2 size={16} />}</button>
                    <button aria-label="Full screen" onClick={(e) => { e.stopPropagation(); const el = refs.current![k]; el?.requestFullscreen?.().catch(() => undefined); (el as any)?.webkitEnterFullscreen?.(); }}
                      className="grid h-8 w-8 place-items-center rounded-full bg-black/40 text-white backdrop-blur-sm"><Maximize2 size={15} /></button>
                  </div>
                </>
              )}
            </div>
          );
        })}
      </div>

      {n > 1 && (
        <>
          <button aria-label="Previous video" onClick={() => go(-1)} className="vt-arrow left-1 sm:left-6"><ChevronLeft size={22} /></button>
          <button aria-label="Next video" onClick={() => go(1)} className="vt-arrow right-1 sm:right-6"><ChevronRight size={22} /></button>
          <div className="mt-5 flex justify-center gap-1.5" role="tablist" aria-label="Choose a video">
            {videos.map((v, k) => (
              <button key={v.id} role="tab" aria-selected={k === i} aria-label={`Video ${k + 1}: ${v.title}`} onClick={() => setI(k)}
                className={`h-1 rounded-full transition-all duration-300 ${k === i ? "w-9 bg-maroon" : "w-5 bg-maroon/25 hover:bg-maroon/50"}`} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
