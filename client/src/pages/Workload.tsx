import { useState, useMemo } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2, AlertCircle, CheckCircle, TrendingUp, Users } from "lucide-react";
import { toast } from "sonner";
import { BarChart, Bar, PieChart, Pie, Cell, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts";

export default function Workload() {
  const [selectedUserId, setSelectedUserId] = useState<string>("");
  const [selectedPeriod, setSelectedPeriod] = useState<"day" | "week" | "month" | "year">("month");
  const [availableHours, setAvailableHours] = useState("");
  const [viewMode, setViewMode] = useState<"individual" | "team">("individual");

  // Get all users
  const { data: users = [] } = trpc.users.list.useQuery();

  const { startDate, endDate } = useMemo(() => {
    const start = new Date();
    const end = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
    return { startDate: start, endDate: end };
  }, []);

  // Get workload calculation
  const { data: workload, isLoading: isLoadingWorkload, refetch: refetchWorkload } = trpc.workload.calculateUserWorkload.useQuery(
    {
      userId: selectedUserId ? parseInt(selectedUserId) : 0,
      startDate,
      endDate,
    },
    { enabled: !!selectedUserId }
  );

  // Get all users workload for team view
  const { data: teamWorkload = [], isLoading: isLoadingTeam } = trpc.workload.calculateTeamWorkload.useQuery(
    {
      startDate,
      endDate,
    },
    { enabled: viewMode === "team" }
  );

  // Set capacity mutation
  const setCapacityMutation = trpc.workload.setUserCapacity.useMutation({
    onSuccess: () => {
      setAvailableHours("");
      toast.success("Capacidade definida com sucesso!");
      refetchWorkload();
    },
    onError: (error) => {
      toast.error(error.message || "Erro ao definir capacidade");
    },
  });

  const handleSetCapacity = async () => {
    if (!selectedUserId || !availableHours || isNaN(parseFloat(availableHours))) {
      toast.error("Preencha todos os campos");
      return;
    }

    await setCapacityMutation.mutateAsync({
      userId: parseInt(selectedUserId),
      period: selectedPeriod,
      availableHours: parseFloat(availableHours),
      startDate,
      endDate,
    });
  };

  const getHealthColor = (workload: any) => {
    if (workload.overloaded) return "text-red-500";
    if (workload.balance < workload.available * 0.2) return "text-yellow-500";
    return "text-green-500";
  };

  const getHealthBgColor = (workload: any) => {
    if (workload.overloaded) return "bg-red-50";
    if (workload.balance < workload.available * 0.2) return "bg-yellow-50";
    return "bg-green-50";
  };

  const getStatusIcon = (workload: any) => {
    if (workload.overloaded) return <AlertCircle className="w-5 h-5 text-red-500" />;
    return <CheckCircle className="w-5 h-5 text-green-500" />;
  };

  // Prepare chart data for individual user
  const chartData = workload ? [
    { name: "Disponível", value: workload.available, fill: "#10b981" },
    { name: "Comprometido", value: workload.committed, fill: "#f59e0b" },
  ] : [];

  // Prepare team chart data using real data from teamWorkload
  const teamChartData = teamWorkload.map((tw: any) => ({
    name: tw.user.name || `Usuário ${tw.user.id}`,
    available: tw.workload.available,
    committed: tw.workload.committed,
  }));

  return (
    <div className="space-y-6 p-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Carga de Trabalho</h1>
          <p className="text-muted-foreground mt-2">Acompanhe e gerencie a capacidade dos usuários</p>
        </div>
        <div className="flex gap-2">
          <Button
            variant={viewMode === "individual" ? "default" : "outline"}
            onClick={() => setViewMode("individual")}
          >
            Individual
          </Button>
          <Button
            variant={viewMode === "team" ? "default" : "outline"}
            onClick={() => setViewMode("team")}
          >
            <Users className="w-4 h-4 mr-2" />
            Equipe
          </Button>
        </div>
      </div>

      {viewMode === "individual" ? (
        <>
          {/* User Selection */}
          <Card>
            <CardHeader>
              <CardTitle>Selecionar Usuário</CardTitle>
              <CardDescription>Escolha um usuário para visualizar sua carga de trabalho detalhada</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Select value={selectedUserId} onValueChange={setSelectedUserId}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecione um usuário" />
                </SelectTrigger>
                <SelectContent>
                  {users.map((user: any) => (
                    <SelectItem key={user.id} value={user.id.toString()}>
                      {user.name || `Usuário ${user.id}`}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </CardContent>
          </Card>

          {selectedUserId && (
            <>
              {/* Set Capacity */}
              <Card>
                <CardHeader>
                  <CardTitle>Definir Capacidade</CardTitle>
                  <CardDescription>Configure as horas disponíveis para o período</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid gap-4 md:grid-cols-3">
                    <div>
                      <label className="text-sm font-medium">Período</label>
                      <Select value={selectedPeriod} onValueChange={(v: any) => setSelectedPeriod(v)}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="day">Dia</SelectItem>
                          <SelectItem value="week">Semana</SelectItem>
                          <SelectItem value="month">Mês</SelectItem>
                          <SelectItem value="year">Ano</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <label className="text-sm font-medium">Horas Disponíveis</label>
                      <Input
                        type="number"
                        placeholder={`Atual: ${workload?.available ?? 0}h`}
                        value={availableHours}
                        onChange={(e) => setAvailableHours(e.target.value)}
                        step="0.5"
                        min="0"
                      />
                    </div>
                    <div className="flex items-end">
                      <Button
                        onClick={handleSetCapacity}
                        disabled={setCapacityMutation.isPending || !availableHours}
                        className="w-full"
                      >
                        {setCapacityMutation.isPending ? (
                          <>
                            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                            Salvando...
                          </>
                        ) : (
                          "Salvar Capacidade"
                        )}
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Workload Summary */}
              {isLoadingWorkload ? (
                <Card>
                  <CardContent className="flex items-center justify-center py-12">
                    <Loader2 className="w-8 h-8 animate-spin text-accent" />
                  </CardContent>
                </Card>
              ) : workload ? (
                <>
                  <div className="grid gap-4 md:grid-cols-4">
                    {/* Available */}
                    <Card>
                      <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-medium">Horas Disponíveis</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="text-2xl font-bold">{workload.available}h</div>
                        <p className="text-xs text-muted-foreground mt-1">Capacidade total</p>
                      </CardContent>
                    </Card>

                    {/* Committed */}
                    <Card>
                      <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-medium">Comprometido</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="text-2xl font-bold">{workload.committed}h</div>
                        <p className="text-xs text-muted-foreground mt-1">Horas alocadas</p>
                      </CardContent>
                    </Card>

                    {/* Balance */}
                    <Card>
                      <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-medium">Saldo</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className={`text-2xl font-bold ${getHealthColor(workload)}`}>
                          {workload.balance > 0 ? "+" : ""}{workload.balance}h
                        </div>
                        <p className="text-xs text-muted-foreground mt-1">Disponível</p>
                      </CardContent>
                    </Card>

                    {/* Status */}
                    <Card className={getHealthBgColor(workload)}>
                      <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-medium">Status</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="flex items-center gap-2">
                          {getStatusIcon(workload)}
                          <span className="text-sm font-medium">
                            {workload.overloaded ? "Sobrecarregado" : "Balanceado"}
                          </span>
                        </div>
                      </CardContent>
                    </Card>
                  </div>

                  {/* Charts */}
                  <div className="grid gap-4 md:grid-cols-2">
                    {/* Pie Chart */}
                    <Card>
                      <CardHeader>
                        <CardTitle>Distribuição de Horas</CardTitle>
                        <CardDescription>Proporção de disponibilidade vs comprometimento</CardDescription>
                      </CardHeader>
                      <CardContent>
                        <ResponsiveContainer width="100%" height={300}>
                          <PieChart>
                            <Pie
                              data={chartData}
                              cx="50%"
                              cy="50%"
                              labelLine={false}
                              label={({ name, value }) => `${name}: ${value}h`}
                              outerRadius={80}
                              fill="#8884d8"
                              dataKey="value"
                            >
                              {chartData.map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={entry.fill} />
                              ))}
                            </Pie>
                            <Tooltip />
                          </PieChart>
                        </ResponsiveContainer>
                      </CardContent>
                    </Card>

                    {/* Utilization Bar */}
                    <Card>
                      <CardHeader>
                        <CardTitle>Utilização</CardTitle>
                        <CardDescription>Percentual de capacidade utilizada</CardDescription>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-4">
                          <div>
                            <div className="flex justify-between text-sm mb-2">
                              <span>Comprometimento</span>
                              <span className="font-medium">
                                {workload.available > 0 ? Math.round((workload.committed / workload.available) * 100) : 0}%
                              </span>
                            </div>
                            <div className="w-full bg-gray-200 rounded-full h-3">
                              <div
                                className={`h-3 rounded-full transition-all ${
                                  workload.overloaded ? "bg-red-500" : workload.balance < workload.available * 0.2 ? "bg-yellow-500" : "bg-green-500"
                                }`}
                                style={{
                                  width: `${Math.min(100, (workload.committed / workload.available) * 100)}%`,
                                }}
                              />
                            </div>
                          </div>
                          <div className="text-sm text-muted-foreground">
                            {workload.overloaded && (
                              <div className="flex items-center gap-2 text-red-600">
                                <AlertCircle className="w-4 h-4" />
                                Usuário está sobrecarregado
                              </div>
                            )}
                            {!workload.overloaded && workload.balance < workload.available * 0.2 && (
                              <div className="flex items-center gap-2 text-yellow-600">
                                <TrendingUp className="w-4 h-4" />
                                Capacidade em nível crítico
                              </div>
                            )}
                            {!workload.overloaded && workload.balance >= workload.available * 0.2 && (
                              <div className="flex items-center gap-2 text-green-600">
                                <CheckCircle className="w-4 h-4" />
                                Capacidade balanceada
                              </div>
                            )}
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </div>
                </>
              ) : null}
            </>
          )}
        </>
      ) : (
        <>
          {/* Team View */}
          <Card>
            <CardHeader>
              <CardTitle>Visão de Equipe</CardTitle>
              <CardDescription>Acompanhe a carga de trabalho de todos os membros da equipe</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                {/* Team Chart */}
                <div>
                  <h3 className="text-sm font-medium mb-4">Carga de Trabalho por Usuário</h3>
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={teamChartData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="name" />
                      <YAxis />
                      <Tooltip />
                      <Legend />
                      <Bar dataKey="available" fill="#10b981" name="Disponível" />
                      <Bar dataKey="committed" fill="#f59e0b" name="Comprometido" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                {/* Team Summary Table */}
                <div>
                  <h3 className="text-sm font-medium mb-4">Resumo por Usuário</h3>
                  {isLoadingTeam ? (
                    <div className="flex justify-center py-6">
                      <Loader2 className="w-6 h-6 animate-spin text-accent" />
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {teamWorkload.map((tw: any) => (
                        <div key={tw.user.id} className="flex items-center justify-between p-3 border rounded-lg">
                          <div>
                            <p className="font-medium">{tw.user.name || `Usuário ${tw.user.id}`}</p>
                            <p className="text-xs text-muted-foreground">{tw.user.email}</p>
                          </div>
                          <div className="flex items-center gap-4">
                            <div className="text-right">
                              <p className="text-sm font-medium">{tw.workload.available}h disponíveis</p>
                              <p className="text-xs text-muted-foreground">Capacidade</p>
                            </div>
                            <div className="text-right">
                              <p className="text-sm font-medium">{tw.workload.committed}h comprometidas</p>
                              <p className="text-xs text-muted-foreground">Alocadas</p>
                            </div>
                            <div className="flex items-center gap-2">
                              {getStatusIcon(tw.workload)}
                              <span className={`text-sm font-medium ${getHealthColor(tw.workload)}`}>
                                {tw.workload.overloaded ? "Sobrecarregado" : "Balanceado"}
                              </span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
