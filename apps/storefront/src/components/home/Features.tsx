import Image from "next/image";
import { ShieldCheck, LayoutGrid, Truck, Sparkles } from "lucide-react";

const features = [
  {
    icon: ShieldCheck,
    title: "Authentic Scents",
    description: "Only original, high quality fragrances you can trust.",
  },
  {
    icon: LayoutGrid,
    title: "Wide Selection",
    description: "From everyday wear to luxury picks, find your perfect scent.",
  },
  {
    icon: Truck,
    title: "Fast & Reliable Delivery",
    description: "Get your fragrance delivered quickly and safely.",
  },
  {
    icon: Sparkles,
    title: "Tailored Fragrance",
    description: "Find a scent that truly matches your style and personality.",
  },
];

export function Features() {
  return (
    <section className="bg-lavender-light/60">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-14 grid md:grid-cols-2 gap-10 md:gap-14 items-center">
        <div className="relative aspect-4/5 max-w-sm mx-auto w-full overflow-hidden rounded-[2rem] shadow-xl ring-1 ring-aubergine/10">
          <Image
            src="/storm-elixir-collection.webp"
            alt="Storm Elixir perfumed deodorant body sprays, 200ml, in nine scents including Black Pearl, Amber Oud, Inferno and Zeus"
            fill
            sizes="(min-width: 768px) 384px, 100vw"
            className="object-cover"
          />
        </div>

        <div className="grid sm:grid-cols-2 gap-8">
          {features.map((f) => (
            <div key={f.title} className="flex flex-col gap-3">
              <f.icon className="text-magenta" size={28} strokeWidth={1.5} />
              <h3 className="font-sans text-lg font-bold text-charcoal">
                {f.title}
              </h3>
              <p className="text-sm text-charcoal-soft leading-relaxed">
                {f.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
