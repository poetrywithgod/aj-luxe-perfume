import Image from "next/image";
import { Stagger, StaggerItem, Wipe } from "@/components/motion/Reveal";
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
    <section className="relative z-10 -mt-10 rounded-t-[2.5rem] bg-[#ede5f0] shadow-[0_-20px_50px_-20px_rgba(58,21,48,0.45)]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-14 grid md:grid-cols-2 gap-10 md:gap-14 items-center">
        <div className="relative aspect-4/5 max-w-sm mx-auto w-full rounded-[2rem] shadow-xl">
        <Wipe from="left" className="h-full w-full">
        <div className="photo-fx relative h-full w-full overflow-hidden rounded-[2rem] ring-1 ring-aubergine/10">
          <Image
            src="/storm-elixir-collection.webp"
            alt="Storm Elixir perfumed deodorant body sprays, 200ml, in nine scents including Black Pearl, Amber Oud, Inferno and Zeus"
            fill
            sizes="(min-width: 768px) 384px, 100vw"
            className="object-cover"
          />
        </div>
        </Wipe>
        </div>

        <Stagger className="grid sm:grid-cols-2 gap-8" gap={0.16} delay={0.25}>
          {features.map((f) => (
            <StaggerItem key={f.title} direction="right" distance={70} className="flex flex-col gap-3">
              <f.icon className="text-magenta" size={28} strokeWidth={1.5} />
              <h3 className="font-sans text-lg font-bold text-charcoal">
                {f.title}
              </h3>
              <p className="text-sm text-charcoal-soft leading-relaxed">
                {f.description}
              </p>
            </StaggerItem>
          ))}
        </Stagger>
      </div>
    </section>
  );
}
