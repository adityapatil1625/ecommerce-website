import {
  collection,
  doc,
  getDoc,
  getDocs,
  updateDoc,
  query,
  where,
  limit,
  Timestamp,
  QueryDocumentSnapshot,
  DocumentData,
  documentId,
} from 'firebase/firestore';
import { db } from '@config/firebase';
import { Product } from '@/types/product';
import { Business } from '@/types/business';
import { BusinessStatus } from '@/types/enums';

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
  rating?: number;
  ratingCount?: number;
  // Original data for detail view
  originalData: Product | Business | any;
}

/**
 * Batch fetch businesses by IDs to avoid N+1 query problem
 * Firestore supports up to 10 IDs per 'in' query
 */
const batchFetchBusinesses = async (businessIds: string[]): Promise<Map<string, any>> => {
  const businessMap = new Map<string, any>();

  if (businessIds.length === 0) return businessMap;

  // Remove duplicates
  const uniqueIds = Array.from(new Set(businessIds));

  // Firestore 'in' operator supports max 10 values, so we need to batch
  const batchSize = 10;
  const batches = [];

  for (let i = 0; i < uniqueIds.length; i += batchSize) {
    batches.push(uniqueIds.slice(i, i + batchSize));
  }

  // Fetch all batches in parallel
  const batchPromises = batches.map(async (batch) => {
    const q = query(
      collection(db, BUSINESSES_COLLECTION),
      where(documentId(), 'in', batch)
    );
    return getDocs(q);
  });

  const batchResults = await Promise.all(batchPromises);

  // Build the map
  batchResults.forEach((snapshot) => {
    snapshot.docs.forEach((doc) => {
      businessMap.set(doc.id, { id: doc.id, ...doc.data() });
    });
  });

  return businessMap;
};

/**
 * Get unified marketplace items (products, services, businesses)
 * OPTIMIZED VERSION with proper indexing and batch queries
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
        // Use single where clause to avoid index requirement - filter in memory
        const productsQuery = query(
          collection(db, PRODUCTS_COLLECTION),
          where('active', '==', true)
        );
        const productsSnapshot = await getDocs(productsQuery);

        // Collect all unique business IDs for batch fetching
        const businessIds = productsSnapshot.docs.map(doc => doc.data().businessId as string);

        // OPTIMIZED: Batch fetch all businesses in parallel (eliminates N+1 problem)
        const businessMap = await batchFetchBusinesses(businessIds);

        productsSnapshot.docs.forEach((docSnap) => {
          const product = { id: docSnap.id, ...docSnap.data() } as Product;

          // Filter in memory (graceful degradation when indexes not available)
          if (!product.isEnabled) return;

          // Get business info from map (already fetched)
          const business = businessMap.get(product.businessId);
          const businessName = business?.businessName || 'Unknown Business';
          const location = business?.address?.village || 'Unknown Location';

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
            inquiryCount: product.inquiries?.length || 0,
            rating: product.customerRating?.average || 0,
            ratingCount: product.customerRating?.ratings?.length || 0,
            originalData: product,
          });
        });
      } catch (error) {
        console.error('Error fetching products:', error);
      }
    }

    // Fetch Services (if type is 'service')
    if (typeFilter === 'service') {
      try {
        // Use single where clause to avoid index requirement - filter in memory
        const servicesQuery = query(
          collection(db, SERVICES_COLLECTION),
          where('active', '==', true)
        );
        const servicesSnapshot = await getDocs(servicesQuery);

        // Collect all unique business IDs for batch fetching
        const businessIds = servicesSnapshot.docs.map(doc => doc.data().businessId as string);

        // OPTIMIZED: Batch fetch all businesses in parallel (eliminates N+1 problem)
        const businessMap = await batchFetchBusinesses(businessIds);

        servicesSnapshot.docs.forEach((docSnap) => {
          const service = { id: docSnap.id, ...docSnap.data() } as any;

          // Filter in memory (graceful degradation when indexes not available)
          if (!service.isEnabled) return;

          // Get business info from map (already fetched)
          const business = businessMap.get(service.businessId);
          const businessName = business?.businessName || 'Unknown Business';
          const location = business?.address?.village || 'Unknown Location';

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
            inquiryCount: service.inquiryCount || 0,
            rating: service.rating || 0,
            ratingCount: service.ratingCount || 0,
            originalData: service,
          });
        });
      } catch (error) {
        console.error('Error fetching services:', error);
      }
    }

    // Fetch Businesses (if type is 'business')
    if (typeFilter === 'business') {
      try {
        // Use single where clause to avoid index requirement - filter in memory
        const businessesQuery = query(
          collection(db, BUSINESSES_COLLECTION),
          where('active', '==', true)
        );
        const businessesSnapshot = await getDocs(businessesQuery);

        businessesSnapshot.docs.forEach((docSnap) => {
          const business = { id: docSnap.id, ...docSnap.data() } as Business;

          // Filter in memory - only show approved and active businesses
          if (business.status !== BusinessStatus.APPROVED || !business.active) return;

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
            originalData: business,
          });
        });
      } catch (error) {
        console.error('Error fetching businesses:', error);
      }
    }

    // Apply client-side sorting (all sorting done in memory without indexes)
    if (sortBy === 'alphabetical') {
      allItems.sort((a, b) => a.name.localeCompare(b.name));
    } else if (sortBy === 'popular') {
      allItems.sort((a, b) => {
        const aPopularity = (a.inquiryCount || 0) + (a.views || 0);
        const bPopularity = (b.inquiryCount || 0) + (b.views || 0);
        return bPopularity - aPopularity;
      });
    } else {
      // Default: latest
      allItems.sort((a, b) => {
        const aTime = a.createdAt?.toMillis?.() || 0;
        const bTime = b.createdAt?.toMillis?.() || 0;
        return bTime - aTime;
      });
    }

    // Apply category filter (client-side for now, can be moved to DB with array-contains)
    let filteredItems = allItems;
    if (options?.category) {
      filteredItems = allItems.filter((item) =>
        item.categories?.some((cat) =>
          cat.toLowerCase().includes(options.category!.toLowerCase())
        )
      );
    }

    // Apply search filter (client-side - full-text search requires external service)
    if (options?.searchQuery) {
      const searchQuery = options.searchQuery.toLowerCase();
      filteredItems = filteredItems.filter((item) =>
        item.name.toLowerCase().includes(searchQuery) ||
        item.description.toLowerCase().includes(searchQuery) ||
        item.tags?.some((tag) => tag.toLowerCase().includes(searchQuery)) ||
        item.location?.toLowerCase().includes(searchQuery) ||
        item.businessName?.toLowerCase().includes(searchQuery)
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
  _userName: string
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
 * Record a view when user views product/service details
 * Ignores duplicate views from the same user within 1 hour
 */
export const recordProductServiceView = async (
  itemId: string,
  itemType: 'product' | 'service',
  userId: string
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
    const existingViews = itemData.views || [];

    // Check if user has viewed within the last hour
    const oneHourAgo = Timestamp.fromMillis(Date.now() - 60 * 60 * 1000);
    const recentView = existingViews.find((view: any) =>
      view.userId === userId &&
      view.timestamp &&
      view.timestamp.toMillis() > oneHourAgo.toMillis()
    );

    // If user has viewed within the last hour, ignore this view
    if (recentView) {
      return;
    }

    // Add new view
    const newView = {
      userId,
      timestamp: Timestamp.now(),
    };

    const updatedViews = [...existingViews, newView];

    // Update document with new view
    await updateDoc(itemRef, {
      views: updatedViews,
    });

  } catch (error) {
    console.error('Error recording view:', error);
    // Non-critical, so we don't throw
  }
};

/**
 * Get all unique categories from products, services, and businesses
 * OPTIMIZED VERSION with indexed queries and parallel fetching
 */
export const getAllAvailableCategories = async (): Promise<string[]> => {
  try {
    const categoriesSet = new Set<string>();

    // OPTIMIZED: Run all three queries in parallel instead of sequentially
    const [productsSnapshot, servicesSnapshot, businessesSnapshot] = await Promise.all([
      // Products query - single where to avoid index requirement
      getDocs(
        query(
          collection(db, PRODUCTS_COLLECTION),
          where('active', '==', true),
          limit(500)
        )
      ),
      // Services query - single where to avoid index requirement
      getDocs(
        query(
          collection(db, SERVICES_COLLECTION),
          where('active', '==', true),
          limit(500)
        )
      ),
      // Businesses query - single where to avoid index requirement
      getDocs(
        query(
          collection(db, BUSINESSES_COLLECTION),
          where('active', '==', true),
          limit(500)
        )
      ),
    ]);

    // Extract categories from products (filter in memory)
    productsSnapshot.docs.forEach((doc) => {
      const data = doc.data();
      if (data.isEnabled) {
        const categories = data.categories || [];
        categories.forEach((cat: string) => categoriesSet.add(cat));
      }
    });

    // Extract categories from services (filter in memory)
    servicesSnapshot.docs.forEach((doc) => {
      const data = doc.data();
      if (data.isEnabled) {
        const categories = data.categories || [];
        categories.forEach((cat: string) => categoriesSet.add(cat));
      }
    });

    // Extract categories from businesses (filter in memory)
    businessesSnapshot.docs.forEach((doc) => {
      const data = doc.data();
      if (data.status === BusinessStatus.APPROVED && data.active) {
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
