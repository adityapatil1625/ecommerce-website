import { BusinessCategory } from "@/types/enums";
import { z } from "zod";

// Constants
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
const ACCEPTED_IMAGE_TYPES = [
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
];

// Reusable Image Schema
const baseImagesSchema = z
  .custom<FileList>(
    (val) => val instanceof FileList,
    "Please upload a valid file list."
  )
  .refine((files) => files?.length <= 5, "Maximum 5 images allowed.")
  .refine(
    (files) =>
      Array.from(files ?? []).every(
        (file) => file.size <= MAX_FILE_SIZE
      ),
    "Each file size must be less than 5MB."
  )
  .refine(
    (files) =>
      Array.from(files ?? []).every((file) =>
        ACCEPTED_IMAGE_TYPES.includes(file.type)
      ),
    "Only .jpg, .jpeg, .png and .webp formats are accepted."
  );

// Base Schema Object (shared fields)
const baseProductSchema = z.object({
  businessId: z
    .string()
    .min(1, "Please select the business this product belongs to."),

  name: z
    .string()
    .min(3, "Product name must be at least 3 characters long.")
    .max(100, "Product name cannot exceed 100 characters.")
    .trim(),

  description: z
    .string()
    .min(10, "Description must be at least 10 characters long.")
    .max(1000, "Description cannot exceed 1000 characters.")
    .trim(),

  specification: z
    .array(
      z.object({
        key: z
          .string()
          .trim()
          .min(1, "Specification key cannot be empty."),
        value: z
          .string()
          .trim()
          .min(1, "Specification value cannot be empty."),
      })
    )
    .max(20, "You can add a maximum of 20 specifications.")
    .optional(),

  categories: z
    .array(z.enum(BusinessCategory), {
      message: "Invalid category.",
    })
    .length(1, "Please select only one category."),

  tags: z
    .array(
      z
        .string()
        .trim()
        .min(1, "Tag cannot be empty.")
        .max(25, "Tag cannot exceed 25 characters."),
      { message: "Invalid tags." }
    )
    .max(10, "Maximum 10 tags allowed.")
    .optional(),

  priceRange: z
    .object({
      min: z
        .number({ message: "Min price must be a valid number." })
        .min(0, "Minimum price cannot be negative."),

      max: z
        .number({ message: "Max price must be a valid number." })
        .min(0, "Maximum price cannot be negative.")
        .nullable()
        .optional()
        .or(z.nan()),
    })
    .refine((data) => !data.max || data.max >= data.min, {
      message: "Maximum price must be greater than or equal to minimum price.",
      path: ["max"],
    }),
});

// Single unified schema for both create and edit (images are optional)
export const productSchema = baseProductSchema.extend({
  images: baseImagesSchema.optional(),
});

// Export types
export type ProductFormData = z.infer<typeof productSchema>;
