import Link from "next/link";
import { AboutPhotos } from "@/components/home/AboutPhotos";
import { Reveal } from "@/components/motion/Reveal";

export function About() {
  return (
    <section className="relative z-10 -mt-10 rounded-t-[2.5rem] bg-aubergine shadow-[0_-20px_50px_-20px_rgba(58,21,48,0.55)]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-16 grid md:grid-cols-2 gap-12 items-center">
        <div className="order-2 md:order-1">
          <AboutPhotos ring="border-aubergine" />
        </div>

        <Reveal direction="left" distance={80} className="text-cream order-1 md:order-2">
          <h2 className="font-display text-3xl sm:text-4xl font-semibold">
            About Us
          </h2>
          <p className="mt-5 text-cream/80 leading-relaxed max-w-md">
            Our goal is simple: to provide affordable luxury fragrances that
            suit every mood, style, and occasion. At AJ Luxe Perfume, we
            don&apos;t just sell perfumes — we create experiences that
            linger.
          </p>
          <Link
            href="/shop"
            className="inline-flex items-center mt-8 rounded-full bg-cream text-aubergine px-8 py-3.5 text-sm font-semibold hover:bg-lavender-light transition-colors"
          >
            Shop Now
          </Link>
        </Reveal>
      </div>
    </section>
  );
}
