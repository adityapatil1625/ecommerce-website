# Humnabad Community Platform - MVP Release Plan

## 🎯 MVP Vision
A community-driven platform where people of Humnabad can stay connected through daily feeds and special events, with minimal friction for viewers and authenticated posting.

---

## 📋 Core Features for MVP

### 1. **Feed Types & Segregation**

#### A. **Daily Feed (Community Posts)**
- Posted by: Verified community members (phone auth required)
- Content: Daily updates, local news, recommendations, photos
- Tag: `type: 'post'`
- Appears in: Main feed timeline
- Color indicator: Standard (Navy Blue theme)

#### B. **Events (Special Announcements)**
- Posted by: Admin/Verified accounts only
- Content: Festivals, cultural events, important announcements
- Tag: `type: 'event'`, `isOfficial: true`
- Appears in:
  - Pinned at top of feed (if active)
  - Separate "Events" tab/filter
- Color indicator: Emerald Green badge
- Features:
  - Event date & time
  - Location
  - Registration/RSVP (future)

#### Segregation Strategy:
```typescript
// Firestore structure
feeds/
  - Daily posts: { type: 'post', author: {...}, ... }
  - Events: { type: 'event', isOfficial: true, eventDate: timestamp, ... }

// Filter logic
- Main Feed: Show all (events pinned at top)
- Events Filter: Show only type='event'
- Toggle: "All" | "Daily Updates" | "Events"
```

---

### 2. **Authentication System**

#### Viewing (No Auth Required)
- ✅ Browse all feeds
- ✅ See like/impression counts
- ✅ Filter by events/posts
- ✅ Use tags (external links)

#### Posting (Phone Auth Required)
- Firebase Phone Authentication
- Steps:
  1. User clicks "Create Post"
  2. If not logged in → Phone number popup
  3. Enter phone → OTP verification
  4. On success → Open create post form
  5. Store user session locally

#### User Profile (Minimal)
```typescript
users/{phoneNumber}/
  - name: string
  - phoneNumber: string
  - isVerified: boolean (default: true after OTP)
  - isAdmin: boolean (manually set)
  - createdAt: timestamp
```

---

### 3. **Engagement Features (MVP)**

#### ✅ Like/Impressions (Session-based, No Login)
- **Implementation:**
  - Store likes in `sessionStorage` + Firestore count
  - User can like once per session (page load)
  - If session has liked → show filled heart, disable
  - Count stored in Firestore: `feeds/{id}/likes: number`

```typescript
// Session storage key
sessionLikes = { feedId1: true, feedId2: true }

// On like click:
1. Check if sessionLikes[feedId] exists
2. If not → increment Firestore count, save to session
3. If yes → show "Already liked" (visual only)
4. Toggle: Unlike removes from session + decrements count
```

#### ✅ Share (Native Web Share API)
- Use browser's native share
- Share URL: `https://humnabad.com/feed/{feedId}`
- Fallback: Copy to clipboard
- Track share count in Firestore

```typescript
const handleShare = async () => {
  if (navigator.share) {
    await navigator.share({
      title: feed.title,
      text: feed.content,
      url: `${window.location.origin}/feed/${feed.id}`
    });
  } else {
    // Fallback: Copy link
    navigator.clipboard.writeText(url);
  }
  // Increment share count
};
```

#### ❌ Comments (Removed for MVP)
- Reason: Moderation complexity, censorship concerns
- Alternative: Redirect engagement to WhatsApp/social sharing

---

### 4. **Tags System**

#### Internal Tags (MVP - Display Only)
- Show tags as `#festival`, `#community`, etc.
- Click → External search (Google/Twitter)
- No internal tag filtering (reduces complexity)

```typescript
// Tag click handler
const handleTagClick = (tag: string) => {
  window.open(`https://www.google.com/search?q=${tag}+Humnabad`, '_blank');
};
```

#### Future: Internal tag pages when content grows

---

### 5. **Create Post Feature**

#### Flow:
1. Click "Create Post" button
2. Check auth status:
   - ✅ Logged in → Show post form
   - ❌ Not logged in → Show phone auth modal

#### Post Form Fields:
```typescript
{
  type: 'post' | 'event' (admin only),
  title?: string,
  content: string (required, max 500 chars),
  media?: File[] (max 4 images),
  tags?: string[] (auto-suggest common tags),
  location?: string (optional),
  eventDate?: timestamp (events only),
}
```

#### Validation:
- Content: 10-500 characters
- Media: Max 4 images, 5MB each, jpg/png only
- Auto-moderation: Block offensive words (basic filter)

---

### 6. **Admin Features**

#### Admin Panel (Minimal)
- Access: `/admin` (protected route, admin-only)
- Features:
  - Create official events
  - Pin/unpin posts
  - Mark posts as verified
  - Delete inappropriate posts
  - Manage admin users

#### Admin Identification:
- Firestore: `users/{id}/isAdmin: true`
- Manually set via Firebase console (MVP)
- Future: Admin dashboard for role management

---

## 🏗️ Technical Implementation

### Firestore Structure

```
feeds/
  {feedId}/
    - type: 'post' | 'event'
    - title: string | null
    - content: string
    - author: {
        id: string,
        name: string,
        phone: string
      }
    - media: string[] (Storage URLs)
    - tags: string[]
    - location: string | null
    - eventDate: timestamp | null (events only)
    - isOfficial: boolean
    - isPinned: boolean
    - likes: number
    - shares: number
    - createdAt: timestamp
    - updatedAt: timestamp

users/
  {phoneNumber}/
    - name: string
    - phoneNumber: string
    - isVerified: boolean
    - isAdmin: boolean
    - createdAt: timestamp
```

### Security Rules

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {

    // Feeds - Read: All, Write: Authenticated
    match /feeds/{feedId} {
      allow read: if true;
      allow create: if request.auth != null &&
                       request.auth.token.phone_number != null;
      allow update, delete: if request.auth != null &&
                               (resource.data.author.id == request.auth.uid ||
                                get(/databases/$(database)/documents/users/$(request.auth.uid)).data.isAdmin == true);
    }

    // Users - Read: Own only, Write: Own only
    match /users/{userId} {
      allow read, write: if request.auth != null &&
                            request.auth.uid == userId;
      allow read: if get(/databases/$(database)/documents/users/$(request.auth.uid)).data.isAdmin == true;
    }
  }
}
```

---

## 🎨 UI/UX Design

### Color Scheme (Dark Navy Blue)
- Primary: `#1E3A8A` (Dark Navy Blue)
- Accent: `#10B981` (Emerald Green - for events)
- Background: `#F8FAFC` (Light slate)
- Text: `#0F172A` (Very dark navy)

### Feed Card Design
```
┌─────────────────────────────────────┐
│  👤 Author Name  [VERIFIED] [EVENT] │
│     2h ago • Humnabad               │
├─────────────────────────────────────┤
│  Title (if exists)                  │
│  Content text here...               │
│                                     │
│  [Image Gallery - if media]         │
│                                     │
│  #tag1 #tag2 #tag3                 │
├─────────────────────────────────────┤
│  ♥ 234    🔗 Share                 │
└─────────────────────────────────────┘
```

### Event Badge
- Emerald green pill: "EVENT"
- Shows event date below author
- Pin icon if pinned to top

---

## 📱 Features Breakdown

### Phase 1: Core Viewing (Week 1)
- [x] Feed display with mock data
- [x] Dark navy theme
- [ ] Session-based likes
- [ ] Native share
- [ ] Event/Post filtering

### Phase 2: Authentication (Week 2)
- [ ] Firebase phone auth setup
- [ ] Auth modal component
- [ ] Protected create post flow
- [ ] User profile storage

### Phase 3: Create Post (Week 3)
- [ ] Create post form
- [ ] Image upload to Storage
- [ ] Tag auto-suggestions
- [ ] Post validation & submission

### Phase 4: Admin & Polish (Week 4)
- [ ] Admin panel basics
- [ ] Event creation (admin)
- [ ] Pin/delete functionality
- [ ] Security rules deployment
- [ ] Testing & bug fixes

---

## 🚀 Deployment Checklist

### Pre-launch
- [ ] Firebase project setup
- [ ] Environment variables configured
- [ ] Firestore indexes created
- [ ] Security rules deployed
- [ ] Storage CORS configured
- [ ] Domain connected

### Launch
- [ ] Deploy to Firebase Hosting
- [ ] SSL certificate active
- [ ] Analytics integrated (optional)
- [ ] Error tracking (Sentry/LogRocket)

### Post-launch
- [ ] Monitor Firestore usage
- [ ] Collect user feedback
- [ ] Plan Phase 2 features:
  - Internal tag filtering
  - User profiles
  - Notification system
  - Events RSVP

---

## 💡 Key Decisions

### Why Session-based Likes?
- **Pro:** No login friction for casual viewers
- **Pro:** Simple implementation
- **Con:** Not persistent across sessions
- **Solution:** Display as "impressions" not personal likes

### Why External Tags?
- **Pro:** Reduces internal complexity
- **Pro:** No tag page maintenance
- **Con:** No internal tag analytics
- **Future:** Add internal tags when content > 500 posts

### Why Phone Auth?
- **Pro:** Quick signup (India-friendly)
- **Pro:** No password management
- **Pro:** Verified real users
- **Con:** SMS costs (Firebase free tier: 10k/month)

### Events vs Posts Segregation
- **Strategy:** Single collection, type-based filtering
- **Display:**
  - Events pinned at top (if active/upcoming)
  - Filter toggle: All | Posts | Events
  - Event badge + green color coding

---

## 📊 Success Metrics (MVP)

- **Week 1:** 100+ active viewers
- **Week 2:** 20+ posts created
- **Week 4:** 50+ daily active users
- **Month 1:** 500+ posts, 10+ events

---

## 🔒 Content Moderation (MVP)

### Automated
- Basic profanity filter
- Image content safety (Cloud Vision API - optional)
- Duplicate post detection

### Manual (Admin)
- Review flagged posts
- Delete inappropriate content
- Ban repeat offenders (future)

---

## 🛠️ Tech Stack Summary

- **Frontend:** React 18 + TypeScript + Vite
- **Styling:** SCSS Modules
- **Backend:** Firebase (Firestore + Auth + Storage + Hosting)
- **Auth:** Firebase Phone Authentication
- **State:** React hooks (useState, useContext)
- **Routing:** React Router v6
- **Icons:** HeroIcons v2
- **Image Upload:** Firebase Storage
- **Share:** Web Share API / Clipboard

---

## Next Steps for Development

1. ✅ Update theme to dark navy blue
2. Implement session-based like system
3. Build phone auth modal
4. Create post form with image upload
5. Add event creation (admin only)
6. Deploy security rules
7. Test on mobile devices
8. Launch! 🚀
