import { useTranslation } from 'react-i18next';

const About = () => {
  const { t } = useTranslation();

  return (
    <div style={{ padding: '2rem', textAlign: 'center' }}>
      <h1>{t('nav.about')}</h1>
      <p>{t('common.comingSoon')}</p>
    </div>
  );
};

export default About;
