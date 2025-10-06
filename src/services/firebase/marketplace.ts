import {
  collection,
  doc,
  setDoc,
  getDoc,
  getDocs,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  limit,
  Timestamp,
  serverTimestamp,
  increment,
  QueryConstraint,
} from 'firebase/firestore';
import { db } from '@config/firebase';
import { uploadListingImages } from './storage';
import {
  Listing,
  CreateListingData,
  UpdateListingData,
  MarketplaceCategory,
  ListingStatus,
} from '@/types/marketplace';

const LISTINGS_COLLECTION = 'marketplace_listings';
const USERS_COLLECTION = 'users';

/**
 * Create a new marketplace listing
 */
export const createListing = async (
  userId: string,
  userName: string,
  userPhone: string,
  userVillage: string,
  data: CreateListingData
): Promise<string> => {
  try {
    // Create listing document reference
    const listingRef = doc(collection(db, LISTINGS_COLLECTION));
    const listingId = listingRef.id;

    // Upload images if provided
    let imageUrls: string[] = [];
    if (data.images && data.images.length > 0) {
      imageUrls = await uploadListingImages(listingId, data.images);
    }

    // Create listing object
    const listing: Omit<Listing, 'id'> = {
      sellerId: userId,
      sellerName: userName,
      sellerPhone: userPhone,
      sellerVillage: userVillage,
      category: data.category,
      subcategory: data.subcategory,
      title: data.title,
      description: data.description,
      price: data.price || null,
      currency: 'INR',
      images: imageUrls,
      tags: data.tags || [],
      language: data.language,
      status: 'pending' as ListingStatus,
      isAvailable: true,
      views: 0,
      contacts: 0,
      reports: 0,
      createdAt: Timestamp.now(),
      updatedAt: Timestamp.now(),
      approvedAt: null,
    };

    // Save to Firestore
    await setDoc(listingRef, listing);

    return listingId;
  } catch (error) {
    console.error('Error creating listing:', error);
    throw error;
  }
};

/**
 * Get a single listing by ID
 */
export const getListing = async (listingId: string): Promise<Listing | null> => {
  try {
    const listingRef = doc(db, LISTINGS_COLLECTION, listingId);
    const listingSnap = await getDoc(listingRef);

    if (!listingSnap.exists()) {
      return null;
    }

    return {
      id: listingSnap.id,
      ...listingSnap.data(),
    } as Listing;
  } catch (error) {
    console.error('Error getting listing:', error);
    throw error;
  }
};

/**
 * Update a listing
 */
export const updateListing = async (
  listingId: string,
  userId: string,
  data: UpdateListingData
): Promise<void> => {
  try {
    const listingRef = doc(db, LISTINGS_COLLECTION, listingId);

    // Verify ownership
    const listing = await getListing(listingId);
    if (!listing || listing.sellerId !== userId) {
      throw new Error('Unauthorized: You can only update your own listings');
    }

    await updateDoc(listingRef, {
      ...data,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    console.error('Error updating listing:', error);
    throw error;
  }
};

/**
 * Delete a listing
 */
export const deleteListing = async (listingId: string, userId: string): Promise<void> => {
  try {
    const listingRef = doc(db, LISTINGS_COLLECTION, listingId);

    // Verify ownership
    const listing = await getListing(listingId);
    if (!listing || listing.sellerId !== userId) {
      throw new Error('Unauthorized: You can only delete your own listings');
    }

    await deleteDoc(listingRef);
  } catch (error) {
    console.error('Error deleting listing:', error);
    throw error;
  }
};

/**
 * Mark listing as sold
 */
export const markListingAsSold = async (listingId: string, userId: string): Promise<void> => {
  try {
    await updateListing(listingId, userId, {
      isAvailable: false,
    });

    const listingRef = doc(db, LISTINGS_COLLECTION, listingId);
    await updateDoc(listingRef, {
      status: 'sold' as ListingStatus,
    });
  } catch (error) {
    console.error('Error marking listing as sold:', error);
    throw error;
  }
};

/**
 * Get all approved listings with optional filters
 */
export const getApprovedListings = async (options?: {
  category?: MarketplaceCategory;
  village?: string;
  maxPrice?: number;
  searchQuery?: string;
  limitCount?: number;
}): Promise<Listing[]> => {
  try {
    const constraints: QueryConstraint[] = [
      where('status', '==', 'approved'),
      where('isAvailable', '==', true),
    ];

    if (options?.category) {
      constraints.push(where('category', '==', options.category));
    }

    if (options?.village) {
      constraints.push(where('sellerVillage', '==', options.village));
    }

    if (options?.maxPrice) {
      constraints.push(where('price', '<=', options.maxPrice));
    }

    constraints.push(orderBy('createdAt', 'desc'));

    if (options?.limitCount) {
      constraints.push(limit(options.limitCount));
    }

    const q = query(collection(db, LISTINGS_COLLECTION), ...constraints);
    const querySnapshot = await getDocs(q);

    let listings = querySnapshot.docs.map(
      (doc) =>
        ({
          id: doc.id,
          ...doc.data(),
        } as Listing)
    );

    // Client-side search filter if search query provided
    if (options?.searchQuery) {
      const searchLower = options.searchQuery.toLowerCase();
      listings = listings.filter(
        (listing) =>
          listing.title.toLowerCase().includes(searchLower) ||
          listing.description.toLowerCase().includes(searchLower) ||
          listing.tags.some((tag) => tag.toLowerCase().includes(searchLower))
      );
    }

    return listings;
  } catch (error) {
    console.error('Error getting approved listings:', error);
    throw error;
  }
};

/**
 * Get user's own listings
 */
export const getUserListings = async (userId: string): Promise<Listing[]> => {
  try {
    const q = query(
      collection(db, LISTINGS_COLLECTION),
      where('sellerId', '==', userId),
      orderBy('createdAt', 'desc')
    );

    const querySnapshot = await getDocs(q);

    return querySnapshot.docs.map(
      (doc) =>
        ({
          id: doc.id,
          ...doc.data(),
        } as Listing)
    );
  } catch (error) {
    console.error('Error getting user listings:', error);
    throw error;
  }
};

/**
 * Increment view count
 */
export const incrementListingViews = async (listingId: string): Promise<void> => {
  try {
    const listingRef = doc(db, LISTINGS_COLLECTION, listingId);
    await updateDoc(listingRef, {
      views: increment(1),
    });
  } catch (error) {
    console.error('Error incrementing views:', error);
    // Don't throw error - views are not critical
  }
};

/**
 * Increment contact count (when phone is clicked)
 */
export const incrementListingContacts = async (listingId: string): Promise<void> => {
  try {
    const listingRef = doc(db, LISTINGS_COLLECTION, listingId);
    await updateDoc(listingRef, {
      contacts: increment(1),
    });
  } catch (error) {
    console.error('Error incrementing contacts:', error);
    // Don't throw error - contacts are not critical
  }
};

/**
 * Get pending listings for admin review
 */
export const getPendingListings = async (): Promise<Listing[]> => {
  try {
    const q = query(
      collection(db, LISTINGS_COLLECTION),
      where('status', '==', 'pending'),
      orderBy('createdAt', 'desc')
    );

    const querySnapshot = await getDocs(q);

    return querySnapshot.docs.map(
      (doc) =>
        ({
          id: doc.id,
          ...doc.data(),
        } as Listing)
    );
  } catch (error) {
    console.error('Error getting pending listings:', error);
    throw error;
  }
};

/**
 * Approve a listing (admin only)
 */
export const approveListing = async (listingId: string): Promise<void> => {
  try {
    const listingRef = doc(db, LISTINGS_COLLECTION, listingId);
    await updateDoc(listingRef, {
      status: 'approved' as ListingStatus,
      approvedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    console.error('Error approving listing:', error);
    throw error;
  }
};

/**
 * Reject a listing (admin only)
 */
export const rejectListing = async (listingId: string): Promise<void> => {
  try {
    const listingRef = doc(db, LISTINGS_COLLECTION, listingId);
    await updateDoc(listingRef, {
      status: 'rejected' as ListingStatus,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    console.error('Error rejecting listing:', error);
    throw error;
  }
};
