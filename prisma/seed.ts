import { PrismaClient, TaskLogAction, TaskPriority, TaskStatus } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

interface SeedCategory {
  name: string;
  color: string;
}

interface SeedTask {
  title: string;
  description: string;
  categoryName: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  daysFromNow: number | null;
}

interface SeedUserPlan {
  name: string;
  email: string;
  categories: SeedCategory[];
  tasks: SeedTask[];
}

const SEED_USERS: SeedUserPlan[] = [
  {
    name: "Demo User",
    email: "demo@example.com",
    categories: [
      { name: "Work", color: "#6366F1" },
      { name: "Personal", color: "#10B981" },
      { name: "Learning", color: "#F59E0B" },
      { name: "Health", color: "#EF4444" },
    ],
    tasks: [
      {
        title: "Setup project repository and database",
        description: "Initialize Next.js, Prisma schema, migrations, and seed data.",
        categoryName: "Work",
        status: TaskStatus.DONE,
        priority: TaskPriority.HIGH,
        daysFromNow: -3,
      },
      {
        title: "Design authentication flow",
        description: "Plan JWT access/refresh token rotation and HttpOnly cookie handling.",
        categoryName: "Work",
        status: TaskStatus.IN_PROGRESS,
        priority: TaskPriority.HIGH,
        daysFromNow: 1,
      },
      {
        title: "Draft REST API error contract",
        description: "Standardize validation errors and HTTP status mappings.",
        categoryName: "Work",
        status: TaskStatus.DONE,
        priority: TaskPriority.MEDIUM,
        daysFromNow: -1,
      },
      {
        title: "Implement category CRUD service",
        description: "Handle duplicate category name errors cleanly per user.",
        categoryName: "Work",
        status: TaskStatus.TODO,
        priority: TaskPriority.HIGH,
        daysFromNow: 3,
      },
      {
        title: "Read PostgreSQL indexing guide",
        description: "Review composite B-tree indexes for filtered task queries.",
        categoryName: "Learning",
        status: TaskStatus.TODO,
        priority: TaskPriority.MEDIUM,
        daysFromNow: 5,
      },
      {
        title: "Practice Zod schema refinements",
        description: "Cover cross-field validation and clean error flattening.",
        categoryName: "Learning",
        status: TaskStatus.IN_PROGRESS,
        priority: TaskPriority.MEDIUM,
        daysFromNow: 2,
      },
      {
        title: "Review OWASP Top 10 checklist",
        description: "Audit auth, IDOR protection, and input sanitization patterns.",
        categoryName: "Learning",
        status: TaskStatus.DONE,
        priority: TaskPriority.HIGH,
        daysFromNow: -2,
      },
      {
        title: "Morning run 5km",
        description: "Keep a steady pace around the neighborhood park.",
        categoryName: "Health",
        status: TaskStatus.TODO,
        priority: TaskPriority.LOW,
        daysFromNow: 1,
      },
      {
        title: "Schedule annual dental checkup",
        description: "Book a morning appointment next week.",
        categoryName: "Health",
        status: TaskStatus.TODO,
        priority: TaskPriority.LOW,
        daysFromNow: 7,
      },
      {
        title: "Buy weekly groceries",
        description: "Vegetables, eggs, oats, coffee beans, and fruit.",
        categoryName: "Personal",
        status: TaskStatus.IN_PROGRESS,
        priority: TaskPriority.MEDIUM,
        daysFromNow: 0,
      },
      {
        title: "Renew internet subscription",
        description: "Compare monthly plans before billing cycle resets.",
        categoryName: "Personal",
        status: TaskStatus.TODO,
        priority: TaskPriority.MEDIUM,
        daysFromNow: 4,
      },
      {
        title: "Organize weekly notes",
        description: "Uncategorized task to verify nullable category relation.",
        categoryName: null,
        status: TaskStatus.TODO,
        priority: TaskPriority.LOW,
        daysFromNow: null,
      },
    ],
  },
  {
    name: "Other User",
    email: "other@example.com",
    categories: [
      { name: "Work", color: "#0EA5E9" },
      { name: "Finance", color: "#8B5CF6" },
    ],
    tasks: [
      {
        title: "Prepare monthly budget review",
        description: "Summarize recurring expenses and savings target.",
        categoryName: "Finance",
        status: TaskStatus.IN_PROGRESS,
        priority: TaskPriority.HIGH,
        daysFromNow: 2,
      },
      {
        title: "Submit Q4 project report",
        description: "Share milestone summary with the team lead.",
        categoryName: "Work",
        status: TaskStatus.DONE,
        priority: TaskPriority.MEDIUM,
        daysFromNow: -1,
      },
      {
        title: "Archive old receipts",
        description: "Uncategorized cleanup task for year-end filing.",
        categoryName: null,
        status: TaskStatus.TODO,
        priority: TaskPriority.LOW,
        daysFromNow: null,
      },
    ],
  },
];

function getRelativeDate(daysFromNow: number | null): Date | null {
  if (daysFromNow === null) return null;
  const date = new Date();
  date.setUTCHours(9, 0, 0, 0);
  date.setUTCDate(date.getUTCDate() + daysFromNow);
  return date;
}

async function seedUser(plan: SeedUserPlan, passwordHash: string): Promise<number> {
  const user = await prisma.user.upsert({
    where: { email: plan.email },
    update: {},
    create: {
      name: plan.name,
      email: plan.email,
      passwordHash,
    },
  });

  const categoryIds = new Map<string, string>();
  for (const cat of plan.categories) {
    const saved = await prisma.category.upsert({
      where: { userId_name: { userId: user.id, name: cat.name } },
      update: { color: cat.color },
      create: { userId: user.id, name: cat.name, color: cat.color },
    });
    categoryIds.set(cat.name, saved.id);
  }

  let createdTasks = 0;
  for (const item of plan.tasks) {
    const existing = await prisma.task.findFirst({
      where: { userId: user.id, title: item.title },
      select: { id: true },
    });
    if (existing) continue;

    const categoryId = item.categoryName ? (categoryIds.get(item.categoryName) ?? null) : null;

    await prisma.$transaction(async (tx) => {
      const task = await tx.task.create({
        data: {
          userId: user.id,
          categoryId,
          title: item.title,
          description: item.description,
          status: item.status,
          priority: item.priority,
          dueDate: getRelativeDate(item.daysFromNow),
        },
      });

      await tx.taskLog.create({
        data: {
          taskId: task.id,
          userId: user.id,
          action: TaskLogAction.CREATED,
          fromStatus: null,
          toStatus: TaskStatus.TODO,
        },
      });

      if (item.status !== TaskStatus.TODO) {
        await tx.taskLog.create({
          data: {
            taskId: task.id,
            userId: user.id,
            action: TaskLogAction.STATUS_CHANGED,
            fromStatus: TaskStatus.TODO,
            toStatus: item.status,
          },
        });
      }
    });

    createdTasks += 1;
  }

  return createdTasks;
}

async function main() {
  const rawPassword = process.env.SEED_DEMO_PASSWORD;
  if (process.env.NODE_ENV === "production" && !rawPassword) {
    throw new Error("SEED_DEMO_PASSWORD must be set when running seed in production.");
  }

  const passwordHash = await bcrypt.hash(rawPassword ?? "Demo1234!", 12);

  let createdTasks = 0;
  for (const plan of SEED_USERS) {
    createdTasks += await seedUser(plan, passwordHash);
  }

  const users = await prisma.user.count();
  const categories = await prisma.category.count();
  const tasks = await prisma.task.count();
  const taskLogs = await prisma.taskLog.count();

  console.log(
    JSON.stringify({
      createdTasks,
      totals: { users, categories, tasks, task_logs: taskLogs },
    })
  );
}

main()
  .catch((error) => {
    console.error("Seed failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
