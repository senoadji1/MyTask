import { z } from "zod";

const hexColorSchema = z
  .string()
  .trim()
  .regex(/^#[0-9A-Fa-f]{6}$/, "Warna harus berupa kode hex yang valid, contoh #6366F1")
  .transform((value) => value.toUpperCase());

const categoryNameSchema = z
  .string()
  .trim()
  .min(1, "Nama kategori wajib diisi")
  .max(50, "Nama kategori maksimal 50 karakter");

export const categoryIdParamSchema = z.object({
  id: z.uuid("Format ID kategori tidak valid"),
});

export const createCategorySchema = z.object({
  name: categoryNameSchema,
  color: hexColorSchema.default("#6366F1"),
});

export const updateCategorySchema = z
  .object({
    name: categoryNameSchema.optional(),
    color: hexColorSchema.optional(),
  })
  .refine(
    (data) => data.name !== undefined || data.color !== undefined,
    { message: "Minimal satu field (name atau color) harus diubah" },
  );

export type CategoryIdParam = z.infer<typeof categoryIdParamSchema>;
export type CreateCategoryInput = z.infer<typeof createCategorySchema>;
export type UpdateCategoryInput = z.infer<typeof updateCategorySchema>;
