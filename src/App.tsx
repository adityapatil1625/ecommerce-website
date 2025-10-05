import { lazy, Suspense } from 'react';
import { Routes, Route } from 'react-router-dom';
import MainLayout from '@components/layout/MainLayout';
import Loading from '@components/common/Loading';
import { AuthProvider } from '@/contexts/AuthContext';

// Lazy load pages for code splitting
const Home = lazy(() => import('@pages/Home'));
const Villages = lazy(() => import('@pages/Villages'));
const VillageDetail = lazy(() => import('@pages/VillageDetail'));
const Places = lazy(() => import('@pages/Places'));
const Events = lazy(() => import('@pages/Events'));
const Feeds = lazy(() => import('@pages/Feeds'));
const Contact = lazy(() => import('@pages/Contact'));
const About = lazy(() => import('@pages/About'));

function App() {
  return (
    <AuthProvider>
      <MainLayout>
        <Suspense fallback={<Loading />}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/about" element={<About />} />
            <Route path="/villages" element={<Villages />} />
            <Route path="/villages/:slug" element={<VillageDetail />} />
            <Route path="/places" element={<Places />} />
            <Route path="/places/:category" element={<Places />} />
            <Route path="/events" element={<Events />} />
            <Route path="/feeds" element={<Feeds />} />
            <Route path="/contact" element={<Contact />} />
          </Routes>
        </Suspense>
      </MainLayout>
    </AuthProvider>
  );
}

export default App;
