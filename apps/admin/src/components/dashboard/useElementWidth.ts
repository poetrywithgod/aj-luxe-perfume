"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Tracks an element's rendered width so SVG charts can lay themselves out in
 * real pixels (keeping text crisp) instead of scaling a fixed viewBox.
 * `initial` is what server rendering and the first client render use.
 */
export function useElementWidth<T extends HTMLElement>(initial = 480) {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(initial);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = new ResizeObserver((entries) => {
      const next = Math.round(entries[0].contentRect.width);
      if (next > 0) setWidth(next);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return [ref, width] as const;
}
