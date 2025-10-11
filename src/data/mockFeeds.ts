import { Timestamp } from 'firebase/firestore';
import type { FeedPost } from '@/types/feed';

// Mock feeds data for development/demo
export const mockFeeds: FeedPost[] = [
  {
    id: '1',
    type: 'announcement',
    category: 'announcement',
    title: 'Veerabhadreshwar Temple Festival - Jan 26th',
    content:
      'The annual 12-day Veerabhadreshwar Jatra Mahotsav will commence from January 26th. Join us for this grand celebration with classical music performances, cultural programs, and spiritual gatherings.',
    author: {
      id: 'admin1',
      name: 'Humnabad Community',
      avatar: '',
      role: 'Admin',
    },
    tags: ['festival', 'temple', 'culture'],
    location: 'Veerabhadreshwar Temple',
    createdAt: Timestamp.fromDate(new Date(Date.now() - 2 * 60 * 60 * 1000)), // 2 hours ago
    likes: 145,
    comments: 23,
    shares: 12,
    isVerified: true,
    isPinned: true,
    announcementDetails: {
      expiryDate: Timestamp.fromDate(new Date(Date.now() + 14 * 24 * 60 * 60 * 1000)), // Expires in 14 days
    },
  },
  {
    id: '2',
    type: 'event',
    category: 'event',
    title: 'Community Cleanup Drive - This Sunday',
    content:
      'Join us for a community cleanup drive this Sunday at Gandhi Chowk. Let\'s come together to keep our city clean and beautiful. All volunteers welcome!',
    author: {
      id: 'user2',
      name: 'Rajesh Kumar',
      avatar: '',
    },
    tags: ['community', 'volunteer', 'cleanup'],
    location: 'Gandhi Chowk',
    createdAt: Timestamp.fromDate(new Date(Date.now() - 5 * 60 * 60 * 1000)), // 5 hours ago
    likes: 67,
    comments: 15,
    shares: 8,
    eventDetails: {
      startDate: Timestamp.fromDate(new Date(Date.now() + 3 * 24 * 60 * 60 * 1000 + 8 * 60 * 60 * 1000)), // This Sunday 8 AM
      endDate: Timestamp.fromDate(new Date(Date.now() + 3 * 24 * 60 * 60 * 1000 + 12 * 60 * 60 * 1000)), // This Sunday 12 PM
      venue: 'Gandhi Chowk, Humnabad',
      rsvpGoing: 23,
      rsvpInterested: 45,
    },
  },
  {
    id: '3',
    type: 'image',
    category: 'post',
    content:
      'Beautiful sunset view from the Humnabad Fort today. Our heritage stands proud!',
    author: {
      id: 'user3',
      name: 'Priya Sharma',
      avatar: '',
    },
    media: [
      {
        type: 'image',
        url: 'https://images.unsplash.com/photo-1582407947304-fd86f028f716?w=800',
        alt: 'Sunset at Humnabad Fort',
      },
    ],
    tags: ['heritage', 'photography', 'sunset'],
    location: 'Humnabad Fort',
    createdAt: Timestamp.fromDate(new Date(Date.now() - 8 * 60 * 60 * 1000)), // 8 hours ago
    likes: 234,
    comments: 31,
    shares: 45,
  },
  {
    id: '4',
    type: 'text',
    category: 'post',
    content:
      'Just tried the amazing masala dosa at the new restaurant near Main Market Street. Highly recommended for breakfast! 😋',
    author: {
      id: 'user4',
      name: 'Amit Patil',
      avatar: '',
    },
    tags: ['food', 'restaurant', 'recommendation'],
    location: 'Main Market Street',
    createdAt: Timestamp.fromDate(new Date(Date.now() - 12 * 60 * 60 * 1000)), // 12 hours ago
    likes: 89,
    comments: 19,
    shares: 6,
  },
  {
    id: '5',
    type: 'announcement',
    category: 'announcement',
    title: 'New Bus Route to Hyderabad',
    content:
      'Great news for travelers! A new direct bus route from Humnabad to Hyderabad has been launched. Daily services starting from NH 50 bus stand at 6:00 AM.',
    author: {
      id: 'admin1',
      name: 'Humnabad Community',
      avatar: '',
      role: 'Admin',
    },
    tags: ['transportation', 'news', 'travel'],
    location: 'NH 50 Bus Stand',
    createdAt: Timestamp.fromDate(new Date(Date.now() - 1 * 24 * 60 * 60 * 1000)), // 1 day ago
    likes: 312,
    comments: 47,
    shares: 89,
    isVerified: true,
    announcementDetails: {
      expiryDate: Timestamp.fromDate(new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)), // Expires in 7 days
    },
  },
  {
    id: '6',
    type: 'event',
    category: 'event',
    title: 'Kannada Literature Workshop',
    content:
      'Free Kannada literature workshop for students this weekend at the community center. Learn about classical Kannada poetry and modern literature. Limited seats available!',
    author: {
      id: 'user5',
      name: 'Deepa Rao',
      avatar: '',
    },
    tags: ['education', 'kannada', 'literature', 'workshop'],
    location: 'Community Center',
    createdAt: Timestamp.fromDate(new Date(Date.now() - 2 * 24 * 60 * 60 * 1000)), // 2 days ago
    likes: 128,
    comments: 34,
    shares: 22,
    eventDetails: {
      startDate: Timestamp.fromDate(new Date(Date.now() + 5 * 24 * 60 * 60 * 1000 + 10 * 60 * 60 * 1000)), // 5 days from now, 10 AM
      endDate: Timestamp.fromDate(new Date(Date.now() + 5 * 24 * 60 * 60 * 1000 + 16 * 60 * 60 * 1000)), // 5 days from now, 4 PM
      venue: 'Community Center, Humnabad',
      rsvpGoing: 18,
      rsvpInterested: 32,
    },
  },
  {
    id: '7',
    type: 'image',
    category: 'post',
    content:
      'Local farmers market in full swing today! Fresh vegetables, fruits, and traditional items available. Support local farmers! 🌾',
    author: {
      id: 'user6',
      name: 'Santosh Naik',
      avatar: '',
    },
    media: [
      {
        type: 'image',
        url: 'https://images.unsplash.com/photo-1488459716781-31db52582fe9?w=800',
        alt: 'Local farmers market',
      },
    ],
    tags: ['market', 'local', 'farmers', 'fresh'],
    location: 'Main Market',
    createdAt: Timestamp.fromDate(new Date(Date.now() - 3 * 24 * 60 * 60 * 1000)), // 3 days ago
    likes: 176,
    comments: 28,
    shares: 15,
  },
];
