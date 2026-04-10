import { useRoute } from "wouter";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { useState } from "react";
import { Loader2, Plus, Trash2, ArrowLeft } from "lucide-react";
import { Link } from "wouter";

export default function ProjectMembers() {
  const [, params] = useRoute("/espacos/:espacoId/listas/:projectId/members");
  const projectId = parseInt(params?.projectId || "0");
  const espacoId = parseInt(params?.espacoId || "0");
  
  const [newMemberEmail, setNewMemberEmail] = useState("");
  const [newMemberRole, setNewMemberRole] = useState<"member" | "owner">("member");
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  // Fetch project data
  const { data: project, isLoading: projectLoading } = trpc.projects.getById.useQuery({ projectId });

  // Fetch project members
  const { data: members, isLoading: membersLoading, refetch: refetchMembers } = trpc.projects.getMembers.useQuery({ projectId });

  // Fetch all users
  const { data: allUsers } = trpc.users.list.useQuery();

  // Add member mutation
  const addMemberMutation = trpc.projects.addMember.useMutation({
    onSuccess: () => {
      toast.success("Membro adicionado com sucesso!");
      setNewMemberEmail("");
      setNewMemberRole("member");
      setIsDialogOpen(false);
      refetchMembers();
    },
    onError: (error: any) => {
      toast.error(error.message || "Erro ao adicionar membro");
    },
  });

  // Remove member mutation
  const removeMemberMutation = trpc.projects.removeMember.useMutation({
    onSuccess: () => {
      toast.success("Membro removido com sucesso!");
      refetchMembers();
    },
    onError: (error) => {
      toast.error(error.message || "Erro ao remover membro");
    },
  });

  const handleAddMember = () => {
    if (!newMemberEmail) {
      toast.error("Selecione um usuário");
      return;
    }

    const selectedUser = allUsers?.find((u) => u.email === newMemberEmail);
    if (!selectedUser) {
      toast.error("Usuário não encontrado");
      return;
    }

    addMemberMutation.mutate({
      projectId,
      userId: selectedUser.id,
      role: newMemberRole,
    });
  };

  const handleRemoveMember = (userId: number): void => {
    if (confirm("Tem certeza que deseja remover este membro?")) {
      removeMemberMutation.mutate({ projectId, userId });
    }
  };

  if (projectLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-accent" />
      </div>
    );
  }

  if (!project) {
    return (
      <div className="py-12 text-center">
        <p className="text-muted-foreground">Lista não encontrada</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link href={`/espacos/${espacoId}/listas/${projectId}`}>
            <button className="text-muted-foreground hover:text-foreground">
              <ArrowLeft className="h-5 w-5" />
            </button>
          </Link>
          <div>
            <h1 className="text-3xl font-bold text-foreground">{project.name}</h1>
            <p className="text-muted-foreground">Membros da equipe (herdados do Espaço e específicos da Lista)</p>
          </div>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2">
              <Plus className="h-4 w-4" />
              Adicionar Membro
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Adicionar Membro ao Projeto</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium text-foreground">Usuário</label>
                <Select value={newMemberEmail} onValueChange={setNewMemberEmail}>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione um usuário" />
                  </SelectTrigger>
                  <SelectContent>
                    {allUsers?.map((user) => (
                      <SelectItem key={user.id} value={user.email || ""}>
                        {user.name || user.email}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="text-sm font-medium text-foreground">Função</label>
                <Select value={newMemberRole} onValueChange={(value) => setNewMemberRole(value as "member" | "owner")}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="member">Membro</SelectItem>
                    <SelectItem value="owner">Proprietário</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <Button
                onClick={handleAddMember}
                disabled={addMemberMutation.isPending}
                className="w-full"
              >
                {addMemberMutation.isPending ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Adicionando...
                  </>
                ) : (
                  "Adicionar Membro"
                )}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <Card className="p-6">
        <h2 className="mb-4 text-lg font-semibold text-foreground">Membros do Projeto</h2>
        {membersLoading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-6 w-6 animate-spin text-accent" />
          </div>
        ) : members && members.length > 0 ? (
          <div className="space-y-2">
            {members.map((member) => (
              <div key={member.userId} className="flex items-center justify-between rounded-lg border border-border p-3">
                <div>
                  <p className="font-medium text-foreground">{member.userName || member.userEmail}</p>
                  <p className="text-sm text-muted-foreground">{member.userEmail}</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-sm font-medium text-muted-foreground capitalize">
                    {member.role === "owner" ? "Proprietário" : "Membro"}
                  </span>
                  <button
                    onClick={() => handleRemoveMember(member.userId)}
                    disabled={removeMemberMutation.isPending}
                    className="text-destructive hover:text-destructive/80"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-center text-muted-foreground py-8">Nenhum membro adicionado ainda</p>
        )}
      </Card>
    </div>
  );
}
