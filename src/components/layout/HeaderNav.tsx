import {
  balanceNavColumns,
  childIsActive,
  groupNavLeafRuns,
  isNavPathActive,
  NAV_ITEMS,
  type NavGroup,
  type NavItem,
  type NavLeaf,
} from '@/constants/nav-items';
import { IMAGE_SIZE } from '@/constants/ui';
import { useGradientAccent, useNavBadgeCounts } from '@/hooks';
import {
  Badge,
  Box,
  Group,
  Menu,
  Stack,
  Text,
  UnstyledButton,
} from '@mantine/core';
import type { ComponentType } from 'react';
import { IoChevronDown } from 'react-icons/io5';
import { Link, useLocation } from 'react-router';

const getIconColor = (accent: string, isActive: boolean) =>
  `var(--mantine-color-${accent}-${isActive ? '6' : '5'})`;

function NavIcon({
  icon: Icon,
  accent,
  isActive,
}: {
  icon?: ComponentType<{ size?: number; color?: string }>;
  accent: string;
  isActive: boolean;
}) {
  if (!Icon) return null;
  return (
    <Box component="span" visibleFrom="xl">
      <Icon size={IMAGE_SIZE.ICON_MD} color={getIconColor(accent, isActive)} />
    </Box>
  );
}

/** Shared look for both plain links and group triggers in the horizontal header nav.
 * Items stretch to the header's full height so the active underline sits flush
 * against the header's bottom edge, like a tab indicator, instead of floating
 * mid-row as a rounded box border. */
function headerNavItemStyle(isActive: boolean, accent: string) {
  return {
    display: 'flex',
    alignItems: 'center',
    gap: 6,
    height: '100%',
    padding: '0 var(--mantine-spacing-sm)',
    borderBottom: `3px solid ${
      isActive ? `var(--mantine-color-${accent}-6)` : 'transparent'
    }`,
    color: isActive
      ? `var(--mantine-color-${accent}-6)`
      : 'var(--mantine-color-text)',
    fontWeight: isActive ? 600 : 500,
    fontSize: 'var(--mantine-font-size-sm)',
    whiteSpace: 'nowrap' as const,
  };
}

function LeafMenuItem({ leaf }: { leaf: NavLeaf }) {
  return (
    <Menu.Item key={leaf.path} component={Link} to={leaf.path}>
      {leaf.label}
    </Menu.Item>
  );
}

const MEGA_MENU_MAX_COLUMNS = 3;
const MEGA_MENU_ROWS_PER_COLUMN = 10;

function MegaMenuBlock({ block }: { block: NavGroup | NavLeaf[] }) {
  const leaves = Array.isArray(block) ? block : block.children;
  return (
    <Stack gap={2}>
      {!Array.isArray(block) && (
        <Text size="xs" fw={700} c="dimmed" tt="uppercase" px={8}>
          {block.label}
        </Text>
      )}
      {leaves.map((leaf) => (
        <LeafMenuItem key={leaf.path} leaf={leaf} />
      ))}
    </Stack>
  );
}

/** Dropdown body for a nav item: its subgroups, each a heading + leaf list,
 * stacked into balanced columns that size to their labels so short groups
 * don't leave empty grid cells. */
function MegaMenu({ group }: { group: NavItem }) {
  const columns = balanceNavColumns(
    group.children ?? [],
    MEGA_MENU_MAX_COLUMNS,
    MEGA_MENU_ROWS_PER_COLUMN,
  );
  return (
    <Group
      align="flex-start"
      gap="lg"
      wrap="nowrap"
      style={{ maxWidth: 'calc(100vw - 2 * var(--mantine-spacing-md))' }}
    >
      {columns.map((column) => (
        <Stack key={column[0].label} gap="md" style={{ whiteSpace: 'nowrap' }}>
          {groupNavLeafRuns(column).map((block) => (
            <MegaMenuBlock
              key={Array.isArray(block) ? block[0].path : block.label}
              block={block}
            />
          ))}
        </Stack>
      ))}
    </Group>
  );
}

export default function HeaderNav() {
  const location = useLocation();
  const { accent } = useGradientAccent();
  const navAccent = accent.primary;
  const { activeCodesCount, activeEventsCount } = useNavBadgeCounts();

  return (
    <Group h="100%" gap={4} wrap="nowrap" align="stretch">
      {NAV_ITEMS.filter((item) => item.label !== 'Home').map((item) => {
        if (item.children) {
          const isChildActive = item.children.some((child) =>
            childIsActive(child, location.pathname),
          );

          return (
            <Menu
              key={item.label}
              trigger="click-hover"
              openDelay={80}
              closeDelay={150}
              position="bottom-start"
              offset={4}
              withinPortal
              shadow="md"
            >
              <Menu.Target>
                <UnstyledButton
                  style={headerNavItemStyle(isChildActive, navAccent)}
                >
                  <NavIcon
                    icon={item.icon}
                    accent={navAccent}
                    isActive={isChildActive}
                  />
                  <span>{item.label}</span>
                  <IoChevronDown size={IMAGE_SIZE.ICON_SM} />
                </UnstyledButton>
              </Menu.Target>
              <Menu.Dropdown p="sm">
                <MegaMenu group={item} />
              </Menu.Dropdown>
            </Menu>
          );
        }

        const isActive = isNavPathActive(item.path!, location.pathname);
        const badgeCount =
          item.label === 'Codes'
            ? activeCodesCount
            : item.label === 'Events'
              ? activeEventsCount
              : 0;
        const badgeColor = item.label === 'Codes' ? 'yellow' : 'green';

        return (
          <UnstyledButton
            key={item.path}
            component={Link}
            to={item.path!}
            style={headerNavItemStyle(isActive, navAccent)}
          >
            <NavIcon icon={item.icon} accent={navAccent} isActive={isActive} />
            <span>{item.label}</span>
            {badgeCount > 0 && (
              <Badge size="xs" variant="light" color={badgeColor} radius="sm">
                {badgeCount}
              </Badge>
            )}
          </UnstyledButton>
        );
      })}
    </Group>
  );
}
