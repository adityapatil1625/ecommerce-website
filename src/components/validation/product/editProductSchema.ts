import { BusinessCategory } from "@/types/enums";
import { z } from "zod";

// --- Constants (same as before) ---
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
const ACCEPTED_IMAGE_TYPES = [
      "image/jpeg",
      "image/jpg",
      "image/png",
      "image/webp",
];

// --- Reusable Image Schema ---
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

// --- Base Schema Object ---
export const productSchema = z.object({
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
            .array(z.string().trim().min(1, "Tag cannot be empty."), {
                  message: "Invalid tags.",
            })
            .max(10, "Maximum 10 tags allowed.")
            .optional(), // Tags are optional

      priceRange: z
            .object({
                  min: z
                        .number({
                              message: "Min price must be a valid number.",
                        })
                        .min(0, "Minimum price cannot be negative."),
                  max: z
                        .number({
                              message: "Max price must be a valid number.",
                        })
                        .min(0, "Maximum price cannot be negative.")
                        .optional()
                        .nullable(), // Max price is optional
            })
            .refine((data) => !data.max || data.max >= data.min, {
                  message: "Maximum price must be greater than or equal to minimum price.",
                  path: ["max"],
            }),

      // ✅ ADDED THESE
      isAvailable: z.boolean(),
      isEnabled: z.boolean(),

      // For CREATE, images are required
      images: baseImagesSchema.refine(
            (files) => files?.length > 0,
            "At least one image is required."
      ),
});

export type ProductFormData = z.infer<typeof productSchema>;

// --- Schema for EDITING (Images are optional) ---
export const editProductSchema = productSchema.extend({
      images: baseImagesSchema.optional(), // Uploading NEW images is optional
});

export type EditProductFormData = z.infer<typeof editProductSchema>;
