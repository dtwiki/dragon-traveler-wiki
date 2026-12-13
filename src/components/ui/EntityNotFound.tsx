import { Text } from '@mantine/core';
import { IoArrowBack } from 'react-icons/io5';
import NotFoundState from '@/components/ui/NotFoundState';
import { useEntityPageTitle } from '@/hooks';

interface EntityNotFoundProps {
  entityType: string;
  name?: string;
  backLabel: string;
  backPath: string;
}

export default function EntityNotFound({
  entityType,
  name,
  backLabel,
  backPath,
}: EntityNotFoundProps) {
  const noun = entityType.toLowerCase();
  const title = `${entityType} Not Found`;
  useEntityPageTitle(title);
  return (
    <NotFoundState
      title={title}
      message={
        name ? (
          <>
            No {noun} named{' '}
            <Text component="span" fw={600} c="default" inherit>
              "{name}"
            </Text>{' '}
            could be found. It may have been removed or the URL might be
            incorrect.
          </>
        ) : (
          `This ${noun} could not be found. It may have been removed or the URL might be incorrect.`
        )
      }
      action={{ label: backLabel, to: backPath, icon: IoArrowBack }}
    />
  );
}
