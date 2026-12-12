import { IoHome } from 'react-icons/io5';
import NotFoundState from '@/components/ui/NotFoundState';

export default function NotFound() {
  return (
    <NotFoundState
      title="Page Not Found"
      message="The page you're looking for doesn't exist or has been moved."
      action={{ label: 'Back to Home', to: '/', icon: IoHome }}
    />
  );
}
