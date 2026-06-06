"use client";

import { useState, useRef } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Send, Image as ImageIcon, X, MapPin, Check, Loader2, Navigation } from "lucide-react";
import { useUserLocation, LocationScope } from "@/hooks/useUserLocation";

interface Category {
  slug: string;
  nombre: string;
}

interface NotifyModalProps {
  open: boolean;
  onClose: () => void;
  allCategories: Category[];
}

export function NotifyModal({ open, onClose, allCategories }: NotifyModalProps) {
  const userLoc = useUserLocation();

  const [description, setDescription] = useState("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [selectedLocalidades, setSelectedLocalidades] = useState<string[]>([]);
  const [step, setStep] = useState<"form" | "success">("form");
  const [notified, setNotified] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [catSearch, setCatSearch] = useState("");

  const fileInputRef = useRef<HTMLInputElement>(null);

  const toggleCategory = (slug: string) => {
    setSelectedCategories((prev) =>
      prev.includes(slug) ? prev.filter((c) => c !== slug) : [...prev, slug]
    );
  };

  const toggleLocalidad = (loc: string) => {
    setSelectedLocalidades((prev) =>
      prev.includes(loc) ? prev.filter((l) => l !== loc) : [...prev, loc]
    );
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageFile(file);
    const reader = new FileReader();
    reader.onload = (ev) => setImagePreview(ev.target?.result as string);
    reader.readAsDataURL(file);
  };

  const uploadImage = async (): Promise<string | null> => {
    if (!imageFile) return null;
    const formData = new FormData();
    formData.append("file", imageFile);
    const res = await fetch("/api/upload", { method: "POST", body: formData });
    if (!res.ok) return null;
    const data = await res.json();
    return data.url || null;
  };

  const handleSubmit = async () => {
    if (!description.trim()) { setError("Describe lo que necesitas"); return; }
    if (selectedCategories.length === 0) { setError("Selecciona al menos una categoría"); return; }
    setError(null);
    setLoading(true);
    try {
      const imageUrl = await uploadImage();
      const localidades =
        userLoc.scope === "localidad" && userLoc.localidad
          ? [userLoc.localidad, ...selectedLocalidades]
          : selectedLocalidades;

      const res = await fetch("/api/demand-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          description,
          imageUrl,
          scope: userLoc.scope,
          localidades,
          estado: userLoc.estado,
          pais: userLoc.pais || "México",
          categoryIds: selectedCategories,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Error al enviar");
      setNotified(data.notified ?? 0);
      setStep("success");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Ocurrió un error");
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setDescription("");
    setImageFile(null);
    setImagePreview(null);
    setSelectedCategories([]);
    setSelectedLocalidades([]);
    setStep("form");
    setError(null);
    setCatSearch("");
    onClose();
  };

  const filteredCats = allCategories.filter((c) =>
    c.nombre.toLowerCase().includes(catSearch.toLowerCase())
  );

  const locationLabel =
    userLoc.scope === "pais"
      ? userLoc.pais || "Todo el País"
      : userLoc.scope === "estado"
      ? userLoc.estado || "Mi Estado"
      : userLoc.localidad
      ? [userLoc.localidad, userLoc.estado].filter(Boolean).join(", ")
      : "Seleccionar ubicación";

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-lg w-full max-h-[90vh] overflow-y-auto rounded-3xl p-6">
        {step === "success" ? (
          <div className="text-center py-8 space-y-4">
            <div className="mx-auto w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center">
              <Send className="h-8 w-8 text-primary" />
            </div>
            <h2 className="text-xl font-bold">¡Solicitud enviada!</h2>
            <p className="text-muted-foreground text-sm">
              {notified > 0
                ? `Tu solicitud fue enviada a ${notified} negocio${notified > 1 ? "s" : ""}. Te notificaremos cuando alguno responda.`
                : "Solicitud creada. Por el momento no encontramos negocios en tu área para esa categoría, pero quedó registrada."}
            </p>
            <Button className="rounded-full px-8" onClick={handleClose}>
              Listo
            </Button>
          </div>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-lg">
                <Send className="h-5 w-5 text-primary" />
                Notificar a negocios
              </DialogTitle>
              <p className="text-xs text-muted-foreground mt-1">
                Describe lo que necesitas y los negocios de la categoría seleccionada recibirán tu solicitud.
              </p>
            </DialogHeader>

            <div className="space-y-5 mt-2">
              {/* Description */}
              <div>
                <label className="text-xs font-semibold text-muted-foreground mb-1.5 block">
                  ¿Qué necesitas? *
                </label>
                <textarea
                  className="w-full min-h-[90px] rounded-2xl border border-border/60 bg-muted/30 p-3 text-sm focus:outline-none focus:border-primary/50 resize-none placeholder:text-muted-foreground/60"
                  placeholder="Ej. Necesito una cartulina azul tamaño doble carta..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  maxLength={500}
                />
                <p className="text-[10px] text-muted-foreground/60 text-right mt-0.5">{description.length}/500</p>
              </div>

              {/* Image */}
              <div>
                <label className="text-xs font-semibold text-muted-foreground mb-1.5 block">
                  Imagen de referencia (opcional)
                </label>
                {imagePreview ? (
                  <div className="relative inline-block">
                    <img src={imagePreview} alt="preview" className="h-24 w-24 rounded-xl object-cover border" />
                    <button
                      onClick={() => { setImageFile(null); setImagePreview(null); }}
                      className="absolute -top-1.5 -right-1.5 bg-background border rounded-full p-0.5 shadow"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className="flex items-center gap-2 text-xs text-primary border border-dashed border-primary/40 rounded-xl px-4 py-2.5 hover:bg-primary/5 transition-all"
                  >
                    <ImageIcon className="h-4 w-4" /> Adjuntar imagen
                  </button>
                )}
                <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleImageChange} />
              </div>

              {/* Category Selector */}
              <div>
                <label className="text-xs font-semibold text-muted-foreground mb-1.5 block">
                  Categoría(s) de negocio a notificar *
                </label>
                <input
                  type="text"
                  placeholder="Buscar categoría..."
                  className="w-full text-xs border border-border/50 rounded-full px-3 py-1.5 bg-background focus:outline-none focus:border-primary/50 mb-2"
                  value={catSearch}
                  onChange={(e) => setCatSearch(e.target.value)}
                />
                <div className="flex flex-wrap gap-1.5 max-h-40 overflow-y-auto pr-1">
                  {filteredCats.map((cat) => {
                    const selected = selectedCategories.includes(cat.slug);
                    return (
                      <button
                        key={cat.slug}
                        onClick={() => toggleCategory(cat.slug)}
                        className={`flex items-center gap-1 text-[11px] px-2.5 py-1 rounded-full border font-medium transition-all ${
                          selected
                            ? "bg-primary text-primary-foreground border-primary"
                            : "bg-background border-border/50 text-muted-foreground hover:border-primary/50"
                        }`}
                      >
                        {selected && <Check className="h-2.5 w-2.5" />}
                        {cat.nombre}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Location Scope */}
              <div>
                <label className="text-xs font-semibold text-muted-foreground mb-1.5 block">
                  Alcance de búsqueda
                </label>
                <div className="flex gap-2 mb-3">
                  {(["localidad", "estado", "pais"] as LocationScope[]).map((s) => (
                    <button
                      key={s}
                      onClick={() => userLoc.setScope(s)}
                      className={`flex-1 py-1.5 rounded-full text-[11px] font-semibold border transition-all ${
                        userLoc.scope === s
                          ? "bg-primary text-primary-foreground border-primary shadow-sm"
                          : "bg-background border-border/50 text-muted-foreground hover:border-primary/50"
                      }`}
                    >
                      {s === "localidad" ? "Mi Localidad" : s === "estado" ? "Mi Estado" : "Todo el País"}
                    </button>
                  ))}
                </div>

                {/* GPS button */}
                <button
                  onClick={() => userLoc.detectFromGPS()}
                  disabled={userLoc.loading}
                  className="flex items-center gap-1.5 text-xs text-primary border border-primary/30 px-3 py-1.5 rounded-full hover:bg-primary/5 transition-all disabled:opacity-60 mb-2"
                >
                  {userLoc.loading ? <Loader2 className="h-3 w-3 animate-spin" /> : <Navigation className="h-3 w-3" />}
                  Usar mi ubicación actual
                </button>

                {/* Current location label */}
                <div className="flex items-center gap-1 text-[11px] text-muted-foreground">
                  <MapPin className="h-3 w-3 text-primary" />
                  <span>{locationLabel}</span>
                </div>

                {/* Extra localidades */}
                {userLoc.scope === "localidad" && userLoc.localidad && (
                  <div className="mt-2">
                    <p className="text-[10px] text-muted-foreground mb-1.5">Incluir localidades vecinas:</p>
                    <div className="flex flex-wrap gap-1.5">
                      {selectedLocalidades.map((loc) => (
                        <button
                          key={loc}
                          onClick={() => toggleLocalidad(loc)}
                          className="flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/30"
                        >
                          <Check className="h-2.5 w-2.5" /> {loc} ✕
                        </button>
                      ))}
                      <input
                        type="text"
                        placeholder="+ Agregar localidad"
                        className="text-[10px] border border-dashed border-border/60 rounded-full px-2 py-0.5 bg-background focus:outline-none focus:border-primary/50 min-w-[130px]"
                        onKeyDown={(e) => {
                          if (e.key === "Enter" && e.currentTarget.value.trim()) {
                            toggleLocalidad(e.currentTarget.value.trim());
                            e.currentTarget.value = "";
                          }
                        }}
                      />
                    </div>
                  </div>
                )}
              </div>

              {error && <p className="text-xs text-red-500 bg-red-50 rounded-xl px-3 py-2">{error}</p>}

              {/* Submit */}
              <Button
                className="w-full rounded-full gap-2 h-11"
                onClick={handleSubmit}
                disabled={loading}
              >
                {loading ? (
                  <><Loader2 className="h-4 w-4 animate-spin" /> Enviando...</>
                ) : (
                  <><Send className="h-4 w-4" /> Enviar notificación</>
                )}
              </Button>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
