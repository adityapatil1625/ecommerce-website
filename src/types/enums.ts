/**
 * Centralized Enums for Humnabad Application
 * All predefined string values should use these enums for type safety
 */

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
 * MANAGER: Limited admin portal access + public site
 * - Can manage their own business content
 * - Can view limited analytics for their listings
 * - Can respond to inquiries on their products/services
 * - Cannot manage other users or system settings
 *
 * USER: Public site access only
 * - Can create posts and listings (subject to approval)
 * - Can interact with community content
 * - No admin portal access
 */
export enum UserRole {
  ADMIN = 'admin',
  MANAGER = 'manager',
  USER = 'user',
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
 * Post Type - Content categorization
 */
export enum PostType {
  POST = 'post',
  EVENT = 'event',
  ANNOUNCEMENT = 'announcement',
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

// ============= HELPER FUNCTIONS =============

/**
 * Check if user has admin portal access
 */
export const hasAdminAccess = (role: UserRole): boolean => {
  return role === UserRole.ADMIN || role === UserRole.MANAGER;
};

/**
 * Check if user has full admin privileges
 */
export const isFullAdmin = (role: UserRole): boolean => {
  return role === UserRole.ADMIN;
};

/**
 * Get permissions for a role
 */
export const getRolePermissions = (role: UserRole): Permission[] => {
  switch (role) {
    case UserRole.ADMIN:
      // Admins have all permissions
      return Object.values(Permission);

    case UserRole.MANAGER:
      // Managers have limited permissions
      return [
        Permission.VIEW_ALL_LISTINGS,
        Permission.MANAGE_OWN_LISTINGS,
        Permission.VIEW_OWN_ANALYTICS,
        Permission.APPROVE_LISTINGS, // Can approve their own category listings
      ];

    case UserRole.USER:
      // Regular users have no admin permissions
      return [];

    default:
      return [];
  }
};

/**
 * Check if role has specific permission
 */
export const hasPermission = (role: UserRole, permission: Permission): boolean => {
  const permissions = getRolePermissions(role);
  return permissions.includes(permission);
};

/**
 * Get user-friendly role label
 */
export const getRoleLabel = (role: UserRole): string => {
  switch (role) {
    case UserRole.ADMIN:
      return 'Administrator';
    case UserRole.MANAGER:
      return 'Business Manager';
    case UserRole.USER:
      return 'Community Member';
    default:
      return 'Unknown';
  }
};

/**
 * Get role badge color classes
 */
export const getRoleBadgeColor = (role: UserRole): string => {
  switch (role) {
    case UserRole.ADMIN:
      return 'bg-gradient-to-r from-red-500 to-pink-500 text-white';
    case UserRole.MANAGER:
      return 'bg-gradient-to-r from-blue-500 to-indigo-500 text-white';
    case UserRole.USER:
      return 'bg-gray-100 text-gray-700';
    default:
      return 'bg-gray-100 text-gray-600';
  }
};
