import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { useInView } from 'react-intersection-observer';
import { ShoppingBag, MapPin, Store } from 'lucide-react';
import styles from './ShoppingSection.module.scss';

const ShoppingSection = () => {
  const { t } = useTranslation();
  const [ref, inView] = useInView({
    triggerOnce: true,
    threshold: 0.2,
  });

  const shoppingAreas = [
    {
      id: 1,
      nameKey: 'places.shoppingAreas.mainMarket.name',
      descriptionKey: 'places.shoppingAreas.mainMarket.description',
      icon: ShoppingBag,
      highlightKeys: [
        'places.shoppingAreas.mainMarket.highlights.clothing',
        'places.shoppingAreas.mainMarket.highlights.jewelry',
        'places.shoppingAreas.mainMarket.highlights.produce'
      ],
    },
    {
      id: 2,
      nameKey: 'places.shoppingAreas.gandhiChowk.name',
      descriptionKey: 'places.shoppingAreas.gandhiChowk.description',
      icon: MapPin,
      highlightKeys: [
        'places.shoppingAreas.gandhiChowk.highlights.food',
        'places.shoppingAreas.gandhiChowk.highlights.handicrafts',
        'places.shoppingAreas.gandhiChowk.highlights.electronics'
      ],
    },
    {
      id: 3,
      nameKey: 'places.shoppingAreas.nh50.name',
      descriptionKey: 'places.shoppingAreas.nh50.description',
      icon: Store,
      highlightKeys: [
        'places.shoppingAreas.nh50.highlights.retail',
        'places.shoppingAreas.nh50.highlights.restaurants',
        'places.shoppingAreas.nh50.highlights.services'
      ],
    },
  ];

  return (
    <section className={styles.shoppingSection} ref={ref}>
      <div className={styles.container}>
        <motion.div
          className={styles.header}
          initial={{ opacity: 0, y: 20 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6 }}
        >
          <h2 className={styles.sectionTitle}>{t('places.shoppingAndMarkets')}</h2>
          <p className={styles.sectionSubtitle}>
            {t('places.shoppingSubtitle')}
          </p>
        </motion.div>

        {/* Diagonal grid layout - non-traditional */}
        <div className={styles.shoppingGrid}>
          {shoppingAreas.map((area, index) => {
            const Icon = area.icon;

            return (
              <motion.div
                key={area.id}
                className={styles.shoppingArea}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={inView ? { opacity: 1, scale: 1 } : {}}
                transition={{ duration: 0.6, delay: index * 0.2 }}
              >
                <div className={styles.areaIcon}>
                  <Icon />
                </div>
                <h3 className={styles.areaName}>{t(area.nameKey)}</h3>
                <p className={styles.areaDescription}>{t(area.descriptionKey)}</p>

                <div className={styles.highlights}>
                  {area.highlightKeys.map((highlightKey, idx) => (
                    <span key={idx} className={styles.highlightTag}>
                      {t(highlightKey)}
                    </span>
                  ))}
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default ShoppingSection;
