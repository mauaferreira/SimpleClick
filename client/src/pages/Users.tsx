import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Loader2, Plus, MoreVertical, Pencil, Trash2, UserCog, ShieldCheck, User as UserIcon } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { useAuth } from "@/_core/hooks/useAuth";

type UserForm = {
  name: string;
  email: string;
  role: "user" | "admin";
};

const EMPTY_FORM: UserForm = { name: "", email: "", role: "user" };

function getInitials(name: string | null | undefined) {
  if (!name) return "?";
  return name
    .split(" ")
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");
}

function getRoleColor(role: string) {
  return role === "admin"
    ? "bg-purple-100 text-purple-700 border border-purple-200"
    : "bg-slate-100 text-slate-600 border border-slate-200";
}

export default function UsersPage() {
  const { user: currentUser } = useAuth();
  const [openCreate, setOpenCreate] = useState(false);
  const [openEdit, setOpenEdit] = useState(false);
  const [editingUser, setEditingUser] = useState<any>(null);
  const [form, setForm] = useState<UserForm>(EMPTY_FORM);
  const [editForm, setEditForm] = useState<UserForm>(EMPTY_FORM);

  const { data: users, isLoading, refetch } = trpc.users.list.useQuery();

  const createMutation = trpc.users.create.useMutation({
    onSuccess: () => {
      toast.success("Usuário criado com sucesso!");
      setForm(EMPTY_FORM);
      setOpenCreate(false);
      refetch();
    },
    onError: (err) => toast.error(err.message || "Erro ao criar usuário"),
  });

  const updateMutation = trpc.users.update.useMutation({
    onSuccess: () => {
      toast.success("Usuário atualizado!");
      setOpenEdit(false);
      setEditingUser(null);
      refetch();
    },
    onError: (err) => toast.error(err.message || "Erro ao atualizar usuário"),
  });

  const deleteMutation = trpc.users.delete.useMutation({
    onSuccess: () => {
      toast.success("Usuário removido.");
      refetch();
    },
    onError: (err) => toast.error(err.message || "Erro ao remover usuário"),
  });

  const handleCreate = () => {
    if (!form.name.trim()) {
      toast.error("Nome é obrigatório");
      return;
    }
    createMutation.mutate(form);
  };

  const handleUpdate = () => {
    if (!editForm.name.trim()) {
      toast.error("Nome é obrigatório");
      return;
    }
    updateMutation.mutate({ userId: editingUser.id, ...editForm });
  };

  const openEditDialog = (u: any) => {
    setEditingUser(u);
    setEditForm({ name: u.name || "", email: u.email || "", role: u.role || "user" });
    setOpenEdit(true);
  };

  const handleDelete = (userId: number) => {
    if (userId === currentUser?.id) {
      toast.error("Você não pode excluir o seu próprio usuário.");
      return;
    }
    if (!confirm("Tem certeza que deseja excluir este usuário?")) return;
    deleteMutation.mutate({ userId });
  };

  if (isLoading) {
    return (
      <div className="flex h-full items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-accent" />
      </div>
    );
  }

  return (
    <div className="space-y-6 p-8 max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <UserCog className="h-6 w-6 text-accent" />
            Usuários
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Gerencie os membros da equipe e seus perfis de acesso.
          </p>
        </div>

        {/* Create Dialog */}
        <Dialog open={openCreate} onOpenChange={setOpenCreate}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              Novo Usuário
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Criar Usuário</DialogTitle>
              <DialogDescription>
                Adicione um novo membro à equipe para atribuí-lo em tarefas.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 pt-2">
              <div>
                <Label htmlFor="create-name">Nome *</Label>
                <Input
                  id="create-name"
                  placeholder="Ex: Maria Silva"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  onKeyDown={(e) => e.key === "Enter" && handleCreate()}
                />
              </div>
              <div>
                <Label htmlFor="create-email">E-mail</Label>
                <Input
                  id="create-email"
                  type="email"
                  placeholder="maria@empresa.com"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                />
              </div>
              <div>
                <Label htmlFor="create-role">Perfil de Acesso</Label>
                <Select
                  value={form.role}
                  onValueChange={(val) => setForm({ ...form, role: val as "user" | "admin" })}
                >
                  <SelectTrigger id="create-role">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="user">
                      <div className="flex items-center gap-2">
                        <UserIcon className="h-3.5 w-3.5" /> Membro
                      </div>
                    </SelectItem>
                    <SelectItem value="admin">
                      <div className="flex items-center gap-2">
                        <ShieldCheck className="h-3.5 w-3.5" /> Administrador
                      </div>
                    </SelectItem>
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground mt-1">
                  Administradores podem gerenciar todos os projetos e usuários.
                </p>
              </div>
              <Button
                onClick={handleCreate}
                disabled={createMutation.isPending}
                className="w-full"
              >
                {createMutation.isPending ? (
                  <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Criando...</>
                ) : (
                  "Criar Usuário"
                )}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Users List */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">
            Equipe ({users?.length ?? 0} {(users?.length ?? 0) === 1 ? "pessoa" : "pessoas"})
          </CardTitle>
          <CardDescription>
            Todos os usuários cadastrados no sistema. Apenas membros do projeto aparecem na lista de responsáveis das tarefas.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {!users || users.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <UserIcon className="h-10 w-10 text-muted-foreground/40 mb-3" />
              <p className="text-muted-foreground text-sm">Nenhum usuário cadastrado ainda.</p>
              <p className="text-muted-foreground/60 text-xs mt-1">
                Clique em "Novo Usuário" para adicionar membros à equipe.
              </p>
            </div>
          ) : (
            <ul className="divide-y">
              {users.map((u: any) => (
                <li key={u.id} className="flex items-center gap-4 py-3 hover:bg-muted/30 px-2 -mx-2 rounded-lg transition-colors">
                  <Avatar className="h-10 w-10 shrink-0">
                    <AvatarFallback className="text-sm font-semibold bg-accent/10 text-accent">
                      {getInitials(u.name)}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="font-medium text-sm truncate">{u.name || "—"}</p>
                      {u.id === currentUser?.id && (
                        <span className="text-xs text-muted-foreground bg-muted px-1.5 py-0.5 rounded">você</span>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground truncate">{u.email || "Sem e-mail"}</p>
                  </div>
                  <span className={`text-xs font-medium px-2.5 py-1 rounded-full shrink-0 ${getRoleColor(u.role)}`}>
                    {u.role === "admin" ? "Administrador" : "Membro"}
                  </span>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0">
                        <MoreVertical className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => openEditDialog(u)}>
                        <Pencil className="mr-2 h-4 w-4" /> Editar perfil
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        className="text-destructive focus:text-destructive"
                        onClick={() => handleDelete(u.id)}
                        disabled={u.id === currentUser?.id}
                      >
                        <Trash2 className="mr-2 h-4 w-4" /> Excluir
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      {/* Edit Dialog */}
      <Dialog open={openEdit} onOpenChange={setOpenEdit}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Editar Usuário</DialogTitle>
            <DialogDescription>Atualize os dados do perfil.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 pt-2">
            <div>
              <Label htmlFor="edit-name">Nome *</Label>
              <Input
                id="edit-name"
                placeholder="Ex: João Silva"
                value={editForm.name}
                onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
              />
            </div>
            <div>
              <Label htmlFor="edit-email">E-mail</Label>
              <Input
                id="edit-email"
                type="email"
                placeholder="joao@empresa.com"
                value={editForm.email}
                onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
              />
            </div>
            <div>
              <Label htmlFor="edit-role">Perfil de Acesso</Label>
              <Select
                value={editForm.role}
                onValueChange={(val) => setEditForm({ ...editForm, role: val as "user" | "admin" })}
              >
                <SelectTrigger id="edit-role">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="user">
                    <div className="flex items-center gap-2">
                      <UserIcon className="h-3.5 w-3.5" /> Membro
                    </div>
                  </SelectItem>
                  <SelectItem value="admin">
                    <div className="flex items-center gap-2">
                      <ShieldCheck className="h-3.5 w-3.5" /> Administrador
                    </div>
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Button
              onClick={handleUpdate}
              disabled={updateMutation.isPending}
              className="w-full"
            >
              {updateMutation.isPending ? (
                <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Salvando...</>
              ) : (
                "Salvar Alterações"
              )}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
