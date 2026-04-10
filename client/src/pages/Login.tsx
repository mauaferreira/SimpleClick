import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { CheckSquare2, Zap, Users, BarChart3 } from "lucide-react";

export default function Login() {
  const [isLoading, setIsLoading] = useState(false);

  const handleLogin = async () => {
    setIsLoading(true);
    try {
      const response = await fetch('/api/login', { method: 'POST' });
      const data = await response.json();
      if (data.success) {
        window.location.href = data.redirect || '/';
      }
    } catch (e) {
      console.error("Login failed", e);
    } finally {
      setIsLoading(false);
    }
  };
  return (
    <div className="flex min-h-screen bg-gradient-to-br from-background to-muted">
      <div className="flex flex-1 flex-col items-center justify-center px-4 py-12 sm:px-6 lg:px-8">
        <div className="w-full max-w-md space-y-8">
          {/* Logo and Title */}
          <div className="text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-lg bg-accent text-accent-foreground">
              <CheckSquare2 className="h-6 w-6" />
            </div>
            <h1 className="mt-6 text-3xl font-bold text-foreground">SimpleClick</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Gestão de Projetos Simplificada
            </p>
          </div>

          {/* Features */}
          <div className="space-y-3">
            <div className="flex items-start gap-3">
              <Zap className="mt-1 h-5 w-5 flex-shrink-0 text-accent" />
              <div>
                <p className="font-medium text-foreground">Rápido e Intuitivo</p>
                <p className="text-sm text-muted-foreground">Interface minimalista e fácil de usar</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Users className="mt-1 h-5 w-5 flex-shrink-0 text-accent" />
              <div>
                <p className="font-medium text-foreground">Colaboração</p>
                <p className="text-sm text-muted-foreground">Atribua tarefas e responsáveis</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <BarChart3 className="mt-1 h-5 w-5 flex-shrink-0 text-accent" />
              <div>
                <p className="font-medium text-foreground">Acompanhamento</p>
                <p className="text-sm text-muted-foreground">Dashboard com métricas em tempo real</p>
              </div>
            </div>
          </div>

          {/* Login Card */}
          <Card className="border-2">
            <CardHeader>
              <CardTitle>Bem-vindo!</CardTitle>
              <CardDescription>
                Faça login para começar a gerenciar seus projetos
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button
                onClick={handleLogin}
                size="lg"
                className="w-full"
                disabled={isLoading}
              >
                {isLoading ? "Entrando..." : "Entrar"}
              </Button>
              <p className="mt-4 text-center text-xs text-muted-foreground">
                Ao fazer login, você concorda com nossos termos de serviço
              </p>
            </CardContent>
          </Card>

          {/* Footer */}
          <div className="text-center text-xs text-muted-foreground">
            <p>© 2026 SimpleClick. Todos os direitos reservados.</p>
          </div>
        </div>
      </div>

      {/* Decorative side (visible on larger screens) */}
      <div className="hidden bg-card lg:flex lg:w-1/2 lg:items-center lg:justify-center">
        <div className="space-y-8 px-12">
          <div>
            <h2 className="text-2xl font-bold text-foreground">Organize Seus Projetos</h2>
            <p className="mt-4 text-muted-foreground">
              SimpleClick é uma ferramenta de gestão de projetos e tarefas minimalista, focada em produtividade e clareza.
            </p>
          </div>
          <div className="space-y-4">
            <div className="rounded-lg border border-border bg-background p-4">
              <p className="font-medium text-foreground">Projetos</p>
              <p className="text-sm text-muted-foreground">Organize seu trabalho em projetos</p>
            </div>
            <div className="rounded-lg border border-border bg-background p-4">
              <p className="font-medium text-foreground">Tarefas</p>
              <p className="text-sm text-muted-foreground">Crie tarefas com status e prioridade</p>
            </div>
            <div className="rounded-lg border border-border bg-background p-4">
              <p className="font-medium text-foreground">Subtarefas</p>
              <p className="text-sm text-muted-foreground">Detalhe tarefas com subtarefas</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
