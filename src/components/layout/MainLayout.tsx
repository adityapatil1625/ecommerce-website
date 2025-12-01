import { ReactNode } from 'react';
import { useLocation, useSearchParams } from 'react-router-dom';
import Header from './Header';
import Footer from './Footer';
import { PostComposer } from '@components/feed/PostComposer';
import { paramToPostType } from '@/types/enums';

interface MainLayoutProps {
  children: ReactNode;
}

const MainLayout = ({ children }: MainLayoutProps) => {
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();

  // Define paths where PostComposer should be available
  const allowedPaths = ['/', '/marketplace', '/profile', '/about'];

  // Get composer state from URL params
  const postTypeParam = searchParams.get('postType');
  const isComposerOpen = postTypeParam !== null;

  // Convert URL param to PostType enum
  const currentPostType = paramToPostType(postTypeParam);

  // Handle composer close
  const handleCloseComposer = () => {
    const params = new URLSearchParams(searchParams);
    params.delete('postType');
    setSearchParams(params);
  };

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      {/* Skip to main content link for accessibility */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-0 focus:left-0 focus:z-50 focus:bg-blue-900 focus:text-white focus:px-4 focus:py-2 focus:rounded-br-md"
      >
        Skip to main content
      </a>

      <Header />

      {/* Main content with proper spacing for top nav and mobile bottom nav */}
      <main
        id="main-content"
        className="flex-1 w-full pb-24 md:pb-0 pt-14 md:pt-16"
      >
        {children}
      </main>

      {/* Footer */}
      <Footer />

      {/* Post Composer Modal - Only on allowed routes */}
      {allowedPaths.includes(location.pathname) && (
        <PostComposer
          isOpen={isComposerOpen}
          onClose={handleCloseComposer}
          postType={currentPostType}
          onPostCreated={handleCloseComposer}
        />
      )}
    </div>
  );
};

export default MainLayout;
