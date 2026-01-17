"use client";

import { useState, Suspense, useEffect } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Lock, Eye, EyeOff, Check, AlertCircle, ArrowRight, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";

function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const token = searchParams.get("token");

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");
  const [countdown, setCountdown] = useState(3);

  // Countdown for redirect
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (success && countdown > 0) {
      interval = setInterval(() => {
        setCountdown((c) => c - 1);
      }, 1000);
    } else if (success && countdown === 0) {
        router.push("/login");
    }
    return () => clearInterval(interval);
  }, [success, countdown, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    if (password.length < 8) {
        setError("La contraseña debe tener al menos 8 caracteres.");
        setLoading(false);
        return;
    }

    if (password !== confirmPassword) {
      setError("Las contraseñas no coinciden.");
      setLoading(false);
      return;
    }

    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });

      const data = await res.json();

      if (!res.ok) throw new Error(data.error || "Algo salió mal");

      setSuccess(true);
    } catch (err) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError("Ocurrió un error inesperado.");
      }
    } finally {
      setLoading(false);
    }
  };

  if (!token) {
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
                    Tu contraseña ha sido cambiada exitosamente. <br/>
                    Redirigiendo al inicio de sesión en <span className="font-bold text-primary">{countdown}</span> segundos...
                </p>
            </div>
            <Button className="w-full" asChild>
                <Link href="/login">Ir al Login ahora <ArrowRight size={16} className="ml-2" /></Link>
            </Button>
        </div>
      );
  }

  const passwordsMatch = password.length > 0 && password === confirmPassword;
  const passwordValid = password.length >= 8;

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
        <div className="space-y-4">
            {/* New Password */}
            <div className="space-y-2">
                <Label htmlFor="password">Nueva Contraseña</Label>
                <div className="relative">
                     <Lock className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                    <Input
                        id="password"
                        type={showPassword ? "text" : "password"}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="pl-10 pr-10"
                        placeholder="Mínimo 8 caracteres"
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
                        Mínimo 8 caracteres
                    </div>
                )}
            </div>

            {/* Confirm Password */}
            <div className="space-y-2">
                <Label htmlFor="confirm">Confirmar Contraseña</Label>
                 <div className="relative">
                     <Lock className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                    <Input
                        id="confirm"
                        type={showConfirmPassword ? "text" : "password"}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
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

export default function ResetPasswordPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50/50 p-4">
      <Card className="w-full max-w-md shadow-xl border-gray-100">
        <CardHeader className="text-center pb-2">
          <CardTitle className="text-2xl font-bold">Crear Nueva Contraseña</CardTitle>
          <CardDescription>
            Tu identidad ha sido verificada. Ingresa tu nueva credencial.
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-6">
          <Suspense fallback={<div className="flex justify-center p-4"><div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" /></div>}>
            <ResetPasswordForm />
          </Suspense>
        </CardContent>
      </Card>
    </div>
  );
}
