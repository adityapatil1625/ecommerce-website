import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  limit,
  startAfter,
  DocumentSnapshot,
  Timestamp,
  serverTimestamp,
  increment,
} from 'firebase/firestore';
import { db } from '@config/firebase';
import { User, CreateUserData, UpdateUserData } from '@/types/user';
import { Post, CreatePostData, UpdatePostData } from '@/types/post';
import { Listing, CreateListingData, UpdateListingData } from '@/types/marketplace';

// ========== USER OPERATIONS ==========

export const createUser = async (userData: CreateUserData): Promise<void> => {
  const userRef = doc(db, 'users', userData.uid);

  const newUser: Omit<User, 'createdAt' | 'lastActive'> = {
    ...userData,
    bio: null,
    dateOfBirth: null,
    isPrivate: false,
    isAdmin: false,
    isVerified: true,
    followedVillages: [],
    followedUsers: [],
    totalPosts: 0,
    totalListings: 0,
    emailNotifications: true,
  };

  await setDoc(userRef, {
    ...newUser,
    createdAt: serverTimestamp(),
    lastActive: serverTimestamp(),
  });
};

export const getUser = async (uid: string): Promise<User | null> => {
  const userRef = doc(db, 'users', uid);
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
  const userRef = doc(db, 'users', uid);
  await updateDoc(userRef, {
    ...updates,
    lastActive: serverTimestamp(),
  });
};

export const updateLastActive = async (uid: string): Promise<void> => {
  const userRef = doc(db, 'users', uid);
  await updateDoc(userRef, {
    lastActive: serverTimestamp(),
  });
};

// ========== POST OPERATIONS ==========

export const createPost = async (
  authorId: string,
  authorName: string,
  authorPhoto: string | null,
  village: string,
  postData: CreatePostData,
  mediaUrls: string[] = []
): Promise<string> => {
  const postRef = doc(collection(db, 'posts'));

  const newPost: Omit<Post, 'id'> = {
    type: postData.type,
    authorId,
    authorName,
    authorPhoto,
    village,
    title: postData.title || null,
    content: postData.content,
    media: mediaUrls,
    tags: postData.tags || [],
    language: postData.language,
    isOfficial: false, // Only admins can set this
    isPinned: false,
    status: 'pending', // Requires admin approval
    eventDate: postData.eventDate ? Timestamp.fromDate(postData.eventDate) : null,
    location: postData.location || null,
    likes: 0,
    shares: 0,
    reports: 0,
    createdAt: serverTimestamp() as Timestamp,
    updatedAt: serverTimestamp() as Timestamp,
    approvedAt: null,
    approvedBy: null,
  };

  await setDoc(postRef, newPost);

  // Increment user's post count
  const userRef = doc(db, 'users', authorId);
  await updateDoc(userRef, {
    totalPosts: increment(1),
  });

  return postRef.id;
};

export const getPost = async (postId: string): Promise<Post | null> => {
  const postRef = doc(db, 'posts', postId);
  const postSnap = await getDoc(postRef);

  if (postSnap.exists()) {
    return { ...postSnap.data(), id: postSnap.id } as Post;
  }

  return null;
};

export const getPosts = async (limitCount: number = 20): Promise<Post[]> => {
  const postsRef = collection(db, 'posts');
  const q = query(
    postsRef,
    where('status', '==', 'approved'),
    orderBy('createdAt', 'desc'),
    limit(limitCount)
  );

  const querySnapshot = await getDocs(q);
  const posts: Post[] = [];

  querySnapshot.forEach((doc) => {
    posts.push({ ...doc.data(), id: doc.id } as Post);
  });

  return posts;
};

export const updatePost = async (
  postId: string,
  updates: UpdatePostData
): Promise<void> => {
  const postRef = doc(db, 'posts', postId);
  const updateData: any = {
    ...updates,
    updatedAt: serverTimestamp(),
  };

  if (updates.eventDate) {
    updateData.eventDate = Timestamp.fromDate(updates.eventDate);
  }

  await updateDoc(postRef, updateData);
};

export const deletePost = async (postId: string, authorId: string): Promise<void> => {
  const postRef = doc(db, 'posts', postId);
  await deleteDoc(postRef);

  // Decrement user's post count
  const userRef = doc(db, 'users', authorId);
  await updateDoc(userRef, {
    totalPosts: increment(-1),
  });
};

export const approvePost = async (postId: string, adminUid: string): Promise<void> => {
  const postRef = doc(db, 'posts', postId);
  await updateDoc(postRef, {
    status: 'approved',
    approvedAt: serverTimestamp(),
    approvedBy: adminUid,
    updatedAt: serverTimestamp(),
  });
};

export const rejectPost = async (postId: string): Promise<void> => {
  const postRef = doc(db, 'posts', postId);
  await updateDoc(postRef, {
    status: 'rejected',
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
  const listingRef = doc(collection(db, 'marketplace'));

  const newListing: Omit<Listing, 'id'> = {
    sellerId,
    sellerName,
    sellerPhone,
    sellerVillage,
    category: listingData.category,
    subcategory: listingData.subcategory,
    title: listingData.title,
    description: listingData.description,
    price: listingData.price || null,
    currency: 'INR',
    images: imageUrls,
    tags: listingData.tags || [],
    language: listingData.language,
    status: 'pending', // Requires admin approval
    isAvailable: true,
    views: 0,
    contacts: 0,
    reports: 0,
    createdAt: serverTimestamp() as Timestamp,
    updatedAt: serverTimestamp() as Timestamp,
    approvedAt: null,
  };

  await setDoc(listingRef, newListing);

  // Increment user's listing count
  const userRef = doc(db, 'users', sellerId);
  await updateDoc(userRef, {
    totalListings: increment(1),
  });

  return listingRef.id;
};

export const getListing = async (listingId: string): Promise<Listing | null> => {
  const listingRef = doc(db, 'marketplace', listingId);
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
  const listingRef = doc(db, 'marketplace', listingId);
  await updateDoc(listingRef, {
    ...updates,
    updatedAt: serverTimestamp(),
  });
};

export const deleteListing = async (
  listingId: string,
  sellerId: string
): Promise<void> => {
  const listingRef = doc(db, 'marketplace', listingId);
  await deleteDoc(listingRef);

  // Decrement user's listing count
  const userRef = doc(db, 'users', sellerId);
  await updateDoc(userRef, {
    totalListings: increment(-1),
  });
};

export const approveListing = async (listingId: string): Promise<void> => {
  const listingRef = doc(db, 'marketplace', listingId);
  await updateDoc(listingRef, {
    status: 'approved',
    approvedAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
};

export const incrementListingViews = async (listingId: string): Promise<void> => {
  const listingRef = doc(db, 'marketplace', listingId);
  await updateDoc(listingRef, {
    views: increment(1),
  });
};

export const incrementListingContacts = async (listingId: string): Promise<void> => {
  const listingRef = doc(db, 'marketplace', listingId);
  await updateDoc(listingRef, {
    contacts: increment(1),
  });
};

// ========== LIKE/SHARE OPERATIONS ==========

export const toggleLike = async (userId: string, postId: string): Promise<boolean> => {
  const likeRef = doc(collection(db, 'likes'));
  const likesQuery = query(
    collection(db, 'likes'),
    where('userId', '==', userId),
    where('postId', '==', postId),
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
    const postRef = doc(db, 'posts', postId);
    await updateDoc(postRef, {
      likes: increment(1),
    });

    return true; // Liked
  } else {
    // Remove like
    await deleteDoc(snapshot.docs[0].ref);

    // Decrement post likes
    const postRef = doc(db, 'posts', postId);
    await updateDoc(postRef, {
      likes: increment(-1),
    });

    return false; // Unliked
  }
};

export const incrementShares = async (postId: string): Promise<void> => {
  const postRef = doc(db, 'posts', postId);
  await updateDoc(postRef, {
    shares: increment(1),
  });
};

// ========== FOLLOW OPERATIONS ==========

export const followUser = async (followerId: string, userId: string): Promise<void> => {
  const followRef = doc(collection(db, 'follows'));
  await setDoc(followRef, {
    followerId,
    followingType: 'user',
    followingId: userId,
    createdAt: serverTimestamp(),
  });
};

export const followVillage = async (
  followerId: string,
  villageName: string
): Promise<void> => {
  const followRef = doc(collection(db, 'follows'));
  await setDoc(followRef, {
    followerId,
    followingType: 'village',
    followingId: villageName,
    createdAt: serverTimestamp(),
  });
};

export const unfollowUser = async (followerId: string, userId: string): Promise<void> => {
  const followsQuery = query(
    collection(db, 'follows'),
    where('followerId', '==', followerId),
    where('followingType', '==', 'user'),
    where('followingId', '==', userId),
    limit(1)
  );

  const snapshot = await getDocs(followsQuery);
  if (!snapshot.empty) {
    await deleteDoc(snapshot.docs[0].ref);
  }
};
