import CosmeticTitle from '@/features/wiki/cosmetics/components/CosmeticTitle';
import { useTitles } from '@/features/wiki/hooks/use-wiki-data';

interface ProfileTitleProps {
  slug: string | null | undefined;
  width: number;
}

/** A member's picked title, drawn once the titles data has loaded. */
export default function ProfileTitle({ slug, width }: ProfileTitleProps) {
  const { data: titles } = useTitles();
  const title = slug ? titles.find((entry) => entry.slug === slug) : undefined;
  if (!title) return null;
  return (
    <CosmeticTitle
      slug={title.slug}
      titleText={title.title_text}
      width={width}
    />
  );
}
