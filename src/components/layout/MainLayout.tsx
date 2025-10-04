import { ReactNode } from 'react';
import Header from './Header';
import Footer from './Footer';
import Breadcrumb from '@components/common/Breadcrumb';
import styles from './MainLayout.module.scss';

interface MainLayoutProps {
  children: ReactNode;
}

const MainLayout = ({ children }: MainLayoutProps) => {
  return (
    <div className={styles.layout}>
      <a href="#main-content" className={styles.skipLink}>
        Skip to main content
      </a>

      <Header />

      <main id="main-content" className={styles.main}>
        <div className={styles.breadcrumbWrapper}>
          <Breadcrumb />
        </div>
        {children}
      </main>

      <Footer />
    </div>
  );
};

export default MainLayout;
