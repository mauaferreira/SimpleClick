import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Loader2, Plus, Trash2, CheckCircle2, Circle } from "lucide-react";
import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";

interface SubtasksPanelProps {
  taskId: number;
  subtasks?: any[];
  onRefresh?: () => void;
}

export default function SubtasksPanel({ taskId, subtasks = [], onRefresh }: SubtasksPanelProps) {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");

  const createSubtaskMutation = trpc.subtasks.create.useMutation();
  const updateSubtaskMutation = trpc.subtasks.update.useMutation();
  const deleteSubtaskMutation = trpc.subtasks.delete.useMutation();

  const handleCreateSubtask = async () => {
    if (!title.trim()) {
      toast.error("Título da subtarefa é obrigatório");
      return;
    }

    try {
      await createSubtaskMutation.mutateAsync({
        taskId,
        title,
      });
      toast.success("Subtarefa criada!");
      setTitle("");
      setOpen(false);
      onRefresh?.();
    } catch (error: any) {
      toast.error(error.message || "Erro ao criar subtarefa");
    }
  };

  const handleToggleSubtask = async (subtaskId: number, currentStatus: string) => {
    const newStatus = currentStatus === "done" ? "todo" : "done";
    try {
      await updateSubtaskMutation.mutateAsync({
        subtaskId,
        status: newStatus as any,
      });
      onRefresh?.();
    } catch (error: any) {
      toast.error(error.message || "Erro ao atualizar subtarefa");
    }
  };

  const handleDeleteSubtask = async (subtaskId: number) => {
    if (!confirm("Tem certeza que deseja excluir esta subtarefa?")) return;

    try {
      await deleteSubtaskMutation.mutateAsync({ subtaskId });
      toast.success("Subtarefa excluída!");
      onRefresh?.();
    } catch (error: any) {
      toast.error(error.message || "Erro ao excluir subtarefa");
    }
  };

  const completedCount = subtasks.filter((s) => s.status === "done").length;
  const totalCount = subtasks.length;
  const progressPercent = totalCount > 0 ? (completedCount / totalCount) * 100 : 0;

  return (
    <div className="space-y-4">
      {/* Progress Bar */}
      {totalCount > 0 && (
        <div className="space-y-2">
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Progresso</span>
            <span className="font-medium">{completedCount}/{totalCount}</span>
          </div>
          <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
            <div
              className="h-full bg-accent transition-all duration-300"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>
      )}

      {/* Subtasks List */}
      <div className="space-y-2">
        {subtasks.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nenhuma subtarefa</p>
        ) : (
          subtasks.map((subtask) => (
            <div
              key={subtask.id}
              className="flex items-center gap-3 rounded-lg border border-border p-3 hover:bg-muted/50 transition-colors"
            >
              <button
                onClick={() => handleToggleSubtask(subtask.id, subtask.status)}
                className="flex-shrink-0"
              >
                {subtask.status === "done" ? (
                  <CheckCircle2 className="h-5 w-5 text-accent" />
                ) : (
                  <Circle className="h-5 w-5 text-muted-foreground" />
                )}
              </button>
              <span
                className={`flex-1 text-sm ${
                  subtask.status === "done"
                    ? "line-through text-muted-foreground"
                    : "text-foreground"
                }`}
              >
                {subtask.title}
              </span>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => handleDeleteSubtask(subtask.id)}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          ))
        )}
      </div>

      {/* Add Subtask */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger asChild>
          <Button variant="outline" size="sm" className="w-full">
            <Plus className="mr-2 h-4 w-4" />
            Adicionar Subtarefa
          </Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Nova Subtarefa</DialogTitle>
            <DialogDescription>Adicione uma subtarefa para detalhar a tarefa</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="subtask-title">Título</Label>
              <Input
                id="subtask-title"
                placeholder="Título da subtarefa"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>
            <Button
              onClick={handleCreateSubtask}
              disabled={createSubtaskMutation.isPending}
              className="w-full"
            >
              {createSubtaskMutation.isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Criando...
                </>
              ) : (
                "Criar Subtarefa"
              )}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
