import { useAuth } from "@/_core/hooks/useAuth";
import { getLoginUrl } from "@/const";
import { Button } from "@/components/ui/button";
import { Video, Zap, TrendingUp, Sparkles, ArrowRight, Play } from "lucide-react";
import { Link } from "wouter";

const features = [
  {
    icon: Zap,
    title: "Script com IA",
    desc: "Gera scripts virais em PT-BR automaticamente a partir da imagem do produto",
  },
  {
    icon: Sparkles,
    title: "Nano Banana Pro",
    desc: "Prompts otimizados para criar visualizações cinematográficas do produto",
  },
  {
    icon: Video,
    title: "Veo 3.1",
    desc: "Prompts prontos para gerar vídeos faceless de alta qualidade no Google Flow",
  },
  {
    icon: TrendingUp,
    title: "Análise de Conversão",
    desc: "IA analisa seu conteúdo e sugere melhorias para aumentar vendas no TikTok Shop",
  },
];

export default function LandingPage() {
  const { isAuthenticated, loading } = useAuth();

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header */}
      <header className="border-b border-border px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl gradient-primary flex items-center justify-center neon-glow">
            <Video className="w-5 h-5 text-white" />
          </div>
          <div>
            <span className="font-bold text-foreground">TikShop</span>
            <span className="text-primary font-bold"> Video AI</span>
          </div>
        </div>
        {!loading && (
          isAuthenticated ? (
            <Link href="/dashboard">
              <Button size="sm" className="gradient-primary text-white border-0 neon-glow">
                Acessar Painel <ArrowRight className="w-4 h-4 ml-1" />
              </Button>
            </Link>
          ) : (
            <Button
              size="sm"
              className="gradient-primary text-white border-0 neon-glow"
              onClick={() => window.location.href = getLoginUrl()}
            >
              Entrar <ArrowRight className="w-4 h-4 ml-1" />
            </Button>
          )
        )}
      </header>

      {/* Hero */}
      <main className="flex-1 flex flex-col items-center justify-center px-6 py-20 text-center">
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-accent border border-primary/30 text-primary text-sm font-medium mb-8">
          <Sparkles className="w-4 h-4" />
          Automação com Google Flow · Nano Banana · Veo 3.1
        </div>

        <h1 className="text-5xl md:text-7xl font-black text-foreground mb-6 leading-tight">
          Crie vídeos virais
          <br />
          <span className="neon-text" style={{ color: "oklch(0.65 0.28 295)" }}>
            para TikTok Shop
          </span>
          <br />
          com IA
        </h1>

        <p className="text-xl text-muted-foreground max-w-2xl mb-10">
          Faça upload da imagem do produto, gere scripts, prompts para Nano Banana e Veo 3 
          automaticamente. Vídeos faceless prontos para publicar.
        </p>

        <div className="flex flex-col sm:flex-row gap-4">
          {isAuthenticated ? (
            <Link href="/dashboard">
              <Button size="lg" className="gradient-primary text-white border-0 neon-glow text-lg px-8 py-6">
                <Play className="w-5 h-5 mr-2" />
                Começar Agora
              </Button>
            </Link>
          ) : (
            <Button
              size="lg"
              className="gradient-primary text-white border-0 neon-glow text-lg px-8 py-6"
              onClick={() => window.location.href = getLoginUrl()}
            >
              <Play className="w-5 h-5 mr-2" />
              Começar Agora
            </Button>
          )}
        </div>

        {/* Features grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-20 max-w-5xl w-full">
          {features.map(({ icon: Icon, title, desc }) => (
            <div
              key={title}
              className="bg-card border border-border rounded-xl p-6 text-left hover:border-primary/50 transition-colors"
            >
              <div className="w-10 h-10 rounded-lg gradient-primary flex items-center justify-center mb-4">
                <Icon className="w-5 h-5 text-white" />
              </div>
              <h3 className="font-semibold text-foreground mb-2">{title}</h3>
              <p className="text-sm text-muted-foreground">{desc}</p>
            </div>
          ))}
        </div>
      </main>

      <footer className="border-t border-border px-6 py-4 text-center text-sm text-muted-foreground">
        TikShop Video AI — Automação de vídeos para TikTok Shop com Google Flow
      </footer>
    </div>
  );
}
