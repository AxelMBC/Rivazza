import type { CarTraits } from "@rivazza/protocol";

export type CarCategory =
  "GT3" | "Formula" | "Prototype" | "Race" | "Street" | "Other";

export const carCategory = (
  car: string,
  traits: CarTraits | null,
): CarCategory => {
  const carClass = traits?.class ?? "";
  const hasTag = (pattern: RegExp) =>
    traits?.tags.some((tag) => pattern.test(tag)) ?? false;

  const isGt3 =
    /(^|[_-])gt3r?([_-]|$)/i.test(car) ||
    hasTag(/^gt3$/i) ||
    /^gt3\b/i.test(carClass);
  if (isGt3) return "GT3";
  if (hasTag(/^(f1|formula 1|singleseater)$/i)) return "Formula";
  if (/^(lmh|lmdh)$/i.test(carClass) || hasTag(/^#?(lmp\d*|proto c)$/i))
    return "Prototype";
  if (/^race$/i.test(carClass)) return "Race";
  if (/^street$/i.test(carClass)) return "Street";
  return "Other";
};
