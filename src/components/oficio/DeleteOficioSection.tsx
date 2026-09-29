"use client";

import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { X } from "lucide-react";
import { toast } from "@/lib/toast";
import { loginWithCallback } from "@/lib/safe-callback-url";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

export function DeleteOficioSection({
  oficioId,
  onDelete,
}: {
  oficioId: number;
  onDelete?: (id: number) => void;
}) {
  const [saving, setSaving] = useState(false);
  const busyRef = useRef(false);

  const handleDelete = async () => {
    if (saving || busyRef.current) return;
    busyRef.current = true;
    setSaving(true);
    try {
      const res = await fetch(`/api/oficios/${oficioId}`, { method: "DELETE" });
      if (res.status === 401) {
        window.location.href = loginWithCallback();
        return;
      }
      if (res.ok) {
        onDelete?.(oficioId);
      } else {
        const data = await res.json();
        toast.error(typeof data.error === "string" ? data.error : "Error al eliminar el oficio");
      }
    } catch (error) {
      console.error(error);
      toast.error("Error de conexión");
    } finally {
      busyRef.current = false;
      setSaving(false);
    }
  };

  return (
    <div className="pt-8 border-t border-border/40 flex justify-center pb-8">
      <Dialog>
        <DialogTrigger asChild>
          <Button
            variant="outline"
            className="border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700 hover:border-red-300 transition-all duration-300"
            disabled={saving}
          >
            <X className="h-4 w-4 mr-2" />
            Eliminar Perfil
          </Button>
        </DialogTrigger>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle className="text-red-600 flex items-center gap-2">
              <X className="h-5 w-5" /> Eliminar perfil profesional
            </DialogTitle>
            <DialogDescription>
              ¿Estás seguro de que deseas eliminar este perfil profesional?
              <br />
              <br />
              <span className="font-semibold text-foreground">Esta acción no se puede deshacer.</span>
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="flex flex-col sm:flex-row gap-2 sm:space-x-2">
            <DialogClose asChild>
              <Button variant="outline" className="rounded-full border-gray-200 hover:bg-gray-100 hover:text-gray-900">
                Cancelar
              </Button>
            </DialogClose>
            <Button
              variant="destructive"
              className="rounded-full font-bold bg-red-500 hover:bg-red-600 text-white shadow-sm transition-all"
              disabled={saving}
              onClick={handleDelete}
            >
              Sí, eliminar perfil
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
