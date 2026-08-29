"use client";

import { Mail, CheckCircle2, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function ForgotPasswordForm({
  email,
  loading,
  success,
  error,
  cooldown,
  onEmailChange,
  onSubmit,
  onTryAnother,
}: {
  email: string;
  loading: boolean;
  success: boolean;
  error: string;
  cooldown: number;
  onEmailChange: (value: string) => void;
  onSubmit: (e: React.FormEvent) => void;
  onTryAnother: () => void;
}) {
  if (success) {
    return (
      <div className="space-y-5 text-center py-2 animate-in fade-in zoom-in duration-300">
        <div className="mx-auto w-16 h-16 bg-green-100 text-green-600 rounded-full flex items-center justify-center">
          <CheckCircle2 size={32} />
        </div>
        <div className="space-y-2">
          <h3 className="font-semibold text-lg text-gray-900">¡Correo Enviado!</h3>
          <p className="text-gray-500 text-sm max-w-[90%] mx-auto">
            Si existe una cuenta asociada a <strong>{email}</strong>, recibirás un enlace de recuperación en unos momentos.
          </p>
        </div>
        <Button
          variant="outline"
          className="w-full border-dashed"
          onClick={onTryAnother}
        >
          Intentar con otro correo
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="email" className="font-medium">Correo Electrónico</Label>
        <div className="relative">
          <Mail className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
          <Input
            id="email"
            type="email"
            placeholder="nombre@ejemplo.com"
            className="pl-10 h-11"
            value={email}
            onChange={(e) => onEmailChange(e.target.value)}
            required
            disabled={loading || cooldown > 0}
          />
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-2 p-3 text-sm text-red-600 bg-red-50 rounded-md border border-red-100">
          <AlertCircle size={16} />
          <span>{error}</span>
        </div>
      )}

      <Button
        type="submit"
        className="w-full h-11 text-base shadow-sm hover:shadow-md transition-all"
        disabled={loading || cooldown > 0}
      >
        {loading ? (
          <span className="flex items-center gap-2">
            <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            Enviando...
          </span>
        ) : cooldown > 0 ? (
          `Reenviar en ${cooldown}s`
        ) : (
          "Enviar Enlace de Recuperación"
        )}
      </Button>
    </form>
  );
}
