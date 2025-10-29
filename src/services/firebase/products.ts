import {
  collection,
  doc,
  getDoc,
  getDocs,
  updateDoc,
  query,
  where,
  orderBy,
  Timestamp,
  serverTimestamp,
  increment,
  writeBatch,
  limit,
  arrayUnion, // Added for inquiries
} from 'firebase/firestore';
import { db } from '@config/firebase';
import {
  Product,
  ProductCreateData,
  ProductUpdateData,
} from '@/types/business';
import {
  uploadProductImages,
  deleteMultipleImages,
} from '@services/firebase/storage';
import { getBusiness, getBusinessesByOwnerId } from '@services/firebase/business';

const PRODUCTS_COLLECTION = 'products';
const BUSINESSES_COLLECTION = 'businesses';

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
      throw new Error('Business not found');
    }
    if (business.ownerId !== userId) {
      throw new Error('Unauthorized: You can only add products to your own business');
    }

    // Upload images
    let imageUrls: string[] = [];
    if (data.images && data.images.length > 0) {
      imageUrls = await uploadProductImages(businessId, productId, data.images);
    }

    // Create product object based on new schema
    const product: Omit<Product, 'id'> = {
      businessId,

      name: data.name,
      description: data.description,
      specification: data.specification || [],

      categories: data.categories,
      tags: data.tags,
      images: imageUrls,
      
      priceRange: data.priceRange,

      isAvailable: true,
     active: true, 
      isEnabled: true, 

      inquiryCount: 0, 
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
      'analytics.totalProducts': increment(1),
      'analytics.activeProducts': increment(1), // New product isactive
      'analytics.lastUpdated': serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    await batch.commit();

    return productId;
  } catch (error) {
    console.error('Error creating product:', error);
    throw error;
  }
};

/**
 * Update an existing product
 */
export const updateProduct = async (
  productId: string,
  userId: string,
  data: ProductUpdateData, // Assuming ProductUpdateData is updated for new schema
  newImages: File[] = [],
  imagesToDelete: string[] = []
): Promise<void> => {
  try {
    const productRef = doc(db, PRODUCTS_COLLECTION, productId);
    const productSnap = await getDoc(productRef);

    if (!productSnap.exists()) {
      throw new Error('Product not found');
    }

    const product = { id: productSnap.id, ...productSnap.data() } as Product;

    // Verify ownership
    if (product.createdBy !== userId) {
      throw new Error('Unauthorized: You can only update your own products');
    }

    let newImageUrls: string[] = [];

    // 1. Delete old images
    if (imagesToDelete.length > 0) {
      await deleteMultipleImages(imagesToDelete);
    }

    // 2. Upload new images
    if (newImages.length > 0) {
      newImageUrls = await uploadProductImages(
        product.businessId,
        productId,
        newImages
      );
    }

    // 3. Create final image array
    const existingImages = product.images.filter(
      (url) => !imagesToDelete.includes(url)
    );
    const allImages = [...existingImages, ...newImageUrls];

    // 4. Update product document
    await updateDoc(productRef, {
      ...data,
      images: allImages,
      updatedAt: serverTimestamp(),
    });

    // 5. Update business analytics ifactivestatus changed
    // Checks if the *combination* of isAvailable andactivehas changed
    const wasActive = product.isAvailable && product.active;
    
    // Use new data value if present, otherwise fall back to existing product value
    const newIsAvailable = data.isAvailable !== undefined ? data.isAvailable : product.isAvailable;
    const newIsActive = data.active !== undefined ? data.active : product.active;
    const isActive = newIsAvailable && newIsActive;

    if (wasActive !== isActive) {
      const businessRef = doc(db, BUSINESSES_COLLECTION, product.businessId);
      await updateDoc(businessRef, {
        'analytics.activeProducts': increment(isActive ? 1 : -1),
        'analytics.lastUpdated': serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    console.error('Error updating product:', error);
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
      throw new Error('Product not found');
    }

    const product = productSnap.data() as Product;

    // Verify ownership
    if (product.createdBy !== userId) {
      throw new Error('Unauthorized: You can only delete your own products');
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
    const businessRef = doc(db, BUSINESSES_COLLECTION, product.businessId);
    batch.update(businessRef, {
      // Do not decrement totalProducts on soft delete
      // 'analytics.totalProducts': increment(-1), 
      
      // DecrementactiveProducts only if it wasactiveand available
      'analytics.activeProducts': increment(product.isAvailable && product.active ? -1 : 0),
      'analytics.lastUpdated': serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    await batch.commit();
  } catch (error) {
    console.error('Error deleting product:', error);
    throw error;
  }
};

/**
 * Get a single product by its ID
 */
export const getProduct = async (productId: string): Promise<Product | null> => {
  try {
    const productRef = doc(db, PRODUCTS_COLLECTION, productId);
    const productSnap = await getDoc(productRef);

    if (!productSnap.exists()) {
      return null;
    }

    const product = { id: productSnap.id, ...productSnap.data() } as Product;

    // Return null if product is soft-deleted
    if (!product.active) {
      return null;
    }
    
    return product;
  } catch (error) {
    console.error('Error getting product:', error);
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
      where('businessId', '==', businessId),
      where('active', '==', true), // Filter out soft-deleted
      orderBy('createdAt', 'desc')
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() } as Product));
  } catch (error) {
    console.error('Error getting business products:', error);
    throw error;
  }
};

/**
 * Get allactiveproducts owned by a specific user (across all their businesses)
 */
export const getProductsByUserId = async (userId: string): Promise<Product[]> => {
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
        where('businessId', 'in', chunk),
        where('active', '==', true) // Filter out soft-deleted
      );

      const snapshot = await getDocs(q);
      const chunkProducts = snapshot.docs.map(
        (doc) => ({ id: doc.id, ...doc.data() } as Product)
      );
      allProducts.push(...chunkProducts);
    }

    // Sort the combined results in-memory
    allProducts.sort((a, b) => {
      const aTime = a.createdAt?.toMillis ? a.createdAt.toMillis() : 0;
      const bTime = b.createdAt?.toMillis ? b.createdAt.toMillis() : 0;
      return bTime - aTime; // Sort descending
    });

    return allProducts;
    
  } catch (error) {
    console.error('Error getting products by user ID:', error);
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
      orderBy('createdAt', 'desc'),
      where('isAvailable', '==', true),
      where('active', '==', true), // Filter out soft-deleted
      limit(limitCount)
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() } as Product));
  } catch (error) {
    console.error('Error getting all products:', error);
    throw error;
  }
};

/**
 * Increment product inquiry count and optionally add user to inquiries list
 */
export const incrementProductInquiry = async (
  productId: string,
  userId?: string // Optional userId as requested
): Promise<void> => {
  try {
    const productRef = doc(db, PRODUCTS_COLLECTION, productId);

    // Prepare update payload
    const updateData: { inquiryCount: any; inquiries?: any } = {
      inquiryCount: increment(1),
    };

    // If userId is provided, add it to the inquiries array
    if (userId) {
      updateData.inquiries = arrayUnion(userId);
    }

    await updateDoc(productRef, updateData);
  } catch (error) {
    console.error('Error incrementing product inquiry:', error);
    // Non-critical, so we don't throw
  }
};