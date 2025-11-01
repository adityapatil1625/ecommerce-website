import { collection, getDocs, query, limit, orderBy, doc, getDoc } from 'firebase/firestore';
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
      bio: data.bio || null,
      location: data.location || '',
      dateOfBirth: data.dateOfBirth || null,
      gender: data.gender || null,
      isPrivate: data.isPrivate || false,
      role: data.role || UserRole.USER,
      status: data.status || UserStatus.ACTIVE,
      isVerified: data.isVerified || false,
      verificationType: data.verificationType || VerificationType.NONE,
      verifiedAt: data.verifiedAt || null,
      verifiedBy: data.verifiedBy || null,
      isAdmin: data.isAdmin || false,
      businessId: data.businessId || null,
      hasPendingBusinessRegistration: data.hasPendingBusinessRegistration || false,
      followedVillages: data.followedVillages || [],
      followedUsers: data.followedUsers || [],
      totalPosts: data.totalPosts || 0,
      totalListings: data.totalListings || 0,
      emailNotifications: data.emailNotifications !== undefined ? data.emailNotifications : true,
      pushNotifications: data.pushNotifications !== undefined ? data.pushNotifications : true,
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
          bio: data.bio || null,
          location: data.location || '',
          dateOfBirth: data.dateOfBirth || null,
          gender: data.gender || null,
          isPrivate: data.isPrivate || false,
          role: data.role || UserRole.USER,
          status: data.status || UserStatus.ACTIVE,
          isVerified: data.isVerified || false,
          verificationType: data.verificationType || VerificationType.NONE,
          verifiedAt: data.verifiedAt || null,
          verifiedBy: data.verifiedBy || null,
          isAdmin: data.isAdmin || false,
          businessId: data.businessId || null,
          hasPendingBusinessRegistration: data.hasPendingBusinessRegistration || false,
          followedVillages: data.followedVillages || [],
          followedUsers: data.followedUsers || [],
          totalPosts: data.totalPosts || 0,
          totalListings: data.totalListings || 0,
          emailNotifications: data.emailNotifications !== undefined ? data.emailNotifications : true,
          pushNotifications: data.pushNotifications !== undefined ? data.pushNotifications : true,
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
