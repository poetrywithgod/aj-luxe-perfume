import { Hammer } from "lucide-react";

/** Holding page for admin sections that are in the nav but not built yet. */
export function ComingSoon({ title, description }: { title: string; description: string }) {
  return (
    <div className="px-4 py-10 sm:px-7">
      <div className="mx-auto flex max-w-xl flex-col items-center rounded-3xl border border-black/[0.04] bg-white px-8 py-16 text-center">
        <span className="mb-4 flex size-12 items-center justify-center rounded-full bg-blush text-magenta-deep">
          <Hammer size={22} strokeWidth={1.75} />
        </span>
        <h2 className="text-[20px] font-medium text-[#111]">{title} is coming next</h2>
        <p className="mt-2 text-[14px] leading-6 text-[#52525b]">{description}</p>
      </div>
    </div>
  );
}
