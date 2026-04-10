import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Clock } from "lucide-react";

interface WorkloadSectionProps {
  taskId: number;
}

export default function WorkloadSection({ taskId }: WorkloadSectionProps) {
  const [estimatedHours, setEstimatedHours] = useState("");
  const [isEditing, setIsEditing] = useState(false);

  // Get workload
  const { data: workload, refetch: refetchWorkload } = trpc.workload.getTaskWorkload.useQuery({ taskId });

  // Set workload mutation
  const setWorkloadMutation = trpc.workload.setTaskWorkload.useMutation({
    onSuccess: () => {
      setIsEditing(false);
      setEstimatedHours("");
      refetchWorkload();
    },
  });

  const handleSaveWorkload = async () => {
    if (!estimatedHours || isNaN(parseFloat(estimatedHours))) return;

    await setWorkloadMutation.mutateAsync({ taskId, estimatedHours: parseFloat(estimatedHours) });
  };

  return (
    <Card className="p-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Clock className="w-4 h-4" />
          <span className="font-medium">Carga de Trabalho</span>
        </div>
        {!isEditing && (
          <Button variant="outline" size="sm" onClick={() => setIsEditing(true)}>
            {workload?.estimatedHours ? "Editar" : "Adicionar"}
          </Button>
        )}
      </div>

      {isEditing ? (
        <div className="mt-3 space-y-2">
          <div className="flex gap-2">
            <Input
              type="number"
              placeholder="Horas estimadas"
              value={estimatedHours}
              onChange={(e) => setEstimatedHours(e.target.value)}
              step="0.5"
              min="0"
            />
            <Button
              onClick={handleSaveWorkload}
              disabled={!estimatedHours || setWorkloadMutation.isPending}
            >
              Salvar
            </Button>
            <Button
              variant="outline"
              onClick={() => {
                setIsEditing(false);
                setEstimatedHours("");
              }}
            >
              Cancelar
            </Button>
          </div>
        </div>
      ) : (
        <div className="mt-2">
          {workload?.estimatedHours ? (
            <p className="text-lg font-semibold">{workload.estimatedHours}h</p>
          ) : (
            <p className="text-sm text-muted-foreground">Nenhuma carga definida</p>
          )}
        </div>
      )}
    </Card>
  );
}
