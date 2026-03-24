import { useState, useRef } from "react";
import AppLayout from "@/components/AppLayout";
import { trpc } from "@/lib/trpc";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Users, Plus, Trash2, Upload, ImageIcon } from "lucide-react";
import { toast } from "sonner";

export default function Models() {
  const utils = trpc.useUtils();
  const { data: models, isLoading } = trpc.models.list.useQuery();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [preview, setPreview] = useState<string | null>(null);
  const [fileData, setFileData] = useState<{ base64: string; filename: string; contentType: string } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const uploadMutation = trpc.models.uploadImage.useMutation();
  const createMutation = trpc.models.create.useMutation({
    onSuccess: () => {
      utils.models.list.invalidate();
      utils.dashboard.stats.invalidate();
      toast.success("Modelo adicionada com sucesso!");
      setOpen(false);
      setName(""); setDescription(""); setPreview(null); setFileData(null);
    },
    onError: (e) => toast.error(e.message),
  });
  const deleteMutation = trpc.models.delete.useMutation({
    onSuccess: () => { utils.models.list.invalidate(); utils.dashboard.stats.invalidate(); toast.success("Modelo removida"); },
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
    if (!name.trim()) { toast.error("Digite o nome da modelo"); return; }
    if (!fileData) { toast.error("Selecione uma foto"); return; }
    try {
      const { url, key } = await uploadMutation.mutateAsync(fileData);
      await createMutation.mutateAsync({ name, imageUrl: url, imageKey: key, description: description || undefined });
    } catch {}
  };

  const loading = uploadMutation.isPending || createMutation.isPending;

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-black text-foreground">Modelos</h1>
            <p className="text-muted-foreground mt-1">Suas influencers IA para os vídeos</p>
          </div>
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button className="gradient-primary text-white border-0 neon-glow">
                <Plus className="w-4 h-4 mr-2" /> Nova Modelo
              </Button>
            </DialogTrigger>
            <DialogContent className="bg-card border-border max-w-md">
              <DialogHeader>
                <DialogTitle className="text-foreground">Adicionar Modelo</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 mt-2">
                {/* Upload area */}
                <div
                  className="border-2 border-dashed border-border rounded-xl p-6 text-center cursor-pointer hover:border-primary/50 transition-colors"
                  onClick={() => fileRef.current?.click()}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => { e.preventDefault(); const f = e.dataTransfer.files[0]; if (f) handleFile(f); }}
                >
                  {preview ? (
                    <img src={preview} alt="preview" className="w-32 h-40 object-cover rounded-lg mx-auto" />
                  ) : (
                    <div className="space-y-2">
                      <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center mx-auto">
                        <Upload className="w-6 h-6 text-primary" />
                      </div>
                      <p className="text-sm text-muted-foreground">Clique ou arraste a foto da modelo</p>
                      <p className="text-xs text-muted-foreground">JPG, PNG — máx 20MB</p>
                    </div>
                  )}
                  <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); }} />
                </div>

                <div className="space-y-2">
                  <Label className="text-foreground text-sm">Nome da Modelo *</Label>
                  <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Ex: Ana, Carla, Modelo 1..." className="bg-background border-border text-foreground" />
                </div>
                <div className="space-y-2">
                  <Label className="text-foreground text-sm">Descrição (opcional)</Label>
                  <Input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Ex: Loira, jovem, estilo casual..." className="bg-background border-border text-foreground" />
                </div>
                <Button onClick={handleSubmit} disabled={loading} className="w-full gradient-primary text-white border-0 neon-glow">
                  {loading ? "Salvando..." : "Adicionar Modelo"}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-64 rounded-2xl bg-card border border-border animate-pulse" />
            ))}
          </div>
        ) : models?.length === 0 ? (
          <Card className="bg-card border-border border-dashed">
            <CardContent className="p-12 text-center">
              <div className="w-16 h-16 rounded-2xl bg-purple-400/10 flex items-center justify-center mx-auto mb-4">
                <Users className="w-8 h-8 text-purple-400" />
              </div>
              <h2 className="text-lg font-bold text-foreground mb-2">Nenhuma modelo ainda</h2>
              <p className="text-sm text-muted-foreground mb-4">Adicione fotos das suas influencers IA para começar</p>
              <Button onClick={() => setOpen(true)} className="gradient-primary text-white border-0 neon-glow">
                <Plus className="w-4 h-4 mr-2" /> Adicionar Primeira Modelo
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {models?.map((model) => (
              <Card key={model.id} className="bg-card border-border overflow-hidden group hover:border-primary/40 transition-all">
                <div className="relative aspect-[3/4] overflow-hidden bg-accent">
                  {model.imageUrl ? (
                    <img src={model.imageUrl} alt={model.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <ImageIcon className="w-12 h-12 text-muted-foreground" />
                    </div>
                  )}
                  <button
                    onClick={() => deleteMutation.mutate({ id: model.id })}
                    className="absolute top-2 right-2 w-7 h-7 rounded-lg bg-black/60 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-500/80"
                  >
                    <Trash2 className="w-3.5 h-3.5 text-white" />
                  </button>
                </div>
                <CardContent className="p-3">
                  <p className="font-semibold text-foreground text-sm truncate">{model.name}</p>
                  {model.description && <p className="text-xs text-muted-foreground truncate mt-0.5">{model.description}</p>}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </AppLayout>
  );
}
