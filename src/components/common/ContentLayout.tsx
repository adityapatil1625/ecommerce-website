import { ReactNode } from 'react';
import { useSearchParams } from 'react-router-dom';
import SideNav from './SideNav';
import { PostComposer } from '@components/feed/PostComposer';
import { paramToPostType } from '@/types/enums';

interface ContentLayoutProps {
  children: ReactNode;
  showSideNav?: boolean;
}

const ContentLayout = ({ children, showSideNav = true }: ContentLayoutProps) => {
  const [searchParams, setSearchParams] = useSearchParams();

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
    <div className="min-h-screen bg-gray-50">
      {/* Container matching header width */}
      <div className="max-w-[1400px] mx-auto px-4 md:px-6 pt-4 md:pt-6 pb-6 min-h-[calc(100vh-80px)]">
        {/* Layout: Three columns with justify-between (Left: SideNav, Center: Content, Right: Empty) */}
        <div className="flex items-start justify-between gap-6">
          {/* Left: Sticky Side Navigation - Hidden on mobile */}
          {showSideNav && <SideNav />}

          {/* Center: Main Content Area - Matches header search width (max-w-3xl = 768px) */}
          <div className="flex-1 w-full md:max-w-3xl">
            {children}
          </div>

          {/* Right: Empty div for symmetry and future content */}
          <div className="hidden md:block w-[116px] flex-shrink-0">
            {/* Reserved for future content (trending topics, suggestions, etc.) */}
          </div>
        </div>
      </div>

      {/* Post Composer Modal */}
      <PostComposer
        isOpen={isComposerOpen}
        onClose={handleCloseComposer}
        postType={currentPostType}
        onPostCreated={handleCloseComposer}
      />
    </div>
  );
};

export default ContentLayout;
