import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

type AuthenticatedUser = NonNullable<TrpcContext["user"]>;

function createAuthContext(): TrpcContext {
  const user: AuthenticatedUser = {
    id: 1,
    openId: "sample-user",
    email: "sample@example.com",
    name: "Sample User",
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
    res: {
      clearCookie: () => {},
    } as TrpcContext["res"],
  };

  return ctx;
}

describe("Kanban Drag-and-Drop", () => {
  it("should create a project for testing", async () => {
    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.projects.create({
      name: "Kanban Test Project",
      description: "Project for testing drag-and-drop",
    });

    expect(result).toBeDefined();
    // The result is a MySQL insert result, not the project object
    expect(result.insertId).toBeGreaterThan(0);
  });

  it("should create tasks with different statuses", async () => {
    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    // Create project
    const projectResult = await caller.projects.create({
      name: "Status Test Project",
      description: "Project for testing task statuses",
    });

    const projectId = projectResult.insertId;

    // Create tasks with different statuses
    const todoTask = await caller.tasks.create({
      projectId,
      title: "Task in Todo",
      status: "todo",
      priority: "medium",
    });

    const inProgressTask = await caller.tasks.create({
      projectId,
      title: "Task in Progress",
      status: "in_progress",
      priority: "high",
    });

    const inReviewTask = await caller.tasks.create({
      projectId,
      title: "Task in Review",
      status: "in_review",
      priority: "medium",
    });

    const doneTask = await caller.tasks.create({
      projectId,
      title: "Task Done",
      status: "done",
      priority: "low",
    });

    expect(todoTask.status).toBe("todo");
    expect(inProgressTask.status).toBe("in_progress");
    expect(inReviewTask.status).toBe("in_review");
    expect(doneTask.status).toBe("done");
  });

  it("should update task status (simulating drag-and-drop)", async () => {
    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    // Create project and task
    const projectResult = await caller.projects.create({
      name: "Drag Drop Test Project",
      description: "Project for testing drag-and-drop",
    });

    const projectId = projectResult.insertId;

    const taskResult = await caller.tasks.create({
      projectId,
      title: "Task to Move",
      status: "todo",
      priority: "medium",
    });

    const taskId = taskResult.insertId;

    // Get the task to verify initial status
    const task = await caller.tasks.getById({ taskId });
    expect(task.status).toBe("todo");

    // Simulate drag-and-drop: move from "todo" to "in_progress"
    const updatedTask = await caller.tasks.update({
      taskId,
      status: "in_progress",
    });

    expect(updatedTask.status).toBe("in_progress");
  });

  it("should move task through all kanban columns", async () => {
    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    // Create project and task
    const projectResult = await caller.projects.create({
      name: "Full Workflow Test Project",
      description: "Project for testing full workflow",
    });

    const projectId = projectResult.insertId;

    const taskResult = await caller.tasks.create({
      projectId,
      title: "Task Full Workflow",
      status: "todo",
      priority: "medium",
    });

    let taskId = taskResult.insertId;
    let task = await caller.tasks.getById({ taskId });
    expect(task.status).toBe("todo");

    // Move to in_progress
    task = await caller.tasks.update({
      taskId,
      status: "in_progress",
    });
    expect(task.status).toBe("in_progress");

    // Move to in_review
    task = await caller.tasks.update({
      taskId,
      status: "in_review",
    });
    expect(task.status).toBe("in_review");

    // Move to done
    task = await caller.tasks.update({
      taskId,
      status: "done",
    });
    expect(task.status).toBe("done");

    // Move back to todo
    task = await caller.tasks.update({
      taskId,
      status: "todo",
    });
    expect(task.status).toBe("todo");
  });

  it("should preserve task data when updating status", async () => {
    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    // Create project and task with all fields
    const projectResult = await caller.projects.create({
      name: "Data Preservation Test Project",
      description: "Project for testing data preservation",
    });

    const projectId = projectResult.insertId;
    const dueDate = new Date("2026-12-31");
    const taskResult = await caller.tasks.create({
      projectId,
      title: "Task with Data",
      description: "This task has important data",
      status: "todo",
      priority: "urgent",
      dueDate: dueDate,
      assignedToId: 1,
    });

    const taskId = taskResult.insertId;

    // Update status
    const updatedTask = await caller.tasks.update({
      taskId,
      status: "in_progress",
    });

    // Verify all data is preserved
    expect(updatedTask.title).toBe("Task with Data");
    expect(updatedTask.description).toBe("This task has important data");
    expect(updatedTask.priority).toBe("urgent");
    expect(updatedTask.status).toBe("in_progress");
    expect(updatedTask.assignedToId).toBe(1);
  });

  it("should list tasks by project and verify status grouping", async () => {
    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    // Create project
    const projectResult = await caller.projects.create({
      name: "Status Grouping Test Project",
      description: "Project for testing status grouping",
    });

    const projectId = projectResult.insertId;

    // Create tasks with different statuses
    const statuses = ["todo", "in_progress", "in_review", "done"];
    for (const status of statuses) {
      await caller.tasks.create({
        projectId,
        title: `Task in ${status}`,
        status: status as any,
        priority: "medium",
      });
    }

    // List tasks
    const tasks = await caller.tasks.listByProject({
      projectId,
    });

    // Verify tasks are grouped by status
    const todoTasks = tasks.filter((t: any) => t.status === "todo");
    const inProgressTasks = tasks.filter((t: any) => t.status === "in_progress");
    const inReviewTasks = tasks.filter((t: any) => t.status === "in_review");
    const doneTasks = tasks.filter((t: any) => t.status === "done");

    expect(todoTasks.length).toBeGreaterThan(0);
    expect(inProgressTasks.length).toBeGreaterThan(0);
    expect(inReviewTasks.length).toBeGreaterThan(0);
    expect(doneTasks.length).toBeGreaterThan(0);
  });

  it("should handle rapid status updates (stress test)", async () => {
    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    // Create project and task
    const projectResult = await caller.projects.create({
      name: "Stress Test Project",
      description: "Project for stress testing",
    });

    const projectId = projectResult.insertId;

    const taskResult = await caller.tasks.create({
      projectId,
      title: "Stress Test Task",
      status: "todo",
      priority: "medium",
    });

    let taskId = taskResult.insertId;

    // Rapidly update status multiple times
    const statuses = ["in_progress", "in_review", "done", "todo", "in_progress"];
    for (const status of statuses) {
      const task = await caller.tasks.update({
        taskId,
        status: status as any,
      });
      expect(task.status).toBe(status);
    }
  });}
});
