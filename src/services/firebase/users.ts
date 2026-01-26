import { collection, getDocs, query, where, limit, doc, getDoc, updateDoc, setDoc, Timestamp } from 'firebase/firestore';
import { db } from '@/config/firebase';
import { User } from '@/types/user';
import { UserRole, UserStatus } from '@/types/enums';

/**
 * Get a single user by UID
 * @param uid User ID
 * @returns User object or null if not found
 */
export const getUserById = async (uid: string): Promise<User | null> => {
  try {
    const userRef = doc(db, 'users', uid);
    const userSnap = await getDoc(userRef);

    if (!userSnap.exists()) {
      return null;
    }

    const data = userSnap.data();
    return {
      uid: userSnap.id,
      name: data.name || 'Unknown User',
      email: data.email || null,
      phoneNumber: data.phoneNumber || null,
      photoURL: data.photoURL || null,
      location: data.location || '',
      dateOfBirth: data.dateOfBirth || null,
      gender: data.gender || null,
      roles: data.roles || [UserRole.USER],
      status: data.status || UserStatus.ACTIVE,
      isVerified: data.isVerified || false,
      verificationType: data.verificationType || 'none',
      verifiedAt: data.verifiedAt || null,
      verifiedBy: data.verifiedBy || null,
      createdAt: data.createdAt || null,
      lastActive: data.lastActive || null,
      updatedAt: data.updatedAt || null,
    };
  } catch (error) {
    console.error('Error fetching user:', error);
    return null;
  }
};

/**
 * Search users by name (for auto-suggestions)
 * @param searchTerm Search query string
 * @param maxResults Maximum number of results to return
 * @returns Array of matching users
 */
export const searchUsersByName = async (searchTerm: string, maxResults: number = 10): Promise<User[]> => {
  if (!searchTerm || searchTerm.length < 2) {
    return [];
  }

  try {
    const usersRef = collection(db, 'users');
    const q = query(usersRef, limit(100)); // Fetch more to filter client-side
    const querySnapshot = await getDocs(q);

    const lowerSearch = searchTerm.toLowerCase();
    const matchingUsers: User[] = [];

    querySnapshot.forEach((doc) => {
      const data = doc.data();
      const name = (data.name || '').toLowerCase();
      const email = (data.email || '').toLowerCase();
      const location = (data.location || '').toLowerCase();

      // Check if search term matches name, email, or location
      if (name.includes(lowerSearch) || email.includes(lowerSearch) || location.includes(lowerSearch)) {
        matchingUsers.push({
          uid: doc.id,
          name: data.name || 'Unknown User',
          email: data.email || null,
          phoneNumber: data.phoneNumber || null,
          photoURL: data.photoURL || null,
          location: data.location || '',
          dateOfBirth: data.dateOfBirth || null,
          gender: data.gender || null,
          roles: data.roles || [UserRole.USER],
          status: data.status || UserStatus.ACTIVE,
          isVerified: data.isVerified || false,
          verificationType: data.verificationType || 'none',
          verifiedAt: data.verifiedAt || null,
          verifiedBy: data.verifiedBy || null,
          createdAt: data.createdAt || null,
          lastActive: data.lastActive || null,
          updatedAt: data.updatedAt || null,
        });
      }
    });

    // Return top matches
    return matchingUsers.slice(0, maxResults);
  } catch (error) {
    console.error('Error searching users:', error);
    return [];
  }
};

/**
 * Normalize phone number to get the last 10 digits
 */
const normalizePhoneNumber = (phone: string): string => {
  // Remove all non-digit characters
  const digits = phone.replace(/\D/g, '');
  // Take last 10 digits (handles both "1234567890" and "911234567890")
  return digits.slice(-10);
};

export const userExistsPhoneOnly = async (phoneNumber: string, excludeUid?: string): Promise<boolean> => {
  if (!phoneNumber) return false;

  // Normalize to last 10 digits
  const normalized = normalizePhoneNumber(phoneNumber);

  if (normalized.length !== 10) {
    return false; // Invalid phone number
  }

  // Query all possible formats this phone could be stored as
  const phoneNumbersToCheck: string[] = [
    normalized,              // "1234567890"
    `+91${normalized}`,      // "+911234567890"
    `91${normalized}`,       // "911234567890" (without +)
  ];

  const uniquePhoneNumbers = [...new Set(phoneNumbersToCheck)];

  try {
    const q = query(
      collection(db, 'users'),
      where('phoneNumber', 'in', uniquePhoneNumbers)
    );

    const snapshot = await getDocs(q);

    // If excludeUid is provided, filter out the current user
    if (excludeUid && !snapshot.empty) {
      const otherUsers = snapshot.docs.filter(doc => doc.id !== excludeUid);
      return otherUsers.length > 0;
    }

    return !snapshot.empty;
  } catch (err) {
    console.error('Error checking phone:', err);
    return false;
  }
};

// src/services/customCreateUser.ts



export interface RegistrationUserData {
  uid: string;
  fullName: string;
  phoneNumber: string;
  gender?: string;
  dateOfBirth?: Timestamp;
  village: string;
}

export const customCreateOrUpdateUser = async (data: RegistrationUserData) => {
  if (!data.uid) throw new Error("Missing UID");

  const userRef = doc(db, "users", data.uid);
  const userSnap = await getDoc(userRef);

  const baseData: any = {
    name: data.fullName,
    phoneNumber: data.phoneNumber,
    location: data.village,
    isVerified: false,
    roles: [UserRole.USER],
    status: UserStatus.ACTIVE,
    updatedAt: new Date(),
  };

  // Only add gender and dateOfBirth if provided (for profile completion)
  if (data.gender) {
    baseData.gender = data.gender;
  }
  if (data.dateOfBirth) {
    baseData.dateOfBirth = data.dateOfBirth;
  }

  if (userSnap.exists()) {
    // Update existing user
    await updateDoc(userRef, baseData);
  } else {
    // Create new user
    const userData = {
      ...baseData,
      createdAt: new Date(),
      uid: data.uid,
    };
    await setDoc(userRef, userData);
  }

  return true;
};


export const updateUserProfile = async (uid: string, data: any) => {
  await setDoc(doc(db, "users", uid), data, { merge: true });
};