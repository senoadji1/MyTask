import crypto from "node:crypto";
import { afterAll, describe, expect, it } from "vitest";
import { POST as loginHandler } from "@/app/api/auth/login/route";
import { GET as meHandler } from "@/app/api/auth/me/route";
import { POST as registerHandler } from "@/app/api/auth/register/route";
import { POST as createCategoryHandler } from "@/app/api/categories/route";
import { GET as getTaskLogsHandler } from "@/app/api/tasks/[id]/logs/route";
import {
  DELETE as deleteTaskHandler,
  GET as getTaskHandler,
  PATCH as patchTaskHandler,
} from "@/app/api/tasks/[id]/route";
import {
  GET as listTasksHandler,
  POST as createTaskHandler,
} from "@/app/api/tasks/route";
import { prisma } from "@/lib/prisma";
import type { ApiErrorResponse, ApiSuccessResponse } from "@/types/api";
import {
  extractCookieHeader,
  getSetCookies,
  makeRequest,
  nextTestIp,
  paramContext,
  uniqueEmail,
} from "./helpers";

interface UserPayload {
  id: string;
  name: string;
  email: string;
}

interface TaskLogPayload {
  id: string;
  taskId: string;
  userId: string;
  action: "CREATED" | "STATUS_CHANGED";
  fromStatus: "TODO" | "IN_PROGRESS" | "DONE" | null;
  toStatus: "TODO" | "IN_PROGRESS" | "DONE";
  createdAt: string;
}

interface TaskPayload {
  id: string;
  userId: string;
  categoryId: string | null;
  title: string;
  description: string | null;
  status: "TODO" | "IN_PROGRESS" | "DONE";
  priority: "LOW" | "MEDIUM" | "HIGH";
  dueDate: string | null;
  category: { id: string; name: string; color: string } | null;
  logs?: TaskLogPayload[];
}

const TEST_PASSWORD = "Password123!";
const createdUserIds: string[] = [];

let userA: { id: string; email: string; cookie: string };
let trackedTaskId = "";
let userACategoryId = "";

async function createAndAuthenticateUser(prefix: string) {
  const email = uniqueEmail(prefix);
  const ip = nextTestIp();

  const registerRes = await registerHandler(
    makeRequest("/api/auth/register", {
      method: "POST",
      body: { name: `User ${prefix}`, email, password: TEST_PASSWORD },
      ip,
    }),
  );
  expect(registerRes.status).toBe(201);
  const registerJson = (await registerRes.json()) as ApiSuccessResponse<UserPayload>;
  createdUserIds.push(registerJson.data.id);

  const loginRes = await loginHandler(
    makeRequest("/api/auth/login", {
      method: "POST",
      body: { email, password: TEST_PASSWORD },
      ip,
    }),
  );
  expect(loginRes.status).toBe(200);

  return {
    id: registerJson.data.id,
    email,
    cookie: extractCookieHeader(loginRes),
    loginRes,
    registerJson,
  };
}

describe("Backend Tasks API Integration Tests", () => {
  afterAll(async () => {
    try {
      if (createdUserIds.length > 0) {
        await prisma.user.deleteMany({
          where: { id: { in: createdUserIds } },
        });
      }
    } finally {
      await prisma.$disconnect();
    }
  });

  it("1. Auth Flow: register, login HttpOnly cookies, dan proteksi /api/auth/me", async () => {
    const email = uniqueEmail("user-a");
    const ip = nextTestIp();

    const registerRes = await registerHandler(
      makeRequest("/api/auth/register", {
        method: "POST",
        body: { name: "User A", email, password: TEST_PASSWORD },
        ip,
      }),
    );
    expect(registerRes.status).toBe(201);
    const registerJson =
      (await registerRes.json()) as ApiSuccessResponse<UserPayload>;
    expect(registerJson.success).toBe(true);
    expect(registerJson.data.email).toBe(email);
    expect("passwordHash" in registerJson.data).toBe(false);
    createdUserIds.push(registerJson.data.id);

    const loginRes = await loginHandler(
      makeRequest("/api/auth/login", {
        method: "POST",
        body: { email, password: TEST_PASSWORD },
        ip,
      }),
    );
    expect(loginRes.status).toBe(200);
    const setCookies = getSetCookies(loginRes);
    const accessCookie = setCookies.find((c) => c.startsWith("access_token="));
    const refreshCookie = setCookies.find((c) => c.startsWith("refresh_token="));
    expect(accessCookie).toMatch(/HttpOnly/i);
    expect(refreshCookie).toMatch(/HttpOnly/i);

    const cookie = extractCookieHeader(loginRes);
    userA = { id: registerJson.data.id, email, cookie };

    const meUnauthRes = await meHandler(makeRequest("/api/auth/me"));
    expect(meUnauthRes.status).toBe(401);
    const meUnauthJson = (await meUnauthRes.json()) as ApiErrorResponse;
    expect(meUnauthJson.error.code).toBe("UNAUTHORIZED");

    const meAuthRes = await meHandler(makeRequest("/api/auth/me", { cookie }));
    expect(meAuthRes.status).toBe(200);
    const meAuthJson = (await meAuthRes.json()) as ApiSuccessResponse<UserPayload>;
    expect(meAuthJson.data.id).toBe(userA.id);
    expect("passwordHash" in meAuthJson.data).toBe(false);
  });

  it("2. Create Task + Atomic Activity Log (CREATED) & validasi payload gagal", async () => {
    const invalidRes = await createTaskHandler(
      makeRequest("/api/tasks", {
        method: "POST",
        cookie: userA.cookie,
        body: { title: "   " },
      }),
    );
    expect(invalidRes.status).toBe(400);
    const invalidJson = (await invalidRes.json()) as ApiErrorResponse;
    expect(invalidJson.success).toBe(false);
    expect(invalidJson.error.code).toBe("VALIDATION_ERROR");
    expect(invalidJson.error.fields?.title?.length).toBeGreaterThan(0);

    const createRes = await createTaskHandler(
      makeRequest("/api/tasks", {
        method: "POST",
        cookie: userA.cookie,
        body: {
          title: "Tugas Integrasi Utama",
          description: "   ",
        },
      }),
    );
    expect(createRes.status).toBe(201);
    const createJson = (await createRes.json()) as ApiSuccessResponse<TaskPayload>;
    expect(createJson.data.title).toBe("Tugas Integrasi Utama");
    expect(createJson.data.description).toBeNull();
    expect(createJson.data.status).toBe("TODO");
    expect(createJson.data.priority).toBe("MEDIUM");
    trackedTaskId = createJson.data.id;

    const detailRes = await getTaskHandler(
      makeRequest(`/api/tasks/${trackedTaskId}`, { cookie: userA.cookie }),
      paramContext(trackedTaskId),
    );
    expect(detailRes.status).toBe(200);
    const detailJson = (await detailRes.json()) as ApiSuccessResponse<TaskPayload>;
    expect(detailJson.data.logs).toHaveLength(1);
    expect(detailJson.data.logs?.[0]).toMatchObject({
      action: "CREATED",
      fromStatus: null,
      toStatus: "TODO",
    });
  });

  it("3. Update Task + Auto Activity Log (STATUS_CHANGED) & guard non-status", async () => {
    const emptyPatchRes = await patchTaskHandler(
      makeRequest(`/api/tasks/${trackedTaskId}`, {
        method: "PATCH",
        cookie: userA.cookie,
        body: {},
      }),
      paramContext(trackedTaskId),
    );
    expect(emptyPatchRes.status).toBe(400);

    const nonStatusRes = await patchTaskHandler(
      makeRequest(`/api/tasks/${trackedTaskId}`, {
        method: "PATCH",
        cookie: userA.cookie,
        body: { title: "Tugas Integrasi Diubah", priority: "HIGH" },
      }),
      paramContext(trackedTaskId),
    );
    expect(nonStatusRes.status).toBe(200);

    const sameStatusRes = await patchTaskHandler(
      makeRequest(`/api/tasks/${trackedTaskId}`, {
        method: "PATCH",
        cookie: userA.cookie,
        body: { status: "TODO" },
      }),
      paramContext(trackedTaskId),
    );
    expect(sameStatusRes.status).toBe(200);

    const logsAfterNoOpRes = await getTaskLogsHandler(
      makeRequest(`/api/tasks/${trackedTaskId}/logs`, { cookie: userA.cookie }),
      paramContext(trackedTaskId),
    );
    const logsAfterNoOpJson =
      (await logsAfterNoOpRes.json()) as ApiSuccessResponse<TaskLogPayload[]>;
    expect(logsAfterNoOpJson.data).toHaveLength(1);

    const toInProgressRes = await patchTaskHandler(
      makeRequest(`/api/tasks/${trackedTaskId}`, {
        method: "PATCH",
        cookie: userA.cookie,
        body: { status: "IN_PROGRESS" },
      }),
      paramContext(trackedTaskId),
    );
    expect(toInProgressRes.status).toBe(200);

    const toDoneRes = await patchTaskHandler(
      makeRequest(`/api/tasks/${trackedTaskId}`, {
        method: "PATCH",
        cookie: userA.cookie,
        body: { status: "DONE" },
      }),
      paramContext(trackedTaskId),
    );
    expect(toDoneRes.status).toBe(200);

    const logsRes = await getTaskLogsHandler(
      makeRequest(`/api/tasks/${trackedTaskId}/logs`, { cookie: userA.cookie }),
      paramContext(trackedTaskId),
    );
    expect(logsRes.status).toBe(200);
    const logsJson =
      (await logsRes.json()) as ApiSuccessResponse<TaskLogPayload[]>;
    expect(logsJson.data).toHaveLength(3);
    expect(logsJson.data[0]).toMatchObject({
      action: "STATUS_CHANGED",
      fromStatus: "IN_PROGRESS",
      toStatus: "DONE",
    });
    expect(logsJson.data[1]).toMatchObject({
      action: "STATUS_CHANGED",
      fromStatus: "TODO",
      toStatus: "IN_PROGRESS",
    });
    expect(logsJson.data[2]).toMatchObject({
      action: "CREATED",
      fromStatus: null,
      toStatus: "TODO",
    });
  });

  it("4. Anti-IDOR (403 vs 404) & validasi kepemilikan kategori", async () => {
    const categoryRes = await createCategoryHandler(
      makeRequest("/api/categories", {
        method: "POST",
        cookie: userA.cookie,
        body: { name: "Kategori A", color: "#3B82F6" },
      }),
    );
    expect(categoryRes.status).toBe(201);
    const categoryJson =
      (await categoryRes.json()) as ApiSuccessResponse<{ id: string }>;
    userACategoryId = categoryJson.data.id;

    const userB = await createAndAuthenticateUser("user-b");

    const getForbidden = await getTaskHandler(
      makeRequest(`/api/tasks/${trackedTaskId}`, { cookie: userB.cookie }),
      paramContext(trackedTaskId),
    );
    expect(getForbidden.status).toBe(403);
    expect(((await getForbidden.json()) as ApiErrorResponse).error.code).toBe(
      "FORBIDDEN",
    );

    const patchForbidden = await patchTaskHandler(
      makeRequest(`/api/tasks/${trackedTaskId}`, {
        method: "PATCH",
        cookie: userB.cookie,
        body: { title: "Hack" },
      }),
      paramContext(trackedTaskId),
    );
    expect(patchForbidden.status).toBe(403);

    const deleteForbidden = await deleteTaskHandler(
      makeRequest(`/api/tasks/${trackedTaskId}`, {
        method: "DELETE",
        cookie: userB.cookie,
      }),
      paramContext(trackedTaskId),
    );
    expect(deleteForbidden.status).toBe(403);

    const logsForbidden = await getTaskLogsHandler(
      makeRequest(`/api/tasks/${trackedTaskId}/logs`, { cookie: userB.cookie }),
      paramContext(trackedTaskId),
    );
    expect(logsForbidden.status).toBe(403);

    const crossCategoryCreate = await createTaskHandler(
      makeRequest("/api/tasks", {
        method: "POST",
        cookie: userB.cookie,
        body: { title: "Tugas Ilegal", categoryId: userACategoryId },
      }),
    );
    expect(crossCategoryCreate.status).toBe(403);

    const missingId = crypto.randomUUID();
    const notFoundGet = await getTaskHandler(
      makeRequest(`/api/tasks/${missingId}`, { cookie: userA.cookie }),
      paramContext(missingId),
    );
    expect(notFoundGet.status).toBe(404);
    expect(((await notFoundGet.json()) as ApiErrorResponse).error.code).toBe(
      "NOT_FOUND",
    );

    const deleteOwnRes = await deleteTaskHandler(
      makeRequest(`/api/tasks/${trackedTaskId}`, {
        method: "DELETE",
        cookie: userA.cookie,
      }),
      paramContext(trackedTaskId),
    );
    expect(deleteOwnRes.status).toBe(200);

    const getAfterDeleteRes = await getTaskHandler(
      makeRequest(`/api/tasks/${trackedTaskId}`, { cookie: userA.cookie }),
      paramContext(trackedTaskId),
    );
    expect(getAfterDeleteRes.status).toBe(404);
  });

  it("5. Server-side filtering, search, sorting & pagination", async () => {
    const seedTasks = [
      {
        title: "Alpha Deploy Backend",
        status: "TODO",
        priority: "HIGH",
        categoryId: userACategoryId,
        dueDate: "2026-12-30",
      },
      {
        title: "Beta Audit Security",
        status: "IN_PROGRESS",
        priority: "MEDIUM",
        categoryId: userACategoryId,
        dueDate: "2026-12-28",
      },
      {
        title: "Gamma Review Docs",
        status: "DONE",
        priority: "LOW",
        categoryId: null,
        dueDate: null,
      },
      {
        title: "Delta Sync alpha",
        status: "TODO",
        priority: "HIGH",
        categoryId: null,
        dueDate: "2026-12-29",
      },
    ];

    for (const payload of seedTasks) {
      const res = await createTaskHandler(
        makeRequest("/api/tasks", {
          method: "POST",
          cookie: userA.cookie,
          body: payload,
        }),
      );
      expect(res.status).toBe(201);
    }

    const emptyParamsRes = await listTasksHandler(
      makeRequest("/api/tasks?status=&search=", { cookie: userA.cookie }),
    );
    expect(emptyParamsRes.status).toBe(200);
    const emptyParamsJson =
      (await emptyParamsRes.json()) as ApiSuccessResponse<TaskPayload[]>;
    expect(emptyParamsJson.meta?.total).toBe(4);

    const statusRes = await listTasksHandler(
      makeRequest("/api/tasks?status=IN_PROGRESS", { cookie: userA.cookie }),
    );
    const statusJson = (await statusRes.json()) as ApiSuccessResponse<TaskPayload[]>;
    expect(statusJson.data).toHaveLength(1);
    expect(statusJson.data[0]?.title).toBe("Beta Audit Security");

    const priorityRes = await listTasksHandler(
      makeRequest("/api/tasks?priority=LOW", { cookie: userA.cookie }),
    );
    const priorityJson =
      (await priorityRes.json()) as ApiSuccessResponse<TaskPayload[]>;
    expect(priorityJson.data).toHaveLength(1);
    expect(priorityJson.data[0]?.title).toBe("Gamma Review Docs");

    const uncategorizedRes = await listTasksHandler(
      makeRequest("/api/tasks?categoryId=uncategorized", {
        cookie: userA.cookie,
      }),
    );
    const uncategorizedJson =
      (await uncategorizedRes.json()) as ApiSuccessResponse<TaskPayload[]>;
    expect(uncategorizedJson.data).toHaveLength(2);
    expect(uncategorizedJson.data.every((t) => t.categoryId === null)).toBe(true);

    const searchRes = await listTasksHandler(
      makeRequest("/api/tasks?search=ALPHA", { cookie: userA.cookie }),
    );
    const searchJson = (await searchRes.json()) as ApiSuccessResponse<TaskPayload[]>;
    expect(searchJson.data).toHaveLength(2);
    expect(
      searchJson.data.map((t) => t.title).sort(),
    ).toEqual(["Alpha Deploy Backend", "Delta Sync alpha"]);

    const sortPriorityRes = await listTasksHandler(
      makeRequest("/api/tasks?sortBy=priority&order=desc", {
        cookie: userA.cookie,
      }),
    );
    const sortPriorityJson =
      (await sortPriorityRes.json()) as ApiSuccessResponse<TaskPayload[]>;
    expect(sortPriorityJson.data.map((t) => t.priority)).toEqual([
      "HIGH",
      "HIGH",
      "MEDIUM",
      "LOW",
    ]);

    const sortDueDateRes = await listTasksHandler(
      makeRequest("/api/tasks?sortBy=dueDate&order=asc", {
        cookie: userA.cookie,
      }),
    );
    const sortDueDateJson =
      (await sortDueDateRes.json()) as ApiSuccessResponse<TaskPayload[]>;
    expect(
      sortDueDateJson.data.map((t) =>
        t.dueDate ? t.dueDate.slice(0, 10) : null,
      ),
    ).toEqual(["2026-12-28", "2026-12-29", "2026-12-30", null]);

    const page1Res = await listTasksHandler(
      makeRequest("/api/tasks?page=1&limit=2&sortBy=dueDate&order=asc", {
        cookie: userA.cookie,
      }),
    );
    const page1Json = (await page1Res.json()) as ApiSuccessResponse<TaskPayload[]>;
    expect(page1Json.data).toHaveLength(2);
    expect(page1Json.meta).toEqual({
      page: 1,
      limit: 2,
      total: 4,
      totalPages: 2,
    });

    const page2Res = await listTasksHandler(
      makeRequest("/api/tasks?page=2&limit=2&sortBy=dueDate&order=asc", {
        cookie: userA.cookie,
      }),
    );
    const page2Json = (await page2Res.json()) as ApiSuccessResponse<TaskPayload[]>;
    expect(page2Json.data).toHaveLength(2);
    expect(page2Json.meta).toEqual({
      page: 2,
      limit: 2,
      total: 4,
      totalPages: 2,
    });

    const page1Ids = new Set(page1Json.data.map((t) => t.id));
    expect(page2Json.data.some((t) => page1Ids.has(t.id))).toBe(false);
  });
});
