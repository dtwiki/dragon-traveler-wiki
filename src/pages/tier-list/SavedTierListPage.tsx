import { Button, Container, Group, Stack, Title } from '@mantine/core';
import { useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { IoCreate, IoDownload, IoTrash } from 'react-icons/io5';
import Breadcrumbs from '@/components/layout/Breadcrumbs';
import { TierListPageLoading } from '@/components/layout/PageLoadingSkeleton';
import ConfirmActionModal from '@/components/ui/ConfirmActionModal';
import EntityNotFound from '@/components/ui/EntityNotFound';
import { STORAGE_KEY, PAGE_WIDTH } from '@/constants/ui';
import { hasBuilderDraft } from '@/features/builders/builder-draft';
import { useCharacterResolution } from '@/features/characters/hooks/use-character-resolution';
import { useCharacters } from '@/features/characters/hooks/use-characters-data';
import TierListContent from '@/features/tier-list/components/TierListContent';
import { useResolveTierEntryEntity } from '@/features/tier-list/hooks/use-resolve-tier-entry-entity';
import {
  getSavedTierList,
  removeSavedTierList,
} from '@/features/tier-list/saved-tier-lists';
import type { TierList } from '@/features/tier-list/types';
import { SAVED_TIER_LISTS_PATH } from '@/features/tier-list/utils/tier-list-route';
import { useNoblePhantasms } from '@/features/wiki/hooks/use-wiki-data';
import { useDarkMode, useGradientAccent } from '@/hooks';
import { downloadElementAsImage } from '@/utils/export-image';
import { showErrorToast } from '@/utils/toast';

export default function SavedTierListPage() {
  const { tierListSlug } = useParams<{ tierListSlug: string }>();
  const slug = tierListSlug ?? '';
  const isDark = useDarkMode();
  const { accent } = useGradientAccent();
  const navigate = useNavigate();
  const [confirmEditOpen, setConfirmEditOpen] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [exporting, setExporting] = useState(false);
  const exportRef = useRef<HTMLDivElement | null>(null);

  const [tierList, setTierList] = useState<TierList | null>(() =>
    getSavedTierList(slug),
  );
  const [loadedSlug, setLoadedSlug] = useState(slug);
  if (slug !== loadedSlug) {
    setLoadedSlug(slug);
    setTierList(getSavedTierList(slug));
  }

  const { data: characters, loading: loadingChars } = useCharacters();
  const { data: noblePhantasms, loading: loadingNoblePhantasms } =
    useNoblePhantasms();
  const loading = loadingChars || loadingNoblePhantasms;

  const { preferredByName: charMap, byIdentity: characterByIdentity } =
    useCharacterResolution(characters);
  const resolveTierEntryEntity = useResolveTierEntryEntity(
    charMap,
    characterByIdentity,
    noblePhantasms,
  );

  if (loading) {
    return <TierListPageLoading />;
  }

  if (!tierList) {
    return (
      <EntityNotFound
        entityType="Saved Tier List"
        name={slug}
        backLabel="Back to Tier List"
        backPath={SAVED_TIER_LISTS_PATH}
      />
    );
  }

  const openInBuilder = () => {
    navigate('/tier-list', { state: { editTierList: tierList } });
  };

  const requestEdit = () => {
    if (hasBuilderDraft(STORAGE_KEY.TIER_LIST_BUILDER_DRAFT)) {
      setConfirmEditOpen(true);
      return;
    }
    openInBuilder();
  };

  const handleDelete = () => {
    try {
      removeSavedTierList(slug);
      navigate(SAVED_TIER_LISTS_PATH, { replace: true });
    } catch {
      showErrorToast({
        title: 'Could not delete tier list',
        message: 'Browser storage could not be updated. Please try again.',
      });
    }
  };

  const exportAsImage = async () => {
    if (!exportRef.current) return;
    setExporting(true);
    try {
      await downloadElementAsImage(exportRef.current, tierList.name, isDark);
    } finally {
      setExporting(false);
    }
  };

  return (
    <Container size={PAGE_WIDTH.WIDE} py={{ base: 'lg', sm: 'xl' }}>
      <Stack gap="md">
        <Group justify="space-between" wrap="wrap">
          <Breadcrumbs
            items={[
              { label: 'Tier List', path: '/tier-list' },
              { label: 'My Saved', path: SAVED_TIER_LISTS_PATH },
              { label: tierList.name || 'Untitled' },
            ]}
          />
          <Group gap="xs">
            <Button
              variant="light"
              color={accent.primary}
              leftSection={<IoCreate size={14} />}
              onClick={requestEdit}
            >
              Edit
            </Button>
            <Button
              variant="light"
              leftSection={<IoDownload size={14} />}
              loading={exporting}
              onClick={exportAsImage}
            >
              Export Image
            </Button>
            <Button
              variant="light"
              color="red"
              leftSection={<IoTrash size={14} />}
              onClick={() => setConfirmDeleteOpen(true)}
            >
              Delete
            </Button>
          </Group>
        </Group>
        <Title order={1}>{tierList.name || 'Untitled'}</Title>

        <TierListContent
          tierList={tierList}
          resolveTierEntryEntity={resolveTierEntryEntity}
          disableNameClamp={exporting}
          exportRefCallback={(node) => {
            exportRef.current = node;
          }}
        />

        <ConfirmActionModal
          opened={confirmEditOpen}
          onCancel={() => setConfirmEditOpen(false)}
          title="Replace current builder data?"
          message="Opening this tier list will replace your current builder draft."
          confirmLabel="Replace"
          onConfirm={() => {
            setConfirmEditOpen(false);
            openInBuilder();
          }}
        />

        <ConfirmActionModal
          opened={confirmDeleteOpen}
          onCancel={() => setConfirmDeleteOpen(false)}
          title="Delete saved tier list?"
          message={`This will permanently delete "${tierList.name}" from your saved tier lists.`}
          confirmLabel="Delete"
          confirmColor="red"
          onConfirm={() => {
            setConfirmDeleteOpen(false);
            handleDelete();
          }}
        />
      </Stack>
    </Container>
  );
}
