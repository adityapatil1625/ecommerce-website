import { useTranslation } from 'react-i18next';
import ContentLayout from '@components/common/ContentLayout';

const Events = () => {
  const { t } = useTranslation();

  return (
    <ContentLayout>
      <div className="bg-white rounded-2xl shadow-sm p-12 text-center">
        <h1 className="text-3xl font-bold text-gray-900 mb-4">{t('events.title')}</h1>
        <p className="text-gray-600">{t('events.comingSoonMessage')}</p>
      </div>
    </ContentLayout>
  );
};

export default Events;
