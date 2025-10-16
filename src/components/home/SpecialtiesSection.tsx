import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { useInView } from 'react-intersection-observer';
import { Sparkles, Star, Heart } from 'lucide-react';
import styles from './SpecialtiesSection.module.scss';

const SpecialtiesSection = () => {
  const { t } = useTranslation();
  const [ref, inView] = useInView({
    triggerOnce: true,
    threshold: 0.2,
  });

  const specialties = [
    {
      id: 1,
      title: t('home.specialties.spiritualHeritage'),
      description: t('home.specialties.spiritualHeritageDesc'),
      icon: Sparkles,
      items: [
        t('home.specialties.veerabhadreshwarJatra'),
        t('home.specialties.templeArchitecture'),
        t('home.specialties.classicalMusicEvents')
      ],
    },
    {
      id: 2,
      title: t('home.specialties.culturalRichness'),
      description: t('home.specialties.culturalRichnessDesc'),
      icon: Star,
      items: [
        t('home.specialties.diverseCommunities'),
        t('home.specialties.folkTraditions'),
        t('home.specialties.localFestivals')
      ],
    },
    {
      id: 3,
      title: t('home.specialties.warmHospitality'),
      description: t('home.specialties.warmHospitalityDesc'),
      icon: Heart,
      items: [
        t('home.specialties.friendlyLocals'),
        t('home.specialties.traditionalCuisine'),
        t('home.specialties.culturalExchange')
      ],
    },
  ];

  return (
    <section className={styles.specialtiesSection} ref={ref}>
      <div className={styles.container}>
        <motion.div
          className={styles.header}
          initial={{ opacity: 0, y: 20 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6 }}
        >
          <h2 className={styles.sectionTitle}>{t('home.specialties.title')}</h2>
          <p className={styles.sectionSubtitle}>
            {t('home.specialties.subtitle')}
          </p>
        </motion.div>

        {/* Hexagon/honeycomb inspired layout */}
        <div className={styles.specialtiesContainer}>
          {specialties.map((specialty, index) => {
            const Icon = specialty.icon;

            return (
              <motion.div
                key={specialty.id}
                className={styles.specialtyHex}
                initial={{ opacity: 0, scale: 0.8 }}
                animate={inView ? { opacity: 1, scale: 1 } : {}}
                transition={{ duration: 0.6, delay: index * 0.2 }}
              >
                <div className={styles.hexContent}>
                  <div className={styles.iconWrapper}>
                    <Icon />
                  </div>
                  <h3 className={styles.specialtyTitle}>{specialty.title}</h3>
                  <p className={styles.specialtyDescription}>{specialty.description}</p>

                  <ul className={styles.itemsList}>
                    {specialty.items.map((item, idx) => (
                      <li key={idx}>{item}</li>
                    ))}
                  </ul>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default SpecialtiesSection;
