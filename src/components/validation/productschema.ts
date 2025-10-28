import { z } from 'zod';
import { BusinessCategory, PricingType } from '@/types/enums';

// Constants
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
const ACCEPTED_IMAGE_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];

export const productSchema = z
  .object({
    businessId: z
      .string()
      .min(1, 'Please select the business this product belongs to.'),

    name: z
      .string()
      .min(3, 'Product name must be at least 3 characters long.')
      .max(100, 'Product name cannot exceed 100 characters.')
      .trim(),

    description: z
      .string()
      .min(10, 'Description must be at least 10 characters long.')
      .max(1000, 'Description cannot exceed 1000 characters.')
      .trim(),

    category: z.nativeEnum(BusinessCategory, {
      message: 'Please select a valid product category.',
    }),

    pricingType: z.nativeEnum(PricingType, {
      message: 'Please select a valid pricing type.',
    }),

    // ✅ FIX: Removed z.preprocess. We will let react-hook-form handle conversion.
    price: z
      .number({ message: 'Price must be a valid number.' })
      .positive('Price must be greater than zero.')
      .optional(),

    // ✅ FIX: Removed z.preprocess.
    stock: z
      .number({ message: 'Stock must be a valid number.' })
      .int('Stock must be a whole number.')
      .min(0, 'Stock cannot be negative.')
      .optional(),

    images: z
      .instanceof(FileList)
      .refine((files) => files?.length > 0, 'At least one image is required.')
      .refine((files) => files?.length <= 5, 'Maximum 5 images allowed.')
      .refine(
        (files) =>
          Array.from(files).every((file) => file.size <= MAX_FILE_SIZE),
        'Each file size must be less than 5MB.'
      )
      .refine(
        (files) =>
          Array.from(files).every((file) =>
            ACCEPTED_IMAGE_TYPES.includes(file.type)
          ),
        'Only .jpg, .jpeg, .png and .webp formats are accepted.'
      ),
  })
  .refine(
    (data) =>
      data.pricingType === PricingType.CONTACT_FOR_PRICE ||
      // This logic still works perfectly
      (data.price !== undefined && data.price > 0),
    {
      message:
        'A positive price is required unless "Contact for Price" is selected.',
      path: ['price'],
    }
  );

// This type is now { ..., price?: number, stock?: number }
// which matches both the input and output, fixing the error.
export type ProductFormData = z.infer<typeof productSchema>;