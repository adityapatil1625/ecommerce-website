import { useParams, Navigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { useInView } from 'react-intersection-observer';
import { getVillageBySlug } from '@data/villages';
import Breadcrumb from '@components/common/Breadcrumb';
import styles from './VillageDetail.module.scss';

const VillageDetail = () => {
  const { slug } = useParams<{ slug: string }>();
  const { t } = useTranslation();
  const [ref, inView] = useInView({
    triggerOnce: true,
    threshold: 0.1,
  });

  // Get village data
  const village = slug ? getVillageBySlug(slug) : undefined;

  // If village not found, redirect to villages page
  if (!village) {
    return <Navigate to="/villages" replace />;
  }

  return (
    <div className={styles.villageDetailPage}>
      {/* Breadcrumb */}
      <div className={styles.breadcrumbWrapper}>
        <div className={styles.container}>
          <Breadcrumb />
        </div>
      </div>

      {/* Hero Section */}
      <section className={styles.hero}>
        <div className={styles.heroContent}>
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            {village.name}
          </motion.h1>
          {village.nearestTown && (
            <motion.p
              className={styles.subtitle}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.2 }}
            >
              Near {village.nearestTown}
            </motion.p>
          )}
        </div>
      </section>

      {/* Content Section */}
      <section className={styles.content}>
        <div className={styles.container}>
          <motion.div
            ref={ref}
            initial={{ opacity: 0, y: 30 }}
            animate={inView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.6 }}
            className={styles.contentGrid}
          >
            {/* Village Details Card */}
            <div className={styles.detailsCard}>
              <h2>{t('villages.title')}</h2>
              <div className={styles.detailsList}>
                <div className={styles.detailItem}>
                  <span className={styles.detailLabel}>Village Name</span>
                  <span className={styles.detailValue}>{village.name}</span>
                </div>

                {village.gramPanchayat && (
                  <div className={styles.detailItem}>
                    <span className={styles.detailLabel}>{t('villages.details.gramPanchayat')}</span>
                    <span className={styles.detailValue}>{village.gramPanchayat}</span>
                  </div>
                )}

                {village.nearestTown && (
                  <div className={styles.detailItem}>
                    <span className={styles.detailLabel}>{t('villages.details.nearestTown')}</span>
                    <span className={styles.detailValue}>{village.nearestTown}</span>
                  </div>
                )}

                {village.population && (
                  <div className={styles.detailItem}>
                    <span className={styles.detailLabel}>{t('villages.details.population')}</span>
                    <span className={styles.detailValue}>{village.population.toLocaleString()}</span>
                  </div>
                )}

                {village.pincode && (
                  <div className={styles.detailItem}>
                    <span className={styles.detailLabel}>Pincode</span>
                    <span className={styles.detailValue}>{village.pincode}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Coming Soon Card */}
            <div className={styles.comingSoonCard}>
              <div className={styles.comingSoonIcon}>
                <svg
                  width="64"
                  height="64"
                  viewBox="0 0 24 24"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
              <h3>{t('common.comingSoon')}</h3>
              <p>{t('villages.details.comingSoonMessage')}</p>
            </div>
          </motion.div>
        </div>
      </section>
    </div>
  );
};

export default VillageDetail;
