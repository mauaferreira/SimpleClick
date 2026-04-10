import { eq, inArray, and } from "drizzle-orm";
import { drizzle } from "drizzle-orm/libsql";
import { createClient, Client } from "@libsql/client";
import { InsertUser, users, projects, tasks, subtasks, projectMembers, comments, tasksWorkload, userCapacity, espacos, espacoMembros, User, Project, Task, Subtask, ProjectMember, Comment, TaskWorkload, UserCapacity, Espaco, EspacoMembro, InsertEspaco } from "../drizzle/schema";
import { ENV } from './_core/env';


let _db: ReturnType<typeof drizzle> | null = null;
let sqliteClient: Client | null = null;

// Lazily create the drizzle instance so local tooling can run without a DB.
export async function getDb() {
  if (!_db) {
    try {
      if (!sqliteClient) {
        sqliteClient = createClient({ url: "file:sqlite.db" });
      }
      _db = drizzle(sqliteClient);
    } catch (error) {
      console.warn("[Database] Failed to connect to SQLite:", error);
      _db = null;
    }
  }
  return _db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const values: InsertUser = {
      openId: user.openId,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = 'admin';
      updateSet.role = 'admin';
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onConflictDoUpdate({
      target: users.openId,
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);

  return result.length > 0 ? result[0] : undefined;
}

/**
 * Users queries
 */
export async function getAllUsers(): Promise<User[]> {
  const db = await getDb();
  if (!db) return [];

  return db.select().from(users);
}

export async function getUserById(userId: number): Promise<User | null> {
  const db = await getDb();
  if (!db) return null;

  const result = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  return result.length > 0 ? result[0] : null;
}

export async function createUser(data: { name: string; email?: string; role?: "user" | "admin" }): Promise<User> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  // Generate a unique openId for manually created users
  const openId = `manual_${Date.now()}_${Math.random().toString(36).slice(2)}`;
  const result = await db.insert(users).values({
    openId,
    name: data.name,
    email: data.email ?? null,
    role: data.role ?? "user",
    loginMethod: "manual",
  }).returning();

  return result[0];
}

export async function updateUser(userId: number, data: { name?: string; email?: string; role?: "user" | "admin" }): Promise<User> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const updateData: Record<string, unknown> = {};
  if (data.name !== undefined) updateData.name = data.name;
  if (data.email !== undefined) updateData.email = data.email;
  if (data.role !== undefined) updateData.role = data.role;
  updateData.updatedAt = new Date();

  const result = await db.update(users).set(updateData).where(eq(users.id, userId)).returning();
  if (result.length === 0) throw new Error("Usuário não encontrado");
  return result[0];
}

export async function deleteUser(userId: number): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db.delete(users).where(eq(users.id, userId));
}



/**
 * Projects queries
 */
export async function getUserProjects(userId: number): Promise<any[]> {
  const db = await getDb();
  if (!db) return [];

  try {
    // Get projects owned by user
    const userProjects = await db.select().from(projects).where(eq(projects.ownerId, userId));
    
    // For each project, get task count
    const projectsWithTasks = await Promise.all(
      userProjects.map(async (proj) => {
        const projectTasks = await db.select().from(tasks).where(eq(tasks.projectId, proj.id));
        return {
          ...proj,
          tasks: projectTasks,
        };
      })
    );

    return projectsWithTasks;
  } catch (error) {
    console.error("[Database] Failed to get user projects:", error);
    return [];
  }
}

export async function getProjectById(projectId: number): Promise<any | null> {
  const db = await getDb();
  if (!db) return null;

  try {
    const proj = await db.select().from(projects).where(eq(projects.id, projectId)).limit(1);
    if (proj.length === 0) return null;

    const projectTasks = await db.select().from(tasks).where(eq(tasks.projectId, projectId));
    
    const tasksWithSubtasks = await Promise.all(
      projectTasks.map(async (task) => {
        const taskSubtasks = await db.select().from(subtasks).where(eq(subtasks.taskId, task.id));
        return {
          ...task,
          subtasks: taskSubtasks,
        };
      })
    );

    return {
      ...proj[0],
      tasks: tasksWithSubtasks,
    };
  } catch (error) {
    console.error("[Database] Failed to get project:", error);
    return null;
  }
}

export async function createProject(data: { name: string; description?: string; ownerId: number }): Promise<any> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(projects).values(data);
  return result;
}

export async function updateProject(projectId: number, data: { name?: string; description?: string; status?: "active" | "archived" }): Promise<any> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return db.update(projects).set(data).where(eq(projects.id, projectId));
}

export async function deleteProject(projectId: number): Promise<any> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return db.delete(projects).where(eq(projects.id, projectId));
}

/**
 * Tasks queries
 */
export async function getProjectTasks(projectId: number): Promise<any[]> {
  const db = await getDb();
  if (!db) return [];

  try {
    const projectTasks = await db.select().from(tasks).where(eq(tasks.projectId, projectId));
    
    const tasksWithSubtasks = await Promise.all(
      projectTasks.map(async (task) => {
        const taskSubtasks = await db.select().from(subtasks).where(eq(subtasks.taskId, task.id));
        return {
          ...task,
          subtasks: taskSubtasks,
        };
      })
    );

    return tasksWithSubtasks;
  } catch (error) {
    console.error("[Database] Failed to get project tasks:", error);
    return [];
  }
}

export async function getTaskById(taskId: number): Promise<any | null> {
  const db = await getDb();
  if (!db) return null;

  try {
    const task = await db.select().from(tasks).where(eq(tasks.id, taskId)).limit(1);
    if (task.length === 0) return null;

    const taskSubtasks = await db.select().from(subtasks).where(eq(subtasks.taskId, taskId));

    return {
      ...task[0],
      subtasks: taskSubtasks,
    };
  } catch (error) {
    console.error("[Database] Failed to get task:", error);
    return null;
  }
}

export async function createTask(data: any): Promise<any> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(tasks).values(data);
  return result;
}

export async function updateTask(taskId: number, data: any): Promise<any> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return db.update(tasks).set(data).where(eq(tasks.id, taskId));
}

export async function deleteTask(taskId: number): Promise<any> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return db.delete(tasks).where(eq(tasks.id, taskId));
}

/**
 * Subtasks queries
 */
export async function getTaskSubtasks(taskId: number): Promise<any[]> {
  const db = await getDb();
  if (!db) return [];

  try {
    return await db.select().from(subtasks).where(eq(subtasks.taskId, taskId));
  } catch (error) {
    console.error("[Database] Failed to get task subtasks:", error);
    return [];
  }
}

export async function createSubtask(data: any): Promise<any> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return db.insert(subtasks).values(data);
}

export async function updateSubtask(subtaskId: number, data: any): Promise<any> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return db.update(subtasks).set(data).where(eq(subtasks.id, subtaskId));
}

export async function deleteSubtask(subtaskId: number): Promise<any> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return db.delete(subtasks).where(eq(subtasks.id, subtaskId));
}

/**
 * Project Members queries
 */
export async function addProjectMember(projectId: number, userId: number, role: "owner" | "member" = "member"): Promise<any> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return db.insert(projectMembers).values({ projectId, userId, role });
}

export async function getProjectMembers(projectId: number): Promise<any[]> {
  const db = await getDb();
  if (!db) return [];

  try {
    const members = await db.select().from(projectMembers).where(eq(projectMembers.projectId, projectId));
    
    // Enrich with user data
    const enrichedMembers = await Promise.all(
      members.map(async (member) => {
        const user = await db.select().from(users).where(eq(users.id, member.userId)).limit(1);
        return {
          ...member,
          userName: user[0]?.name,
          userEmail: user[0]?.email,
        };
      })
    );
    
    return enrichedMembers;
  } catch (error) {
    console.error("[Database] Failed to get project members:", error);
    return [];
  }
}

export async function removeProjectMember(projectId: number, userId: number): Promise<any> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return db.delete(projectMembers).where(
    and(eq(projectMembers.projectId, projectId), eq(projectMembers.userId, userId))
  );
}

/**
 * Dashboard queries
 */
export async function getUserDashboardStats(userId: number): Promise<any> {
  const db = await getDb();
  if (!db) return null;

  try {
    const userProjects = await db.select().from(projects).where(eq(projects.ownerId, userId));
    const projectIds = userProjects.map((p) => p.id);

    if (projectIds.length === 0) {
      return {
        activeProjects: 0,
        pendingTasks: 0,
        overdueTasks: 0,
        completedTasks: 0,
        recentlyCompleted: [],
      };
    }

    const now = new Date();
    const allTasks = await db.select().from(tasks).where(inArray(tasks.projectId, projectIds));

    const pendingTasks = allTasks.filter((task) => task.status !== "done").length;
    const overdueTasks = allTasks.filter((task) => task.dueDate && new Date(task.dueDate) < now && task.status !== "done").length;
    const completedTasks = allTasks.filter((task) => task.status === "done").length;
    const recentlyCompleted = allTasks.filter((task) => task.status === "done").slice(0, 5);

    return {
      activeProjects: userProjects.filter((proj) => proj.status === "active").length,
      pendingTasks,
      overdueTasks,
      completedTasks,
      recentlyCompleted,
    };
  } catch (error) {
    console.error("[Database] Failed to get dashboard stats:", error);
    return null;
  }
}


/**
 * Comments queries
 */
export async function getTaskComments(taskId: number): Promise<Comment[]> {
  const db = await getDb();
  if (!db) return [];

  try {
    return await db.select().from(comments).where(eq(comments.taskId, taskId));
  } catch (error) {
    console.error("[Database] Failed to get task comments:", error);
    return [];
  }
}

export async function createComment(data: { taskId: number; userId: number; content: string }): Promise<any> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return db.insert(comments).values(data);
}

export async function deleteComment(commentId: number): Promise<any> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return db.delete(comments).where(eq(comments.id, commentId));
}

/**
 * Workload queries
 */
export async function getTaskWorkload(taskId: number): Promise<TaskWorkload | null> {
  const db = await getDb();
  if (!db) return null;

  try {
    const result = await db.select().from(tasksWorkload).where(eq(tasksWorkload.taskId, taskId)).limit(1);
    return result.length > 0 ? result[0] : null;
  } catch (error) {
    console.error("[Database] Failed to get task workload:", error);
    return null;
  }
}

export async function setTaskWorkload(taskId: number, estimatedHours: number): Promise<any> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const existing = await getTaskWorkload(taskId);
  if (existing) {
    return db.update(tasksWorkload).set({ estimatedHours: estimatedHours.toString() as any }).where(eq(tasksWorkload.taskId, taskId));
  } else {
    return db.insert(tasksWorkload).values([{ taskId, estimatedHours: estimatedHours.toString() as any }]);
  }
}

/**
 * User capacity queries
 */
export async function getUserCapacityByPeriod(userId: number, period: "day" | "week" | "month" | "year", startDate: Date, endDate: Date): Promise<UserCapacity | null> {
  const db = await getDb();
  if (!db) return null;

  try {
    const result = await db
      .select()
      .from(userCapacity)
      .where(
        and(
          eq(userCapacity.userId, userId),
          eq(userCapacity.period, period)
        )
      )
      .limit(1);
    return result.length > 0 ? result[0] : null;
  } catch (error) {
    console.error("[Database] Failed to get user capacity:", error);
    return null;
  }
}

export async function setUserCapacity(data: { userId: number; period: "day" | "week" | "month" | "year"; availableHours: number; startDate: Date; endDate: Date }): Promise<any> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  // Check if exists
  const existing = await getUserCapacityByPeriod(data.userId, data.period, data.startDate, data.endDate);
  if (existing) {
    return db.update(userCapacity)
      .set({ availableHours: data.availableHours.toString() as any, updatedAt: new Date() })
      .where(eq(userCapacity.id, existing.id));
  }

  return db.insert(userCapacity).values([{
    userId: data.userId,
    period: data.period,
    availableHours: data.availableHours.toString() as any,
    startDate: data.startDate,
    endDate: data.endDate,
  }]);
}

/**
 * Workload calculations
 */
export async function calculateUserWorkload(userId: number, startDate: Date, endDate: Date): Promise<{ committed: number; available: number; balance: number; overloaded: boolean }> {
  const db = await getDb();
  if (!db) return { committed: 0, available: 0, balance: 0, overloaded: false };

  try {
    // Get all tasks assigned to user in the period with workload
    const userTasks = await db
      .select()
      .from(tasks)
      .where(eq(tasks.assignedToId, userId));

    const tasksInPeriod = userTasks.filter((task) => {
      const taskStart = task.startDate ? new Date(task.startDate) : startDate;
      const taskEnd = task.dueDate ? new Date(task.dueDate) : endDate;
      return taskStart <= endDate && taskEnd >= startDate;
    });

    // Sum workload for tasks in period
    let committedHours = 0;
    for (const task of tasksInPeriod) {
      const workload = await getTaskWorkload(task.id);
      if (workload?.estimatedHours) {
        const hours = typeof workload.estimatedHours === 'string' 
          ? parseFloat(workload.estimatedHours) 
          : Number(workload.estimatedHours);
        committedHours += hours;
      }
    }

    // Get user capacity for the period
    const capacity = await getUserCapacityByPeriod(userId, "month", startDate, endDate);
    const availableHours = capacity ? parseFloat(capacity.availableHours.toString()) : 0;
    const balance = availableHours - committedHours;
    const overloaded = committedHours > availableHours;

    return {
      committed: committedHours,
      available: availableHours,
      balance,
      overloaded,
    };
  } catch (error) {
    console.error("[Database] Failed to calculate user workload:", error);
    return { committed: 0, available: 0, balance: 0, overloaded: false };
  }
}

export async function calculateTeamWorkload(startDate: Date, endDate: Date): Promise<any[]> {
  const db = await getDb();
  if (!db) return [];

  const allUsers = await getAllUsers();
  const results = [];

  for (const user of allUsers) {
    const workload = await calculateUserWorkload(user.id, startDate, endDate);
    results.push({
      user,
      workload
    });
  }

  return results;
}

// ─── Espaços ─────────────────────────────────────────────────────────────────

export async function createEspaco(data: { name: string; description?: string; color?: string }, ownerId: number): Promise<Espaco> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(espacos).values({
    name: data.name,
    description: data.description ?? null,
    color: data.color ?? "#6366f1",
    ownerId,
  }).returning();

  const espaco = result[0];

  // Auto-add owner as member with role 'owner'
  await db.insert(espacoMembros).values({
    espacoId: espaco.id,
    userId: ownerId,
    role: "owner",
  });

  return espaco;
}

export async function getUserEspacos(userId: number): Promise<Espaco[]> {
  const db = await getDb();
  if (!db) return [];

  // Return all espacos where user is a member
  const memberships = await db
    .select({ espacoId: espacoMembros.espacoId })
    .from(espacoMembros)
    .where(eq(espacoMembros.userId, userId));

  if (memberships.length === 0) return [];

  const ids = memberships.map(m => m.espacoId);
  return db.select().from(espacos).where(inArray(espacos.id, ids));
}

export async function getAllEspacos(): Promise<Espaco[]> {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(espacos);
}

export async function getEspacoById(id: number): Promise<Espaco | null> {
  const db = await getDb();
  if (!db) return null;
  const result = await db.select().from(espacos).where(eq(espacos.id, id)).limit(1);
  return result[0] ?? null;
}

export async function updateEspaco(id: number, data: { name?: string; description?: string; color?: string }): Promise<Espaco> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const updateData: Record<string, unknown> = { updatedAt: new Date() };
  if (data.name !== undefined) updateData.name = data.name;
  if (data.description !== undefined) updateData.description = data.description;
  if (data.color !== undefined) updateData.color = data.color;

  const result = await db.update(espacos).set(updateData).where(eq(espacos.id, id)).returning();
  if (!result[0]) throw new Error("Espaço não encontrado");
  return result[0];
}

export async function deleteEspaco(id: number): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.delete(espacoMembros).where(eq(espacoMembros.espacoId, id));
  await db.delete(espacos).where(eq(espacos.id, id));
}

export async function getEspacoMembros(espacoId: number): Promise<(EspacoMembro & { user: User })[]> {
  const db = await getDb();
  if (!db) return [];

  const membros = await db.select().from(espacoMembros).where(eq(espacoMembros.espacoId, espacoId));
  const result = [];
  for (const m of membros) {
    const user = await getUserById(m.userId);
    if (user) result.push({ ...m, user });
  }
  return result;
}

export async function addEspacoMembro(espacoId: number, userId: number, role: "owner" | "admin" | "member" = "member"): Promise<EspacoMembro> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  // Check if already a member
  const existing = await db
    .select()
    .from(espacoMembros)
    .where(and(eq(espacoMembros.espacoId, espacoId), eq(espacoMembros.userId, userId)))
    .limit(1);

  if (existing.length > 0) {
    // Update role
    const updated = await db
      .update(espacoMembros)
      .set({ role })
      .where(and(eq(espacoMembros.espacoId, espacoId), eq(espacoMembros.userId, userId)))
      .returning();
    return updated[0];
  }

  const result = await db.insert(espacoMembros).values({ espacoId, userId, role }).returning();
  return result[0];
}

export async function removeEspacoMembro(espacoId: number, userId: number): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.delete(espacoMembros).where(
    and(eq(espacoMembros.espacoId, espacoId), eq(espacoMembros.userId, userId))
  );
}

export async function getEspacoUserRole(espacoId: number, userId: number): Promise<"owner" | "admin" | "member" | null> {
  const db = await getDb();
  if (!db) return null;
  const result = await db
    .select()
    .from(espacoMembros)
    .where(and(eq(espacoMembros.espacoId, espacoId), eq(espacoMembros.userId, userId)))
    .limit(1);
  return result[0]?.role ?? null;
}

export async function getEspacoListas(espacoId: number): Promise<Project[]> {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(projects).where(eq(projects.espacoId, espacoId));
}

export async function createLista(data: { name: string; description?: string; espacoId: number; ownerId: number }): Promise<Project> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(projects).values({
    name: data.name,
    description: data.description ?? null,
    espacoId: data.espacoId,
    ownerId: data.ownerId,
    status: "active",
  }).returning();

  return result[0];
}

/**
 * Migrate existing projects to a default Espaço
 * Called on server startup if there are projects without espacoId
 */
export async function migrateToEspacos(): Promise<void> {
  const db = await getDb();
  if (!db) return;

  // Check if there are un-migrated projects
  const allProjects = await db.select().from(projects);
  const unmigrated = allProjects.filter(p => !p.espacoId);
  if (unmigrated.length === 0) return;

  console.log(`[Migration] Migrating ${unmigrated.length} projects to Espaços...`);

  // Find or create a default Espaço
  const allEspacosList = await db.select().from(espacos).limit(1);
  let defaultEspaco = allEspacosList[0];

  if (!defaultEspaco) {
    // Get first admin user
    const adminUsers = await db.select().from(users).where(eq(users.role, "admin")).limit(1);
    const adminUser = adminUsers[0];
    if (!adminUser) {
      console.warn("[Migration] No admin user found, skipping migration");
      return;
    }

    const created = await db.insert(espacos).values({
      name: "Espaço Principal",
      description: "Espaço padrão migrado automaticamente",
      color: "#6366f1",
      ownerId: adminUser.id,
    }).returning();

    defaultEspaco = created[0];

    // Add admin as owner member
    await db.insert(espacoMembros).values({
      espacoId: defaultEspaco.id,
      userId: adminUser.id,
      role: "owner",
    });

    console.log(`[Migration] Created default Espaço: "${defaultEspaco.name}"`);
  }

  // Assign all un-migrated projects to the default espaco
  if (unmigrated.length > 0) {
    await db.update(projects)
      .set({ espacoId: defaultEspaco.id })
      .where(inArray(projects.id, unmigrated.map(p => p.id)));

    console.log(`[Migration] Migrated ${unmigrated.length} projects to Espaço "${defaultEspaco.name}"`);
  }
}

