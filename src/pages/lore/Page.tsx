import ListPageHeader from '@/components/layout/ListPageHeader';
import DataCorrectionButton from '@/components/tools/DataCorrectionButton';
import ExportButton from '@/components/tools/ExportButton';
import { PAGE_WIDTH } from '@/constants/ui';
import {
  useLoreChapters,
  useLoreDates,
  useLoreGlossary,
  useLoreLetters,
} from '@/features/wiki/hooks/use-wiki-data';
import DatesTab from '@/features/wiki/lore/components/DatesTab';
import GlossaryTab from '@/features/wiki/lore/components/GlossaryTab';
import LettersTab from '@/features/wiki/lore/components/LettersTab';
import StoryTab from '@/features/wiki/lore/components/StoryTab';
import type { LoreTabId } from '@/features/wiki/lore/types';
import { LORE_TABS } from '@/features/wiki/lore/utils';
import RegionNote from '@/components/common/RegionNote';
import TabCount from '@/components/ui/TabCount';
import { useRegionFiltered, useTabParam } from '@/hooks';
import { useSearchParamText } from '@/hooks/use-search-param-filter';
import { getLatestTimestamp } from '@/utils';
import { Container, Group, Stack, Tabs } from '@mantine/core';
import { useMemo, useState } from 'react';

const TAB_IDS = LORE_TABS.map((tab) => tab.id);

export default function LorePage() {
  const [activeTab, handleTabChange] = useTabParam('tab', 'story', TAB_IDS);
  // One query for every tab, so a global search result lands pre-filtered.
  const [search, setSearch] = useState('');
  useSearchParamText(setSearch);
  const chapters = useLoreChapters();
  const glossary = useLoreGlossary();
  const dates = useLoreDates();
  const letters = useLoreLetters();
  const listedChapters = useRegionFiltered(chapters.data);
  const listedGlossary = useRegionFiltered(glossary.data);
  const listedDates = useRegionFiltered(dates.data);
  const listedLetters = useRegionFiltered(letters.data);
  const tabCounts = {
    story: chapters.loading ? undefined : listedChapters.length,
    glossary: glossary.loading ? undefined : listedGlossary.length,
    dates: dates.loading ? undefined : listedDates.length,
    letters: letters.loading ? undefined : listedLetters.length,
  } satisfies Record<LoreTabId, number | undefined>;

  const stageNames = useMemo(
    () =>
      new Map(
        chapters.data.flatMap((chapter) =>
          chapter.stages.map((stage) => [stage.slug, stage.name] as const),
        ),
      ),
    [chapters.data],
  );
  const mostRecentUpdate = useMemo(
    () =>
      getLatestTimestamp([
        ...chapters.data,
        ...glossary.data,
        ...dates.data,
        ...letters.data,
      ]),
    [chapters.data, glossary.data, dates.data, letters.data],
  );

  const exports = {
    story: { data: chapters.data, filename: 'lore-chapters.json' },
    glossary: { data: glossary.data, filename: 'lore-glossary.json' },
    dates: { data: dates.data, filename: 'lore-dates.json' },
    letters: { data: letters.data, filename: 'lore-letters.json' },
  } satisfies Record<LoreTabId, unknown>;
  // useTabParam only returns ids from TAB_IDS.
  const activeExport = exports[activeTab as LoreTabId];

  return (
    <Container size={PAGE_WIDTH.WIDE} py={{ base: 'lg', sm: 'xl' }}>
      <Stack gap="md">
        <ListPageHeader
          title="Lore"
          timestamp={mostRecentUpdate}
          description="The story chapter by chapter with every stage's script, the glossary, character dates and letters."
        >
          <Group gap="xs">
            <ExportButton
              data={activeExport.data}
              filename={activeExport.filename}
            />
            <DataCorrectionButton entityType="lore" />
          </Group>
        </ListPageHeader>

        <Tabs value={activeTab} onChange={handleTabChange} keepMounted={false}>
          <Tabs.List>
            {LORE_TABS.map((tab) => (
              <Tabs.Tab
                key={tab.id}
                value={tab.id}
                rightSection={<TabCount count={tabCounts[tab.id]} />}
              >
                {tab.label}
              </Tabs.Tab>
            ))}
          </Tabs.List>

          <Tabs.Panel value="story" pt="md">
            <RegionNote items={chapters.data} noun="chapters" mb="md" />
            <StoryTab
              chapters={listedChapters}
              loading={chapters.loading}
              error={chapters.error}
              onRetry={chapters.retry}
              search={search}
              onSearchChange={setSearch}
            />
          </Tabs.Panel>

          <Tabs.Panel value="glossary" pt="md">
            <GlossaryTab
              entries={listedGlossary}
              stageNames={stageNames}
              loading={glossary.loading}
              error={glossary.error}
              onRetry={glossary.retry}
              search={search}
              onSearchChange={setSearch}
            />
          </Tabs.Panel>

          <Tabs.Panel value="dates" pt="md">
            <RegionNote items={dates.data} noun="dates" mb="md" />
            <DatesTab
              dates={listedDates}
              loading={dates.loading}
              error={dates.error}
              onRetry={dates.retry}
              search={search}
              onSearchChange={setSearch}
            />
          </Tabs.Panel>

          <Tabs.Panel value="letters" pt="md">
            <LettersTab
              letters={listedLetters}
              stageNames={stageNames}
              loading={letters.loading}
              error={letters.error}
              onRetry={letters.retry}
              search={search}
              onSearchChange={setSearch}
            />
          </Tabs.Panel>
        </Tabs>
      </Stack>
    </Container>
  );
}
