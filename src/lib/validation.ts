import { z } from "zod";

export const passwordSchema = z
  .string()
  .min(8, "Use at least 8 characters.")
  .max(72, "Use at most 72 characters.")
  .regex(/[a-z]/, "Include a lowercase letter.")
  .regex(/[A-Z]/, "Include an uppercase letter.")
  .regex(/[0-9]/, "Include a number.");

export const emailSchema = z.string().trim().toLowerCase().pipe(z.email("Enter a valid email address.")).refine((v) => v.length <= 254, "Email is too long.");

export const mobileSchema = z.string().trim().regex(/^\+?[0-9 ]{10,16}$/, "Enter a valid mobile number (10–15 digits).");

const optionalUrl = z
  .string()
  .trim()
  .max(300)
  .refine((v) => v === "" || /^https:\/\/([a-z]+\.)?linkedin\.com\//i.test(v), "Use a full LinkedIn URL starting with https://linkedin.com/")
  .optional()
  .default("");

export const personSchema = z.object({
  full_name: z.string().trim().min(3, "Enter the full name.").max(100),
  mobile: mobileSchema,
  college: z.string().trim().min(2, "Enter the college / university.").max(150),
  department: z.string().trim().min(2, "Enter the department.").max(100),
  academic_year: z.string().trim().min(2, "Select the academic year.").max(40),
  linkedin_url: optionalUrl,
});

export const leaderSchema = personSchema.extend({
  enrollment_no: z.string().trim().min(3, "Enter your enrollment / PRN number.").max(40),
  personal_email: z.union([z.literal(""), emailSchema]).optional().default(""),
});

export const memberSchema = personSchema.extend({
  email: emailSchema,
  student_id: z.string().trim().min(3, "Enter the student ID / enrollment number.").max(40),
});

export const teamSchema = z.object({
  name: z.string().trim().min(3, "Team name must be at least 3 characters.").max(60, "Team name must be at most 60 characters."),
  category_id: z.string().trim().optional().default(""),
  college: z.string().trim().min(2, "Enter the college / university.").max(150),
  department: z.string().trim().min(2, "Enter the department.").max(100),
  academic_year: z.string().trim().min(2, "Select the academic year.").max(40),
  description: z.string().trim().max(600, "Keep the description under 600 characters.").optional().default(""),
});

export function firstIssue(error: z.ZodError): string {
  return error.issues[0]?.message ?? "Please check the form.";
}

export function fieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".");
    if (!out[key]) out[key] = issue.message;
  }
  return out;
}
