import { collection, getDocs, query, limit, orderBy } from 'firebase/firestore';
import { db } from '@/config/firebase';
import { User } from '@/types/user';
import { UserRole, UserStatus, VerificationType } from '@/types/enums';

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
        bio: data.bio || null,
        location: data.location || '',
        dateOfBirth: data.dateOfBirth || null,
        gender: data.gender || null,
        isPrivate: data.isPrivate || false,

        // Role-based access control
        role: data.role || UserRole.USER,
        status: data.status || UserStatus.ACTIVE,

        // Verification
        isVerified: data.isVerified || false,
        verificationType: data.verificationType || VerificationType.NONE,
        verifiedAt: data.verifiedAt || null,
        verifiedBy: data.verifiedBy || null,

        // Legacy field
        isAdmin: data.isAdmin || false,

        // Business ownership
        businessId: data.businessId || null,
        hasPendingBusinessRegistration: data.hasPendingBusinessRegistration || false,

        // Community engagement
        followedVillages: data.followedVillages || [],
        followedUsers: data.followedUsers || [],
        totalPosts: data.totalPosts || 0,
        totalListings: data.totalListings || 0,

        // Preferences
        emailNotifications: data.emailNotifications !== undefined ? data.emailNotifications : true,
        pushNotifications: data.pushNotifications !== undefined ? data.pushNotifications : true,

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
