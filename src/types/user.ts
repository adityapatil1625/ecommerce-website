import { Timestamp } from 'firebase/firestore';
import { UserRole, UserStatus } from './enums';

export interface User {
  uid: string;
  name: string;
  email: string | null;
  phoneNumber: string | null;
  photoURL: string | null;
  location: string; // village name
  dateOfBirth: Timestamp | null; // optional date of birth
  gender: string | null;

  // Role-based access control
  roles: UserRole[];
  status: UserStatus;

  // Activity Stats (optional)
  totalPosts?: number;
  totalListings?: number;

  // Metadata
  createdAt: Timestamp;
  lastActive: Timestamp;
  updatedAt: Timestamp;
}

export interface UserProfile extends Omit<User, 'createdAt' | 'lastActive' | 'updatedAt'> {
  createdAt: Date;
  lastActive: Date;
  updatedAt: Date;
}

export interface CreateUserData {
  uid: string;
  name: string;
  email: string | null;
  phoneNumber: string | null;
  photoURL: string | null;
  location: string;
  gender?: string | null;
}

export interface UpdateUserData {
  phoneNumber?: string;
  email?: string | null;
  name?: string;
  location?: string;
  photoURL?: string;
  dateOfBirth?: Date;
  gender?: string;
  emailNotifications?: boolean;
}

export interface UpdateUserRoleData {
  rolesToAdd?: UserRole[]; // Roles to add to user
  rolesToRemove?: UserRole[]; // Roles to remove from user
  updatedBy: string; // Admin UID who made the change
}
