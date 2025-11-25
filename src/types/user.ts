import { Timestamp } from 'firebase/firestore';
import { UserRole, UserStatus, VerificationType } from './enums';

export interface User {
  uid: string;
  name: string;
  email: string | null;
  phoneNumber: string | null;
  photoURL: string | null;
  bio: string | null;
  location: string; // village name
  dateOfBirth: Timestamp | null; // optional date of birth
  gender: string | null;
  isPrivate: boolean; // hide contact info

  // Role-based access control
  roles: UserRole[]; // Array of roles: ['user'], ['user', 'admin'], ['user', 'business_owner'], etc.
  status: UserStatus; // active, inactive, suspended, pending_verification

  /** @deprecated Use roles array instead. Kept for backward compatibility during migration. */
  role?: UserRole;

  // Verification
  isVerified: boolean; // Quick check for verified status
  verificationType: VerificationType; // How user was verified
  verifiedAt: Timestamp | null; // When verification was completed
  verifiedBy: string | null; // Admin UID who verified (if manual)

  // Legacy field - keep for backward compatibility during migration
  isAdmin?: boolean; // @deprecated - use role === UserRole.ADMIN instead

  // Preferences
  emailNotifications: boolean;
  pushNotifications: boolean;

  // Activity Stats (optional)
  totalPosts?: number;
  totalListings?: number;

  // Metadata
  createdAt: Timestamp;
  lastActive: Timestamp;
  updatedAt: Timestamp;
}

export interface UserProfile extends Omit<User, 'createdAt' | 'lastActive' | 'updatedAt' | 'verifiedAt'> {
  createdAt: Date;
  lastActive: Date;
  updatedAt: Date;
  verifiedAt: Date | null;
  emailNotifications: boolean;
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
  phoneNumber?: string; // <-- ADD THIS LINE
  email?: string | null;  // <-- ADD THIS LINE
  name?: string;
  bio?: string;
  location?: string;
  photoURL?: string;
  dateOfBirth?: Date;
  gender?: string;
  isPrivate?: boolean;
  emailNotifications?: boolean;
  pushNotifications?: boolean;
}

export interface UpdateUserRoleData {
  /** @deprecated Use rolesToAdd/rolesToRemove instead */
  role?: UserRole;
  rolesToAdd?: UserRole[]; // Roles to add to user
  rolesToRemove?: UserRole[]; // Roles to remove from user
  updatedBy: string; // Admin UID who made the change
}

export interface VerifyUserData {
  verificationType: VerificationType;
  verifiedBy: string; // Admin UID
}
