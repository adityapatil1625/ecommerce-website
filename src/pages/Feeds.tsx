import { useTranslation } from 'react-i18next';

const Feeds = () => {
  const { t } = useTranslation();

  return (
    <div style={{ padding: '2rem', textAlign: 'center' }}>
      <h1>{t('feeds.title')}</h1>
      <p>{t('feeds.comingSoonMessage')}</p>
    </div>
  );
};

export default Feeds;
