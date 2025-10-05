import { motion } from 'framer-motion';
import { useInView } from 'react-intersection-observer';
import styles from './HeritageSection.module.scss';

const HeritageSection = () => {
  const [ref, inView] = useInView({
    triggerOnce: true,
    threshold: 0.2,
  });

  const heritageFacts = [
    {
      label: 'Ancient Name',
      value: 'Jayasimha Nagar',
    },
    {
      label: 'Founded',
      value: '1040 CE',
    },
    {
      label: 'Sacred Sites',
      value: 'Multiple Temples',
    },
    {
      label: 'Historical Significance',
      value: 'Fort & Heritage',
    },
  ];

  return (
    <section className={styles.heritage} ref={ref}>
      <div className={styles.container}>
        <div className={styles.contentGrid}>
          {/* Left side - Illuminated manuscript style */}
          <motion.div
            className={styles.narrative}
            initial={{ opacity: 0, x: -50 }}
            animate={inView ? { opacity: 1, x: 0 } : {}}
            transition={{ duration: 0.8 }}
          >
            <div className={styles.illuminatedLetter}>H</div>
            <div className={styles.narrativeText}>
              <p className={styles.paragraph}>
                <span className={styles.dropCap}>umnabad</span>, once known as Jayasimha Nagar,
                stands as a testament to Karnataka's rich historical tapestry. Founded in 1040 CE
                when Jayasimha constructed the mighty fort, this ancient land has witnessed
                centuries of cultural evolution and spiritual devotion.
              </p>
              <p className={styles.paragraph}>
                The sacred Veerabhadreshwar Temple, built in 1725, represents the architectural
                brilliance and deep spiritual roots that define this region. Through the ages,
                Humnabad has preserved its heritage while embracing the changing tides of time.
              </p>
              <p className={styles.paragraph}>
                Today, as a thriving taluk encompassing 86 villages, Humnabad continues to honor
                its past while building its future. Every stone, every temple, every village tells
                a story of resilience, faith, and cultural pride.
              </p>
            </div>

            {/* Decorative manuscript border */}
            <div className={styles.manuscriptBorder} />
          </motion.div>

          {/* Right side - Heritage facts */}
          <motion.div
            className={styles.heritageBox}
            initial={{ opacity: 0, x: 50 }}
            animate={inView ? { opacity: 1, x: 0 } : {}}
            transition={{ duration: 0.8, delay: 0.2 }}
          >
            <div className={styles.boxHeader}>
              <h3 className={styles.boxTitle}>Living Legacy</h3>
              <div className={styles.headerOrnament}>
                <span className={styles.ornamentDot} />
                <span className={styles.ornamentDot} />
                <span className={styles.ornamentDot} />
              </div>
            </div>

            <div className={styles.factsList}>
              {heritageFacts.map((fact, index) => (
                <motion.div
                  key={index}
                  className={styles.factItem}
                  initial={{ opacity: 0, y: 20 }}
                  animate={inView ? { opacity: 1, y: 0 } : {}}
                  transition={{ duration: 0.6, delay: 0.4 + index * 0.1 }}
                >
                  <div className={styles.factLabel}>{fact.label}</div>
                  <div className={styles.factValue}>{fact.value}</div>
                  {index < heritageFacts.length - 1 && (
                    <div className={styles.factDivider} />
                  )}
                </motion.div>
              ))}
            </div>

            {/* Decorative pattern */}
            <div className={styles.boxPattern}>
              <div className={styles.patternDiamond} />
              <div className={styles.patternDiamond} />
              <div className={styles.patternDiamond} />
            </div>
          </motion.div>
        </div>

        {/* Section title with decorative underline */}
        <motion.div
          className={styles.sectionTitle}
          initial={{ opacity: 0, y: 30 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.8, delay: 0.6 }}
        >
          <h2>Heritage Preserved Through Ages</h2>
          <div className={styles.pillarUnderline}>
            <div className={styles.pillarBase} />
            <div className={styles.pillarCapital} />
            <div className={styles.pillarBase} />
          </div>
        </motion.div>
      </div>
    </section>
  );
};

export default HeritageSection;
