import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Loader2, Plus, Folder, AlertCircle, Trash2, Edit2, Archive, Grid3x3 } from "lucide-react";
import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { Link } from "wouter";

export default function Projects() {
  const { user } = useAuth();
  const { data: projects, isLoading, refetch } = trpc.projects.list.useQuery();
  const createProjectMutation = trpc.projects.create.useMutation();
  const updateProjectMutation = trpc.projects.update.useMutation();
  const deleteProjectMutation = trpc.projects.delete.useMutation();
  
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formData, setFormData] = useState({ name: "", description: "" });

  const handleCreateProject = async () => {
    if (!formData.name.trim()) {
      toast.error("Nome do projeto é obrigatório");
      return;
    }

    try {
      await createProjectMutation.mutateAsync({
        name: formData.name,
        description: formData.description,
      });
      toast.success("Projeto criado com sucesso!");
      setFormData({ name: "", description: "" });
      setOpen(false);
      refetch();
    } catch (error: any) {
      toast.error(error.message || "Erro ao criar projeto");
    }
  };

  const handleUpdateProject = async () => {
    if (!editingId || !formData.name.trim()) {
      toast.error("Nome do projeto é obrigatório");
      return;
    }

    try {
      await updateProjectMutation.mutateAsync({
        projectId: editingId,
        name: formData.name,
        description: formData.description,
      });
      toast.success("Projeto atualizado com sucesso!");
      setFormData({ name: "", description: "" });
      setEditingId(null);
      setOpen(false);
      refetch();
    } catch (error: any) {
      toast.error(error.message || "Erro ao atualizar projeto");
    }
  };

  const handleDeleteProject = async (projectId: number) => {
    if (!confirm("Tem certeza que deseja excluir este projeto?")) return;

    try {
      await deleteProjectMutation.mutateAsync({ projectId });
      toast.success("Projeto excluído com sucesso!");
      refetch();
    } catch (error: any) {
      toast.error(error.message || "Erro ao excluir projeto");
    }
  };

  const handleArchiveProject = async (projectId: number) => {
    try {
      await updateProjectMutation.mutateAsync({
        projectId,
        status: "archived",
      });
      toast.success("Projeto arquivado!");
      refetch();
    } catch (error: any) {
      toast.error(error.message || "Erro ao arquivar projeto");
    }
  };

  const openEditDialog = (project: any) => {
    setEditingId(project.id);
    setFormData({ name: project.name, description: project.description || "" });
    setOpen(true);
  };

  if (isLoading) {
    return (
      <div className="flex h-full items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-accent" />
      </div>
    );
  }

  const activeProjects = projects?.filter((p: any) => p.status === "active") || [];
  const archivedProjects = projects?.filter((p: any) => p.status === "archived") || [];

  return (
    <div className="space-y-6 p-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Projetos</h1>
          <p className="mt-2 text-muted-foreground">Gerencie todos os seus projetos</p>
        </div>
        <Dialog open={open} onOpenChange={(newOpen) => {
          setOpen(newOpen);
          if (!newOpen) {
            setEditingId(null);
            setFormData({ name: "", description: "" });
          }
        }}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              Novo Projeto
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{editingId ? "Editar Projeto" : "Criar Novo Projeto"}</DialogTitle>
              <DialogDescription>
                {editingId ? "Atualize os detalhes do projeto" : "Adicione um novo projeto para organizar suas tarefas"}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label htmlFor="name">Nome do Projeto</Label>
                <Input
                  id="name"
                  placeholder="Ex: Projeto Web"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                />
              </div>
              <div>
                <Label htmlFor="description">Descrição (opcional)</Label>
                <Textarea
                  id="description"
                  placeholder="Descreva o objetivo do projeto..."
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                />
              </div>
              <Button
                onClick={editingId ? handleUpdateProject : handleCreateProject}
                disabled={createProjectMutation.isPending || updateProjectMutation.isPending}
                className="w-full"
              >
                {(createProjectMutation.isPending || updateProjectMutation.isPending) ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    {editingId ? "Atualizando..." : "Criando..."}
                  </>
                ) : (
                  editingId ? "Atualizar Projeto" : "Criar Projeto"
                )}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Active Projects */}
      {activeProjects.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Folder className="h-12 w-12 text-muted-foreground" />
            <p className="mt-4 text-center text-muted-foreground">Nenhum projeto criado ainda</p>
            <p className="text-center text-sm text-muted-foreground">Crie seu primeiro projeto para começar</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          <h2 className="text-lg font-semibold text-foreground">Projetos Ativos</h2>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {activeProjects.map((project: any) => (
              <Card key={project.id} className="hover:shadow-lg transition-shadow">
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <Link href={`/projects/${project.id}`}>
                        <CardTitle className="flex items-center gap-2 cursor-pointer hover:text-accent">
                          <Folder className="h-5 w-5 text-accent" />
                          {project.name}
                        </CardTitle>
                      </Link>
                      {project.description && (
                        <CardDescription className="line-clamp-2 mt-1">{project.description}</CardDescription>
                      )}
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Tarefas:</span>
                      <span className="font-medium">{project.tasks?.length || 0}</span>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Link href={`/projects/${project.id}/kanban`}>
                      <Button
                        variant="outline"
                        size="sm"
                        className="flex-1"
                      >
                        <Grid3x3 className="h-4 w-4 mr-1" />
                        Kanban
                      </Button>
                    </Link>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => openEditDialog(project)}
                    >
                      <Edit2 className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleArchiveProject(project.id)}
                    >
                      <Archive className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleDeleteProject(project.id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* Archived Projects */}
      {archivedProjects.length > 0 && (
        <div className="space-y-4">
          <h2 className="text-lg font-semibold text-foreground">Projetos Arquivados</h2>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {archivedProjects.map((project: any) => (
              <Card key={project.id} className="opacity-60">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Folder className="h-5 w-5 text-muted-foreground" />
                    {project.name}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-xs text-muted-foreground">Arquivado</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
