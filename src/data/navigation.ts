import type { NavigationItem } from '@/types';

export const navigationItems: NavigationItem[] = [
  {
    label: 'Home',
    labelKn: 'ಮುಖಪುಟ',
    path: '/',
  },
  {
    label: 'About Humnabad',
    labelKn: 'ಹುಮನಾಬಾದ್ ಬಗ್ಗೆ',
    path: '/about',
  },
  {
    label: 'Villages',
    labelKn: 'ಗ್ರಾಮಗಳು',
    path: '/villages',
  },
  {
    label: 'Places',
    labelKn: 'ಸ್ಥಳಗಳು',
    path: '/places',
    children: [
      {
        label: 'Temples',
        labelKn: 'ದೇವಾಲಯಗಳು',
        path: '/places/temples',
      },
      {
        label: 'Shopping',
        labelKn: 'ಶಾಪಿಂಗ್',
        path: '/places/shopping',
      },
      {
        label: 'All Places',
        labelKn: 'ಎಲ್ಲಾ ಸ್ಥಳಗಳು',
        path: '/places',
      },
    ],
  },
  {
    label: 'Events',
    labelKn: 'ಘಟನೆಗಳು',
    path: '/events',
  },
  {
    label: 'News & Feeds',
    labelKn: 'ಸುದ್ದಿ ಮತ್ತು ಫೀಡ್‌ಗಳು',
    path: '/feeds',
  },
  {
    label: 'Contact Us',
    labelKn: 'ನಮ್ಮನ್ನು ಸಂಪರ್ಕಿಸಿ',
    path: '/contact',
  },
];
