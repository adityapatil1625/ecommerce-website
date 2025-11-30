/**
 * Centralized Enums for Humnabad Application
 * All predefined string values should use these enums for type safety
 */

// ============= LANGUAGE ENUMS =============

/**
 * Supported Languages
 */
export enum Language {
  ENGLISH = 'en',
  KANNADA = 'kn',
}

// ============= USER ENUMS =============

/**
 * User Role - Defines access levels in the system
 *
 * ADMIN: Full access to admin portal + public site
 * - Can manage all content (posts, listings, users)
 * - Can access all admin features
 * - Can create/edit/delete any content
 * - Has dashboard analytics access
 *
 * BUSINESS_OWNER: Business dashboard access + public site
 * - Can manage their own verified business
 * - Can add/edit products and services
 * - Can view analytics for their business
 * - Can switch between USER and BUSINESS_OWNER roles
 * - Cannot access admin features
 *
 * USER: Public site access only
 * - Can create posts and listings (subject to approval)
 * - Can interact with community content
 * - Can apply to become business owner
 * - No admin or business dashboard access
 */
export enum UserRole {
  USER = 'user',
  OFFICIAL = 'official', // Can post announcements
  BUSINESS_OWNER = 'business_owner',
  BUSINESS_MANAGER = 'business_manager',
  ADMIN = 'admin'
}

/**
 * User Status - Account verification and standing
 */
export enum UserStatus {
  ACTIVE = 'active',
  INACTIVE = 'inactive',
  SUSPENDED = 'suspended',
  PENDING_VERIFICATION = 'pending_verification',
}

/**
 * Verification Type - How user identity was verified
 */
export enum VerificationType {
  PHONE = 'phone',
  EMAIL = 'email',
  MANUAL = 'manual', // Verified by admin
  GOVERNMENT_ID = 'government_id',
  NONE = 'none',
}

// ============= CONTENT ENUMS =============

/**
 * Post Status - Moderation workflow
 */
export enum PostStatus {
  PENDING = 'pending',
  APPROVED = 'approved',
  REJECTED = 'rejected',
  DRAFT = 'draft',
}

/**
 * Place Category - Popular places categorization
 */
export enum PlaceCategory {
  TEMPLE = 'temple',
  SHOPPING = 'shopping',
  HOTEL = 'hotel',
  MALL = 'mall',
  STREET = 'street',
  PARK = 'park',
  MONUMENT = 'monument',
  OTHER = 'other',
}

/**
 * Post Type - Content categorization
 */
export enum PostType {
  POST = 'post',
  EVENT = 'event',
  ANNOUNCEMENT = 'announcement',
}

/**
 * PostType URL parameter mappings
 */
const POST_TYPE_TO_PARAM_MAP: Record<PostType, string> = {
  [PostType.POST]: 'post',
  [PostType.EVENT]: 'event',
  [PostType.ANNOUNCEMENT]: 'announcement',
} as const;

const PARAM_TO_POST_TYPE_MAP: Record<string, PostType> = {
  post: PostType.POST,
  event: PostType.EVENT,
  announcement: PostType.ANNOUNCEMENT,
} as const;

/**
 * Share Platform - Social sharing platforms
 */
export enum SharePlatform {
  WHATSAPP = 'whatsapp',
  INSTAGRAM = 'instagram',
  FACEBOOK = 'facebook',
  COPY = 'copy',
}

/**
 * Listing Status - Marketplace moderation
 */
export enum ListingStatus {
  PENDING = 'pending',
  APPROVED = 'approved',
  REJECTED = 'rejected',
  SOLD = 'sold',
  EXPIRED = 'expired',
}

/**
 * Listing Category - Product/Service classification
 */
export enum ListingCategory {
  PRODUCTS = 'products',
  SERVICES = 'services',
  LOCAL_GOODS = 'local-goods',
  RENTALS = 'rentals',
  JOBS = 'jobs',
  OTHER = 'other',
}

// ============= BUSINESS/MERCHANT ENUMS =============

/**
 * Business Status - Verification and operational status
 *
 * Lifecycle:
 * 1. REQUESTED - Initial state when user submits business registration
 * 2. VERIFICATION - Admin acknowledged and started verification process
 * 3. APPROVED - Verification successful, business is active
 * 4. REJECTED - Verification failed, shown in admin but cannot be restored
 * 5. TERMINATED - Business owner closed/deleted, hidden from admin, soft deleted
 */
export enum BusinessStatus {
  REQUESTED = 'requested',
  VERIFICATION = 'verification',
  APPROVED = 'approved',
  REJECTED = 'rejected',
  TERMINATED = 'terminated',
}

/**
 * Business Category - Type of business
 */
export enum BusinessCategory {
  GROCERY = 'grocery',
  ELECTRONICS = 'electronics',
  CLOTHING = 'clothing',
  RESTAURANTS = 'restaurants',
  MEDICAL = 'medical',
  HARDWARE = 'hardware',
  MOBILE_ACCESSORIES = 'mobile_accessories',
  JEWELRY = 'jewelry',
  FOOTWEAR = 'footwear',
  BOOKS_STATIONERY = 'books_stationery',
  PLUMBING = 'plumbing',
  ELECTRICAL = 'electrical',
  CARPENTRY = 'carpentry',
  SALON_BEAUTY = 'salon_beauty',
  PHOTOGRAPHY = 'photography',
  TAILORING = 'tailoring',
  AUTOMOBILE_SERVICE = 'automobile_service',
  REAL_ESTATE = 'real_estate',
  EDUCATION_TUITION = 'education_tuition',
  OTHER = 'other',
}

/**
 * Document Type - Business verification documents
 */
export enum DocumentType {
  GST_CERTIFICATE = 'gst_certificate',
  TRADE_LICENSE = 'trade_license',
  SHOP_ACT = 'shop_act',
  AADHAR_CARD = 'aadhar_card',
  PAN_CARD = 'pan_card',
  OTHER = 'other',
}

/**
 * Category Approval Status - For additional category requests
 */
export enum CategoryApprovalStatus {
  PENDING = 'pending',
  APPROVED = 'approved',
  REJECTED = 'rejected',
}

/**
 * Pricing Type - How products/services are priced
 */
export enum PricingType {
  FIXED = 'fixed',
  STARTING_AT = 'starting_at',
  CONTACT_FOR_PRICE = 'contact_for_price',
  PER_HOUR = 'per_hour',
  PER_DAY = 'per_day',
}

// ============= ADMIN ENUMS =============

/**
 * Admin Action Type - Audit log categorization
 */
export enum AdminActionType {
  APPROVE_POST = 'approve_post',
  REJECT_POST = 'reject_post',
  APPROVE_LISTING = 'approve_listing',
  REJECT_LISTING = 'reject_listing',
  BAN_USER = 'ban_user',
  UNBAN_USER = 'unban_user',
  CHANGE_USER_ROLE = 'change_user_role',
  VERIFY_USER = 'verify_user',
  DELETE_CONTENT = 'delete_content',
}

/**
 * Permission - Granular access control for managers
 */
export enum Permission {
  // Content permissions
  VIEW_ALL_POSTS = 'view_all_posts',
  APPROVE_POSTS = 'approve_posts',
  DELETE_POSTS = 'delete_posts',

  // Listing permissions
  VIEW_ALL_LISTINGS = 'view_all_listings',
  APPROVE_LISTINGS = 'approve_listings',
  DELETE_LISTINGS = 'delete_listings',
  MANAGE_OWN_LISTINGS = 'manage_own_listings',

  // User permissions
  VIEW_USERS = 'view_users',
  EDIT_USERS = 'edit_users',
  BAN_USERS = 'ban_users',

  // Analytics permissions
  VIEW_ANALYTICS = 'view_analytics',
  VIEW_OWN_ANALYTICS = 'view_own_analytics',

  // System permissions
  MANAGE_SETTINGS = 'manage_settings',
  VIEW_AUDIT_LOGS = 'view_audit_logs',
}

// ============= NOTIFICATION ENUMS =============

/**
 * Notification Type - Categorization for user notifications
 */
export enum NotificationType {
  POST_APPROVED = 'post_approved',
  POST_REJECTED = 'post_rejected',
  LISTING_APPROVED = 'listing_approved',
  LISTING_REJECTED = 'listing_rejected',
  NEW_FOLLOWER = 'new_follower',
  POST_LIKED = 'post_liked',
  POST_COMMENTED = 'post_commented',
  INQUIRY_RECEIVED = 'inquiry_received',
  SYSTEM_ANNOUNCEMENT = 'system_announcement',
}

// ============= VIDEO ENUMS =============

/**
 * Video Playback State - Tracks video lifecycle for autoplay control
 */
export enum VideoPlaybackState {
  INITIAL = 'initial',
  PLAYING = 'playing',
  COMPLETED = 'completed',
}

/**
 * Video Intersection Threshold - Visibility detection for autoplay
 */
export enum VideoIntersectionThreshold {
  VISIBILITY_THRESHOLD = 0.5, // 50% of video must be visible
}

/**
 * Video Autoplay Configuration
 */
export const VIDEO_AUTOPLAY_CONFIG = {
  MUTED: true,
  LOOP: false,
  PLAYS_INLINE: true,
} as const;

// ============= CAROUSEL ENUMS =============

/**
 * Carousel Timing Configuration - Instagram-style timing values
 */
export enum CarouselTiming {
  /** Time in ms before auto-hiding the count indicator */
  COUNT_HIDE_DELAY = 3000,
  /** Duration in ms for the count fade-out animation */
  COUNT_FADE_DURATION = 200,
  /** Duration in ms for the image transition animation */
  IMAGE_TRANSITION_DURATION = 300,
  /** Duration in ms for the dot indicator animation */
  DOT_ANIMATION_DURATION = 300,
}

/**
 * Carousel Swipe Configuration
 */
export const CAROUSEL_SWIPE_CONFIG = {
  /** Minimum swipe distance in pixels to trigger navigation */
  SWIPE_THRESHOLD: 50,
  /** Swipe confidence threshold (0-1) */
  SWIPE_CONFIDENCE: 0.2,
  /** Drag elastic boundary (0 = no drag beyond bounds) */
  DRAG_ELASTIC: 0.2,
} as const;

/**
 * Carousel Breakpoints - Screen size detection
 */
export enum CarouselBreakpoint {
  /** Mobile breakpoint in pixels (matches Tailwind's md) */
  MOBILE_MAX = 768,
}

// ============= HELPER FUNCTIONS =============

/**
 * Check if user has a specific role
 */
export const hasRole = (roles: UserRole[] | undefined, role: UserRole): boolean => {
  if (!roles || roles.length === 0) return false;
  return roles.includes(role);
};

/**
 * Check if user has any of the specified roles
 */
export const hasAnyRole = (roles: UserRole[] | undefined, targetRoles: UserRole[]): boolean => {
  if (!roles || roles.length === 0) return false;
  return targetRoles.some(role => roles.includes(role));
};

/**
 * Check if user has all of the specified roles
 */
export const hasAllRoles = (roles: UserRole[] | undefined, targetRoles: UserRole[]): boolean => {
  if (!roles || roles.length === 0) return false;
  return targetRoles.every(role => roles.includes(role));
};

/**
 * Check if user has admin portal access
 */
export const hasAdminAccess = (roles: UserRole[] | undefined): boolean => {
  return hasRole(roles, UserRole.ADMIN);
};

/**
 * Check if user is business owner
 */
export const isBusinessOwner = (roles: UserRole[] | undefined): boolean => {
  return hasRole(roles, UserRole.BUSINESS_OWNER);
};

/**
 * Check if user has full admin privileges
 */
export const isFullAdmin = (roles: UserRole[] | undefined): boolean => {
  return hasRole(roles, UserRole.ADMIN);
};

/**
 * Get permissions for a single role
 */
const getSingleRolePermissions = (role: UserRole): Permission[] => {
  switch (role) {
    case UserRole.ADMIN:
      // Admins have all permissions
      return Object.values(Permission);

    case UserRole.BUSINESS_OWNER:
      // Business owners have limited permissions for their own business
      return [
        Permission.MANAGE_OWN_LISTINGS,
        Permission.VIEW_OWN_ANALYTICS,
      ];

    case UserRole.USER:
      // Regular users have no admin permissions
      return [];

    default:
      return [];
  }
};

/**
 * Get aggregated permissions from all user roles
 */
export const getRolePermissions = (roles: UserRole[] | undefined): Permission[] => {
  if (!roles || roles.length === 0) return [];

  // Aggregate permissions from all roles (remove duplicates)
  const allPermissions = roles.flatMap(role => getSingleRolePermissions(role));
  return [...new Set(allPermissions)];
};

/**
 * Check if user has specific permission based on their roles
 */
export const hasPermission = (roles: UserRole[] | undefined, permission: Permission): boolean => {
  const permissions = getRolePermissions(roles);
  return permissions.includes(permission);
};

/**
 * Get user-friendly role label
 */
export const getRoleLabel = (role: UserRole): string => {
  switch (role) {
    case UserRole.ADMIN:
      return 'Administrator';
    case UserRole.BUSINESS_OWNER:
      return 'Business Owner';
    case UserRole.USER:
      return 'User';
    default:
      return 'Unknown';
  }
};

/**
 * Get formatted labels for multiple roles
 */
export const getRoleLabels = (roles: UserRole[] | undefined): string[] => {
  if (!roles || roles.length === 0) return ['User'];
  return roles.map(role => getRoleLabel(role));
};

/**
 * Get comma-separated string of role labels
 */
export const getRoleLabelsString = (roles: UserRole[] | undefined): string => {
  const labels = getRoleLabels(roles);
  return labels.join(', ');
};

/**
 * Get role badge color classes
 */
export const getRoleBadgeColor = (role: UserRole): string => {
  switch (role) {
    case UserRole.ADMIN:
      return 'bg-gradient-to-r from-red-500 to-pink-500 text-white';
    case UserRole.BUSINESS_OWNER:
      return 'bg-gradient-to-r from-blue-500 to-indigo-500 text-white';
    case UserRole.USER:
      return 'bg-gray-100 text-gray-700';
    default:
      return 'bg-gray-100 text-gray-600';
  }
};

/**
 * Get business category label
 */
export const getBusinessCategoryLabel = (category: BusinessCategory): string => {
  const labels: Record<BusinessCategory, string> = {
    [BusinessCategory.GROCERY]: 'Grocery & Provisions',
    [BusinessCategory.ELECTRONICS]: 'Electronics',
    [BusinessCategory.CLOTHING]: 'Clothing & Fashion',
    [BusinessCategory.RESTAURANTS]: 'Restaurants & Food',
    [BusinessCategory.MEDICAL]: 'Medical & Pharmacy',
    [BusinessCategory.HARDWARE]: 'Hardware & Tools',
    [BusinessCategory.MOBILE_ACCESSORIES]: 'Mobile & Accessories',
    [BusinessCategory.JEWELRY]: 'Jewelry & Ornaments',
    [BusinessCategory.FOOTWEAR]: 'Footwear',
    [BusinessCategory.BOOKS_STATIONERY]: 'Books & Stationery',
    [BusinessCategory.PLUMBING]: 'Plumbing Services',
    [BusinessCategory.ELECTRICAL]: 'Electrical Services',
    [BusinessCategory.CARPENTRY]: 'Carpentry & Furniture',
    [BusinessCategory.SALON_BEAUTY]: 'Salon & Beauty',
    [BusinessCategory.PHOTOGRAPHY]: 'Photography & Studio',
    [BusinessCategory.TAILORING]: 'Tailoring & Alterations',
    [BusinessCategory.AUTOMOBILE_SERVICE]: 'Automobile Service',
    [BusinessCategory.REAL_ESTATE]: 'Real Estate',
    [BusinessCategory.EDUCATION_TUITION]: 'Education & Tuition',
    [BusinessCategory.OTHER]: 'Other',
  };
  return labels[category] || category;
};

export const getPricingTypeLabel = (type: PricingType): string => {
  switch (type) {
    case PricingType.FIXED:
      return 'Fixed Price';
    case PricingType.STARTING_AT:
      return 'Starting At';
    case PricingType.CONTACT_FOR_PRICE:
      return 'Contact for Price';
    case PricingType.PER_HOUR:
      return 'Per Hour';
    case PricingType.PER_DAY:
      return 'Per Day';
    default:
      // This helps catch any missing enum values during development
      const exhaustiveCheck: never = type;
      return type;
  }
};

/**
 * Get business status badge color
 */
export const getBusinessStatusColor = (status: BusinessStatus): string => {
  switch (status) {
    case BusinessStatus.APPROVED:
      return 'bg-green-100 text-green-700';
    case BusinessStatus.REQUESTED:
      return 'bg-yellow-100 text-yellow-700';
    case BusinessStatus.VERIFICATION:
      return 'bg-blue-100 text-blue-700';
    case BusinessStatus.REJECTED:
      return 'bg-red-100 text-red-700';
    case BusinessStatus.TERMINATED:
      return 'bg-gray-900 text-white';
    default:
      return 'bg-gray-100 text-gray-600';
  }
};

/**
 * Get business status label
 */
export const getBusinessStatusLabel = (status: BusinessStatus): string => {
  switch (status) {
    case BusinessStatus.REQUESTED:
      return 'Requested';
    case BusinessStatus.VERIFICATION:
      return 'Verification';
    case BusinessStatus.APPROVED:
      return 'Approved';
    case BusinessStatus.REJECTED:
      return 'Rejected';
    case BusinessStatus.TERMINATED:
      return 'Terminated';
    default:
      return 'Unknown';
  }
};

// ============= POST TYPE HELPERS =============

/**
 * Convert PostType enum to URL parameter string format
 * @param postType - The PostType enum value
 * @returns URL parameter string (e.g., 'post', 'event', 'announcement')
 */
export const postTypeToParam = (postType: PostType): string => {
  return POST_TYPE_TO_PARAM_MAP[postType];
};

/**
 * Convert URL parameter string to PostType enum
 * @param param - The URL parameter string (null/undefined will default to POST)
 * @returns PostType enum value
 */
export const paramToPostType = (param: string | null | undefined): PostType => {
  if (!param) return PostType.POST;
  return PARAM_TO_POST_TYPE_MAP[param] || PostType.POST;
};

/**
 * Get translation key for PostType
 * Used with i18n t() function: t(getPostTypeTranslationKey(postType))
 * Maps to: 'nav.post', 'nav.event', 'nav.announcement'
 */
export const getPostTypeTranslationKey = (postType: PostType): string => {
  const translationKeyMap: Record<PostType, string> = {
    [PostType.POST]: 'nav.post',
    [PostType.EVENT]: 'nav.event',
    [PostType.ANNOUNCEMENT]: 'nav.announcement',
  };
  return translationKeyMap[postType];
};
