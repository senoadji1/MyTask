import { z } from "zod";

const DATE_ONLY_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/;
const ISO_DATETIME_REGEX =
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d{1,9})?)?(Z|[+-]\d{2}:\d{2})$/;

function parseValidDate(value: string): Date | null {
  const trimmed = value.trim();
  const dateOnlyMatch = DATE_ONLY_REGEX.exec(trimmed);

  if (dateOnlyMatch) {
    const year = Number(dateOnlyMatch[1]);
    const month = Number(dateOnlyMatch[2]);
    const day = Number(dateOnlyMatch[3]);
    const date = new Date(Date.UTC(year, month - 1, day));

    if (
      Number.isNaN(date.getTime()) ||
      date.getUTCFullYear() !== year ||
      date.getUTCMonth() !== month - 1 ||
      date.getUTCDate() !== day
    ) {
      return null;
    }

    return date;
  }

  if (!ISO_DATETIME_REGEX.test(trimmed)) {
    return null;
  }

  const date = new Date(trimmed);
  return Number.isNaN(date.getTime()) ? null : date;
}

export const taskIdParamSchema = z.object({
  id: z.uuid("ID tugas tidak valid"),
});

export const taskStatusSchema = z.enum(["TODO", "IN_PROGRESS", "DONE"]);

export const taskPrioritySchema = z.enum(["LOW", "MEDIUM", "HIGH"]);

export const dueDateInputSchema = z
  .string()
  .trim()
  .transform((value, ctx) => {
    const date = parseValidDate(value);
    if (!date) {
      ctx.addIssue({
        code: "custom",
        message: "Format tanggal jatuh tempo tidak valid (gunakan ISO 8601 atau YYYY-MM-DD)",
      });
      return z.NEVER;
    }
    return date;
  })
  .nullable()
  .optional();

export const createTaskSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "Judul tugas wajib diisi")
    .max(150, "Judul tugas maksimal 150 karakter"),
  description: z
    .string()
    .trim()
    .max(5000, "Deskripsi maksimal 5000 karakter")
    .transform((value) => (value === "" ? null : value))
    .nullable()
    .optional(),
  status: taskStatusSchema.optional(),
  priority: taskPrioritySchema.optional(),
  dueDate: dueDateInputSchema,
  categoryId: z.uuid("ID kategori tidak valid").nullable().optional(),
});

export const updateTaskSchema = createTaskSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: "Minimal satu field harus diisi untuk pembaruan",
  });

export const taskQuerySchema = z.object({
  status: taskStatusSchema.optional(),
  priority: taskPrioritySchema.optional(),
  categoryId: z
    .union([z.literal("uncategorized"), z.uuid("ID kategori tidak valid")])
    .optional(),
  search: z.string().trim().max(150).optional(),
  sortBy: z.enum(["dueDate", "priority", "createdAt"]).default("createdAt"),
  order: z.enum(["asc", "desc"]).default("desc"),
  page: z.coerce.number().int().min(1, "Halaman minimal 1").default(1),
  limit: z.coerce
    .number()
    .int()
    .min(1, "Limit minimal 1")
    .max(50, "Limit maksimal 50")
    .default(10),
});

export function parseTaskQuery(searchParams: URLSearchParams): TaskQueryInput {
  const raw: Record<string, string> = {};

  for (const [key, value] of searchParams.entries()) {
    if (value.trim() !== "") {
      raw[key] = value;
    }
  }

  return taskQuerySchema.parse(raw);
}

export type TaskIdParam = z.infer<typeof taskIdParamSchema>;
export type CreateTaskInput = z.infer<typeof createTaskSchema>;
export type UpdateTaskInput = z.infer<typeof updateTaskSchema>;
export type TaskQueryInput = z.infer<typeof taskQuerySchema>;
