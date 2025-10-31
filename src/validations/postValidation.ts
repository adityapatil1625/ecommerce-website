import { z } from 'zod';
import type { PostType } from '@/types/post';

// Base schema for all post types
const basePostSchema = z.object({
  content: z.string().min(1, 'Content is required').max(2000, 'Content must be 2000 characters or less'),
  location: z.string().min(1, 'Location is required'),
  tags: z.array(z.string()).optional(),
});

// Post schema (no title required)
export const postSchema = basePostSchema;

// Event schema (requires title and event details)
export const eventSchema = basePostSchema.extend({
  title: z.string().min(1, 'Event title is required').max(100, 'Title must be 100 characters or less'),
  eventStartDateTime: z.string().min(1, 'Event start date/time is required'),
  eventEndDateTime: z.string().min(1, 'Event end date/time is required'),
  eventVenue: z.string().min(1, 'Event venue is required'),
}).omit({ location: true }); // Events don't require location

// Announcement schema (requires title)
export const announcementSchema = basePostSchema.extend({
  title: z.string().min(1, 'Announcement title is required').max(100, 'Title must be 100 characters or less'),
});

// Get schema based on post type
export const getPostSchema = (postType: PostType) => {
  switch (postType) {
    case 'event':
      return eventSchema;
    case 'announcement':
      return announcementSchema;
    case 'post':
    default:
      return postSchema;
  }
};

// Type inference
export type PostFormData = z.infer<typeof postSchema>;
export type EventFormData = z.infer<typeof eventSchema>;
export type AnnouncementFormData = z.infer<typeof announcementSchema>;
