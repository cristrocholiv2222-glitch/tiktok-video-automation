import AppLayout from "@/components/AppLayout";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useLocation } from "wouter";
import { Zap, Package, Users, Clock, CheckCircle, XCircle, Loader2, ChevronRight } from "lucide-react";

function statusBadge(status: string) {
  switch (status) {
    case "completed": return <Badge className="bg-green-500/20 text-green-400 border-green-500/30"><CheckCircle className="w-3 h-3 mr-1" />Concluído</Badge>;
    case "generating": return <Badge className="bg-yellow-500/20 text-yellow-400 border-yellow-500/30"><Loader2 className="w-3 h-3 mr-1 animate-spin" />Gerando</Badge>;
    case "error": return <Badge className="bg-red-500/20 text-red-400 border-red-500/30"><XCircle className="w-3 h-3 mr-1" />Erro</Badge>;
    default: return <Badge variant="secondary">Pendente</Badge>;
  }
}

export default function Sessions() {
  const [, navigate] = useLocation();
  const { data: sessions, isLoading } = trpc.sessions.list.useQuery();

  return (
    <AppLayout>
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-black text-foreground">Histórico</h1>
            <p className="text-muted-foreground mt-1">Todas as sessões de geração de vídeo</p>
          </div>
          <Button onClick={() => navigate("/generate")} className="gradient-primary text-white border-0 neon-glow">
            <Zap className="w-4 h-4 mr-2" /> Novo Vídeo
          </Button>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        ) : !sessions?.length ? (
          <Card className="bg-card border-dashed border-border">
            <CardContent className="p-12 text-center">
              <div className="w-16 h-16 rounded-2xl bg-accent flex items-center justify-center mx-auto mb-4">
                <Zap className="w-8 h-8 text-muted-foreground" />
              </div>
              <h3 className="font-bold text-foreground mb-2">Nenhuma sessão ainda</h3>
              <p className="text-sm text-muted-foreground mb-4">Gere seu primeiro vídeo para TikTok Shop</p>
              <Button onClick={() => navigate("/generate")} className="gradient-primary text-white border-0 neon-glow">
                <Zap className="w-4 h-4 mr-2" /> Gerar Vídeo
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {sessions.map((s) => (
              <button key={s.id} onClick={() => navigate(`/sessions/${s.id}`)} className="w-full text-left">
                <Card className="bg-card border-border hover:border-primary/40 transition-all hover:neon-glow">
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between gap-4">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-xl bg-accent flex items-center justify-center shrink-0">
                          {s.videoMode === "influencer" ? <Users className="w-5 h-5 text-purple-400" /> : <Package className="w-5 h-5 text-blue-400" />}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            {statusBadge(s.status)}
                            <Badge variant="outline" className="border-border text-muted-foreground text-xs">
                              {s.videoMode === "influencer" ? "Influencer" : "Produto"}
                            </Badge>
                          </div>
                          <p className="text-sm text-foreground mt-1 truncate">
                            {s.hook ?? "Script sendo gerado..."}
                          </p>
                          <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                            <Clock className="w-3 h-3" />
                            {new Date(s.createdAt).toLocaleString("pt-BR")}
                          </p>
                        </div>
                      </div>
                      <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0" />
                    </div>
                  </CardContent>
                </Card>
              </button>
            ))}
          </div>
        )}
      </div>
    </AppLayout>
  );
}
