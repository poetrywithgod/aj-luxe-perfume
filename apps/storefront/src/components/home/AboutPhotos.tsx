"use client";

import { useRef } from "react";
import Image from "next/image";
import { motion, useScroll, useTransform } from "framer-motion";
import { Wipe } from "@/components/motion/Reveal";

/**
 * Two overlapping photos that wipe open on scroll and drift at different
 * speeds for a bit of depth. `ring` is the colour of the border around the
 * front photo — pass the colour of the section it sits on.
 */
export function AboutPhotos({ ring = "border-aubergine" }: { ring?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });
  const backY = useTransform(scrollYProgress, [0, 1], [30, -30]);
  const frontY = useTransform(scrollYProgress, [0, 1], [-40, 40]);

  return (
    <div ref={ref} className="relative aspect-4/5 max-w-sm mx-auto w-full">
      <motion.div
        style={{ y: backY }}
        className="absolute left-0 top-0 w-[72%] aspect-3/4 rounded-[2rem] shadow-2xl"
      >
        <Wipe from="left" className="h-full w-full">
          <div className="photo-fx relative h-full w-full overflow-hidden rounded-[2rem]">
            <Image
              src="/about/ashantee-zandas.webp"
              alt="Ashantee fragrance by Zandas in Floral, Intense Elixir and Far Away, 30ml frosted bottles with gold caps"
              fill
              sizes="(min-width: 768px) 280px, 70vw"
              className="object-cover"
            />
          </div>
        </Wipe>
      </motion.div>

      <motion.div
        style={{ y: frontY }}
        className="absolute right-0 bottom-0 w-[54%] aspect-4/5 rounded-[2rem] shadow-2xl"
      >
        <Wipe from="bottom" delay={0.35} className="h-full w-full">
          <div
            className={`photo-fx relative h-full w-full overflow-hidden rounded-[2rem] border-4 ${ring}`}
          >
            <Image
              src="/about/suger-candy-eau-de-parfum.webp"
              alt="Suger Candy eau de parfum, 100ml, in a pink bottle beside its pink tube box"
              fill
              sizes="(min-width: 768px) 210px, 54vw"
              className="object-cover"
            />
          </div>
        </Wipe>
      </motion.div>
    </div>
  );
}
