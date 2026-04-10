import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Loader2, Plus, Trash2, ChevronLeft, GripVertical } from "lucide-react";
import { useState } from "react";
import { useRoute, useLocation } from "wouter";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";

const STATUS_LABELS: Record<string, string> = {
  "todo": "A fazer",
  "in_progress": "Em andamento",
  "in_review": "Em revisão",
  "done": "Concluído",
};

const STATUS_COLORS: Record<string, string> = {
  "todo": "bg-slate-100 border-slate-300",
  "in_progress": "bg-blue-100 border-blue-300",
  "in_review": "bg-amber-100 border-amber-300",
  "done": "bg-green-100 border-green-300",
};

const STATUS_BADGE_COLORS: Record<string, string> = {
  "todo": "bg-slate-200 text-slate-800",
  "in_progress": "bg-blue-200 text-blue-800",
  "in_review": "bg-amber-200 text-amber-800",
  "done": "bg-green-200 text-green-800",
};

const PRIORITY_LABELS: Record<string, string> = {
  "low": "Baixa",
  "medium": "Média",
  "high": "Alta",
  "urgent": "Urgente",
};

const PRIORITY_COLORS: Record<string, string> = {
  "low": "bg-blue-100 text-blue-800",
  "medium": "bg-yellow-100 text-yellow-800",
  "high": "bg-orange-100 text-orange-800",
  "urgent": "bg-red-100 text-red-800",
};

const isOverdue = (dueDate: string | Date) => {
  if (!dueDate) return false;
  const due = new Date(dueDate);
  return due < new Date();
};

const formatDate = (date: string | Date) => {
  if (!date) return "";
  const d = new Date(date);
  return d.toLocaleDateString("pt-BR");
};

export default function ProjectKanban() {
  const { user } = useAuth();
  const [, params] = useRoute("/espacos/:espacoId/listas/:projectId/kanban");
  const [, navigate] = useLocation();
  const projectId = params?.projectId ? parseInt(params.projectId) : null;
  const espacoId = params?.espacoId ? parseInt(params.espacoId) : null;

  const [openDialog, setOpenDialog] = useState(false);
  const [draggedTask, setDraggedTask] = useState<any>(null);
  const [dragOverStatus, setDragOverStatus] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    priority: "medium",
    status: "todo",
    startDate: "",
    dueDate: "",
    assignedToId: "0",
  });

  const { data: project, isLoading: projectLoading, refetch: refetchProject } = trpc.projects.getById.useQuery(
    { projectId: projectId || 0 },
    { enabled: projectId !== null }
  );

  const { data: assignees } = trpc.projects.getMembers.useQuery(
    projectId ? { projectId } : { projectId: 0 },
    { enabled: projectId !== null }
  );

  const getAssignedUserName = (userId: number) => {
    return assignees?.find((a: any) => a.id === userId)?.name || "Desconhecido";
  };

  const createTaskMutation = trpc.tasks.create.useMutation();
  const updateTaskMutation = trpc.tasks.update.useMutation();
  const deleteTaskMutation = trpc.tasks.delete.useMutation();

  const statuses = ["todo", "in_progress", "in_review", "done"];

  const tasksByStatus = statuses.reduce((acc, status) => {
    acc[status] = (project?.tasks || []).filter((t: any) => t.status === status);
    return acc;
  }, {} as Record<string, any[]>);

  const handleCreateTask = async () => {
    if (!formData.title.trim() || !projectId) {
      toast.error("Título da tarefa é obrigatório");
      return;
    }

    try {
      await createTaskMutation.mutateAsync({
        projectId,
        title: formData.title,
        description: formData.description,
        status: formData.status as any || "todo",
        priority: formData.priority as any,
        dueDate: formData.dueDate ? new Date(formData.dueDate) : undefined,
        assignedToId: formData.assignedToId !== "0" ? parseInt(formData.assignedToId) : undefined,
      });
      toast.success("Tarefa criada com sucesso!");
      setFormData({ title: "", description: "", priority: "medium", status: "todo", startDate: "", dueDate: "", assignedToId: "0" });
      setOpenDialog(false);
      refetchProject();
    } catch (error: any) {
      toast.error(error.message || "Erro ao criar tarefa");
    }
  };



  const handleDragStart = (e: React.DragEvent, task: any) => {
    setDraggedTask(task);
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", task.id.toString());
  };

  const handleDragOver = (e: React.DragEvent, status: string) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    setDragOverStatus(status);
  };

  const handleDragLeave = () => {
    setDragOverStatus(null);
  };

  const handleDrop = async (e: React.DragEvent, status: string) => {
    e.preventDefault();
    setDragOverStatus(null);

    if (!draggedTask || draggedTask.status === status) {
      setDraggedTask(null);
      return;
    }

    try {
      await updateTaskMutation.mutateAsync({
        taskId: draggedTask.id,
        status: status as any,
      });
      toast.success("Tarefa movida com sucesso!");
      setDraggedTask(null);
      refetchProject();
    } catch (error: any) {
      toast.error(error.message || "Erro ao mover tarefa");
      setDraggedTask(null);
    }
  };

  const handleDeleteTask = async (taskId: number) => {
    if (!confirm("Tem certeza que deseja excluir esta tarefa?")) return;

    try {
      await deleteTaskMutation.mutateAsync({ taskId });
      toast.success("Tarefa excluída!");
      refetchProject();
    } catch (error: any) {
      toast.error(error.message || "Erro ao excluir tarefa");
    }
  };

  if (!projectId || projectLoading) {
    return (
      <div className="flex h-full items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-accent" />
      </div>
    );
  }

  if (!project) {
    return (
      <div className="flex h-full items-center justify-center">
        <p className="text-muted-foreground">Projeto não encontrado</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate(`/espacos/${espacoId}/listas/${projectId}`)}
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <div>
            <h1 className="text-3xl font-bold text-foreground">{project.name}</h1>
            {project.description && (
              <p className="mt-1 text-muted-foreground">{project.description}</p>
            )}
          </div>
        </div>
        <Dialog open={openDialog} onOpenChange={setOpenDialog}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              Nova Tarefa
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Criar Nova Tarefa</DialogTitle>
              <DialogDescription>Adicione uma nova tarefa à lista</DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label htmlFor="title">Título</Label>
                <Input
                  id="title"
                  placeholder="Título da tarefa"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                />
              </div>
              <div>
                <Label htmlFor="description">Descrição</Label>
                <Textarea
                  id="description"
                  placeholder="Descrição da tarefa"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="priority">Prioridade</Label>
                  <Select value={formData.priority} onValueChange={(val) => setFormData({ ...formData, priority: val })}>
                    <SelectTrigger id="priority">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="low">Baixa</SelectItem>
                      <SelectItem value="medium">Média</SelectItem>
                      <SelectItem value="high">Alta</SelectItem>
                      <SelectItem value="urgent">Urgente</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="dueDate">Data de Vencimento</Label>
                  <Input
                    id="dueDate"
                    type="date"
                    value={formData.dueDate}
                    onChange={(e) => setFormData({ ...formData, dueDate: e.target.value })}
                  />
                </div>
              </div>
              <div>
                <Label htmlFor="assignedTo">Responsável</Label>
                <Select value={formData.assignedToId} onValueChange={(val) => setFormData({ ...formData, assignedToId: val })}>
                  <SelectTrigger id="assignedTo">
                    <SelectValue placeholder="Selecione um responsável" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="0">Sem responsável</SelectItem>
                    {assignees && assignees.map((assignee: any) => (
                      <SelectItem key={assignee.id} value={assignee.id.toString()}>
                        {assignee.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <Button
                onClick={handleCreateTask}
                disabled={createTaskMutation.isPending}
                className="w-full"
              >
                {createTaskMutation.isPending ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Criando...
                  </>
                ) : (
                  "Criar Tarefa"
                )}
              </Button>
            </div>
          </DialogContent>
        </Dialog>

      </div>

      {/* Kanban Board */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        {statuses.map((status) => (
          <div
            key={status}
            className={`rounded-lg border-2 p-4 min-h-96 transition-colors ${
              dragOverStatus === status
                ? "bg-opacity-50 border-accent bg-accent"
                : STATUS_COLORS[status]
            }`}
            onDragOver={(e) => handleDragOver(e, status)}
            onDragLeave={handleDragLeave}
            onDrop={(e) => handleDrop(e, status)}
          >
            <div className="mb-4">
              <h3 className="font-semibold text-foreground">
                {STATUS_LABELS[status]}
              </h3>
              <p className="text-sm text-muted-foreground">
                {tasksByStatus[status].length} tarefa{tasksByStatus[status].length !== 1 ? "s" : ""}
              </p>
            </div>

            <div className="space-y-3">
              {tasksByStatus[status].map((task: any) => (
                <div
                  key={task.id}
                  className={`p-3 rounded-md border shadow-sm cursor-grab active:cursor-grabbing bg-card hover:border-accent/40 ${
                    draggedTask?.id === task.id ? "opacity-50" : "opacity-100"
                  } ${isOverdue(task.dueDate) && task.status !== "done" ? "border-red-200" : "border-border"}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    navigate(`/espacos/${espacoId}/listas/${projectId}/tarefas/${task.id}`);
                  }}
                  draggable
                  onDragStart={(e) => handleDragStart(e, task)}
                  onDragEnd={() => setDraggedTask(null)}
                >
                  <div className="space-y-2">
                    <div className="flex items-start gap-2">
                      <GripVertical className="h-4 w-4 mt-1 text-muted-foreground flex-shrink-0" />
                      <div className="flex-1">
                        <p className="font-medium text-sm text-foreground line-clamp-2 hover:text-accent hover:underline decoration-1 underline-offset-2 transition-colors">
                          {task.title}
                        </p>
                      </div>

                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-6 w-6 p-0 flex-shrink-0 text-red-500 hover:text-red-700 hover:bg-red-50"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteTask(task.id);
                        }}
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </div>
                    {task.description && (
                      <p className="text-xs text-muted-foreground line-clamp-2">
                        {task.description}
                      </p>
                    )}
                    <div className="flex flex-col gap-2 pt-2">
                      <div className="flex flex-wrap gap-1">
                        <span className={`text-xs font-medium px-2 py-1 rounded ${STATUS_BADGE_COLORS[task.status]}`}>
                          {STATUS_LABELS[task.status]}
                        </span>
                        <span className={`text-xs font-medium px-2 py-1 rounded ${PRIORITY_COLORS[task.priority]}`}>
                          {PRIORITY_LABELS[task.priority]}
                        </span>
                        {task.assignedToId && (
                           <span className="px-2 py-1 rounded text-xs font-medium bg-indigo-100 text-indigo-800">
                             👤 {getAssignedUserName(task.assignedToId)}
                           </span>
                        )}
                        {task.startDate && (
                          <span className="text-xs text-muted-foreground bg-gray-50 px-2 py-1 rounded">
                            📅 {formatDate(task.startDate)}
                          </span>
                        )}
                        {task.dueDate && (
                          <span className={`text-xs px-2 py-1 rounded font-medium ${isOverdue(task.dueDate) ? "bg-red-50 text-red-600" : "bg-gray-50 text-muted-foreground"}`}>
                            {isOverdue(task.dueDate) ? "⚠️ Vencida: " : "📌 "} {formatDate(task.dueDate)}
                          </span>
                        )}
                      </div>
                    </div>
                    {task.subtasks && task.subtasks.length > 0 && (
                      <div className="pt-2 border-t">
                        <p className="text-xs text-muted-foreground">
                          ✓ {task.subtasks.filter((s: any) => s.status === "done").length}/{task.subtasks.length} subtarefas
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
