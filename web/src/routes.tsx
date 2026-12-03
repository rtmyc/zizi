import { Navigate, Route, Routes } from 'react-router';
import { About } from '@/pages/About';
import { Landing } from '@/pages/Landing';
import { Pair } from '@/pages/Pair';
import { Sightings } from '@/pages/Sightings';
import { Watch } from '@/pages/Watch';

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/watch" element={<Watch />} />
      <Route path="/sightings" element={<Sightings />} />
      <Route path="/about" element={<About />} />
      <Route path="/pair" element={<Pair />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
