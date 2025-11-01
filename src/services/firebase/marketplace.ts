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
  startAfter,
  QueryDocumentSnapshot,
  DocumentData,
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
import { Product } from '@/types/business';
import { Business } from '@/types/business';

const LISTINGS_COLLECTION = 'marketplace_listings';
const USERS_COLLECTION = 'users';
const PRODUCTS_COLLECTION = 'products';
const SERVICES_COLLECTION = 'services';
const BUSINESSES_COLLECTION = 'businesses';

// Unified marketplace item type
export interface MarketplaceItem {
  id: string;
  type: 'product' | 'service' | 'business' | 'listing';
  name: string;
  title?: string;
  description: string;
  images: string[];
  price?: number | { min: number; max?: number } | null;
  categories?: string[];
  tags?: string[];
  location?: string;
  businessName?: string;
  createdAt: Timestamp;
  inquiryCount?: number;
  views?: number;
  isAvailable?: boolean;
  // Original data for detail view
  originalData: Product | Business | Listing | any;
}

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

/**
 * Get unified marketplace items (products, services, businesses, listings)
 * with pagination support
 */
export const getUnifiedMarketplaceItems = async (options?: {
  pageSize?: number;
  lastDoc?: QueryDocumentSnapshot<DocumentData>;
  category?: string;
  searchQuery?: string;
}): Promise<{
  items: MarketplaceItem[];
  lastDoc: QueryDocumentSnapshot<DocumentData> | null;
  hasMore: boolean;
}> => {
  try {
    const pageSize = options?.pageSize || 20;
    const allItems: MarketplaceItem[] = [];

    // Fetch Products
    const productsQuery = query(
      collection(db, PRODUCTS_COLLECTION),
      where('active', '==', true),
      where('isEnabled', '==', true),
      where('isAvailable', '==', true),
      orderBy('createdAt', 'desc'),
      limit(pageSize)
    );
    const productsSnapshot = await getDocs(productsQuery);

    for (const docSnap of productsSnapshot.docs) {
      const product = { id: docSnap.id, ...docSnap.data() } as Product;

      // Fetch business name
      let businessName = 'Unknown Business';
      let location = 'Unknown Location';
      try {
        const businessDoc = await getDoc(doc(db, BUSINESSES_COLLECTION, product.businessId));
        if (businessDoc.exists()) {
          const businessData = businessDoc.data();
          businessName = businessData.businessName || 'Unknown Business';
          location = businessData.address?.village || 'Unknown Location';
        }
      } catch (error) {
        console.error('Error fetching business for product:', error);
      }

      allItems.push({
        id: product.id,
        type: 'product',
        name: product.name,
        description: product.description,
        images: product.images || [],
        price: product.priceRange,
        categories: product.categories,
        tags: product.tags,
        location,
        businessName,
        createdAt: product.createdAt,
        inquiryCount: product.inquiryCount,
        isAvailable: product.isAvailable,
        originalData: product,
      });
    }

    // Fetch Services
    const servicesQuery = query(
      collection(db, SERVICES_COLLECTION),
      where('active', '==', true),
      where('isEnabled', '==', true),
      where('isAvailable', '==', true),
      orderBy('createdAt', 'desc'),
      limit(pageSize)
    );
    const servicesSnapshot = await getDocs(servicesQuery);

    for (const docSnap of servicesSnapshot.docs) {
      const service = { id: docSnap.id, ...docSnap.data() } as any;

      // Fetch business name
      let businessName = 'Unknown Business';
      let location = 'Unknown Location';
      try {
        const businessDoc = await getDoc(doc(db, BUSINESSES_COLLECTION, service.businessId));
        if (businessDoc.exists()) {
          const businessData = businessDoc.data();
          businessName = businessData.businessName || 'Unknown Business';
          location = businessData.address?.village || 'Unknown Location';
        }
      } catch (error) {
        console.error('Error fetching business for service:', error);
      }

      allItems.push({
        id: service.id,
        type: 'service',
        name: service.name || service.serviceName,
        description: service.description,
        images: service.images || [],
        price: service.priceRange || service.pricing,
        categories: service.categories,
        tags: service.tags,
        location,
        businessName,
        createdAt: service.createdAt,
        inquiryCount: service.inquiryCount,
        isAvailable: service.isAvailable,
        originalData: service,
      });
    }

    // Fetch Businesses
    const businessesQuery = query(
      collection(db, BUSINESSES_COLLECTION),
      where('isVerified', '==', true),
      where('isActive', '==', true),
      orderBy('createdAt', 'desc'),
      limit(pageSize)
    );
    const businessesSnapshot = await getDocs(businessesQuery);

    businessesSnapshot.docs.forEach((docSnap) => {
      const business = { id: docSnap.id, ...docSnap.data() } as Business;

      allItems.push({
        id: business.id,
        type: 'business',
        name: business.businessName,
        description: business.description || business.businessDescription || '',
        images: business.images || [],
        categories: business.category ? [business.category] : [],
        tags: business.tags || [],
        location: business.address?.village || 'Unknown Location',
        createdAt: business.createdAt,
        isAvailable: business.isActive,
        originalData: business,
      });
    });

    // Fetch Marketplace Listings
    const listingsQuery = query(
      collection(db, LISTINGS_COLLECTION),
      where('status', '==', 'approved'),
      where('isAvailable', '==', true),
      orderBy('createdAt', 'desc'),
      limit(pageSize)
    );
    const listingsSnapshot = await getDocs(listingsQuery);

    listingsSnapshot.docs.forEach((docSnap) => {
      const listing = { id: docSnap.id, ...docSnap.data() } as Listing;

      allItems.push({
        id: listing.id,
        type: 'listing',
        name: listing.title,
        title: listing.title,
        description: listing.description,
        images: listing.images || [],
        price: listing.price,
        categories: [listing.category],
        tags: listing.tags,
        location: listing.sellerVillage,
        businessName: listing.sellerName,
        createdAt: listing.createdAt,
        views: listing.views,
        isAvailable: listing.isAvailable,
        originalData: listing,
      });
    });

    // Sort all items by createdAt
    allItems.sort((a, b) => {
      const aTime = a.createdAt?.toMillis?.() || 0;
      const bTime = b.createdAt?.toMillis?.() || 0;
      return bTime - aTime;
    });

    // Apply category filter
    let filteredItems = allItems;
    if (options?.category) {
      filteredItems = allItems.filter((item) =>
        item.categories?.some((cat) =>
          cat.toLowerCase().includes(options.category!.toLowerCase())
        )
      );
    }

    // Apply search filter
    if (options?.searchQuery) {
      const query = options.searchQuery.toLowerCase();
      filteredItems = filteredItems.filter((item) =>
        item.name.toLowerCase().includes(query) ||
        item.description.toLowerCase().includes(query) ||
        item.tags?.some((tag) => tag.toLowerCase().includes(query)) ||
        item.location?.toLowerCase().includes(query) ||
        item.businessName?.toLowerCase().includes(query)
      );
    }

    // Implement pagination
    const paginatedItems = filteredItems.slice(0, pageSize);
    const hasMore = filteredItems.length > pageSize;

    return {
      items: paginatedItems,
      lastDoc: null, // For simplified pagination
      hasMore,
    };
  } catch (error) {
    console.error('Error getting unified marketplace items:', error);
    throw error;
  }
};
