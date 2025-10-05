import { Timestamp } from 'firebase/firestore';

export interface User {
  uid: string;
  name: string;
  email: string | null;
  phoneNumber: string | null;
  photoURL: string | null;
  bio: string | null;
  location: string; // village name
  dateOfBirth: Timestamp | null; // optional date of birth
  isPrivate: boolean; // hide contact info
  isAdmin: boolean;
  isVerified: boolean;
  followedVillages: string[]; // village IDs
  followedUsers: string[]; // user IDs
  totalPosts: number;
  totalListings: number;
  emailNotifications: boolean;
  createdAt: Timestamp;
  lastActive: Timestamp;
}

export interface UserProfile extends Omit<User, 'createdAt' | 'lastActive'> {
  createdAt: Date;
  lastActive: Date;
}

export interface CreateUserData {
  uid: string;
  name: string;
  email: string | null;
  phoneNumber: string | null;
  photoURL: string | null;
  location: string;
}

export interface UpdateUserData {
  name?: string;
  bio?: string;
  location?: string;
  photoURL?: string;
  dateOfBirth?: Date;
  isPrivate?: boolean;
  emailNotifications?: boolean;
}
