import HeroSection from '@components/home/HeroSection';
import StatisticsSection from '@components/home/StatisticsSection';
import AboutSection from '@components/home/AboutSection';
import PopularPlacesCarousel from '@components/home/PopularPlacesCarousel';
import VillagesSection from '@components/home/VillagesSection';

const Home = () => {
  return (
    <>
      <HeroSection />
      <StatisticsSection />
      <AboutSection />
      <PopularPlacesCarousel />
      <VillagesSection />
    </>
  );
};

export default Home;
