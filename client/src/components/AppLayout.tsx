import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import {
  Loader2, LogOut, Menu, X, CheckSquare2, BarChart3,
  Clock, UserCog, ChevronDown, ChevronRight, Plus, Layers,
  List, Settings, FolderOpen
} from "lucide-react";
import { useState, useEffect } from "react";
import { Link, useLocation } from "wouter";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";

interface AppLayoutProps {
  children: React.ReactNode;
}

const ESPACO_COLORS = [
  "#6366f1", "#8b5cf6", "#ec4899", "#ef4444",
  "#f97316", "#eab308", "#22c55e", "#06b6d4", "#3b82f6",
];

function ColorDot({ color }: { color: string }) {
  return (
    <span
      className="inline-block h-2.5 w-2.5 rounded-full shrink-0"
      style={{ backgroundColor: color }}
    />
  );
}

export default function AppLayout({ children }: AppLayoutProps) {
  const { user, logout, loading } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [location, navigate] = useLocation();

  // Collapsed state per espaço (saved in localStorage)
  const [collapsedEspacos, setCollapsedEspacos] = useState<Record<number, boolean>>(() => {
    try { return JSON.parse(localStorage.getItem("collapsed-espacos") || "{}"); }
    catch { return {}; }
  });

  // Modal: create espaco
  const [showCreateEspaco, setShowCreateEspaco] = useState(false);
  const [newEspacoName, setNewEspacoName] = useState("");
  const [newEspacoColor, setNewEspacoColor] = useState(ESPACO_COLORS[0]);

  // Modal: create lista
  const [createListaForEspaco, setCreateListaForEspaco] = useState<number | null>(null);
  const [newListaName, setNewListaName] = useState("");

  const { data: espacos = [], refetch: refetchEspacos } = trpc.espacos.list.useQuery();

  // Fetch listas for each espaco
  const { data: todasListas = [], refetch: refetchListas } = trpc.projects.list.useQuery(undefined, {
    enabled: false // We'll use per-espaco queries
  });

  const createEspacoMutation = trpc.espacos.create.useMutation({
    onSuccess: () => {
      toast.success("Espaço criado!");
      setShowCreateEspaco(false);
      setNewEspacoName("");
      refetchEspacos();
    },
    onError: (e) => toast.error(e.message),
  });

  const createListaMutation = trpc.espacos.createLista.useMutation({
    onSuccess: (lista) => {
      toast.success("Lista criada!");
      setCreateListaForEspaco(null);
      setNewListaName("");
      refetchEspacos();
      navigate(`/espacos/${lista.espacoId}/listas/${lista.id}`);
    },
    onError: (e) => toast.error(e.message),
  });

  useEffect(() => {
    localStorage.setItem("collapsed-espacos", JSON.stringify(collapsedEspacos));
  }, [collapsedEspacos]);

  const toggleEspaco = (id: number) => {
    setCollapsedEspacos(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const isActive = (href: string) => {
    if (href === "/" && location === "/") return true;
    if (href !== "/" && location.startsWith(href)) return true;
    return false;
  };

  const navItems = [
    { href: "/", label: "Início", icon: BarChart3 },
    { href: "/workload", label: "Carga de Trabalho", icon: Clock },
    ...(user?.role === "admin" ? [{ href: "/espacos", label: "Admin: Espaços", icon: Settings }] : []),
    { href: "/users", label: "Usuários", icon: UserCog },
  ];

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-accent" />
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-background">
      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 border-r border-border bg-card flex flex-col transition-transform duration-300 lg:relative lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Logo */}
        <div className="flex items-center justify-between border-b border-border px-4 py-3 shrink-0">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-md bg-accent text-accent-foreground font-bold text-xs">
              SC
            </div>
            <span className="font-semibold text-foreground text-sm">SimpleClick</span>
          </div>
          <button onClick={() => setSidebarOpen(false)} className="lg:hidden text-muted-foreground hover:text-foreground">
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable sidebar content */}
        <div className="flex-1 overflow-y-auto py-2">
          {/* Top Nav */}
          <nav className="px-2 mb-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.href);
              return (
                <Link key={item.href} href={item.href}>
                  <button
                    className={`sidebar-link w-full text-left text-sm py-1.5 px-3 rounded-md flex items-center gap-2 transition-colors ${
                      active ? "bg-accent/15 text-accent font-medium" : "text-muted-foreground hover:bg-muted hover:text-foreground"
                    }`}
                    onClick={() => setSidebarOpen(false)}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                </Link>
              );
            })}
          </nav>

          {/* Divider */}
          <div className="px-3 mt-3 mb-1">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/60">
                Espaços
              </span>
              {user?.role === "admin" && (
                <button
                  onClick={() => setShowCreateEspaco(true)}
                  className="text-muted-foreground hover:text-foreground transition-colors"
                  title="Criar Espaço"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Espacos list */}
          <div className="px-2 space-y-0.5">
            {espacos.length === 0 && (
              <p className="text-xs text-muted-foreground/60 px-3 py-2">
                {user?.role === "admin"
                  ? "Clique em + para criar um Espaço"
                  : "Nenhum Espaço disponível"}
              </p>
            )}
            {espacos.map((espaco: any) => (
              <EspacoItem
                key={espaco.id}
                espaco={espaco}
                collapsed={!!collapsedEspacos[espaco.id]}
                onToggle={() => toggleEspaco(espaco.id)}
                currentLocation={location}
                onCreateLista={() => {
                  setCreateListaForEspaco(espaco.id);
                  setNewListaName("");
                }}
                onNavigate={() => setSidebarOpen(false)}
                canManage={user?.role === "admin" || espaco.ownerId === user?.id}
              />
            ))}
          </div>
        </div>

        {/* User Footer */}
        <div className="border-t border-border px-3 py-3 shrink-0">
          <div className="flex items-center gap-2 mb-2">
            <div className="h-7 w-7 rounded-full bg-accent/20 flex items-center justify-center text-accent font-semibold text-xs shrink-0">
              {user?.name?.charAt(0)?.toUpperCase() ?? "?"}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium truncate text-foreground">{user?.name}</p>
              <p className="text-[10px] text-muted-foreground truncate">{user?.email}</p>
            </div>
          </div>
          <Button variant="outline" size="sm" className="w-full text-xs h-7" onClick={logout}>
            <LogOut className="mr-1.5 h-3 w-3" />
            Sair
          </Button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex flex-1 flex-col overflow-hidden">
        <header className="border-b border-border bg-card px-4 py-3 lg:hidden">
          <button onClick={() => setSidebarOpen(true)}>
            <Menu className="h-5 w-5" />
          </button>
        </header>
        <main className="flex-1 overflow-auto">{children}</main>
      </div>

      {/* Mobile Overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Create Espaco Modal */}
      <Dialog open={showCreateEspaco} onOpenChange={setShowCreateEspaco}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Novo Espaço</DialogTitle>
            <DialogDescription>Crie um espaço para organizar suas listas e tarefas.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 pt-1">
            <div>
              <Label htmlFor="espaco-name">Nome *</Label>
              <Input
                id="espaco-name"
                placeholder="Ex: Produto, Marketing..."
                value={newEspacoName}
                onChange={(e) => setNewEspacoName(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && createEspacoMutation.mutate({ name: newEspacoName, color: newEspacoColor })}
              />
            </div>
            <div>
              <Label>Cor</Label>
              <div className="flex gap-2 mt-1.5">
                {ESPACO_COLORS.map(c => (
                  <button
                    key={c}
                    className={`h-6 w-6 rounded-full transition-transform ${newEspacoColor === c ? "ring-2 ring-offset-2 ring-foreground scale-110" : ""}`}
                    style={{ backgroundColor: c }}
                    onClick={() => setNewEspacoColor(c)}
                  />
                ))}
              </div>
            </div>
            <Button
              className="w-full"
              disabled={!newEspacoName.trim() || createEspacoMutation.isPending}
              onClick={() => createEspacoMutation.mutate({ name: newEspacoName, color: newEspacoColor })}
            >
              {createEspacoMutation.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              Criar Espaço
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Create Lista Modal */}
      <Dialog open={createListaForEspaco !== null} onOpenChange={(v) => !v && setCreateListaForEspaco(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Nova Lista</DialogTitle>
            <DialogDescription>Adicione uma lista dentro do espaço.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 pt-1">
            <div>
              <Label htmlFor="lista-name">Nome *</Label>
              <Input
                id="lista-name"
                placeholder="Ex: Backlog, Sprint 1..."
                value={newListaName}
                onChange={(e) => setNewListaName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && createListaForEspaco !== null) {
                    createListaMutation.mutate({ name: newListaName, espacoId: createListaForEspaco });
                  }
                }}
              />
            </div>
            <Button
              className="w-full"
              disabled={!newListaName.trim() || createListaMutation.isPending}
              onClick={() => {
                if (createListaForEspaco !== null) {
                  createListaMutation.mutate({ name: newListaName, espacoId: createListaForEspaco });
                }
              }}
            >
              {createListaMutation.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              Criar Lista
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ─── EspacoItem ──────────────────────────────────────────────────────────────
function EspacoItem({
  espaco,
  collapsed,
  onToggle,
  currentLocation,
  onCreateLista,
  onNavigate,
  canManage,
}: {
  espaco: any;
  collapsed: boolean;
  onToggle: () => void;
  currentLocation: string;
  onCreateLista: () => void;
  onNavigate: () => void;
  canManage: boolean;
}) {
  const { data: listas = [] } = trpc.espacos.getListas.useQuery({ espacoId: espaco.id });

  return (
    <div className="mb-0.5">
      {/* Espaco header row */}
      <div className="flex items-center gap-1 group rounded-md hover:bg-muted/60 px-1 py-1 transition-colors">
        <button onClick={onToggle} className="text-muted-foreground hover:text-foreground">
          {collapsed
            ? <ChevronRight className="h-3.5 w-3.5" />
            : <ChevronDown className="h-3.5 w-3.5" />}
        </button>
        <ColorDot color={espaco.color} />
        <span className="text-sm font-medium text-foreground/80 truncate flex-1 select-none cursor-pointer" onClick={onToggle}>
          {espaco.name}
        </span>
        {canManage && (
          <button
            onClick={(e) => { e.stopPropagation(); onCreateLista(); }}
            className="opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-foreground transition-all"
            title="Nova Lista"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {/* Listas */}
      {!collapsed && (
        <div className="ml-5 space-y-0.5 mt-0.5">
          {listas.length === 0 && (
            <p className="text-xs text-muted-foreground/50 px-2 py-1">Nenhuma lista</p>
          )}
          {listas.map((lista: any) => {
            const listaPath = `/espacos/${espaco.id}/listas/${lista.id}`;
            const listaActive = currentLocation.startsWith(listaPath);
            return (
              <Link key={lista.id} href={listaPath}>
                <button
                  className={`w-full text-left text-xs py-1 px-2 rounded-md flex items-center gap-2 transition-colors ${
                    listaActive
                      ? "bg-accent/15 text-accent font-medium"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground"
                  }`}
                  onClick={onNavigate}
                >
                  <List className="h-3 w-3 shrink-0" />
                  <span className="truncate">{lista.name}</span>
                </button>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
