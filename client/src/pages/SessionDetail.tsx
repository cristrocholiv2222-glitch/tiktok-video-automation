import AppLayout from "@/components/AppLayout";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useLocation, useParams } from "wouter";
import { useState } from "react";
import { ArrowLeft, Copy, CheckCircle, Volume2, ImageIcon, Video, Sparkles, ExternalLink, Loader2 } from "lucide-react";

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button onClick={() => { navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 2000); }}
      className="flex items-center gap-1 text-xs text-muted-foreground hover:text-primary transition-colors">
      {copied ? <CheckCircle className="w-3 h-3 text-green-400" /> : <Copy className="w-3 h-3" />}
      {copied ? "Copiado!" : "Copiar"}
    </button>
  );
}

export default function SessionDetail() {
  const params = useParams<{ id: string }>();
  const [, navigate] = useLocation();
  const { data: session, isLoading } = trpc.sessions.getById.useQuery({ id: Number(params.id) });

  if (isLoading) return (
    <AppLayout>
      <div className="flex items-center justify-center py-16">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    </AppLayout>
  );

  if (!session) return (
    <AppLayout>
      <div className="text-center py-16">
        <p className="text-muted-foreground">Sessão não encontrada</p>
        <Button onClick={() => navigate("/sessions")} className="mt-4 border-border" variant="outline">
          <ArrowLeft className="w-4 h-4 mr-2" /> Voltar
        </Button>
      </div>
    </AppLayout>
  );

  const nanaBananaPrompts = session.nanaBananaPrompts as any[] | null;
  const veo3Prompts = session.veo3Prompts as any[] | null;
  const hashtags = session.hashtags as string[] | null;

  return (
    <AppLayout>
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="flex items-center gap-3">
          <Button variant="outline" onClick={() => navigate("/sessions")} className="border-border">
            <ArrowLeft className="w-4 h-4" />
          </Button>
          <div>
            <h1 className="text-2xl font-black text-foreground">Detalhes da Sessão #{session.id}</h1>
            <p className="text-muted-foreground text-sm">{new Date(session.createdAt).toLocaleString("pt-BR")}</p>
          </div>
        </div>

        <div className="flex gap-2 flex-wrap">
          <Badge className={session.status === "completed" ? "bg-green-500/20 text-green-400 border-green-500/30" : session.status === "error" ? "bg-red-500/20 text-red-400 border-red-500/30" : "bg-yellow-500/20 text-yellow-400 border-yellow-500/30"}>
            {session.status}
          </Badge>
          <Badge variant="outline" className="border-border text-muted-foreground">
            {session.videoMode === "influencer" ? "Modo Influencer" : "Modo Produto"}
          </Badge>
        </div>

        {/* Script */}
        {session.script && (
          <Card className="bg-card border-border">
            <CardContent className="p-5 space-y-4">
              <div className="flex items-center gap-2 mb-1">
                <Volume2 className="w-4 h-4 text-primary" />
                <h3 className="font-bold text-foreground">Script</h3>
              </div>
              {session.hook && (
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <p className="text-xs text-muted-foreground uppercase tracking-wide font-medium">Hook</p>
                    <CopyButton text={session.hook} />
                  </div>
                  <p className="text-lg font-bold text-primary">"{session.hook}"</p>
                </div>
              )}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <p className="text-xs text-muted-foreground uppercase tracking-wide font-medium">Fala Completa</p>
                  <CopyButton text={session.script} />
                </div>
                <p className="text-sm text-foreground bg-accent/50 rounded-xl p-4 leading-relaxed">{session.script}</p>
              </div>
              {session.callToAction && (
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <p className="text-xs text-muted-foreground uppercase tracking-wide font-medium">CTA</p>
                    <CopyButton text={session.callToAction} />
                  </div>
                  <p className="text-sm font-bold text-green-400">{session.callToAction}</p>
                </div>
              )}
              {session.environment && (
                <div>
                  <p className="text-xs text-muted-foreground uppercase tracking-wide font-medium mb-1">Ambiente</p>
                  <Badge variant="outline" className="border-border text-foreground">{session.environment}</Badge>
                </div>
              )}
              {hashtags?.length && (
                <div>
                  <p className="text-xs text-muted-foreground uppercase tracking-wide font-medium mb-2">Hashtags</p>
                  <div className="flex flex-wrap gap-1">{hashtags.map((h: string) => <Badge key={h} variant="secondary" className="text-xs">{h}</Badge>)}</div>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Nano Banana Prompts */}
        {nanaBananaPrompts?.length && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ImageIcon className="w-4 h-4 text-purple-400" />
                <h3 className="font-bold text-foreground">Prompts Nano Banana Pro</h3>
              </div>
              <button
                onClick={() => {
                  const all = nanaBananaPrompts.map((p: any, i: number) => `--- Prompt ${i + 1}: ${p.title} ---\n${p.prompt}`).join("\n\n");
                  navigator.clipboard.writeText(all);
                }}
                className="flex items-center gap-1.5 text-xs text-purple-400 hover:text-purple-300 border border-purple-500/30 rounded-lg px-3 py-1.5 transition-colors hover:bg-purple-500/10"
              >
                <Copy className="w-3 h-3" /> Copiar Todos
              </button>
            </div>
            {nanaBananaPrompts.map((p: any, i: number) => (
              <Card key={i} className="bg-card border-border">
                <CardContent className="p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <Badge className="bg-purple-500/20 text-purple-300 border-purple-500/30">{p.title}</Badge>
                    <CopyButton text={p.prompt} />
                  </div>
                  <p className="text-xs text-foreground bg-accent/50 rounded-lg p-3 font-mono leading-relaxed">{p.prompt}</p>
                  <p className="text-xs text-yellow-400/80 flex items-start gap-1"><Sparkles className="w-3 h-3 mt-0.5 shrink-0" />{p.tip}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* Veo 3 Prompts */}
        {veo3Prompts?.length && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Video className="w-4 h-4 text-blue-400" />
                <h3 className="font-bold text-foreground">Prompts Veo 3.1</h3>
                <span className="text-xs text-muted-foreground">⏱ {veo3Prompts.reduce((acc: number, p: any) => acc + (Number(p.duration) || 0), 0)}s total</span>
              </div>
              <button
                onClick={() => {
                  const all = veo3Prompts.map((p: any, i: number) => `--- Cena ${i + 1}: ${p.title} (${p.duration}s) ---\nPROMPT:\n${p.prompt}\n\nFALA (PT-BR):\n${p.audioNote}`).join("\n\n");
                  navigator.clipboard.writeText(all);
                }}
                className="flex items-center gap-1.5 text-xs text-blue-400 hover:text-blue-300 border border-blue-500/30 rounded-lg px-3 py-1.5 transition-colors hover:bg-blue-500/10"
              >
                <Copy className="w-3 h-3" /> Copiar Todos
              </button>
            </div>
            {session.flowInstructions && (
              <Card className="bg-blue-500/5 border-blue-500/20">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <ExternalLink className="w-4 h-4 text-blue-400" />
                      <p className="text-sm font-medium text-blue-300">Instruções Google Flow</p>
                    </div>
                    <CopyButton text={session.flowInstructions} />
                  </div>
                  <p className="text-xs text-muted-foreground whitespace-pre-line">{session.flowInstructions}</p>
                </CardContent>
              </Card>
            )}
            {veo3Prompts.map((p: any, i: number) => (
              <Card key={i} className="bg-card border-border">
                <CardContent className="p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Badge className="bg-blue-500/20 text-blue-300 border-blue-500/30">{p.title}</Badge>
                      <Badge variant="outline" className="border-border text-muted-foreground text-xs">{p.duration}s</Badge>
                    </div>
                    <CopyButton text={p.prompt} />
                  </div>
                  <p className="text-xs text-foreground bg-accent/50 rounded-lg p-3 font-mono leading-relaxed">{p.prompt}</p>
                  <p className="text-xs text-green-400 bg-green-500/5 rounded-lg p-3">{p.audioNote}</p>
                  <p className="text-xs text-yellow-400/80 flex items-start gap-1"><Sparkles className="w-3 h-3 mt-0.5 shrink-0" />{p.tip}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </AppLayout>
  );
}
