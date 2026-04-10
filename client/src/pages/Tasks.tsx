import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Loader2, CheckSquare2, AlertCircle, Plus, Trash2, X, ChevronDown, Edit2 } from "lucide-react";
import { useState } from "react";
import { Link } from "wouter";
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

const STATUS_COLORS: Record<string, string> = {
  "todo": "bg-gray-100 text-gray-800",
  "in_progress": "bg-blue-100 text-blue-800",
  "in_review": "bg-purple-100 text-purple-800",
  "done": "bg-green-100 text-green-800",
};

export default function Tasks() {
  const { user } = useAuth();
  const [selectedProject, setSelectedProject] = useState<number | null>(null);
  const [viewMode, setViewMode] = useState<"list" | "kanban">("list");
  const [openDialog, setOpenDialog] = useState(false);
  const [openEditDialog, setOpenEditDialog] = useState(false);
  const [projectDropdownOpen, setProjectDropdownOpen] = useState(false);
  const [filterStatus, setFilterStatus] = useState<string | null>(null);
  const [filterPriority, setFilterPriority] = useState<string | null>(null);
  const [filterAssignedTo, setFilterAssignedTo] = useState<number | null>(null);
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    priority: "medium",
    status: "todo",
    startDate: "",
    dueDate: "",
    assignedToId: "0",
  });
  const [editingTaskId, setEditingTaskId] = useState<number | null>(null);

  const statuses = ["todo", "in_progress", "in_review", "done"];

  const { data: projects } = trpc.projects.list.useQuery();
  const { data: tasks } = trpc.tasks.listByProject.useQuery(
    selectedProject ? { projectId: selectedProject } : { projectId: 0 },
    { enabled: !!selectedProject }
  );
  const { data: assignees } = trpc.projects.getMembers.useQuery(
    selectedProject ? { projectId: selectedProject } : { projectId: 0 },
    { enabled: !!selectedProject }
  );

  const createTaskMutation = trpc.tasks.create.useMutation();
  const updateTaskMutation = trpc.tasks.update.useMutation();
  const deleteTaskMutation = trpc.tasks.delete.useMutation();

  const selectedProjectName = projects?.find((p: any) => p.id === selectedProject)?.name;

  const tasksByStatus = statuses.reduce((acc, status) => {
    acc[status] = (tasks || []).filter((task: any) => {
      let matches = task.status === status;
      if (filterStatus && filterStatus !== status) matches = false;
      if (filterPriority && task.priority !== filterPriority) matches = false;
      if (filterAssignedTo && task.assignedToId !== filterAssignedTo) matches = false;
      return matches;
    });
    return acc;
  }, {} as Record<string, any[]>);

  const filteredTasks = (tasks || []).filter((task: any) => {
    let matches = true;
    if (filterStatus && task.status !== filterStatus) matches = false;
    if (filterPriority && task.priority !== filterPriority) matches = false;
    if (filterAssignedTo && task.assignedToId !== filterAssignedTo) matches = false;
    return matches;
  });

  const getAssignedUserName = (userId: number) => {
    return assignees?.find((a: any) => a.id === userId)?.name || "Desconhecido";
  };

  const formatDate = (date: string | Date) => {
    if (!date) return "";
    const d = new Date(date);
    return d.toLocaleDateString("pt-BR");
  };

  const isOverdue = (dueDate: string | Date) => {
    if (!dueDate) return false;
    const due = new Date(dueDate);
    return due < new Date();
  };

  const handleCreateTask = async () => {
    if (!formData.title.trim() || !selectedProject) {
      toast.error("Preencha o título da tarefa");
      return;
    }

    try {
      await createTaskMutation.mutateAsync({
        projectId: selectedProject,
        title: formData.title,
        description: formData.description,
        priority: formData.priority as any,
        status: formData.status as any,
        dueDate: formData.dueDate ? new Date(formData.dueDate) : undefined,
        assignedToId: formData.assignedToId !== "0" ? parseInt(formData.assignedToId) : undefined,
      });

      setFormData({
        title: "",
        description: "",
        priority: "medium",
        status: "todo",
        startDate: "",
        dueDate: "",
        assignedToId: "0",
      });
      setOpenDialog(false);
      toast.success("Tarefa criada com sucesso");
    } catch (error) {
      toast.error("Erro ao criar tarefa");
    }
  };

  const handleUpdateTask = async () => {
    if (!editingTaskId || !formData.title.trim()) {
      toast.error("Preencha o título da tarefa");
      return;
    }

    try {
      await updateTaskMutation.mutateAsync({
        taskId: editingTaskId,
        title: formData.title,
        description: formData.description,
        priority: formData.priority as any,
        status: formData.status as any,
        dueDate: formData.dueDate ? new Date(formData.dueDate) : undefined,
        assignedToId: formData.assignedToId !== "0" ? parseInt(formData.assignedToId) : undefined,
      });

      setFormData({
        title: "",
        description: "",
        priority: "medium",
        status: "todo",
        startDate: "",
        dueDate: "",
        assignedToId: "0",
      });
      setEditingTaskId(null);
      setOpenEditDialog(false);
      toast.success("Tarefa atualizada com sucesso");
    } catch (error) {
      toast.error("Erro ao atualizar tarefa");
    }
  };

  const handleDeleteTask = async (taskId: number) => {
    if (!confirm("Tem certeza que deseja deletar esta tarefa?")) return;

    try {
      await deleteTaskMutation.mutateAsync({ taskId });
      toast.success("Tarefa deletada com sucesso");
    } catch (error) {
      toast.error("Erro ao deletar tarefa");
    }
  };

  const openEditModal = (task: any) => {
    setEditingTaskId(task.id);
    setFormData({
      title: task.title,
      description: task.description,
      priority: task.priority,
      status: task.status,
      startDate: task.startDate ? new Date(task.startDate).toISOString().split("T")[0] : "",
      dueDate: task.dueDate ? new Date(task.dueDate).toISOString().split("T")[0] : "",
      assignedToId: task.assignedToId ? task.assignedToId.toString() : "0",
    });
    setOpenEditDialog(true);
  };

  const handleUpdateTaskStatus = async (taskId: number, newStatus: string) => {
    try {
      const task = tasks?.find((t: any) => t.id === taskId);
      if (!task) return;

      await updateTaskMutation.mutateAsync({
        taskId,
        title: task.title,
        description: task.description,
        priority: task.priority,
        status: newStatus as any,
        dueDate: task.dueDate,
        assignedToId: task.assignedToId,
      });

      toast.success("Tarefa movida com sucesso");
    } catch (error) {
      toast.error("Erro ao mover tarefa");
    }
  };

  if (!user) {
    return (
      <div className="flex h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6 p-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Tarefas</h1>
          <p className="text-muted-foreground">Visualize e gerencie todas as suas tarefas</p>
        </div>
        <div className="flex gap-2">
          <Button
            variant={viewMode === "list" ? "default" : "outline"}
            onClick={() => setViewMode("list")}
          >
            Lista
          </Button>
          <Button
            variant={viewMode === "kanban" ? "default" : "outline"}
            onClick={() => setViewMode("kanban")}
          >
            Kanban
          </Button>
        </div>
      </div>

      {/* Project Selection Dropdown */}
      {projects && projects.length > 0 ? (
        <div className="space-y-4">
          <div className="relative">
            <button
              onClick={() => setProjectDropdownOpen(!projectDropdownOpen)}
              className="w-full md:w-64 flex items-center justify-between px-4 py-2 border border-border rounded-lg bg-background text-foreground hover:bg-accent/10 transition-colors"
            >
              <span className="font-medium">{selectedProjectName || "Selecione um Projeto"}</span>
              <ChevronDown className={`h-4 w-4 transition-transform ${projectDropdownOpen ? "rotate-180" : ""}`} />
            </button>
            
            {projectDropdownOpen && (
              <div className="absolute top-full left-0 mt-2 w-full md:w-64 bg-background border border-border rounded-lg shadow-lg z-50">
                <div className="max-h-64 overflow-y-auto">
                  {projects.map((project: any) => (
                    <button
                      key={project.id}
                      onClick={() => {
                        setSelectedProject(project.id);
                        setProjectDropdownOpen(false);
                        setFilterStatus(null);
                        setFilterPriority(null);
                        setFilterAssignedTo(null);
                      }}
                      className={`w-full text-left px-4 py-2 hover:bg-accent/10 transition-colors ${
                        selectedProject === project.id ? "bg-accent/20 font-medium" : ""
                      }`}
                    >
                      {project.name}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Tasks View */}
          {selectedProject && (
            <div className="space-y-4">
              {/* Filters */}
              <div className="flex flex-wrap gap-2 items-center">
                <span className="text-sm font-medium text-muted-foreground">Filtros:</span>
                
                {/* Status Filter Tags */}
                <div className="flex flex-wrap gap-2">
                  {statuses.map((status) => (
                    <button
                      key={status}
                      onClick={() => setFilterStatus(filterStatus === status ? null : status)}
                      className={`px-3 py-1 rounded-full text-xs font-medium transition-all ${
                        filterStatus === status
                          ? `${STATUS_COLORS[status]} ring-2 ring-offset-1`
                          : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                      }`}
                    >
                      {STATUS_LABELS[status]}
                      {filterStatus === status && <X className="inline ml-1 h-3 w-3" />}
                    </button>
                  ))}
                </div>

                {/* Priority Filter Tags */}
                <div className="flex flex-wrap gap-2">
                  {Object.keys(PRIORITY_LABELS).map((priority) => (
                    <button
                      key={priority}
                      onClick={() => setFilterPriority(filterPriority === priority ? null : priority)}
                      className={`px-3 py-1 rounded-full text-xs font-medium transition-all ${
                        filterPriority === priority
                          ? `${PRIORITY_COLORS[priority]} ring-2 ring-offset-1`
                          : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                      }`}
                    >
                      {PRIORITY_LABELS[priority]}
                      {filterPriority === priority && <X className="inline ml-1 h-3 w-3" />}
                    </button>
                  ))}
                </div>

                {/* Assignee Filter Tags */}
                {assignees && assignees.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {assignees.map((assignee: any) => (
                      <button
                        key={assignee.id}
                        onClick={() => setFilterAssignedTo(filterAssignedTo === assignee.id ? null : assignee.id)}
                        className={`px-3 py-1 rounded-full text-xs font-medium transition-all ${
                          filterAssignedTo === assignee.id
                            ? "bg-indigo-100 text-indigo-800 ring-2 ring-offset-1"
                            : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                        }`}
                      >
                        {assignee.name}
                        {filterAssignedTo === assignee.id && <X className="inline ml-1 h-3 w-3" />}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Create Task Button */}
              <div className="flex justify-between items-center">
                <span className="text-sm font-medium text-muted-foreground">
                  Tarefas do Projeto ({filteredTasks.length})
                </span>
                <Dialog open={openDialog} onOpenChange={setOpenDialog}>
                  <DialogTrigger asChild>
                    <Button className="gap-2">
                      <Plus className="h-4 w-4" />
                      Nova Tarefa
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="max-w-lg">
                    <DialogHeader>
                      <DialogTitle>Criar Tarefa</DialogTitle>
                      <DialogDescription>Adicione uma nova tarefa ao projeto</DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4 max-h-96 overflow-y-auto">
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
                          <Label htmlFor="status">Status</Label>
                          <Select value={formData.status} onValueChange={(val) => setFormData({ ...formData, status: val })}>
                            <SelectTrigger id="status">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="todo">A fazer</SelectItem>
                              <SelectItem value="in_progress">Em andamento</SelectItem>
                              <SelectItem value="in_review">Em revisão</SelectItem>
                              <SelectItem value="done">Concluído</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <Label htmlFor="startDate">Data de Início</Label>
                          <Input
                            id="startDate"
                            type="date"
                            value={formData.startDate}
                            onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                          />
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

              {/* Edit Task Modal */}
              <Dialog open={openEditDialog} onOpenChange={setOpenEditDialog}>
                <DialogContent className="max-w-lg">
                  <DialogHeader>
                    <DialogTitle>Editar Tarefa</DialogTitle>
                    <DialogDescription>Atualize os dados da tarefa</DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4 max-h-96 overflow-y-auto">
                    <div>
                      <Label htmlFor="edit-title">Título</Label>
                      <Input
                        id="edit-title"
                        placeholder="Título da tarefa"
                        value={formData.title}
                        onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                      />
                    </div>
                    <div>
                      <Label htmlFor="edit-description">Descrição</Label>
                      <Textarea
                        id="edit-description"
                        placeholder="Descrição da tarefa"
                        value={formData.description}
                        onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="edit-priority">Prioridade</Label>
                        <Select value={formData.priority} onValueChange={(val) => setFormData({ ...formData, priority: val })}>
                          <SelectTrigger id="edit-priority">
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
                        <Label htmlFor="edit-status">Status</Label>
                        <Select value={formData.status} onValueChange={(val) => setFormData({ ...formData, status: val })}>
                          <SelectTrigger id="edit-status">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="todo">A fazer</SelectItem>
                            <SelectItem value="in_progress">Em andamento</SelectItem>
                            <SelectItem value="in_review">Em revisão</SelectItem>
                            <SelectItem value="done">Concluído</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="edit-startDate">Data de Início</Label>
                        <Input
                          id="edit-startDate"
                          type="date"
                          value={formData.startDate}
                          onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                        />
                      </div>
                      <div>
                        <Label htmlFor="edit-dueDate">Data de Vencimento</Label>
                        <Input
                          id="edit-dueDate"
                          type="date"
                          value={formData.dueDate}
                          onChange={(e) => setFormData({ ...formData, dueDate: e.target.value })}
                        />
                      </div>
                    </div>
                    <div>
                      <Label htmlFor="edit-assignedTo">Responsável</Label>
                      <Select value={formData.assignedToId} onValueChange={(val) => setFormData({ ...formData, assignedToId: val })}>
                        <SelectTrigger id="edit-assignedTo">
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
                      onClick={handleUpdateTask}
                      disabled={updateTaskMutation.isPending}
                      className="w-full"
                    >
                      {updateTaskMutation.isPending ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Salvando...
                        </>
                      ) : (
                        "Salvar Alterações"
                      )}
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>

              {/* List View */}
              {viewMode === "list" ? (
                <div className="space-y-3">
                  {filteredTasks.map((task: any) => (
                    <Link key={task.id} href={`/tasks/${selectedProject}/${task.id}`}>
                      <Card className="p-4 cursor-pointer hover:shadow-lg transition-shadow bg-white">
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex-1">
                            <p className="font-semibold text-foreground">{task.title}</p>
                            {task.description && (
                              <p className="mt-1 text-sm text-muted-foreground line-clamp-2">{task.description}</p>
                            )}
                            <div className="mt-3 flex flex-wrap gap-2">
                              <span className={`px-2 py-1 rounded text-xs font-medium ${STATUS_COLORS[task.status]}`}>
                                {STATUS_LABELS[task.status]}
                              </span>
                              <span className={`px-2 py-1 rounded text-xs font-medium ${PRIORITY_COLORS[task.priority]}`}>
                                {PRIORITY_LABELS[task.priority]}
                              </span>
                              {task.assignedToId && (
                                <span className="px-2 py-1 rounded text-xs font-medium bg-indigo-100 text-indigo-800">
                                  👤 {getAssignedUserName(task.assignedToId)}
                                </span>
                              )}
                              {task.startDate && (
                                <span className="text-xs text-muted-foreground">
                                  📅 Início: {formatDate(task.startDate)}
                                </span>
                              )}
                              {task.dueDate && (
                                <span className={`text-xs ${isOverdue(task.dueDate) ? "text-red-600 font-semibold" : "text-muted-foreground"}`}>
                                  {isOverdue(task.dueDate) ? "⚠️" : "📌"} Vence: {formatDate(task.dueDate)}
                                </span>
                              )}
                            </div>
                          </div>
                          <div className="ml-4 flex gap-2">
                            {task.subtasks && task.subtasks.length > 0 && (
                              <div className="text-right">
                                <p className="text-sm font-medium">
                                  {task.subtasks.filter((s: any) => s.status === "done").length}/{task.subtasks.length}
                                </p>
                                <p className="text-xs text-muted-foreground">subtarefas</p>
                              </div>
                            )}
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={(e) => {
                                e.preventDefault();
                                openEditModal(task);
                              }}
                            >
                              <Edit2 className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={(e) => {
                                e.preventDefault();
                                handleDeleteTask(task.id);
                              }}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      </Card>
                    </Link>
                  ))}
                </div>
              ) : (
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                  {statuses.map((status) => (
                    <div
                      key={status}
                      className="space-y-3 bg-gray-50 p-4 rounded-lg min-h-96 border-2 border-transparent hover:border-accent/30 transition-colors"
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={(e) => {
                        e.preventDefault();
                        const taskId = parseInt(e.dataTransfer.getData("taskId"));
                        const currentStatus = e.dataTransfer.getData("currentStatus");
                        if (currentStatus !== status) {
                          handleUpdateTaskStatus(taskId, status);
                        }
                      }}
                    >
                      <h3 className="font-semibold text-sm text-muted-foreground">
                        {STATUS_LABELS[status]} ({tasksByStatus[status].length})
                      </h3>
                      <div className="space-y-2">
                        {tasksByStatus[status].map((task: any) => (
                          <Card
                            key={task.id}
                            draggable
                            onDragStart={(e) => {
                              e.dataTransfer.effectAllowed = "move";
                              e.dataTransfer.setData("taskId", task.id.toString());
                              e.dataTransfer.setData("currentStatus", status);
                            }}
                            className="p-3 cursor-move hover:shadow-md transition-shadow bg-white hover:bg-accent/5"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <Link href={`/tasks/${selectedProject}/${task.id}`}>
                                <p className="font-medium text-sm text-foreground">{task.title}</p>
                              </Link>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={(e) => {
                                  e.preventDefault();
                                  openEditModal(task);
                                }}
                              >
                                <Edit2 className="h-3 w-3" />
                              </Button>
                            </div>
                            <div className="mt-2 flex flex-wrap gap-1">
                              <span className={`px-2 py-1 rounded text-xs font-medium ${PRIORITY_COLORS[task.priority]}`}>
                                {PRIORITY_LABELS[task.priority]}
                              </span>
                              {task.assignedToId && (
                                <span className="px-2 py-1 rounded text-xs font-medium bg-indigo-100 text-indigo-800">
                                  {getAssignedUserName(task.assignedToId)}
                                </span>
                              )}
                              {task.dueDate && (
                                <span className={`text-xs ${isOverdue(task.dueDate) ? "text-red-600 font-semibold" : "text-muted-foreground"}`}>
                                  {formatDate(task.dueDate)}
                                </span>
                              )}
                            </div>
                            {task.subtasks && task.subtasks.length > 0 && (
                              <div className="mt-2 text-xs text-muted-foreground">
                                {task.subtasks.filter((s: any) => s.status === "done").length}/{task.subtasks.length} subtarefas
                              </div>
                            )}
                          </Card>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      ) : (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <AlertCircle className="h-12 w-12 text-muted-foreground" />
            <p className="mt-4 text-center text-muted-foreground">Nenhum projeto disponível</p>
            <p className="text-center text-sm text-muted-foreground">Crie um projeto primeiro para adicionar tarefas</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
