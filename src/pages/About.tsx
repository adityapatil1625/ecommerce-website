import { useTranslation } from 'react-i18next';
import HeroSection from '@components/home/HeroSection';
import StatsSection from '@components/home/StatsSection';
import PopularPlacesSection from '@components/home/PopularPlacesSection';
import ShoppingSection from '@components/home/ShoppingSection';
import SpecialtiesSection from '@components/home/SpecialtiesSection';

const About = () => {
  const { t } = useTranslation();

  return (
    <>
      <HeroSection />
      <StatsSection />
      <SpecialtiesSection />
      <PopularPlacesSection />
      <ShoppingSection />
    </>
  );
};

export default About;
