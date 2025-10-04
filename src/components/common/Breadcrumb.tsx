import { Link, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import styles from './Breadcrumb.module.scss';

const Breadcrumb = () => {
  const location = useLocation();
  const { t } = useTranslation();

  const pathnames = location.pathname.split('/').filter(x => x);

  if (pathnames.length === 0) {
    return null;
  }

  const getLabel = (path: string) => {
    // Map path segments to translation keys
    const labelMap: { [key: string]: string } = {
      'about': t('nav.about'),
      'villages': t('nav.villages'),
      'places': t('nav.places'),
      'temples': t('nav.temples'),
      'shopping': t('nav.shopping'),
      'events': t('nav.events'),
      'feeds': t('nav.feeds'),
      'contact': t('nav.contact'),
    };

    return labelMap[path] || path.charAt(0).toUpperCase() + path.slice(1);
  };

  return (
    <nav className={styles.breadcrumb} aria-label="Breadcrumb">
      <ol className={styles.list}>
        <li className={styles.item}>
          <Link to="/" className={styles.link}>
            {t('nav.home')}
          </Link>
        </li>

        {pathnames.map((path, index) => {
          const routeTo = `/${pathnames.slice(0, index + 1).join('/')}`;
          const isLast = index === pathnames.length - 1;

          return (
            <li key={path} className={styles.item}>
              <span className={styles.separator}>/</span>
              {isLast ? (
                <span className={styles.current}>{getLabel(path)}</span>
              ) : (
                <Link to={routeTo} className={styles.link}>
                  {getLabel(path)}
                </Link>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
};

export default Breadcrumb;
