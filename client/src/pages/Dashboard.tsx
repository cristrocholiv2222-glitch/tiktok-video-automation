import AppLayout from "@/components/AppLayout";
import { trpc } from "@/lib/trpc";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Users, Package, Zap, CheckCircle, ArrowRight, Sparkles, Video } from "lucide-react";
import { Link } from "wouter";

export default function Dashboard() {
  const { data: stats, isLoading } = trpc.dashboard.stats.useQuery();
  const { data: sessions } = trpc.sessions.list.useQuery();
  const { data: models } = trpc.models.list.useQuery();
  const { data: products } = trpc.products.list.useQuery();

  const recentSessions = sessions?.slice(0, 3) ?? [];

  return (
    <AppLayout>
      <div className="space-y-8">
        <div>
          <h1 className="text-3xl font-black text-foreground">Dashboard</h1>
          <p className="text-muted-foreground mt-1">Sua central de automação de vídeos para TikTok Shop</p>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: "Modelos", value: stats?.totalModels ?? 0, icon: Users, color: "text-purple-400", bg: "bg-purple-400/10" },
            { label: "Produtos", value: stats?.totalProducts ?? 0, icon: Package, color: "text-blue-400", bg: "bg-blue-400/10" },
            { label: "Gerações", value: stats?.totalSessions ?? 0, icon: Zap, color: "text-yellow-400", bg: "bg-yellow-400/10" },
            { label: "Concluídos", value: stats?.completedSessions ?? 0, icon: CheckCircle, color: "text-green-400", bg: "bg-green-400/10" },
          ].map(({ label, value, icon: Icon, color, bg }) => (
            <Card key={label} className="bg-card border-border">
              <CardContent className="p-5">
                <div className={`w-10 h-10 rounded-xl ${bg} flex items-center justify-center mb-3`}>
                  <Icon className={`w-5 h-5 ${color}`} />
                </div>
                <p className="text-2xl font-black text-foreground">{isLoading ? "—" : value}</p>
                <p className="text-xs text-muted-foreground mt-0.5">{label}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <Card className="bg-card border-border hover:border-primary/40 transition-all group cursor-pointer">
            <Link href="/models">
              <CardContent className="p-6">
                <div className="w-12 h-12 rounded-2xl bg-purple-400/10 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                  <Users className="w-6 h-6 text-purple-400" />
                </div>
                <h3 className="font-bold text-foreground mb-1">Cadastrar Modelo</h3>
                <p className="text-sm text-muted-foreground">Adicione fotos das suas influencers IA</p>
                <div className="flex items-center gap-1 text-xs text-purple-400 mt-3 font-medium">
                  {models?.length ?? 0} modelos <ArrowRight className="w-3 h-3" />
                </div>
              </CardContent>
            </Link>
          </Card>

          <Card className="bg-card border-border hover:border-primary/40 transition-all group cursor-pointer">
            <Link href="/products">
              <CardContent className="p-6">
                <div className="w-12 h-12 rounded-2xl bg-blue-400/10 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                  <Package className="w-6 h-6 text-blue-400" />
                </div>
                <h3 className="font-bold text-foreground mb-1">Adicionar Produto</h3>
                <p className="text-sm text-muted-foreground">Importe produtos do TikTok Shop</p>
                <div className="flex items-center gap-1 text-xs text-blue-400 mt-3 font-medium">
                  {products?.length ?? 0} produtos <ArrowRight className="w-3 h-3" />
                </div>
              </CardContent>
            </Link>
          </Card>

          <Card className="bg-gradient-to-br from-primary/20 to-purple-600/20 border-primary/30 hover:border-primary/60 transition-all group cursor-pointer">
            <Link href="/generate">
              <CardContent className="p-6">
                <div className="w-12 h-12 rounded-2xl gradient-primary flex items-center justify-center mb-4 neon-glow group-hover:scale-110 transition-transform">
                  <Zap className="w-6 h-6 text-white" />
                </div>
                <h3 className="font-bold text-foreground mb-1">Gerar Vídeo</h3>
                <p className="text-sm text-muted-foreground">Script + Nano Banana + Veo 3</p>
                <div className="flex items-center gap-1 text-xs text-primary mt-3 font-medium">
                  Criar agora <ArrowRight className="w-3 h-3" />
                </div>
              </CardContent>
            </Link>
          </Card>
        </div>

        {recentSessions.length > 0 && (
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-foreground">Gerações Recentes</h2>
              <Link href="/sessions">
                <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-foreground text-xs">
                  Ver todas <ArrowRight className="w-3 h-3 ml-1" />
                </Button>
              </Link>
            </div>
            <div className="space-y-2">
              {recentSessions.map((session) => (
                <Link key={session.id} href={`/sessions/${session.id}`}>
                  <div className="flex items-center gap-4 p-4 rounded-xl bg-card border border-border hover:border-primary/30 transition-all cursor-pointer">
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                      session.status === "completed" ? "bg-green-400/10" :
                      session.status === "generating" ? "bg-blue-400/10" :
                      session.status === "error" ? "bg-red-400/10" : "bg-yellow-400/10"
                    }`}>
                      <Video className={`w-4 h-4 ${
                        session.status === "completed" ? "text-green-400" :
                        session.status === "generating" ? "text-blue-400" :
                        session.status === "error" ? "text-red-400" : "text-yellow-400"
                      }`} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-foreground truncate">
                        Sessão #{session.id} — {session.environment ?? "Gerando..."}
                      </p>
                      <p className="text-xs text-muted-foreground truncate">{session.hook ?? "Aguardando geração..."}</p>
                    </div>
                    <ArrowRight className="w-4 h-4 text-muted-foreground shrink-0" />
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}

        {!isLoading && stats?.totalModels === 0 && stats?.totalProducts === 0 && (
          <Card className="bg-card border-border border-dashed">
            <CardContent className="p-10 text-center">
              <div className="w-16 h-16 rounded-2xl gradient-primary flex items-center justify-center mx-auto mb-4 neon-glow">
                <Sparkles className="w-8 h-8 text-white" />
              </div>
              <h2 className="text-xl font-bold text-foreground mb-2">Comece agora!</h2>
              <p className="text-muted-foreground mb-6 max-w-sm mx-auto text-sm">
                Adicione uma modelo e um produto para gerar seu primeiro vídeo de influencer IA para TikTok Shop
              </p>
              <div className="flex gap-3 justify-center flex-wrap">
                <Link href="/models">
                  <Button variant="outline" className="border-border">
                    <Users className="w-4 h-4 mr-2" />
                    Adicionar Modelo
                  </Button>
                </Link>
                <Link href="/products">
                  <Button className="gradient-primary text-white border-0 neon-glow">
                    <Package className="w-4 h-4 mr-2" />
                    Adicionar Produto
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </AppLayout>
  );
}
