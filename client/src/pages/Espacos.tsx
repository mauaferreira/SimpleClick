import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Loader2, Plus, Settings, Users, FolderOpen, Trash2 } from "lucide-react";
import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Link } from "wouter";

const ESPACO_COLORS = [
  "#6366f1", "#8b5cf6", "#ec4899", "#ef4444",
  "#f97316", "#eab308", "#22c55e", "#06b6d4", "#3b82f6",
];

export default function Espacos() {
  const { user } = useAuth();
  const [openCreate, setOpenCreate] = useState(false);
  const [newName, setNewName] = useState("");
  const [newColor, setNewColor] = useState(ESPACO_COLORS[0]);

  const { data: espacos, isLoading, refetch } = trpc.espacos.listAll.useQuery(undefined, {
    enabled: user?.role === "admin"
  });

  const createMutation = trpc.espacos.create.useMutation({
    onSuccess: () => {
      toast.success("Espaço criado!");
      setOpenCreate(false);
      setNewName("");
      setNewColor(ESPACO_COLORS[0]);
      refetch();
    },
    onError: (e) => toast.error(e.message)
  });

  const deleteMutation = trpc.espacos.delete.useMutation({
    onSuccess: () => {
      toast.success("Espaço excluído!");
      refetch();
    },
    onError: (e) => toast.error(e.message)
  });

  if (user?.role !== "admin") {
    return (
      <div className="flex h-full items-center justify-center p-8">
        <div className="text-center space-y-4">
          <FolderOpen className="mx-auto h-12 w-12 text-muted-foreground opacity-50" />
          <h2 className="text-xl font-semibold text-foreground">Acesso Negado</h2>
          <p className="text-muted-foreground">Apenas administradores podem gerenciar todos os espaços.</p>
        </div>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="flex h-full items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-accent" />
      </div>
    );
  }

  const handleDelete = (id: number) => {
    if (confirm("Tem certeza que deseja excluir este espaço? Todas as listas e tarefas dentro dele serão excluídas ou ficarão órfãs.")) {
      deleteMutation.mutate({ espacoId: id });
    }
  };

  return (
    <div className="p-8 max-w-6xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Administração de Espaços</h1>
          <p className="text-muted-foreground mt-1">Gerencie os espaços de trabalho globais do sistema</p>
        </div>
        
        <Dialog open={openCreate} onOpenChange={setOpenCreate}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              Novo Espaço
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Criar Novo Espaço</DialogTitle>
              <DialogDescription>
                Crie um novo espaço de trabalho. Como administrador, você tem acesso total.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 pt-4">
              <div>
                <Label htmlFor="name">Nome do Espaço *</Label>
                <Input
                  id="name"
                  placeholder="Ex: Produto, Engenharia, Marketing..."
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                />
              </div>
              <div>
                <Label>Cor de Identificação</Label>
                <div className="flex gap-2 mt-2">
                  {ESPACO_COLORS.map(c => (
                    <button
                      key={c}
                      className={`h-8 w-8 rounded-full transition-transform ${newColor === c ? "ring-2 ring-offset-2 ring-foreground scale-110" : ""}`}
                      style={{ backgroundColor: c }}
                      onClick={() => setNewColor(c)}
                    />
                  ))}
                </div>
              </div>
              <Button
                className="w-full mt-4"
                disabled={!newName.trim() || createMutation.isPending}
                onClick={() => createMutation.mutate({ name: newName, color: newColor })}
              >
                {createMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                Criar Espaço
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {espacos?.map((espaco: any) => (
          <Card key={espaco.id} className="overflow-hidden hover:shadow-md transition-shadow">
            <div className="h-2 w-full" style={{ backgroundColor: espaco.color }} />
            <CardHeader className="pb-3">
              <div className="flex items-start justify-between">
                <div>
                  <CardTitle className="text-lg">{espaco.name}</CardTitle>
                  <CardDescription className="mt-1">ID: {espaco.id}</CardDescription>
                </div>
                <div className="flex items-center gap-1">
                  <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:bg-destructive/10" onClick={() => handleDelete(espaco.id)}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-sm text-muted-foreground flex items-center justify-between">
                <span className="flex items-center gap-1.5"><FolderOpen className="h-4 w-4" /> Configurar depois</span>
              </div>
            </CardContent>
          </Card>
        ))}
        {espacos?.length === 0 && (
          <div className="col-span-full py-12 text-center border-2 border-dashed rounded-xl">
            <p className="text-muted-foreground">Nenhum espaço criado.</p>
          </div>
        )}
      </div>
    </div>
  );
}
