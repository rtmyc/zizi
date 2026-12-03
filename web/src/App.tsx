import { BrowserRouter } from 'react-router';
import { OwlLayer } from '@/components/owl/OwlLayer';
import { WatchLayer } from '@/components/watch/WatchLayer';
import { AppRoutes } from '@/routes';

export function App() {
  return (
    <BrowserRouter>
      <OwlLayer />
      <WatchLayer />
      <AppRoutes />
    </BrowserRouter>
  );
}
