import {
      collection,
      doc,
      getDoc,
      getDocs,
      updateDoc,
      query,
      where,
      orderBy,
      serverTimestamp,
      increment,
      writeBatch,
      limit,
      arrayUnion,
      Timestamp,
      arrayRemove, // Added for inquiries
} from "firebase/firestore";
import { db } from "@config/firebase";
import { Product, ProductCreateData, ProductUpdateData } from "@/types/product";
import {
      uploadProductImages,
      deleteMultipleImages,
} from "@services/firebase/storage";
import {
      getBusiness,
      getBusinessesByOwnerId,
} from "@services/firebase/business";
import { InquiryType, RatingType } from "@/types/common";

const PRODUCTS_COLLECTION = "products";
const BUSINESSES_COLLECTION = "businesses";
const USERS_COLLECTION = "users";

// Helper to normalize Firebase Timestamp or JS Date to milliseconds
const toMillis = (val: any): number => {
      if (!val) return 0;
      // Firestore Timestamp has toMillis()
      if (typeof val.toMillis === "function") return val.toMillis();
      if (val instanceof Date) return val.getTime();
      // Fallback: if it's a number (older code), return it
      if (typeof val === "number") return val;
      return 0;
};

/**
 * Create a new product for a business
 */
export const createProduct = async (
      businessId: string,
      userId: string,
      data: ProductCreateData
): Promise<string> => {
      try {
            const productRef = doc(collection(db, PRODUCTS_COLLECTION));
            const productId = productRef.id;

            // Get business details
            const business = await getBusiness(businessId);
            if (!business) {
                  throw new Error("Business not found");
            }
            if (business.ownerId !== userId) {
                  throw new Error(
                        "Unauthorized: You can only add products to your own business"
                  );
            }

            // Upload images
            let imageUrls: string[] = [];
            if (data.images && data.images.length > 0) {
                  imageUrls = await uploadProductImages(
                        businessId,
                        productId,
                        data.images
                  );
            }

            // Create product object based on new schema
            const product: Omit<Product, "id"> = {
                  businessId,

                  name: data.name,
                  description: data.description,
                  specification: data.specification || [],

                  categories: data.categories,
                  tags: data.tags || [],
                  images: imageUrls,

                  priceRange: data.priceRange,

                  isAvailable: true,
                  active: true,
                  isEnabled: true,

                  customerRating: {
                        ratings: [],
                        average: 0,
                  },

                  inquiries: [],

                  deletedAt: null,
                  createdAt: serverTimestamp() as Timestamp,
                  updatedAt: serverTimestamp() as Timestamp,

                  createdBy: userId,
            };

            // Use a batch write to create product and update business analytics atomically
            const batch = writeBatch(db);

            batch.set(productRef, product);

            // Update business analytics
            const businessRef = doc(db, BUSINESSES_COLLECTION, businessId);
            batch.update(businessRef, {
                  "analytics.totalProducts": increment(1),
                  "analytics.activeProducts": increment(1), // New product isactive
                  "analytics.lastUpdated": serverTimestamp(),
                  updatedAt: serverTimestamp(),
            });

            await batch.commit();

            return productId;
      } catch (error) {
            console.error("Error creating product:", error);
            throw error;
      }
};

/**
 * Update an existing product
 */
export const updateProduct = async (
      productId: string,
      userId: string,
      data: ProductUpdateData, // This now matches your form data
      newImages: File[] = [],
      imagesToDelete: string[] = []
): Promise<void> => {
      try {
            const productRef = doc(db, PRODUCTS_COLLECTION, productId);
            const productSnap = await getDoc(productRef);

            if (!productSnap.exists()) {
                  throw new Error("Product not found");
            }

            const product = {
                  id: productSnap.id,
                  ...productSnap.data(),
            } as Product;

            // Verify ownership
            if (product.createdBy !== userId) {
                  throw new Error(
                        "Unauthorized: You can only update your own products"
                  );
            }

            // --- Image Handling (Same as before) ---
            let newImageUrls: string[] = [];
            if (imagesToDelete.length > 0) {
                  await deleteMultipleImages(imagesToDelete);
            }
            if (newImages.length > 0) {
                  // Use the *original* businessId for storage path, even if changing
                  // Note: This means images stay in the original business's folder.
                  // Moving them is much more complex (download/re-upload).
                  newImageUrls = await uploadProductImages(
                        product.businessId,
                        productId,
                        newImages
                  );
            }
            const existingImages = product.images.filter(
                  (url) => !imagesToDelete.includes(url)
            );
            const allImages = [...existingImages, ...newImageUrls];
            // --- End Image Handling ---

            // Use a batch write for all updates
            const batch = writeBatch(db);

            // 1. Set the product update
            batch.update(productRef, {
                  ...data, // This contains all form fields (name, desc, businessId, etc.)
                  images: allImages,
                  updatedAt: serverTimestamp(),
            });

            // --- Analytics Handling ---
            const newBusinessId = data.businessId || product.businessId;
            const businessHasChanged = newBusinessId !== product.businessId;

            // Define the "active" state based on all 3 flags
            const wasActive =
                  product.isAvailable && product.active && product.isEnabled;

            // Use new data value if present, otherwise fall back to existing product value
            const newIsAvailable =
                  data.isAvailable !== undefined
                        ? data.isAvailable
                        : product.isAvailable;
            const newIsEnabled =
                  data.isEnabled !== undefined
                        ? data.isEnabled
                        : product.isEnabled;
            const newActive = product.active; // 'active' is not in the form, assume it's true unless soft-deleted

            const isActive = newIsAvailable && newActive && newIsEnabled;

            // 2. Handle Business Analytics
            if (businessHasChanged) {
                  // Business HAS changed
                  // 2a. Decrement analytics on OLD business
                  const oldBusinessRef = doc(
                        db,
                        BUSINESSES_COLLECTION,
                        product.businessId
                  );
                  batch.update(oldBusinessRef, {
                        "analytics.totalProducts": increment(-1),
                        "analytics.activeProducts": increment(
                              wasActive ? -1 : 0
                        ),
                        "analytics.lastUpdated": serverTimestamp(),
                        updatedAt: serverTimestamp(),
                  });

                  // 2b. Increment analytics on NEW business
                  const newBusinessRef = doc(
                        db,
                        BUSINESSES_COLLECTION,
                        newBusinessId
                  );
                  batch.update(newBusinessRef, {
                        "analytics.totalProducts": increment(1),
                        "analytics.activeProducts": increment(isActive ? 1 : 0),
                        "analytics.lastUpdated": serverTimestamp(),
                        updatedAt: serverTimestamp(),
                  });
            } else if (wasActive !== isActive) {
                  // Business has NOT changed, but active status has
                  const businessRef = doc(
                        db,
                        BUSINESSES_COLLECTION,
                        product.businessId
                  );
                  batch.update(businessRef, {
                        "analytics.activeProducts": increment(
                              isActive ? 1 : -1
                        ),
                        "analytics.lastUpdated": serverTimestamp(),
                        updatedAt: serverTimestamp(),
                  });
            }

            // 3. Commit all changes
            await batch.commit();
      } catch (error) {
            console.error("Error updating product:", error);
            throw error;
      }
};

/**
 * Delete a product (Soft Delete)
 */
export const deleteProduct = async (
      productId: string,
      userId: string
): Promise<void> => {
      try {
            const productRef = doc(db, PRODUCTS_COLLECTION, productId);
            const productSnap = await getDoc(productRef);

            if (!productSnap.exists()) {
                  throw new Error("Product not found");
            }

            const product = productSnap.data() as Product;

            // Verify ownership
            if (product.createdBy !== userId) {
                  throw new Error(
                        "Unauthorized: You can only delete your own products"
                  );
            }

            // Soft delete: Do NOT delete images from storage

            // Use a batch write to update product and business analytics
            const batch = writeBatch(db);

            // 1. Mark product as inactive and set deletedAt timestamp
            batch.update(productRef, {
                  active: false,
                  deletedAt: serverTimestamp(),
                  updatedAt: serverTimestamp(),
            });

            // 2. Update business analytics
            const businessRef = doc(
                  db,
                  BUSINESSES_COLLECTION,
                  product.businessId
            );
            batch.update(businessRef, {
                  // Do not decrement totalProducts on soft delete
                  // 'analytics.totalProducts': increment(-1),

                  // DecrementactiveProducts only if it wasactiveand available
                  "analytics.activeProducts": increment(
                        product.isAvailable && product.active ? -1 : 0
                  ),
                  "analytics.lastUpdated": serverTimestamp(),
                  updatedAt: serverTimestamp(),
            });

            await batch.commit();
      } catch (error) {
            console.error("Error deleting product:", error);
            throw error;
      }
};

/**
 * Get a single product by its ID
 */
export const getProduct = async (
      productId: string
): Promise<Product | null> => {
      try {
            const productRef = doc(db, PRODUCTS_COLLECTION, productId);
            const productSnap = await getDoc(productRef);

            if (!productSnap.exists()) {
                  return null;
            }

            const product = {
                  id: productSnap.id,
                  ...productSnap.data(),
            } as Product;

            // Return null if product is soft-deleted
            if (!product.active) {
                  return null;
            }

            return product;
      } catch (error) {
            console.error("Error getting product:", error);
            throw error;
      }
};

/**
 * Get allactiveproducts for a specific business
 */
export const getBusinessProducts = async (
      businessId: string
): Promise<Product[]> => {
      try {
            const q = query(
                  collection(db, PRODUCTS_COLLECTION),
                  where("businessId", "==", businessId),
                  where("active", "==", true), // Filter out soft-deleted
                  orderBy("createdAt", "desc")
            );
            const snapshot = await getDocs(q);
            return snapshot.docs.map(
                  (doc) => ({ id: doc.id, ...doc.data() } as Product)
            );
      } catch (error) {
            console.error("Error getting business products:", error);
            throw error;
      }
};

/**
 * Get allactiveproducts owned by a specific user (across all their businesses)
 */
export const getProductsByUserId = async (
      userId: string
): Promise<Product[]> => {
      try {
            // First, find all businesses owned by this user
            const businesses = await getBusinessesByOwnerId(userId);
            if (businesses.length === 0) {
                  return []; // User owns no businesses, so they have no products
            }

            const businessIds = businesses.map((b) => b.id);
            const allProducts: Product[] = [];

            // Firestore 'in' queries are limited to 30 items.
            // We must chunk the business IDs into groups of 30.
            const CHUNK_SIZE = 30;

            for (let i = 0; i < businessIds.length; i += CHUNK_SIZE) {
                  const chunk = businessIds.slice(i, i + CHUNK_SIZE);

                  const q = query(
                        collection(db, PRODUCTS_COLLECTION),
                        where("businessId", "in", chunk),
                        where("active", "==", true) // Filter out soft-deleted
                  );

                  const snapshot = await getDocs(q);
                  const chunkProducts = snapshot.docs.map(
                        (doc) => ({ id: doc.id, ...doc.data() } as Product)
                  );
                  allProducts.push(...chunkProducts);
            }

            // Sort the combined results in-memory (handle Firestore Timestamp or JS Date)
            allProducts.sort((a, b) => {
                  const aTime = toMillis(a.createdAt);
                  const bTime = toMillis(b.createdAt);
                  return bTime - aTime; // Sort descending
            });

            return allProducts;
      } catch (error) {
            console.error("Error getting products by user ID:", error);
            throw error;
      }
};

/**
 * Get allactiveand available products from all businesses
 */
export const getAllProducts = async (
      limitCount: number = 50
): Promise<Product[]> => {
      try {
            const q = query(
                  collection(db, PRODUCTS_COLLECTION),
                  orderBy("createdAt", "desc"),
                  where("isAvailable", "==", true),
                  where("active", "==", true), // Filter out soft-deleted
                  limit(limitCount)
            );
            const snapshot = await getDocs(q);
            return snapshot.docs.map(
                  (doc) => ({ id: doc.id, ...doc.data() } as Product)
            );
      } catch (error) {
            console.error("Error getting all products:", error);
            throw error;
      }
};

/**
 * Get all enabled and active products for public marketplace
 */
export const getMarketplaceProducts = async (): Promise<Product[]> => {
      try {
            const q = query(
                  collection(db, PRODUCTS_COLLECTION),
                  where("active", "==", true),
                  where("isEnabled", "==", true),
                  where("isAvailable", "==", true),
                  orderBy("createdAt", "desc")
            );
            const snapshot = await getDocs(q);
            return snapshot.docs.map(
                  (doc) => ({ id: doc.id, ...doc.data() } as Product)
            );
      } catch (error) {
            console.error("Error getting marketplace products:", error);
            throw error;
      }
};

/**
 * Increment product inquiry count and optionally add user to inquiries list
 */
const TWENTY_FOUR_HOURS_MS = 24 * 60 * 60 * 1000; // 86,400,000

export const incrementProductInquiry = async (
      productId: string,
      userId?: string // Optional userId
): Promise<void> => {
      // Exit if no user is provided, as we cannot track the inquiry
      if (!userId) {
            console.warn("Cannot increment product inquiry without a userId.");
            return;
      }

      try {
            const productRef = doc(db, PRODUCTS_COLLECTION, productId);
            const productSnap = await getDoc(productRef);

            if (!productSnap.exists()) {
                  throw new Error("Product not found");
            }

            const productData = productSnap.data();
            const existingInquiries = (productData.inquiries || []) as InquiryType[];

            // Find the most recent inquiry by this user
            const lastInquiry = existingInquiries
                  .filter((inquiry) => inquiry.inquiryBy === userId)
                  .sort((a, b) => b.inquiryAt.toMillis() - a.inquiryAt.toMillis())[0];

            const now = Timestamp.now().toMillis();
            let shouldAddInquiry = true;

            if (lastInquiry) {
                  const lastInquiryTime = lastInquiry.inquiryAt.toMillis();
                  // Check if the last inquiry was within the last 24 hours
                  if (now - lastInquiryTime < TWENTY_FOUR_HOURS_MS) {
                        shouldAddInquiry = false;
                        console.log(
                              `User ${userId} already inquired about product ${productId} within the last 24 hours. Skipping update.`
                        );
                  }
            }

            if (shouldAddInquiry) {
                  const newInquiry: InquiryType = {
                        inquiryBy: userId,
                        inquiryAt: Timestamp.now(),
                  };

                  await updateDoc(productRef, {
                        // We use arrayUnion to add the new entry. 
                        // Note: If you were tracking total inquiries, you would add an increment here.
                        inquiries: arrayUnion(newInquiry),
                  });
            }
      } catch (error) {
            console.error("Error checking or incrementing product inquiry:", error);
            // Non-critical, so we don't throw
      }
};


// rating the product
/**
 * Helper to recalculate the average rating from a list of RatingType
 * @param ratings The array of RatingType objects.
 * @returns The new average rating rounded to one decimal place.
 */
const recalculateAverageRating = (ratings: RatingType[]): number => {
  if (ratings.length === 0) return 0;
  const sum = ratings.reduce((acc, r) => acc + r.rate, 0);
  // Round to one decimal place (e.g., 4.3)
  return Math.round((sum / ratings.length) * 10) / 10;
};


/**
 * Add a new rating or update an existing one for a product
 * * Logic:
 * 1. Fetch the existing product and ratings.
 * 2. If the user already rated, remove the old RatingType object using arrayRemove.
 * 3. Add the new RatingType object using arrayUnion.
 * 4. Recalculate and update the average rating.
 * All array updates and average updates are done atomically via a batch.
 */
export const addOrUpdateProductRating = async (
  productId: string,
  userId: string,
  ratingValue: number
): Promise<void> => {
  if (ratingValue < 1 || ratingValue > 5) {
    throw new Error('Rating value must be between 1 and 5');
  }

  try {
    const productRef = doc(db, PRODUCTS_COLLECTION, productId);
    const productSnap = await getDoc(productRef); //

    if (!productSnap.exists()) {
      throw new Error("Product not found");
    }

    const product = { id: productSnap.id, ...productSnap.data() } as Product;
    // Safely access the ratings array
    const existingRatings: RatingType[] = product.customerRating?.ratings || []; 

    // Find if the user has already rated
    const existingRating = existingRatings.find(
      (r) => r.userId === userId
    );

    const newRating: RatingType = {
      userId: userId,
      rate: ratingValue,
      timestamp: Timestamp.now(),
    };

    let ratingsForCalculation: RatingType[] = [];
    const batch = writeBatch(db); //

    if (existingRating) {
      // 1. User has rated before: Remove the old rating object.
      // Firestore's arrayRemove must match the exact object stored.
      batch.update(productRef, {
        'customerRating.ratings': arrayRemove(existingRating),
      }); //

      // Update the in-memory array for correct average calculation
      ratingsForCalculation = existingRatings.filter(
        (r) => r.userId !== userId
      );
      ratingsForCalculation.push(newRating);

    } else {
      // New rating: the list of ratings is simply extended for calculation
      ratingsForCalculation = [...existingRatings, newRating];
    }
    
    // 2. Add the new/updated rating object to the array. 
    // This runs after arrayRemove in the batch, ensuring the array is updated.
    batch.update(productRef, {
      'customerRating.ratings': arrayUnion(newRating), //
    });

    // 3. Recalculate and update the average
    const newAverage = recalculateAverageRating(ratingsForCalculation);

    batch.update(productRef, {
      'customerRating.average': newAverage, //
      updatedAt: serverTimestamp(), //
    });
    
    await batch.commit(); //

  } catch (error) {
    console.error('Error adding/updating product rating:', error);
    throw error;
  }
};

/**
 * Get user's rating for a specific product
 */
export const getUserProductRating = async (
  productId: string,
  userId: string
): Promise<number | null> => {
  try {
    const productRef = doc(db, PRODUCTS_COLLECTION, productId);
    const productSnap = await getDoc(productRef);

    if (!productSnap.exists()) {
      return null;
    }

    const product = { id: productSnap.id, ...productSnap.data() } as Product;
    const existingRatings: RatingType[] = product.customerRating?.ratings || [];

    const userRating = existingRatings.find((r) => r.userId === userId);
    return userRating ? userRating.rate : null;
  } catch (error) {
    console.error('Error getting user product rating:', error);
    return null;
  }
};

// ==================== ADMIN FUNCTIONS ====================

/**
 * Get products analytics for admin dashboard
 */
export const getProductsAnalytics = async (): Promise<{
      totalProducts: number;
      activeProducts: number;
      inactiveProducts: number;
      categoriesCount: number;
      totalInquiries: number;
      allCategories: string[];
}> => {
      try {
            const productsQuery = query(collection(db, PRODUCTS_COLLECTION));
            const snapshot = await getDocs(productsQuery);

            const products = snapshot.docs.map((doc) => doc.data() as Product);
            const totalProducts = products.filter((p) => p.active).length;
            const activeProducts = products.filter(
                  (p) => p.active && p.isEnabled
            ).length;
            const inactiveProducts = products.filter(
                  (p) => p.active && !p.isEnabled
            ).length;

            // Calculate total inquiries
            const totalInquiries = products
                  .filter((p) => p.active)
                  .reduce((sum, p) => sum + (p.inquiries?.length || 0), 0);

            // Get unique categories
            const categories = new Set<string>();
            products.forEach((p) => {
                  if (p.active && p.categories) {
                        p.categories.forEach((cat) => categories.add(cat));
                  }
            });

            const allCategories = Array.from(categories).sort();

            return {
                  totalProducts,
                  activeProducts,
                  inactiveProducts,
                  categoriesCount: categories.size,
                  totalInquiries,
                  allCategories,
            };
      } catch (error) {
            console.error("Error getting products analytics:", error);
            throw error;
      }
};

export interface AdminProductsQueryOptions {
      page?: number;
      pageSize?: number;
      sortBy?: "name" | "price" | "createdAt" | "updatedAt";
      sortOrder?: "asc" | "desc";
      businessId?: string;
      category?: string;
      isEnabled?: boolean;
      searchTerm?: string;
}

export interface ProductWithDetails extends Product {
      businessName?: string;
      createdByName?: string;
}

export interface PaginatedProductsResult {
      products: ProductWithDetails[];
      total: number;
      page: number;
      pageSize: number;
      totalPages: number;
}

/**
 * Get all products for admin with pagination, sorting, and filtering
 */
export const getAdminProducts = async (
      options: AdminProductsQueryOptions = {}
): Promise<PaginatedProductsResult> => {
      try {
            const {
                  page = 1,
                  pageSize = 25,
                  sortBy = "createdAt",
                  sortOrder = "desc",
                  businessId,
                  category,
                  isEnabled,
                  searchTerm,
            } = options;

            // Fetch all active products (we'll filter and sort client-side to avoid index requirements)
            const q = query(
                  collection(db, PRODUCTS_COLLECTION),
                  where("active", "==", true)
            );

            const snapshot = await getDocs(q);
            let products = snapshot.docs.map(
                  (doc) => ({ id: doc.id, ...doc.data() } as Product)
            );

            // Fetch business and user details for each product
            const productsWithDetails: ProductWithDetails[] = await Promise.all(
                  products.map(async (product) => {
                        const productWithDetails: ProductWithDetails = {
                              ...product,
                        };

                        // Fetch business name
                        try {
                              const businessDoc = await getDoc(
                                    doc(
                                          db,
                                          BUSINESSES_COLLECTION,
                                          product.businessId
                                    )
                              );
                              if (businessDoc.exists()) {
                                    productWithDetails.businessName =
                                          businessDoc.data().businessName;
                              }
                        } catch (error) {
                              console.error("Error fetching business:", error);
                        }

                        // Fetch creator name
                        try {
                              const userDoc = await getDoc(
                                    doc(db, USERS_COLLECTION, product.createdBy)
                              );
                              if (userDoc.exists()) {
                                    productWithDetails.createdByName =
                                          userDoc.data().name;
                              }
                        } catch (error) {
                              console.error("Error fetching user:", error);
                        }

                        return productWithDetails;
                  })
            );

            products = productsWithDetails;

            // Client-side filtering
            if (businessId) {
                  products = products.filter((p) => p.businessId === businessId);
            }

            if (category) {
                  // category comes as string from query options; cast to BusinessCategory for comparison
                  products = products.filter((p) =>
                        p.categories?.includes(category as unknown as any)
                  );
            }

            if (isEnabled !== undefined) {
                  products = products.filter((p) => p.isEnabled === isEnabled);
            }

            if (searchTerm) {
                  const term = searchTerm.toLowerCase();
                  products = products.filter(
                        (p) =>
                              p.name.toLowerCase().includes(term) ||
                              p.categories?.some((cat) =>
                                    cat.toLowerCase().includes(term)
                              ) ||
                              p.tags?.some((tag) =>
                                    tag.toLowerCase().includes(term)
                              )
                  );
            }

            // Client-side sorting
            products.sort((a, b) => {
                  let aVal: any, bVal: any;

                  if (sortBy === "name") {
                        aVal = a.name.toLowerCase();
                        bVal = b.name.toLowerCase();
                  } else if (sortBy === "createdAt" || sortBy === "updatedAt") {
                        aVal = toMillis((a as any)[sortBy]);
                        bVal = toMillis((b as any)[sortBy]);
                  } else {
                        return 0;
                  }

                  if (sortOrder === "asc") {
                        return aVal > bVal ? 1 : -1;
                  } else {
                        return aVal < bVal ? 1 : -1;
                  }
            });

            // Calculate pagination
            const total = products.length;
            const totalPages = Math.ceil(total / pageSize);
            const startIndex = (page - 1) * pageSize;
            const endIndex = startIndex + pageSize;
            const paginatedProducts = products.slice(startIndex, endIndex);

            return {
                  products: paginatedProducts,
                  total,
                  page,
                  pageSize,
                  totalPages,
            };
      } catch (error) {
            console.error("Error getting admin products:", error);
            throw error;
      }
};

/**
 * Admin soft delete product
 */
export const adminDeleteProduct = async (productId: string): Promise<void> => {
      try {
            const productRef = doc(db, PRODUCTS_COLLECTION, productId);
            const productSnap = await getDoc(productRef);

            if (!productSnap.exists()) {
                  throw new Error("Product not found");
            }

            const product = productSnap.data() as Product;

            // Use a batch write
            const batch = writeBatch(db);

            // Mark product as inactive
            batch.update(productRef, {
                  active: false,
                  deletedAt: serverTimestamp(),
                  updatedAt: serverTimestamp(),
            });

            // Update business analytics
            const businessRef = doc(
                  db,
                  BUSINESSES_COLLECTION,
                  product.businessId
            );
            batch.update(businessRef, {
                  "analytics.activeProducts": increment(
                        product.isEnabled ? -1 : 0
                  ),
                  "analytics.lastUpdated": serverTimestamp(),
                  updatedAt: serverTimestamp(),
            });

            await batch.commit();
      } catch (error) {
            console.error("Error admin deleting product:", error);
            throw error;
      }
};

/**
 * Admin toggle product enabled status
 */
export const adminToggleProductStatus = async (
      productId: string,
      isEnabled: boolean
): Promise<void> => {
      try {
            const productRef = doc(db, PRODUCTS_COLLECTION, productId);
            const productSnap = await getDoc(productRef);

            if (!productSnap.exists()) {
                  throw new Error("Product not found");
            }

            const product = productSnap.data() as Product;

            // Use a batch write
            const batch = writeBatch(db);

            // Update product status
            batch.update(productRef, {
                  isEnabled,
                  updatedAt: serverTimestamp(),
            });

            // Update business analytics
            const businessRef = doc(
                  db,
                  BUSINESSES_COLLECTION,
                  product.businessId
            );

            // If changing from enabled to disabled, decrement activeProducts
            // If changing from disabled to enabled, increment activeProducts
            const analyticsChange = isEnabled ? 1 : -1;

            batch.update(businessRef, {
                  "analytics.activeProducts": increment(analyticsChange),
                  "analytics.lastUpdated": serverTimestamp(),
                  updatedAt: serverTimestamp(),
            });

            await batch.commit();
      } catch (error) {
            console.error("Error admin toggling product status:", error);
            throw error;
      }
};
