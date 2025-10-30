import { z } from 'zod';

export const registrationFormSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  phoneNumber: z
    .string()
    .regex(/^\d{10}$/, 'A valid 10-digit phone number is required'),
  email: z.union([
    z.email({ message: 'Invalid email address' }),
    z.literal(''),
  ]),
  location: z.string().min(1, 'Please select your village'),
  gender: z.string().min(1, 'Please select your gender'),
  dateOfBirth: z.string().optional(),
  emailNotifications: z.boolean(),
});

export type RegistrationFormData = z.infer<typeof registrationFormSchema>;
