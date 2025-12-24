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
  BusinessUpdateData,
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
import { InquiryType, RatingType, ViewType } from "@/types/common";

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
      pendingCategories: (data.categories || []).map((category) => ({
        id: `${businessId}_${category}_${Date.now()}`,
        category,
        requestedAt: Timestamp.now(),
        status: CategoryApprovalStatus.PENDING,
      })),

      ownerAadhar: {
        number: data.ownerAadhar.number,
        name: data.ownerAadhar.name,
        address: data.ownerAadhar.address || "",
        documentUrl: aadharUrl,
      },

      status: BusinessStatus.REQUESTED,
      verifiedAt: null,
      verifiedBy: null,
      verificationStartedAt: null,
      verificationStartedBy: null,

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
      views: [],

      createdAt: Timestamp.now(),
      updatedAt: Timestamp.now(),
      active: true,
      deletedAt: null,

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
 * Update pending business registration
 *
 * Allows business owners to update their business information while in pending approval.
 * Only businesses in REQUESTED or VERIFICATION status can be edited.
 * Preserves existing status and verification fields - no status changes occur.
 *
 * @param businessId - The business document ID
 * @param userId - The user ID making the update (must be business owner)
 * @param data - Updated business data (documents are optional if already uploaded)
 * @throws {Error} If business not found
 * @throws {Error} If user is not the business owner
 * @throws {Error} If business is not in editable status (REQUESTED or VERIFICATION)
 */
export const updatePendingBusiness = async (
  businessId: string,
  userId: string,
  data: BusinessUpdateData
): Promise<void> => {
  try {
    // Fetch existing business document
    const businessRef = doc(db, BUSINESSES_COLLECTION, businessId);
    const businessSnap = await getDoc(businessRef);

    if (!businessSnap.exists()) {
      throw new Error("Business not found");
    }

    const existingBusiness = businessSnap.data() as Business;

    // Validate ownership
    if (existingBusiness.ownerId !== userId) {
      throw new Error("Unauthorized: You don't own this business");
    }

    // Validate status - only allow edits for pending/verification
    const editableStatuses = [BusinessStatus.REQUESTED, BusinessStatus.VERIFICATION];
    if (!editableStatuses.includes(existingBusiness.status)) {
      throw new Error("Business can only be edited while pending approval");
    }

    // Handle document uploads - only upload if new document provided
    const aadharUrl = data.ownerAadhar.document
      ? await uploadBusinessDocument(businessId, data.ownerAadhar.document, "aadhar")
      : existingBusiness.ownerAadhar.documentUrl;

    const gstDocument = data.gstDocument
      ? {
          type: DocumentType.GST_CERTIFICATE,
          url: await uploadBusinessDocument(businessId, data.gstDocument, "gst"),
          fileName: data.gstDocument.name,
          uploadedAt: Timestamp.now(),
          verifiedAt: null,
          verifiedBy: null,
        } as BusinessDocument
      : existingBusiness.gstDocument;

    const registrationDocument = data.registrationDocument
      ? {
          type: DocumentType.TRADE_LICENSE,
          url: await uploadBusinessDocument(businessId, data.registrationDocument, "registration"),
          fileName: data.registrationDocument.name,
          uploadedAt: Timestamp.now(),
          verifiedAt: null,
          verifiedBy: null,
        } as BusinessDocument
      : existingBusiness.registrationDocument;

    // Build update object with only modifiable fields
    const updates: Partial<Business> = {
      ownerName: data.ownerName || "",
      ownerPhone: data.ownerPhone || data.contact?.phone || "",
      ownerEmail: data.ownerEmail || "",
      businessName: data.businessName,
      address: data.address,
      contact: data.contact,
      pendingCategories: (data.categories || []).map((category) => ({
        id: `${businessId}_${category}_${Date.now()}`,
        category,
        requestedAt: Timestamp.now(),
        status: CategoryApprovalStatus.PENDING,
      })),
      ownerAadhar: {
        number: data.ownerAadhar.number,
        name: data.ownerAadhar.name,
        address: data.ownerAadhar.address || "",
        documentUrl: aadharUrl,
      },
      updatedAt: Timestamp.now(),
    };

    // Add optional fields only if provided
    if (data.gstNumber) updates.gstNumber = data.gstNumber;
    if (gstDocument) updates.gstDocument = gstDocument;
    if (registrationDocument) updates.registrationDocument = registrationDocument;

    // Perform update
    await updateDoc(businessRef, updates);
  } catch (error) {
    console.error("Error updating pending business:", error);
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
      where("active", "==", true)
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
 * Get ALL active businesses owned by a user ID
 * Filters out rejected and deleted businesses
 */
export const getBusinessesByOwnerId = async (
  userId: string
): Promise<Business[]> => {
  try {
    const q = query(
      collection(db, BUSINESSES_COLLECTION),
      where("ownerId", "==", userId),
      where("active", "==", true) // Only return active businesses
    );
    const snapshot = await getDocs(q);

    if (snapshot.empty) {
      return []; // Return an empty array if no businesses found
    }

    // Map all found documents to Business objects
    return snapshot.docs
      .map((doc) => ({ id: doc.id, ...doc.data() } as Business));
  } catch (error) {
    console.error("Error getting businesses by owner:", error);
    throw error;
  }
};

/**
 * Get all pending businesses for admin review (REQUESTED and VERIFICATION statuses)
 */
export const getPendingBusinesses = async (): Promise<Business[]> => {
  try {
    // Fetch all pending statuses in parallel (exclude soft deleted businesses)
    const queries = [
      query(
        collection(db, BUSINESSES_COLLECTION),
        where("status", "==", BusinessStatus.REQUESTED),
        where("active", "==", true),
        orderBy("createdAt", "desc")
      ),
      query(
        collection(db, BUSINESSES_COLLECTION),
        where("status", "==", BusinessStatus.VERIFICATION),
        where("active", "==", true),
        orderBy("createdAt", "desc")
      ),
    ];

    const snapshots = await Promise.all(queries.map((q) => getDocs(q)));
    const businesses = snapshots.flatMap((snapshot) =>
      snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() } as Business))
    );

    // Sort by createdAt descending
    businesses.sort((a, b) => {
      const aTime = a.createdAt?.toMillis ? a.createdAt.toMillis() : 0;
      const bTime = b.createdAt?.toMillis ? b.createdAt.toMillis() : 0;
      return bTime - aTime;
    });

    return businesses;
  } catch (error: any) {
    // Fallback for dev mode without indexes
    if (
      error?.code === "failed-precondition" ||
      error?.message?.includes("index")
    ) {
      console.warn(
        "⚠️ Firestore index missing for pending businesses, using fallback query (dev mode)"
      );

      const allDocs = await getDocs(collection(db, BUSINESSES_COLLECTION));
      const businesses: Business[] = [];

      allDocs.forEach((doc) => {
        const data = doc.data();

        if (
          (data.status === BusinessStatus.REQUESTED ||
          data.status === BusinessStatus.VERIFICATION) &&
          data.active === true
        ) {
          businesses.push({
            id: doc.id,
            ...data,
          } as Business);
        }
      });

      // Sort by createdAt descending
      businesses.sort((a, b) => {
        const aTime = a.createdAt?.toMillis ? a.createdAt.toMillis() : 0;
        const bTime = b.createdAt?.toMillis ? b.createdAt.toMillis() : 0;
        return bTime - aTime;
      });

      return businesses;
    }

    console.error("Error getting pending businesses:", error);
    throw error;
  }
};

/**
 * Get all approved businesses
 */
export const getVerifiedBusinesses = async (): Promise<Business[]> => {
  try {
    const q = query(
      collection(db, BUSINESSES_COLLECTION),
      where("status", "==", BusinessStatus.APPROVED),
      where("active", "==", true),
      orderBy("businessName")
    );

    const snapshot = await getDocs(q);
    const businesses = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() } as Business));

    businesses.sort((a, b) => a.businessName.localeCompare(b.businessName));

    return businesses;
  } catch (error: any) {
    // Fallback for dev mode without indexes
    if (
      error?.code === "failed-precondition" ||
      error?.message?.includes("index")
    ) {
      console.warn(
        "⚠️ Firestore index missing for approved businesses, using fallback query (dev mode)"
      );

      const allDocs = await getDocs(collection(db, BUSINESSES_COLLECTION));
      const businesses: Business[] = [];

      allDocs.forEach((doc) => {
        const data = doc.data();

        if (
          data.status === BusinessStatus.APPROVED &&
          data.active === true
        ) {
          businesses.push({
            id: doc.id,
            ...data,
          } as Business);
        }
      });

      // Sort by businessName
      businesses.sort((a, b) => a.businessName.localeCompare(b.businessName));

      return businesses;
    }

    console.error("Error getting approved businesses:", error);
    throw error;
  }
};

/**
 * Get approved businesses by category
 */
export const getBusinessesByCategory = async (
  category: BusinessCategory
): Promise<Business[]> => {
  try {
    const q = query(
      collection(db, BUSINESSES_COLLECTION),
      where("status", "==", BusinessStatus.APPROVED),
      where("approvedCategories", "array-contains", category),
      where("active", "==", true),
      orderBy("businessName")
    );

    const snapshot = await getDocs(q);
    const businesses = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() } as Business));

    businesses.sort((a, b) => a.businessName.localeCompare(b.businessName));

    return businesses;
  } catch (error) {
    console.error("Error getting businesses by category:", error);
    throw error;
  }
};

/**
 * Start verification process (Admin only)
 * Moves business from REQUESTED to VERIFICATION status
 */
export const startVerification = async (
  businessId: string,
  adminId: string
): Promise<void> => {
  try {
    const businessRef = doc(db, BUSINESSES_COLLECTION, businessId);
    const business = await getBusiness(businessId);

    if (!business) {
      throw new Error("Business not found");
    }

    if (business.status !== BusinessStatus.REQUESTED) {
      throw new Error("Business is not in REQUESTED status");
    }

    await updateDoc(businessRef, {
      status: BusinessStatus.VERIFICATION,
      verificationStartedAt: Timestamp.now(),
      verificationStartedBy: adminId,
      updatedAt: Timestamp.now(),
    });
  } catch (error) {
    console.error("Error starting verification:", error);
    throw error;
  }
};

/**
 * Approve business (Admin only)
 * Final step that activates the business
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
      ...new Set([...business.approvedCategories, ...categoriesToApprove]),
    ];

    // 2. Filter the pending list to *remove* the ones we just approved
    const updatedPendingCategories = business.pendingCategories.filter(
      (cat) => !categoriesToApprove.includes(cat.category)
    );

    await updateDoc(businessRef, {
      status: BusinessStatus.APPROVED,
      approvedCategories: allApprovedCategories,
      pendingCategories: updatedPendingCategories,
      verifiedAt: Timestamp.now(),
      verifiedBy: adminId,
      active: true,
      updatedAt: Timestamp.now(),
    });

    // Add BUSINESS_OWNER role to user's roles array
    const userRef = doc(db, USERS_COLLECTION, business.ownerId);
    const userDoc = await getDoc(userRef);
    const userData = userDoc.data();
    const currentRoles = userData?.roles || [UserRole.USER];

    // Only add if not already present
    if (!currentRoles.includes(UserRole.BUSINESS_OWNER)) {
      await updateDoc(userRef, {
        roles: arrayUnion(UserRole.BUSINESS_OWNER),
        hasPendingBusinessRegistration: false,
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(userRef, {
        hasPendingBusinessRegistration: false,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    console.error("Error approving business:", error);
    throw error;
  }
};

/**
 * Reject business (Admin only)
 * Sets active to false and prevents restoration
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
      active: false,
      updatedAt: Timestamp.now(),
    });

    // Update user - remove business owner role if they have it
    const userRef = doc(db, USERS_COLLECTION, business.ownerId);
    const userDoc = await getDoc(userRef);
    const userData = userDoc.data();
    const currentRoles = userData?.roles || [];

    if (currentRoles.includes(UserRole.BUSINESS_OWNER)) {
      await updateDoc(userRef, {
        roles: arrayRemove(UserRole.BUSINESS_OWNER),
        hasPendingBusinessRegistration: false,
        businessId: null,
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(userRef, {
        hasPendingBusinessRegistration: false,
        updatedAt: serverTimestamp(),
      });
    }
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
 * Excludes TERMINATED businesses
 */
export const getAllBusinesses = async (): Promise<Business[]> => {
  try {
    const q = query(
      collection(db, BUSINESSES_COLLECTION),
      orderBy("createdAt", "desc")
    );

    const querySnapshot = await getDocs(q);

    // Filter out TERMINATED businesses
    return querySnapshot.docs
      .map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }) as Business)
      .filter((business) => business.status !== BusinessStatus.TERMINATED);
  } catch (error) {
    console.error("Error fetching all businesses:", error);
    throw error;
  }
};

/**
 * Get rejected businesses
 */
export const getRejectedBusinesses = async (): Promise<Business[]> => {
  try {
    const q = query(
      collection(db, BUSINESSES_COLLECTION),
      where("status", "==", BusinessStatus.REJECTED),
      where("active", "==", true),
      orderBy("updatedAt", "desc")
    );

    const snapshot = await getDocs(q);
    const businesses = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() } as Business));

    businesses.sort((a, b) => {
      const aTime = a.updatedAt?.toMillis ? a.updatedAt.toMillis() : 0;
      const bTime = b.updatedAt?.toMillis ? b.updatedAt.toMillis() : 0;
      return bTime - aTime;
    });

    return businesses;
  } catch (error: any) {
    // Fallback for dev mode without indexes
    if (
      error?.code === "failed-precondition" ||
      error?.message?.includes("index")
    ) {
      console.warn(
        "⚠️ Firestore index missing for rejected businesses, using fallback query (dev mode)"
      );

      const allDocs = await getDocs(collection(db, BUSINESSES_COLLECTION));
      const businesses: Business[] = [];

      allDocs.forEach((doc) => {
        const data = doc.data();

        if (data.status === BusinessStatus.REJECTED && data.active === true) {
          businesses.push({
            id: doc.id,
            ...data,
          } as Business);
        }
      });

      // Sort by updatedAt descending
      businesses.sort((a, b) => {
        const aTime = a.updatedAt?.toMillis ? a.updatedAt.toMillis() : 0;
        const bTime = b.updatedAt?.toMillis ? b.updatedAt.toMillis() : 0;
        return bTime - aTime;
      });

      return businesses;
    }

    console.error("Error fetching rejected businesses:", error);
    throw error;
  }
};

/**
 * Terminate an approved business (Admin action)
 * Directly sets status to TERMINATED and deactivates all products/services
 * This is used when admin needs to forcefully terminate an approved business
 */
export const terminateBusinessByAdmin = async (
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

    // Only allow terminating approved businesses
    if (business.status !== BusinessStatus.APPROVED) {
      throw new Error("Only approved businesses can be terminated");
    }

    const now = Timestamp.now();
    const batch = writeBatch(db);

    // 1. Update business status to TERMINATED
    batch.update(businessRef, {
      status: BusinessStatus.TERMINATED,
      active: false,
      terminatedAt: now,
      terminatedBy: adminId,
      terminationReason: reason,
      updatedAt: serverTimestamp(),
    });

    // 2. Deactivate all products associated with this business
    const productsQuery = query(
      collection(db, PRODUCTS_COLLECTION),
      where("businessId", "==", businessId)
    );
    const productsSnapshot = await getDocs(productsQuery);
    productsSnapshot.forEach((productDoc) => {
      batch.update(productDoc.ref, {
        active: false,
        updatedAt: serverTimestamp(),
      });
    });

    // 3. Deactivate all services associated with this business
    const servicesQuery = query(
      collection(db, "services"),
      where("businessId", "==", businessId)
    );
    const servicesSnapshot = await getDocs(servicesQuery);
    servicesSnapshot.forEach((serviceDoc) => {
      batch.update(serviceDoc.ref, {
        active: false,
        updatedAt: serverTimestamp(),
      });
    });

    // Commit all changes in a single transaction
    await batch.commit();

    // 4. Check if user has any other active approved businesses
    const businessesRef = collection(db, BUSINESSES_COLLECTION);
    const querySnapshot = await getDocs(
      query(businessesRef, where("ownerId", "==", business.ownerId), where("active", "==", true), where("status", "==", BusinessStatus.APPROVED))
    );

    // If no other active businesses, remove BUSINESS_OWNER role
    if (querySnapshot.empty) {
      const userRef = doc(db, USERS_COLLECTION, business.ownerId);
      await updateDoc(userRef, {
        roles: arrayRemove(UserRole.BUSINESS_OWNER),
        businessId: null,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    console.error("Error terminating business by admin:", error);
    throw error;
  }
};

/**
 * Delete a rejected business (Admin action)
 * Keeps REJECTED status but sets active = false (soft delete)
 * This hides the business from admin views while preserving the data
 */
export const deleteRejectedBusiness = async (
  businessId: string,
  adminId: string
): Promise<void> => {
  try {
    const business = await getBusiness(businessId);

    if (!business) {
      throw new Error("Business not found");
    }

    // Only allow deletion of rejected businesses
    if (business.status !== BusinessStatus.REJECTED) {
      throw new Error("Only rejected businesses can be deleted");
    }

    const now = Timestamp.now();

    // Soft delete: Keep REJECTED status, set active = false
    const businessRef = doc(db, BUSINESSES_COLLECTION, businessId);
    await updateDoc(businessRef, {
      // status remains REJECTED - do not change
      active: false,
      deletedAt: now,
      terminatedBy: adminId, // Track who deleted it
      updatedAt: serverTimestamp(),
    });

    // Note: User roles are already removed when business was rejected
    // No need to update user document here
  } catch (error) {
    console.error("Error deleting rejected business:", error);
    throw error;
  }
};


// inquiries
const ONE_HOUR_MS = 1 * 60 * 60 * 1000;

/**
 * Increment business contact count and add user to inquiries list,
 * restricting new entries to one per user per hour.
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
    const existingInquiries = (businessData.inquiries || []) as InquiryType[];

    let shouldAddInquiry = false;

    // --- Step 2: Check 1-hour limit if userId is provided ---
    if (userId) {
      const lastInquiry = existingInquiries
        .filter((inquiry) => inquiry.userId === userId)
        .sort((a, b) => b.timestamp.toMillis() - a.timestamp.toMillis())[0];

      const now = Timestamp.now().toMillis();

      if (lastInquiry) {
        const lastInquiryTime = lastInquiry.timestamp.toMillis();
        // Allow adding if the last inquiry was outside the 1-hour window
        if (now - lastInquiryTime >= ONE_HOUR_MS) {
          shouldAddInquiry = true;
        } else {
          return; // Exit early if within 1-hour window
        }
      } else {
        // Allow adding if the user has never inquired before
        shouldAddInquiry = true;
      }
    }

    // --- Step 3: Prepare the update payload ---
    let updatedInquiries = existingInquiries;
    
    // Add new inquiry if conditions are met
    if (shouldAddInquiry && userId) {
      const newInquiry: InquiryType = {
        userId: userId,
        timestamp: Timestamp.now(),
      };
      updatedInquiries = [...existingInquiries, newInquiry];
    }

    // Update inquiries array and increment counter only if new inquiry added
    await updateDoc(businessRef, {
      inquiries: updatedInquiries,
      "analytics.totalContacts": increment(shouldAddInquiry ? 1 : 0),
      "analytics.lastUpdated": Timestamp.now(),
    });
  } catch (error) {
    console.error("Error incrementing business inquiry:", error);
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
  const sum = ratings.reduce((acc, r) => acc + r.rate, 0);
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

    const existingRating = existingRatings.find((r) => r.userId === userId);

    const newRating: RatingType = {
      userId: userId,
      rate: ratingValue,
      timestamp: Timestamp.now(),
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
        (r) => r.userId !== userId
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

/**
 * Record a view when user visits business profile page
 * Ignores duplicate views from the same user within 1 hour
 */
export const recordBusinessView = async (
  businessId: string,
  userId: string
): Promise<void> => {
  try {
    const businessRef = doc(db, BUSINESSES_COLLECTION, businessId);
    const businessSnap = await getDoc(businessRef);

    if (!businessSnap.exists()) {
      throw new Error("Business not found");
    }

    const businessData = businessSnap.data();
    const existingViews = (businessData.views || []) as ViewType[];

    // Check if user has viewed within the last hour
    const oneHourAgo = Timestamp.fromMillis(Date.now() - 60 * 60 * 1000);
    const recentView = existingViews.find((view) =>
      view.userId === userId &&
      view.timestamp &&
      view.timestamp.toMillis() > oneHourAgo.toMillis()
    );

    // If user has viewed within the last hour, ignore this view
    if (recentView) {
      return;
    }

    // Add new view by manually updating the array
    const newView: ViewType = {
      userId,
      timestamp: Timestamp.now(),
    };

    const updatedViews = [...existingViews, newView];

    await updateDoc(businessRef, {
      views: updatedViews,
      "analytics.totalViews": increment(1),
      "analytics.lastUpdated": Timestamp.now(),
    });

  } catch (error) {
    console.error("Error recording business view:", error);
    // Non-critical, so we don't throw
  }
};

/**
 * Assigns the 'businessOwner' role to a specific user.
 */
export const makeUserBusinessOwner = async (userId: string): Promise<void> => {
  try {
    const userRef = doc(db, "users", userId);
    await updateDoc(userRef, {
      roles: arrayUnion(UserRole.BUSINESS_OWNER),
    });
  } catch (error) {
    console.error("Error making user business owner:", error);
    throw error;
  }
};

