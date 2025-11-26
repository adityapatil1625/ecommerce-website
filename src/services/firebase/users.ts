import { collection, getDocs, query, where, limit, orderBy, doc, getDoc, updateDoc, setDoc } from 'firebase/firestore';
import { db } from '@/config/firebase';
import { User } from '@/types/user';
import { UserRole, UserStatus } from '@/types/enums';

/**
 * Get all users from Firestore
 * @param maxResults Maximum number of users to fetch
 * @returns Array of users
 */
export const getUsers = async (maxResults: number = 100): Promise<User[]> => {
  try {
    const usersRef = collection(db, 'users');
    const q = query(usersRef, orderBy('createdAt', 'desc'), limit(maxResults));
    const querySnapshot = await getDocs(q);

    const users: User[] = [];
    querySnapshot.forEach((doc) => {
      const data = doc.data();
      users.push({
        uid: doc.id,
        name: data.name || 'Unknown User',
        email: data.email || null,
        phoneNumber: data.phoneNumber || null,
        photoURL: data.photoURL || null,
        location: data.location || '',
        dateOfBirth: data.dateOfBirth || null,
        gender: data.gender || null,

        // Role-based access control
        roles: data.roles || [UserRole.USER],
        status: data.status || UserStatus.ACTIVE,

        // Metadata
        createdAt: data.createdAt || null,
        lastActive: data.lastActive || null,
        updatedAt: data.updatedAt || null,
      });
    });

    return users;
  } catch (error) {
    console.error('Error fetching users:', error);
    return [];
  }
};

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

export const userExistsPhoneOnly = async (phoneNumber: string): Promise<boolean> => {
  if (!phoneNumber) return false;

  const phoneNumbersToCheck: string[] = [];

  if (phoneNumber.startsWith('+91')) {
    phoneNumbersToCheck.push(phoneNumber);
    phoneNumbersToCheck.push(phoneNumber.substring(3));
  } else if (phoneNumber.startsWith('+')) {
    phoneNumbersToCheck.push(phoneNumber);
  } else {
    phoneNumbersToCheck.push(phoneNumber);
    phoneNumbersToCheck.push(`+91${phoneNumber}`);
  }

  const uniquePhoneNumbers = [...new Set(phoneNumbersToCheck)];

  try {
    const q = query(
      collection(db, 'users'),
      where('phoneNumber', 'in', uniquePhoneNumbers)
    );

    const snapshot = await getDocs(q);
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
  gender: string;
  dateOfBirth: Date;
  village: string;
}

export const customCreateOrUpdateUser = async (data: RegistrationUserData) => {
  if (!data.uid) throw new Error("Missing UID");

  const userRef = doc(db, "users", data.uid);
  const userSnap = await getDoc(userRef);

  const baseData = {
    name: data.fullName,
    phoneNumber: data.phoneNumber,
    gender: data.gender,
    dateOfBirth: data.dateOfBirth,
    location: data.village,
    isVerified: false,
    roles: [UserRole.USER],
    status: UserStatus.ACTIVE,
    updatedAt: new Date(),
  };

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