import { z } from "zod";

// helper: must be at least `minAge` years old
const dateAtLeastYearsOld = (minAge: number) => {
  return z.string().refine((val) => {
    if (!val) return false;
    const then = new Date(val);
    if (Number.isNaN(then.getTime())) return false;
    const today = new Date();
    const ageDate = new Date(then);
    ageDate.setFullYear(ageDate.getFullYear() + minAge);
    return ageDate <= today;
  }, { message: `You must be at least ${minAge} years old` });
};

export const registrationSchema = z.object({
  fullName: z.string().min(2, "Enter full name").max(25, "Name too long"),

  gender: z
    .enum(["male", "female", "other"])
    .refine((v) => ["male", "female", "other"].includes(v), {
      message: "Select gender",
    }),

  dateOfBirth: dateAtLeastYearsOld(16),

  village: z.string().min(2, "Select village/enter location"),

  phoneNumber: z
    .string()
    .regex(/^[0-9]{10}$/, "Enter 10 digit phone number")
    .transform((s) => `+91${s}`),
});

export type RegistrationFormValues = z.infer<typeof registrationSchema>;
