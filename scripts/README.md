# Humnabad Sample Data Seeding Scripts

This directory contains scripts to populate your Firestore database with realistic sample data for testing and development.

## 📋 Overview

### seedPosts.ts
Creates **50 realistic sample posts** for the Humnabad community platform with:
- **35 General Posts (70%)** - Community updates, local news, discussions
- **10 Events (20%)** - Upcoming village fairs, sports tournaments, workshops
- **5 Announcements (10%)** - Official notices, schedules, important information

## 🎯 Features

### Realistic Data
- **10 diverse user profiles** representing different villages
- **Authentic Kannada and English content** reflecting local language usage
- **Actual village names** from Humnabad taluk (Dakulgi, Jalasangi, Itga, etc.)
- **Relevant tags** for better searchability and filtering
- **Multiple images per post** using high-quality Unsplash images
- **Proper timestamps** distributed over the last 30 days
- **Realistic engagement metrics** (likes, shares) based on post type

### Content Variety
Posts cover diverse topics:
- 🌾 Agriculture and farming updates
- 🏥 Health camps and medical services
- 🎓 Education and training programs
- 🏛️ Infrastructure development
- 🎭 Cultural events and festivals
- 🌳 Environmental initiatives
- 💼 Employment and business opportunities
- 🚌 Transport and public services
- ⚽ Sports and youth activities
- 👥 Community welfare programs

## 🚀 Usage

### Prerequisites
1. Ensure you have Firebase credentials configured in your `.env` file:
   ```env
   VITE_FIREBASE_API_KEY=your_api_key
   VITE_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
   VITE_FIREBASE_PROJECT_ID=your_project_id
   VITE_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
   VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
   VITE_FIREBASE_APP_ID=your_app_id
   ```

2. Make sure you have write access to the Firestore database

### Running the Seed Script

```bash
# Using npm
npm run seed:posts

# Or directly with tsx
npx tsx scripts/seedPosts.ts
```

### What to Expect

The script will:
1. Connect to your Firebase project
2. Create 50 posts in the `posts` collection
3. Display progress for each post created
4. Show a summary at the end

Example output:
```
🌱 Starting to seed posts...

✅ [1/50] Created post: Beautiful sunrise at Dakulgi lake this morning...
✅ [2/50] Created post: ಹುಮನಾಬಾದ ಮಾರುಕಟ್ಟೆಯಲ್ಲಿ ತಾಜಾ ತರಕಾರಿಗಳು...
✅ [3/50] Created event: Annual Humnabad Village Fair 2025...
...

🎉 Seeding completed!
✅ Successfully created: 50 posts
❌ Failed: 0 posts

Breakdown:
  - General Posts: 35
  - Events: 10
  - Announcements: 5

✨ All done! You can now test the feed features.
```

## 📊 Data Structure

Each post includes:
- `type`: 'post', 'event', or 'announcement'
- `authorId`, `authorName`, `authorPhoto`: User information
- `village`: Author's village name
- `title`: Title for events (null for regular posts)
- `content`: Main post content (up to 1000 characters)
- `media`: Array of image URLs (0-4 images)
- `tags`: Relevant tags for filtering
- `language`: 'en' (English) or 'kn' (Kannada)
- `location`: Specific location within the village
- `isOfficial`: Boolean for admin/official posts
- `isPinned`: Boolean for pinned posts
- `status`: 'approved' (all sample posts are pre-approved)
- `likes`, `shares`, `reports`: Engagement metrics
- `createdAt`, `updatedAt`, `approvedAt`: Timestamps

### Event-specific Fields
- `eventStartDate`: Event start timestamp
- `eventEndDate`: Event end timestamp
- `eventVenue`: Event location details

## 🧪 Testing Coverage

The sample data helps you test:

### Feed Features
- ✅ Mixed content types (posts, events, announcements)
- ✅ Image gallery (posts with 0-4 images)
- ✅ Bilingual content (Kannada and English)
- ✅ Tag-based filtering
- ✅ Village-based filtering
- ✅ Date sorting and pagination
- ✅ Engagement metrics display

### Event Features
- ✅ Event listing and details
- ✅ Date range display
- ✅ Venue information
- ✅ Multi-day events

### Search & Filter
- ✅ Tag search
- ✅ Village filter
- ✅ Content type filter
- ✅ Language toggle

### User Experience
- ✅ Loading states
- ✅ Empty states
- ✅ Infinite scroll
- ✅ Image optimization
- ✅ Responsive design

## 🔄 Re-running the Script

**Warning**: Running the script multiple times will create duplicate posts.

If you want to start fresh:
1. Delete existing posts from Firestore console
2. Run the seed script again

## 🛠️ Customization

### Modifying Sample Data

Edit `scripts/seedPosts.ts` to:
- Add more sample users
- Create different post content
- Adjust the ratio of post types
- Change engagement metrics
- Add custom tags

### Adding More Posts

To add more sample posts, simply append to the `samplePosts` array:

```typescript
{
  type: 'post',
  authorIndex: 0, // Use existing author index
  title: null,
  content: 'Your content here',
  media: ['image-url-1', 'image-url-2'],
  tags: ['tag1', 'tag2'],
  location: 'Location name',
  language: 'en',
}
```

## 📝 Sample User Accounts

The script uses these sample user profiles:

| ID | Name | Village | Role |
|----|------|---------|------|
| user1 | Rajesh Kumar | Humnabad Rural | User |
| user2 | Priya Sharma | Dakulgi | User |
| user3 | Mohammed Ali | Jalasangi | User |
| user4 | Anita Desai | Itga | User |
| user5 | Suresh Patil | Madargaon | User |
| admin1 | Humnabad Admin | Humnabad Rural | Admin |
| user6 | Lakshmi Reddy | Sedol | User |
| user7 | Amit Verma | Sitalgera | User |
| user8 | Geeta Bai | Udbal | User |
| user9 | Prakash Naik | Warwatti | User |
| user10 | Sunita Devi | Rampur | User |

## 🖼️ Images

All images are sourced from [Unsplash](https://unsplash.com/) and are:
- High-quality and royalty-free
- Relevant to the post content
- Optimized for web display
- Served via CDN (fast loading)

## 🐛 Troubleshooting

### "Firebase: Error (auth/invalid-api-key)"
- Check your `.env` file has correct Firebase credentials
- Ensure environment variables are loaded properly

### "Permission denied"
- Verify Firestore security rules allow write access
- Check if you're authenticated with proper permissions

### "Module not found"
- Run `npm install` to ensure all dependencies are installed
- Make sure you're in the project root directory

### Script runs but no posts appear
- Check Firestore console to verify posts were created
- Verify your app is reading from the correct Firebase project
- Check if posts have `status: 'approved'`

## 📚 Additional Resources

- [Firebase Firestore Documentation](https://firebase.google.com/docs/firestore)
- [Humnabad Project Architecture](../docs/PROJECT_ARCHITECTURE.md)
- [Post Type Definitions](../src/types/post.ts)

## 🤝 Contributing

To add more sample data:
1. Follow the existing data structure
2. Ensure content is realistic and appropriate
3. Test the script thoroughly before committing
4. Update this README if you add new features

---

**Note**: This script is for development and testing purposes only. Do not run this on production databases without proper backup and review.
