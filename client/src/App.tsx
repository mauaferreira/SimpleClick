import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import Home from "./pages/Home";
import Projects from "./pages/Projects";
import ProjectDetail from "./pages/ProjectDetail";
import Tasks from "./pages/Tasks";
import TaskDetail from "./pages/TaskDetail";
import ProjectKanban from "./pages/ProjectKanban";
import Workload from "./pages/Workload";
import ProjectMembers from "./pages/ProjectMembers";
import Login from "./pages/Login";
import Users from "./pages/Users";
import Espacos from "./pages/Espacos";
import AppLayout from "./components/AppLayout";
import { useAuth } from "./_core/hooks/useAuth";
import { Loader2 } from "lucide-react";

function Router() {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-accent" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Switch>
      <Route path="/" component={Login} />
      <Route path="/404" component={NotFound} />
      <Route component={Login} />
    </Switch>;
  }

  return (
    <AppLayout>
      <Switch>
        <Route path="/" component={Home} />
        
        {/* Nova hierarquia: Espaço -> Lista -> Tarefa */}
        <Route path="/espacos" component={Espacos} />
        <Route path="/espacos/:espacoId/listas/:projectId" component={ProjectDetail} />
        <Route path="/espacos/:espacoId/listas/:projectId/kanban" component={ProjectKanban} />
        <Route path="/espacos/:espacoId/listas/:projectId/members" component={ProjectMembers} />
        <Route path="/espacos/:espacoId/listas/:projectId/tarefas/:taskId" component={TaskDetail} />

        {/* Rotas legadas (redirecionarão ou darão 404 posteriormente) */}
        <Route path="/projects" component={Projects} />
        <Route path="/tasks" component={Tasks} />
        
        <Route path="/workload" component={Workload} />
        <Route path="/users" component={Users} />
        <Route path="/404" component={NotFound} />
        {/* Final fallback route */}
        <Route component={NotFound} />
      </Switch>
    </AppLayout>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="light">
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
