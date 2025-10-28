import { lazy, Suspense } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import MainLayout from '@components/layout/MainLayout';
import AdminLayout from '@components/admin/layout/AdminLayout';
import ProtectedRoute from '@components/auth/ProtectedRoute';
import Loading from '@components/common/Loading';
import AuthLoader from '@components/common/AuthLoader';
import FloatingActionButton from '@components/common/FloatingActionButton';
import { AuthProvider } from '@/contexts/AuthContext';
import { useAuth } from '@/hooks/useAuth';
import { usePWA } from '@/hooks/usePWA';
import InstallPrompt from '@/components/pwa/InstallPrompt';
import OfflineIndicator from '@/components/pwa/OfflineIndicator';
import UpdateBanner from '@/components/pwa/UpdateBanner';
import ProtectedRouteBusiness from '@components/auth/ProtectedRouteBusiness';

// Lazy load pages for code splitting
const Home = lazy(() => import('@pages/Home'));
const Villages = lazy(() => import('@pages/Villages'));
const VillageDetail = lazy(() => import('@pages/VillageDetail'));
const Places = lazy(() => import('@pages/Places'));
const Events = lazy(() => import('@pages/Events'));
const Feeds = lazy(() => import('@pages/Feeds'));
const Contact = lazy(() => import('@pages/Contact'));
const About = lazy(() => import('@pages/About'));
const ShareTarget = lazy(() => import('@pages/ShareTarget'));
const Marketplace = lazy(() => import('@pages/Marketplace'));
const CreateListing = lazy(() => import('@pages/CreateListing'));
const RegisterBusiness = lazy(() => import('@pages/RegisterBusiness'));
const BusinessDashboard = lazy(() => import('@pages/BusinessDashboard'));
const Profile = lazy(() => import('@pages/Profile'));
const Login = lazy(() => import('@pages/Login'));
const CreatePost = lazy(() => import('@pages/CreatePost'));
const Search = lazy(() => import('@pages/Search'));
const UserProfile = lazy(() => import('@pages/UserProfile'));

// Admin pages
const AdminDashboard = lazy(() => import('@pages/admin/AdminDashboard'));
const PostsReview = lazy(() => import('@pages/admin/PostsReview'));
const MarketplaceReview = lazy(() => import('@pages/admin/MarketplaceReview'));
const BusinessManagement = lazy(() => import('@pages/admin/BusinessManagement'));
const UsersManagement = lazy(() => import('@pages/admin/UsersManagement'));
const Analytics = lazy(() => import('@pages/admin/Analytics'));
const Settings = lazy(() => import('@pages/admin/Settings'));

//business management pages
const ManageBusiness = lazy(() => import('@pages/ManageBusiness'));
const ManageProducts = lazy(() => import('@pages/ManageProducts'));
const CreateProduct = lazy(() => import('@pages/CreateProduct'));

// Inner component that uses auth
function AppContent() {
  const { loading } = useAuth();
  const [pwaState, pwaActions] = usePWA();

  // Show auth loader while checking authentication state
  if (loading) {
    return <AuthLoader />;
  }

  return (
    <>
      {/* PWA UI Components */}
      <OfflineIndicator isOnline={pwaState.isOnline} />
      <UpdateBanner
        isUpdateAvailable={pwaState.isUpdateAvailable}
        onUpdate={pwaActions.updateServiceWorker}
      />
      <InstallPrompt
        isInstallable={pwaState.isInstallable}
        onInstall={pwaActions.install}
      />

      {/* Floating Action Button for Create Post */}
      <FloatingActionButton />

      <Suspense fallback={<Loading />}>
        <Routes>
          {/* Admin Routes - Require admin access */}
          <Route
            path="/admin/*"
            element={
              <ProtectedRoute requireAdmin={true}>
                <AdminLayout>
                  <Routes>
                    <Route path="/" element={<AdminDashboard />} />
                    <Route path="/posts" element={<PostsReview />} />
                    <Route path="/marketplace" element={<MarketplaceReview />} />
                    <Route path="/businesses" element={<BusinessManagement />} />
                    <Route path="/users" element={<UsersManagement />} />
                    <Route path="/analytics" element={<Analytics />} />
                    <Route path="/settings" element={<Settings />} />
                  </Routes>
                </AdminLayout>
              </ProtectedRoute>
            }
          />

          {/* Public Routes - Main Site */}
          <Route
            path="/*"
            element={
              <MainLayout>
                <Routes>
                  <Route path="/" element={<Home />} />
                  <Route path="/search" element={<Search />} />
                  <Route path="/user/:userId" element={<UserProfile />} />
                  <Route path="/about" element={<About />} />
                  <Route path="/villages" element={<Villages />} />
                  <Route path="/villages/:slug" element={<VillageDetail />} />
                  <Route path="/places" element={<Places />} />
                  <Route path="/places/:category" element={<Places />} />
                  <Route path="/events" element={<Events />} />
                  <Route path="/feeds" element={<Feeds />} />
                  <Route path="/contact" element={<Contact />} />
                  <Route path="/share" element={<ShareTarget />} />
                  <Route path="/marketplace" element={<Marketplace />} />
                  <Route path="/marketplace/create" element={<CreateListing />} />
                  <Route path="/business" element={<Navigate to="/business/dashboard" replace />} />
                  <Route path="/business/register" element={<RegisterBusiness />} />
                  <Route path="/login" element={<Login />} />
                  <Route path="/profile" element={<Profile />} />
                  <Route path="/create-post" element={<CreatePost />} />
                </Routes>
              </MainLayout>
            }
          />
           <Route
            path="/manage/*"
            element={
              // <ProtectedRouteBusiness>
              <AdminLayout>
                <Routes>
                      <Route path="/business-overview" element={ <BusinessDashboard /> } />
                       <Route path="/businesses-owner" element={<ManageBusiness/>} />
                       <Route path="/business-products" element={<ManageProducts/>} />
                       <Route path="/business-services" element={<h1>Business Services</h1>} />
                       <Route path="/create-product" element={<CreateProduct/>} />
                </Routes>
              </AdminLayout>
              // </ProtectedRouteBusiness>
            }
          />
        </Routes>
      </Suspense>
    </>
  );
}

function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}

export default App;
