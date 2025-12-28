import { z } from "zod";

export const registrationSchema = z.object({
  fullName: z.string().min(1, "Enter full name").max(25, "Name too long"),

  village: z.string().min(1, "Select village/enter location"),

  phoneNumber: z
    .string()
    .regex(/^[0-9]{10}$/, "Enter 10 digit phone number")
    .transform((s) => `+91${s}`),
});

export type RegistrationFormValues = z.infer<typeof registrationSchema>;
