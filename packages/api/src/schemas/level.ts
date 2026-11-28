import z from "zod";

export const levelInputSchema = z.object({
  name: z.string().trim().min(1).max(50),
  // Courses that offer this level. Empty means no course lists it yet.
  courseIds: z.array(z.number().int().positive()).max(200),
});

export type LevelInput = z.infer<typeof levelInputSchema>;
