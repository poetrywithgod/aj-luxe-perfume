"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";

const SLIDE_INTERVAL_MS = 3000;

// Each photo has its own focal point so faces and bottles stay in frame when
// the portrait photos are cropped to the half-screen panel.
const SLIDES = [
  { src: "/login/slide-1.jpg", position: "center 25%" },
  { src: "/login/slide-2.jpg", position: "center 20%" },
  { src: "/login/slide-3.jpg", position: "center 20%" },
  { src: "/login/slide-4.jpg", position: "center 25%" },
  { src: "/login/slide-5.jpg", position: "center 60%" },
  { src: "/login/slide-6.jpg", position: "center 70%" },
] as const;

/**
 * Photo panel for the login screen — desktop only (hidden below `lg`, where
 * the form takes the whole screen). Cycles through the photos in
 * `public/login/`, crossfading every 3 seconds. To change the photos, replace
 * those files or edit SLIDES above.
 */
export function LoginHero() {
  const [current, setCurrent] = useState(0);
  const [previous, setPrevious] = useState<number | null>(null);
  const indexRef = useRef(0);

  useEffect(() => {
    // The panel is display:none below `lg`, so don't run a timer nobody sees.
    const query = window.matchMedia("(min-width: 1024px)");
    let timer: number | undefined;

    const advance = () => {
      const from = indexRef.current;
      const to = (from + 1) % SLIDES.length;
      indexRef.current = to;
      setPrevious(from);
      setCurrent(to);
    };
    const sync = () => {
      window.clearInterval(timer);
      if (query.matches) timer = window.setInterval(advance, SLIDE_INTERVAL_MS);
    };

    sync();
    query.addEventListener("change", sync);
    return () => {
      window.clearInterval(timer);
      query.removeEventListener("change", sync);
    };
  }, []);

  return (
    <aside aria-hidden="true" className="relative hidden overflow-hidden bg-aubergine lg:block">
      {/*
        The incoming photo fades in on top while the outgoing one stays fully
        opaque underneath, so the panel never dips toward the background colour
        mid-fade.
      */}
      {SLIDES.map((slide, index) => {
        const isCurrent = index === current;
        const isPrevious = index === previous;
        return (
          <Image
            key={slide.src}
            src={slide.src}
            alt=""
            fill
            sizes="50vw"
            quality={85}
            style={{
              objectPosition: slide.position,
              zIndex: isCurrent ? 2 : isPrevious ? 1 : 0,
            }}
            className={`object-cover transition-opacity duration-[1200ms] ease-in-out ${
              isCurrent || isPrevious ? "opacity-100" : "opacity-0"
            }`}
          />
        );
      })}

      <div className="absolute inset-0 z-10 bg-gradient-to-t from-aubergine/90 via-aubergine/20 to-aubergine/10" />

      <div className="absolute inset-x-0 bottom-0 z-20 p-12 text-cream xl:p-16">
        <p className="mb-3 text-xs font-semibold uppercase tracking-[0.2em] text-gold">
          Admin dashboard
        </p>
        <h2 className="max-w-md text-4xl font-semibold leading-tight">
          Every order, product and customer in one place.
        </h2>
        <p className="mt-4 max-w-md text-base leading-7 text-cream/75">
          Keep AJ Luxe Perfume running smoothly, from the first order to the
          final delivery.
        </p>
      </div>

      <div className="absolute bottom-12 right-12 z-20 flex items-center gap-2 xl:bottom-16 xl:right-16">
        {SLIDES.map((slide, index) => (
          <span
            key={slide.src}
            className={`h-1.5 rounded-full transition-all duration-700 ease-in-out ${
              index === current ? "w-6 bg-gold" : "w-1.5 bg-cream/40"
            }`}
          />
        ))}
      </div>
    </aside>
  );
}
