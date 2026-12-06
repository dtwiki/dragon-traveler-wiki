import { Badge, Group, ScrollArea, Table, Text } from '@mantine/core';
import type { ReactNode } from 'react';
import { Link, useNavigate } from 'react-router';
import {
  getContentTypeColor,
  normalizeContentType,
} from '@/constants/content-types';
import { CURSOR_POINTER_STYLE, getMinWidthStyle } from '@/constants/styles';
import AuthorLink from '@/features/community/AuthorLink';
import {
  getTierListEntityType,
  type TierList as TierListType,
} from '@/features/tier-list/types';
import { useGradientAccent } from '@/hooks';

interface TierListTableProps {
  tierLists: TierListType[];
  getKey: (tierList: TierListType) => string;
  getPath: (tierList: TierListType) => string;
  renderActions: (tierList: TierListType) => ReactNode;
  showAuthor?: boolean;
}

export default function TierListTable({
  tierLists,
  getKey,
  getPath,
  renderActions,
  showAuthor = false,
}: TierListTableProps) {
  const { accent } = useGradientAccent();
  const navigate = useNavigate();

  return (
    <ScrollArea type="auto" scrollbarSize={6} offsetScrollbars>
      <Table striped highlightOnHover style={getMinWidthStyle(560)}>
        <Table.Thead>
          <Table.Tr>
            <Table.Th>Name</Table.Th>
            <Table.Th>Content Type</Table.Th>
            <Table.Th>Ranks</Table.Th>
            {showAuthor && <Table.Th>Author</Table.Th>}
            <Table.Th>Actions</Table.Th>
          </Table.Tr>
        </Table.Thead>
        <Table.Tbody>
          {tierLists.map((tierList) => {
            const path = getPath(tierList);
            return (
              <Table.Tr
                key={getKey(tierList)}
                style={CURSOR_POINTER_STYLE}
                onClick={() => navigate(path)}
              >
                <Table.Td>
                  <Text
                    component={Link}
                    to={path}
                    size="sm"
                    fw={500}
                    className="dt-link-text"
                    style={{ textDecoration: 'none' }}
                    onClick={(e) => e.stopPropagation()}
                  >
                    {tierList.name || 'Untitled'}
                  </Text>
                </Table.Td>
                <Table.Td>
                  <Badge
                    variant="light"
                    size="sm"
                    color={getContentTypeColor(tierList.content_type, 'All')}
                  >
                    {normalizeContentType(tierList.content_type, 'All')}
                  </Badge>
                </Table.Td>
                <Table.Td>
                  <Badge variant="outline" size="sm" color={accent.primary}>
                    {getTierListEntityType(tierList) === 'noble_phantasm'
                      ? 'Noble Phantasms'
                      : 'Characters'}
                  </Badge>
                </Table.Td>
                {showAuthor && (
                  <Table.Td>
                    <AuthorLink
                      author={tierList.community?.author}
                      fallback={tierList.author}
                      size="sm"
                      fw={400}
                    />
                  </Table.Td>
                )}
                <Table.Td>
                  <Group gap={4} wrap="nowrap">
                    {renderActions(tierList)}
                  </Group>
                </Table.Td>
              </Table.Tr>
            );
          })}
        </Table.Tbody>
      </Table>
    </ScrollArea>
  );
}
