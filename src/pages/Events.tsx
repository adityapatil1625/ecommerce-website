import { useTranslation } from 'react-i18next';

const Events = () => {
  const { t } = useTranslation();

  return (
    <div style={{ padding: '2rem', textAlign: 'center' }}>
      <h1>{t('events.title')}</h1>
      <p>{t('events.comingSoonMessage')}</p>
    </div>
  );
};

export default Events;
