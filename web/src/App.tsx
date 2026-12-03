import { BrowserRouter } from 'react-router';
import { WatchLayer } from '@/components/watch/WatchLayer';
import { AppRoutes } from '@/routes';

export function App() {
  return (
    <BrowserRouter>
      <WatchLayer />
      <AppRoutes />
    </BrowserRouter>
  );
}
