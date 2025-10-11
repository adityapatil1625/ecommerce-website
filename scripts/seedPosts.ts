/**
 * Seed Script for Humnabad Posts Collection
 * Creates 50 realistic sample posts with balanced distribution of posts, events, and announcements
 *
 * Run with: npx tsx scripts/seedPosts.ts
 */

import { initializeApp } from 'firebase/app';
import { getFirestore, collection, doc, setDoc, Timestamp } from 'firebase/firestore';

// Firebase configuration - will use environment variables
const firebaseConfig = {
  apiKey: process.env.VITE_FIREBASE_API_KEY,
  authDomain: process.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: process.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.VITE_FIREBASE_APP_ID,
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

// Sample user profiles for realistic data
const sampleUsers = [
  { id: 'user1', name: 'Rajesh Kumar', village: 'Humnabad Rural', photo: 'https://i.pravatar.cc/150?img=12', isOfficial: false },
  { id: 'user2', name: 'Priya Sharma', village: 'Dakulgi', photo: 'https://i.pravatar.cc/150?img=5', isOfficial: false },
  { id: 'user3', name: 'Mohammed Ali', village: 'Jalasangi', photo: 'https://i.pravatar.cc/150?img=33', isOfficial: false },
  { id: 'user4', name: 'Anita Desai', village: 'Itga', photo: 'https://i.pravatar.cc/150?img=9', isOfficial: false },
  { id: 'user5', name: 'Suresh Patil', village: 'Madargaon', photo: 'https://i.pravatar.cc/150?img=15', isOfficial: false },
  { id: 'admin1', name: 'Humnabad Admin', village: 'Humnabad Rural', photo: 'https://i.pravatar.cc/150?img=68', isOfficial: true },
  { id: 'user6', name: 'Lakshmi Reddy', village: 'Sedol', photo: 'https://i.pravatar.cc/150?img=10', isOfficial: false },
  { id: 'user7', name: 'Amit Verma', village: 'Sitalgera', photo: 'https://i.pravatar.cc/150?img=13', isOfficial: false },
  { id: 'user8', name: 'Geeta Bai', village: 'Udbal', photo: 'https://i.pravatar.cc/150?img=23', isOfficial: false },
  { id: 'user9', name: 'Prakash Naik', village: 'Warwatti', photo: 'https://i.pravatar.cc/150?img=14', isOfficial: false },
  { id: 'user10', name: 'Sunita Devi', village: 'Rampur', photo: 'https://i.pravatar.cc/150?img=24', isOfficial: false },
];

// Realistic sample posts data for Humnabad region
const samplePosts = [
  // GENERAL POSTS (35 posts - 70%)
  {
    type: 'post',
    authorIndex: 0,
    title: null,
    content: 'Beautiful sunrise at Dakulgi lake this morning. Nature at its best! 🌅',
    media: [
      'https://images.unsplash.com/photo-1470252649378-9c29740c9fa8?w=800',
      'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=800'
    ],
    tags: ['nature', 'sunrise', 'dakulgi', 'lake'],
    location: 'Dakulgi Lake',
    language: 'en',
  },
  {
    type: 'post',
    authorIndex: 1,
    title: null,
    content: 'ಹುಮನಾಬಾದ ಮಾರುಕಟ್ಟೆಯಲ್ಲಿ ತಾಜಾ ತರಕಾರಿಗಳು ಲಭ್ಯವಿವೆ. ಬೆಳಿಗ್ಗೆ 6 ಗಂಟೆಯಿಂದ 10 ಗಂಟೆಯವರೆಗೆ ಬನ್ನಿ!',
    media: [
      'https://images.unsplash.com/photo-1488459716781-31db52582fe9?w=800',
      'https://images.unsplash.com/photo-1608686207856-001b95cf60ca?w=800',
      'https://images.unsplash.com/photo-1597362925123-77861d3fbac7?w=800'
    ],
    tags: ['market', 'vegetables', 'humnabad', 'fresh'],
    location: 'Humnabad Market',
    language: 'kn',
  },
  {
    type: 'post',
    authorIndex: 2,
    title: null,
    content: 'Looking for reliable carpenter in Jalasangi area. Need furniture work done. Contact: 9876543210',
    media: [],
    tags: ['carpenter', 'jalasangi', 'furniture', 'services'],
    location: 'Jalasangi',
    language: 'en',
  },
  {
    type: 'post',
    authorIndex: 3,
    title: null,
    content: 'Congratulations to Itga Government School students for winning district level sports competition! 🏆',
    media: [
      'https://images.unsplash.com/photo-1517649763962-0c623066013b?w=800',
      'https://images.unsplash.com/photo-1461896836934-ffe607ba8211?w=800'
    ],
    tags: ['sports', 'school', 'itga', 'achievement'],
    location: 'Itga Government School',
    language: 'en',
  },
  {
    type: 'post',
    authorIndex: 4,
    title: null,
    content: 'Heavy rain expected in Humnabad taluk for next 3 days. Farmers please take necessary precautions.',
    media: [
      'https://images.unsplash.com/photo-1519692933481-e162a57d6721?w=800'
    ],
    tags: ['weather', 'rain', 'farming', 'alert'],
    location: 'Humnabad',
    language: 'en',
  },
  {
    type: 'post',
    authorIndex: 6,
    title: null,
    content: 'ಸೇದೋಳ ಗ್ರಾಮದಲ್ಲಿ ಹೊಸ ಬಸ್ ಸೇವೆ ಪ್ರಾರಂಭವಾಗಿದೆ. ಬಿಹಾರ ಬಳಕೆದಾರರಿಗೆ ಒಳ್ಳೆಯ ಸುದ್ದಿ!',
    media: [
      'https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?w=800'
    ],
    tags: ['transport', 'bus', 'sedol', 'news'],
    location: 'Sedol',
    language: 'kn',
  },
  {
    type: 'post',
    authorIndex: 7,
    title: null,
    content: 'Local artist from Sitalgera showcasing traditional art at district exhibition. Proud moment for our village! 🎨',
    media: [
      'https://images.unsplash.com/photo-1513364776144-60967b0f800f?w=800',
      'https://images.unsplash.com/photo-1582201957555-a08af0ae1c85?w=800',
      'https://images.unsplash.com/photo-1579783902614-a3fb3927b6a5?w=800'
    ],
    tags: ['art', 'culture', 'sitalgera', 'exhibition'],
    location: 'District Exhibition Center',
    language: 'en',
  },
  {
    type: 'post',
    authorIndex: 8,
    title: null,
    content: 'Udbal Primary Health Center now has 24/7 emergency services. Great initiative by the government.',
    media: [
      'https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?w=800'
    ],
    tags: ['health', 'phc', 'udbal', 'emergency'],
    location: 'Udbal PHC',
    language: 'en',
  },
  {
    type: 'post',
    authorIndex: 9,
    title: null,
    content: 'ವಾರವಟ್ಟಿ ಗ್ರಾಮ ಪಂಚಾಯತ್ ಹೊಸ ರಸ್ತೆ ಕಾಮಗಾರಿ ಪ್ರಾರಂಭಿಸಿದೆ. ಎರಡು ತಿಂಗಳಲ್ಲಿ ಪೂರ್ಣಗೊಳ್ಳುವ ನಿರೀಕ್ಷೆ.',
    media: [
      'https://images.unsplash.com/photo-1581094271901-8022df4466f9?w=800'
    ],
    tags: ['infrastructure', 'road', 'warwatti', 'development'],
    location: 'Warwatti',
    language: 'kn',
  },
  {
    type: 'post',
    authorIndex: 0,
    title: null,
    content: 'Anyone interested in joining cricket coaching camp for kids? Contact Dakulgi Sports Club.',
    media: [],
    tags: ['cricket', 'coaching', 'dakulgi', 'sports'],
    location: 'Dakulgi Sports Club',
    language: 'en',
  },
  {
    type: 'post',
    authorIndex: 1,
    title: null,
    content: 'Free computer training classes for youth starting next week at Community Center. Registration open!',
    media: [
      'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=800'
    ],
    tags: ['education', 'computer', 'training', 'youth'],
    location: 'Humnabad Community Center',
    language: 'en',
  },
  {
    type: 'post',
    authorIndex: 2,
    title: null,
    content: 'Jalasangi Farmers Cooperative Society selling organic fertilizers at subsidized rates. Visit the office today.',
    media: [
      'https://images.unsplash.com/photo-1625246333195-78d9c38ad449?w=800'
    ],
    tags: ['farming', 'organic', 'jalasangi', 'cooperative'],
    location: 'Jalasangi',
    language: 'en',
  },
  {
    type: 'post',
    authorIndex: 3,
    title: null,
    content: 'ಇಟ್ಗಾ ಗ್ರಾಮದಲ್ಲಿ ಯೋಗ ತರಗತಿಗಳು ಪ್ರಾರಂಭವಾಗಿವೆ. ಪ್ರತಿ ದಿನ ಬೆಳಿಗ್ಗೆ 6 ಗಂಟೆಗೆ. ಎಲ್ಲರಿಗೂ ಸ್ವಾಗತ!',
    media: [
      'https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?w=800'
    ],
    tags: ['yoga', 'health', 'itga', 'wellness'],
    location: 'Itga Community Hall',
    language: 'kn',
  },
  {
    type: 'post',
    authorIndex: 4,
    title: null,
    content: 'Lost: Black and white dog near Madargaon bus stand. If found, please call 9876543211. Reward available.',
    media: [
      'https://images.unsplash.com/photo-1587300003388-59208cc962cb?w=800'
    ],
    tags: ['lost', 'dog', 'madargaon', 'help'],
    location: 'Madargaon',
    language: 'en',
  },
  {
    type: 'post',
    authorIndex: 6,
    title: null,
    content: 'Sedol village library now open on Sundays too! More books added to the collection. Come and read! 📚',
    media: [
      'https://images.unsplash.com/photo-1507842217343-583bb7270b66?w=800'
    ],
    tags: ['library', 'books', 'sedol', 'education'],
    location: 'Sedol Village Library',
    language: 'en',
  },
  {
    type: 'post',
    authorIndex: 7,
    title: null,
    content: 'Sitalgera dairy farmers getting better prices this season. Good news for the community!',
    media: [
      'https://images.unsplash.com/photo-1628088062854-d1870b4553da?w=800',
      'https://images.unsplash.com/photo-1516467508483-a7212febe31a?w=800'
    ],
    tags: ['dairy', 'farming', 'sitalgera', 'economy'],
    location: 'Sitalgera',
    language: 'en',
  },
  {
    type: 'post',
    authorIndex: 8,
    title: null,
    content: 'ಉದ್ಬಲ್ ಹಳ್ಳಿಯಲ್ಲಿ ಮಹಿಳಾ ಸ್ವಯಂ ಸಹಾಯ ಗುಂಪು ಉತ್ತಮ ಕೆಲಸ ಮಾಡುತ್ತಿದೆ. ಹೊಸ ಸದಸ್ಯರು ಸೇರಬಹುದು.',
    media: [],
    tags: ['women', 'selfhelp', 'udbal', 'empowerment'],
    location: 'Udbal',
    language: 'kn',
  },
  {
    type: 'post',
    authorIndex: 9,
    title: null,
    content: 'Warwatti village won the cleanest village award in the taluk! Congratulations to all residents! 🏆',
    media: [
      'https://images.unsplash.com/photo-1532996122724-e3c354a0b15b?w=800',
      'https://images.unsplash.com/photo-1618477388954-7852f32655ec?w=800'
    ],
    tags: ['award', 'cleanliness', 'warwatti', 'achievement'],
    location: 'Warwatti',
    language: 'en',
  },
  {
    type: 'post',
    authorIndex: 10,
    title: null,
    content: 'Rampur school needs volunteers for teaching evening classes. If interested, contact principal.',
    media: [],
    tags: ['education', 'volunteer', 'rampur', 'school'],
    location: 'Rampur Government School',
    language: 'en',
  },
  {
    type: 'post',
    authorIndex: 0,
    title: null,
    content: 'ದಕುಲಗಿ ತರಕಾರಿ ಮಾರುಕಟ್ಟೆಯಲ್ಲಿ ಈಗ ಸಾವಯವ ತರಕಾರಿಗಳು ಲಭ್ಯವಿದೆ. ಆರೋಗ್ಯಕರ ಆಯ್ಕೆ!',
    media: [
      'https://images.unsplash.com/photo-1540420773420-3366772f4999?w=800'
    ],
    tags: ['organic', 'vegetables', 'dakulgi', 'healthy'],
    location: 'Dakulgi',
    language: 'kn',
  },
  {
    type: 'post',
    authorIndex: 1,
    title: null,
    content: 'New mobile tower installed in our area. Finally better network connectivity! 📱',
    media: [
      'https://images.unsplash.com/photo-1556139943-4bdca53adf1e?w=800'
    ],
    tags: ['technology', 'network', 'connectivity', 'infrastructure'],
    location: 'Humnabad Rural',
    language: 'en',
  },
  {
    type: 'post',
    authorIndex: 2,
    title: null,
    content: 'Jalasangi temple annual cleaning drive this weekend. Volunteers needed. Join us!',
    media: [
      'https://images.unsplash.com/photo-1582510003544-4d00b7f74220?w=800'
    ],
    tags: ['temple', 'cleaning', 'jalasangi', 'volunteer'],
    location: 'Jalasangi Temple',
    language: 'en',
  },
  {
    type: 'post',
    authorIndex: 3,
    title: null,
    content: 'Itga farmers adopting drip irrigation. Water conservation initiative showing great results.',
    media: [
      'https://images.unsplash.com/photo-1560493676-04071c5f467b?w=800',
      'https://images.unsplash.com/photo-1464226184884-fa280b87c399?w=800'
    ],
    tags: ['farming', 'irrigation', 'itga', 'conservation'],
    location: 'Itga',
    language: 'en',
  },
  {
    type: 'post',
    authorIndex: 4,
    title: null,
    content: 'ಮಾದರಗಾವ್ ಗ್ರಾಮ ಪಂಚಾಯತ್ ಕಛೇರಿಯಲ್ಲಿ ಜನ್ಮ ಮತ್ತು ಮರಣ ಪ್ರಮಾಣಪತ್ರಗಳಿಗೆ ಆನ್‌ಲೈನ್ ಅರ್ಜಿ ಸೌಲಭ್ಯ ಪ್ರಾರಂಭ.',
    media: [],
    tags: ['panchayat', 'online', 'madargaon', 'services'],
    location: 'Madargaon Panchayat Office',
    language: 'kn',
  },
  {
    type: 'post',
    authorIndex: 6,
    title: null,
    content: 'Sedol village sports ground renovation completed. Now open for all sports activities!',
    media: [
      'https://images.unsplash.com/photo-1574629810360-7efbbe195018?w=800'
    ],
    tags: ['sports', 'infrastructure', 'sedol', 'community'],
    location: 'Sedol Sports Ground',
    language: 'en',
  },
  {
    type: 'post',
    authorIndex: 7,
    title: null,
    content: 'Sitalgera Women`s Group selling handmade items at weekly market. Support local artisans!',
    media: [
      'https://images.unsplash.com/photo-1610631954865-e9e5ae6e8e47?w=800',
      'https://images.unsplash.com/photo-1584308972272-9e4e7685e80f?w=800'
    ],
    tags: ['handicraft', 'women', 'sitalgera', 'market'],
    location: 'Weekly Market, Sitalgera',
    language: 'en',
  },
  {
    type: 'post',
    authorIndex: 8,
    title: null,
    content: 'Udbal Government Hospital announces free health checkup camp next month. More details soon.',
    media: [],
    tags: ['health', 'camp', 'udbal', 'medical'],
    location: 'Udbal',
    language: 'en',
  },
  {
    type: 'post',
    authorIndex: 9,
    title: null,
    content: 'ವಾರವಟ್ಟಿ ಹಳ್ಳಿಯಲ್ಲಿ ಸೌರ ದೀಪಗಳು ಅಳವಡಿಸಲಾಗಿದೆ. ಇದೀಗ ರಾತ್ರಿಯೂ ಬೆಳಕು!',
    media: [
      'https://images.unsplash.com/photo-1509391111737-c7c8c41661ea?w=800'
    ],
    tags: ['solar', 'lights', 'warwatti', 'infrastructure'],
    location: 'Warwatti',
    language: 'kn',
  },
  {
    type: 'post',
    authorIndex: 10,
    title: null,
    content: 'Rampur youth group organizing blood donation camp. Save lives, donate blood! 🩸',
    media: [
      'https://images.unsplash.com/photo-1615461065929-4f8ffed6ca40?w=800'
    ],
    tags: ['blood', 'donation', 'rampur', 'health'],
    location: 'Rampur Community Center',
    language: 'en',
  },
  {
    type: 'post',
    authorIndex: 0,
    title: null,
    content: 'Beautiful peacock spotted near Dakulgi forest area. Wildlife thriving in our region! 🦚',
    media: [
      'https://images.unsplash.com/photo-1559827260-dc66d52bef19?w=800',
      'https://images.unsplash.com/photo-1583864697784-a0efc8379f70?w=800'
    ],
    tags: ['wildlife', 'peacock', 'dakulgi', 'nature'],
    location: 'Dakulgi',
    language: 'en',
  },
  {
    type: 'post',
    authorIndex: 1,
    title: null,
    content: 'Humnabad taluk office now accepts online applications for various certificates. Digital India!',
    media: [],
    tags: ['digitalization', 'online', 'humnabad', 'government'],
    location: 'Humnabad Taluk Office',
    language: 'en',
  },
  {
    type: 'post',
    authorIndex: 2,
    title: null,
    content: 'ಜಲಸಂಗಿ ಪ್ರಾಥಮಿಕ ಶಾಲೆ ವಿದ್ಯಾರ್ಥಿಗಳು ವೃಕ್ಷ ನೆಡುವ ಅಭಿಯಾನ ನಡೆಸಿದರು. ಪರಿಸರಕ್ಕೆ ಕೊಡುಗೆ!',
    media: [
      'https://images.unsplash.com/photo-1466692476868-aef1dfb1e735?w=800'
    ],
    tags: ['environment', 'trees', 'jalasangi', 'school'],
    location: 'Jalasangi',
    language: 'kn',
  },
  {
    type: 'post',
    authorIndex: 3,
    title: null,
    content: 'Itga village elder celebrates 100th birthday! Whole village came together to celebrate.',
    media: [
      'https://images.unsplash.com/photo-1530103862676-de8c9debad1d?w=800'
    ],
    tags: ['celebration', 'birthday', 'itga', 'community'],
    location: 'Itga',
    language: 'en',
  },
  {
    type: 'post',
    authorIndex: 4,
    title: null,
    content: 'Madargaon Bus Stand timings updated. New buses to Bidar added. Check the notice board!',
    media: [],
    tags: ['transport', 'bus', 'madargaon', 'update'],
    location: 'Madargaon Bus Stand',
    language: 'en',
  },
  {
    type: 'post',
    authorIndex: 6,
    title: null,
    content: 'ಸೇದೋಳ ಗ್ರಾಮದ ಹೊಸ ಅಂಗನವಾಡಿ ಕೇಂದ್ರ ಉದ್ಘಾಟನೆ. ಮಕ್ಕಳಿಗೆ ಉತ್ತಮ ಸೌಲಭ್ಯ!',
    media: [
      'https://images.unsplash.com/photo-1587654780291-39c9404d746b?w=800'
    ],
    tags: ['anganwadi', 'children', 'sedol', 'welfare'],
    location: 'Sedol',
    language: 'kn',
  },

  // EVENTS (10 posts - 20%)
  {
    type: 'event',
    authorIndex: 5,
    title: 'Annual Humnabad Village Fair 2025',
    content: 'Join us for the biggest village fair of the year! Local artisans, food stalls, cultural programs, and much more. Entry free for all!',
    media: [
      'https://images.unsplash.com/photo-1533174072545-7a4b6ad7a6c3?w=800',
      'https://images.unsplash.com/photo-1519671482749-fd09be7ccebf?w=800',
      'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=800'
    ],
    tags: ['fair', 'festival', 'humnabad', 'culture', 'event'],
    location: 'Humnabad Fairground',
    language: 'en',
    eventStartDate: new Date('2025-02-15T09:00:00'),
    eventEndDate: new Date('2025-02-17T20:00:00'),
    eventVenue: 'Humnabad Fairground, Near Bus Stand',
  },
  {
    type: 'event',
    authorIndex: 5,
    title: 'ಕ್ರೀಡಾ ಸ್ಪರ್ಧೆ - ಯುವಕರಿಗಾಗಿ',
    content: 'ದಾಕುಲಗಿ ಗ್ರಾಮ ಪಂಚಾಯತ್ ಆಯೋಜಿಸುವ ವಾರ್ಷಿಕ ಕ್ರೀಡಾ ಸ್ಪರ್ಧೆ. ಕ್ರಿಕೆಟ್, ಕಬಡ್ಡಿ, ಖೋ-ಖೋ ಮತ್ತು ಇನ್ನಿತರ ಆಟಗಳು. ಎಲ್ಲರಿಗೂ ಸ್ವಾಗತ!',
    media: [
      'https://images.unsplash.com/photo-1530915365347-e35b749a0381?w=800',
      'https://images.unsplash.com/photo-1577223625816-7546f36764fe?w=800'
    ],
    tags: ['sports', 'tournament', 'dakulgi', 'youth', 'event'],
    location: 'Dakulgi Sports Ground',
    language: 'kn',
    eventStartDate: new Date('2025-02-20T08:00:00'),
    eventEndDate: new Date('2025-02-22T18:00:00'),
    eventVenue: 'Dakulgi Sports Ground',
  },
  {
    type: 'event',
    authorIndex: 5,
    title: 'Free Medical Camp - All Villages',
    content: 'District Health Department organizing free medical camp. General checkup, blood pressure, diabetes testing, and consultation with doctors. Bring your health card.',
    media: [
      'https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?w=800',
      'https://images.unsplash.com/photo-1631815588090-d4bfec5b1ccb?w=800'
    ],
    tags: ['health', 'medical', 'camp', 'free', 'event'],
    location: 'Jalasangi Primary Health Center',
    language: 'en',
    eventStartDate: new Date('2025-02-10T09:00:00'),
    eventEndDate: new Date('2025-02-10T16:00:00'),
    eventVenue: 'Jalasangi PHC',
  },
  {
    type: 'event',
    authorIndex: 5,
    title: 'Farmers Training Workshop',
    content: 'Learn about modern farming techniques, organic farming, and government schemes. Experts from Agriculture University will guide. Free registration!',
    media: [
      'https://images.unsplash.com/photo-1500382017468-9049fed747ef?w=800',
      'https://images.unsplash.com/photo-1574943320219-553eb213f72d?w=800'
    ],
    tags: ['farming', 'training', 'agriculture', 'workshop', 'event'],
    location: 'Itga Community Hall',
    language: 'en',
    eventStartDate: new Date('2025-02-12T10:00:00'),
    eventEndDate: new Date('2025-02-12T17:00:00'),
    eventVenue: 'Itga Community Hall',
  },
  {
    type: 'event',
    authorIndex: 1,
    title: 'ಯುಗಾದಿ ಸಂಭ್ರಮ - ಸಾಂಸ್ಕೃತಿಕ ಕಾರ್ಯಕ್ರಮ',
    content: 'ಯುಗಾದಿ ಹಬ್ಬವನ್ನು ಆಚರಿಸಲು ವಿಶೇಷ ಸಾಂಸ್ಕೃತಿಕ ಕಾರ್ಯಕ್ರಮ. ನೃತ್ಯ, ಸಂಗೀತ, ನಾಟಕ ಮತ್ತು ಸ್ಪರ್ಧೆಗಳು. ಎಲ್ಲರಿಗೂ ಆಹ್ವಾನ!',
    media: [
      'https://images.unsplash.com/photo-1542281286-9e0a16bb7366?w=800',
      'https://images.unsplash.com/photo-1504609813442-a8924e83f76e?w=800'
    ],
    tags: ['yugadi', 'festival', 'culture', 'celebration', 'event'],
    location: 'Madargaon Town Hall',
    language: 'kn',
    eventStartDate: new Date('2025-03-30T17:00:00'),
    eventEndDate: new Date('2025-03-30T21:00:00'),
    eventVenue: 'Madargaon Town Hall',
  },
  {
    type: 'event',
    authorIndex: 3,
    title: 'Women Empowerment Workshop',
    content: 'Special workshop for women on financial literacy, self-employment, and government schemes. Guest speakers from various fields. Free participation.',
    media: [
      'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=800'
    ],
    tags: ['women', 'empowerment', 'workshop', 'training', 'event'],
    location: 'Sedol Panchayat Office',
    language: 'en',
    eventStartDate: new Date('2025-02-18T10:00:00'),
    eventEndDate: new Date('2025-02-18T16:00:00'),
    eventVenue: 'Sedol Panchayat Office',
  },
  {
    type: 'event',
    authorIndex: 5,
    title: 'Tree Plantation Drive',
    content: 'Join us in making our villages greener! Mass tree plantation drive across Humnabad taluk. Saplings will be provided free. Let\'s plant 10,000 trees together! 🌳',
    media: [
      'https://images.unsplash.com/photo-1518531933037-91b2f5f229cc?w=800',
      'https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?w=800'
    ],
    tags: ['environment', 'trees', 'plantation', 'greening', 'event'],
    location: 'Multiple Villages',
    language: 'en',
    eventStartDate: new Date('2025-02-25T07:00:00'),
    eventEndDate: new Date('2025-02-25T11:00:00'),
    eventVenue: 'Various locations across villages',
  },
  {
    type: 'event',
    authorIndex: 5,
    title: 'Job Fair for Local Youth',
    content: 'District Employment Office organizing job fair. 50+ companies participating. Bring your resume and certificates. Walk-in interviews!',
    media: [
      'https://images.unsplash.com/photo-1521737711867-e3b97375f902?w=800',
      'https://images.unsplash.com/photo-1553877522-43269d4ea984?w=800'
    ],
    tags: ['jobs', 'employment', 'fair', 'youth', 'event'],
    location: 'Humnabad Indoor Stadium',
    language: 'en',
    eventStartDate: new Date('2025-02-28T09:00:00'),
    eventEndDate: new Date('2025-02-28T17:00:00'),
    eventVenue: 'Humnabad Indoor Stadium',
  },
  {
    type: 'event',
    authorIndex: 4,
    title: 'ಗ್ರಾಮೀಣ ಪ್ರವಾಸೋದ್ಯಮ ಪ್ರದರ್ಶನ',
    content: 'ಗ್ರಾಮೀಣ ಪ್ರವಾಸೋದ್ಯಮದ ಸಾಧ್ಯತೆಗಳನ್ನು ಅನ್ವೇಷಿಸುವ ವಿಶೇಷ ಕಾರ್ಯಕ್ರಮ. ಸ್ಥಳೀಯ ಉತ್ಪನ್ನಗಳ ಪ್ರದರ್ಶನ, ಸಾಂಸ್ಕೃತಿಕ ಕಾರ್ಯಕ್ರಮಗಳು.',
    media: [
      'https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?w=800'
    ],
    tags: ['tourism', 'rural', 'exhibition', 'culture', 'event'],
    location: 'Sitalgera Village Square',
    language: 'kn',
    eventStartDate: new Date('2025-03-05T10:00:00'),
    eventEndDate: new Date('2025-03-05T18:00:00'),
    eventVenue: 'Sitalgera Village Square',
  },
  {
    type: 'event',
    authorIndex: 5,
    title: 'Republic Day Celebration',
    content: 'Join us for Republic Day celebrations. Flag hoisting ceremony, cultural programs, and sweets distribution. All villagers invited!',
    media: [
      'https://images.unsplash.com/photo-1609086581876-a5c05c2ca2c6?w=800'
    ],
    tags: ['republic', 'independence', 'celebration', 'national', 'event'],
    location: 'Humnabad Taluk Office Ground',
    language: 'en',
    eventStartDate: new Date('2025-01-26T08:00:00'),
    eventEndDate: new Date('2025-01-26T11:00:00'),
    eventVenue: 'Taluk Office Ground',
  },

  // ANNOUNCEMENTS (5 posts - 10%)
  {
    type: 'announcement',
    authorIndex: 5,
    title: 'Water Supply Schedule Update',
    content: 'Important: Water supply timings changed for Dakulgi, Jalasangi, and Itga villages. Morning: 6 AM to 9 AM, Evening: 6 PM to 9 PM. Plan accordingly.',
    media: [],
    tags: ['water', 'supply', 'schedule', 'important', 'announcement'],
    location: 'Humnabad Taluk',
    language: 'en',
  },
  {
    type: 'announcement',
    authorIndex: 5,
    title: 'ವಿದ್ಯುತ್ ಕಡಿತ ಸೂಚನೆ',
    content: 'ನಿರ್ವಹಣೆ ಕಾರ್ಯಕ್ಕಾಗಿ ಫೆಬ್ರವರಿ 8 ರಂದು ಬೆಳಿಗ್ಗೆ 10 ರಿಂದ ಮಧ್ಯಾಹ್ನ 2 ರವರೆಗೆ ವಿದ್ಯುತ್ ಕಡಿತ. ಮಾದರಗಾವ್, ಸೇದೋಳ, ಸಿತಲಗೇರಾ ಗ್ರಾಮಗಳು.',
    media: [],
    tags: ['electricity', 'powercut', 'maintenance', 'schedule', 'announcement'],
    location: 'Multiple Villages',
    language: 'kn',
  },
  {
    type: 'announcement',
    authorIndex: 5,
    title: 'Government Pension Distribution Date',
    content: 'Old age pension, widow pension, and disability pension will be distributed on 5th Feb at respective gram panchayat offices. Bring your ID and pension card.',
    media: [],
    tags: ['pension', 'government', 'welfare', 'distribution', 'announcement'],
    location: 'All Gram Panchayats',
    language: 'en',
  },
  {
    type: 'announcement',
    authorIndex: 5,
    title: 'ಶಾಲಾ ಪ್ರವೇಶ ಸೂಚನೆ',
    content: 'ಅಧಿಕೃತ ಸೂಚನೆ: ಪ್ರಾಥಮಿಕ ಶಾಲೆಗಳಲ್ಲಿ ಹೊಸ ಪ್ರವೇಶಕ್ಕಾಗಿ ಅರ್ಜಿ ಸಲ್ಲಿಸುವ ಕೊನೆಯ ದಿನಾಂಕ: ಫೆಬ್ರವರಿ 15. ಹತ್ತಿರದ ಶಾಲೆಯಲ್ಲಿ ಸಂಪರ್ಕಿಸಿ.',
    media: [],
    tags: ['school', 'admission', 'education', 'deadline', 'announcement'],
    location: 'Humnabad Taluk',
    language: 'kn',
  },
  {
    type: 'announcement',
    authorIndex: 5,
    title: 'Ration Card Update - Important Notice',
    content: 'All ration card holders must update their Aadhaar linkage before February 28th. Visit nearest Common Service Center or Taluk office. Carry original documents.',
    media: [
      'https://images.unsplash.com/photo-1560264280-88b68371db39?w=800'
    ],
    tags: ['ration', 'aadhaar', 'update', 'important', 'announcement'],
    location: 'All Service Centers',
    language: 'en',
  },
];

// Function to create timestamp from days ago
function getTimestamp(daysAgo: number): Timestamp {
  const date = new Date();
  date.setDate(date.getDate() - daysAgo);
  return Timestamp.fromDate(date);
}

// Function to generate random likes, shares, and reports
function getRandomEngagement(type: string) {
  if (type === 'announcement') {
    return { likes: Math.floor(Math.random() * 50) + 20, shares: Math.floor(Math.random() * 15) + 5, reports: 0 };
  } else if (type === 'event') {
    return { likes: Math.floor(Math.random() * 100) + 30, shares: Math.floor(Math.random() * 30) + 10, reports: 0 };
  } else {
    return { likes: Math.floor(Math.random() * 80) + 10, shares: Math.floor(Math.random() * 20) + 2, reports: 0 };
  }
}

// Main seeding function
async function seedPosts() {
  console.log('🌱 Starting to seed posts...\n');

  let successCount = 0;
  let failCount = 0;

  for (let i = 0; i < samplePosts.length; i++) {
    const postData = samplePosts[i];
    const author = sampleUsers[postData.authorIndex];
    const engagement = getRandomEngagement(postData.type);

    // Create base post object
    const basePost: any = {
      type: postData.type,
      authorId: author.id,
      authorName: author.name,
      authorPhoto: author.photo,
      village: author.village,
      title: postData.title,
      content: postData.content,
      media: postData.media,
      tags: postData.tags,
      language: postData.language,
      isOfficial: author.isOfficial,
      isPinned: false,
      status: 'approved', // All sample posts are pre-approved
      eventDate: null, // Deprecated field
      location: postData.location,
      likes: engagement.likes,
      shares: engagement.shares,
      reports: engagement.reports,
      createdAt: getTimestamp(Math.floor(Math.random() * 30)), // Random date within last 30 days
      updatedAt: getTimestamp(Math.floor(Math.random() * 30)),
      approvedAt: getTimestamp(Math.floor(Math.random() * 30)),
      approvedBy: 'admin1',
    };

    // Add event-specific fields only for events
    if (postData.type === 'event' && postData.eventStartDate && postData.eventEndDate) {
      basePost.eventStartDate = Timestamp.fromDate(postData.eventStartDate);
      basePost.eventEndDate = Timestamp.fromDate(postData.eventEndDate);
      basePost.eventVenue = postData.eventVenue || null;
    } else {
      basePost.eventStartDate = null;
      basePost.eventEndDate = null;
      basePost.eventVenue = null;
    }

    const post = basePost;

    try {
      const postRef = doc(collection(db, 'posts'));
      await setDoc(postRef, post);
      successCount++;
      console.log(`✅ [${successCount}/${samplePosts.length}] Created ${post.type}: ${post.content.substring(0, 50)}...`);
    } catch (error) {
      failCount++;
      console.error(`❌ Failed to create post ${i + 1}:`, error);
    }
  }

  console.log('\n🎉 Seeding completed!');
  console.log(`✅ Successfully created: ${successCount} posts`);
  console.log(`❌ Failed: ${failCount} posts`);
  console.log('\nBreakdown:');
  console.log(`  - General Posts: ${samplePosts.filter(p => p.type === 'post').length}`);
  console.log(`  - Events: ${samplePosts.filter(p => p.type === 'event').length}`);
  console.log(`  - Announcements: ${samplePosts.filter(p => p.type === 'announcement').length}`);
}

// Run the seeding
seedPosts()
  .then(() => {
    console.log('\n✨ All done! You can now test the feed features.');
    process.exit(0);
  })
  .catch((error) => {
    console.error('💥 Fatal error during seeding:', error);
    process.exit(1);
  });
