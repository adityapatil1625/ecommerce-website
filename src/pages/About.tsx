import { useTranslation } from 'react-i18next';
import ContentLayout from '@components/common/ContentLayout';
import HeroSection from '@components/home/HeroSection';
import StatsSection from '@components/home/StatsSection';
import PopularPlacesSection from '@components/home/PopularPlacesSection';
import ShoppingSection from '@components/home/ShoppingSection';
import SpecialtiesSection from '@components/home/SpecialtiesSection';

const About = () => {
  const { t } = useTranslation();

  return (
    <ContentLayout showSideNav={false}>
      <div className="space-y-8 -mx-4 md:-mx-6">
        <HeroSection />
        <div className="px-4 md:px-6 space-y-8">
          <StatsSection />
          <SpecialtiesSection />
          <PopularPlacesSection />
          <ShoppingSection />
        </div>
      </div>
    </ContentLayout>
  );
};

export default About;
