import { useRoute, Link, useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, ArrowLeft, Trash2, Check, X } from "lucide-react";
import SubtasksPanel from "@/components/SubtasksPanel";
import CommentsSection from "@/components/CommentsSection";
import WorkloadSection from "@/components/WorkloadSection";
import { toast } from "sonner";
import { useState, useRef, useEffect } from "react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const STATUS_LABELS: Record<string, string> = {
  todo: "A fazer",
  in_progress: "Em andamento",
  in_review: "Em revisão",
  done: "Concluído",
};

const STATUS_COLORS: Record<string, string> = {
  todo: "bg-slate-100 text-slate-700 border-slate-300",
  in_progress: "bg-blue-100 text-blue-700 border-blue-300",
  in_review: "bg-amber-100 text-amber-700 border-amber-300",
  done: "bg-green-100 text-green-700 border-green-300",
};

const PRIORITY_LABELS: Record<string, string> = {
  low: "Baixa",
  medium: "Média",
  high: "Alta",
  urgent: "Urgente",
};

const PRIORITY_COLORS: Record<string, string> = {
  low: "bg-blue-100 text-blue-700 border-blue-300",
  medium: "bg-yellow-100 text-yellow-700 border-yellow-300",
  high: "bg-orange-100 text-orange-700 border-orange-300",
  urgent: "bg-red-100 text-red-700 border-red-300",
};

export default function TaskDetail() {
  const [, params] = useRoute("/espacos/:espacoId/listas/:projectId/tarefas/:taskId");
  const [, navigate] = useLocation();
  const projectId = parseInt(params?.projectId || "0");
  const espacoId = parseInt(params?.espacoId || "0");
  const taskId = parseInt(params?.taskId || "0");
  const [refreshKey, setRefreshKey] = useState(0);

  // Inline edit states
  const [editingTitle, setEditingTitle] = useState(false);
  const [editingDescription, setEditingDescription] = useState(false);
  const [titleValue, setTitleValue] = useState("");
  const [descriptionValue, setDescriptionValue] = useState("");
  const titleInputRef = useRef<HTMLInputElement>(null);
  const descriptionRef = useRef<HTMLTextAreaElement>(null);

  const { data: task, isLoading, refetch } = trpc.tasks.getById.useQuery(
    { taskId },
    { enabled: taskId > 0 }
  );

  const { data: users } = trpc.users.list.useQuery();

  const updateTaskMutation = trpc.tasks.update.useMutation({
    onSuccess: () => {
      refetch();
      toast.success("Tarefa atualizada!");
    },
    onError: (err) => toast.error(err.message || "Erro ao atualizar tarefa"),
  });

  const deleteTaskMutation = trpc.tasks.delete.useMutation();

  // Sync local state when task loads
  useEffect(() => {
    if (task) {
      setTitleValue(task.title);
      setDescriptionValue(task.description || "");
    }
  }, [task]);

  // Autofocus on edit
  useEffect(() => {
    if (editingTitle) titleInputRef.current?.focus();
  }, [editingTitle]);

  useEffect(() => {
    if (editingDescription) descriptionRef.current?.focus();
  }, [editingDescription]);

  const saveTitle = () => {
    if (!titleValue.trim()) {
      setTitleValue(task?.title || "");
      setEditingTitle(false);
      return;
    }
    if (titleValue.trim() !== task?.title) {
      updateTaskMutation.mutate({ taskId, title: titleValue.trim() });
    }
    setEditingTitle(false);
  };

  const saveDescription = () => {
    if (descriptionValue !== (task?.description || "")) {
      updateTaskMutation.mutate({ taskId, description: descriptionValue });
    }
    setEditingDescription(false);
  };

  const handleDeleteTask = async () => {
    if (!confirm("Tem certeza que deseja excluir esta tarefa?")) return;
    try {
      await deleteTaskMutation.mutateAsync({ taskId });
      toast.success("Tarefa excluída!");
      navigate(`/espacos/${espacoId}/listas/${projectId}`);
    } catch (error: any) {
      toast.error(error.message || "Erro ao excluir tarefa");
    }
  };

  if (isLoading) {
    return (
      <div className="flex h-full items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-accent" />
      </div>
    );
  }

  if (!task) {
    return (
      <div className="p-8 space-y-4">
        <Link href={`/espacos/${espacoId}/listas/${projectId}`}>
          <Button variant="outline">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Voltar
          </Button>
        </Link>
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <p className="text-muted-foreground">Tarefa não encontrada</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const assignedUser = users?.find((u: any) => u.id === task.assignedToId);

  return (
    <div className="space-y-6 p-8 max-w-6xl mx-auto">
      {/* Header and Actions */}
      <div className="flex items-center justify-between">
        <Link href={`/espacos/${espacoId}/listas/${projectId}`}>
          <Button variant="ghost" className="pl-0 hover:bg-transparent">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Voltar para Lista
          </Button>
        </Link>
        <Button
          variant="destructive"
          size="sm"
          onClick={handleDeleteTask}
          disabled={deleteTaskMutation.isPending}
        >
          <Trash2 className="mr-2 h-4 w-4" />
          Excluir Tarefa
        </Button>
      </div>

      {/* Task Details Layout */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-5">
          {/* Title – editable inline */}
          <Card>
            <CardContent className="pt-5 pb-4">
              {editingTitle ? (
                <div className="flex items-center gap-2">
                  <input
                    ref={titleInputRef}
                    className="flex-1 text-2xl font-bold bg-transparent border-b-2 border-accent outline-none py-1"
                    value={titleValue}
                    onChange={(e) => setTitleValue(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") saveTitle();
                      if (e.key === "Escape") {
                        setTitleValue(task.title);
                        setEditingTitle(false);
                      }
                    }}
                    onBlur={saveTitle}
                  />
                  <Button size="icon" variant="ghost" onClick={saveTitle} className="h-8 w-8 text-green-600">
                    <Check className="h-4 w-4" />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-8 w-8 text-muted-foreground"
                    onClick={() => {
                      setTitleValue(task.title);
                      setEditingTitle(false);
                    }}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              ) : (
                <h1
                  className="text-2xl font-bold cursor-pointer hover:bg-muted/40 rounded px-1 -mx-1 py-1 transition-colors"
                  title="Clique para editar o título"
                  onClick={() => setEditingTitle(true)}
                >
                  {task.title}
                </h1>
              )}

              {/* Description – editable inline */}
              <div className="mt-3">
                {editingDescription ? (
                  <div className="space-y-2">
                    <textarea
                      ref={descriptionRef}
                      className="w-full text-sm text-muted-foreground bg-transparent border border-accent rounded p-2 outline-none resize-none min-h-[80px]"
                      value={descriptionValue}
                      onChange={(e) => setDescriptionValue(e.target.value)}
                      onBlur={saveDescription}
                      onKeyDown={(e) => {
                        if (e.key === "Escape") {
                          setDescriptionValue(task.description || "");
                          setEditingDescription(false);
                        }
                      }}
                      placeholder="Adicione uma descrição..."
                    />
                    <div className="flex gap-2">
                      <Button size="sm" onClick={saveDescription} className="h-7 text-xs">
                        <Check className="h-3 w-3 mr-1" /> Salvar
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-7 text-xs"
                        onClick={() => {
                          setDescriptionValue(task.description || "");
                          setEditingDescription(false);
                        }}
                      >
                        <X className="h-3 w-3 mr-1" /> Cancelar
                      </Button>
                    </div>
                  </div>
                ) : (
                  <p
                    className="text-sm text-muted-foreground cursor-pointer hover:bg-muted/40 rounded px-1 -mx-1 py-1 transition-colors min-h-[28px]"
                    title="Clique para editar a descrição"
                    onClick={() => setEditingDescription(true)}
                  >
                    {task.description || (
                      <span className="italic opacity-50">Adicione uma descrição...</span>
                    )}
                  </p>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Subtasks */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Subtarefas</CardTitle>
            </CardHeader>
            <CardContent>
              <SubtasksPanel
                key={refreshKey}
                taskId={taskId}
                subtasks={task.subtasks || []}
                onRefresh={() => {
                  refetch();
                  setRefreshKey((k) => k + 1);
                }}
              />
            </CardContent>
          </Card>

          {/* Workload */}
          <WorkloadSection taskId={taskId} />

          {/* Comments */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Comentários</CardTitle>
            </CardHeader>
            <CardContent>
              <CommentsSection taskId={taskId} />
            </CardContent>
          </Card>
        </div>

        {/* Sidebar – all inline editable */}
        <div className="space-y-3">
          {/* Status */}
          <Card>
            <CardContent className="pt-4 pb-3">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">Status</p>
              <Select
                value={task.status}
                onValueChange={(val) =>
                  updateTaskMutation.mutate({ taskId, status: val as any })
                }
              >
                <SelectTrigger className={`border text-sm font-medium ${STATUS_COLORS[task.status]}`}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="todo">A fazer</SelectItem>
                  <SelectItem value="in_progress">Em andamento</SelectItem>
                  <SelectItem value="in_review">Em revisão</SelectItem>
                  <SelectItem value="done">Concluído</SelectItem>
                </SelectContent>
              </Select>
            </CardContent>
          </Card>

          {/* Priority */}
          <Card>
            <CardContent className="pt-4 pb-3">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">Prioridade</p>
              <Select
                value={task.priority}
                onValueChange={(val) =>
                  updateTaskMutation.mutate({ taskId, priority: val as any })
                }
              >
                <SelectTrigger className={`border text-sm font-medium ${PRIORITY_COLORS[task.priority]}`}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="low">Baixa</SelectItem>
                  <SelectItem value="medium">Média</SelectItem>
                  <SelectItem value="high">Alta</SelectItem>
                  <SelectItem value="urgent">Urgente</SelectItem>
                </SelectContent>
              </Select>
            </CardContent>
          </Card>

          {/* Responsible */}
          <Card>
            <CardContent className="pt-4 pb-3">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">Responsável</p>
              <Select
                value={task.assignedToId?.toString() ?? "none"}
                onValueChange={(val) =>
                  updateTaskMutation.mutate({
                    taskId,
                    assignedToId: val === "none" ? null : parseInt(val),
                  })
                }
              >
                <SelectTrigger className="text-sm">
                  <SelectValue placeholder="Sem responsável" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Sem responsável</SelectItem>
                  {users?.map((u: any) => (
                    <SelectItem key={u.id} value={u.id.toString()}>
                      {u.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {assignedUser && (
                <p className="text-xs text-muted-foreground mt-1.5">👤 {assignedUser.name}</p>
              )}
            </CardContent>
          </Card>

          {/* Due Date */}
          <Card>
            <CardContent className="pt-4 pb-3">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">
                Data de Vencimento
              </p>
              <input
                type="date"
                className="w-full text-sm border border-input rounded-md px-3 py-1.5 bg-background text-foreground outline-none focus:ring-1 focus:ring-accent"
                value={
                  task.dueDate
                    ? new Date(task.dueDate).toISOString().split("T")[0]
                    : ""
                }
                onChange={(e) =>
                  updateTaskMutation.mutate({
                    taskId,
                    dueDate: e.target.value ? new Date(e.target.value) : null,
                  })
                }
              />
            </CardContent>
          </Card>

          {/* Created At */}
          {task.createdAt && (
            <Card>
              <CardContent className="pt-4 pb-3">
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1">
                  Criada em
                </p>
                <p className="text-sm text-muted-foreground">
                  {new Date(task.createdAt).toLocaleDateString("pt-BR", {
                    day: "2-digit",
                    month: "short",
                    year: "numeric",
                  })}
                </p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
