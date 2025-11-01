import {
      collection,
      doc,
      setDoc,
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
      arrayRemove,
      arrayUnion,
} from "firebase/firestore";
import { db } from "@config/firebase";
import {
      Business,
      BusinessRegistrationData,
      BusinessDocument,
} from "@/types/business";
import {
      BusinessStatus,
      BusinessCategory,
      DocumentType,
      CategoryApprovalStatus,
      UserRole,
} from "@/types/enums";
import { uploadBusinessDocument } from "./storage";
import { InquiryType, RatingType } from "@/types/common";

const BUSINESSES_COLLECTION = "businesses";
const PRODUCTS_COLLECTION = "products";
const USERS_COLLECTION = "users";

/**
 * Create a new business registration
 */
export const createBusinessRegistration = async (
      userId: string,
      data: BusinessRegistrationData
): Promise<string> => {
      try {
            // Create business document reference
            const businessRef = doc(collection(db, BUSINESSES_COLLECTION));
            const businessId = businessRef.id;

            // Upload Aadhar document
            const aadharUrl = await uploadBusinessDocument(
                  businessId,
                  data.ownerAadhar.document,
                  "aadhar"
            );

            // Upload GST document if provided
            let gstDocument: BusinessDocument | undefined;
            if (data.gstDocument) {
                  const gstUrl = await uploadBusinessDocument(
                        businessId,
                        data.gstDocument,
                        "gst"
                  );
                  gstDocument = {
                        type: DocumentType.GST_CERTIFICATE,
                        url: gstUrl,
                        fileName: data.gstDocument.name,
                        uploadedAt: Timestamp.now(),
                        verifiedAt: null,
                        verifiedBy: null,
                  };
            }

            // Upload registration document if provided
            let registrationDocument: BusinessDocument | undefined;
            if (data.registrationDocument) {
                  const regUrl = await uploadBusinessDocument(
                        businessId,
                        data.registrationDocument,
                        "registration"
                  );
                  registrationDocument = {
                        type: DocumentType.TRADE_LICENSE,
                        url: regUrl,
                        fileName: data.registrationDocument.name,
                        uploadedAt: Timestamp.now(),
                        verifiedAt: null,
                        verifiedBy: null,
                  };
            }

            // Create business object
            const business: Omit<Business, "id"> = {
                  ownerId: userId,
                  ownerName: data.ownerName || "",
                  ownerPhone: data.ownerPhone || data.contact?.phone || "",
                  ownerEmail: data.ownerEmail || "",

                  businessName: data.businessName,
                  address: data.address,
                  contact: data.contact,

                  approvedCategories: [],
                  pendingCategories: (data.categories || []).map(
                        (category) => ({
                              id: `${businessId}_${category}_${Date.now()}`,
                              category,
                              requestedAt: Timestamp.now(),
                              status: CategoryApprovalStatus.PENDING,
                        })
                  ),

                  ownerAadhar: {
                        number: maskAadhar(data.ownerAadhar.number),
                        name: data.ownerAadhar.name,
                        address: data.ownerAadhar.address,
                        documentUrl: aadharUrl,
                  },

                  status: BusinessStatus.PENDING_VERIFICATION,
                  verifiedAt: null,
                  verifiedBy: null,

                  analytics: {
                        totalViews: 0,
                        totalContacts: 0,
                        totalProducts: 0,
                        activeProducts: 0,
                        totalServices: 0,
                        activeServices: 0,
                        lastUpdated: Timestamp.now(),
                  },

                  customerRating: {
                        ratings: [],
                        average: 0,
                  },
                  inquiries: [],

                  createdAt: Timestamp.now(),
                  updatedAt: Timestamp.now(),
                  isActive: true,

                  ...(data.gstNumber ? { gstNumber: data.gstNumber } : {}),
                  ...(gstDocument ? { gstDocument } : {}),
                  ...(registrationDocument ? { registrationDocument } : {}),
            };

            // Save business
            await setDoc(businessRef, business);

            // Update user document to mark as pending business owner
            const userRef = doc(db, USERS_COLLECTION, userId);
            await updateDoc(userRef, {
                  hasPendingBusinessRegistration: true,
                  businessId: businessId,
                  updatedAt: serverTimestamp(),
            });

            return businessId;
      } catch (error) {
            console.error("Error creating business registration:", error);
            throw error;
      }
};

/**
 * Get business by ID
 */
export const getBusiness = async (
      businessId: string
): Promise<Business | null> => {
      try {
            const businessDoc = await getDoc(
                  doc(db, BUSINESSES_COLLECTION, businessId)
            );
            if (!businessDoc.exists()) {
                  return null;
            }
            return { id: businessDoc.id, ...businessDoc.data() } as Business;
      } catch (error) {
            console.error("Error getting business:", error);
            throw error;
      }
};

/**
 * Get business by owner ID
 */
export const getBusinessByOwnerId = async (
      userId: string
): Promise<Business | null> => {
      try {
            const q = query(
                  collection(db, BUSINESSES_COLLECTION),
                  where("ownerId", "==", userId),
                  where("isActive", "==", true)
            );
            const snapshot = await getDocs(q);

            if (snapshot.empty) {
                  return null;
            }

            const businessDoc = snapshot.docs[0];
            return { id: businessDoc.id, ...businessDoc.data() } as Business;
      } catch (error) {
            console.error("Error getting business by owner:", error);
            throw error;
      }
};

/**
 * Get ALL businesses owned by a user ID
 */
export const getBusinessesByOwnerId = async (
      userId: string
): Promise<Business[]> => {
      try {
            const q = query(
                  collection(db, BUSINESSES_COLLECTION),
                  where("ownerId", "==", userId)
                  // Optional: Add orderBy if needed, e.g., orderBy('createdAt', 'desc')
            );
            const snapshot = await getDocs(q);

            if (snapshot.empty) {
                  return []; // Return an empty array if no businesses found
            }

            // Map all found documents to Business objects
            return snapshot.docs.map(
                  (doc) => ({ id: doc.id, ...doc.data() } as Business)
            );
      } catch (error) {
            console.error("Error getting businesses by owner:", error);
            throw error;
      }
};

/**
 * Get all pending businesses for admin review
 */
export const getPendingBusinesses = async (): Promise<Business[]> => {
      try {
            const q = query(
                  collection(db, BUSINESSES_COLLECTION),
                  where("status", "==", BusinessStatus.PENDING_VERIFICATION),
                  orderBy("createdAt", "desc")
            );
            const snapshot = await getDocs(q);
            return snapshot.docs.map(
                  (doc) => ({ id: doc.id, ...doc.data() } as Business)
            );
      } catch (error: any) {
            // Fallback for dev mode without indexes
            if (
                  error?.code === "failed-precondition" ||
                  error?.message?.includes("index")
            ) {
                  console.warn(
                        "⚠️ Firestore index missing for pending businesses, using fallback query (dev mode)"
                  );

                  const allDocs = await getDocs(
                        collection(db, BUSINESSES_COLLECTION)
                  );
                  const businesses: Business[] = [];

                  allDocs.forEach((doc) => {
                        const data = doc.data();

                        if (
                              data.status ===
                              BusinessStatus.PENDING_VERIFICATION
                        ) {
                              // 2. Add 'as Business' to the final, combined object
                              businesses.push({
                                    id: doc.id,
                                    ...data,
                              } as Business);
                        }
                  });

                  // Sort by createdAt descending
                  businesses.sort((a, b) => {
                        const aTime = a.createdAt?.toMillis
                              ? a.createdAt.toMillis()
                              : 0;
                        const bTime = b.createdAt?.toMillis
                              ? b.createdAt.toMillis()
                              : 0;
                        return bTime - aTime;
                  });

                  return businesses;
            }

            console.error("Error getting pending businesses:", error);
            throw error;
      }
};

/**
 * Get all verified businesses
 */
export const getVerifiedBusinesses = async (): Promise<Business[]> => {
      try {
            const q = query(
                  collection(db, BUSINESSES_COLLECTION),
                  where("status", "==", BusinessStatus.VERIFIED),
                  where("isActive", "==", true),
                  orderBy("businessName")
            );
            const snapshot = await getDocs(q);
            return snapshot.docs.map(
                  (doc) => ({ id: doc.id, ...doc.data() } as Business)
            );
      } catch (error: any) {
            // Fallback for dev mode without indexes
            if (
                  error?.code === "failed-precondition" ||
                  error?.message?.includes("index")
            ) {
                  console.warn(
                        "⚠️ Firestore index missing for verified businesses, using fallback query (dev mode)"
                  );

                  const allDocs = await getDocs(
                        collection(db, BUSINESSES_COLLECTION)
                  );
                  const businesses: Business[] = [];

                  allDocs.forEach((doc) => {
                        const data = doc.data();

                        if (
                              data.status === BusinessStatus.VERIFIED &&
                              data.isActive === true
                        ) {
                              // 2. Add the 'as Business' cast to the final object
                              businesses.push({
                                    id: doc.id,
                                    ...data,
                              } as Business);
                        }
                  });

                  // Sort by businessName
                  businesses.sort((a, b) =>
                        a.businessName.localeCompare(b.businessName)
                  );

                  return businesses;
            }

            console.error("Error getting verified businesses:", error);
            throw error;
      }
};

/**
 * Get verified businesses by category
 */
export const getBusinessesByCategory = async (
      category: BusinessCategory
): Promise<Business[]> => {
      try {
            const q = query(
                  collection(db, BUSINESSES_COLLECTION),
                  where("status", "==", BusinessStatus.VERIFIED),
                  where("approvedCategories", "array-contains", category),
                  where("isActive", "==", true),
                  orderBy("businessName")
            );
            const snapshot = await getDocs(q);
            return snapshot.docs.map(
                  (doc) => ({ id: doc.id, ...doc.data() } as Business)
            );
      } catch (error) {
            console.error("Error getting businesses by category:", error);
            throw error;
      }
};

/**
 * Verify business (Admin only)
 */
export const verifyBusiness = async (
      businessId: string,
      adminId: string,
      categoriesToApprove: BusinessCategory[]
): Promise<void> => {
      try {
            const businessRef = doc(db, BUSINESSES_COLLECTION, businessId);
            const business = await getBusiness(businessId);

            if (!business) {
                  throw new Error("Business not found");
            }

            // 1. Merge new categories with existing ones, avoiding duplicates
            const allApprovedCategories = [
                  ...new Set([
                        ...business.approvedCategories,
                        ...categoriesToApprove,
                  ]),
            ];

            // 2. Filter the pending list to *remove* the ones we just approved
            const updatedPendingCategories = business.pendingCategories.filter(
                  (cat) => !categoriesToApprove.includes(cat.category)
            );

            await updateDoc(businessRef, {
                  status: BusinessStatus.VERIFIED,
                  approvedCategories: allApprovedCategories,
                  pendingCategories: updatedPendingCategories,
                  verifiedAt: Timestamp.now(),
                  verifiedBy: adminId,
                  updatedAt: Timestamp.now(),
            });

            // Update user role to BUSINESS_OWNER
            const userRef = doc(db, USERS_COLLECTION, business.ownerId);
            await updateDoc(userRef, {
                  role: UserRole.BUSINESS_OWNER,
                  hasPendingBusinessRegistration: false,
                  updatedAt: serverTimestamp(),
            });
      } catch (error) {
            console.error("Error verifying business:", error);
            throw error;
      }
};

/**
 * Reject business (Admin only)
 */
export const rejectBusiness = async (
      businessId: string,
      adminId: string,
      reason: string
): Promise<void> => {
      try {
            const businessRef = doc(db, BUSINESSES_COLLECTION, businessId);
            const business = await getBusiness(businessId);

            if (!business) {
                  throw new Error("Business not found");
            }

            await updateDoc(businessRef, {
                  status: BusinessStatus.REJECTED,
                  rejectedReason: reason,
                  verifiedBy: adminId,
                  updatedAt: Timestamp.now(),
            });

            // Update user
            const userRef = doc(db, USERS_COLLECTION, business.ownerId);
            await updateDoc(userRef, {
                  hasPendingBusinessRegistration: false,
                  updatedAt: serverTimestamp(),
            });
      } catch (error) {
            console.error("Error rejecting business:", error);
            throw error;
      }
};

/**
 * Increment business view count
 */
export const incrementBusinessViews = async (
      businessId: string
): Promise<void> => {
      try {
            const businessRef = doc(db, BUSINESSES_COLLECTION, businessId);
            await updateDoc(businessRef, {
                  "analytics.totalViews": increment(1),
                  "analytics.lastUpdated": Timestamp.now(),
            });
      } catch (error) {
            console.error("Error incrementing views:", error);
      }
};

/**
 * Increment business contact count
 */
export const incrementBusinessContacts = async (
      businessId: string
): Promise<void> => {
      try {
            const businessRef = doc(db, BUSINESSES_COLLECTION, businessId);
            await updateDoc(businessRef, {
                  "analytics.totalContacts": increment(1),
                  "analytics.lastUpdated": Timestamp.now(),
            });
      } catch (error) {
            console.error("Error incrementing contacts:", error);
      }
};

/**
 * Increment product view count
 */
export const incrementProductViews = async (
      productId: string
): Promise<void> => {
      try {
            const productRef = doc(db, PRODUCTS_COLLECTION, productId);
            await updateDoc(productRef, {
                  views: increment(1),
            });
      } catch (error) {
            console.error("Error incrementing product views:", error);
      }
};

/**
 * Increment product contact count
 */
export const incrementProductContacts = async (
      productId: string
): Promise<void> => {
      try {
            const productRef = doc(db, PRODUCTS_COLLECTION, productId);
            await updateDoc(productRef, {
                  contacts: increment(1),
            });
      } catch (error) {
            console.error("Error incrementing product contacts:", error);
      }
};

/**
 * Get all businesses (for admin)
 */
export const getAllBusinesses = async (): Promise<Business[]> => {
      try {
            const q = query(
                  collection(db, BUSINESSES_COLLECTION),
                  orderBy("createdAt", "desc")
            );

            const querySnapshot = await getDocs(q);

            return querySnapshot.docs.map((doc) => ({
                  id: doc.id,
                  ...doc.data(),
            })) as Business[];
      } catch (error) {
            console.error("Error fetching all businesses:", error);
            throw error;
      }
};

/**
 * Get banned businesses
 */
export const getBannedBusinesses = async (): Promise<Business[]> => {
      try {
            const q = query(
                  collection(db, BUSINESSES_COLLECTION),
                  where("status", "==", BusinessStatus.BANNED),
                  orderBy("updatedAt", "desc")
            );

            const querySnapshot = await getDocs(q);

            return querySnapshot.docs.map((doc) => ({
                  id: doc.id,
                  ...doc.data(),
            })) as Business[];
      } catch (error: any) {
            // Fallback for dev mode without indexes
            if (
                  error?.code === "failed-precondition" ||
                  error?.message?.includes("index")
            ) {
                  console.warn(
                        "⚠️ Firestore index missing for banned businesses, using fallback query (dev mode)"
                  );

                  const allDocs = await getDocs(
                        collection(db, BUSINESSES_COLLECTION)
                  );
                  const businesses: Business[] = [];

                  allDocs.forEach((doc) => {
                        const data = doc.data();

                        if (data.status === BusinessStatus.BANNED) {
                              // 2. Cast the *final* object to Business, just like in the try block
                              businesses.push({
                                    id: doc.id,
                                    ...data,
                              } as Business);
                        }
                  });

                  // Sort by updatedAt descending
                  businesses.sort((a, b) => {
                        const aTime = a.updatedAt?.toMillis
                              ? a.updatedAt.toMillis()
                              : 0;
                        const bTime = b.updatedAt?.toMillis
                              ? b.updatedAt.toMillis()
                              : 0;
                        return bTime - aTime;
                  });

                  return businesses;
            }

            console.error("Error fetching banned businesses:", error);
            throw error;
      }
};

/**
 * Ban a business
 */
export const banBusiness = async (
      businessId: string,
      adminId: string,
      reason: string
): Promise<void> => {
      try {
            const businessRef = doc(db, BUSINESSES_COLLECTION, businessId);
            const business = await getBusiness(businessId);

            if (!business) {
                  throw new Error("Business not found");
            }

            await updateDoc(businessRef, {
                  status: BusinessStatus.BANNED,
                  isActive: false,
                  bannedAt: Timestamp.now(),
                  bannedBy: adminId,
                  banReason: reason,
                  updatedAt: serverTimestamp(),
            });

            // Update user role back to USER
            const userRef = doc(db, USERS_COLLECTION, business.ownerId);
            await updateDoc(userRef, {
                  role: UserRole.USER,
                  businessId: null,
                  updatedAt: serverTimestamp(),
            });
      } catch (error) {
            console.error("Error banning business:", error);
            throw error;
      }
};

/**
 * Unban a business
 */
export const unbanBusiness = async (
      businessId: string,
      adminId: string
): Promise<void> => {
      try {
            const businessRef = doc(db, BUSINESSES_COLLECTION, businessId);
            const business = await getBusiness(businessId);

            if (!business) {
                  throw new Error("Business not found");
            }

            await updateDoc(businessRef, {
                  status: BusinessStatus.VERIFIED,
                  isActive: true,
                  bannedAt: null,
                  bannedBy: null,
                  banReason: null,
                  unbannedAt: Timestamp.now(),
                  unbannedBy: adminId,
                  updatedAt: serverTimestamp(),
            });

            // Restore user role to BUSINESS_OWNER
            const userRef = doc(db, USERS_COLLECTION, business.ownerId);
            await updateDoc(userRef, {
                  role: UserRole.BUSINESS_OWNER,
                  businessId: businessId,
                  updatedAt: serverTimestamp(),
            });
      } catch (error) {
            console.error("Error unbanning business:", error);
            throw error;
      }
};

/**
 * Mask Aadhar number (show only last 4 digits)
 */
const maskAadhar = (aadharNumber: string): string => {
      const cleaned = aadharNumber.replace(/\D/g, "");
      if (cleaned.length !== 12) {
            throw new Error("Invalid Aadhar number");
      }
      return `XXXX-XXXX-${cleaned.slice(-4)}`;
};


// inquiries
const TWENTY_FOUR_HOURS_MS = 24 * 60 * 60 * 1000;

/**
 * Increment business contact count and add user to inquiries list,
 * restricting new entries to one per user per 24 hours.
 * * NOTE: This function assumes the Business interface has been updated
 * to include a field: `inquiries: InquiryType[]`.
 */
export const incrementBusinessInquiry = async (
      businessId: string,
      userId?: string // Optional userId for tracking
): Promise<void> => {
      try {
            const businessRef = doc(db, BUSINESSES_COLLECTION, businessId);

            // --- Step 1: Read the existing document ---
            const businessSnap = await getDoc(businessRef);
            if (!businessSnap.exists()) {
                  throw new Error("Business not found");
            }

            const businessData = businessSnap.data();
            const existingInquiries = (businessData.inquiries ||
                  []) as InquiryType[];

            let shouldAddInquiry = false;

            // --- Step 2: Check 24-hour limit if userId is provided ---
            if (userId) {
                  const lastInquiry = existingInquiries
                        .filter((inquiry) => inquiry.inquiryBy === userId)
                        .sort(
                              (a, b) =>
                                    b.inquiryAt.toMillis() -
                                    a.inquiryAt.toMillis()
                        )[0];

                  const now = Timestamp.now().toMillis();

                  if (lastInquiry) {
                        const lastInquiryTime =
                              lastInquiry.inquiryAt.toMillis();
                        // Allow adding if the last inquiry was outside the 24-hour window
                        if (now - lastInquiryTime >= TWENTY_FOUR_HOURS_MS) {
                              shouldAddInquiry = true;
                        }
                  } else {
                        // Allow adding if the user has never inquired before
                        shouldAddInquiry = true;
                  }
            }

            // --- Step 3: Prepare the update payload ---
            const updateData: {
                  "analytics.totalContacts": any;
                  "analytics.lastUpdated": any;
                  inquiries?: any;
            } = {
                  // Always increment the aggregate contact counter
                  "analytics.totalContacts": increment(1),
                  "analytics.lastUpdated": Timestamp.now(),
            };

            // Only add the user to the array if the 24-hour check passes
            if (shouldAddInquiry && userId) {
                  const newInquiry: InquiryType = {
                        inquiryBy: userId,
                        inquiryAt: Timestamp.now(),
                  };
                  updateData.inquiries = arrayUnion(newInquiry);
            }

            // --- Step 4: Commit the update ---
            await updateDoc(businessRef, updateData);
      } catch (error) {
            console.error("Error incrementing business inquiry:", error);
            // Non-critical, so we don't throw
            throw error;
      }
};

// ratings
/**
 * Helper to recalculate the average rating from a list of RatingType
 * @param ratings The array of RatingType objects.
 * @returns The new average rating rounded to one decimal place.
 */
const recalculateAverageRating = (ratings: RatingType[]): number => {
      if (ratings.length === 0) return 0;
      const sum = ratings.reduce((acc, r) => acc + r.rating, 0);
      return Math.round((sum / ratings.length) * 10) / 10;
};

/**
 * Add a new rating or update an existing one for a business.
 * (Assumes the Business schema has a 'customerRating' field)
 */

export const addOrUpdateBusinessRating = async (
      businessId: string,
      userId: string,
      ratingValue: number
): Promise<void> => {
      if (ratingValue < 1 || ratingValue > 5) {
            throw new Error("Rating value must be between 1 and 5");
      }

      try {
            const businessRef = doc(db, BUSINESSES_COLLECTION, businessId);
            const businessSnap = await getDoc(businessRef); //

            if (!businessSnap.exists()) {
                  throw new Error("Business not found");
            }

            const businessData = businessSnap.data();
            // Assuming structure: businessData.customerRating.ratings is RatingType[]
            const existingRatings: RatingType[] = (businessData?.customerRating
                  ?.ratings || []) as RatingType[];

            const existingRating = existingRatings.find(
                  (r) => r.ratingBy === userId
            );

            const newRating: RatingType = {
                  ratingBy: userId,
                  rating: ratingValue,
                  ratedAt: Timestamp.now(), //
            };

            let ratingsForCalculation: RatingType[] = [];
            const batch = writeBatch(db);

            if (existingRating) {
                  // 1. Remove the old rating object.
                  batch.update(businessRef, {
                        "customerRating.ratings": arrayRemove(existingRating),
                  });

                  // Update the in-memory array for correct average calculation
                  ratingsForCalculation = existingRatings.filter(
                        (r) => r.ratingBy !== userId
                  );
                  ratingsForCalculation.push(newRating);
            } else {
                  // New rating.
                  ratingsForCalculation = [...existingRatings, newRating];
            }

            // 2. Add the new/updated rating object.
            batch.update(businessRef, {
                  "customerRating.ratings": arrayUnion(newRating),
            });

            // 3. Recalculate and update the average
            const newAverage = recalculateAverageRating(ratingsForCalculation);

            batch.update(businessRef, {
                  "customerRating.average": newAverage,
                  updatedAt: serverTimestamp(), //
            });

            await batch.commit();
      } catch (error) {
            console.error("Error adding/updating business rating:", error);
            throw error;
      }
};
