import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { Trash2, Send } from "lucide-react";
import { useAuth } from "@/_core/hooks/useAuth";
import { formatDistanceToNow } from "date-fns";
import { ptBR } from "date-fns/locale";

interface CommentsSectionProps {
  taskId: number;
}

export default function CommentsSection({ taskId }: CommentsSectionProps) {
  const { user } = useAuth();
  const [newComment, setNewComment] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Get comments
  const { data: comments = [], refetch: refetchComments } = trpc.comments.getByTask.useQuery({ taskId });

  // Create comment mutation
  const createCommentMutation = trpc.comments.create.useMutation({
    onSuccess: () => {
      setNewComment("");
      refetchComments();
    },
  });

  // Delete comment mutation
  const deleteCommentMutation = trpc.comments.delete.useMutation({
    onSuccess: () => {
      refetchComments();
    },
  });

  const handleAddComment = async () => {
    if (!newComment.trim()) return;

    setIsSubmitting(true);
    try {
      await createCommentMutation.mutateAsync({ taskId, content: newComment });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteComment = async (commentId: number) => {
    await deleteCommentMutation.mutateAsync({ commentId });
  };

  return (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold">Comentários</h3>

      {/* Comments list */}
      <div className="space-y-3 max-h-96 overflow-y-auto">
        {comments.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nenhum comentário ainda</p>
        ) : (
          comments.map((comment: any) => (
            <Card key={comment.id} className="p-3">
              <div className="flex justify-between items-start gap-2">
                <div className="flex-1">
                  <p className="text-sm font-medium">{comment.userId}</p>
                  <p className="text-sm text-muted-foreground mt-1">{comment.content}</p>
                  <p className="text-xs text-muted-foreground mt-2">
                    {formatDistanceToNow(new Date(comment.createdAt), { locale: ptBR, addSuffix: true })}
                  </p>
                </div>
                {user?.id === comment.userId && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleDeleteComment(comment.id)}
                    disabled={deleteCommentMutation.isPending}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                )}
              </div>
            </Card>
          ))
        )}
      </div>

      {/* Add comment form */}
      <div className="space-y-2">
        <Textarea
          placeholder="Adicione um comentário..."
          value={newComment}
          onChange={(e) => setNewComment(e.target.value)}
          className="min-h-20"
        />
        <Button
          onClick={handleAddComment}
          disabled={isSubmitting || !newComment.trim() || createCommentMutation.isPending}
          className="w-full"
        >
          <Send className="w-4 h-4 mr-2" />
          Enviar Comentário
        </Button>
      </div>
    </div>
  );
}
