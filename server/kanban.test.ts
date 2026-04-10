import { describe, it, expect } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

type AuthenticatedUser = NonNullable<TrpcContext["user"]>;

function createAuthContext(userId: number = 1): { ctx: TrpcContext } {
  const user: AuthenticatedUser = {
    id: userId,
    openId: `user-${userId}`,
    email: `user${userId}@example.com`,
    name: `User ${userId}`,
    loginMethod: "manus",
    role: "user",
    createdAt: new Date(),
    updatedAt: new Date(),
    lastSignedIn: new Date(),
  };

  const ctx: TrpcContext = {
    user,
    req: {
      protocol: "https",
      headers: {},
    } as TrpcContext["req"],
    res: {} as TrpcContext["res"],
  };

  return { ctx };
}

describe("Kanban - Task Status Updates", () => {
  it("should support updating task status for kanban drag-and-drop", async () => {
    const { ctx } = createAuthContext(1);
    const caller = appRouter.createCaller(ctx);

    // Create a project
    const projectResult = await caller.projects.create({
      name: "Kanban Project",
      description: "Test Kanban",
    });

    const projectId = (projectResult as any).insertId || 1;

    // Create a task in todo status
    const taskResult = await caller.tasks.create({
      projectId,
      title: "Kanban Task",
      description: "Test Task",
      status: "todo",
      priority: "medium",
    });

    const taskId = (taskResult as any).insertId || 1;

    // Simulate drag-and-drop: update task status
    await caller.tasks.update({
      taskId,
      status: "in_progress",
    });

    // Verify task status was updated
    const tasks = await caller.tasks.listByProject({ projectId });
    const updatedTask = tasks.find((t: any) => t.id === taskId);

    expect(updatedTask).toBeDefined();
    expect(updatedTask?.status).toBe("in_progress");
  });

  it("should support multiple status transitions for kanban workflow", async () => {
    const { ctx } = createAuthContext(1);
    const caller = appRouter.createCaller(ctx);

    // Create a project
    const projectResult = await caller.projects.create({
      name: "Workflow Test",
      description: "Test",
    });

    const projectId = (projectResult as any).insertId || 1;

    // Create a task
    const taskResult = await caller.tasks.create({
      projectId,
      title: "Workflow Task",
      status: "todo",
      priority: "high",
    });

    const taskId = (taskResult as any).insertId || 1;

    // Simulate workflow: todo -> in_progress -> in_review -> done
    const statuses = ["in_progress", "in_review", "done"];

    for (const status of statuses) {
      await caller.tasks.update({
        taskId,
        status: status as any,
      });

      const tasks = await caller.tasks.listByProject({ projectId });
      const task = tasks.find((t: any) => t.id === taskId);
      expect(task?.status).toBe(status);
    }
  });

  it("should allow creating tasks in different statuses for kanban columns", async () => {
    const { ctx } = createAuthContext(1);
    const caller = appRouter.createCaller(ctx);

    // Create a project
    const projectResult = await caller.projects.create({
      name: "Column Test",
      description: "Test",
    });

    const projectId = (projectResult as any).insertId || 1;

    // Create tasks for each status
    const statuses = ["todo", "in_progress", "in_review", "done"];

    for (const status of statuses) {
      await caller.tasks.create({
        projectId,
        title: `Task in ${status}`,
        status: status as any,
        priority: "medium",
      });
    }

    // Get all tasks
    const tasks = await caller.tasks.listByProject({ projectId });

    // Verify we have tasks in each status
    for (const status of statuses) {
      const tasksInStatus = tasks.filter((t: any) => t.status === status);
      expect(tasksInStatus.length).toBeGreaterThan(0);
    }
  });
});
