import Link from "next/link";
import { formatMemberSince, formatNgn } from "@/lib/format";
import type { CustomerProfile as Profile } from "@/lib/customer-types";
import { CopyEmailButton } from "./CopyEmailButton";
import { CustomerStatusBadge } from "./CustomerStatusBadge";

const CARD = "rounded-xl bg-white px-5 py-5";
const LABEL = "text-[13px] text-[#1b1b1b]";

/** Customer profile modal body, laid out to the design. */
export function CustomerProfile({ profile, closeHref }: { profile: Profile; closeHref: string }) {
  return (
    <div className="space-y-5 bg-surface p-7">
      <div className={CARD}>
        <p className={LABEL}>Name</p>
        <p className="mt-3 text-[16px] text-[#111]">{profile.name}</p>
      </div>

      <div className={`${CARD} flex items-center justify-between gap-3`}>
        <div className="min-w-0">
          <p className={LABEL}>Email</p>
          <p className="mt-3 break-all text-[16px] text-[#111]">{profile.email}</p>
        </div>
        <CopyEmailButton email={profile.email} />
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div className={CARD}>
          <p className={LABEL}>Member Since</p>
          <p className="mt-3 text-[16px] text-[#111]">{formatMemberSince(profile.joinedAt)}</p>
        </div>
        <div className={CARD}>
          <p className={LABEL}>Status</p>
          <div className="mt-3">
            <CustomerStatusBadge status={profile.status} />
          </div>
        </div>
      </div>

      <div className="border-t border-[#ececec]" />

      <div className="grid gap-5 sm:grid-cols-2">
        <div className="rounded-xl bg-[#dbeafe] px-5 py-5">
          <p className="text-[14px] text-[#2563eb]">Total Orders</p>
          <p className="mt-3 text-[16px] text-[#2563eb]">{profile.orderCount}</p>
        </div>
        <div className="rounded-xl bg-[#dcfce7] px-5 py-5">
          <p className="text-[14px] text-[#15803d]">Total Money Spent</p>
          <p className="mt-3 text-[16px] text-[#15803d]">{formatNgn(profile.totalSpent)}</p>
        </div>
      </div>

      <div className={CARD}>
        <p className={LABEL}>Average Order Value</p>
        <p className="mt-3 text-[16px] text-[#111]">
          {profile.orderCount > 0 ? formatNgn(profile.avgOrderValue) : "-"}
        </p>
      </div>

      <div className="flex justify-end pt-1">
        <Link
          href={closeHref}
          replace
          scroll={false}
          className="inline-flex h-11 items-center rounded-xl bg-magenta-deep px-8 text-[15px] font-semibold text-white hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-magenta-deep"
        >
          Close
        </Link>
      </div>
    </div>
  );
}
