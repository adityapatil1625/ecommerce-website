import HeroSection from '@components/home/HeroSection';
import StatsSection from '@components/home/StatsSection';
import PopularPlacesSection from '@components/home/PopularPlacesSection';
import ShoppingSection from '@components/home/ShoppingSection';
import SpecialtiesSection from '@components/home/SpecialtiesSection';
import FeedsPreviewSection from '@components/home/FeedsPreviewSection';

const Home = () => {
  return (
    <>
      <HeroSection />
      <StatsSection />
      <PopularPlacesSection />
      <ShoppingSection />
      <SpecialtiesSection />
      <FeedsPreviewSection />
    </>
  );
};

export default Home;
