import { COOKIE_NAME } from "@shared/const";
import { TRPCError } from "@trpc/server";

import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, protectedProcedure, router } from "./_core/trpc";
import {
  getUserProjects,
  getProjectById,
  createProject,
  updateProject,
  deleteProject,
  getProjectTasks,
  getTaskById,
  createTask,
  updateTask,
  deleteTask,
  getTaskSubtasks,
  createSubtask,
  updateSubtask,
  deleteSubtask,
  getProjectMembers,
  addProjectMember,
  removeProjectMember,
  getUserDashboardStats,
  getAllUsers,
  getUserById,
  createUser,
  updateUser,
  deleteUser,
  getTaskComments,
  createComment,
  deleteComment,
  getTaskWorkload,
  setTaskWorkload,
  getUserCapacityByPeriod,
  setUserCapacity,
  calculateUserWorkload,
  calculateTeamWorkload,
  // Espaços
  createEspaco,
  getUserEspacos,
  getAllEspacos,
  getEspacoById,
  updateEspaco,
  deleteEspaco,
  getEspacoMembros,
  addEspacoMembro,
  removeEspacoMembro,
  getEspacoListas,
  createLista,
} from "./db";
import { z } from "zod";

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query((opts) => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
  }),

  /**
   * Projects Router
   */
  projects: router({
    list: protectedProcedure.query(({ ctx }) => getUserProjects(ctx.user.id)),

    getById: protectedProcedure
      .input(z.object({ projectId: z.number() }))
      .query(({ input }) => getProjectById(input.projectId)),

    create: protectedProcedure
      .input(
        z.object({
          name: z.string().min(1, "Nome do projeto é obrigatório"),
          description: z.string().optional(),
        })
      )
      .mutation(async ({ ctx, input }) => {
        const result = await createProject({
          name: input.name,
          description: input.description,
          ownerId: ctx.user.id,
        });
        return result;
      }),

    update: protectedProcedure
      .input(
        z.object({
          projectId: z.number(),
          name: z.string().optional(),
          description: z.string().optional(),
          status: z.enum(["active", "archived"]).optional(),
        })
      )
      .mutation(async ({ input }) => {
        const data: any = {};
        if (input.name) data.name = input.name;
        if (input.description !== undefined) data.description = input.description;
        if (input.status) data.status = input.status;

        return updateProject(input.projectId, data);
      }),

    delete: protectedProcedure
      .input(z.object({ projectId: z.number() }))
      .mutation(({ input }) => deleteProject(input.projectId)),

    getMembers: protectedProcedure
      .input(z.object({ projectId: z.number() }))
      .query(({ input }) => getProjectMembers(input.projectId)),

    addMember: protectedProcedure
      .input(
        z.object({
          projectId: z.number(),
          userId: z.number(),
          role: z.enum(["owner", "member"]).default("member"),
        })
      )
      .mutation(({ input }) => addProjectMember(input.projectId, input.userId, input.role)),

    removeMember: protectedProcedure
      .input(
        z.object({
          projectId: z.number(),
          userId: z.number(),
        })
      )
      .mutation(({ input }) => removeProjectMember(input.projectId, input.userId)),
  }),

  /**
   * Tasks Router
   */
  tasks: router({
    listByProject: protectedProcedure
      .input(z.object({ projectId: z.number() }))
      .query(({ input }) => getProjectTasks(input.projectId)),

    getById: protectedProcedure
      .input(z.object({ taskId: z.number() }))
      .query(({ input }) => getTaskById(input.taskId)),

    create: protectedProcedure
      .input(
        z.object({
          projectId: z.number(),
          title: z.string().min(1, "Título da tarefa é obrigatório"),
          description: z.string().optional(),
          status: z.enum(["todo", "in_progress", "in_review", "done"]).default("todo"),
          priority: z.enum(["low", "medium", "high", "urgent"]).default("medium"),
          assignedToId: z.number().optional(),
          dueDate: z.date().optional(),
        })
      )
      .mutation(async ({ input }) => {
        const taskData: any = {
          projectId: input.projectId,
          title: input.title,
          description: input.description,
          status: input.status,
          priority: input.priority,
        };

        if (input.assignedToId) taskData.assignedToId = input.assignedToId;
        if (input.dueDate) taskData.dueDate = input.dueDate;

        return createTask(taskData);
      }),

    update: protectedProcedure
      .input(
        z.object({
          taskId: z.number(),
          title: z.string().optional(),
          description: z.string().optional(),
          status: z.enum(["todo", "in_progress", "in_review", "done"]).optional(),
          priority: z.enum(["low", "medium", "high", "urgent"]).optional(),
          assignedToId: z.number().optional().nullable(),
          dueDate: z.date().optional().nullable(),
        })
      )
      .mutation(async ({ input }) => {
        const data: any = {};
        if (input.title !== undefined) data.title = input.title;
        if (input.description !== undefined) data.description = input.description;
        if (input.status !== undefined) data.status = input.status;
        if (input.priority !== undefined) data.priority = input.priority;
        if (input.assignedToId !== undefined) data.assignedToId = input.assignedToId;
        if (input.dueDate !== undefined) data.dueDate = input.dueDate;

        return updateTask(input.taskId, data);
      }),

    delete: protectedProcedure
      .input(z.object({ taskId: z.number() }))
      .mutation(({ input }) => deleteTask(input.taskId)),
  }),

  /**
   * Subtasks Router
   */
  subtasks: router({
    listByTask: protectedProcedure
      .input(z.object({ taskId: z.number() }))
      .query(({ input }) => getTaskSubtasks(input.taskId)),

    create: protectedProcedure
      .input(
        z.object({
          taskId: z.number(),
          title: z.string().min(1, "Título da subtarefa é obrigatório"),
          status: z.enum(["todo", "done"]).default("todo"),
          assignedToId: z.number().optional(),
        })
      )
      .mutation(async ({ input }) => {
        const subtaskData: any = {
          taskId: input.taskId,
          title: input.title,
          status: input.status,
        };

        if (input.assignedToId) subtaskData.assignedToId = input.assignedToId;

        return createSubtask(subtaskData);
      }),

    update: protectedProcedure
      .input(
        z.object({
          subtaskId: z.number(),
          title: z.string().optional(),
          status: z.enum(["todo", "done"]).optional(),
          assignedToId: z.number().optional().nullable(),
        })
      )
      .mutation(async ({ input }) => {
        const data: any = {};
        if (input.title !== undefined) data.title = input.title;
        if (input.status !== undefined) data.status = input.status;
        if (input.assignedToId !== undefined) data.assignedToId = input.assignedToId;

        return updateSubtask(input.subtaskId, data);
      }),

    delete: protectedProcedure
      .input(z.object({ subtaskId: z.number() }))
      .mutation(({ input }) => deleteSubtask(input.subtaskId)),
  }),

  /**
   * Users/Responsáveis Router
   */
  users: router({
    list: protectedProcedure.query(() => getAllUsers()),

    getById: protectedProcedure
      .input(z.object({ userId: z.number() }))
      .query(({ input }) => getUserById(input.userId)),

    create: protectedProcedure
      .input(
        z.object({
          name: z.string().min(1, "Nome é obrigatório"),
          email: z.string().email("E-mail inválido").optional().or(z.literal("")),
          role: z.enum(["user", "admin"]).default("user"),
        })
      )
      .mutation(({ input }) =>
        createUser({ name: input.name, email: input.email || undefined, role: input.role })
      ),

    update: protectedProcedure
      .input(
        z.object({
          userId: z.number(),
          name: z.string().min(1).optional(),
          email: z.string().email().optional().or(z.literal("")),
          role: z.enum(["user", "admin"]).optional(),
        })
      )
      .mutation(({ input }) =>
        updateUser(input.userId, {
          name: input.name,
          email: input.email || undefined,
          role: input.role,
        })
      ),

    delete: protectedProcedure
      .input(z.object({ userId: z.number() }))
      .mutation(({ input }) => deleteUser(input.userId)),
  }),

  /**
   * Comments Router
   */
  comments: router({
    getByTask: protectedProcedure
      .input(z.object({ taskId: z.number() }))
      .query(({ input }) => getTaskComments(input.taskId)),

    create: protectedProcedure
      .input(z.object({ taskId: z.number(), content: z.string() }))
      .mutation(({ input, ctx }) => createComment({ taskId: input.taskId, userId: ctx.user.id, content: input.content })),

    delete: protectedProcedure
      .input(z.object({ commentId: z.number() }))
      .mutation(({ input }) => deleteComment(input.commentId)),
  }),

  /**
   * Workload Router
   */
  workload: router({
    getTaskWorkload: protectedProcedure
      .input(z.object({ taskId: z.number() }))
      .query(({ input }) => getTaskWorkload(input.taskId)),

    setTaskWorkload: protectedProcedure
      .input(z.object({ taskId: z.number(), estimatedHours: z.number() }))
      .mutation(({ input }) => setTaskWorkload(input.taskId, input.estimatedHours)),

    getUserCapacity: protectedProcedure
      .input(z.object({ userId: z.number(), period: z.enum(["day", "week", "month", "year"]), startDate: z.date(), endDate: z.date() }))
      .query(({ input }) => getUserCapacityByPeriod(input.userId, input.period, input.startDate, input.endDate)),

    setUserCapacity: protectedProcedure
      .input(z.object({ userId: z.number(), period: z.enum(["day", "week", "month", "year"]), availableHours: z.number(), startDate: z.date(), endDate: z.date() }))
      .mutation(({ input }) => setUserCapacity(input)),

    calculateUserWorkload: protectedProcedure
      .input(z.object({ userId: z.number(), startDate: z.date(), endDate: z.date() }))
      .query(({ input }) => calculateUserWorkload(input.userId, input.startDate, input.endDate)),

    calculateTeamWorkload: protectedProcedure
      .input(z.object({ startDate: z.date(), endDate: z.date() }))
      .query(({ input }) => calculateTeamWorkload(input.startDate, input.endDate)),
  }),

  /**
   * Dashboard Router
   */
  dashboard: router({
    getStats: protectedProcedure.query(({ ctx }) => getUserDashboardStats(ctx.user.id)),
  }),

  /**
   * Espaços Router
   */
  espacos: router({
    // List only espacos the current user belongs to
    list: protectedProcedure.query(({ ctx }) => getUserEspacos(ctx.user.id)),

    // Admin only: list all espacos
    listAll: protectedProcedure.query(({ ctx }) => {
      if (ctx.user.role !== 'admin') throw new TRPCError({ code: 'FORBIDDEN', message: 'Apenas administradores podem ver todos os espaços' });
      return getAllEspacos();
    }),

    getById: protectedProcedure
      .input(z.object({ espacoId: z.number() }))
      .query(({ input }) => getEspacoById(input.espacoId)),

    // Only admins can create espacos
    create: protectedProcedure
      .input(z.object({
        name: z.string().min(1, 'Nome é obrigatório'),
        description: z.string().optional(),
        color: z.string().optional(),
      }))
      .mutation(({ input, ctx }) => {
        if (ctx.user.role !== 'admin') throw new TRPCError({ code: 'FORBIDDEN', message: 'Apenas administradores podem criar espaços' });
        return createEspaco(input, ctx.user.id);
      }),

    update: protectedProcedure
      .input(z.object({
        espacoId: z.number(),
        name: z.string().min(1).optional(),
        description: z.string().optional(),
        color: z.string().optional(),
      }))
      .mutation(async ({ input, ctx }) => {
        const espaco = await getEspacoById(input.espacoId);
        if (!espaco) throw new TRPCError({ code: 'NOT_FOUND' });
        if (espaco.ownerId !== ctx.user.id && ctx.user.role !== 'admin') {
          throw new TRPCError({ code: 'FORBIDDEN', message: 'Apenas o dono ou admins podem editar este espaço' });
        }
        return updateEspaco(input.espacoId, { name: input.name, description: input.description, color: input.color });
      }),

    delete: protectedProcedure
      .input(z.object({ espacoId: z.number() }))
      .mutation(async ({ input, ctx }) => {
        const espaco = await getEspacoById(input.espacoId);
        if (!espaco) throw new TRPCError({ code: 'NOT_FOUND' });
        if (espaco.ownerId !== ctx.user.id && ctx.user.role !== 'admin') {
          throw new TRPCError({ code: 'FORBIDDEN', message: 'Apenas o dono ou admins podem excluir este espaço' });
        }
        return deleteEspaco(input.espacoId);
      }),

    getMembers: protectedProcedure
      .input(z.object({ espacoId: z.number() }))
      .query(({ input }) => getEspacoMembros(input.espacoId)),

    addMember: protectedProcedure
      .input(z.object({
        espacoId: z.number(),
        userId: z.number(),
        role: z.enum(['owner', 'admin', 'member']).default('member'),
      }))
      .mutation(async ({ input, ctx }) => {
        const espaco = await getEspacoById(input.espacoId);
        if (!espaco) throw new TRPCError({ code: 'NOT_FOUND' });
        if (espaco.ownerId !== ctx.user.id && ctx.user.role !== 'admin') {
          throw new TRPCError({ code: 'FORBIDDEN' });
        }
        return addEspacoMembro(input.espacoId, input.userId, input.role);
      }),

    removeMember: protectedProcedure
      .input(z.object({ espacoId: z.number(), userId: z.number() }))
      .mutation(async ({ input, ctx }) => {
        const espaco = await getEspacoById(input.espacoId);
        if (!espaco) throw new TRPCError({ code: 'NOT_FOUND' });
        if (espaco.ownerId !== ctx.user.id && ctx.user.role !== 'admin') {
          throw new TRPCError({ code: 'FORBIDDEN' });
        }
        return removeEspacoMembro(input.espacoId, input.userId);
      }),

    getListas: protectedProcedure
      .input(z.object({ espacoId: z.number() }))
      .query(({ input }) => getEspacoListas(input.espacoId)),

    createLista: protectedProcedure
      .input(z.object({
        espacoId: z.number(),
        name: z.string().min(1, 'Nome da lista é obrigatório'),
        description: z.string().optional(),
      }))
      .mutation(async ({ input, ctx }) => {
        const espaco = await getEspacoById(input.espacoId);
        if (!espaco) throw new TRPCError({ code: 'NOT_FOUND' });
        const membros = await getEspacoMembros(input.espacoId);
        const userRole = membros.find(m => m.userId === ctx.user.id)?.role;
        if (!userRole && ctx.user.role !== 'admin') {
          throw new TRPCError({ code: 'FORBIDDEN', message: 'Você não é membro deste espaço' });
        }
        if (userRole === 'member' && ctx.user.role !== 'admin') {
          throw new TRPCError({ code: 'FORBIDDEN', message: 'Apenas donos e admins do espaço podem criar listas' });
        }
        return createLista({ name: input.name, description: input.description, espacoId: input.espacoId, ownerId: ctx.user.id });
      }),
  }),
});

export type AppRouter = typeof appRouter;
