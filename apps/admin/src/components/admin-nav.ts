import {
  ChartNoAxesColumn,
  Archive,
  LayoutDashboard,
  Mail,
  Settings,
  ShoppingBag,
  Star,
  User,
  type LucideIcon,
} from "lucide-react";

export type NavItem = { href: string; label: string; Icon: LucideIcon };

// Labels match the admin design exactly (note the singular "Product" and
// "Customer"); they also double as the top bar's page title.
export const MAIN_NAV: readonly NavItem[] = [
  { href: "/", label: "Dashboard", Icon: LayoutDashboard },
  { href: "/products", label: "Product", Icon: Archive },
  { href: "/orders", label: "Orders", Icon: ShoppingBag },
  { href: "/customers", label: "Customer", Icon: User },
  { href: "/inbox", label: "Inbox", Icon: Mail },
  { href: "/reviews", label: "Reviews", Icon: Star },
  { href: "/analytics", label: "Analytics", Icon: ChartNoAxesColumn },
];

export const SETTINGS_NAV: NavItem = {
  href: "/settings",
  label: "Settings",
  Icon: Settings,
};

export function isActivePath(pathname: string, href: string): boolean {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}

// Page titles that differ from the (singular) sidebar label, per the design.
const TITLE_OVERRIDES: ReadonlyArray<readonly [RegExp, string]> = [
  [/^\/products\/?$/, "Products"],
];

export function titleForPath(pathname: string): string {
  const override = TITLE_OVERRIDES.find(([pattern]) => pattern.test(pathname));
  if (override) return override[1];
  const match = [...MAIN_NAV, SETTINGS_NAV].find((item) => isActivePath(pathname, item.href));
  return match?.label ?? "Admin";
}
