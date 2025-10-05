import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { useInView } from 'react-intersection-observer';
import { HiOutlineSparkles, HiOutlineStar, HiOutlineHeart } from 'react-icons/hi2';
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
      title: 'Spiritual Heritage',
      description: 'Ancient temples and religious festivals that attract thousands of devotees from across South India',
      icon: HiOutlineSparkles,
      items: ['Veerabhadreshwar Jatra', 'Temple Architecture', 'Classical Music Events'],
    },
    {
      id: 2,
      title: 'Cultural Richness',
      description: 'A vibrant blend of traditions, languages, and communities living in harmony',
      icon: HiOutlineStar,
      items: ['Diverse Communities', 'Folk Traditions', 'Local Festivals'],
    },
    {
      id: 3,
      title: 'Warm Hospitality',
      description: 'Known for welcoming visitors with open hearts and traditional North Karnataka hospitality',
      icon: HiOutlineHeart,
      items: ['Friendly Locals', 'Traditional Cuisine', 'Cultural Exchange'],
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
          <h2 className={styles.sectionTitle}>What Makes Humnabad Special</h2>
          <p className={styles.sectionSubtitle}>
            Discover the unique characteristics that define our city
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
