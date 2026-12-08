/** A place items come from; item entries link it by `slug` in their `sources`. */
export interface ItemSource {
  name: string;
  slug: string;
  description?: string;
  is_global?: boolean;
  machine_translated?: boolean;
  last_updated: number;
}
