"use client";

import { signOut } from "next-auth/react";
import { Button } from "@/components/ui/button";
import { Trash2 } from "lucide-react";
import { toast } from "@/lib/toast";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogClose,
} from "@/components/ui/dialog";

export function DeleteAccountSection() {
  return (
    <div className="mt-12 pt-8 border-t border-border/40 flex justify-center pb-8">
      <Dialog>
        <DialogTrigger asChild>
          <Button
            variant="outline"
            className="border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700 hover:border-red-300 transition-all duration-300"
          >
            <Trash2 className="h-4 w-4 mr-2" />
            Eliminar mi cuenta
          </Button>
        </DialogTrigger>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle className="text-red-600 flex items-center gap-2">
              <Trash2 className="h-5 w-5" /> Eliminar Cuenta
            </DialogTitle>
            <DialogDescription>
              ¿Estás seguro de que quieres eliminar tu cuenta permanentemente?
              <br /><br />
              <span className="font-semibold text-foreground">Esta acción no se puede deshacer.</span> Se eliminarán todos tus datos, incluyendo:
              <br /> - Tu perfil y datos personales
              <br /> - Tus servicios y publicaciones
              <br /> - Tus mensajes y conversaciones
              <br /> - Tus reseñas y calificaciones
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="flex flex-col sm:flex-row gap-2 sm:space-x-2">
            <DialogClose asChild>
              <Button variant="outline" className="rounded-full border-gray-200 hover:bg-gray-100 hover:text-gray-900">Cancelar</Button>
            </DialogClose>
            <Button
              variant="destructive"
              className="rounded-full font-bold bg-red-500 hover:bg-red-600 text-white shadow-sm transition-all"
              onClick={async () => {
                try {
                  const res = await fetch("/api/users/me", { method: "DELETE" });
                  if (res.ok) {
                    localStorage.removeItem("token");
                    localStorage.removeItem("role");
                    localStorage.removeItem("userId");
                    await signOut({ callbackUrl: "/" });
                  } else {
                    toast.error("Error al eliminar la cuenta.");
                  }
                } catch (e) {
                  console.error(e);
                  toast.error("Error de conexión.");
                }
              }}
            >
              Sí, eliminar mi cuenta
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
