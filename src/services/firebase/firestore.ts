import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  addDoc,
  query,
  where,
  orderBy,
  limit,
  startAfter,
  DocumentSnapshot,
  Timestamp,
  serverTimestamp,
  increment,
  writeBatch,
} from "firebase/firestore";
import { db } from "@config/firebase";
import { User, CreateUserData, UpdateUserData } from "@/types/user";
import { Post, CreatePostData, UpdatePostData } from "@/types/post";
import {
  Listing,
  CreateListingData,
  UpdateListingData,
} from "@/types/marketplace";
import { BusinessStatus, PostStatus, UserRole, UserStatus } from "@/types/enums";
import { SharePlatform } from "@/types/feed";

// ========== HELPER FUNCTIONS ==========

/**
 * Safely get timestamp in milliseconds from Firestore Timestamp or Date
 */
const getTimeInMillis = (timestamp: any): number => {
  if (!timestamp) return 0;
  if (typeof timestamp === 'object' && 'toMillis' in timestamp && typeof timestamp.toMillis === 'function') {
    return timestamp.toMillis();
  }
  if (timestamp instanceof Date) {
    return timestamp.getTime();
  }
  return 0;
};

// ========== USER OPERATIONS ==========

export const createUser = async (userData: CreateUserData): Promise<void> => {
  const userRef = doc(db, "users", userData.uid);

  const newUser: Omit<User, "createdAt" | "lastActive" | "updatedAt"> = {
    ...userData,
    gender: userData.gender ?? null,
    dateOfBirth: null,
    roles: [UserRole.USER],
    status: UserStatus.ACTIVE,
  };

  await setDoc(userRef, {
    ...newUser,
    createdAt: serverTimestamp(),
    lastActive: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
};

export const getUser = async (uid: string): Promise<User | null> => {
  const userRef = doc(db, "users", uid);
  const userSnap = await getDoc(userRef);

  if (userSnap.exists()) {
    return { ...userSnap.data(), uid: userSnap.id } as User;
  }

  return null;
};

export const updateUser = async (
  uid: string,
  updates: UpdateUserData
): Promise<void> => {
  const userRef = doc(db, "users", uid);

  // 1. Get the current user data BEFORE updating (to compare old vs new values)
  const user = await getUser(uid);

  // 2. Update the user document
  await updateDoc(userRef, {
    ...updates,
    lastActive: serverTimestamp(),
  });

  // 3. If name is updated, propagate changes to all posts by this user
  if (updates.name && updates.name !== user?.name) {
    try {
      const postsRef = collection(db, "posts");
      const q = query(postsRef, where("authorId", "==", uid));
      const querySnapshot = await getDocs(q);

      if (!querySnapshot.empty) {
        const batch = writeBatch(db);
        let operationCount = 0;

        querySnapshot.forEach((doc) => {
          batch.update(doc.ref, { authorName: updates.name });
          operationCount++;
        });

        if (operationCount > 0) {
          await batch.commit();
        }
      }
    } catch (error) {
      console.error("Error updating user posts with new name:", error);
    }
  }

  // 4. If photoURL is updated, propagate changes to all posts by this user
  if (updates.photoURL && updates.photoURL !== user?.photoURL) {
    try {
      const postsRef = collection(db, "posts");
      const q = query(postsRef, where("authorId", "==", uid));
      const querySnapshot = await getDocs(q);

      if (!querySnapshot.empty) {
        const batch = writeBatch(db);
        let operationCount = 0;

        querySnapshot.forEach((doc) => {
          batch.update(doc.ref, { authorPhoto: updates.photoURL });
          operationCount++;
        });

        if (operationCount > 0) {
          await batch.commit();
        }
      }
    } catch (error) {
      console.error("Error updating user posts with new photo:", error);
    }
  }
};

export const updateLastActive = async (uid: string): Promise<void> => {
  const userRef = doc(db, "users", uid);
  await updateDoc(userRef, {
    lastActive: serverTimestamp(),
  });
};

export const deleteUser = async (uid: string, adminUid: string): Promise<void> => {
  if (!adminUid) {
    throw new Error("Admin user ID is required to delete a user");
  }

  // Prevent admin from deleting themselves
  if (uid === adminUid) {
    throw new Error("You cannot delete your own account");
  }

  const userRef = doc(db, "users", uid);
  await deleteDoc(userRef);
};

// ========== POST OPERATIONS ==========

export const createPost = async (
  authorId: string,
  authorName: string,
  authorPhoto: string | null,
  village: string,
  postData: CreatePostData,
  mediaUrls: string[] = [],
  videoUrl: string | null = null
): Promise<string> => {
  const postRef = doc(collection(db, "posts"));

  const newPost: Omit<Post, "id"> = {
    type: postData.type,
    authorId,
    authorName,
    authorPhoto,
    village,
    title: postData.title || null,
    content: postData.content,
    media: mediaUrls,
    videoUrl: videoUrl || null,
    tags: postData.tags || [],
    language: postData.language,
    isOfficial: false, // Only admins can set this
    isPinned: false,
    status: PostStatus.APPROVED, // Auto-approve posts
    eventDate: postData.eventDate
      ? Timestamp.fromDate(postData.eventDate)
      : null,
    eventStartDate: postData.eventStartDate
      ? Timestamp.fromDate(postData.eventStartDate)
      : null,
    eventEndDate: postData.eventEndDate
      ? Timestamp.fromDate(postData.eventEndDate)
      : null,
    eventVenue: postData.eventVenue || null,
    location: postData.location || null,
    likes: 0,
    shares: 0,
    reports: 0,
    rsvpGoing: 0,
    rsvpInterested: 0,
    createdAt: serverTimestamp() as Timestamp,
    updatedAt: serverTimestamp() as Timestamp,
    approvedAt: serverTimestamp() as Timestamp,
    approvedBy: "auto", // Auto-approved
  };

  await setDoc(postRef, newPost);

  return postRef.id;
};

export const getPost = async (postId: string): Promise<Post | null> => {
  const postRef = doc(db, "posts", postId);
  const postSnap = await getDoc(postRef);

  if (postSnap.exists()) {
    return { ...postSnap.data(), id: postSnap.id } as Post;
  }

  return null;
};

export const getPosts = async (limitCount: number = 20): Promise<Post[]> => {
  const postsRef = collection(db, "posts");

  try {
    // Try with composite index (for production)
    const q = query(
      postsRef,
      where("status", "==", "approved"),
      orderBy("createdAt", "desc"),
      limit(limitCount)
    );

    const querySnapshot = await getDocs(q);
    const posts: Post[] = [];

    querySnapshot.forEach((doc) => {
      posts.push({ ...doc.data(), id: doc.id } as Post);
    });

    return posts;
  } catch (error: any) {
    // Fallback for dev mode without indexes: fetch all and filter in memory
    if (
      error?.code === "failed-precondition" ||
      error?.message?.includes("index")
    ) {
      console.warn(
        "⚠️ Firestore index missing, using fallback query (dev mode)"
      );

      const querySnapshot = await getDocs(postsRef);
      const posts: Post[] = [];

      querySnapshot.forEach((doc) => {
        const data = doc.data() as Post;
        if (data.status === "approved") {
          posts.push({ ...data, id: doc.id });
        }
      });

      // Sort by createdAt descending
      posts.sort((a, b) => {
        return getTimeInMillis(b.createdAt) - getTimeInMillis(a.createdAt);
      });

      return posts.slice(0, limitCount);
    }

    throw error;
  }
};

// Paginated posts fetch with cursor
export const getPostsPaginated = async (
  limitCount: number = 20,
  lastDoc?: DocumentSnapshot
): Promise<{ posts: Post[]; lastDoc: DocumentSnapshot | null }> => {
  const postsRef = collection(db, "posts");

  try {
    // Try with composite index (for production)
    let q = query(
      postsRef,
      where("status", "==", "approved"),
      orderBy("createdAt", "desc"),
      limit(limitCount)
    );

    if (lastDoc) {
      q = query(
        postsRef,
        where("status", "==", "approved"),
        orderBy("createdAt", "desc"),
        startAfter(lastDoc),
        limit(limitCount)
      );
    }

    const querySnapshot = await getDocs(q);
    const posts: Post[] = [];

    querySnapshot.forEach((doc) => {
      posts.push({ ...doc.data(), id: doc.id } as Post);
    });

    const lastVisible =
      querySnapshot.docs[querySnapshot.docs.length - 1] || null;

    return { posts, lastDoc: lastVisible };
  } catch (error: any) {
    // Fallback for dev mode without indexes: fetch all and filter in memory
    if (
      error?.code === "failed-precondition" ||
      error?.message?.includes("index")
    ) {
      console.warn(
        "⚠️ Firestore index missing, using fallback query (dev mode)"
      );

      const querySnapshot = await getDocs(postsRef);
      const allPosts: Post[] = [];

      querySnapshot.forEach((doc) => {
        const data = doc.data() as Post;
        if (data.status === "approved") {
          allPosts.push({ ...data, id: doc.id });
        }
      });

      // Sort by createdAt descending
      allPosts.sort((a, b) => {
        return getTimeInMillis(b.createdAt) - getTimeInMillis(a.createdAt);
      });

      // Calculate offset based on lastDoc
      let startIndex = 0;
      if (lastDoc) {
        const lastDocId = lastDoc.id;
        const lastIndex = allPosts.findIndex((p) => p.id === lastDocId);
        startIndex = lastIndex >= 0 ? lastIndex + 1 : 0;
      }

      const posts = allPosts.slice(startIndex, startIndex + limitCount);
      const lastVisible =
        posts.length > 0
          ? querySnapshot.docs.find(
              (d) => d.id === posts[posts.length - 1].id
            ) || null
          : null;

      return { posts, lastDoc: lastVisible };
    }

    throw error;
  }
};

export const updatePost = async (
  postId: string,
  updates: UpdatePostData
): Promise<void> => {
  const postRef = doc(db, "posts", postId);
  const updateData: any = {
    ...updates,
    updatedAt: serverTimestamp(),
  };

  if (updates.eventDate) {
    updateData.eventDate = Timestamp.fromDate(updates.eventDate);
  }

  if (updates.eventStartDate) {
    updateData.eventStartDate = Timestamp.fromDate(updates.eventStartDate);
  }

  if (updates.eventEndDate) {
    updateData.eventEndDate = Timestamp.fromDate(updates.eventEndDate);
  }

  await updateDoc(postRef, updateData);
};

export const deletePost = async (
  postId: string,
  authorId: string
): Promise<void> => {
  const postRef = doc(db, "posts", postId);
  await deleteDoc(postRef);
};

export const approvePost = async (
  postId: string,
  adminUid: string
): Promise<void> => {
  const postRef = doc(db, "posts", postId);
  await updateDoc(postRef, {
    status: "approved",
    approvedAt: serverTimestamp(),
    approvedBy: adminUid,
    updatedAt: serverTimestamp(),
  });
};

export const rejectPost = async (postId: string): Promise<void> => {
  const postRef = doc(db, "posts", postId);
  await updateDoc(postRef, {
    status: "rejected",
    updatedAt: serverTimestamp(),
  });
};

// ========== MARKETPLACE OPERATIONS ==========

export const createListing = async (
  sellerId: string,
  sellerName: string,
  sellerPhone: string,
  sellerVillage: string,
  listingData: CreateListingData,
  imageUrls: string[] = []
): Promise<string> => {
  const listingRef = doc(collection(db, "marketplace"));

  const newListing: Omit<Listing, "id"> = {
    sellerId,
    sellerName,
    sellerPhone,
    sellerVillage,
    category: listingData.category,
    subcategory: listingData.subcategory,
    title: listingData.title,
    description: listingData.description,
    price: listingData.price || null,
    currency: "INR",
    images: imageUrls,
    tags: listingData.tags || [],
    language: listingData.language,
    status: "pending", // Requires admin approval
    isAvailable: true,
    views: 0,
    contacts: 0,
    reports: 0,
    createdAt: serverTimestamp() as Timestamp,
    updatedAt: serverTimestamp() as Timestamp,
    approvedAt: null,
  };

  await setDoc(listingRef, newListing);

  return listingRef.id;
};

export const getListing = async (
  listingId: string
): Promise<Listing | null> => {
  const listingRef = doc(db, "marketplace", listingId);
  const listingSnap = await getDoc(listingRef);

  if (listingSnap.exists()) {
    return { ...listingSnap.data(), id: listingSnap.id } as Listing;
  }

  return null;
};

export const updateListing = async (
  listingId: string,
  updates: UpdateListingData
): Promise<void> => {
  const listingRef = doc(db, "marketplace", listingId);
  await updateDoc(listingRef, {
    ...updates,
    updatedAt: serverTimestamp(),
  });
};

export const deleteListing = async (
  listingId: string,
): Promise<void> => {
  const listingRef = doc(db, "marketplace", listingId);
  await deleteDoc(listingRef);
};

export const approveListing = async (listingId: string): Promise<void> => {
  const listingRef = doc(db, "marketplace", listingId);
  await updateDoc(listingRef, {
    status: "approved",
    approvedAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
};

export const incrementListingViews = async (
  listingId: string
): Promise<void> => {
  const listingRef = doc(db, "marketplace", listingId);
  await updateDoc(listingRef, {
    views: increment(1),
  });
};

export const incrementListingContacts = async (
  listingId: string
): Promise<void> => {
  const listingRef = doc(db, "marketplace", listingId);
  await updateDoc(listingRef, {
    contacts: increment(1),
  });
};

// ========== LIKE/SHARE OPERATIONS ==========

export const toggleLike = async (
  userId: string,
  postId: string
): Promise<boolean> => {
  const likeRef = doc(collection(db, "likes"));
  const likesQuery = query(
    collection(db, "likes"),
    where("userId", "==", userId),
    where("postId", "==", postId),
    limit(1)
  );

  const snapshot = await getDocs(likesQuery);

  if (snapshot.empty) {
    // Add like
    await setDoc(likeRef, {
      userId,
      postId,
      createdAt: serverTimestamp(),
    });

    // Increment post likes
    const postRef = doc(db, "posts", postId);
    await updateDoc(postRef, {
      likes: increment(1),
    });

    return true; // Liked
  } else {
    // Remove like
    await deleteDoc(snapshot.docs[0].ref);

    // Decrement post likes
    const postRef = doc(db, "posts", postId);
    await updateDoc(postRef, {
      likes: increment(-1),
    });

    return false; // Unliked
  }
};

export const incrementShares = async (postId: string): Promise<void> => {
  const postRef = doc(db, "posts", postId);
  await updateDoc(postRef, {
    shares: increment(1),
  });
};

// ========== FOLLOW OPERATIONS ==========

export const followUser = async (
  followerId: string,
  userId: string
): Promise<void> => {
  const followRef = doc(collection(db, "follows"));
  await setDoc(followRef, {
    followerId,
    followingType: "user",
    followingId: userId,
    createdAt: serverTimestamp(),
  });
};

export const followVillage = async (
  followerId: string,
  villageName: string
): Promise<void> => {
  const followRef = doc(collection(db, "follows"));
  await setDoc(followRef, {
    followerId,
    followingType: "village",
    followingId: villageName,
    createdAt: serverTimestamp(),
  });
};

export const unfollowUser = async (
  followerId: string,
  userId: string
): Promise<void> => {
  const followsQuery = query(
    collection(db, "follows"),
    where("followerId", "==", followerId),
    where("followingType", "==", "user"),
    where("followingId", "==", userId),
    limit(1)
  );

  const snapshot = await getDocs(followsQuery);
  if (!snapshot.empty) {
    await deleteDoc(snapshot.docs[0].ref);
  }
};

// ========== ADMIN OPERATIONS ==========

// Get posts by status (for admin review)
export const getPostsByStatus = async (
  status: "pending" | "approved" | "rejected",
  limitCount: number = 50
): Promise<Post[]> => {
  const postsRef = collection(db, "posts");

  try {
    const q = query(
      postsRef,
      where("status", "==", status),
      orderBy("createdAt", "desc"),
      limit(limitCount)
    );

    const querySnapshot = await getDocs(q);
    const posts: Post[] = [];

    querySnapshot.forEach((doc) => {
      posts.push({ ...doc.data(), id: doc.id } as Post);
    });

    return posts;
  } catch (error: any) {
    // Fallback for dev mode without indexes
    if (
      error?.code === "failed-precondition" ||
      error?.message?.includes("index")
    ) {
      console.warn("⚠️ Admin query: using fallback (dev mode)");

      const querySnapshot = await getDocs(postsRef);
      const posts: Post[] = [];

      querySnapshot.forEach((doc) => {
        const data = doc.data() as Post;
        if (data.status === status) {
          posts.push({ ...data, id: doc.id });
        }
      });

      posts.sort((a, b) => {
        return getTimeInMillis(b.createdAt) - getTimeInMillis(a.createdAt);
      });

      return posts.slice(0, limitCount);
    }

    throw error;
  }
};

// Get pending posts (most used by admins)
export const getPendingPosts = async (
  limitCount: number = 50
): Promise<Post[]> => {
  return getPostsByStatus("pending", limitCount);
};

// Get listings by status
export const getListingsByStatus = async (
  status: "pending" | "approved" | "rejected" | "sold",
  limitCount: number = 50
): Promise<Listing[]> => {
  const listingsRef = collection(db, "marketplace");

  try {
    const q = query(
      listingsRef,
      where("status", "==", status),
      orderBy("createdAt", "desc"),
      limit(limitCount)
    );

    const querySnapshot = await getDocs(q);
    const listings: Listing[] = [];

    querySnapshot.forEach((doc) => {
      listings.push({ ...doc.data(), id: doc.id } as Listing);
    });

    return listings;
  } catch (error: any) {
    // Fallback for dev mode without indexes
    if (
      error?.code === "failed-precondition" ||
      error?.message?.includes("index")
    ) {
      console.warn("⚠️ Listings query: using fallback (dev mode)");

      const querySnapshot = await getDocs(listingsRef);
      const listings: Listing[] = [];

      querySnapshot.forEach((doc) => {
        const data = doc.data() as Listing;
        if (data.status === status) {
          listings.push({ ...data, id: doc.id });
        }
      });

      listings.sort((a, b) => {
        return getTimeInMillis(b.createdAt) - getTimeInMillis(a.createdAt);
      });

      return listings.slice(0, limitCount);
    }

    throw error;
  }
};

// Get pending listings
export const getPendingListings = async (
  limitCount: number = 50
): Promise<Listing[]> => {
  return getListingsByStatus("pending", limitCount);
};

// Get all users with pagination
export const getUsers = async (
  limitCount: number = 50,
  lastDoc?: DocumentSnapshot
): Promise<{ users: User[]; lastDoc: DocumentSnapshot | null }> => {
  const usersRef = collection(db, "users");
  let q = query(usersRef, orderBy("createdAt", "desc"), limit(limitCount));

  if (lastDoc) {
    q = query(
      usersRef,
      orderBy("createdAt", "desc"),
      startAfter(lastDoc),
      limit(limitCount)
    );
  }

  const querySnapshot = await getDocs(q);
  const users: User[] = [];

  querySnapshot.forEach((doc) => {
    users.push({ ...doc.data(), uid: doc.id } as User);
  });

  const lastVisible = querySnapshot.docs[querySnapshot.docs.length - 1] || null;

  return { users, lastDoc: lastVisible };
};

// Reject listing (similar to approve)
export const rejectListing = async (listingId: string): Promise<void> => {
  const listingRef = doc(db, "marketplace", listingId);
  await updateDoc(listingRef, {
    status: "rejected",
    updatedAt: serverTimestamp(),
  });
};

// Toggle user admin status (LEGACY - kept for backward compatibility)
export const toggleUserAdmin = async (
  userId: string,
  isAdmin: boolean
): Promise<void> => {
  const userRef = doc(db, "users", userId);
  await updateDoc(userRef, {
    isAdmin,
    updatedAt: serverTimestamp(),
  });
};

// Add role to user (NEW - roles array support)
export const addUserRole = async (
  userId: string,
  roleToAdd: UserRole,
  adminUid: string
): Promise<void> => {
  // Security: Prevent users from modifying their own role
  if (userId === adminUid) {
    throw new Error("You cannot modify your own role");
  }

  // Get target user
  const userRef = doc(db, "users", userId);
  const userSnap = await getDoc(userRef);

  if (!userSnap.exists()) {
    throw new Error("User not found");
  }

  const targetUserData = userSnap.data();
  const currentRoles = targetUserData.roles || [];

  // Check if user already has this role
  if (currentRoles.includes(roleToAdd)) {
    throw new Error(`User already has the ${roleToAdd} role`);
  }

  // Get admin user to verify permissions
  const adminRef = doc(db, "users", adminUid);
  const adminSnap = await getDoc(adminRef);

  if (!adminSnap.exists()) {
    throw new Error("Admin user not found");
  }

  const adminData = adminSnap.data();
  const adminRoles = adminData.roles || [];

  // Security: Only admins can add admin role
  if (roleToAdd === UserRole.ADMIN && !adminRoles.includes(UserRole.ADMIN)) {
    throw new Error("Only admins can grant admin role to other users");
  }

  // Security: Business owner role should only be added via business verification
  if (roleToAdd === UserRole.BUSINESS_OWNER) {
    throw new Error("Business owner role can only be added through business verification process");
  }

  // Add the new role to the array
  const updatedRoles = [...currentRoles, roleToAdd];

  await updateDoc(userRef, {
    roles: updatedRoles,
    isAdmin: updatedRoles.includes(UserRole.ADMIN),
    updatedAt: serverTimestamp(),
  });
};

// Remove role from user (NEW - roles array support)
export const removeUserRole = async (
  userId: string,
  roleToRemove: UserRole,
  adminUid: string
): Promise<void> => {
  // Security: Prevent users from modifying their own role
  if (userId === adminUid) {
    throw new Error("You cannot modify your own role");
  }

  // Security: Cannot remove base USER role
  if (roleToRemove === UserRole.USER) {
    throw new Error("Cannot remove base user role");
  }

  // Get target user
  const userRef = doc(db, "users", userId);
  const userSnap = await getDoc(userRef);

  if (!userSnap.exists()) {
    throw new Error("User not found");
  }

  const targetUserData = userSnap.data();
  const currentRoles = targetUserData.roles || [];

  // Check if user has this role
  if (!currentRoles.includes(roleToRemove)) {
    throw new Error(`User does not have the ${roleToRemove} role`);
  }

  // Get admin user to verify permissions
  const adminRef = doc(db, "users", adminUid);
  const adminSnap = await getDoc(adminRef);

  if (!adminSnap.exists()) {
    throw new Error("Admin user not found");
  }

  const adminData = adminSnap.data();
  const adminRoles = adminData.roles || [];

  // Security: Only admins can remove admin role
  if (roleToRemove === UserRole.ADMIN && !adminRoles.includes(UserRole.ADMIN)) {
    throw new Error("Only admins can revoke admin role from other users");
  }

  // Security: Business owner role should only be removed via business deletion
  if (roleToRemove === UserRole.BUSINESS_OWNER) {
    throw new Error("Business owner role can only be removed through business deletion process");
  }

  // Remove the role from the array
  const updatedRoles = currentRoles.filter((role: UserRole) => role !== roleToRemove);

  // Ensure at least USER role remains
  if (updatedRoles.length === 0) {
    updatedRoles.push(UserRole.USER);
  }

  await updateDoc(userRef, {
    roles: updatedRoles,
    isAdmin: updatedRoles.includes(UserRole.ADMIN),
    updatedAt: serverTimestamp(),
  });
};

// LEGACY: Update user role (kept for backward compatibility)
// @deprecated Use addUserRole/removeUserRole instead
export const updateUserRole = async (
  userId: string,
  role: string, // UserRole enum value
  adminUid: string
): Promise<void> => {
  // Security: Prevent users from modifying their own role
  if (userId === adminUid) {
    throw new Error("You cannot modify your own role");
  }

  // Get target user to check their current role
  const userRef = doc(db, "users", userId);
  const userSnap = await getDoc(userRef);

  if (!userSnap.exists()) {
    throw new Error("User not found");
  }

  const targetUserData = userSnap.data();
  const targetUserRoles = targetUserData.roles || [];

  // Get admin user to verify permissions
  const adminRef = doc(db, "users", adminUid);
  const adminSnap = await getDoc(adminRef);

  if (!adminSnap.exists()) {
    throw new Error("Admin user not found");
  }

  const adminData = adminSnap.data();
  const adminRoles = adminData.roles || [];

  // Security: Only admins can modify other admins
  if (targetUserRoles.includes(UserRole.ADMIN) && !adminRoles.includes(UserRole.ADMIN)) {
    throw new Error("Only admins can modify another admin's role");
  }

  // Convert legacy single role to roles array
  const roles: UserRole[] = role === UserRole.ADMIN
    ? [UserRole.USER, UserRole.ADMIN]
    : role === UserRole.BUSINESS_OWNER
    ? [UserRole.USER, UserRole.BUSINESS_OWNER]
    : [UserRole.USER];

  await updateDoc(userRef, {
    roles,
    isAdmin: roles.includes(UserRole.ADMIN),
    updatedAt: serverTimestamp(),
  });
};

// Verify user (NEW - enhanced verification system)
export const verifyUser = async (
  userId: string,
  verificationType: string, // VerificationType enum value
  adminUid: string
): Promise<void> => {
  // Security: Prevent users from verifying themselves
  if (userId === adminUid) {
    throw new Error("You cannot verify yourself");
  }

  const userRef = doc(db, "users", userId);
  await updateDoc(userRef, {
    isVerified: true,
    verificationType,
    verifiedAt: serverTimestamp(),
    verifiedBy: adminUid,
    updatedAt: serverTimestamp(),
  });
};

// Toggle user verified status (LEGACY - kept for backward compatibility)
export const toggleUserVerified = async (
  userId: string,
  isVerified: boolean,
  adminUid?: string
): Promise<void> => {
  // Security: Prevent users from toggling their own verification status
  if (adminUid && userId === adminUid) {
    throw new Error("You cannot modify your own verification status");
  }

  const userRef = doc(db, "users", userId);
  await updateDoc(userRef, {
    isVerified,
    updatedAt: serverTimestamp(),
  });
};

// Get admin analytics/stats
export const getAdminAnalytics = async (): Promise<{
  totalPosts: number;
  totalEvents: number;
  totalAnnouncements: number;
  totalUsers: number;
  totalBusinesses: number;
  pendingBusinesses: number;
  totalProducts: number;
  activeProducts: number;
  totalServices: number;
  activeServices: number;
}> => {
  // Get counts for all collections
  const [
    allPostsSnapshot,
    allUsersSnapshot,
    allBusinessesSnapshot,
    pendingBusinessesSnapshot,
    activeProductsSnapshot,
    activeServicesSnapshot,
  ] = await Promise.all([
    getDocs(collection(db, "posts")),
    getDocs(collection(db, "users")),
    getDocs(collection(db, "businesses")),
    getDocs(
      query(
        collection(db, "businesses"),
        where("status", "==", BusinessStatus.REQUESTED)
      )
    ),
    getDocs(query(collection(db, "products"), where("active", "==", true))),
    getDocs(query(collection(db, "services"), where("active", "==", true))),
  ]);

  // Count posts by type
  let totalEvents = 0;
  let totalAnnouncements = 0;
  allPostsSnapshot.forEach((doc) => {
    const post = doc.data();
    if (post.type === "event") totalEvents++;
    else if (post.type === "announcement") totalAnnouncements++;
  });

  return {
    totalPosts: allPostsSnapshot.size,
    totalEvents,
    totalAnnouncements,
    totalUsers: allUsersSnapshot.size,
    totalBusinesses: allBusinessesSnapshot.size,
    pendingBusinesses: pendingBusinessesSnapshot.size,
    totalProducts: activeProductsSnapshot.size,
    activeProducts: activeProductsSnapshot.size,
    totalServices: activeServicesSnapshot.size,
    activeServices: activeServicesSnapshot.size,
  };
};

// Get recent activity (last 24 hours)
export const getRecentActivity = async (): Promise<{
  posts: {
    total: number;
    events: number;
    announcements: number;
    regular: number;
  };
  businesses: { registered: number; approved: number; banned: number };
  products: number;
  services: number;
  users: number;
}> => {
  const now = new Date();
  const twentyFourHoursAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  const twentyFourHoursAgoTimestamp = Timestamp.fromDate(twentyFourHoursAgo);

  // Fetch all recent data in parallel
  const [
    recentPostsSnapshot,
    recentUsersSnapshot,
    recentBusinessesSnapshot,
    recentApprovedBusinessesSnapshot,
    recentBannedBusinessesSnapshot,
  ] = await Promise.all([
    getDocs(
      query(
        collection(db, "posts"),
        where("createdAt", ">=", twentyFourHoursAgoTimestamp)
      )
    ),
    getDocs(
      query(
        collection(db, "users"),
        where("createdAt", ">=", twentyFourHoursAgoTimestamp)
      )
    ),
    getDocs(
      query(
        collection(db, "businesses"),
        where("createdAt", ">=", twentyFourHoursAgoTimestamp)
      )
    ),
    getDocs(
      query(
        collection(db, "businesses"),
        where("verifiedAt", ">=", twentyFourHoursAgoTimestamp)
      )
    ),
    getDocs(
      query(
        collection(db, "businesses"),
        where("bannedAt", ">=", twentyFourHoursAgoTimestamp)
      )
    ),
  ]);

  // Count posts by type
  let events = 0;
  let announcements = 0;
  let regular = 0;
  recentPostsSnapshot.forEach((doc) => {
    const post = doc.data();
    if (post.type === "event") events++;
    else if (post.type === "announcement") announcements++;
    else regular++;
  });

  // Count products and services from recent businesses
  let recentProducts = 0;
  let recentServices = 0;
  recentBusinessesSnapshot.forEach((doc) => {
    const business = doc.data();
    recentProducts += business.analytics?.totalProducts || 0;
    recentServices += business.analytics?.totalServices || 0;
  });

  return {
    posts: {
      total: recentPostsSnapshot.size,
      events,
      announcements,
      regular,
    },
    businesses: {
      registered: recentBusinessesSnapshot.size,
      approved: recentApprovedBusinessesSnapshot.size,
      banned: recentBannedBusinessesSnapshot.size,
    },
    products: recentProducts,
    services: recentServices,
    users: recentUsersSnapshot.size,
  };
};

// ========== LIKE OPERATIONS ==========

/**
 * Toggle like on a post - adds or removes like from Firestore
 * @param postId - The post ID
 * @param userId - The user ID
 * @param userName - The user's name
 * @returns boolean - true if liked, false if unliked
 */
export const togglePostLike = async (
  postId: string,
  userId: string,
  userName: string
): Promise<boolean> => {
  const likeRef = doc(db, "posts", postId, "likes", userId);
  const likeDoc = await getDoc(likeRef);

  if (likeDoc.exists()) {
    // Unlike: Remove like document and decrement count
    await deleteDoc(likeRef);
    const postRef = doc(db, "posts", postId);
    await updateDoc(postRef, {
      likes: increment(-1),
    });
    return false;
  } else {
    // Like: Add like document and increment count
    await setDoc(likeRef, {
      userId,
      userName,
      createdAt: serverTimestamp(),
    });
    const postRef = doc(db, "posts", postId);
    await updateDoc(postRef, {
      likes: increment(1),
    });
    return true;
  }
};

/**
 * Check if user has liked a post
 * @param postId - The post ID
 * @param userId - The user ID
 * @returns boolean - true if liked, false otherwise
 */
export const isPostLiked = async (
  postId: string,
  userId: string
): Promise<boolean> => {
  const likeRef = doc(db, "posts", postId, "likes", userId);
  const likeDoc = await getDoc(likeRef);
  return likeDoc.exists();
};

/**
 * Get the latest likers for a post (up to 3)
 * @param postId - The post ID
 * @returns Array of user names who liked the post
 */
export const getLatestLikers = async (postId: string): Promise<string[]> => {
  const likesRef = collection(db, "posts", postId, "likes");
  const q = query(likesRef, orderBy("createdAt", "desc"), limit(3));
  const querySnapshot = await getDocs(q);

  const likers: string[] = [];
  querySnapshot.forEach((doc) => {
    const data = doc.data();
    if (data.userName) {
      likers.push(data.userName);
    }
  });

  return likers;
};

/**
 * Helper: Fetch liker profiles with their photos
 * @private
 */
const fetchLikerProfiles = async (
  likeDocs: any[],
  includeTimestamp = false
) => {
  const likerPromises = likeDocs.map(async (likeDoc) => {
    const likeData = likeDoc.data();
    try {
      const userDoc = await getDoc(doc(db, "users", likeDoc.id));
      if (userDoc.exists()) {
        const userData = userDoc.data();
        const profile: any = {
          uid: likeDoc.id,
          name: userData.name || likeData.userName || "Unknown User",
          photoURL: userData.photoURL || null,
        };
        if (includeTimestamp) profile.likedAt = likeData.createdAt;
        return profile;
      }
    } catch (error) {
      console.error(`Error fetching user ${likeDoc.id}:`, error);
    }
    return null;
  });

  const results = await Promise.all(likerPromises);
  return results.filter(
    (liker): liker is NonNullable<typeof liker> => liker !== null
  );
};

/**
 * Get all users who liked a post with their profile information
 */
export const getAllLikers = async (postId: string) => {
  const likesRef = collection(db, "posts", postId, "likes");
  const querySnapshot = await getDocs(
    query(likesRef, orderBy("createdAt", "desc"))
  );
  return fetchLikerProfiles(querySnapshot.docs, true);
};

/**
 * Get latest likers with photos (for display on post)
 */
export const getLatestLikersWithPhotos = async (
  postId: string,
  limitCount = 3
) => {
  const likesRef = collection(db, "posts", postId, "likes");
  const querySnapshot = await getDocs(
    query(likesRef, orderBy("createdAt", "desc"), limit(limitCount))
  );
  return fetchLikerProfiles(querySnapshot.docs, false);
};

/**
 * Toggle RSVP status for an event
 * @param postId - The event post ID
 * @param userId - The user ID
 * @param userName - The user's display name
 * @param status - The RSVP status ('going' | 'interested')
 * @returns The new status (null if removed, status if added/updated)
 */
export const toggleEventRSVP = async (
  postId: string,
  userId: string,
  userName: string,
  status: "going" | "interested"
): Promise<"going" | "interested" | null> => {
  const rsvpRef = doc(db, "posts", postId, "rsvps", userId);
  const rsvpDoc = await getDoc(rsvpRef);

  if (rsvpDoc.exists()) {
    const currentStatus = rsvpDoc.data().status as "going" | "interested";

    // If clicking the same status, remove RSVP
    if (currentStatus === status) {
      await deleteDoc(rsvpRef);
      const postRef = doc(db, "posts", postId);
      await updateDoc(postRef, {
        rsvpGoing: increment(status === "going" ? -1 : 0),
        rsvpInterested: increment(status === "interested" ? -1 : 0),
      });
      return null;
    }

    // If switching status, update RSVP document and counts
    await updateDoc(rsvpRef, {
      status,
      updatedAt: serverTimestamp(),
    });
    const postRef = doc(db, "posts", postId);
    await updateDoc(postRef, {
      rsvpGoing: increment(
        currentStatus === "going" ? -1 : status === "going" ? 1 : 0
      ),
      rsvpInterested: increment(
        currentStatus === "interested" ? -1 : status === "interested" ? 1 : 0
      ),
    });
    return status;
  } else {
    // Add new RSVP
    await setDoc(rsvpRef, {
      userId,
      userName,
      status,
      createdAt: serverTimestamp(),
    });
    const postRef = doc(db, "posts", postId);
    await updateDoc(postRef, {
      rsvpGoing: increment(status === "going" ? 1 : 0),
      rsvpInterested: increment(status === "interested" ? 1 : 0),
    });
    return status;
  }
};

/**
 * Get user's RSVP status for an event
 * @param postId - The event post ID
 * @param userId - The user ID
 * @returns The RSVP status or null if not RSVP'd
 */
export const getUserRSVPStatus = async (
  postId: string,
  userId: string
): Promise<"going" | "interested" | null> => {
  const rsvpRef = doc(db, "posts", postId, "rsvps", userId);
  const rsvpDoc = await getDoc(rsvpRef);

  if (rsvpDoc.exists()) {
    return rsvpDoc.data().status as "going" | "interested";
  }

  return null;
};

/**
 * Get the latest RSVPs for an event (up to 3 going, 3 interested)
 * @param postId - The event post ID
 * @returns Object with arrays of user names who RSVP'd
 */
export const getLatestRSVPs = async (
  postId: string
): Promise<{
  going: string[];
  interested: string[];
}> => {
  const rsvpsRef = collection(db, "posts", postId, "rsvps");

  // Get going RSVPs
  const goingQuery = query(
    rsvpsRef,
    where("status", "==", "going"),
    orderBy("createdAt", "desc"),
    limit(3)
  );
  const goingSnapshot = await getDocs(goingQuery);
  const going: string[] = [];
  goingSnapshot.forEach((doc) => {
    const data = doc.data();
    if (data.userName) {
      going.push(data.userName);
    }
  });

  // Get interested RSVPs
  const interestedQuery = query(
    rsvpsRef,
    where("status", "==", "interested"),
    orderBy("createdAt", "desc"),
    limit(3)
  );
  const interestedSnapshot = await getDocs(interestedQuery);
  const interested: string[] = [];
  interestedSnapshot.forEach((doc) => {
    const data = doc.data();
    if (data.userName) {
      interested.push(data.userName);
    }
  });

  return { going, interested };
};

// ========== SHARE OPERATIONS ==========

/**
 * Track post share - increments share count and adds to shares subcollection
 * @param postId - The post ID
 * @param userId - The user ID who shared the post
 * @param userName - The user name who shared the post
 * @param platform - The platform used for sharing (SharePlatform enum)
 * @returns boolean - true if successfully tracked
 */
export const trackPostShare = async (
  postId: string,
  userId: string,
  userName: string,
  platform: SharePlatform
): Promise<boolean> => {
  try {
    const postRef = doc(db, 'posts', postId);
    // Use compound key: {userId}_{platform} to allow tracking shares per platform
    const shareDocId = `${userId}_${platform}`;
    const shareRef = doc(db, 'posts', postId, 'shares', shareDocId);
    const shareDoc = await getDoc(shareRef);

    if (shareDoc.exists()) {
      // User already shared on this platform - just update the timestamp
      await updateDoc(shareRef, {
        createdAt: serverTimestamp(), // Update to latest share time
      });
    } else {
      // First time sharing on this platform - create new record
      await setDoc(shareRef, {
        userId,
        userName,
        platform,
        createdAt: serverTimestamp(),
      });
    }

    // Always increment the total share count (like likes)
    await updateDoc(postRef, {
      shares: increment(1),
    });

    return true;
  } catch (error) {
    console.error('Error tracking post share:', error);
    return false;
  }
};

