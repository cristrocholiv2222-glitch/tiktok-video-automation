import { useState } from "react";
import AppLayout from "@/components/AppLayout";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { useLocation } from "wouter";
import {
  Users, Package, Zap, CheckCircle, Copy, ExternalLink,
  ChevronRight, Sparkles, Video, ImageIcon, Volume2,
} from "lucide-react";

type Step = "mode" | "select" | "script" | "nanaBanana" | "veo3";
type VideoMode = "influencer" | "product";

function StepIndicator({ current }: { current: Step }) {
  const steps: { key: Step; label: string }[] = [
    { key: "mode", label: "Modo" },
    { key: "select", label: "Seleção" },
    { key: "script", label: "Script" },
    { key: "nanaBanana", label: "Nano Banana" },
    { key: "veo3", label: "Veo 3" },
  ];
  const idx = steps.findIndex(s => s.key === current);
  return (
    <div className="flex items-center gap-1 mb-8 flex-wrap">
      {steps.map((s, i) => (
        <div key={s.key} className="flex items-center gap-1">
          <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-all ${
            i < idx ? "bg-green-500/20 text-green-400" :
            i === idx ? "gradient-primary text-white neon-glow" :
            "bg-muted text-muted-foreground"
          }`}>
            {i < idx ? <CheckCircle className="w-3 h-3" /> : <span>{i + 1}</span>}
            <span className="hidden sm:inline">{s.label}</span>
          </div>
          {i < steps.length - 1 && <ChevronRight className="w-3 h-3 text-muted-foreground" />}
        </div>
      ))}
    </div>
  );
}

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

export default function Generate() {
  const [, navigate] = useLocation();
  const [step, setStep] = useState<Step>("mode");
  const [videoMode, setVideoMode] = useState<VideoMode>("influencer");
  const [selectedModelId, setSelectedModelId] = useState<number | null>(null);
  const [selectedProductId, setSelectedProductId] = useState<number | null>(null);
  const [sessionId, setSessionId] = useState<number | null>(null);
  const [scriptData, setScriptData] = useState<any>(null);
  const [nanaBananaData, setNanaBananaData] = useState<any>(null);
  const [veo3Data, setVeo3Data] = useState<any>(null);
  const [targetAudience, setTargetAudience] = useState<"feminino" | "masculino" | "neutro">("feminino");

  const { data: models } = trpc.models.list.useQuery();
  const { data: products } = trpc.products.list.useQuery();

  const generateScriptMutation = trpc.sessions.generateScript.useMutation({
    onSuccess: (data) => { setScriptData(data); setSessionId(data.sessionId); },
    onError: (e) => { toast.error(e.message); setStep("select"); },
  });
  const generateNanaMutation = trpc.sessions.generateNanaBanana.useMutation({
    onSuccess: (data) => { setNanaBananaData(data); },
    onError: (e) => { toast.error(e.message); },
  });
  const generateVeoMutation = trpc.sessions.generateVeo3.useMutation({
    onSuccess: (data) => { setVeo3Data(data); },
    onError: (e) => { toast.error(e.message); },
  });

  const selectedModel = models?.find(m => m.id === selectedModelId);
  const selectedProduct = products?.find(p => p.id === selectedProductId);

  const handleGenerateScript = (audience?: "feminino" | "masculino" | "neutro") => {
    if (!selectedProductId) { toast.error("Selecione um produto"); return; }
    if (videoMode === "influencer" && !selectedModelId) { toast.error("Selecione uma modelo"); return; }
    const aud = audience ?? targetAudience;
    setStep("script");
    setScriptData(null);
    generateScriptMutation.mutate({
      productId: selectedProductId,
      modelId: videoMode === "influencer" ? selectedModelId! : undefined,
      videoMode,
      targetAudience: aud,
    });
  };

  const handleGenerateNana = () => {
    if (!sessionId) return;
    setStep("nanaBanana");
    generateNanaMutation.mutate({ sessionId });
  };

  const handleGenerateVeo = () => {
    if (!sessionId) return;
    setStep("veo3");
    generateVeoMutation.mutate({ sessionId });
  };

  const handleReset = () => {
    setStep("mode");
    setSelectedModelId(null);
    setSelectedProductId(null);
    setSessionId(null);
    setScriptData(null);
    setNanaBananaData(null);
    setVeo3Data(null);
  };

  return (
    <AppLayout>
      <div className="max-w-3xl mx-auto space-y-6">
        <div>
          <h1 className="text-3xl font-black text-foreground">Gerar Vídeo</h1>
          <p className="text-muted-foreground mt-1">Crie prompts otimizados para Nano Banana + Veo 3</p>
        </div>

        <StepIndicator current={step} />

        {/* STEP 1: Modo */}
        {step === "mode" && (
          <div className="space-y-4">
            <h2 className="text-lg font-bold text-foreground">Escolha o estilo do vídeo</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <button
                onClick={() => { setVideoMode("influencer"); setStep("select"); }}
                className="p-6 rounded-2xl border-2 border-border bg-card text-left transition-all hover:scale-[1.02] hover:border-primary/40 hover:neon-glow"
              >
                <div className="w-12 h-12 rounded-xl bg-purple-400/10 flex items-center justify-center mb-4">
                  <Users className="w-6 h-6 text-purple-400" />
                </div>
                <h3 className="font-bold text-foreground mb-1">Modo Influencer</h3>
                <p className="text-sm text-muted-foreground">Modelo segurando o produto em loja, com fala animada em PT-BR</p>
                <div className="mt-3 flex flex-wrap gap-1">
                  <Badge variant="secondary" className="text-xs">Modelo + Produto</Badge>
                  <Badge variant="secondary" className="text-xs">Nano Banana</Badge>
                  <Badge variant="secondary" className="text-xs">Veo 3</Badge>
                </div>
              </button>

              <button
                onClick={() => { setVideoMode("product"); setStep("select"); }}
                className="p-6 rounded-2xl border-2 border-border bg-card text-left transition-all hover:scale-[1.02] hover:border-primary/40"
              >
                <div className="w-12 h-12 rounded-xl bg-blue-400/10 flex items-center justify-center mb-4">
                  <Package className="w-6 h-6 text-blue-400" />
                </div>
                <h3 className="font-bold text-foreground mb-1">Modo Produto</h3>
                <p className="text-sm text-muted-foreground">Close no produto com mãos, sem rosto, estilo showcase/unboxing</p>
                <div className="mt-3 flex flex-wrap gap-1">
                  <Badge variant="secondary" className="text-xs">Só Produto</Badge>
                  <Badge variant="secondary" className="text-xs">Nano Banana</Badge>
                  <Badge variant="secondary" className="text-xs">Veo 3</Badge>
                </div>
              </button>
            </div>
          </div>
        )}

        {/* STEP 2: Seleção */}
        {step === "select" && (
          <div className="space-y-6">
            <Badge className={videoMode === "influencer" ? "bg-purple-500/20 text-purple-300 border-purple-500/30" : "bg-blue-500/20 text-blue-300 border-blue-500/30"}>
              {videoMode === "influencer" ? "Modo Influencer" : "Modo Produto"}
            </Badge>

            {videoMode === "influencer" && (
              <div>
                <h2 className="text-lg font-bold text-foreground mb-3">Selecione a Modelo</h2>
                {!models?.length ? (
                  <Card className="bg-card border-dashed border-border">
                    <CardContent className="p-6 text-center">
                      <p className="text-muted-foreground text-sm mb-3">Nenhuma modelo cadastrada</p>
                      <Button variant="outline" onClick={() => navigate("/models")} className="border-border text-sm">
                        <Users className="w-4 h-4 mr-2" /> Adicionar Modelo
                      </Button>
                    </CardContent>
                  </Card>
                ) : (
                  <div className="grid grid-cols-3 sm:grid-cols-5 gap-3">
                    {models.map((m) => (
                      <button key={m.id} onClick={() => setSelectedModelId(m.id)}
                        className={`rounded-xl overflow-hidden border-2 transition-all ${selectedModelId === m.id ? "border-primary neon-glow scale-105" : "border-border hover:border-primary/40"}`}>
                        <div className="aspect-[3/4] bg-accent">
                          {m.imageUrl ? <img src={m.imageUrl} alt={m.name} className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center"><ImageIcon className="w-6 h-6 text-muted-foreground" /></div>}
                        </div>
                        <div className="p-1.5 bg-card"><p className="text-xs font-medium text-foreground truncate">{m.name}</p></div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            <div>
              <h2 className="text-lg font-bold text-foreground mb-3">Selecione o Produto</h2>
              {!products?.length ? (
                <Card className="bg-card border-dashed border-border">
                  <CardContent className="p-6 text-center">
                    <p className="text-muted-foreground text-sm mb-3">Nenhum produto cadastrado</p>
                    <Button variant="outline" onClick={() => navigate("/products")} className="border-border text-sm">
                      <Package className="w-4 h-4 mr-2" /> Adicionar Produto
                    </Button>
                  </CardContent>
                </Card>
              ) : (
                <div className="grid grid-cols-3 sm:grid-cols-5 gap-3">
                  {products.map((p) => (
                    <button key={p.id} onClick={() => setSelectedProductId(p.id)}
                      className={`rounded-xl overflow-hidden border-2 transition-all ${selectedProductId === p.id ? "border-primary neon-glow scale-105" : "border-border hover:border-primary/40"}`}>
                      <div className="aspect-square bg-accent">
                        {p.imageUrl ? <img src={p.imageUrl} alt={p.name} className="w-full h-full object-contain p-1" /> : <div className="w-full h-full flex items-center justify-center"><Package className="w-6 h-6 text-muted-foreground" /></div>}
                      </div>
                      <div className="p-1.5 bg-card">
                        <p className="text-xs font-medium text-foreground truncate">{p.name}</p>
                        {p.price && <p className="text-xs text-green-400 font-bold">{p.price}</p>}
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {(selectedProduct || (videoMode === "influencer" && selectedModel)) && (
              <Card className="bg-card border-border">
                <CardContent className="p-4">
                  <p className="text-xs text-muted-foreground mb-2 font-medium uppercase tracking-wide">Selecionado</p>
                  <div className="flex gap-4 flex-wrap">
                    {videoMode === "influencer" && selectedModel && (
                      <div className="flex items-center gap-2">
                        <img src={selectedModel.imageUrl} alt={selectedModel.name} className="w-8 h-10 object-cover rounded" />
                        <div><p className="text-xs text-muted-foreground">Modelo</p><p className="text-sm font-medium text-foreground">{selectedModel.name}</p></div>
                      </div>
                    )}
                    {selectedProduct && (
                      <div className="flex items-center gap-2">
                        <img src={selectedProduct.imageUrl} alt={selectedProduct.name} className="w-8 h-8 object-contain rounded" />
                        <div><p className="text-xs text-muted-foreground">Produto</p><p className="text-sm font-medium text-foreground">{selectedProduct.name}</p></div>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Seletor de público-alvo */}
            <div className="space-y-2">
              <p className="text-sm font-medium text-foreground">Público-alvo do vídeo</p>
              <div className="flex gap-2">
                {(["feminino", "masculino", "neutro"] as const).map((aud) => (
                  <button
                    key={aud}
                    onClick={() => setTargetAudience(aud)}
                    className={`flex-1 py-2 px-3 rounded-xl text-sm font-medium border-2 transition-all capitalize ${
                      targetAudience === aud
                        ? "border-primary gradient-primary text-white neon-glow"
                        : "border-border bg-card text-muted-foreground hover:border-primary/40"
                    }`}
                  >
                    {aud === "feminino" ? "👩 Feminino" : aud === "masculino" ? "👨 Masculino" : "🧑 Neutro"}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex gap-3">
              <Button variant="outline" onClick={() => setStep("mode")} className="border-border">Voltar</Button>
              <Button
                onClick={() => handleGenerateScript()}
                disabled={!selectedProductId || (videoMode === "influencer" && !selectedModelId)}
                className="gradient-primary text-white border-0 neon-glow flex-1"
              >
                <Sparkles className="w-4 h-4 mr-2" /> Gerar Script com IA
              </Button>
            </div>
          </div>
        )}

        {/* STEP 3: Script */}
        {step === "script" && (
          <div className="space-y-4">
            <h2 className="text-lg font-bold text-foreground">Script Gerado pela IA</h2>
            {generateScriptMutation.isPending ? (
              <Card className="bg-card border-border">
                <CardContent className="p-8 text-center">
                  <div className="w-16 h-16 rounded-2xl gradient-primary flex items-center justify-center mx-auto mb-4 neon-glow animate-pulse">
                    <Sparkles className="w-8 h-8 text-white" />
                  </div>
                  <p className="text-foreground font-medium">A IA está criando o script...</p>
                  <p className="text-sm text-muted-foreground mt-1">Analisando produto e gerando fala em PT-BR</p>
                </CardContent>
              </Card>
            ) : scriptData ? (
              <div className="space-y-4">
                <Card className="bg-card border-border">
                  <CardContent className="p-5 space-y-4">
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Hook de Abertura</p>
                        <CopyButton text={scriptData.hook} />
                      </div>
                      <p className="text-lg font-bold text-primary">"{scriptData.hook}"</p>
                    </div>
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide flex items-center gap-1">
                          <Volume2 className="w-3 h-3" /> Script Completo (PT-BR)
                        </p>
                        <CopyButton text={scriptData.script} />
                      </div>
                      <p className="text-sm text-foreground bg-accent/50 rounded-xl p-4 leading-relaxed">{scriptData.script}</p>
                    </div>
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">CTA Final</p>
                        <CopyButton text={scriptData.callToAction} />
                      </div>
                      <p className="text-sm font-bold text-green-400">{scriptData.callToAction}</p>
                    </div>
                    <div>
                      <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-2">Ambiente do Vídeo</p>
                      <Badge variant="outline" className="border-border text-foreground">{scriptData.environment}</Badge>
                    </div>
                    <div>
                      <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-2">Hashtags</p>
                      <div className="flex flex-wrap gap-1">
                        {scriptData.hashtags?.map((h: string) => <Badge key={h} variant="secondary" className="text-xs">{h}</Badge>)}
                      </div>
                    </div>
                  </CardContent>
                </Card>
                {/* Botão Copiar Tudo do Script */}
                <div className="flex justify-end">
                  <button
                    onClick={() => {
                      const tudo = `HOOK: "${scriptData.hook}"\n\nFALA COMPLETA:\n${scriptData.script}\n\nCTA: ${scriptData.callToAction}\n\nHASHTAGS: ${scriptData.hashtags?.join(' ')}`;
                      navigator.clipboard.writeText(tudo);
                      toast.success("Script completo copiado!");
                    }}
                    className="flex items-center gap-1.5 text-xs text-primary hover:text-primary/80 border border-primary/30 rounded-lg px-3 py-1.5 transition-colors hover:bg-primary/10"
                  >
                    <Copy className="w-3 h-3" /> Copiar Script Completo
                  </button>
                </div>
                {/* Botões de ação da etapa 3 */}
                <div className="space-y-3">
                  <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Regenerar script com outro público</p>
                  <div className="flex gap-2">
                    {(["feminino", "masculino", "neutro"] as const).map((aud) => (
                      <button
                        key={aud}
                        onClick={() => { setTargetAudience(aud); handleGenerateScript(aud); }}
                        disabled={generateScriptMutation.isPending}
                        className="flex-1 py-2 px-3 rounded-xl text-xs font-medium border border-border bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground transition-all disabled:opacity-50 capitalize"
                      >
                        {aud === "feminino" ? "👩 Feminino" : aud === "masculino" ? "👨 Masculino" : "🧑 Neutro"}
                      </button>
                    ))}
                  </div>
                  <Button onClick={handleGenerateNana} className="w-full gradient-primary text-white border-0 neon-glow">
                    <ImageIcon className="w-4 h-4 mr-2" /> Gerar Prompts Nano Banana
                  </Button>
                </div>
              </div>
            ) : null}
          </div>
        )}

        {/* STEP 4: Nano Banana */}
        {step === "nanaBanana" && (
          <div className="space-y-4">
            <h2 className="text-lg font-bold text-foreground">Prompts para Nano Banana Pro</h2>
            {generateNanaMutation.isPending ? (
              <Card className="bg-card border-border">
                <CardContent className="p-8 text-center">
                  <div className="w-16 h-16 rounded-2xl bg-purple-400/10 flex items-center justify-center mx-auto mb-4 animate-pulse">
                    <ImageIcon className="w-8 h-8 text-purple-400" />
                  </div>
                  <p className="text-foreground font-medium">Gerando prompts de imagem...</p>
                  <p className="text-sm text-muted-foreground mt-1">Criando 3 variações para o Nano Banana Pro</p>
                </CardContent>
              </Card>
            ) : nanaBananaData ? (
              <div className="space-y-4">
                <Card className="bg-purple-500/5 border-purple-500/20">
                  <CardContent className="p-4">
                    <div className="flex items-center gap-2 mb-2">
                      <ExternalLink className="w-4 h-4 text-purple-400" />
                      <p className="text-sm font-medium text-purple-300">Como usar no Google Flow</p>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      1. Abra o <strong>Google Flow</strong> → Nano Banana Pro<br />
                      2. Cole o prompt abaixo no campo de texto<br />
                      3. Faça upload da foto da modelo + produto como referência<br />
                      4. Gere e salve a imagem para usar no Veo 3
                    </p>
                  </CardContent>
                </Card>

                {/* Botão Copiar Tudo */}
                <div className="flex justify-end">
                  <button
                    onClick={() => {
                      const all = nanaBananaData.prompts?.map((p: any, i: number) => `--- Prompt ${i + 1}: ${p.title} ---\n${p.prompt}`).join("\n\n");
                      navigator.clipboard.writeText(all ?? "");
                      toast.success("Todos os prompts copiados!");
                    }}
                    className="flex items-center gap-1.5 text-xs text-purple-400 hover:text-purple-300 border border-purple-500/30 rounded-lg px-3 py-1.5 transition-colors hover:bg-purple-500/10"
                  >
                    <Copy className="w-3 h-3" /> Copiar Todos os Prompts
                  </button>
                </div>

                {nanaBananaData.prompts?.map((p: any, i: number) => (
                  <Card key={i} className="bg-card border-border">
                    <CardContent className="p-5 space-y-3">
                      <div className="flex items-center justify-between">
                        <Badge className="bg-purple-500/20 text-purple-300 border-purple-500/30">{p.title}</Badge>
                        <CopyButton text={p.prompt} />
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground mb-1 font-medium uppercase tracking-wide">Prompt</p>
                        <p className="text-xs text-foreground bg-accent/50 rounded-lg p-3 font-mono leading-relaxed">{p.prompt}</p>
                      </div>
                      <p className="text-xs text-yellow-400/80 flex items-start gap-1">
                        <Sparkles className="w-3 h-3 mt-0.5 shrink-0" />{p.tip}
                      </p>
                    </CardContent>
                  </Card>
                ))}

                <Button onClick={handleGenerateVeo} className="w-full gradient-primary text-white border-0 neon-glow">
                  <Video className="w-4 h-4 mr-2" /> Gerar Prompts Veo 3
                </Button>
              </div>
            ) : null}
          </div>
        )}

        {/* STEP 5: Veo 3 */}
        {step === "veo3" && (
          <div className="space-y-4">
            <h2 className="text-lg font-bold text-foreground">Prompts para Veo 3.1</h2>
            {generateVeoMutation.isPending ? (
              <Card className="bg-card border-border">
                <CardContent className="p-8 text-center">
                  <div className="w-16 h-16 rounded-2xl bg-blue-400/10 flex items-center justify-center mx-auto mb-4 animate-pulse">
                    <Video className="w-8 h-8 text-blue-400" />
                  </div>
                  <p className="text-foreground font-medium">Gerando prompts de vídeo...</p>
                  <p className="text-sm text-muted-foreground mt-1">Criando cenas cinematográficas para o Veo 3.1</p>
                </CardContent>
              </Card>
            ) : veo3Data ? (
              <div className="space-y-4">
                {veo3Data.flowInstructions && (
                  <Card className="bg-blue-500/5 border-blue-500/20">
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <ExternalLink className="w-4 h-4 text-blue-400" />
                          <p className="text-sm font-medium text-blue-300">Instruções para o Google Flow</p>
                        </div>
                        <CopyButton text={veo3Data.flowInstructions} />
                      </div>
                      <p className="text-xs text-muted-foreground whitespace-pre-line">{veo3Data.flowInstructions}</p>
                    </CardContent>
                  </Card>
                )}

                {/* Botão Copiar Tudo + Duração Total */}
                <div className="flex items-center justify-between">
                  <p className="text-xs text-muted-foreground">
                    ⏱ Duração total estimada: <span className="text-blue-300 font-medium">{veo3Data.prompts?.reduce((acc: number, p: any) => acc + (Number(p.duration) || 0), 0)}s</span>
                  </p>
                  <button
                    onClick={() => {
                      const all = veo3Data.prompts?.map((p: any, i: number) => `--- Cena ${i + 1}: ${p.title} (${p.duration}s) ---\nPROMPT:\n${p.prompt}\n\nFALA (PT-BR):\n${p.audioNote}`).join("\n\n");
                      navigator.clipboard.writeText(all ?? "");
                      toast.success("Todos os prompts Veo 3 copiados!");
                    }}
                    className="flex items-center gap-1.5 text-xs text-blue-400 hover:text-blue-300 border border-blue-500/30 rounded-lg px-3 py-1.5 transition-colors hover:bg-blue-500/10"
                  >
                    <Copy className="w-3 h-3" /> Copiar Todos
                  </button>
                </div>

                {veo3Data.prompts?.map((p: any, i: number) => (
                  <Card key={i} className="bg-card border-border">
                    <CardContent className="p-5 space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Badge className="bg-blue-500/20 text-blue-300 border-blue-500/30">{p.title}</Badge>
                          <Badge variant="outline" className="border-border text-muted-foreground text-xs">{p.duration}s</Badge>
                        </div>
                        <CopyButton text={p.prompt} />
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground mb-1 font-medium uppercase tracking-wide">Prompt Veo 3</p>
                        <p className="text-xs text-foreground bg-accent/50 rounded-lg p-3 font-mono leading-relaxed">{p.prompt}</p>
                      </div>
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <p className="text-xs text-muted-foreground font-medium uppercase tracking-wide flex items-center gap-1">
                            <Volume2 className="w-3 h-3" /> Áudio/Fala (PT-BR)
                          </p>
                          <CopyButton text={p.audioNote} />
                        </div>
                        <p className="text-xs text-green-400 bg-green-500/5 rounded-lg p-3">{p.audioNote}</p>
                      </div>
                      <p className="text-xs text-yellow-400/80 flex items-start gap-1">
                        <Sparkles className="w-3 h-3 mt-0.5 shrink-0" />{p.tip}
                      </p>
                    </CardContent>
                  </Card>
                ))}

                <Card className="bg-green-500/5 border-green-500/20">
                  <CardContent className="p-5 text-center">
                    <CheckCircle className="w-10 h-10 text-green-400 mx-auto mb-3" />
                    <h3 className="font-bold text-foreground mb-1">Prompts prontos!</h3>
                    <p className="text-sm text-muted-foreground mb-4">
                      Use os prompts acima no Google Flow com o Auto Flow instalado para gerar seu vídeo
                    </p>
                    <div className="flex gap-3 justify-center flex-wrap">
                      <Button variant="outline" onClick={() => navigate("/sessions")} className="border-border text-sm">
                        Ver Histórico
                      </Button>
                      <Button onClick={handleReset} className="gradient-primary text-white border-0 neon-glow text-sm">
                        <Zap className="w-4 h-4 mr-2" /> Novo Vídeo
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </div>
            ) : null}
          </div>
        )}
      </div>
    </AppLayout>
  );
}
