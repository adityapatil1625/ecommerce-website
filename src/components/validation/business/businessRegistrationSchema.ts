// src/validation/businessRegistrationSchema.ts

import { z } from "zod";
import { BusinessCategory } from "@/types/enums"; // Make sure this path is correct

const MAX_FILE_SIZE = 4 * 1024 * 1024; // 4MB
const VALID_FILE_TYPES = [
  "image/jpeg",
  "image/jpg",
  "image/png",
  "application/pdf",
];

// Reusable file schema - required version
const fileSchemaRequired = z
  .instanceof(File, { message: "File is required" })
  .refine(
    (file) => file.size <= MAX_FILE_SIZE,
    "File size must be less than 4MB"
  )
  .refine(
    (file) => VALID_FILE_TYPES.includes(file.type),
    "Only JPG, PNG, and PDF files are allowed"
  );

// Reusable file schema - optional version (for edit mode)
const fileSchemaOptional = z
  .instanceof(File, { message: "File must be a valid file" })
  .refine(
    (file) => file.size <= MAX_FILE_SIZE,
    "File size must be less than 4MB"
  )
  .refine(
    (file) => VALID_FILE_TYPES.includes(file.type),
    "Only JPG, PNG, and PDF files are allowed"
  )
  .nullable()
  .optional();

// Base schema shared between create and edit modes
const baseSchema = {
  // Step 1
  businessName: z.string().min(1, "Business name is required"),
  address: z.object({
    street: z.string().min(1, "Street address is required"),
    area: z.string().optional(),
    town: z.string(),
    city: z.string(),
    state: z.string(),
    pincode: z.string().regex(/^[1-9][0-9]{5}$/, "Pincode must be 6 digits"),
  }),
  contactPhone: z
    .string()
    .regex(/^[6-9][0-9]{9}$/, "Invalid phone: Must be 10 digits"),
  contactWhatsApp: z
    .string()
    .regex(/^[6-9][0-9]{9}$/, "Invalid WhatsApp: Must be 10 digits")
    .optional()
    .or(z.literal("")),

  // Step 2
  categories: z
    .array(z.enum(BusinessCategory))
    .min(1, "Select at least one category")
    .max(10, "Maximum 10 categories allowed"),

  // Step 3
  gstNumber: z
    .string()
    .optional()
    .or(z.literal("")) // Allow empty string
    .refine(
      (val) =>
        !val ||
        /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/.test(val),
      "Invalid GSTIN format (e.g., 22AAAAA0000A1Z5)"
    ),
  gstDocument: fileSchemaOptional,
  registrationDocument: fileSchemaOptional,
};

// Schema for creating new business - Aadhar fields are required
export const businessRegistrationSchema = z.object({
  ...baseSchema,
  // Step 4 - Required for new registration
  aadharNumber: z
    .string()
    .regex(/^[0-9]{12}$/, "Aadhar number must be exactly 12 digits"),
  aadharName: z
    .string()
    .min(1, "Name on Aadhar is required")
    .regex(/^[a-zA-Z\s.]+$/, "Name can only contain letters, spaces, and dots"),
  aadharAddress: z.string().optional(),
  aadharDocument: fileSchemaRequired,
});

// Schema for editing business - Aadhar number required, document optional
export const businessEditSchema = z.object({
  ...baseSchema,
  // Step 4 - Number required, document optional (uses existing if not provided)
  aadharNumber: z
    .string()
    .regex(/^[0-9]{12}$/, "Aadhar number must be exactly 12 digits"),
  aadharName: z
    .string()
    .min(1, "Name on Aadhar is required")
    .regex(/^[a-zA-Z\s.]+$/, "Name can only contain letters, spaces, and dots"),
  aadharAddress: z.string().optional(),
  aadharDocument: fileSchemaOptional,
});

// Export the inferred TypeScript types
export type BusinessFormData = z.infer<typeof businessRegistrationSchema>;
export type BusinessEditFormData = z.infer<typeof businessEditSchema>;

// Union type for form data that works in both modes
export type BusinessFormDataUnion = BusinessFormData | BusinessEditFormData;
