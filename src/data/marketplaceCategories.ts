import { MarketplaceCategories } from '@/types/marketplace';

export const marketplaceCategories: MarketplaceCategories = {
  products: {
    label: { en: 'Products', kn: 'ಉತ್ಪನ್ನಗಳು' },
    subcategories: [
      'Electronics',
      'Clothing & Fashion',
      'Home & Furniture',
      'Books & Stationery',
      'Sports & Fitness',
      'Toys & Games',
      'Mobile & Accessories',
      'Computers & Laptops',
      'Kitchen Appliances',
      'Other',
    ],
  },
  services: {
    label: { en: 'Services', kn: 'ಸೇವೆಗಳು' },
    subcategories: [
      'Home Repair & Maintenance',
      'Education & Tutoring',
      'Beauty & Wellness',
      'Transportation & Logistics',
      'Event Services',
      'Professional Services',
      'Photography & Videography',
      'Cleaning Services',
      'Legal & Consultancy',
      'Other',
    ],
  },
  'local-goods': {
    label: { en: 'Local Goods', kn: 'ಸ್ಥಳೀಯ ವಸ್ತುಗಳು' },
    subcategories: [
      'Fresh Produce',
      'Dairy & Eggs',
      'Handmade Crafts',
      'Plants & Seeds',
      'Traditional Items',
      'Organic Products',
      'Homemade Food',
      'Local Spices',
      'Other',
    ],
  },
  other: {
    label: { en: 'Other', kn: 'ಇತರೆ' },
    subcategories: ['Miscellaneous'],
  },
};

export const getCategoryLabel = (category: string, language: 'en' | 'kn' = 'en'): string => {
  const cat = marketplaceCategories[category as keyof typeof marketplaceCategories];
  return cat ? cat.label[language] : category;
};

export const getSubcategories = (category: string): string[] => {
  const cat = marketplaceCategories[category as keyof typeof marketplaceCategories];
  return cat ? cat.subcategories : [];
};
