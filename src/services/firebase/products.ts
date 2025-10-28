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
    limit, // <-- 1. IMPORT ADDED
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
    data: ProductCreateData,
    images: File[]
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
      if (images.length > 0) {
        imageUrls = await uploadProductImages(businessId, productId, images);
      }
  
      // Create product object
      const product: Omit<Product, 'id'> = {
        businessId,
        businessName: business.businessName, // Denormalized for easier querying
        name: data.name,
        description: data.description,
        category: data.category,
        images: imageUrls,
        pricingType: data.pricingType,
        price: data.price,
        currency: 'INR',
        isAvailable: true,
        stock: data.stock,
        views: 0,
        contacts: 0,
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
        'analytics.activeProducts': increment(1),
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
    data: ProductUpdateData,
    newImages: File[] = [],
    imagesToDelete: string[] = []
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
  
      // 5. Update business analytics if availability changed
      if (data.isAvailable !== undefined && data.isAvailable !== product.isAvailable) {
        const businessRef = doc(db, BUSINESSES_COLLECTION, product.businessId);
        await updateDoc(businessRef, {
          'analytics.activeProducts': increment(data.isAvailable ? 1 : -1),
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
   * Delete a product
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
  
      // Delete associated images from storage
      if (product.images.length > 0) {
        await deleteMultipleImages(product.images);
      }
  
      // Use a batch write to delete product and update business analytics
      const batch = writeBatch(db);
  
      batch.delete(productRef);
  
      // Update business analytics
      const businessRef = doc(db, BUSINESSES_COLLECTION, product.businessId);
      batch.update(businessRef, {
        'analytics.totalProducts': increment(-1),
        'analytics.activeProducts': increment(product.isAvailable ? -1 : 0),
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
      return { id: productSnap.id, ...productSnap.data() } as Product;
    } catch (error) {
      console.error('Error getting product:', error);
      throw error;
    }
  };
  
  /**
   * Get all products for a specific business
   */
  export const getBusinessProducts = async (
    businessId: string
  ): Promise<Product[]> => {
    try {
      const q = query(
        collection(db, PRODUCTS_COLLECTION),
        where('businessId', '==', businessId),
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
   * Get all products owned by a specific user (across all their businesses)
   */
  export const getProductsByUserId = async (userId: string): Promise<Product[]> => {
    try {
      // First, find all businesses owned by this user
      const businesses = await getBusinessesByOwnerId(userId);
      if (businesses.length === 0) {
        return []; // User owns no businesses, so they have no products
      }
  
      const businessIds = businesses.map((b) => b.id);
  
      // Note: Firestore 'in' queries are limited to 30 items.
      // If a user can own > 30 businesses, this logic must be changed
      // to handle multiple queries in chunks.
      if (businessIds.length > 30) {
        console.warn(`User ${userId} owns > 30 businesses. Product query may be incomplete.`);
        // As a fallback, query only the first 30 businesses
      }
  
      const q = query(
        collection(db, PRODUCTS_COLLECTION),
        where('businessId', 'in', businessIds.slice(0, 30)),
        orderBy('createdAt', 'desc')
      );
  
      const snapshot = await getDocs(q);
      return snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() } as Product));
    } catch (error) {
      console.error('Error getting products by user ID:', error);
      throw error;
    }
  };
  
  /**
   * Get all products from all businesses (e.g., for a public search or admin panel)
   */
  export const getAllProducts = async (
    limitCount: number = 50
  ): Promise<Product[]> => {
    try {
      const q = query(
        collection(db, PRODUCTS_COLLECTION),
        orderBy('createdAt', 'desc'),
        where('isAvailable', '==', true), // Typically only want available products
        limit(limitCount) // <-- 2. FIX APPLIED
      );
      const snapshot = await getDocs(q);
      return snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() } as Product));
    } catch (error) {
      console.error('Error getting all products:', error);
      throw error;
    }
  };
  
  /**
   * Increment product view count
   */
  export const incrementProductViews = async (productId: string): Promise<void> => {
    try {
      const productRef = doc(db, PRODUCTS_COLLECTION, productId);
      await updateDoc(productRef, {
        views: increment(1),
      });
    } catch (error) {
      console.error('Error incrementing product views:', error);
      // Non-critical, so we don't throw
    }
  };
  
  /**
   * Increment product contact count
   */
  export const incrementProductContacts = async (productId: string): Promise<void> => {
    try {
      const productRef = doc(db, PRODUCTS_COLLECTION, productId);
      await updateDoc(productRef, {
        contacts: increment(1),
      });
    } catch (error) {
      console.error('Error incrementing product contacts:', error);
      // Non-critical, so we don't throw
    }
  };