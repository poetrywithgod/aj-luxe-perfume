// Normalises free-text Product.gender / Product.scentProfile values into the
// fixed buckets the dashboard pies use. Pure (no DB access) so it can be
// reused and tested in isolation.

export type GenderKey = "Male" | "Female" | "Unisex" | "Children" | "Unspecified";

export function normalizeGender(raw: string | null | undefined): GenderKey {
  const value = (raw ?? "").trim().toLowerCase();
  if (value === "men" || value === "man" || value === "male") return "Male";
  if (value === "women" || value === "woman" || value === "female") return "Female";
  if (value === "unisex") return "Unisex";
  if (value === "children" || value === "child" || value === "kids") return "Children";
  return "Unspecified";
}

export type FamilyKey =
  | "Floral"
  | "Fruity"
  | "Fresh/Citrus"
  | "Oriental"
  | "Oud/Woody"
  | "Gourmand"
  | "Other";

// Checked in order — the first family with a matching keyword wins, so the
// more specific families come before the broader ones (e.g. "vanilla" is
// Gourmand even though vanilla-heavy scents are often called oriental).
const FAMILY_KEYWORDS: ReadonlyArray<readonly [FamilyKey, readonly string[]]> = [
  ["Oud/Woody", ["oud", "wood", "sandal", "cedar", "vetiver", "patchouli", "leather"]],
  ["Gourmand", ["gourmand", "vanilla", "caramel", "sweet", "coffee", "chocolate", "honey", "praline"]],
  ["Oriental", ["orient", "amber", "spic", "musk", "incense", "resin"]],
  ["Fruity", ["fruit", "berry", "apple", "peach", "pear", "plum", "mango", "cherry"]],
  ["Fresh/Citrus", ["fresh", "citrus", "aquatic", "marine", "aromatic", "green", "ocean", "lemon", "bergamot", "mint"]],
  ["Floral", ["floral", "flower", "rose", "jasmine", "lily", "violet", "orchid", "peony"]],
];

export function normalizeFamily(raw: string | null | undefined): FamilyKey {
  const value = (raw ?? "").trim().toLowerCase();
  if (!value) return "Other";
  for (const [family, keywords] of FAMILY_KEYWORDS) {
    if (keywords.some((keyword) => value.includes(keyword))) return family;
  }
  return "Other";
}
