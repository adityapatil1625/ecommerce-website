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
import { Product } from '@/types/product';
import { Business } from '@/types/business';

const LISTINGS_COLLECTION = 'marketplace_listings';
const PRODUCTS_COLLECTION = 'products';
const SERVICES_COLLECTION = 'services';
const BUSINESSES_COLLECTION = 'businesses';

// Unified marketplace item type
export interface MarketplaceItem {
  id: string;
  type: 'product' | 'service' | 'business';
  name: string;
  description: string;
  images: string[];
  price?: number | { min: number; max?: number } | null;
  categories?: string[];
  tags?: string[];
  location?: string;
  businessName?: string;
  businessId?: string;
  createdAt: Timestamp;
  inquiryCount?: number;
  views?: number;
  isAvailable?: boolean;
  rating?: number;
  ratingCount?: number;
  // Original data for detail view
  originalData: Product | Business | any;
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
 * Get unified marketplace items (products, services, businesses)
 * with pagination support
 */
export const getUnifiedMarketplaceItems = async (options?: {
  pageSize?: number;
  lastDoc?: QueryDocumentSnapshot<DocumentData>;
  category?: string;
  searchQuery?: string;
  type?: 'product' | 'service' | 'business';
  sortBy?: 'latest' | 'popular' | 'alphabetical';
  offset?: number;
}): Promise<{
  items: MarketplaceItem[];
  lastDoc: QueryDocumentSnapshot<DocumentData> | null;
  hasMore: boolean;
}> => {
  try {
    const pageSize = options?.pageSize || 20;
    const typeFilter = options?.type || 'service';
    const sortBy = options?.sortBy || 'latest';
    const offset = options?.offset || 0;
    const allItems: MarketplaceItem[] = [];

    // Fetch Products (if type is 'product')
    if (typeFilter === 'product') {
      try {
        // Simplified query to avoid index requirement - filter in memory
        const productsQuery = query(
          collection(db, PRODUCTS_COLLECTION),
          where('active', '==', true)
        );
        const productsSnapshot = await getDocs(productsQuery);

        for (const docSnap of productsSnapshot.docs) {
          const product = { id: docSnap.id, ...docSnap.data() } as Product;

          // Filter in memory
          if (!product.isEnabled || !product.isAvailable) continue;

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
            businessId: product.businessId,
            createdAt: product.createdAt,
            inquiryCount: product.inquiries.length,
            isAvailable: product.isAvailable,
            rating: product.customerRating.average,
            ratingCount: product.customerRating.ratings.length,
            originalData: product,
          });
        }
      } catch (error) {
        console.error('Error fetching products:', error);
      }
    }

    // Fetch Services (if type is 'service')
    if (typeFilter === 'service') {
      try {
        // Simplified query to avoid index requirement - filter in memory
        const servicesQuery = query(
          collection(db, SERVICES_COLLECTION),
          where('active', '==', true)
        );
        const servicesSnapshot = await getDocs(servicesQuery);

        for (const docSnap of servicesSnapshot.docs) {
          const service = { id: docSnap.id, ...docSnap.data() } as any;

          // Filter in memory
          if (!service.isEnabled || !service.isAvailable) continue;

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
            businessId: service.businessId,
            createdAt: service.createdAt,
            inquiryCount: service.inquiryCount,
            isAvailable: service.isAvailable,
            rating: service.rating,
            ratingCount: service.ratingCount,
            originalData: service,
          });
        }
      } catch (error) {
        console.error('Error fetching services:', error);
      }
    }

    // Fetch Businesses (if type is 'business')
    if (typeFilter === 'business') {
      try {
        // Simplified query to avoid index requirement - filter in memory
        const businessesQuery = query(
          collection(db, BUSINESSES_COLLECTION),
          where('isActive', '==', true)
        );
        const businessesSnapshot = await getDocs(businessesQuery);

        businessesSnapshot.docs.forEach((docSnap) => {
          const business = { id: docSnap.id, ...docSnap.data() } as Business;

          // Filter in memory - only show verified and active businesses
          if (business.status !== 'verified' || !business.isActive) {
            return;
          }

          // Use approvedCategories if available
          const businessCategories = business.approvedCategories || [];

          // Build full address
          const addressParts = [
            business.address?.street,
            business.address?.area,
            business.address?.town,
            business.address?.city,
            business.address?.state,
            business.address?.pincode
          ].filter(Boolean);
          const fullAddress = addressParts.join(', ') || 'Verified business in Humnabad';

          allItems.push({
            id: business.id,
            type: 'business',
            name: business.businessName,
            description: fullAddress,
            images: [],
            categories: businessCategories,
            tags: [],
            location: fullAddress,
            createdAt: business.createdAt,
            isAvailable: business.isActive,
            originalData: business,
          });
        });
      } catch (error) {
        console.error('Error fetching businesses:', error);
      }
    }

    // Apply sorting
    allItems.sort((a, b) => {
      if (sortBy === 'alphabetical') {
        return a.name.localeCompare(b.name);
      } else if (sortBy === 'popular') {
        const aPopularity = (a.inquiryCount || 0) + (a.views || 0);
        const bPopularity = (b.inquiryCount || 0) + (b.views || 0);
        return bPopularity - aPopularity;
      } else {
        // Default: latest
        const aTime = a.createdAt?.toMillis?.() || 0;
        const bTime = b.createdAt?.toMillis?.() || 0;
        return bTime - aTime;
      }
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

    // Implement pagination with offset
    const startIndex = offset;
    const endIndex = offset + pageSize;
    const paginatedItems = filteredItems.slice(startIndex, endIndex);
    const hasMore = filteredItems.length > endIndex;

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

/**
 * Record an inquiry when user views contact details
 * Ignores duplicate inquiries from the same user within 1 hour
 */
export const recordInquiry = async (
  itemId: string,
  itemType: 'product' | 'service',
  userId: string,
  userName: string
): Promise<void> => {
  try {
    const collectionName = itemType === 'product' ? PRODUCTS_COLLECTION : SERVICES_COLLECTION;
    const itemRef = doc(db, collectionName, itemId);

    // Get current item data
    const itemDoc = await getDoc(itemRef);
    if (!itemDoc.exists()) {
      throw new Error('Item not found');
    }

    const itemData = itemDoc.data();
    const currentInquiries = itemData.inquiries || [];

    // Check if user has inquired within the last hour
    const oneHourAgo = Timestamp.fromMillis(Date.now() - 60 * 60 * 1000); // 1 hour ago
    const recentInquiry = currentInquiries.find((inquiry: any) =>
      inquiry.userId === userId &&
      inquiry.timestamp &&
      inquiry.timestamp.toMillis() > oneHourAgo.toMillis()
    );

    // If user has inquired within the last hour, ignore this inquiry
    if (recentInquiry) {
      return;
    }

    // Add new inquiry with updated field names
    const newInquiry = {
      userId,
      timestamp: Timestamp.now(),
    };

    const updatedInquiries = [...currentInquiries, newInquiry];

    // Update document with new inquiry
    await updateDoc(itemRef, {
      inquiries: updatedInquiries,
      inquiryCount: updatedInquiries.length,
    });

  } catch (error) {
    console.error('Error recording inquiry:', error);
    throw error;
  }
};

/**
 * Get all unique categories from products, services, and businesses
 */
export const getAllAvailableCategories = async (): Promise<string[]> => {
  try {
    const categoriesSet = new Set<string>();

    // Fetch categories from products
    const productsQuery = query(
      collection(db, PRODUCTS_COLLECTION),
      where('active', '==', true)
    );
    const productsSnapshot = await getDocs(productsQuery);
    productsSnapshot.docs.forEach((doc) => {
      const data = doc.data();
      // Only include categories from enabled and available products
      if (data.isEnabled && data.isAvailable) {
        const categories = data.categories || [];
        categories.forEach((cat: string) => categoriesSet.add(cat));
      }
    });

    // Fetch categories from services
    const servicesQuery = query(
      collection(db, SERVICES_COLLECTION),
      where('active', '==', true)
    );
    const servicesSnapshot = await getDocs(servicesQuery);
    servicesSnapshot.docs.forEach((doc) => {
      const data = doc.data();
      // Only include categories from enabled and available services
      if (data.isEnabled && data.isAvailable) {
        const categories = data.categories || [];
        categories.forEach((cat: string) => categoriesSet.add(cat));
      }
    });

    // Fetch categories from businesses (approvedCategories)
    const businessesQuery = query(
      collection(db, BUSINESSES_COLLECTION),
      where('isActive', '==', true)
    );
    const businessesSnapshot = await getDocs(businessesQuery);
    businessesSnapshot.docs.forEach((doc) => {
      const data = doc.data();
      // Only include from verified and active businesses
      if (data.status === 'verified' && data.isActive) {
        // Use approvedCategories
        const categories = data.approvedCategories || [];
        categories.forEach((cat: string) => categoriesSet.add(cat));
      }
    });

    // Convert to sorted array
    return Array.from(categoriesSet).sort();
  } catch (error) {
    console.error('Error fetching all categories:', error);
    return [];
  }
};

/**
 * Add or update a rating for a product, service, or business
 */
export const addRating = async (
  itemId: string,
  itemType: 'product' | 'service' | 'business',
  userId: string,
  rate: number
): Promise<void> => {
  try {
    if (rate < 1 || rate > 5) {
      throw new Error('Rating must be between 1 and 5');
    }

    // Determine collection based on item type
    let collectionName: string;
    switch (itemType) {
      case 'product':
        collectionName = PRODUCTS_COLLECTION;
        break;
      case 'service':
        collectionName = SERVICES_COLLECTION;
        break;
      case 'business':
        collectionName = BUSINESSES_COLLECTION;
        break;
      default:
        throw new Error('Invalid item type');
    }

    const itemRef = doc(db, collectionName, itemId);
    const itemDoc = await getDoc(itemRef);

    if (!itemDoc.exists()) {
      throw new Error('Item not found');
    }

    const itemData = itemDoc.data();
    const currentRatings = itemData.customerRating?.ratings || [];

    // Check if user has already rated
    const existingRatingIndex = currentRatings.findIndex(
      (r: any) => r.userId === userId
    );

    let updatedRatings;
    if (existingRatingIndex >= 0) {
      // Update existing rating
      updatedRatings = [...currentRatings];
      updatedRatings[existingRatingIndex] = {
        userId,
        rate,
        timestamp: Timestamp.now(),
      };
    } else {
      // Add new rating
      updatedRatings = [
        ...currentRatings,
        {
          userId,
          rate,
          timestamp: Timestamp.now(),
        },
      ];
    }

    // Calculate new average
    const totalRating = updatedRatings.reduce((sum: number, r: any) => sum + r.rate, 0);
    const average = updatedRatings.length > 0 ? Number((totalRating / updatedRatings.length).toFixed(1)) : 0;

    // Update document
    await updateDoc(itemRef, {
      'customerRating.ratings': updatedRatings,
      'customerRating.average': average,
    });
  } catch (error) {
    console.error('Error adding rating:', error);
    throw error;
  }
};

/**
 * Get user's rating for an item
 */
export const getUserRating = async (
  itemId: string,
  itemType: 'product' | 'service' | 'business',
  userId: string
): Promise<number | null> => {
  try {
    let collectionName: string;
    switch (itemType) {
      case 'product':
        collectionName = PRODUCTS_COLLECTION;
        break;
      case 'service':
        collectionName = SERVICES_COLLECTION;
        break;
      case 'business':
        collectionName = BUSINESSES_COLLECTION;
        break;
      default:
        throw new Error('Invalid item type');
    }

    const itemRef = doc(db, collectionName, itemId);
    const itemDoc = await getDoc(itemRef);

    if (!itemDoc.exists()) {
      return null;
    }

    const itemData = itemDoc.data();
    const ratings = itemData.customerRating?.ratings || [];

    const userRating = ratings.find((r: any) => r.userId === userId);
    return userRating ? userRating.rate : null;
  } catch (error) {
    console.error('Error getting user rating:', error);
    return null;
  }
};
