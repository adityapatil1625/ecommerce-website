import { lazy, Suspense } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import MainLayout from '@components/layout/MainLayout';
import AdminLayout from '@components/admin/layout/AdminLayout';
import ProtectedRoute from '@components/auth/ProtectedRoute';
import Loading from '@components/common/Loading';
import AuthLoader from '@components/common/AuthLoader';
import FloatingActionButton from '@components/common/FloatingActionButton';
import ScrollToTop from '@components/common/ScrollToTop';
import { AuthProvider } from '@/contexts/AuthContext';
import { LoginModalProvider } from '@/contexts/LoginModalContext';
import { BusinessProvider } from '@/contexts/BusinessContext';
import { useAuth } from '@/hooks/useAuth';
import { usePWA } from '@/hooks/usePWA';
import InstallPrompt from '@/components/pwa/InstallPrompt';
import OfflineIndicator from '@/components/pwa/OfflineIndicator';
import UpdateBanner from '@/components/pwa/UpdateBanner';
import ProtectedRouteBusiness from '@components/auth/ProtectedRouteBusiness';
import MobileBlocker from '@components/admin/MobileBlocker';

// Lazy load pages for code splitting
const Home = lazy(() => import('@pages/Home'));
const Feeds = lazy(() => import('@pages/Feeds'));
const PostDetail = lazy(() => import('@pages/PostDetail'));
const About = lazy(() => import('@pages/About'));
const ShareTarget = lazy(() => import('@pages/ShareTarget'));
const Marketplace = lazy(() => import('@pages/Marketplace'));
const BusinessProfile = lazy(() => import('@pages/BusinessProfile'));
const RegisterBusiness = lazy(() => import('@/pages/business-owner/RegisterBusiness'));
const EditBusiness = lazy(() => import('@/pages/business-owner/EditBusiness'));
const Profile = lazy(() => import('@pages/Profile'));
const CreatePost = lazy(() => import('@pages/CreatePost'));
const Search = lazy(() => import('@pages/Search'));
const UserProfile = lazy(() => import('@pages/UserProfile'));
const AuthAction = lazy(() => import('@pages/AuthAction'));

// Admin pages
const AdminDashboard = lazy(() => import('@pages/admin/AdminDashboard'));
const PostsReview = lazy(() => import('@pages/admin/PostsReview'));
const BusinessManagement = lazy(() => import('@pages/admin/BusinessManagement'));
const BusinessDetails = lazy(() => import('@pages/admin/BusinessDetails'));
const ProductsManagement = lazy(() => import('@pages/admin/ProductsManagement'));
const ServicesManagement = lazy(() => import('@pages/admin/ServicesManagement'));
const UsersManagement = lazy(() => import('@pages/admin/UsersManagement'));
const Analytics = lazy(() => import('@pages/admin/Analytics'));

//business management pages
const ManageBusiness = lazy(() => import('@/pages/business-owner/ManageBusiness'));
const ManageProducts = lazy(() => import('@/pages/business-owner/ManageProducts'));
const CreateProduct = lazy(() => import('@/pages/business-owner/CreateProduct'));
const EditProduct = lazy(() => import('@/pages/business-owner/EditProduct'));
const ManageServices = lazy(() => import('@/pages/business-owner/ManageServices'));
const CreateServicePage = lazy(() => import('@/pages/business-owner/CreateServicePage'));
const EditService = lazy(() => import('@/pages/business-owner/EditService'));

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
      {/* Scroll to top on route change */}
      <ScrollToTop />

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
          {/* Operations Routes - Require admin access and desktop only */}
          <Route
            path="/operations/*"
            element={
              <MobileBlocker>
                <ProtectedRoute requireAdmin={true}>
                  <AdminLayout>
                    <Routes>
                      <Route path="/" element={<AdminDashboard />} />
                      <Route path="/posts" element={<PostsReview />} />
                      <Route path="/businesses" element={<BusinessManagement />} />
                      <Route path="/businesses/:businessId" element={<BusinessDetails />} />
                      <Route path="/products" element={<ProductsManagement />} />
                      <Route path="/services" element={<ServicesManagement />} />
                      <Route path="/users" element={<UsersManagement />} />
                      <Route path="/analytics" element={<Analytics />} />
                    </Routes>
                  </AdminLayout>
                </ProtectedRoute>
              </MobileBlocker>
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
                  <Route path="/feeds" element={<Feeds />} />
                  <Route path="/post/:postId" element={<PostDetail />} />
                  <Route path="/share" element={<ShareTarget />} />
                  <Route path="/marketplace" element={<Marketplace />} />
                  <Route path="/business/:businessId" element={<BusinessProfile />} />
                  <Route path="/business" element={<Navigate to="/manage-business" replace />} />
                  <Route path="/business/register" element={<RegisterBusiness />} />
                  <Route path="/business/edit/:businessId" element={<EditBusiness />} />
                  <Route path="/profile" element={<Profile />} />
                  <Route path="/create-post" element={<CreatePost />} />
                  <Route path="/auth/action" element={<AuthAction />} />
                </Routes>
              </MainLayout>
            }
          />
           <Route
            path="/manage-business/*"
            element={
              <ProtectedRouteBusiness>
                <AdminLayout>
                  <Routes>
                        <Route path="/" element={ <ManageBusiness /> } />
                        <Route path="/products" element={<ManageProducts/>} />
                        <Route path="/products/add" element={<CreateProduct/>} />
                        <Route path="/products/edit" element={<EditProduct/>} />
                        <Route path="/services" element={<ManageServices/>} />
                        <Route path="/services/add" element={<CreateServicePage/>} />
                        <Route path="/services/edit" element={<EditService/>} />
                  </Routes>
                </AdminLayout>
              </ProtectedRouteBusiness>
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
      <LoginModalProvider>
        <BusinessProvider>
          <AppContent />
        </BusinessProvider>
      </LoginModalProvider>
    </AuthProvider>
  );
}

export default App;
