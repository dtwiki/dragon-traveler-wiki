import ListPageHeader from '@/components/layout/ListPageHeader';
import ListPageShell from '@/components/layout/ListPageShell';
import { CardGridLoading } from '@/components/layout/PageLoadingSkeleton';
import DataCorrectionButton from '@/components/tools/DataCorrectionButton';
import ExportButton from '@/components/tools/ExportButton';
import { PAGE_WIDTH } from '@/constants/ui';
import type { DataFetchResult } from '@/hooks';
import { useTabParam } from '@/hooks/use-tab-param';
import { getLatestTimestamp } from '@/utils';
import { Container, Group, Stack, Tabs } from '@mantine/core';
import type { ReactNode } from 'react';
import { useMemo } from 'react';

export interface DataTab {
  /** The `?tab=` value; the first tab is the default. */
  value: string;
  label: ReactNode;
  /** File name of the tab's export. */
  file: string;
  source: DataFetchResult<{ last_updated?: number | null }[]>;
  errorTitle: string;
  emptyMessage: string;
  /** Puts content that has no panel of its own in the list panel. */
  panel?: boolean;
  content: ReactNode;
}

/**
 * A database page of tabs that each show one data file, with that file's
 * last-updated time and export in the header.
 */
export default function TabbedDataPage({
  title,
  description,
  entityType,
  tabs,
}: {
  title: string;
  description: string;
  /** Entity type of the page's data correction reports. */
  entityType: string;
  tabs: DataTab[];
}) {
  const values = tabs.map((entry) => entry.value);
  const [tab, setTab] = useTabParam('tab', values[0], values);
  const active = tabs.find((entry) => entry.value === tab) ?? tabs[0];
  const activeData = active.source.data;
  const mostRecentUpdate = useMemo(
    () => getLatestTimestamp(activeData),
    [activeData],
  );

  return (
    <Container size={PAGE_WIDTH.WIDE} py={{ base: 'lg', sm: 'xl' }}>
      <Stack gap="md">
        <ListPageHeader
          title={title}
          timestamp={mostRecentUpdate}
          description={description}
        >
          <Group gap="xs">
            <ExportButton data={activeData} filename={active.file} />
            <DataCorrectionButton entityType={entityType} />
          </Group>
        </ListPageHeader>
        <Tabs value={tab} onChange={setTab} keepMounted={false}>
          <Tabs.List>
            {tabs.map((entry) => (
              <Tabs.Tab key={entry.value} value={entry.value}>
                {entry.label}
              </Tabs.Tab>
            ))}
          </Tabs.List>
          {tabs.map(
            ({ value, source, errorTitle, emptyMessage, panel, content }) => (
              <Tabs.Panel key={value} value={value} pt="md">
                <ListPageShell
                  loading={source.loading}
                  error={source.error}
                  onRetry={source.retry}
                  errorTitle={errorTitle}
                  hasData={source.data.length > 0}
                  emptyMessage={emptyMessage}
                  loadingFallback={<CardGridLoading cardHeight={110} />}
                  panel={panel}
                >
                  {content}
                </ListPageShell>
              </Tabs.Panel>
            ),
          )}
        </Tabs>
      </Stack>
    </Container>
  );
}
