import { z } from "zod";

export const registrationFormSchema = z.object({
  name: z
    .string()
    .min(3, "Full name must be at least 3 characters long")
    .max(25, "Name too long"),

  // Keeping HEAD version (Flexible email that allows empty strings)
  email: z.union([
    z.email({ message: 'Invalid email address' }),
    z.literal(''),
  ]),

  phoneNumber: z
    .string()
    .regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit phone number"),

  // We keep location instead of village
  location: z.string().min(1, 'Please select your village'),

  gender: z.string().min(1, 'Please select your gender'),
  
  // Your complex Age Validation is perfectly preserved here
  dateOfBirth: z
    .string()
    .optional()
    .refine(
      (date) => {
        // Allow empty/undefined dates (field is optional)
        if (!date || date.trim() === "") return true;
        
        const birthDate = new Date(date + "T00:00:00"); // Add time to avoid timezone issues
        const today = new Date();
        today.setHours(0, 0, 0, 0); // Reset time to midnight for accurate comparison
        
        // Check if date is valid
        if (isNaN(birthDate.getTime())) {
          return false;
        }
        
        // Check if birth date is in the future
        if (birthDate > today) {
          return false;
        }
        
        // Calculate exact age
        let age = today.getFullYear() - birthDate.getFullYear();
        const monthDiff = today.getMonth() - birthDate.getMonth();
        const dayDiff = today.getDate() - birthDate.getDate();
        
        // Adjust age if birthday hasn't occurred this year
        if (monthDiff < 0 || (monthDiff === 0 && dayDiff < 0)) {
          age--;
        }
        
        // Must be at least 16 years old
        return age >= 16;
      },
      {
        message: "You must be at least 16 years old to register",
      }
    ),
});

export type RegistrationFormValues = z.infer<typeof registrationFormSchema>;