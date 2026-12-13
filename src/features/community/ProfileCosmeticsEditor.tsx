import { Alert, Button, Group, Stack, Text, Title } from '@mantine/core';
import { useState } from 'react';
import { StaticSurface } from '@/components/ui/Surface';
import { COSMETIC_GRID_COLS, COSMETIC_WIDE_GRID_COLS } from '@/constants/ui';
import { useGradientAccent } from '@/hooks';
import CosmeticAvatar from '@/features/wiki/cosmetics/components/CosmeticAvatar';
import CosmeticTitle from '@/features/wiki/cosmetics/components/CosmeticTitle';
import { framedAvatarSize } from '@/features/wiki/cosmetics/layout';
import type { CosmeticBase } from '@/features/wiki/cosmetics/types';
import { DEFAULT_AVATAR_SLUG } from '@/features/wiki/cosmetics/utils';
import {
  useAvatarFrames,
  useAvatars,
  useTitles,
} from '@/features/wiki/hooks/use-wiki-data';
import { useCommunityAuth } from './auth-context';
import CosmeticPickerModal from './CosmeticPickerModal';
import { runAction } from './run-action';
import type { ProfileCosmetics } from './types';

type Slot = keyof ProfileCosmetics;

const EMPTY: ProfileCosmetics = { avatar: null, frame: null, title: null };
const PREVIEW_AVATAR_SIZE = 72;
const PREVIEW_TITLE_WIDTH = 240;
const PICKER_AVATAR_SIZE = 64;
const PICKER_FRAME_SIZE = framedAvatarSize(48);
const PICKER_TITLE_WIDTH = 200;

const SLOT_LABEL: Record<Slot, string> = {
  avatar: 'Avatar',
  frame: 'Avatar frame',
  title: 'Title',
};

function nameOf(items: CosmeticBase[], slug: string | null): string {
  if (!slug) return 'None';
  return items.find((item) => item.slug === slug)?.name ?? slug;
}

/**
 * Lets a signed-in member pick the game avatar, frame and title shown on their
 * profile, in the account menu and next to what they publish.
 */
export default function ProfileCosmeticsEditor() {
  const { user, updateCosmetics } = useCommunityAuth();
  const { accent } = useGradientAccent();
  const avatars = useAvatars();
  const frames = useAvatarFrames();
  const titles = useTitles();
  const saved = user?.cosmetics ?? EMPTY;
  const [draft, setDraft] = useState<ProfileCosmetics>(saved);
  const [savedVersion, setSavedVersion] = useState(saved);
  const [picking, setPicking] = useState<Slot | null>(null);
  const [saving, setSaving] = useState(false);

  // Start over from the server's picks whenever they change underneath us,
  // such as after saving or a refresh in another tab.
  if (
    saved.avatar !== savedVersion.avatar ||
    saved.frame !== savedVersion.frame ||
    saved.title !== savedVersion.title
  ) {
    setSavedVersion(saved);
    setDraft(saved);
  }

  if (!user) return null;

  const dirty =
    draft.avatar !== saved.avatar ||
    draft.frame !== saved.frame ||
    draft.title !== saved.title;
  const draftTitle = draft.title
    ? titles.data.find((title) => title.slug === draft.title)
    : undefined;
  const slotItems: Record<Slot, CosmeticBase[]> = {
    avatar: avatars.data,
    frame: frames.data,
    title: titles.data,
  };

  const choose = (slot: Slot, slug: string | null) => {
    setDraft((current) => ({ ...current, [slot]: slug }));
    setPicking(null);
  };

  const save = async () => {
    setSaving(true);
    await runAction(() => updateCosmetics(draft), {
      errorTitle: 'Could not save your cosmetics',
      success: {
        title: 'Cosmetics saved',
        message: 'Your profile shows your new picks.',
      },
    });
    setSaving(false);
  };

  return (
    <StaticSurface p="md">
      <Stack>
        <Title order={2} size="h3">
          Profile cosmetics
        </Title>
        <Text c="dimmed" size="sm">
          Pick an avatar, frame and title from the game. They show on your
          profile, in the account menu, and next to your name on what you
          publish. Without a pick, your sign-in avatar is shown.
        </Text>
        {user.suspension && (
          <Alert color="red" variant="light">
            You can't change your cosmetics while your account is suspended.
          </Alert>
        )}
        <Group align="center" gap="lg">
          <CosmeticAvatar
            avatarSlug={draft.avatar}
            frameSlug={draft.frame}
            fallbackSrc={user.avatarUrl}
            size={framedAvatarSize(PREVIEW_AVATAR_SIZE)}
            alt="Preview of your avatar"
          />
          {draftTitle && (
            <CosmeticTitle
              slug={draftTitle.slug}
              titleText={draftTitle.title_text}
              width={PREVIEW_TITLE_WIDTH}
            />
          )}
        </Group>
        {(Object.keys(SLOT_LABEL) as Slot[]).map((slot) => (
          <Group key={slot} justify="space-between" wrap="nowrap">
            <div style={{ minWidth: 0 }}>
              <Text fw={600} size="sm">
                {SLOT_LABEL[slot]}
              </Text>
              <Text size="sm" c="dimmed" truncate>
                {nameOf(slotItems[slot], draft[slot])}
              </Text>
            </div>
            <Group gap="xs" wrap="nowrap">
              {draft[slot] && (
                <Button
                  size="xs"
                  variant="subtle"
                  color="gray"
                  disabled={Boolean(user.suspension)}
                  onClick={() => choose(slot, null)}
                >
                  Remove
                </Button>
              )}
              <Button
                size="xs"
                variant="light"
                color={accent.primary}
                disabled={Boolean(user.suspension)}
                onClick={() => setPicking(slot)}
              >
                Choose
              </Button>
            </Group>
          </Group>
        ))}
        <Group justify="flex-end">
          <Button
            variant="outline"
            color={accent.primary}
            disabled={!dirty || saving}
            onClick={() => setDraft(saved)}
          >
            Reset
          </Button>
          <Button
            color={accent.primary}
            disabled={!dirty || Boolean(user.suspension)}
            loading={saving}
            onClick={() => void save()}
          >
            Save
          </Button>
        </Group>
      </Stack>

      <CosmeticPickerModal
        opened={picking === 'avatar'}
        onClose={() => setPicking(null)}
        title="Choose an avatar"
        items={avatars.data}
        loading={avatars.loading}
        error={avatars.error}
        onRetry={avatars.retry}
        selected={draft.avatar}
        onSelect={(slug) => choose('avatar', slug)}
        cols={COSMETIC_GRID_COLS}
        renderPreview={(item) => (
          <CosmeticAvatar
            avatarSlug={item.slug}
            size={PICKER_AVATAR_SIZE}
            alt={item.name}
          />
        )}
      />
      <CosmeticPickerModal
        opened={picking === 'frame'}
        onClose={() => setPicking(null)}
        title="Choose an avatar frame"
        items={frames.data}
        loading={frames.loading}
        error={frames.error}
        onRetry={frames.retry}
        selected={draft.frame}
        onSelect={(slug) => choose('frame', slug)}
        cols={COSMETIC_GRID_COLS}
        renderPreview={(item) => (
          <CosmeticAvatar
            avatarSlug={draft.avatar ?? DEFAULT_AVATAR_SLUG}
            frameSlug={item.slug}
            size={PICKER_FRAME_SIZE}
            alt={item.name}
          />
        )}
      />
      <CosmeticPickerModal
        opened={picking === 'title'}
        onClose={() => setPicking(null)}
        title="Choose a title"
        items={titles.data}
        loading={titles.loading}
        error={titles.error}
        onRetry={titles.retry}
        selected={draft.title}
        onSelect={(slug) => choose('title', slug)}
        cols={COSMETIC_WIDE_GRID_COLS}
        renderPreview={(item) => (
          <CosmeticTitle
            slug={item.slug}
            titleText={item.title_text}
            width={PICKER_TITLE_WIDTH}
          />
        )}
      />
    </StaticSurface>
  );
}
