import React, { useState, useEffect, useRef } from 'react';
import { Search, MapPin, ChevronRight, ChevronLeft, Loader2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import toast from 'react-hot-toast';
import { searchVillages } from '@/utils/villageData';
import { popularPlaces, getTemples } from '@/data/popularPlaces';
import type { VillageLocation } from '@/types';
import { PlaceCategory } from '@/types/enums';

interface LocationSelectorProps {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (location: string) => void;
}

export const LocationSelector: React.FC<LocationSelectorProps> = ({
  isOpen,
  onClose,
  onSelect,
}) => {
  const { t } = useTranslation();
  const [searchQuery, setSearchQuery] = useState('');
  const [filteredVillages, setFilteredVillages] = useState<VillageLocation[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [isGettingLocation, setIsGettingLocation] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Filter villages based on search query
  useEffect(() => {
    let isMounted = true;

    const performSearch = async () => {
      if (searchQuery.trim()) {
        setIsSearching(true);
        try {
          const results = await searchVillages(searchQuery);
          if (isMounted) {
            setFilteredVillages(results);
          }
        } catch (error) {
          console.error('Error searching villages:', error);
          if (isMounted) {
            setFilteredVillages([]);
          }
        } finally {
          if (isMounted) {
            setIsSearching(false);
          }
        }
      } else {
        setFilteredVillages([]);
        setIsSearching(false);
      }
    };

    performSearch();

    return () => {
      isMounted = false;
    };
  }, [searchQuery]);

  // Focus search input when opened
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => {
        searchInputRef.current?.focus();
      }, 100);
    } else {
      setSearchQuery('');
      setFilteredVillages([]);
    }
  }, [isOpen]);

  // Handle keyboard events
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const handleLocationSelect = (location: string) => {
    onSelect(location);
    onClose();
  };

  const getCurrentLocation = () => {
    if (!navigator.geolocation) {
      toast.error(t('location.notSupported') || 'Geolocation is not supported by your browser');
      return;
    }

    setIsGettingLocation(true);

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;

        try {
          // Use Nominatim reverse geocoding API
          const response = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&addressdetails=1`,
            {
              headers: {
                'Accept-Language': 'en',
              },
            }
          );

          if (response.ok) {
            const data = await response.json();
            // Extract village/town/city name from the response
            const locationName =
              data.address?.village ||
              data.address?.town ||
              data.address?.city ||
              data.address?.suburb ||
              data.address?.hamlet ||
              data.name ||
              `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`;

            setIsGettingLocation(false);
            handleLocationSelect(locationName);
            toast.success(t('location.locationDetected') || 'Location detected successfully');
          } else {
            throw new Error('Reverse geocoding failed');
          }
        } catch (error) {
          console.error('Reverse geocoding error:', error);
          // Fallback to coordinates if reverse geocoding fails
          setIsGettingLocation(false);
          const fallbackLocation = `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`;
          handleLocationSelect(fallbackLocation);
          toast.success(t('location.locationDetected') || 'Location detected successfully');
        }
      },
      (error) => {
        setIsGettingLocation(false);
        if (error.code === error.PERMISSION_DENIED) {
          toast.error(t('location.permissionDenied') || 'Location permission denied. Please enable location access in your browser settings.');
        } else if (error.code === error.POSITION_UNAVAILABLE) {
          toast.error(t('location.unavailable') || 'Location information is unavailable');
        } else if (error.code === error.TIMEOUT) {
          toast.error(t('location.timeout') || 'Location request timed out');
        } else {
          toast.error(t('location.error') || 'Unable to get your location');
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0
      }
    );
  };

  const temples = getTemples();
  const parks = popularPlaces.filter(p => p.category === PlaceCategory.PARK);
  const restaurants = popularPlaces.filter(p => p.category === PlaceCategory.OTHER && (p.name.toLowerCase().includes('restaurant') || p.name.toLowerCase().includes('hotel')));
  const monuments = popularPlaces.filter(p => p.category === PlaceCategory.MONUMENT);

  if (!isOpen) return null;

  return (
    <>
      {/* Header */}
      <div className="flex items-center gap-3 p-2 border-b">
        <button
          onClick={onClose}
          className="p-1.5 hover:bg-gray-100 rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-primary/30"
          aria-label={t('common.back') || 'Back'}
        >
          <ChevronLeft className="h-6 w-6 text-gray-600" />
        </button>
        <h2 id="location-selector-title" className="text-lg font-semibold text-gray-900 flex-1">
          {t('composer.selectLocation') || 'Add Location'}
        </h2>
      </div>

      {/* Search Bar */}
      <div className="flex-shrink-0 px-3 py-2">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
          <input
            ref={searchInputRef}
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t('composer.searchLocation') || 'Search for places'}
            className="w-full pl-10 pr-12 py-2.5 bg-gray-100 border-0 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:bg-white transition-all"
          />
          <button
            onClick={getCurrentLocation}
            disabled={isGettingLocation}
            className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 hover:bg-gray-200 rounded-full transition-colors disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-primary/30"
            aria-label={t('location.useCurrentLocation') || 'Use current location'}
            title={t('location.useCurrentLocation') || 'Use current location'}
          >
            {isGettingLocation ? (
              <Loader2 className="h-5 w-5 text-primary animate-spin" />
            ) : (
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                {/* Outer ring */}
                <circle cx="12" cy="12" r="10" stroke="#6B7280" strokeWidth="2" fill="none" />

                {/* Crosshair lines */}
                <line x1="12" y1="2" x2="12" y2="5" stroke="#6B7280" strokeWidth="2" strokeLinecap="round" />
                <line x1="22" y1="12" x2="19" y2="12" stroke="#6B7280" strokeWidth="2" strokeLinecap="round" />
                <line x1="12" y1="22" x2="12" y2="19" stroke="#6B7280" strokeWidth="2" strokeLinecap="round" />
                <line x1="2" y1="12" x2="5" y2="12" stroke="#6B7280" strokeWidth="2" strokeLinecap="round" />

                {/* Middle fill ring */}
                <circle cx="12" cy="12" r="6" fill="#6B7280" fillOpacity="0.2" />

                {/* Center pulsing dot */}
                <circle cx="12" cy="12" r="3" fill="#6B7280">
                  <animate attributeName="r" values="3;4;3" dur="1.5s" repeatCount="indefinite" />
                </circle>
              </svg>

            )}
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto">
        {/* Search Results - Only show when searching */}
        {searchQuery.trim() && (
          <div className="px-3">
            {isSearching ? (
              <div className="px-4 py-12 text-center">
                <Loader2 className="h-8 w-8 text-primary animate-spin mx-auto mb-3" />
                <p className="text-sm text-gray-500">
                  {t('composer.searchingVillages') || 'Searching villages...'}
                </p>
              </div>
            ) : filteredVillages.length > 0 ? (
              <div className="space-y-1">
                {filteredVillages.map((village, index) => (
                  <button
                    key={`${village.locCode}-${index}`}
                    onClick={() => handleLocationSelect(village.name)}
                    className="w-full flex items-center justify-between px-3 py-3 hover:bg-gray-50 active:bg-gray-100 transition-colors rounded-lg"
                  >
                    <div className="flex items-center gap-3 flex-1 min-w-0">
                      <div className="p-2 bg-blue-50 rounded-full flex-shrink-0">
                        <MapPin className="h-4 w-4 text-blue-600" />
                      </div>
                      <div className="text-left flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-900 truncate">{village.name}</p>
                        <p className="text-xs text-gray-500 mt-0.5 truncate">
                          {village.taluk}, {village.district}
                        </p>
                      </div>
                    </div>
                    <ChevronRight className="h-4 w-4 text-gray-400 flex-shrink-0" />
                  </button>
                ))}
              </div>
            ) : (
              <div className="px-4 py-12 text-center">
                <MapPin className="h-12 w-12 text-gray-300 mx-auto mb-3" />
                <p className="text-sm font-medium text-gray-600">
                  {t('composer.noVillagesFound') || 'No villages found'}
                </p>
                <p className="text-xs text-gray-400 mt-1">
                  {t('composer.tryDifferentSearch') || 'Try searching for a different village'}
                </p>
              </div>
            )}
          </div>
        )}

        {/* Suggested Section - Only show when not searching */}
        {!searchQuery.trim() && (
          <div className="px-3 pb-40 md:pb-20">
            {/* Suggested Heading */}
            <div className="py-3 sticky top-0 bg-white z-10">
              <h3 className="text-sm font-semibold text-gray-700">
                {t('composer.suggested') || 'Suggested'}
              </h3>
            </div>

            {/* All Popular Locations - No Category Subheadings */}
            <div className="space-y-1">
              {/* All Temples */}
              {temples.map((temple) => (
                <button
                  key={temple.id}
                  onClick={() => handleLocationSelect(temple.name)}
                  className="w-full flex items-center justify-between px-3 py-3 hover:bg-gray-50 active:bg-gray-100 transition-colors rounded-lg"
                >
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    <div className="p-2 bg-orange-50 rounded-full flex-shrink-0">
                      <MapPin className="h-4 w-4 text-orange-600" />
                    </div>
                    <div className="text-left flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900">{temple.name}</p>
                      <p className="text-xs text-gray-500 mt-0.5 truncate">
                        {temple.address || 'Humnabad, Karnataka'}
                      </p>
                    </div>
                  </div>
                  <ChevronRight className="h-4 w-4 text-gray-400 flex-shrink-0" />
                </button>
              ))}

              {/* All Restaurants */}
              {restaurants.map((restaurant) => (
                <button
                  key={restaurant.id}
                  onClick={() => handleLocationSelect(restaurant.name)}
                  className="w-full flex items-center justify-between px-3 py-3 hover:bg-gray-50 active:bg-gray-100 transition-colors rounded-lg"
                >
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    <div className="p-2 bg-red-50 rounded-full flex-shrink-0">
                      <MapPin className="h-4 w-4 text-red-600" />
                    </div>
                    <div className="text-left flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900">{restaurant.name}</p>
                      <p className="text-xs text-gray-500 mt-0.5 truncate">
                        {restaurant.address || 'Humnabad, Karnataka'}
                      </p>
                    </div>
                  </div>
                  <ChevronRight className="h-4 w-4 text-gray-400 flex-shrink-0" />
                </button>
              ))}

              {/* All Parks */}
              {parks.map((park) => (
                <button
                  key={park.id}
                  onClick={() => handleLocationSelect(park.name)}
                  className="w-full flex items-center justify-between px-3 py-3 hover:bg-gray-50 active:bg-gray-100 transition-colors rounded-lg"
                >
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    <div className="p-2 bg-green-50 rounded-full flex-shrink-0">
                      <MapPin className="h-4 w-4 text-green-600" />
                    </div>
                    <div className="text-left flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900">{park.name}</p>
                      <p className="text-xs text-gray-500 mt-0.5 truncate">
                        {park.address || 'Humnabad, Karnataka'}
                      </p>
                    </div>
                  </div>
                  <ChevronRight className="h-4 w-4 text-gray-400 flex-shrink-0" />
                </button>
              ))}

              {/* All Monuments */}
              {monuments.map((monument) => (
                <button
                  key={monument.id}
                  onClick={() => handleLocationSelect(monument.name)}
                  className="w-full flex items-center justify-between px-3 py-3 hover:bg-gray-50 active:bg-gray-100 transition-colors rounded-lg"
                >
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    <div className="p-2 bg-purple-50 rounded-full flex-shrink-0">
                      <MapPin className="h-4 w-4 text-purple-600" />
                    </div>
                    <div className="text-left flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900">{monument.name}</p>
                      <p className="text-xs text-gray-500 mt-0.5 truncate">
                        {monument.address || 'Humnabad, Karnataka'}
                      </p>
                    </div>
                  </div>
                  <ChevronRight className="h-4 w-4 text-gray-400 flex-shrink-0" />
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </>
  );
};
