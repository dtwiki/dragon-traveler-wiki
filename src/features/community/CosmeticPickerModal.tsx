import {
  Center,
  Loader,
  Modal,
  ScrollArea,
  SimpleGrid,
  Stack,
  Text,
  TextInput,
  UnstyledButton,
  type SimpleGridProps,
} from '@mantine/core';
import { useState, type ReactNode } from 'react';
import { IoSearch } from 'react-icons/io5';
import DataFetchError from '@/components/ui/DataFetchError';
import { useGradientAccent } from '@/hooks';
import type { CosmeticBase } from '@/features/wiki/cosmetics/types';
import {
  EMPTY_COSMETIC_FILTERS,
  matchesCosmeticFilters,
} from '@/features/wiki/cosmetics/utils';

interface CosmeticPickerModalProps<T extends CosmeticBase> {
  opened: boolean;
  onClose: () => void;
  title: string;
  items: T[];
  loading: boolean;
  error: Error | null;
  onRetry: () => void;
  selected: string | null;
  onSelect: (slug: string) => void;
  cols: SimpleGridProps['cols'];
  renderPreview: (item: T) => ReactNode;
}

/** A searchable grid of one cosmetic type, for picking a profile cosmetic. */
export default function CosmeticPickerModal<T extends CosmeticBase>({
  opened,
  onClose,
  title,
  items,
  loading,
  error,
  onRetry,
  selected,
  onSelect,
  cols,
  renderPreview,
}: CosmeticPickerModalProps<T>) {
  const { accent } = useGradientAccent();
  const [search, setSearch] = useState('');
  const filters = { ...EMPTY_COSMETIC_FILTERS, search };
  const visible = items.filter((item) => matchesCosmeticFilters(item, filters));

  let body: ReactNode;
  if (error) {
    body = (
      <DataFetchError
        title="Could not load the cosmetics"
        message={error.message}
        onRetry={onRetry}
      />
    );
  } else if (loading) {
    body = (
      <Center py="xl">
        <Loader color={accent.primary} />
      </Center>
    );
  } else if (visible.length === 0) {
    body = (
      <Text c="dimmed" ta="center" py="xl">
        Nothing matches that search.
      </Text>
    );
  } else {
    body = (
      <SimpleGrid cols={cols} spacing="xs">
        {visible.map((item) => {
          const isSelected = item.slug === selected;
          return (
            <UnstyledButton
              key={item.slug}
              onClick={() => onSelect(item.slug)}
              aria-pressed={isSelected}
              p="xs"
              style={{
                borderRadius: 'var(--mantine-radius-md)',
                border: `2px solid ${
                  isSelected
                    ? `var(--mantine-color-${accent.primary}-filled)`
                    : 'transparent'
                }`,
              }}
            >
              <Stack gap={4} align="center">
                {renderPreview(item)}
                <Text size="xs" ta="center" lineClamp={2}>
                  {item.name}
                </Text>
              </Stack>
            </UnstyledButton>
          );
        })}
      </SimpleGrid>
    );
  }

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      title={title}
      size="xl"
      centered
      lockScroll={false}
      scrollAreaComponent={ScrollArea.Autosize}
    >
      <Stack gap="md">
        <TextInput
          placeholder="Search by name, description or unlock..."
          leftSection={<IoSearch />}
          value={search}
          onChange={(event) => setSearch(event.currentTarget.value)}
          data-autofocus
        />
        {body}
      </Stack>
    </Modal>
  );
}
