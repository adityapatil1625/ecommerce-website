# Humnabad Community Platform

A modern, community-driven web platform connecting the people of Humnabad through daily feeds, events, and local information.

## Overview

The Humnabad Site is a comprehensive platform designed to keep the Humnabad community connected through:
- **Community Feeds** - Daily updates and local news from verified members
- **Events** - Official announcements for festivals and cultural events
- **Villages Directory** - Information about local villages with detailed pages
- **Places Guide** - Categorized local businesses, temples, and tourist spots
- **Multi-language Support** - Built-in internationalization

## Tech Stack

- **Frontend:** React 18 + TypeScript
- **Build Tool:** Vite
- **Styling:** SCSS Modules
- **Backend:** Firebase (Firestore, Authentication, Storage, Hosting)
- **Routing:** React Router v6
- **Animations:** Framer Motion
- **Internationalization:** i18next + react-i18next
- **Icons:** React Icons
- **Carousel:** Swiper
- **CI/CD:** GitLab CI with SAST security scanning

## Features

### Feed System
- **Daily Posts** - Community members share local updates (requires phone authentication)
- **Event Announcements** - Admin-only official events with emerald green badges
- **Session-based Likes** - Engage without login required
- **Native Share** - Web Share API integration with clipboard fallback
- **Event/Post Filtering** - Toggle between all feeds, posts only, or events only

### Authentication
- **Open Viewing** - Browse all content without login
- **Phone Authentication** - Firebase OTP-based auth for posting
- **Admin Controls** - Protected event creation and moderation features

### Design
- **Theme:** Dark navy blue (`#1E3A8A`) with emerald green accents
- **Mobile-first** - Responsive design optimized for mobile devices
- **Code Splitting** - Lazy-loaded routes for optimal performance

## Project Structure

```
humnabad-site/
├── src/
│   ├── components/          # Reusable UI components
│   │   ├── common/         # Shared components (Loading, Buttons, etc.)
│   │   ├── feed/           # Feed-related components
│   │   ├── home/           # Home page components
│   │   ├── layout/         # Layout components (Header, Footer, etc.)
│   │   ├── places/         # Places page components
│   │   ├── villages/       # Village components
│   │   └── contact/        # Contact form components
│   ├── pages/              # Route pages
│   │   ├── Home.tsx
│   │   ├── Feeds.tsx
│   │   ├── Events.tsx
│   │   ├── Villages.tsx
│   │   ├── VillageDetail.tsx
│   │   ├── Places.tsx
│   │   ├── About.tsx
│   │   └── Contact.tsx
│   ├── contexts/           # React Context providers
│   ├── hooks/              # Custom React hooks
│   ├── data/               # Static data and mock data
│   ├── i18n/               # Internationalization
│   │   └── locales/        # Translation files
│   ├── styles/             # Global SCSS
│   │   ├── abstracts/      # Variables, mixins, functions
│   │   └── base/           # Base styles, resets
│   ├── types/              # TypeScript type definitions
│   ├── utils/              # Helper functions
│   ├── config/             # App configuration
│   ├── App.tsx             # Main app component with routes
│   └── main.tsx            # Application entry point
├── public/                 # Static assets
├── .env.example            # Environment variables template
├── index.html              # HTML entry point
├── vite.config.ts          # Vite configuration
├── tsconfig.json           # TypeScript configuration
└── package.json            # Dependencies and scripts
```

## Getting Started

### Prerequisites

- Node.js (v18 or higher)
- npm or yarn
- Firebase account

### Installation

1. **Clone the repository**
   ```bash
   git clone https://gitlab.com/paidcoders/humnabad.in/humnabad-site.git
   cd humnabad-site
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure environment variables**
   ```bash
   cp .env.example .env
   ```

   Edit `.env` and add your Firebase configuration:
   ```env
   VITE_FIREBASE_API_KEY=your_api_key_here
   VITE_FIREBASE_AUTH_DOMAIN=your_project_id.firebaseapp.com
   VITE_FIREBASE_PROJECT_ID=your_project_id
   VITE_FIREBASE_STORAGE_BUCKET=your_project_id.appspot.com
   VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
   VITE_FIREBASE_APP_ID=your_app_id
   ```

4. **Start development server**
   ```bash
   npm run dev
   ```

   The app will be available at `http://localhost:5173`

### Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production (TypeScript compilation + Vite build)
- `npm run preview` - Preview production build locally
- `npm run lint` - Run ESLint

## Firebase Setup

### Firestore Structure

```
feeds/
  {feedId}/
    - type: 'post' | 'event'
    - title: string | null
    - content: string
    - author: { id, name, phone }
    - media: string[] (Storage URLs)
    - tags: string[]
    - location: string | null
    - eventDate: timestamp | null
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

Configure Firestore security rules to:
- Allow all users to read feeds
- Require authentication for creating posts
- Allow authors and admins to update/delete their own posts
- Protect user data with proper access controls

## Deployment

### Build for Production

```bash
npm run build
```

The optimized build will be in the `dist/` directory.

### Deploy to Firebase Hosting

```bash
firebase deploy
```

## Contributing

1. Create a feature branch
2. Make your changes
3. Run linting and tests
4. Submit a merge request

## License

This project is private and proprietary.

## Contact

For questions or support, visit the [Contact page](src/pages/Contact.tsx) or reach out to the maintainers.
