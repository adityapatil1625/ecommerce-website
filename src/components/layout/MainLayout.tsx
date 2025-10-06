import { ReactNode } from 'react';
import Header from './Header';
import Footer from './Footer';

interface MainLayoutProps {
  children: ReactNode;
}

const MainLayout = ({ children }: MainLayoutProps) => {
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

      {/* Main content with proper spacing for sidebar and mobile nav */}
      <main
        id="main-content"
        className="flex-1 w-full pb-20 md:pb-0 md:py-6 lg:py-8"
      >
        <div className="md:ml-64 lg:ml-72">
          {children}
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default MainLayout;
