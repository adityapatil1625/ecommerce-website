import {
      collection,
      doc,
      getDoc,
      getDocs,
      query,
      where,
      serverTimestamp,
      increment,
      writeBatch,
} from "firebase/firestore";
import { db } from "@config/firebase";
import { Service, CreateServiceData } from "@/types/service";
import {
      uploadServiceImages, // This function exists in storage.ts
} from "@services/firebase/storage";
import {
      getBusiness,
      getBusinessesByOwnerId,
} from "@services/firebase/business";

const SERVICES_COLLECTION = "services";
const BUSINESSES_COLLECTION = "businesses";

// Helper to normalize Firebase Timestamp or JS Date to milliseconds
// (Copied from your ManageProducts.tsx logic)
const toMillis = (val: any): number => {
      if (!val) return 0;
      if (typeof val.toMillis === "function") return val.toMillis();
      if (val instanceof Date) return val.getTime();
      if (typeof val === "number") return val;
      return 0;
};

/**
 * Create a new service for a business
 * This function now mirrors 'createProduct'
 */
export const createService = async (
      businessId: string,
      userId: string,
      data: CreateServiceData // This now correctly expects 'images: File[]'
): Promise<string> => {
      try {
            const serviceRef = doc(collection(db, SERVICES_COLLECTION));
            const serviceId = serviceRef.id;

            // Get business details (same as createProduct)
            const business = await getBusiness(businessId);
            if (!business) {
                  throw new Error("Business not found");
            }
            if (business.ownerId !== userId) {
                  throw new Error(
                        "Unauthorized: You can only add services to your own business"
                  );
            }

            // Upload images (same logic as createProduct)
            let imageUrls: string[] = [];
            if (data.images && data.images.length > 0) {
                  // 'data.images' is File[], which 'uploadServiceImages' expects
                  // No casting is needed.
                  imageUrls = await uploadServiceImages(
                        businessId,
                        serviceId,
                        data.images
                  );
            }

            // Create service object (based on Service type)
            const service: Omit<Service, "id"> = {
                  businessId,

                  name: data.name,
                  description: data.description,
                  specification: data.specification || [],

                  categories: data.categories,
                  tags: data.tags || [],
                  images: imageUrls,

                  priceRange: data.priceRange,

                  isAvailable: true,
                  active: true, // This field is in your Service type
                  isEnabled: true,

                  inquiryCount: 0,
                  inquiries: [],

                  customerRating: {
                        ratings: [],
                        average: 0,
                  },

                  deletedAt: null,
                  createdAt: new Date(), // Using new Date(), but can be serverTimestamp()
                  updatedAt: new Date(),

                  createdBy: userId,
            };

            // Use a batch write (same as createProduct)
            const batch = writeBatch(db);

            batch.set(serviceRef, service);

            // Update business analytics
            const businessRef = doc(db, BUSINESSES_COLLECTION, businessId);
            batch.update(businessRef, {
                  "analytics.totalServices": increment(1), // Assuming this field exists
                  "analytics.activeServices": increment(1), // Assuming this field exists
                  "analytics.lastUpdated": serverTimestamp(),
                  updatedAt: serverTimestamp(),
            });

            await batch.commit();

            return serviceId;
      } catch (error) {
            console.error("Error creating service:", error);
            throw error;
      }
};

/**
 * Delete a service (Soft Delete)
 * This function now mirrors 'deleteProduct'
 */
export const deleteService = async (
      serviceId: string,
      userId: string
): Promise<void> => {
      try {
            const serviceRef = doc(db, SERVICES_COLLECTION, serviceId);
            const serviceSnap = await getDoc(serviceRef);

            if (!serviceSnap.exists()) {
                  throw new Error("Service not found");
            }

            const service = serviceSnap.data() as Service;

            // Verify ownership
            if (service.createdBy !== userId) {
                  throw new Error(
                        "Unauthorized: You can only delete your own services"
                  );
            }

            const batch = writeBatch(db);

            // 1. Mark service as inactive
            batch.update(serviceRef, {
                  active: false,
                  deletedAt: serverTimestamp(),
                  updatedAt: serverTimestamp(),
            });

            // 2. Update business analytics
            const businessRef = doc(
                  db,
                  BUSINESSES_COLLECTION,
                  service.businessId
            );
            batch.update(businessRef, {
                  "analytics.activeServices": increment(
                        service.isAvailable && service.active ? -1 : 0
                  ),
                  "analytics.lastUpdated": serverTimestamp(),
                  updatedAt: serverTimestamp(),
            });

            await batch.commit();
      } catch (error) {
            console.error("Error deleting service:", error);
            throw error;
      }
};

/**
 * Get all active services owned by a specific user
 * This function now mirrors 'getProductsByUserId'
 */
export const getServicesByUserId = async (
      userId: string
): Promise<Service[]> => {
      try {
            const businesses = await getBusinessesByOwnerId(userId);
            if (businesses.length === 0) {
                  return [];
            }

            const businessIds = businesses.map((b) => b.id);
            const allServices: Service[] = [];

            const CHUNK_SIZE = 30; // Firestore 'in' query limit

            for (let i = 0; i < businessIds.length; i += CHUNK_SIZE) {
                  const chunk = businessIds.slice(i, i + CHUNK_SIZE);

                  const q = query(
                        collection(db, SERVICES_COLLECTION),
                        where("businessId", "in", chunk),
                        where("active", "==", true) // Filter out soft-deleted
                  );

                  const snapshot = await getDocs(q);
                  const chunkServices = snapshot.docs.map(
                        (doc) => ({ id: doc.id, ...doc.data() } as Service)
                  );
                  allServices.push(...chunkServices);
            }

            // Sort in-memory to handle multiple query results
            allServices.sort((a, b) => {
                  const aTime = toMillis(a.createdAt);
                  const bTime = toMillis(b.createdAt);
                  return bTime - aTime; // Sort descending
            });

            return allServices;
      } catch (error) {
            console.error("Error getting services by user ID:", error);
            throw error;
      }
};
