import { useState, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { useInView } from 'react-intersection-observer';
import { villages } from '@data/villages';
import VillageGrid from '@components/villages/VillageGrid';
import SearchBar from '@components/villages/SearchBar';
import styles from './Villages.module.scss';

const Villages = () => {
  const { t } = useTranslation();
  const [searchQuery, setSearchQuery] = useState('');
  const [ref, inView] = useInView({
    triggerOnce: true,
    threshold: 0.1,
  });

  // Filter villages based on search query
  const filteredVillages = useMemo(() => {
    if (!searchQuery.trim()) {
      return villages;
    }

    const query = searchQuery.toLowerCase();
    return villages.filter((village) =>
      village.name.toLowerCase().includes(query) ||
      village.gramPanchayat?.toLowerCase().includes(query) ||
      village.nearestTown?.toLowerCase().includes(query)
    );
  }, [searchQuery]);

  return (
    <div className={styles.villagesPage}>
      {/* Hero Section */}
      <section className={styles.hero}>
        <div className={styles.heroContent}>
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            {t('villages.title')}
          </motion.h1>
          <motion.p
            className={styles.subtitle}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
          >
            {t('villages.subtitle', { count: villages.length })}
          </motion.p>
        </div>
      </section>

      {/* Search and Grid Section */}
      <section className={styles.content}>
        <div className={styles.container}>
          {/* Search Bar */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.3 }}
            className={styles.searchWrapper}
          >
            <SearchBar
              value={searchQuery}
              onChange={setSearchQuery}
              placeholder={t('villages.search')}
            />
            <div className={styles.resultCount}>
              {filteredVillages.length === villages.length ? (
                <span>
                  {t('common.viewAll')} {villages.length} {t('nav.villages').toLowerCase()}
                </span>
              ) : (
                <span>
                  {filteredVillages.length} {filteredVillages.length === 1 ? 'village' : 'villages'} found
                </span>
              )}
            </div>
          </motion.div>

          {/* Village Grid */}
          <motion.div
            ref={ref}
            initial={{ opacity: 0, y: 30 }}
            animate={inView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.6, delay: 0.4 }}
          >
            {filteredVillages.length > 0 ? (
              <VillageGrid villages={filteredVillages} />
            ) : (
              <div className={styles.noResults}>
                <svg
                  width="80"
                  height="80"
                  viewBox="0 0 24 24"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <circle cx="11" cy="11" r="8" stroke="currentColor" strokeWidth="2" />
                  <path d="M21 21l-4.35-4.35" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                  <path d="M11 8v6M8 11h6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                </svg>
                <h3>{t('villages.noResults')}</h3>
                <p>Try adjusting your search query</p>
              </div>
            )}
          </motion.div>
        </div>
      </section>
    </div>
  );
};

export default Villages;
