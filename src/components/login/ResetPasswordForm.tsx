"use client";

import { useState } from "react";
import Link from "next/link";
import { Lock, Eye, EyeOff, Check, AlertCircle, ArrowRight, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { PASSWORD_MIN_LENGTH } from "@/lib/password-policy";

export function ResetPasswordForm({
  hasToken,
  success,
  countdown,
  password,
  confirmPassword,
  loading,
  error,
  onPasswordChange,
  onConfirmChange,
  onSubmit,
  continueHref = "/login",
}: {
  hasToken: boolean;
  success: boolean;
  countdown: number;
  password: string;
  confirmPassword: string;
  loading: boolean;
  error: string;
  onPasswordChange: (value: string) => void;
  onConfirmChange: (value: string) => void;
  onSubmit: (e: React.FormEvent) => void;
  continueHref?: string;
}) {
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  if (!hasToken) {
    return (
      <div className="text-center space-y-4">
        <div className="mx-auto bg-red-100 w-16 h-16 rounded-full flex items-center justify-center text-red-600">
          <AlertCircle size={32} />
        </div>
        <div className="space-y-2">
          <h3 className="font-semibold text-lg text-gray-900">Enlace Inválido</h3>
          <p className="text-gray-500 max-w-[80%] mx-auto">
            Este enlace de recuperación no es válido o falta el token de seguridad.
          </p>
        </div>
        <Button variant="outline" asChild>
          <Link href="/forgot-password">Solicitar uno nuevo</Link>
        </Button>
      </div>
    );
  }

  if (success) {
    return (
      <div className="space-y-6 text-center animate-in fade-in zoom-in duration-300 py-4">
        <div className="mx-auto w-20 h-20 bg-green-100 text-green-600 rounded-full flex items-center justify-center shadow-sm">
          <ShieldCheck size={40} />
        </div>
        <div className="space-y-2">
          <h3 className="font-bold text-xl text-gray-900">¡Contraseña Actualizada!</h3>
          <p className="text-gray-500">
            Tu contraseña ha sido cambiada exitosamente. <br />
            Redirigiendo al inicio de sesión en <span className="font-bold text-primary">{countdown}</span> segundos...
          </p>
        </div>
        <Button className="w-full" asChild>
          <a href={continueHref}>Ir al Login ahora <ArrowRight size={16} className="ml-2" /></a>
        </Button>
      </div>
    );
  }

  const passwordsMatch = password.length > 0 && password === confirmPassword;
  const passwordValid = password.length >= PASSWORD_MIN_LENGTH;

  return (
    <form onSubmit={onSubmit} className="space-y-6">
      <div className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="password">Nueva Contraseña</Label>
          <div className="relative">
            <Lock className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
            <Input
              id="password"
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => onPasswordChange(e.target.value)}
              className="pl-10 pr-10"
              placeholder={`Mínimo ${PASSWORD_MIN_LENGTH} caracteres`}
              required
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-3 text-gray-400 hover:text-gray-600 focus:outline-none"
            >
              {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
          {password.length > 0 && (
            <div className={cn("text-xs flex items-center gap-1", passwordValid ? "text-green-600" : "text-gray-500")}>
              {passwordValid ? <Check size={12} /> : <div className="w-1 h-1 rounded-full bg-gray-400" />}
              {`Mínimo ${PASSWORD_MIN_LENGTH} caracteres`}
            </div>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="confirm">Confirmar Contraseña</Label>
          <div className="relative">
            <Lock className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
            <Input
              id="confirm"
              type={showConfirmPassword ? "text" : "password"}
              value={confirmPassword}
              onChange={(e) => onConfirmChange(e.target.value)}
              className="pl-10 pr-10"
              required
            />
            <button
              type="button"
              onClick={() => setShowConfirmPassword(!showConfirmPassword)}
              className="absolute right-3 top-3 text-gray-400 hover:text-gray-600 focus:outline-none"
            >
              {showConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
          {confirmPassword.length > 0 && (
            <div className={cn("text-xs flex items-center gap-1", passwordsMatch ? "text-green-600" : "text-amber-600")}>
              {passwordsMatch ? <Check size={12} /> : <AlertCircle size={12} />}
              {passwordsMatch ? "Las contraseñas coinciden" : "Las contraseñas no coinciden"}
            </div>
          )}
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-2 p-3 text-sm text-red-600 bg-red-50 rounded-md border border-red-100 animate-in slide-in-from-top-1">
          <AlertCircle size={16} />
          <span>{error}</span>
        </div>
      )}

      <Button type="submit" className="w-full h-11 text-base" disabled={loading || !passwordsMatch || !passwordValid}>
        {loading ? "Actualizando..." : "Restablecer Contraseña"}
      </Button>
    </form>
  );
}
