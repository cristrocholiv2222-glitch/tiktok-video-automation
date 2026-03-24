import { useState, useRef } from "react";
import AppLayout from "@/components/AppLayout";
import { trpc } from "@/lib/trpc";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Package, Plus, Trash2, Upload, ImageIcon, Tag } from "lucide-react";
import { toast } from "sonner";

const CATEGORIES = [
  "Beleza & Skincare","Moda & Roupas","Calçados","Acessórios",
  "Casa & Decoração","Cozinha","Eletrônicos","Fitness & Esporte",
  "Saúde & Bem-estar","Bebidas & Alimentos","Outros",
];

export default function Products() {
  const utils = trpc.useUtils();
  const { data: products, isLoading } = trpc.products.list.useQuery();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [category, setCategory] = useState("");
  const [description, setDescription] = useState("");
  const [preview, setPreview] = useState<string | null>(null);
  const [fileData, setFileData] = useState<{ base64: string; filename: string; contentType: string } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const uploadMutation = trpc.products.uploadImage.useMutation();
  const createMutation = trpc.products.create.useMutation({
    onSuccess: () => {
      utils.products.list.invalidate();
      utils.dashboard.stats.invalidate();
      toast.success("Produto adicionado!");
      setOpen(false);
      setName(""); setPrice(""); setCategory(""); setDescription(""); setPreview(null); setFileData(null);
    },
    onError: (e) => toast.error(e.message),
  });
  const deleteMutation = trpc.products.delete.useMutation({
    onSuccess: () => { utils.products.list.invalidate(); utils.dashboard.stats.invalidate(); toast.success("Produto removido"); },
    onError: (e) => toast.error(e.message),
  });

  const handleFile = (file: File) => {
    if (!file.type.startsWith("image/")) { toast.error("Selecione uma imagem"); return; }
    if (file.size > 20 * 1024 * 1024) { toast.error("Imagem deve ter menos de 20MB"); return; }
    const reader = new FileReader();
    reader.onload = (e) => {
      const result = e.target?.result as string;
      setPreview(result);
      setFileData({ base64: result.split(",")[1], filename: file.name, contentType: file.type });
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async () => {
    if (!name.trim()) { toast.error("Digite o nome do produto"); return; }
    if (!fileData) { toast.error("Selecione uma foto do produto"); return; }
    try {
      const { url, key } = await uploadMutation.mutateAsync(fileData);
      await createMutation.mutateAsync({ name, imageUrl: url, imageKey: key, price: price || undefined, category: category || undefined, description: description || undefined });
    } catch {}
  };

  const loading = uploadMutation.isPending || createMutation.isPending;

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-black text-foreground">Produtos</h1>
            <p className="text-muted-foreground mt-1">Produtos do TikTok Shop para seus vídeos</p>
          </div>
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button className="gradient-primary text-white border-0 neon-glow"><Plus className="w-4 h-4 mr-2" />Novo Produto</Button>
            </DialogTrigger>
            <DialogContent className="bg-card border-border max-w-md">
              <DialogHeader><DialogTitle className="text-foreground">Adicionar Produto</DialogTitle></DialogHeader>
              <div className="space-y-4 mt-2">
                <div className="border-2 border-dashed border-border rounded-xl p-6 text-center cursor-pointer hover:border-primary/50 transition-colors"
                  onClick={() => fileRef.current?.click()}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => { e.preventDefault(); const f = e.dataTransfer.files[0]; if (f) handleFile(f); }}>
                  {preview ? (
                    <img src={preview} alt="preview" className="w-32 h-32 object-contain rounded-lg mx-auto" />
                  ) : (
                    <div className="space-y-2">
                      <div className="w-12 h-12 rounded-xl bg-blue-400/10 flex items-center justify-center mx-auto"><Upload className="w-6 h-6 text-blue-400" /></div>
                      <p className="text-sm text-muted-foreground">Foto do produto do TikTok Shop</p>
                      <p className="text-xs text-muted-foreground">JPG, PNG — máx 20MB</p>
                    </div>
                  )}
                  <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); }} />
                </div>
                <div className="space-y-2">
                  <Label className="text-foreground text-sm">Nome do Produto *</Label>
                  <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Ex: Kit Garrafas Térmicas 3 peças" className="bg-background border-border text-foreground" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <Label className="text-foreground text-sm">Preço</Label>
                    <Input value={price} onChange={(e) => setPrice(e.target.value)} placeholder="R$ 27,90" className="bg-background border-border text-foreground" />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-foreground text-sm">Categoria</Label>
                    <select value={category} onChange={(e) => setCategory(e.target.value)} className="w-full h-9 rounded-md border border-border bg-background text-foreground text-sm px-3">
                      <option value="">Selecionar...</option>
                      {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </div>
                </div>
                <div className="space-y-2">
                  <Label className="text-foreground text-sm">Descrição (opcional)</Label>
                  <Input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Benefícios, diferenciais do produto..." className="bg-background border-border text-foreground" />
                </div>
                <Button onClick={handleSubmit} disabled={loading} className="w-full gradient-primary text-white border-0 neon-glow">{loading ? "Salvando..." : "Adicionar Produto"}</Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">{[...Array(4)].map((_, i) => <div key={i} className="h-64 rounded-2xl bg-card border border-border animate-pulse" />)}</div>
        ) : products?.length === 0 ? (
          <Card className="bg-card border-border border-dashed">
            <CardContent className="p-12 text-center">
              <div className="w-16 h-16 rounded-2xl bg-blue-400/10 flex items-center justify-center mx-auto mb-4"><Package className="w-8 h-8 text-blue-400" /></div>
              <h2 className="text-lg font-bold text-foreground mb-2">Nenhum produto ainda</h2>
              <p className="text-sm text-muted-foreground mb-4">Adicione produtos do TikTok Shop para gerar vídeos</p>
              <Button onClick={() => setOpen(true)} className="gradient-primary text-white border-0 neon-glow"><Plus className="w-4 h-4 mr-2" />Adicionar Primeiro Produto</Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {products?.map((product) => (
              <Card key={product.id} className="bg-card border-border overflow-hidden group hover:border-primary/40 transition-all">
                <div className="relative aspect-square overflow-hidden bg-accent">
                  {product.imageUrl ? (
                    <img src={product.imageUrl} alt={product.name} className="w-full h-full object-contain p-2 group-hover:scale-105 transition-transform duration-300" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center"><ImageIcon className="w-12 h-12 text-muted-foreground" /></div>
                  )}
                  <button onClick={() => deleteMutation.mutate({ id: product.id })} className="absolute top-2 right-2 w-7 h-7 rounded-lg bg-black/60 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-500/80">
                    <Trash2 className="w-3.5 h-3.5 text-white" />
                  </button>
                  {product.category && <div className="absolute bottom-2 left-2"><span className="text-xs bg-black/60 text-white px-2 py-0.5 rounded-full">{product.category}</span></div>}
                </div>
                <CardContent className="p-3">
                  <p className="font-semibold text-foreground text-sm truncate">{product.name}</p>
                  {product.price && <div className="flex items-center gap-1 mt-1"><Tag className="w-3 h-3 text-green-400" /><span className="text-xs text-green-400 font-bold">{product.price}</span></div>}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </AppLayout>
  );
}
