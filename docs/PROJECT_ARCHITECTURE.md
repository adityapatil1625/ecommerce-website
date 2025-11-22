# Humnabad Social Platform - Complete Architecture

## 🎯 Project Overview

A comprehensive social media platform with integrated marketplace for the Humnabad community, supporting bilingual content (English & Kannada), user-generated content, and admin-managed announcements.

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

## 📱 Marketplace Categories

```typescript
// data/marketplaceCategories.ts
export const marketplaceCategories = {
  products: {
    label: { en: "Products", kn: "ಉತ್ಪನ್ನಗಳು" },
    subcategories: [
      "Electronics",
      "Clothing & Fashion",
      "Home & Furniture",
      "Books & Stationery",
      "Sports & Fitness",
      "Toys & Games",
      "Other",
    ],
  },
  services: {
    label: { en: "Services", kn: "ಸೇವೆಗಳು" },
    subcategories: [
      "Home Repair",
      "Education & Tutoring",
      "Beauty & Wellness",
      "Transportation",
      "Event Services",
      "Professional Services",
      "Other",
    ],
  },
  "local-goods": {
    label: { en: "Local Goods", kn: "ಸ್ಥಳೀಯ ವಸ್ತುಗಳು" },
    subcategories: [
      "Fresh Produce",
      "Dairy & Eggs",
      "Handmade Crafts",
      "Plants & Seeds",
      "Traditional Items",
      "Other",
    ],
  },
  other: {
    label: { en: "Other", kn: "ಇತರೆ" },
    subcategories: ["Miscellaneous"],
  },
};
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
