import {
  Button,
  Container,
  Divider,
  Group,
  Stack,
  Text,
  Title,
} from '@mantine/core';
import type { ComponentType, ReactNode } from 'react';
import { IoGift, IoPeople, IoTrophy } from 'react-icons/io5';
import { Link } from 'react-router';
import { IMAGE_SIZE, PAGE_WIDTH } from '@/constants/ui';

const QUICK_LINKS = [
  { label: 'Characters', to: '/characters', Icon: IoPeople, color: 'grape' },
  { label: 'Tier List', to: '/tier-list', Icon: IoTrophy, color: 'yellow' },
  { label: 'Codes', to: '/codes', Icon: IoGift, color: 'teal' },
];

interface NotFoundStateProps {
  title: string;
  message: ReactNode;
  action: {
    label: string;
    to: string;
    icon: ComponentType<{ size?: number }>;
  };
}

/** The one not-found look, for unknown routes and for missing entities. */
export default function NotFoundState({
  title,
  message,
  action,
}: NotFoundStateProps) {
  return (
    <Container size={PAGE_WIDTH.NARROW} py={80}>
      <Stack align="center" gap="xl">
        <Text
          aria-hidden
          style={{
            fontSize: 'clamp(4rem, 10vw, 8rem)',
            fontWeight: 900,
            lineHeight: 1,
            background: 'var(--dt-brand-gradient)',
            WebkitBackgroundClip: 'text',
            backgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            userSelect: 'none',
          }}
        >
          404
        </Text>

        <Stack align="center" gap="sm">
          <Title order={1} size="h2" ta="center">
            {title}
          </Title>
          <Text c="dimmed" ta="center" maw={400}>
            {message}
          </Text>
        </Stack>

        <Button
          component={Link}
          to={action.to}
          size="md"
          leftSection={<action.icon size={IMAGE_SIZE.ICON_LG} />}
          variant="light"
        >
          {action.label}
        </Button>

        <Divider label="Or jump to" labelPosition="center" w="100%" maw={320} />

        <Group gap="sm" justify="center">
          {QUICK_LINKS.map(({ label, to, Icon, color }) => (
            <Button
              key={to}
              component={Link}
              to={to}
              variant="light"
              color={color}
              size="sm"
              radius="md"
              leftSection={<Icon size={IMAGE_SIZE.ICON_SM} />}
            >
              {label}
            </Button>
          ))}
        </Group>
      </Stack>
    </Container>
  );
}
