import AppLayout from "@/components/AppLayout";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useState, useCallback } from "react";
import { toast } from "sonner";
import {
  Layers, Play, Download, CheckCircle2, XCircle, Loader2,
  Package, User, ChevronDown, ChevronUp, FileText, FileSpreadsheet,
  Sparkles, AlertCircle
} from "lucide-react";

type VideoMode = "influencer" | "product";
type Audience = "feminino" | "masculino" | "neutro";

interface BatchItem {
  productId: number;
  modelId?: number;
  videoMode: VideoMode;
  productName: string;
  modelName?: string;
}

interface QueueItem extends BatchItem {
  sessionId?: number;
  status: "pending" | "generating" | "completed" | "error";
  error?: string;
  result?: any;
}

export default function Batch() {
  const { data: products } = trpc.products.list.useQuery();
  const { data: models } = trpc.models.list.useQuery();

  const [selectedItems, setSelectedItems] = useState<BatchItem[]>([]);
  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [isRunning, setIsRunning] = useState(false);
  const [targetAudience, setTargetAudience] = useState<Audience>("feminino");
  const [defaultMode, setDefaultMode] = useState<VideoMode>("influencer");
  const [defaultModelId, setDefaultModelId] = useState<number | undefined>();
  const [expandedItems, setExpandedItems] = useState<Set<number>>(new Set());

  const batchStart = trpc.batch.start.useMutation();
  const batchProcessOne = trpc.batch.processOne.useMutation();

  // Adicionar produto à seleção
  const addProduct = (productId: number) => {
    const product = products?.find(p => p.id === productId);
    if (!product) return;
    if (selectedItems.some(i => i.productId === productId)) {
      toast.error("Produto já adicionado");
      return;
    }
    setSelectedItems(prev => [...prev, {
      productId,
      modelId: defaultMode === "influencer" ? defaultModelId : undefined,
      videoMode: defaultMode,
      productName: product.name,
      modelName: defaultModelId ? models?.find(m => m.id === defaultModelId)?.name : undefined,
    }]);
  };

  const removeItem = (productId: number) => {
    setSelectedItems(prev => prev.filter(i => i.productId !== productId));
  };

  const updateItemModel = (productId: number, modelId: number | undefined) => {
    setSelectedItems(prev => prev.map(i => i.productId === productId
      ? { ...i, modelId, modelName: modelId ? models?.find(m => m.id === modelId)?.name : undefined }
      : i
    ));
  };

  const updateItemMode = (productId: number, mode: VideoMode) => {
    setSelectedItems(prev => prev.map(i => i.productId === productId
      ? { ...i, videoMode: mode, modelId: mode === "product" ? undefined : i.modelId }
      : i
    ));
  };

  // Iniciar processamento em lote
  const startBatch = useCallback(async () => {
    if (selectedItems.length === 0) { toast.error("Selecione pelo menos um produto"); return; }
    if (selectedItems.some(i => i.videoMode === "influencer" && !i.modelId)) {
      toast.error("Todos os itens no modo Influencer precisam de uma modelo");
      return;
    }

    setIsRunning(true);
    try {
      // Criar sessões no banco
      const { sessionIds } = await batchStart.mutateAsync({
        items: selectedItems.map(i => ({ productId: i.productId, modelId: i.modelId, videoMode: i.videoMode })),
        targetAudience,
      });

      // Inicializar fila
      const initialQueue: QueueItem[] = selectedItems.map((item, idx) => ({
        ...item,
        sessionId: sessionIds[idx],
        status: "pending",
      }));
      setQueue(initialQueue);

      // Processar um por um
      for (let i = 0; i < initialQueue.length; i++) {
        const item = initialQueue[i];
        if (!item.sessionId) continue;

        // Atualizar status para generating
        setQueue(prev => prev.map((q, idx) => idx === i ? { ...q, status: "generating" } : q));

        try {
          const result = await batchProcessOne.mutateAsync({
            sessionId: item.sessionId,
            targetAudience,
          });
          setQueue(prev => prev.map((q, idx) => idx === i ? { ...q, status: "completed", result } : q));
        } catch (err: any) {
          setQueue(prev => prev.map((q, idx) => idx === i ? { ...q, status: "error", error: err.message } : q));
        }
      }

      toast.success("Processamento em lote concluído!");
    } catch (err: any) {
      toast.error("Erro ao iniciar batch: " + err.message);
    } finally {
      setIsRunning(false);
    }
  }, [selectedItems, targetAudience, batchStart, batchProcessOne]);

  // Exportar como TXT
  const exportTXT = () => {
    const completed = queue.filter(q => q.status === "completed" && q.result);
    if (completed.length === 0) { toast.error("Nenhum item concluído para exportar"); return; }

    let txt = "=== TIKTOK SHOP VIDEO AUTOMATION — BATCH EXPORT ===\n";
    txt += `Gerado em: ${new Date().toLocaleString("pt-BR")}\n`;
    txt += `Total de vídeos: ${completed.length}\n\n`;

    completed.forEach((item, idx) => {
      const r = item.result;
      txt += `${"=".repeat(60)}\n`;
      txt += `PRODUTO ${idx + 1}: ${item.productName}\n`;
      txt += `MODO: ${item.videoMode === "influencer" ? "Influencer" : "Produto"}\n`;
      if (item.modelName) txt += `MODELO: ${item.modelName}\n`;
      txt += `${"=".repeat(60)}\n\n`;

      txt += `--- SCRIPT ---\n`;
      txt += `HOOK: ${r.script?.hook}\n`;
      txt += `FALA: ${r.script?.script}\n`;
      txt += `CTA: ${r.script?.callToAction}\n`;
      txt += `HASHTAGS: ${r.script?.hashtags?.join(" ")}\n\n`;

      txt += `--- PROMPTS NANO BANANA PRO ---\n`;
      r.nanaBanana?.prompts?.forEach((p: any, i: number) => {
        txt += `[Prompt ${i + 1}: ${p.title}]\n${p.prompt}\n\n`;
      });

      txt += `--- PROMPTS VEO 3.1 ---\n`;
      r.veo3?.prompts?.forEach((p: any, i: number) => {
        txt += `[Cena ${i + 1}: ${p.title} — ${p.duration}s]\nPROMPT: ${p.prompt}\nFALA PT-BR: ${p.audioNote}\n\n`;
      });

      txt += `INSTRUÇÕES FLOW: ${r.veo3?.flowInstructions}\n\n`;
    });

    const blob = new Blob([txt], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `batch_prompts_${new Date().toISOString().slice(0, 10)}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Arquivo TXT exportado!");
  };

  // Exportar como CSV
  const exportCSV = () => {
    const completed = queue.filter(q => q.status === "completed" && q.result);
    if (completed.length === 0) { toast.error("Nenhum item concluído para exportar"); return; }

    const rows = [["Produto", "Modo", "Modelo", "Hook", "Script", "CTA", "Hashtags", "Nano Banana 1", "Nano Banana 2", "Nano Banana 3", "Veo3 Cena 1", "Veo3 Cena 2", "Veo3 Cena 3", "Veo3 Cena 4"]];

    completed.forEach(item => {
      const r = item.result;
      const nb = r.nanaBanana?.prompts ?? [];
      const v3 = r.veo3?.prompts ?? [];
      rows.push([
        item.productName,
        item.videoMode,
        item.modelName ?? "",
        r.script?.hook ?? "",
        r.script?.script ?? "",
        r.script?.callToAction ?? "",
        r.script?.hashtags?.join(" ") ?? "",
        nb[0]?.prompt ?? "",
        nb[1]?.prompt ?? "",
        nb[2]?.prompt ?? "",
        v3[0]?.prompt ?? "",
        v3[1]?.prompt ?? "",
        v3[2]?.prompt ?? "",
        v3[3]?.prompt ?? "",
      ]);
    });

    const csv = rows.map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `batch_prompts_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Arquivo CSV exportado!");
  };

  const completedCount = queue.filter(q => q.status === "completed").length;
  const errorCount = queue.filter(q => q.status === "error").length;
  const progress = queue.length > 0 ? Math.round((completedCount + errorCount) / queue.length * 100) : 0;

  return (
    <AppLayout>
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-black text-foreground flex items-center gap-3">
              <Layers className="w-8 h-8 text-primary" />
              Geração em Massa
            </h1>
            <p className="text-muted-foreground mt-1">Selecione vários produtos e gere todos os prompts de uma vez</p>
          </div>
          {queue.length > 0 && completedCount > 0 && (
            <div className="flex gap-2">
              <Button variant="outline" onClick={exportTXT} className="border-border gap-2">
                <FileText className="w-4 h-4" /> Exportar TXT
              </Button>
              <Button variant="outline" onClick={exportCSV} className="border-border gap-2">
                <FileSpreadsheet className="w-4 h-4" /> Exportar CSV
              </Button>
            </div>
          )}
        </div>

        {/* Configurações globais */}
        <Card className="bg-card border-border">
          <CardContent className="p-5 space-y-4">
            <h3 className="font-bold text-foreground">Configurações do Lote</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Público-alvo */}
              <div>
                <p className="text-xs text-muted-foreground uppercase tracking-wide font-medium mb-2">Público-alvo</p>
                <div className="flex gap-2">
                  {(["feminino", "masculino", "neutro"] as Audience[]).map(a => (
                    <button key={a} onClick={() => setTargetAudience(a)}
                      className={`flex-1 py-2 rounded-lg text-xs font-medium border transition-all ${targetAudience === a ? "bg-primary text-primary-foreground border-primary" : "border-border text-muted-foreground hover:border-primary/50"}`}>
                      {a === "feminino" ? "👩 Fem." : a === "masculino" ? "👨 Masc." : "🧑 Neutro"}
                    </button>
                  ))}
                </div>
              </div>

              {/* Modo padrão */}
              <div>
                <p className="text-xs text-muted-foreground uppercase tracking-wide font-medium mb-2">Modo padrão</p>
                <div className="flex gap-2">
                  {(["influencer", "product"] as VideoMode[]).map(m => (
                    <button key={m} onClick={() => setDefaultMode(m)}
                      className={`flex-1 py-2 rounded-lg text-xs font-medium border transition-all ${defaultMode === m ? "bg-primary text-primary-foreground border-primary" : "border-border text-muted-foreground hover:border-primary/50"}`}>
                      {m === "influencer" ? "👤 Influencer" : "📦 Produto"}
                    </button>
                  ))}
                </div>
              </div>

              {/* Modelo padrão */}
              {defaultMode === "influencer" && (
                <div>
                  <p className="text-xs text-muted-foreground uppercase tracking-wide font-medium mb-2">Modelo padrão</p>
                  <select
                    value={defaultModelId ?? ""}
                    onChange={e => setDefaultModelId(e.target.value ? Number(e.target.value) : undefined)}
                    className="w-full bg-accent border border-border rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:border-primary"
                  >
                    <option value="">Selecionar modelo...</option>
                    {models?.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
                  </select>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Seleção de produtos */}
        {queue.length === 0 && (
          <Card className="bg-card border-border">
            <CardContent className="p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-foreground">Selecionar Produtos</h3>
                <Badge variant="outline" className="border-border">{selectedItems.length} selecionados</Badge>
              </div>

              {/* Grid de produtos disponíveis */}
              <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                {products?.filter(p => !selectedItems.some(i => i.productId === p.id)).map(product => (
                  <button key={product.id} onClick={() => addProduct(product.id)}
                    className="flex items-center gap-2 p-3 rounded-xl border border-border hover:border-primary/50 hover:bg-primary/5 transition-all text-left group">
                    <div className="w-10 h-10 rounded-lg overflow-hidden bg-accent shrink-0">
                      {product.imageUrl
                        ? <img src={product.imageUrl} alt={product.name} className="w-full h-full object-cover" />
                        : <Package className="w-5 h-5 m-2.5 text-muted-foreground" />}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-foreground truncate">{product.name}</p>
                      <p className="text-xs text-muted-foreground">{product.category ?? "Geral"}</p>
                    </div>
                  </button>
                ))}
                {products?.length === 0 && (
                  <p className="col-span-3 text-center text-muted-foreground text-sm py-4">Nenhum produto cadastrado</p>
                )}
              </div>

              {/* Itens selecionados */}
              {selectedItems.length > 0 && (
                <div className="space-y-2 pt-2 border-t border-border">
                  <p className="text-xs text-muted-foreground uppercase tracking-wide font-medium">Itens no lote</p>
                  {selectedItems.map(item => (
                    <div key={item.productId} className="flex items-center gap-3 p-3 rounded-xl bg-primary/5 border border-primary/20">
                      <Package className="w-4 h-4 text-primary shrink-0" />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-foreground truncate">{item.productName}</p>
                      </div>
                      {/* Modo por item */}
                      <select value={item.videoMode} onChange={e => updateItemMode(item.productId, e.target.value as VideoMode)}
                        className="bg-accent border border-border rounded-lg px-2 py-1 text-xs text-foreground focus:outline-none focus:border-primary">
                        <option value="influencer">Influencer</option>
                        <option value="product">Produto</option>
                      </select>
                      {/* Modelo por item */}
                      {item.videoMode === "influencer" && (
                        <select value={item.modelId ?? ""} onChange={e => updateItemModel(item.productId, e.target.value ? Number(e.target.value) : undefined)}
                          className="bg-accent border border-border rounded-lg px-2 py-1 text-xs text-foreground focus:outline-none focus:border-primary">
                          <option value="">Modelo...</option>
                          {models?.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
                        </select>
                      )}
                      <button onClick={() => removeItem(item.productId)}
                        className="text-muted-foreground hover:text-red-400 transition-colors text-xs">✕</button>
                    </div>
                  ))}
                </div>
              )}

              {/* Botão iniciar */}
              <Button
                onClick={startBatch}
                disabled={selectedItems.length === 0 || isRunning}
                className="w-full bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white font-bold py-3 gap-2"
              >
                {isRunning ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
                {isRunning ? "Gerando..." : `Gerar ${selectedItems.length} Vídeo${selectedItems.length !== 1 ? "s" : ""} em Lote`}
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Fila de progresso */}
        {queue.length > 0 && (
          <div className="space-y-4">
            {/* Barra de progresso geral */}
            <Card className="bg-card border-border">
              <CardContent className="p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-primary" />
                    <span className="font-bold text-foreground">Progresso do Lote</span>
                  </div>
                  <div className="flex items-center gap-3 text-sm">
                    <span className="text-green-400 flex items-center gap-1"><CheckCircle2 className="w-3.5 h-3.5" /> {completedCount}</span>
                    {errorCount > 0 && <span className="text-red-400 flex items-center gap-1"><XCircle className="w-3.5 h-3.5" /> {errorCount}</span>}
                    <span className="text-muted-foreground">{completedCount + errorCount}/{queue.length}</span>
                  </div>
                </div>
                <div className="w-full bg-accent rounded-full h-3">
                  <div
                    className="h-3 rounded-full bg-gradient-to-r from-purple-600 to-pink-600 transition-all duration-500"
                    style={{ width: `${progress}%` }}
                  />
                </div>
                <p className="text-xs text-muted-foreground text-center">{progress}% concluído</p>

                {/* Botões de exportação */}
                {completedCount > 0 && (
                  <div className="flex gap-2 pt-1">
                    <Button variant="outline" onClick={exportTXT} className="flex-1 border-border gap-2 text-sm">
                      <FileText className="w-4 h-4" /> Exportar TXT
                    </Button>
                    <Button variant="outline" onClick={exportCSV} className="flex-1 border-border gap-2 text-sm">
                      <FileSpreadsheet className="w-4 h-4" /> Exportar CSV
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Lista de itens da fila */}
            {queue.map((item, idx) => (
              <Card key={idx} className={`border transition-all ${
                item.status === "completed" ? "bg-green-500/5 border-green-500/20" :
                item.status === "error" ? "bg-red-500/5 border-red-500/20" :
                item.status === "generating" ? "bg-primary/5 border-primary/30" :
                "bg-card border-border"
              }`}>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      {item.status === "pending" && <div className="w-5 h-5 rounded-full border-2 border-border" />}
                      {item.status === "generating" && <Loader2 className="w-5 h-5 text-primary animate-spin" />}
                      {item.status === "completed" && <CheckCircle2 className="w-5 h-5 text-green-400" />}
                      {item.status === "error" && <XCircle className="w-5 h-5 text-red-400" />}
                      <div>
                        <p className="font-medium text-foreground">{item.productName}</p>
                        <div className="flex items-center gap-2 mt-0.5">
                          <Badge variant="outline" className="text-xs border-border">
                            {item.videoMode === "influencer" ? `👤 ${item.modelName ?? "Influencer"}` : "📦 Produto"}
                          </Badge>
                          {item.status === "generating" && <span className="text-xs text-primary animate-pulse">Gerando script + prompts...</span>}
                          {item.status === "error" && <span className="text-xs text-red-400">{item.error}</span>}
                        </div>
                      </div>
                    </div>
                    {item.status === "completed" && (
                      <button
                        onClick={() => setExpandedItems(prev => {
                          const next = new Set(prev);
                          next.has(idx) ? next.delete(idx) : next.add(idx);
                          return next;
                        })}
                        className="text-muted-foreground hover:text-foreground transition-colors"
                      >
                        {expandedItems.has(idx) ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                      </button>
                    )}
                  </div>

                  {/* Detalhes expandidos */}
                  {item.status === "completed" && expandedItems.has(idx) && item.result && (
                    <div className="mt-4 space-y-3 pt-3 border-t border-border">
                      {/* Script */}
                      <div className="space-y-1">
                        <p className="text-xs text-muted-foreground uppercase tracking-wide font-medium">Script</p>
                        <p className="text-xs text-primary font-bold">"{item.result.script?.hook}"</p>
                        <p className="text-xs text-foreground bg-accent/50 rounded-lg p-3 leading-relaxed">{item.result.script?.script}</p>
                        <p className="text-xs text-green-400">{item.result.script?.callToAction}</p>
                      </div>
                      {/* Nano Banana resumo */}
                      <div>
                        <p className="text-xs text-muted-foreground uppercase tracking-wide font-medium mb-1">Nano Banana ({item.result.nanaBanana?.prompts?.length} prompts)</p>
                        <div className="flex flex-wrap gap-1">
                          {item.result.nanaBanana?.prompts?.map((p: any, i: number) => (
                            <Badge key={i} className="bg-purple-500/20 text-purple-300 border-purple-500/30 text-xs">{p.title}</Badge>
                          ))}
                        </div>
                      </div>
                      {/* Veo 3 resumo */}
                      <div>
                        <p className="text-xs text-muted-foreground uppercase tracking-wide font-medium mb-1">
                          Veo 3 ({item.result.veo3?.prompts?.length} cenas — {item.result.veo3?.prompts?.reduce((a: number, p: any) => a + (p.duration || 0), 0)}s)
                        </p>
                        <div className="flex flex-wrap gap-1">
                          {item.result.veo3?.prompts?.map((p: any, i: number) => (
                            <Badge key={i} className="bg-blue-500/20 text-blue-300 border-blue-500/30 text-xs">{p.title} ({p.duration}s)</Badge>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}

            {/* Novo lote */}
            {!isRunning && (
              <Button variant="outline" onClick={() => { setQueue([]); setSelectedItems([]); }} className="w-full border-border">
                + Novo Lote
              </Button>
            )}
          </div>
        )}

        {/* Estado vazio */}
        {!products?.length && (
          <Card className="bg-card border-border">
            <CardContent className="p-8 text-center">
              <AlertCircle className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
              <p className="text-muted-foreground">Cadastre produtos primeiro para usar a geração em massa</p>
            </CardContent>
          </Card>
        )}
      </div>
    </AppLayout>
  );
}
