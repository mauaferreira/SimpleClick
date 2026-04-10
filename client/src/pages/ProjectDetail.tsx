import { useRoute } from "wouter";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, ArrowLeft, Plus, Trash2, Users } from "lucide-react";
import { Link } from "wouter";
import { toast } from "sonner";
import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export default function ProjectDetail() {
  const [, params] = useRoute("/espacos/:espacoId/listas/:projectId");
  const projectId = parseInt(params?.projectId || "0");
  const espacoId = parseInt(params?.espacoId || "0");
  const [openDialog, setOpenDialog] = useState(false);
  const [newTaskTitle, setNewTaskTitle] = useState("");
  const [newTaskDescription, setNewTaskDescription] = useState("");
  const [newTaskPriority, setNewTaskPriority] = useState("medium");

  const { data: project, isLoading: projectLoading, refetch: refetchProject } = trpc.projects.getById.useQuery(
    { projectId },
    { enabled: projectId > 0 }
  );

  const { data: tasks = [], isLoading: tasksLoading, refetch: refetchTasks } = trpc.tasks.listByProject.useQuery(
    { projectId },
    { enabled: projectId > 0 }
  );

  const createTaskMutation = trpc.tasks.create.useMutation();
  const deleteProjectMutation = trpc.projects.delete.useMutation();

  const handleCreateTask = async () => {
    if (!newTaskTitle.trim()) {
      toast.error("Título da tarefa é obrigatório");
      return;
    }

    try {
      await createTaskMutation.mutateAsync({
        projectId,
        title: newTaskTitle,
        description: newTaskDescription,
        status: "todo",
        priority: newTaskPriority as any,
      });
      toast.success("Tarefa criada!");
      setNewTaskTitle("");
      setNewTaskDescription("");
      setNewTaskPriority("medium");
      setOpenDialog(false);
      refetchTasks();
    } catch (error: any) {
      toast.error(error.message || "Erro ao criar tarefa");
    }
  };

  const handleDeleteProject = async () => {
    if (!confirm("Tem certeza que deseja excluir esta lista?")) return;

    try {
      await deleteProjectMutation.mutateAsync({ projectId });
      toast.success("Lista excluída!");
      window.location.href = "/";
    } catch (error: any) {
      toast.error(error.message || "Erro ao excluir lista");
    }
  };

  const STATUS_LABELS: Record<string, string> = {
    "todo": "A fazer",
    "in_progress": "Em andamento",
    "in_review": "Em revisão",
    "done": "Concluído",
  };

  const PRIORITY_LABELS: Record<string, string> = {
    "low": "Baixa",
    "medium": "Média",
    "high": "Alta",
    "urgent": "Urgente",
  };

  if (projectLoading) {
    return (
      <div className="flex h-full items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-accent" />
      </div>
    );
  }

  if (!project) {
    return (
      <div className="p-8 space-y-4">
        <Link href="/">
          <Button variant="outline">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Voltar
          </Button>
        </Link>
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <p className="text-muted-foreground">Lista não encontrada</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link href={`/espacos/${espacoId}/listas/${projectId}/kanban`}>
            <Button variant="outline">
              Ver Kanban
            </Button>
          </Link>
        </div>
        <div className="flex gap-2">
          <Link href={`/espacos/${espacoId}/listas/${projectId}/members`}>
            <Button variant="outline">
              <Users className="mr-2 h-4 w-4" />
              Membros do Espaço
            </Button>
          </Link>
          <Button
            variant="destructive"
            onClick={handleDeleteProject}
            disabled={deleteProjectMutation.isPending}
          >
            <Trash2 className="mr-2 h-4 w-4" />
            Excluir Lista
          </Button>
        </div>
      </div>

      {/* Project Info */}
      <Card>
        <CardHeader>
          <CardTitle className="text-2xl">{project.name}</CardTitle>
          {project.description && (
            <CardDescription className="mt-2">{project.description}</CardDescription>
          )}
        </CardHeader>
      </Card>

      {/* Tasks Section */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">Tarefas ({tasks.length})</h2>
          <Dialog open={openDialog} onOpenChange={setOpenDialog}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="mr-2 h-4 w-4" />
                Nova Tarefa
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Nova Tarefa</DialogTitle>
                <DialogDescription>Crie uma nova tarefa para esta lista</DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="task-title">Título</Label>
                  <Input
                    id="task-title"
                    placeholder="Título da tarefa"
                    value={newTaskTitle}
                    onChange={(e) => setNewTaskTitle(e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="task-description">Descrição</Label>
                  <Textarea
                    id="task-description"
                    placeholder="Descrição da tarefa"
                    value={newTaskDescription}
                    onChange={(e) => setNewTaskDescription(e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="task-priority">Prioridade</Label>
                  <Select value={newTaskPriority} onValueChange={setNewTaskPriority}>
                    <SelectTrigger id="task-priority">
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

        {tasksLoading ? (
          <div className="flex justify-center py-8">
            <Loader2 className="h-6 w-6 animate-spin text-accent" />
          </div>
        ) : tasks.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <p className="text-muted-foreground">Nenhuma tarefa nesta lista</p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {tasks.map((task: any) => (
              <Link key={task.id} href={`/espacos/${espacoId}/listas/${projectId}/tarefas/${task.id}`}>
                <Card className="p-4 cursor-pointer hover:shadow-lg transition-shadow">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <h3 className="font-medium text-foreground hover:text-accent">{task.title}</h3>
                      {task.description && (
                        <p className="mt-1 text-sm text-muted-foreground line-clamp-2">{task.description}</p>
                      )}
                      <div className="mt-3 flex flex-wrap gap-2">
                        <span className={`status-badge status-${task.status}`}>
                          {STATUS_LABELS[task.status]}
                        </span>
                        <span className={`priority-${task.priority} text-xs font-medium`}>
                          {PRIORITY_LABELS[task.priority]}
                        </span>
                        {task.dueDate && (
                          <span className="text-xs text-muted-foreground">
                            Vence: {new Date(task.dueDate).toLocaleDateString("pt-BR")}
                          </span>
                        )}
                      </div>
                    </div>
                    {task.subtasks && task.subtasks.length > 0 && (
                      <div className="ml-4 text-right">
                        <p className="text-sm font-medium">
                          {task.subtasks.filter((s: any) => s.status === "done").length}/{task.subtasks.length}
                        </p>
                        <p className="text-xs text-muted-foreground">subtarefas</p>
                      </div>
                    )}
                  </div>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
