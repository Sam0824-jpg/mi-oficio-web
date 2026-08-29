"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Loader2, Plus, Trash2, X } from "lucide-react";

export function ProposalDialog({
  open,
  onOpenChange,
  proposedDates,
  setProposedDates,
  onSend,
  sending,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  proposedDates: string[];
  setProposedDates: (dates: string[]) => void;
  onSend: () => void;
  sending: boolean;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md rounded-3xl">
        <DialogHeader>
          <DialogTitle className="text-center text-xl font-bold">Proponer Fechas</DialogTitle>
          <DialogDescription className="text-center text-muted-foreground">
            Selecciona 1 o 2 opciones de fechas y horas disponibles.
          </DialogDescription>
        </DialogHeader>
        <div className="py-4 space-y-4">
          {proposedDates.map((date, index) => (
            <div key={index} className="space-y-2">
              <Label className="font-semibold ml-1">Opción {index + 1}</Label>
              <div className="relative flex items-center gap-2">
                <div className="relative flex-1">
                  <Input
                    type="datetime-local"
                    value={date}
                    onChange={(e) => {
                      const next = [...proposedDates];
                      next[index] = e.target.value;
                      setProposedDates(next);
                    }}
                    className="rounded-2xl h-12 pr-10 border-muted/60 shadow-sm focus:ring-primary/20"
                  />
                  {date && (
                    <button
                      onClick={() => {
                        const next = [...proposedDates];
                        next[index] = "";
                        setProposedDates(next);
                      }}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground p-1 rounded-full hover:bg-muted transition-colors"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  )}
                </div>

                {proposedDates.length > 1 && (
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setProposedDates(proposedDates.filter((_, i) => i !== index))}
                    className="text-red-500 hover:text-red-600 hover:bg-red-50 h-12 w-12 shrink-0 rounded-xl"
                    title="Eliminar opción"
                  >
                    <Trash2 className="h-5 w-5" />
                  </Button>
                )}
              </div>
            </div>
          ))}

          <Button
            variant="outline"
            onClick={() => setProposedDates([...proposedDates, ""])}
            className="w-full rounded-2xl h-12 border-dashed border-2 text-muted-foreground hover:text-primary hover:border-primary/50 hover:bg-primary/5 transition-all gap-2"
          >
            <Plus className="h-4 w-4" /> Agregar otra opción
          </Button>
        </div>
        <DialogFooter className="flex-col gap-2 sm:gap-0">
          <Button
            onClick={onSend}
            disabled={proposedDates.filter((d) => d.trim() !== "").length === 0 || sending}
            className="w-full rounded-full h-12 text-base font-semibold shadow-md"
          >
            {sending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Enviar Propuesta
          </Button>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="w-full rounded-full h-12 border-muted/40"
          >
            Cancelar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
