import type { PopularPlace } from '@/types';
import { PlaceCategory } from '@/types/enums';

export const popularPlaces: PopularPlace[] = [
  {
    id: '1',
    name: 'Shri Veerabhadreshwar Temple',
    nameKey: 'places.featuredPlaces.veerabhadreshwar.name',
    category: PlaceCategory.TEMPLE,
    description:
      'The magnificent Shri Veerabhadreshwar Temple, built by Raja Ramchandra Jadhav in 1725, features two stunning lamp pillars soaring 50 feet into the air. This ancient temple is the spiritual heart of Humnabad and hosts the famous 12-day Veerabhadreshwar Jatra Mahotsav every January 26th, attracting devotees from North Karnataka, Maharashtra, Andhra, and Telangana.',
    descriptionKey: 'places.featuredPlaces.veerabhadreshwar.description',
    featured: true,
    timings: 'Open daily, 6:00 AM - 12:00 PM, 4:00 PM - 9:00 PM',
    address: 'Temple Road, Humnabad, Karnataka',
  },
  {
    id: '2',
    name: 'Shri Manik Prabhu Devasthanam',
    nameKey: 'places.featuredPlaces.manikPrabhu.name',
    category: PlaceCategory.TEMPLE,
    description:
      'A revered spiritual destination and tourist magnet, especially during its annual festivities in December. The temple transforms with classical music performances by world-famous Indian musicians like Bhimsen Joshi and Zakir Hussain, making it a cultural landmark of the region.',
    descriptionKey: 'places.featuredPlaces.manikPrabhu.description',
    featured: true,
    timings: 'Open daily, early morning to late evening',
    address: 'Manik Prabhu Nagar, Humnabad, Karnataka',
  },
  {
    id: '3',
    name: 'Jai Bhavani Temple',
    nameKey: 'places.featuredPlaces.jaiBhavani.name',
    category: PlaceCategory.TEMPLE,
    description:
      'A prominent temple dedicated to Goddess Bhavani, attracting devotees seeking blessings and spiritual solace. The temple is known for its serene atmosphere and traditional architecture.',
    descriptionKey: 'places.featuredPlaces.jaiBhavani.description',
    featured: true,
    address: 'Bhavani Temple Road, Humnabad, Karnataka',
  },
  {
    id: '4',
    name: 'Karibasaveshwar Temple',
    category: PlaceCategory.TEMPLE,
    description:
      'An ancient temple dedicated to Lord Karibasaveshwar, representing the rich Shaivite tradition of the region. The temple features traditional Chalukyan architecture and is a center for local religious activities.',
    address: 'Old City, Humnabad, Karnataka',
  },
  {
    id: '5',
    name: 'Nageshwara Temple',
    category: PlaceCategory.TEMPLE,
    description:
      'A historic temple dedicated to Lord Shiva in his Nageshwara form. The temple is known for its peaceful environment and traditional Karnataka temple architecture.',
    address: 'Nageshwar Road, Humnabad, Karnataka',
  },
  {
    id: '6',
    name: 'Balaji Mandir',
    category: PlaceCategory.TEMPLE,
    description:
      'A popular Vaishnavaite temple dedicated to Lord Venkateshwara (Balaji). The temple attracts devotees throughout the year, especially on Thursdays and during major festivals.',
    address: 'Station Road, Humnabad, Karnataka',
  },
  {
    id: '7',
    name: 'Sai Baba Temple',
    category: PlaceCategory.TEMPLE,
    description:
      'A modern temple dedicated to Shirdi Sai Baba, reflecting the pluralistic spiritual tradition of the region. The temple is a hub for community gatherings and spiritual activities.',
    address: 'Sai Nagar, Humnabad, Karnataka',
  },
  {
    id: '8',
    name: 'Beerallingeshwar Temple',
    category: PlaceCategory.TEMPLE,
    description:
      'An ancient temple showcasing the architectural heritage of the region. The temple is an important pilgrimage site for locals and visitors alike.',
    address: 'Main Road, Humnabad, Karnataka',
  },
  {
    id: '9',
    name: 'Humnabad Fort Remains',
    nameKey: 'places.featuredPlaces.fort.name',
    category: PlaceCategory.MONUMENT,
    description:
      'Historic fort remains built by Chalukya king Jayasimha in 1040 CE. The fort stands as a testament to the city\'s rich medieval history and strategic importance. Visitors can explore the ancient fortifications and imagine the glorious past of this historic structure.',
    descriptionKey: 'places.featuredPlaces.fort.description',
    featured: true,
  },
  {
    id: '10',
    name: 'Jawahar Theatre',
    category: PlaceCategory.OTHER,
    description:
      'A popular entertainment venue in Humnabad, showcasing the latest films and providing a modern cinema experience to locals and visitors. A favorite spot for families and movie enthusiasts.',
  },
  {
    id: '11',
    name: 'Sai Theatre',
    category: PlaceCategory.OTHER,
    description:
      'Another notable entertainment venue in the city, offering cinema experiences and serving as a cultural gathering spot for the community.',
  },
  {
    id: '12',
    name: 'Main Market Street',
    category: PlaceCategory.SHOPPING,
    description:
      'The bustling heart of Humnabad\'s commercial activity, featuring a vibrant mix of shops selling traditional clothing, jewelry, household items, and local produce. Experience the authentic local shopping culture and interact with friendly merchants.',
    featured: true,
  },
  {
    id: '13',
    name: 'Gandhi Chowk',
    category: PlaceCategory.STREET,
    description:
      'A central landmark and gathering point in Humnabad, surrounded by shops, eateries, and serving as a hub for local events and celebrations. The chowk reflects the social and commercial pulse of the city.',
  },
  {
    id: '14',
    name: 'NH 50 Commercial Corridor',
    category: PlaceCategory.STREET,
    description:
      'The main commercial corridor along National Highway 50, featuring modern shops, restaurants, hotels, and service centers catering to both locals and travelers passing through Humnabad.',
  },
];

// Helper functions
export const getFeaturedPlaces = (): PopularPlace[] => {
  return popularPlaces.filter((place) => place.featured === true);
};

export const getPlacesByCategory = (category: PopularPlace['category']): PopularPlace[] => {
  return popularPlaces.filter((place) => place.category === category);
};

export const getTemples = (): PopularPlace[] => {
  return getPlacesByCategory(PlaceCategory.TEMPLE);
};

export const getShoppingPlaces = (): PopularPlace[] => {
  return getPlacesByCategory(PlaceCategory.SHOPPING);
};
