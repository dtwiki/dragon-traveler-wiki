import { ActionIcon, Button, Tooltip } from '@mantine/core';
import { IoBugOutline } from 'react-icons/io5';
import { useGradientAccent, useIsMobile } from '@/hooks';
import { buildDataCorrectionIssueUrl } from '@/utils/github-issues';

export default function DataCorrectionButton({
  entityType,
  entityName,
}: {
  entityType: string;
  /** Names the entry in the issue title when reporting from its detail page. */
  entityName?: string;
}) {
  const { accent } = useGradientAccent();
  const isMobile = useIsMobile();
  const report = () => {
    const issueUrl = buildDataCorrectionIssueUrl({
      entityType,
      entityName,
      pageUrl: window.location.href,
    });
    window.open(issueUrl, '_blank', 'noopener,noreferrer');
  };
  // Same size as the neighbouring Export button, but subtle: a secondary action.
  return isMobile ? (
    <Tooltip label="Report issue">
      <ActionIcon
        variant="subtle"
        color={accent.primary}
        size="lg"
        onClick={report}
        aria-label="Report issue"
      >
        <IoBugOutline size={16} />
      </ActionIcon>
    </Tooltip>
  ) : (
    <Button
      variant="subtle"
      color={accent.primary}
      size="xs"
      leftSection={<IoBugOutline size={16} />}
      onClick={report}
    >
      Report issue
    </Button>
  );
}
