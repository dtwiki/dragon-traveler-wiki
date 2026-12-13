import { getLoreChapterIcon, getLoreIllustration } from '@/assets';
import FilteredListShell from '@/components/layout/FilteredListShell';
import ListPageShell from '@/components/layout/ListPageShell';
import { ListPageLoading } from '@/components/layout/PageLoadingSkeleton';
import RegionBadges from '@/components/ui/RegionBadges';
import SafeImage from '@/components/ui/SafeImage';
import { StaticSurface } from '@/components/ui/Surface';
import { useGradientAccent } from '@/hooks';
import {
  Accordion,
  Badge,
  Button,
  Group,
  Modal,
  SimpleGrid,
  Stack,
  Text,
  Title,
  UnstyledButton,
} from '@mantine/core';
import { useState } from 'react';
import { IoBookOutline } from 'react-icons/io5';
import { Link } from 'react-router';
import type { LoreChapter, LoreChapterKind, LoreIllustration } from '../types';
import { CHAPTER_KIND_LABEL, matchesLoreSearch } from '../utils';
import { formatIsoDate } from '@/utils/timestamps';

const KINDS: LoreChapterKind[] = ['main', 'side'];

function chapterMatches(chapter: LoreChapter, search: string): boolean {
  return (
    matchesLoreSearch(search, chapter.name, chapter.number) ||
    chapter.stages.some((stage) =>
      matchesLoreSearch(search, stage.name, stage.description),
    )
  );
}

interface StoryTabProps {
  chapters: LoreChapter[];
  loading: boolean;
  error: Error | null;
  onRetry: () => void;
  search: string;
  onSearchChange: (value: string) => void;
}

/** Story chapters with their stages, stage scripts and illustrations. */
export default function StoryTab({
  chapters,
  loading,
  error,
  onRetry,
  search,
  onSearchChange,
}: StoryTabProps) {
  const { accent } = useGradientAccent();
  const [opened, setOpened] = useState<string[]>([]);
  const [preview, setPreview] = useState<LoreIllustration | null>(null);
  const visible = chapters.filter((chapter) => chapterMatches(chapter, search));
  // While searching, show every matching chapter open.
  const openChapters = search ? visible.map((chapter) => chapter.slug) : opened;

  return (
    <ListPageShell
      loading={loading}
      error={error}
      onRetry={onRetry}
      loadingFallback={<ListPageLoading />}
      errorTitle="Could not load the story"
      hasData={chapters.length > 0}
      emptyMessage="No story data available yet."
    >
      <FilteredListShell
        count={visible.length}
        noun="chapter"
        search={search}
        onSearchChange={onSearchChange}
        searchPlaceholder="Search chapters and stages..."
        emptyMessage="No chapters match the search."
        onResetFilters={() => onSearchChange('')}
        resetLabel="Clear search"
      >
        {KINDS.map((kind) => {
          const group = visible.filter((chapter) => chapter.kind === kind);
          if (group.length === 0) return null;
          return (
            <Stack key={kind} gap="sm">
              <Title order={2} size="h3">
                {CHAPTER_KIND_LABEL[kind]}
              </Title>
              <Accordion
                multiple
                variant="separated"
                value={openChapters}
                onChange={setOpened}
              >
                {group.map((chapter) => (
                  <Accordion.Item key={chapter.slug} value={chapter.slug}>
                    <Accordion.Control
                      icon={
                        <SafeImage
                          src={getLoreChapterIcon(chapter.slug)}
                          alt=""
                          w={40}
                          h={40}
                          fit="contain"
                          loading="lazy"
                        />
                      }
                    >
                      <Group gap="xs" wrap="wrap">
                        <Text size="sm" c="dimmed">
                          {chapter.number}
                        </Text>
                        <Text fw={600}>{chapter.name}</Text>
                        {chapter.stages.length > 0 && (
                          <Badge
                            variant="light"
                            color={accent.primary}
                            size="sm"
                          >
                            {chapter.stages.length}{' '}
                            {chapter.stages.length === 1 ? 'stage' : 'stages'}
                          </Badge>
                        )}
                        {chapter.kind === 'side' && chapter.release_date && (
                          <Badge variant="light" color="gray" size="sm">
                            <time dateTime={chapter.release_date}>
                              {formatIsoDate(chapter.release_date)}
                            </time>
                          </Badge>
                        )}
                        {chapter.kind === 'side' && chapter.tw_release_date && (
                          <Badge variant="light" color="gray" size="sm">
                            TW release{' '}
                            <time dateTime={chapter.tw_release_date}>
                              {formatIsoDate(chapter.tw_release_date)}
                            </time>
                          </Badge>
                        )}
                        <RegionBadges
                          isGlobal={chapter.is_global}
                          machineTranslated={chapter.machine_translated}
                        />
                      </Group>
                    </Accordion.Control>
                    <Accordion.Panel>
                      <Stack gap="md">
                        {chapter.stages.length === 0 && (
                          <Text c="dimmed" size="sm">
                            This chapter's stages aren't in the game yet.
                          </Text>
                        )}
                        {chapter.stages.map((stage, index) => (
                          <Group
                            key={stage.slug}
                            justify="space-between"
                            wrap="nowrap"
                            align="flex-start"
                          >
                            <div style={{ minWidth: 0 }}>
                              <Text fw={600} size="sm">
                                {index + 1}. {stage.name}
                              </Text>
                              <Text size="sm" c="dimmed">
                                {stage.description}
                              </Text>
                            </div>
                            {stage.script && (
                              <Button
                                component={Link}
                                to={`/lore/scripts/${stage.script}`}
                                size="xs"
                                variant="light"
                                color={accent.primary}
                                leftSection={<IoBookOutline />}
                                style={{ flexShrink: 0 }}
                              >
                                Read
                              </Button>
                            )}
                          </Group>
                        ))}
                        {chapter.illustrations.length > 0 && (
                          <SimpleGrid cols={{ base: 2, sm: 3, md: 4 }}>
                            {chapter.illustrations.map((illustration) => (
                              <UnstyledButton
                                key={illustration.slug}
                                onClick={() => setPreview(illustration)}
                                aria-label={`View ${illustration.name}`}
                              >
                                <StaticSurface p={6}>
                                  <Stack gap={4}>
                                    <SafeImage
                                      src={getLoreIllustration(
                                        illustration.slug,
                                      )}
                                      alt=""
                                      radius="sm"
                                      fit="cover"
                                      h={90}
                                      loading="lazy"
                                    />
                                    <Text size="xs" fw={600} lineClamp={1}>
                                      {illustration.name}
                                    </Text>
                                  </Stack>
                                </StaticSurface>
                              </UnstyledButton>
                            ))}
                          </SimpleGrid>
                        )}
                      </Stack>
                    </Accordion.Panel>
                  </Accordion.Item>
                ))}
              </Accordion>
            </Stack>
          );
        })}
      </FilteredListShell>
      <Modal
        opened={preview !== null}
        onClose={() => setPreview(null)}
        title={preview?.name}
        size="xl"
        centered
        lockScroll={false}
      >
        {preview && (
          <Stack gap="sm">
            <SafeImage
              src={getLoreIllustration(preview.slug)}
              alt={preview.name}
              radius="sm"
              fit="contain"
            />
            <Text fs="italic">“{preview.quote}”</Text>
          </Stack>
        )}
      </Modal>
    </ListPageShell>
  );
}
