"use client";

import { useState, useRef } from "react";
import { signOut } from "next-auth/react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Trash2 } from "lucide-react";
import { toast } from "@/lib/toast";
import { loginWithCallback } from "@/lib/safe-callback-url";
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
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const busyRef = useRef(false);

  const handleDelete = async () => {
    if (loading || busyRef.current) return;
    busyRef.current = true;
    setLoading(true);
    try {
      const res = await fetch("/api/users/me", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim(),
          password: password || undefined,
          confirm,
        }),
      });
      if (res.status === 401) {
        window.location.href = loginWithCallback();
        return;
      }
      const data = await res.json().catch(() => null);
      if (res.ok) {
        localStorage.removeItem("token");
        localStorage.removeItem("role");
        localStorage.removeItem("userId");
        await signOut({ callbackUrl: "/" });
        return;
      }
      toast.error(typeof data?.error === "string" ? data.error : "Error al eliminar la cuenta.");
    } catch (e) {
      console.error(e);
      toast.error("Error de conexión.");
    } finally {
      busyRef.current = false;
      setLoading(false);
    }
  };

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
              Esta acción no se puede deshacer. Escribe tu correo y la palabra ELIMINAR.
              Si tu cuenta tiene contraseña, también la pedimos.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div className="space-y-1">
              <label htmlFor="delete-email" className="text-sm font-medium">Correo</label>
              <Input
                id="delete-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="delete-password" className="text-sm font-medium">Contraseña</label>
              <Input
                id="delete-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="delete-confirm" className="text-sm font-medium">Escribe ELIMINAR</label>
              <Input
                id="delete-confirm"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                autoComplete="off"
              />
            </div>
          </div>
          <DialogFooter className="flex flex-col sm:flex-row gap-2 sm:space-x-2">
            <DialogClose asChild>
              <Button variant="outline" className="rounded-full border-gray-200 hover:bg-gray-100 hover:text-gray-900">Cancelar</Button>
            </DialogClose>
            <Button
              variant="destructive"
              className="rounded-full font-bold bg-red-500 hover:bg-red-600 text-white shadow-sm transition-all"
              disabled={loading || confirm !== "ELIMINAR"}
              onClick={handleDelete}
            >
              {loading ? "Eliminando…" : "Sí, eliminar mi cuenta"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
