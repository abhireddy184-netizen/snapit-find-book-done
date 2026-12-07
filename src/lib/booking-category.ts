import { catalog, getCategoryBySlug, type MasterCategory } from "@/lib/catalog";

/** Match a requested category or the selected pro's stored category to the catalog. */
export function resolveBookingCategory(
  providerCategory: string | null | undefined,
  slug?: string,
): MasterCategory | null {
  if (slug) {
    const hit = getCategoryBySlug(slug);
    if (hit) return hit;
  }
  const raw = providerCategory?.toLowerCase().trim();
  if (!raw) return null;
  return (
    catalog.find((category) =>
      category.slug === raw || category.providerCategory === raw || category.name.toLowerCase() === raw,
    ) ?? null
  );
}
