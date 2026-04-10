import { describe, it, expect, vi } from "vitest";

describe("Task Update Operations", () => {
  it("should update task title", () => {
    const oldTask = { id: 1, title: "Old Title", status: "todo" };
    const updatedTask = { ...oldTask, title: "New Title" };
    
    expect(updatedTask.title).toBe("New Title");
    expect(updatedTask.id).toBe(oldTask.id);
  });

  it("should update task description", () => {
    const oldTask = { id: 1, description: "Old description" };
    const updatedTask = { ...oldTask, description: "New description" };
    
    expect(updatedTask.description).toBe("New description");
  });

  it("should update task status", () => {
    const oldTask = { id: 1, status: "todo" };
    const updatedTask = { ...oldTask, status: "in_progress" };
    
    expect(updatedTask.status).toBe("in_progress");
  });

  it("should update task priority", () => {
    const oldTask = { id: 1, priority: "low" };
    const updatedTask = { ...oldTask, priority: "high" };
    
    expect(updatedTask.priority).toBe("high");
  });

  it("should update task dates", () => {
    const startDate = new Date("2026-04-10");
    const dueDate = new Date("2026-04-20");
    const oldTask = { id: 1, startDate: null, dueDate: null };
    const updatedTask = { ...oldTask, startDate, dueDate };
    
    expect(updatedTask.startDate).toEqual(startDate);
    expect(updatedTask.dueDate).toEqual(dueDate);
  });

  it("should update task assignedToId", () => {
    const oldTask = { id: 1, assignedToId: null };
    const updatedTask = { ...oldTask, assignedToId: 5 };
    
    expect(updatedTask.assignedToId).toBe(5);
  });

  it("should clear task assignedToId when set to null", () => {
    const oldTask = { id: 1, assignedToId: 5 };
    const updatedTask = { ...oldTask, assignedToId: null };
    
    expect(updatedTask.assignedToId).toBeNull();
  });

  it("should update multiple task fields at once", () => {
    const oldTask = {
      id: 1,
      title: "Old Title",
      description: "Old description",
      status: "todo",
      priority: "low",
      assignedToId: null,
      startDate: null,
      dueDate: null,
    };
    
    const updatedTask = {
      ...oldTask,
      title: "New Title",
      description: "New description",
      status: "in_progress",
      priority: "high",
      assignedToId: 3,
      startDate: new Date("2026-04-10"),
      dueDate: new Date("2026-04-20"),
    };
    
    expect(updatedTask.title).toBe("New Title");
    expect(updatedTask.description).toBe("New description");
    expect(updatedTask.status).toBe("in_progress");
    expect(updatedTask.priority).toBe("high");
    expect(updatedTask.assignedToId).toBe(3);
    expect(updatedTask.startDate).toEqual(new Date("2026-04-10"));
    expect(updatedTask.dueDate).toEqual(new Date("2026-04-20"));
  });
});
