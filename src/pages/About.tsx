import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { Home } from 'lucide-react';
import HeroSection from '@components/home/HeroSection';
import StatsSection from '@components/home/StatsSection';
import PopularPlacesSection from '@components/home/PopularPlacesSection';
import ShoppingSection from '@components/home/ShoppingSection';
import SpecialtiesSection from '@components/home/SpecialtiesSection';

const About = () => {
  const { t } = useTranslation();

  return (
    <>
      {/* Floating Back to Home Button */}
      <Link
        to="/"
        className="hidden md:flex fixed bottom-6 right-6 z-40 items-center gap-2 px-5 py-3 bg-blue-900 text-white rounded-full shadow-lg hover:bg-blue-950 hover:shadow-xl transition-all"
      >
        <Home className="text-base" />
        <span className="font-medium">Home</span>
      </Link>
      <HeroSection />
      <StatsSection />
      <SpecialtiesSection />
      <PopularPlacesSection />
      <ShoppingSection />
    </>
  );
};

export default About;
