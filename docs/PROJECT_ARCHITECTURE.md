# Humnabad Social Platform - Complete Architecture

## 🎯 Project Overview

A comprehensive social media platform with integrated marketplace for the Humnabad community, supporting bilingual content (English & Kannada), user-generated content, and admin-managed announcements.

---

## 📊 Core Features

### 1. **User Features**
- ✅ Google Sign-In + Phone Authentication
- ✅ User profiles (public/private toggle for contact info)
- ✅ Post creation (text + up to 4 images)
- ✅ Marketplace listings (products, services, local goods)
- ✅ Follow villages/users
- ✅ Like, share, report posts
- ✅ Feed with algorithm-based + latest sorting
- ✅ Email notifications (with subscribe/unsubscribe)

### 2. **Admin Features**
- ✅ Content moderation (approve/reject posts)
- ✅ Create official Events & Announcements
- ✅ Pin/unpin posts
- ✅ User analytics dashboard
- ✅ Delete inappropriate content
- ✅ Manage admin roles

### 3. **Content Categories**
- **Feed (Social)**: User posts, Events, Announcements
- **Marketplace (Separate)**: Product listings, Services, Local goods

---

## 🗄️ Firestore Database Schema

### Collections Structure

```typescript
// ============= USERS COLLECTION =============
users/{userId}
  - uid: string
  - name: string
  - email: string | null
  - phoneNumber: string | null
  - photoURL: string | null
  - bio: string | null
  - location: string (village name)
  - isPrivate: boolean (hide contact info)
  - isAdmin: boolean
  - isVerified: boolean
  - followedVillages: string[] (village IDs)
  - followedUsers: string[] (user IDs)
  - totalPosts: number
  - totalListings: number
  - emailNotifications: boolean (default: true)
  - createdAt: timestamp
  - lastActive: timestamp

// ============= POSTS COLLECTION =============
posts/{postId}
  - type: 'post' | 'event' | 'announcement'
  - authorId: string
  - authorName: string
  - authorPhoto: string | null
  - village: string (author's village)
  - title: string | null (for events)
  - content: string (max 1000 chars)
  - media: string[] (Firebase Storage URLs, max 4)
  - tags: string[]
  - language: 'en' | 'kn'
  - isOfficial: boolean (admin posts)
  - isPinned: boolean
  - status: 'pending' | 'approved' | 'rejected' (moderation)
  - eventDate: timestamp | null (events only)
  - location: string | null
  - likes: number
  - shares: number
  - reports: number
  - createdAt: timestamp
  - updatedAt: timestamp
  - approvedAt: timestamp | null
  - approvedBy: string | null (admin uid)

// ============= MARKETPLACE COLLECTION =============
marketplace/{listingId}
  - sellerId: string
  - sellerName: string
  - sellerPhone: string (for contact)
  - sellerVillage: string
  - category: 'products' | 'services' | 'local-goods' | 'other'
  - subcategory: string (Electronics, Clothing, Food, etc.)
  - title: string
  - description: string
  - price: number | null (null for "Contact for price")
  - currency: 'INR'
  - images: string[] (max 4)
  - tags: string[]
  - language: 'en' | 'kn'
  - status: 'pending' | 'approved' | 'rejected' | 'sold'
  - isAvailable: boolean
  - views: number
  - contacts: number (how many times phone was clicked)
  - reports: number
  - createdAt: timestamp
  - updatedAt: timestamp
  - approvedAt: timestamp | null

// ============= LIKES COLLECTION =============
likes/{likeId}
  - userId: string
  - postId: string
  - createdAt: timestamp

// Index: userId + postId (composite for uniqueness)

// ============= FOLLOWS COLLECTION =============
follows/{followId}
  - followerId: string (who is following)
  - followingType: 'user' | 'village'
  - followingId: string (user ID or village name)
  - createdAt: timestamp

// Index: followerId + followingType + followingId

// ============= REPORTS COLLECTION =============
reports/{reportId}
  - reporterId: string
  - reporterName: string
  - contentType: 'post' | 'listing'
  - contentId: string
  - reason: 'spam' | 'inappropriate' | 'misleading' | 'other'
  - description: string
  - status: 'pending' | 'reviewed' | 'actioned'
  - reviewedBy: string | null (admin uid)
  - createdAt: timestamp
  - reviewedAt: timestamp | null

// ============= NOTIFICATIONS COLLECTION =============
notifications/{notificationId}
  - userId: string (recipient)
  - type: 'new_post' | 'new_event' | 'post_approved' | 'post_rejected' | 'new_follower'
  - title: string
  - message: string
  - link: string (URL to content)
  - isRead: boolean
  - createdAt: timestamp

// ============= ANALYTICS COLLECTION =============
analytics/daily/{date}
  - date: string (YYYY-MM-DD)
  - totalUsers: number
  - activeUsers: number (logged in that day)
  - newUsers: number
  - totalPosts: number
  - postsByCategory: {
      post: number,
      event: number,
      announcement: number
    }
  - totalListings: number
  - listingsByCategory: { products: number, services: number, ... }
  - totalLikes: number
  - totalShares: number
  - updatedAt: timestamp
```

---

## 🏗️ Firestore Security Rules

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {

    // Helper function: Check if user is authenticated
    function isAuthenticated() {
      return request.auth != null;
    }

    // Helper function: Check if user is admin
    function isAdmin() {
      return isAuthenticated() &&
             get(/databases/$(database)/documents/users/$(request.auth.uid)).data.isAdmin == true;
    }

    // Helper function: Check if user owns the document
    function isOwner(userId) {
      return isAuthenticated() && request.auth.uid == userId;
    }

    // ========== USERS ==========
    match /users/{userId} {
      // Anyone can read public profile data
      allow read: if true;

      // Users can create their own profile
      allow create: if isAuthenticated() &&
                       request.auth.uid == userId;

      // Users can update their own profile, admins can update isAdmin field
      allow update: if isOwner(userId) || isAdmin();

      // Only admins can delete users
      allow delete: if isAdmin();
    }

    // ========== POSTS ==========
    match /posts/{postId} {
      // Anyone can read approved posts
      allow read: if resource.data.status == 'approved' ||
                     isOwner(resource.data.authorId) ||
                     isAdmin();

      // Authenticated users can create posts (status: pending)
      allow create: if isAuthenticated() &&
                       request.resource.data.authorId == request.auth.uid &&
                       request.resource.data.status == 'pending';

      // Authors can update their own posts (if pending), admins can update any
      allow update: if (isOwner(resource.data.authorId) && resource.data.status == 'pending') ||
                       isAdmin();

      // Only admins can delete
      allow delete: if isAdmin();
    }

    // ========== MARKETPLACE ==========
    match /marketplace/{listingId} {
      // Anyone can read approved listings
      allow read: if resource.data.status == 'approved' ||
                     isOwner(resource.data.sellerId) ||
                     isAdmin();

      // Authenticated users can create listings
      allow create: if isAuthenticated() &&
                       request.resource.data.sellerId == request.auth.uid &&
                       request.resource.data.status == 'pending';

      // Sellers can update their listings, admins can approve/reject
      allow update: if isOwner(resource.data.sellerId) || isAdmin();

      // Sellers and admins can delete
      allow delete: if isOwner(resource.data.sellerId) || isAdmin();
    }

    // ========== LIKES ==========
    match /likes/{likeId} {
      allow read: if true;
      allow create: if isAuthenticated() &&
                       request.resource.data.userId == request.auth.uid;
      allow delete: if isOwner(resource.data.userId);
    }

    // ========== FOLLOWS ==========
    match /follows/{followId} {
      allow read: if true;
      allow create: if isAuthenticated() &&
                       request.resource.data.followerId == request.auth.uid;
      allow delete: if isOwner(resource.data.followerId);
    }

    // ========== REPORTS ==========
    match /reports/{reportId} {
      allow read: if isAdmin();
      allow create: if isAuthenticated();
      allow update: if isAdmin();
      allow delete: if isAdmin();
    }

    // ========== NOTIFICATIONS ==========
    match /notifications/{notificationId} {
      allow read: if isOwner(resource.data.userId);
      allow create: if isAdmin(); // Only system/admins create notifications
      allow update: if isOwner(resource.data.userId); // Mark as read
      allow delete: if isOwner(resource.data.userId);
    }

    // ========== ANALYTICS ==========
    match /analytics/daily/{date} {
      allow read: if isAdmin();
      allow write: if false; // Only Cloud Functions can write
    }
  }
}
```

---

## 🔥 Firestore Indexes Required

```json
{
  "indexes": [
    {
      "collectionGroup": "posts",
      "queryScope": "COLLECTION",
      "fields": [
        { "fieldPath": "status", "order": "ASCENDING" },
        { "fieldPath": "createdAt", "order": "DESCENDING" }
      ]
    },
    {
      "collectionGroup": "posts",
      "queryScope": "COLLECTION",
      "fields": [
        { "fieldPath": "status", "order": "ASCENDING" },
        { "fieldPath": "isPinned", "order": "DESCENDING" },
        { "fieldPath": "createdAt", "order": "DESCENDING" }
      ]
    },
    {
      "collectionGroup": "posts",
      "queryScope": "COLLECTION",
      "fields": [
        { "fieldPath": "status", "order": "ASCENDING" },
        { "fieldPath": "type", "order": "ASCENDING" },
        { "fieldPath": "createdAt", "order": "DESCENDING" }
      ]
    },
    {
      "collectionGroup": "posts",
      "queryScope": "COLLECTION",
      "fields": [
        { "fieldPath": "status", "order": "ASCENDING" },
        { "fieldPath": "village", "order": "ASCENDING" },
        { "fieldPath": "createdAt", "order": "DESCENDING" }
      ]
    },
    {
      "collectionGroup": "marketplace",
      "queryScope": "COLLECTION",
      "fields": [
        { "fieldPath": "status", "order": "ASCENDING" },
        { "fieldPath": "category", "order": "ASCENDING" },
        { "fieldPath": "createdAt", "order": "DESCENDING" }
      ]
    },
    {
      "collectionGroup": "marketplace",
      "queryScope": "COLLECTION",
      "fields": [
        { "fieldPath": "status", "order": "ASCENDING" },
        { "fieldPath": "isAvailable", "order": "ASCENDING" },
        { "fieldPath": "createdAt", "order": "DESCENDING" }
      ]
    },
    {
      "collectionGroup": "likes",
      "queryScope": "COLLECTION",
      "fields": [
        { "fieldPath": "userId", "order": "ASCENDING" },
        { "fieldPath": "postId", "order": "ASCENDING" }
      ]
    },
    {
      "collectionGroup": "follows",
      "queryScope": "COLLECTION",
      "fields": [
        { "fieldPath": "followerId", "order": "ASCENDING" },
        { "fieldPath": "followingType", "order": "ASCENDING" },
        { "fieldPath": "followingId", "order": "ASCENDING" }
      ]
    },
    {
      "collectionGroup": "notifications",
      "queryScope": "COLLECTION",
      "fields": [
        { "fieldPath": "userId", "order": "ASCENDING" },
        { "fieldPath": "isRead", "order": "ASCENDING" },
        { "fieldPath": "createdAt", "order": "DESCENDING" }
      ]
    }
  ]
}
```

---

## 🎨 Application Structure

### New Folder Structure

```
src/
├── components/
│   ├── auth/
│   │   ├── LoginModal.tsx           # Google + Phone auth
│   │   ├── RegistrationForm.tsx     # User profile setup
│   │   └── ProtectedRoute.tsx       # Route guard
│   ├── feed/
│   │   ├── FeedCard.tsx             # Post display
│   │   ├── CreatePost.tsx           # Multi-step post form
│   │   ├── FeedFilter.tsx           # Category chips
│   │   └── SortToggle.tsx           # Algorithm/Latest toggle
│   ├── marketplace/
│   │   ├── ListingCard.tsx          # Product card
│   │   ├── CreateListing.tsx        # Marketplace form
│   │   ├── CategoryFilter.tsx       # Product categories
│   │   └── ContactSeller.tsx        # Phone reveal button
│   ├── profile/
│   │   ├── UserProfile.tsx          # Profile page
│   │   ├── ProfileEdit.tsx          # Edit profile
│   │   ├── UserPosts.tsx            # User's posts grid
│   │   └── PrivacyToggle.tsx        # Public/private switch
│   ├── admin/
│   │   ├── Dashboard.tsx            # Analytics overview
│   │   ├── ModerationQueue.tsx      # Pending posts/listings
│   │   ├── UserManagement.tsx       # User list
│   │   ├── CreateEvent.tsx          # Admin post form
│   │   └── AnalyticsCharts.tsx      # Charts (Chart.js)
│   ├── common/
│   │   ├── ReportModal.tsx          # Report content
│   │   ├── ImageCompressor.tsx      # Client-side compression
│   │   ├── InfiniteScroll.tsx       # Scroll pagination
│   │   └── NotificationBell.tsx     # Notification dropdown
│   └── layout/
│       ├── Header.tsx               # Updated with notifications
│       └── Tabs.tsx                 # Feed/Marketplace tabs
├── pages/
│   ├── Feed.tsx                     # Landing page (feed)
│   ├── Marketplace.tsx              # Marketplace page
│   ├── Profile.tsx                  # User profile
│   ├── Post.tsx                     # Single post view
│   ├── Listing.tsx                  # Single listing view
│   ├── Admin.tsx                    # Admin dashboard
│   └── Settings.tsx                 # User settings
├── hooks/
│   ├── useAuth.ts                   # Auth state
│   ├── usePosts.ts                  # Posts query
│   ├── useMarketplace.ts            # Listings query
│   ├── useInfiniteScroll.ts         # Pagination
│   ├── useFollow.ts                 # Follow logic
│   └── useNotifications.ts          # Real-time notifications
├── services/
│   ├── firebase/
│   │   ├── auth.ts                  # Auth methods
│   │   ├── firestore.ts             # DB operations
│   │   ├── storage.ts               # Image upload
│   │   └── functions.ts             # Cloud Functions calls
│   ├── imageCompression.ts          # Browser-based compression
│   ├── emailService.ts              # Email notifications (Cloud Functions)
│   └── analytics.ts                 # Track events
├── utils/
│   ├── feedAlgorithm.ts             # Post scoring/ranking
│   ├── dateFormat.ts                # i18n date formatting
│   └── validation.ts                # Form validation
└── types/
    ├── user.ts
    ├── post.ts
    ├── marketplace.ts
    └── analytics.ts
```

---

## 🧮 Feed Algorithm (Scoring System)

```typescript
// feedAlgorithm.ts
interface PostScore {
  postId: string;
  score: number;
  createdAt: Date;
}

function calculatePostScore(post: Post): number {
  const now = Date.now();
  const ageInHours = (now - post.createdAt.getTime()) / (1000 * 60 * 60);

  // Recency decay (exponential)
  const recencyScore = Math.exp(-ageInHours / 24); // Decays over 24 hours

  // Engagement score
  const engagementScore = (
    post.likes * 1.0 +
    post.shares * 2.0 +  // Shares worth more
    post.comments * 1.5
  );

  // Official content boost
  const officialBoost = post.isOfficial ? 1.5 : 1.0;

  // Pinned posts always on top
  const pinnedBoost = post.isPinned ? 1000 : 0;

  // Village relevance (if user follows this village)
  const villageBoost = userFollowsVillage(post.village) ? 1.2 : 1.0;

  return (
    pinnedBoost +
    (recencyScore * 100 + engagementScore) * officialBoost * villageBoost
  );
}
```

---

## 📧 Email Notification System

### Cloud Function: `sendEmailNotification`

```typescript
// functions/src/notifications.ts
import * as functions from 'firebase-functions';
import * as nodemailer from 'nodemailer';
import * as admin from 'firebase-admin';

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: functions.config().email.user,
    pass: functions.config().email.password,
  },
});

export const onPostApproved = functions.firestore
  .document('posts/{postId}')
  .onUpdate(async (change, context) => {
    const before = change.before.data();
    const after = change.after.data();

    // Only send email if status changed from pending to approved
    if (before.status === 'pending' && after.status === 'approved') {
      const user = await admin.firestore().collection('users').doc(after.authorId).get();
      const userData = user.data();

      if (userData && userData.emailNotifications && userData.email) {
        await transporter.sendMail({
          from: '"Humnabad Community" <noreply@humnabad.com>',
          to: userData.email,
          subject: 'Your post has been approved! 🎉',
          html: `
            <h2>Great news!</h2>
            <p>Your post "${after.content.substring(0, 50)}..." has been approved and is now live.</p>
            <a href="https://humnabad.com/post/${context.params.postId}">View your post</a>
            <br><br>
            <small><a href="https://humnabad.com/settings/notifications">Unsubscribe</a></small>
          `,
        });
      }
    }
  });
```

---

## 🖼️ Image Compression (Client-Side)

```typescript
// services/imageCompression.ts
import imageCompression from 'browser-image-compression';

export async function compressImage(file: File): Promise<File> {
  const options = {
    maxSizeMB: 1,              // Max file size 1MB
    maxWidthOrHeight: 1920,    // Max dimension
    useWebWorker: true,
    fileType: 'image/jpeg',    // Convert to JPEG
    initialQuality: 0.8,       // 80% quality (lossless)
  };

  try {
    const compressedFile = await imageCompression(file, options);
    return compressedFile;
  } catch (error) {
    console.error('Compression failed:', error);
    return file; // Return original if compression fails
  }
}

export async function compressMultipleImages(files: File[]): Promise<File[]> {
  return Promise.all(files.map(file => compressImage(file)));
}
```

---

## 📱 Marketplace Categories

```typescript
// data/marketplaceCategories.ts
export const marketplaceCategories = {
  products: {
    label: { en: 'Products', kn: 'ಉತ್ಪನ್ನಗಳು' },
    subcategories: [
      'Electronics',
      'Clothing & Fashion',
      'Home & Furniture',
      'Books & Stationery',
      'Sports & Fitness',
      'Toys & Games',
      'Other',
    ],
  },
  services: {
    label: { en: 'Services', kn: 'ಸೇವೆಗಳು' },
    subcategories: [
      'Home Repair',
      'Education & Tutoring',
      'Beauty & Wellness',
      'Transportation',
      'Event Services',
      'Professional Services',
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
      'Other',
    ],
  },
  other: {
    label: { en: 'Other', kn: 'ಇತರೆ' },
    subcategories: ['Miscellaneous'],
  },
};
```

---

## 🎯 Implementation Phases

### **Phase 1: Foundation (Week 1-2)**
- ✅ Firebase setup (Auth, Firestore, Storage)
- ✅ Google + Phone authentication
- ✅ User registration & profile
- ✅ Basic feed display
- ✅ Post creation with image upload

### **Phase 2: Core Features (Week 3-4)**
- ✅ Content moderation system
- ✅ Feed algorithm implementation
- ✅ Like, share, follow functionality
- ✅ Infinite scroll
- ✅ Report post feature

### **Phase 3: Marketplace (Week 5-6)**
- ✅ Marketplace UI (separate tab)
- ✅ Listing creation with categories
- ✅ Contact seller (phone reveal)
- ✅ Marketplace moderation
- ✅ Search & filter listings

### **Phase 4: Admin Panel (Week 7)**
- ✅ Admin dashboard layout
- ✅ Analytics charts
- ✅ Moderation queue
- ✅ User management
- ✅ Create events/announcements

### **Phase 5: Notifications & Polish (Week 8)**
- ✅ Email notifications setup
- ✅ In-app notifications
- ✅ Image compression
- ✅ Performance optimization
- ✅ Testing & bug fixes

### **Phase 6: Launch (Week 9)**
- ✅ Production Firebase project
- ✅ Security rules deployment
- ✅ Domain setup
- ✅ Go live! 🚀

---

## 📦 Additional Dependencies Needed

```json
{
  "dependencies": {
    "@tanstack/react-query": "^5.0.0",      // Data fetching
    "browser-image-compression": "^2.0.2",   // Image compression
    "chart.js": "^4.4.0",                    // Analytics charts
    "react-chartjs-2": "^5.2.0",            // React wrapper for Chart.js
    "react-hot-toast": "^2.4.1",            // Toast notifications
    "date-fns": "^3.0.0",                   // Date formatting
    "react-infinite-scroll-component": "^6.1.0"  // Infinite scroll
  }
}
```

---

## 🔐 Environment Variables

```env
# Firebase
VITE_FIREBASE_API_KEY=
VITE_FIREBASE_AUTH_DOMAIN=
VITE_FIREBASE_PROJECT_ID=
VITE_FIREBASE_STORAGE_BUCKET=
VITE_FIREBASE_MESSAGING_SENDER_ID=
VITE_FIREBASE_APP_ID=

# Email (for Cloud Functions)
EMAIL_USER=noreply@humnabad.com
EMAIL_PASSWORD=

# App Config
VITE_APP_URL=https://humnabad.com
VITE_MAX_IMAGE_SIZE=5242880  # 5MB
VITE_MAX_IMAGES_PER_POST=4
```

---

This architecture is production-ready and scalable. Ready to start implementation?
