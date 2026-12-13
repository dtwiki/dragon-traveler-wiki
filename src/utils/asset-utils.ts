export function normalizeKey(name: string): string {
  // Strip accents ("Arsène" -> "arsene") the same way the data pipeline's slugs do.
  return name
    .trim()
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/'/g, '')
    .replace(/\+/g, '_plus')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_+|_+$/g, '');
}

export function normalizeQualityKey(quality: string): string {
  return normalizeKey(quality);
}

export interface IconKeySource {
  slug?: string;
  name: string;
}

/** Icon files are named by an entry's locale-independent `slug`; data published
 * before nested entries had slugs only has the English `name`. */
export function entityIconKey({ slug, name }: IconKeySource): string {
  return slug || normalizeKey(name);
}
