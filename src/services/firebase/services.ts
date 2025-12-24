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
import { Service, CreateServiceData, UpdateServiceData } from "@/types/service";
import {
      uploadServiceImages,
      deleteMultipleImages,
} from "@services/firebase/storage";
import {
      getBusiness,
      getBusinessesByOwnerId,
} from "@services/firebase/business";
import { InquiryType, RatingType, ViewType } from "@/types/common";
import { BusinessCategory } from "@/types/enums";
import { FieldValue } from "firebase/firestore";

const SERVICES_COLLECTION = "services";
const BUSINESSES_COLLECTION = "businesses";
const USERS_COLLECTION = "users";

// Helper to normalize Firebase Timestamp or JS Date to milliseconds
const toMillis = (val: Timestamp | Date | number | null | undefined): number => {
      if (!val) return 0;
      // Firestore Timestamp has toMillis()
      if (val instanceof Timestamp) return val.toMillis();
      if (val instanceof Date) return val.getTime();
      // Fallback: if it's a number (older code), return it
      if (typeof val === "number") return val;
      return 0;
};

/**
 * Create a new service for a business
 */
export const createService = async (
      businessId: string,
      userId: string,
      data: CreateServiceData
): Promise<string> => {
      try {
            const serviceRef = doc(collection(db, SERVICES_COLLECTION));
            const serviceId = serviceRef.id;

            // Get business details
            const business = await getBusiness(businessId);
            if (!business) {
                  throw new Error("Business not found");
            }
            if (business.ownerId !== userId) {
                  throw new Error(
                        "Unauthorized: You can only add services to your own business"
                  );
            }

            // Upload images
            let imageUrls: string[] = [];
            if (data.images && data.images.length > 0) {
                  imageUrls = await uploadServiceImages(businessId, serviceId, data.images);
            }

            // Create service object based on new schema
            const service: Omit<Service, "id"> = {
                  businessId,

                  name: data.name,
                  description: data.description,
                  specification: data.specification || [],

                  categories: data.categories,
                  tags: data.tags || [],
                  images: imageUrls,

                  priceRange: data.priceRange,

                  active: true,
                  isEnabled: true,

                  customerRating: {
                        ratings: [],
                        average: 0,
                  },

                  inquiries: [],
                  views: [],

                  deletedAt: null,
                  createdAt: serverTimestamp() as Timestamp,
                  updatedAt: serverTimestamp() as Timestamp,

                  createdBy: userId,
            };

            // Use a batch write to create service and update business analytics atomically
            const batch = writeBatch(db);

            batch.set(serviceRef, service);

            // Update business analytics
            const businessRef = doc(db, BUSINESSES_COLLECTION, businessId);
            batch.update(businessRef, {
                  "analytics.totalServices": increment(1),
                  "analytics.activeServices": increment(1), // New service isactive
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
 * Update an existing service
 */
export const updateService = async (
      serviceId: string,
      userId: string,
      data: UpdateServiceData, // This now matches your form data
      newImages: File[] = [],
      imagesToDelete: string[] = []
): Promise<void> => {
      try {
            const serviceRef = doc(db, SERVICES_COLLECTION, serviceId);
            const serviceSnap = await getDoc(serviceRef);

            if (!serviceSnap.exists()) {
                  throw new Error("Service not found");
            }

            const service = {
                  id: serviceSnap.id,
                  ...serviceSnap.data(),
            } as Service;

            // Verify ownership
            if (service.createdBy !== userId) {
                  throw new Error("Unauthorized: You can only update your own services");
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
                  newImageUrls = await uploadServiceImages(
                        service.businessId,
                        serviceId,
                        newImages
                  );
            }
            const existingImages = service.images.filter(
                  (url) => !imagesToDelete.includes(url)
            );
            const allImages = [...existingImages, ...newImageUrls];
            // --- End Image Handling ---

            // Use a batch write for all updates
            const batch = writeBatch(db);

            // 1. Set the service update
            batch.update(serviceRef, {
                  ...data, // This contains all form fields (name, desc, businessId, etc.)
                  images: allImages,
                  updatedAt: serverTimestamp(),
            });

            // --- Analytics Handling ---
            const newBusinessId = data.businessId || service.businessId;
            const businessHasChanged = newBusinessId !== service.businessId;

            // Track marketplace visibility: service shown if active (not deleted) AND enabled
            const wasActiveInMarketplace = service.active && service.isEnabled;
            const newIsEnabled =
                  data.isEnabled !== undefined ? data.isEnabled : service.isEnabled;
            const isActiveInMarketplace = service.active && newIsEnabled;

            // 2. Handle Business Analytics
            if (businessHasChanged) {
                  // Business HAS changed
                  // 2a. Decrement analytics on OLD business
                  const oldBusinessRef = doc(db, BUSINESSES_COLLECTION, service.businessId);
                  batch.update(oldBusinessRef, {
                        "analytics.totalServices": increment(-1),
                        "analytics.activeServices": increment(wasActiveInMarketplace ? -1 : 0),
                        "analytics.lastUpdated": serverTimestamp(),
                        updatedAt: serverTimestamp(),
                  });

                  // 2b. Increment analytics on NEW business
                  const newBusinessRef = doc(db, BUSINESSES_COLLECTION, newBusinessId);
                  batch.update(newBusinessRef, {
                        "analytics.totalServices": increment(1),
                        "analytics.activeServices": increment(isActiveInMarketplace ? 1 : 0),
                        "analytics.lastUpdated": serverTimestamp(),
                        updatedAt: serverTimestamp(),
                  });
            } else if (wasActiveInMarketplace !== isActiveInMarketplace) {
                  // Business has NOT changed, but marketplace visibility has changed
                  const businessRef = doc(db, BUSINESSES_COLLECTION, service.businessId);
                  batch.update(businessRef, {
                        "analytics.activeServices": increment(isActiveInMarketplace ? 1 : -1),
                        "analytics.lastUpdated": serverTimestamp(),
                        updatedAt: serverTimestamp(),
                  });
            }

            // 3. Commit all changes
            await batch.commit();
      } catch (error) {
            console.error("Error updating service:", error);
            throw error;
      }
};

/**
 * Delete a service (Soft Delete)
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
                  throw new Error("Unauthorized: You can only delete your own services");
            }

            // Soft delete: Do NOT delete images from storage

            // Use a batch write to update service and business analytics
            const batch = writeBatch(db);

            // 1. Mark service as inactive and set deletedAt timestamp
            batch.update(serviceRef, {
                  active: false,
                  deletedAt: serverTimestamp(),
                  updatedAt: serverTimestamp(),
            });

            // 2. Update business analytics
            const businessRef = doc(db, BUSINESSES_COLLECTION, service.businessId);
            batch.update(businessRef, {
                  // Decrement totalServices on soft delete
                  "analytics.totalServices": increment(-1),

                  // Decrement activeServices only if it was active in marketplace
                  "analytics.activeServices": increment(
                        service.active && service.isEnabled ? -1 : 0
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
 * Toggle service marketplace visibility for business owners
 */
export const toggleServiceStatus = async (
      serviceId: string,
      userId: string,
      isEnabled: boolean
): Promise<void> => {
      try {
            const serviceRef = doc(db, SERVICES_COLLECTION, serviceId);
            const serviceSnap = await getDoc(serviceRef);

            if (!serviceSnap.exists()) {
                  throw new Error("Service not found");
            }

            const service = { id: serviceSnap.id, ...serviceSnap.data() } as Service;

            // Verify ownership
            if (service.createdBy !== userId) {
                  throw new Error("Unauthorized: You can only update your own services");
            }

            // Use a batch write
            const batch = writeBatch(db);

            // Update service isEnabled status
            batch.update(serviceRef, {
                  isEnabled,
                  updatedAt: serverTimestamp(),
            });

            // Update business analytics
            const businessRef = doc(db, BUSINESSES_COLLECTION, service.businessId);

            // If changing from disabled to enabled, increment activeServices
            // If changing from enabled to disabled, decrement activeServices
            const analyticsChange = isEnabled ? 1 : -1;

            // Only update analytics if service is not soft-deleted AND status changed
            if (service.active && service.isEnabled !== isEnabled) {
                  batch.update(businessRef, {
                        "analytics.activeServices": increment(analyticsChange),
                        "analytics.lastUpdated": serverTimestamp(),
                        updatedAt: serverTimestamp(),
                  });
            }

            await batch.commit();
      } catch (error) {
            console.error("Error toggling service status:", error);
            throw error;
      }
};

/**
 * Get a single service by its ID
 */
export const getService = async (
      serviceId: string
): Promise<Service | null> => {
      try {
            const serviceRef = doc(db, SERVICES_COLLECTION, serviceId);
            const serviceSnap = await getDoc(serviceRef);

            if (!serviceSnap.exists()) {
                  return null;
            }

            const service = {
                  id: serviceSnap.id,
                  ...serviceSnap.data(),
            } as Service;

            // Return null if service is soft-deleted
            if (!service.active) {
                  return null;
            }

            return service;
      } catch (error) {
            console.error("Error getting service:", error);
            throw error;
      }
};

/**
 * Get allactiveservices for a specific business
 */
export const getBusinessServices = async (
      businessId: string
): Promise<Service[]> => {
      try {
            const q = query(
                  collection(db, SERVICES_COLLECTION),
                  where("businessId", "==", businessId),
                  where("active", "==", true), // Filter out soft-deleted
                  orderBy("createdAt", "desc")
            );
            const snapshot = await getDocs(q);
            return snapshot.docs.map(
                  (doc) => ({ id: doc.id, ...doc.data() } as Service)
            );
      } catch (error) {
            console.error("Error getting business services:", error);
            throw error;
      }
};

/**
 * Get allactiveservices owned by a specific user (across all their businesses)
 */
export const getServicesByUserId = async (
      userId: string
): Promise<Service[]> => {
      try {
            // First, find all businesses owned by this user
            const businesses = await getBusinessesByOwnerId(userId);
            if (businesses.length === 0) {
                  return []; // User owns no businesses, so they have no services
            }

            const businessIds = businesses.map((b) => b.id);
            const allServices: Service[] = [];

            // Firestore 'in' queries are limited to 30 items.
            // We must chunk the business IDs into groups of 30.
            const CHUNK_SIZE = 30;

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

            // Sort the combined results in-memory (handle Firestore Timestamp or JS Date)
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

/**
 * Get allactiveand available services from all businesses
 */
export const getAllServices = async (
      limitCount: number = 50
): Promise<Service[]> => {
      try {
            const q = query(
                  collection(db, SERVICES_COLLECTION),
                  where("active", "==", true), // Filter out soft-deleted
                  orderBy("createdAt", "desc"),
                  limit(limitCount)
            );
            const snapshot = await getDocs(q);
            return snapshot.docs.map(
                  (doc) => ({ id: doc.id, ...doc.data() } as Service)
            );
      } catch (error) {
            console.error("Error getting all services:", error);
            throw error;
      }
};

/**
 * Increment service inquiry count and optionally add user to inquiries list
 */
// Define 1 hour in milliseconds
const ONE_HOUR_MS = 1 * 60 * 60 * 1000;

/**
 * Increment service inquiry count and add user to inquiries list, restricting new
 * entries to one per user per 24 hours.
 */
export const incrementServiceInquiry = async (
      serviceId: string,
      userId?: string // Optional userId
): Promise<void> => {
      // We will still increment inquiryCount even without a userId, but skip array addition
      if (!userId) {
            try {
                  const serviceRef = doc(db, SERVICES_COLLECTION, serviceId);
                  await updateDoc(serviceRef, { inquiryCount: increment(1) });
                  return;
            } catch (error) {
                  console.error("Error incrementing service inquiry count:", error);
                  return;
            }
      }

      try {
            const serviceRef = doc(db, SERVICES_COLLECTION, serviceId);
            const serviceSnap = await getDoc(serviceRef);

            if (!serviceSnap.exists()) {
                  throw new Error("Service not found");
            }

            const serviceData = serviceSnap.data();
            const existingInquiries = (serviceData.inquiries || []) as InquiryType[]; //

            // Find the most recent inquiry by this user
            const lastInquiry = existingInquiries
                  .filter((inquiry) => inquiry.userId === userId)
                  .sort((a, b) => b.timestamp.toMillis() - a.timestamp.toMillis())[0];

            const now = Timestamp.now().toMillis();
            let shouldAddInquiry = true;

            if (lastInquiry) {
                  const lastInquiryTime = lastInquiry.timestamp.toMillis();
                  // Check if the last inquiry was within the last 1 hour
                  if (now - lastInquiryTime < ONE_HOUR_MS) {
                        shouldAddInquiry = false;
                  }
            }

            // Prepare update payload
            const updateData: { inquiryCount: FieldValue; inquiries?: FieldValue } = {
                  inquiryCount: increment(shouldAddInquiry ? 1 : 0), // Only increment if new inquiry
            };

            if (shouldAddInquiry) {
                  const newInquiry: InquiryType = {
                        userId: userId,
                        timestamp: Timestamp.now(), //
                  };

                  // Use arrayUnion to add the new entry.
                  updateData.inquiries = arrayUnion(newInquiry);
            }

            await updateDoc(serviceRef, updateData);
      } catch (error) {
            console.error("Error checking or incrementing service inquiry:", error);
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
 * Add a new rating or update an existing one for a service
 * @param serviceId The ID of the service to rate.
 * @param userId The ID of the user submitting the rating.
 * @param ratingValue The rating value (1-5).
 */
export const addOrUpdateServiceRating = async (
      serviceId: string,
      userId: string,
      ratingValue: number
): Promise<void> => {
      if (ratingValue < 1 || ratingValue > 5) {
            throw new Error("Rating value must be between 1 and 5");
      }

      try {
            const serviceRef = doc(db, SERVICES_COLLECTION, serviceId);
            const serviceSnap = await getDoc(serviceRef);

            if (!serviceSnap.exists()) {
                  throw new Error("Service not found");
            }

            const service = {
                  id: serviceSnap.id,
                  ...serviceSnap.data(),
            } as Service; //
            // Safely access the ratings array
            const existingRatings: RatingType[] = service.customerRating?.ratings || [];

            // Find if the user has already rated
            const existingRating = existingRatings.find((r) => r.userId === userId);

            const newRating: RatingType = {
                  userId: userId,
                  rate: ratingValue,
                  timestamp: Timestamp.now(),
            };

            let ratingsForCalculation: RatingType[] = [];
            const batch = writeBatch(db); //

            if (existingRating) {
                  // 1. User has rated before: Remove the old rating object.
                  batch.update(serviceRef, {
                        "customerRating.ratings": arrayRemove(existingRating),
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
            batch.update(serviceRef, {
                  "customerRating.ratings": arrayUnion(newRating), //
            });

            // 3. Recalculate and update the average
            const newAverage = recalculateAverageRating(ratingsForCalculation);

            batch.update(serviceRef, {
                  "customerRating.average": newAverage, //
                  updatedAt: serverTimestamp(), //
            });

            await batch.commit(); //
      } catch (error) {
            console.error("Error adding/updating service rating:", error);
            throw error;
      }
};

/**
 * Record a view when user opens service detail drawer
 * Ignores duplicate views from the same user within 1 hour
 */
export const recordServiceView = async (
      serviceId: string,
      userId: string
): Promise<void> => {
      try {
            const serviceRef = doc(db, SERVICES_COLLECTION, serviceId);
            const serviceSnap = await getDoc(serviceRef);

            if (!serviceSnap.exists()) {
                  throw new Error("Service not found");
            }

            const serviceData = serviceSnap.data();
            const existingViews = (serviceData.views || []) as ViewType[];

            // Check if user has viewed within the last hour
            const oneHourAgo = Timestamp.fromMillis(Date.now() - 60 * 60 * 1000);
            const recentView = existingViews.find(
                  (view) =>
                        view.userId === userId &&
                        view.timestamp &&
                        view.timestamp.toMillis() > oneHourAgo.toMillis()
            );

            // If user has viewed within the last hour, ignore this view
            if (recentView) {
                  return;
            }

            // Add new view
            const newView: ViewType = {
                  userId,
                  timestamp: Timestamp.now(),
            };

            await updateDoc(serviceRef, {
                  views: arrayUnion(newView),
            });
      } catch (error) {
            console.error("Error recording service view:", error);
            // Non-critical, so we don't throw
      }
};

// ==================== ADMIN FUNCTIONS ====================
/**
 * Get services analytics for admin dashboard
 */
export const getServicesAnalytics = async (): Promise<{
      totalServices: number;
      activeServices: number;
      inactiveServices: number;
      categoriesCount: number;
      totalInquiries: number;
      totalViews: number;
      allCategories: string[];
}> => {
      try {
            const servicesQuery = query(collection(db, SERVICES_COLLECTION));
            const snapshot = await getDocs(servicesQuery);

            const services = snapshot.docs.map((doc) => doc.data() as Service);
            const totalServices = services.filter((p) => p.active).length;
            const activeServices = services.filter(
                  (p) => p.active && p.isEnabled
            ).length;
            const inactiveServices = services.filter(
                  (p) => p.active && !p.isEnabled
            ).length;

            // Calculate total inquiries
            const totalInquiries = services
                  .filter((p) => p.active)
                  .reduce((sum, p) => sum + (p.inquiries?.length || 0), 0);

            // Calculate total views
            const totalViews = services
                  .filter((p) => p.active)
                  .reduce((sum, p) => sum + (p.views?.length || 0), 0);

            // Get unique categories
            const categories = new Set<string>();
            services.forEach((p) => {
                  if (p.active && p.categories) {
                        p.categories.forEach((cat) => categories.add(cat));
                  }
            });

            const allCategories = Array.from(categories).sort();

            return {
                  totalServices,
                  activeServices,
                  inactiveServices,
                  categoriesCount: categories.size,
                  totalInquiries,
                  totalViews,
                  allCategories,
            };
      } catch (error) {
            console.error("Error getting services analytics:", error);
            throw error;
      }
};

export interface AdminServicesQueryOptions {
      page?: number;
      pageSize?: number;
      sortBy?: "name" | "price" | "createdAt" | "updatedAt";
      sortOrder?: "asc" | "desc";
      businessId?: string;
      category?: string;
      isEnabled?: boolean;
      searchTerm?: string;
}

export interface ServiceWithDetails extends Service {
      businessName?: string;
      createdByName?: string;
}

export interface PaginatedServicesResult {
      services: ServiceWithDetails[];
      total: number;
      page: number;
      pageSize: number;
      totalPages: number;
}

/**
 * Get all services for admin with pagination, sorting, and filtering
 */
export const getAdminServices = async (
      options: AdminServicesQueryOptions = {}
): Promise<PaginatedServicesResult> => {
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

            // Fetch all active services (we'll filter and sort client-side to avoid index requirements)
            const q = query(
                  collection(db, SERVICES_COLLECTION),
                  where("active", "==", true)
            );

            const snapshot = await getDocs(q);
            let services = snapshot.docs.map(
                  (doc) => ({ id: doc.id, ...doc.data() } as Service)
            );

            // Fetch business and user details for each service
            const servicesWithDetails: ServiceWithDetails[] = await Promise.all(
                  services.map(async (service) => {
                        const serviceWithDetails: ServiceWithDetails = {
                              ...service,
                        };

                        // Fetch business name
                        try {
                              const businessDoc = await getDoc(
                                    doc(db, BUSINESSES_COLLECTION, service.businessId)
                              );
                              if (businessDoc.exists()) {
                                    serviceWithDetails.businessName = businessDoc.data().businessName;
                              }
                        } catch (error) {
                              console.error("Error fetching business:", error);
                        }

                        // Fetch creator name
                        try {
                              const userDoc = await getDoc(
                                    doc(db, USERS_COLLECTION, service.createdBy)
                              );
                              if (userDoc.exists()) {
                                    serviceWithDetails.createdByName = userDoc.data().name;
                              }
                        } catch (error) {
                              console.error("Error fetching user:", error);
                        }

                        return serviceWithDetails;
                  })
            );

            services = servicesWithDetails;

            // Client-side filtering
            if (businessId) {
                  services = services.filter((s) => s.businessId === businessId);
            }

            if (category) {
                  // category comes as string from query options; cast to BusinessCategory for comparison
                  services = services.filter((s) =>
                        s.categories?.includes(category as BusinessCategory)
                  );
            }

            if (isEnabled !== undefined) {
                  services = services.filter((s) => s.isEnabled === isEnabled);
            }

            if (searchTerm) {
                  const term = searchTerm.toLowerCase();
                  services = services.filter(
                        (p) =>
                              p.name.toLowerCase().includes(term) ||
                              p.categories?.some((cat) => cat.toLowerCase().includes(term)) ||
                              p.tags?.some((tag) => tag.toLowerCase().includes(term))
                  );
            }

            // Client-side sorting
            services.sort((a, b) => {
                  let aVal: string | number, bVal: string | number;

                  if (sortBy === "name") {
                        aVal = a.name.toLowerCase();
                        bVal = b.name.toLowerCase();
                  } else if (sortBy === "createdAt" || sortBy === "updatedAt") {
                        aVal = toMillis(a[sortBy]);
                        bVal = toMillis(b[sortBy]);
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
            const total = services.length;
            const totalPages = Math.ceil(total / pageSize);
            const startIndex = (page - 1) * pageSize;
            const endIndex = startIndex + pageSize;
            const paginatedServices = services.slice(startIndex, endIndex);

            return {
                  services: paginatedServices,
                  total,
                  page,
                  pageSize,
                  totalPages,
            };
      } catch (error) {
            console.error("Error getting admin services:", error);
            throw error;
      }
};

/**
 * Admin soft delete service
 */
export const adminDeleteService = async (serviceId: string): Promise<void> => {
      try {
            const serviceRef = doc(db, SERVICES_COLLECTION, serviceId);
            const serviceSnap = await getDoc(serviceRef);

            if (!serviceSnap.exists()) {
                  throw new Error("Service not found");
            }

            const service = serviceSnap.data() as Service;

            // Use a batch write
            const batch = writeBatch(db);

            // Mark service as inactive
            batch.update(serviceRef, {
                  active: false,
                  deletedAt: serverTimestamp(),
                  updatedAt: serverTimestamp(),
            });

            // Update business analytics
            const businessRef = doc(db, BUSINESSES_COLLECTION, service.businessId);
            batch.update(businessRef, {
                  "analytics.activeServices": increment(service.isEnabled ? -1 : 0),
                  "analytics.lastUpdated": serverTimestamp(),
                  updatedAt: serverTimestamp(),
            });

            await batch.commit();
      } catch (error) {
            console.error("Error admin deleting service:", error);
            throw error;
      }
};

/**
 * Admin toggle service enabled status
 */
export const adminToggleServiceStatus = async (
      serviceId: string,
      isEnabled: boolean
): Promise<void> => {
      try {
            const serviceRef = doc(db, SERVICES_COLLECTION, serviceId);
            const serviceSnap = await getDoc(serviceRef);

            if (!serviceSnap.exists()) {
                  throw new Error("Service not found");
            }

            const service = serviceSnap.data() as Service;

            // Use a batch write
            const batch = writeBatch(db);

            // Update service status
            batch.update(serviceRef, {
                  isEnabled,
                  updatedAt: serverTimestamp(),
            });

            // Update business analytics
            const businessRef = doc(db, BUSINESSES_COLLECTION, service.businessId);

            // If changing from enabled to disabled, decrement activeServices
            // If changing from disabled to enabled, increment activeServices
            const analyticsChange = isEnabled ? 1 : -1;

            batch.update(businessRef, {
                  "analytics.activeServices": increment(analyticsChange),
                  "analytics.lastUpdated": serverTimestamp(),
                  updatedAt: serverTimestamp(),
            });

            await batch.commit();
      } catch (error) {
            console.error("Error admin toggling service status:", error);
            throw error;
      }
};

export interface OwnerServicesQueryOptions {
      page?: number;
      pageSize?: number;
      sortBy?: "name" | "createdAt";
      sortOrder?: "asc" | "desc";
      businessId?: string;
      searchTerm?: string;
}

export const getOwnerServices = async (
      userId: string,
      options: OwnerServicesQueryOptions = {}
): Promise<PaginatedServicesResult> => {
      try {
            const {
                  page = 1,
                  pageSize = 10,
                  sortBy = "createdAt",
                  sortOrder = "desc",
                  businessId,
                  searchTerm,
            } = options;

            const businesses = await getBusinessesByOwnerId(userId);
            if (businesses.length === 0) {
                  return { services: [], total: 0, page, pageSize, totalPages: 0 };
            }

            const businessMap = new Map<string, string>(
                  businesses.map((b) => [b.id, b.businessName])
            );
            const businessIds = businesses.map((b) => b.id);

            const q = query(
                  collection(db, SERVICES_COLLECTION),
                  where("businessId", "in", businessIds),
                  where("active", "==", true)
            );

            const snapshot = await getDocs(q);
            let allServices: ServiceWithDetails[] = snapshot.docs.map((docSnap) => {
                  const service = {
                        id: docSnap.id,
                        ...docSnap.data(),
                  } as ServiceWithDetails;
                  service.businessName = businessMap.get(service.businessId) || "";
                  return service;
            });

            if (businessId) {
                  allServices = allServices.filter((s) => s.businessId === businessId);
            }

            if (searchTerm) {
                  const term = searchTerm.toLowerCase();
                  allServices = allServices.filter(
                        (s) =>
                              s.name.toLowerCase().includes(term) ||
                              s.categories?.some((cat) => cat.toLowerCase().includes(term)) ||
                              s.tags?.some((tag) => tag.toLowerCase().includes(term))
                  );
            }

            allServices.sort((a, b) => {
                  let aVal: string | number, bVal: string | number;
                  if (sortBy === "name") {
                        aVal = a.name.toLowerCase();
                        bVal = b.name.toLowerCase();
                  } else {
                        aVal = toMillis(a.createdAt);
                        bVal = toMillis(b.createdAt);
                  }
                  return sortOrder === "asc"
                        ? aVal > bVal
                              ? 1
                              : -1
                        : aVal < bVal
                              ? 1
                              : -1;
            });

            const total = allServices.length;
            const totalPages = Math.ceil(total / pageSize);
            const startIndex = (page - 1) * pageSize;
            const paginatedServices = allServices.slice(
                  startIndex,
                  startIndex + pageSize
            );

            return { services: paginatedServices, total, page, pageSize, totalPages };
      } catch (error) {
            console.error("Error getting owner services:", error);
            throw error;
      }
};
