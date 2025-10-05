import { Link, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { HiOutlineChevronRight, HiOutlineHome } from 'react-icons/hi2';
import styles from './Breadcrumb.module.scss';

const Breadcrumb = () => {
  const location = useLocation();
  const { t } = useTranslation();

  const pathnames = location.pathname.split('/').filter(x => x);

  if (pathnames.length === 0) {
    return null;
  }

  const getLabel = (path: string, index: number) => {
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

    // If it's in the label map, use that
    if (labelMap[path]) {
      return labelMap[path];
    }

    // Otherwise, format the path (decode URL and capitalize)
    const decodedPath = decodeURIComponent(path);
    return decodedPath.split('-').map(word =>
      word.charAt(0).toUpperCase() + word.slice(1)
    ).join(' ');
  };

  return (
    <nav className={styles.breadcrumb} aria-label="Breadcrumb">
      <ol className={styles.list}>
        <li className={styles.item}>
          <Link to="/" className={styles.link} aria-label={t('nav.home')}>
            <HiOutlineHome className={styles.homeIcon} />
            <span>{t('nav.home')}</span>
          </Link>
        </li>

        {pathnames.map((path, index) => {
          const routeTo = `/${pathnames.slice(0, index + 1).join('/')}`;
          const isLast = index === pathnames.length - 1;
          const uniqueKey = `${routeTo}-${index}`;

          return (
            <li key={uniqueKey} className={styles.item}>
              <HiOutlineChevronRight className={styles.separator} />
              {isLast ? (
                <span className={styles.current}>{getLabel(path, index)}</span>
              ) : (
                <Link to={routeTo} className={styles.link}>
                  {getLabel(path, index)}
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
