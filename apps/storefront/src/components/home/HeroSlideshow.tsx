"use client";

import { useEffect, useState } from "react";
import Image from "next/image";

/**
 * Real product photography for the hero. Files live in /public/hero as
 * 900x1125 (4:5) webp. To change a slide, replace the file or edit this
 * list — timing, crossfade, and dot indicators are driven from it.
 */
const slides = [
  {
    label: "My Her",
    src: "/hero/my-her-fragrance-deluxe.webp",
    alt: "My Her by Fragrance Deluxe, 100ml eau de parfum bottle beside its pink box",
  },
  {
    label: "Nebras",
    src: "/hero/nebras-eau-de-parfum.webp",
    alt: "Nebras eau de parfum in an open maroon gift box with a gold and black bottle",
  },
  {
    label: "Titan Rush",
    src: "/hero/titan-rush-avenrox.webp",
    alt: "Titan Rush extrait de parfum by Avenrox in a golden glass bottle on marble",
  },
  {
    label: "Panache Angel Dust",
    src: "/hero/panache-angel-dust-khadlaj.webp",
    alt: "Panache Angel Dust by Khadlaj, textured white bottle beside a white and gold box",
  },
  {
    label: "Vanilla Voyage",
    src: "/hero/vanilla-voyage-maison-asrar.webp",
    alt: "Vanilla Voyage by Maison Asrar, amber bottle with a cream braided cap, with vanilla and caramel notes",
  },
];

const AUTO_ADVANCE_MS = 3500;

export function HeroSlideshow() {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const id = setInterval(() => {
      setIndex((i) => (i + 1) % slides.length);
    }, AUTO_ADVANCE_MS);
    return () => clearInterval(id);
  }, []);

  return (
    <div className="relative aspect-4/5 max-w-md mx-auto w-full">
      <div className="absolute inset-0 rounded-[2rem] overflow-hidden bg-white/5 ring-1 ring-cream/15">
        {/* All slides stay mounted and crossfade via opacity, so every
            photo is already loaded by the time it is shown. */}
        {slides.map((slide, i) => (
          <Image
            key={slide.src}
            src={slide.src}
            alt={slide.alt}
            fill
            priority={i === 0}
            sizes="(min-width: 768px) 448px, 100vw"
            className={`object-cover transition-opacity duration-[800ms] ease-in-out ${
              i === index ? "opacity-100" : "opacity-0"
            }`}
            aria-hidden={i !== index}
          />
        ))}

        {/* soft fade so the dots stay readable over any photo */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-linear-to-t from-black/45 to-transparent" />
      </div>

      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-2">
        {slides.map((slide, i) => (
          <button
            key={slide.label}
            type="button"
            onClick={() => setIndex(i)}
            aria-label={`Show ${slide.label} slide`}
            aria-current={i === index}
            className={`h-1.5 rounded-full transition-all ${
              i === index ? "w-6 bg-cream" : "w-1.5 bg-cream/60"
            }`}
          />
        ))}
      </div>
    </div>
  );
}
