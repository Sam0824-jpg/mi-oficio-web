"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import Link from "next/link";
import { KeyRound, ArrowLeft, Mail, CheckCircle2, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");
  const [cooldown, setCooldown] = useState(0);

  // Timer for cooldown
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (cooldown > 0) {
      interval = setInterval(() => {
        setCooldown((prev) => prev - 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [cooldown]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cooldown > 0) return;

    setLoading(true);
    setSuccess(false);
    setError("");

    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });

      const data = await res.json();

      if (!res.ok) {
        if (res.status === 429) {
           throw new Error("Por favor espera unos minutos antes de intentar de nuevo.");
        }
        throw new Error(data.error || "Algo salió mal.");
      }

      setSuccess(true);
      setCooldown(60); // 60 seconds cooldown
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

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50/50 p-4">
      <Card className="w-full max-w-md shadow-xl border-gray-100 dark:border-gray-800">
        <CardHeader className="space-y-1 text-center pb-2">
            <div className="mx-auto bg-primary/10 w-16 h-16 rounded-full flex items-center justify-center mb-4 text-primary">
                <KeyRound size={32} />
            </div>
          <CardTitle className="text-2xl font-bold tracking-tight">Recuperar Contraseña</CardTitle>
          <CardDescription className="text-base text-gray-500">
            Ingresa tu correo y te enviaremos las instrucciones.
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-6">
          {!success ? (
              <form onSubmit={handleSubmit} className="space-y-4">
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
                        onChange={(e) => setEmail(e.target.value)}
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
          ) : (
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
                    onClick={() => {
                        setSuccess(false);
                        setEmail("");
                        setCooldown(0);
                    }}
                   >
                     Intentar con otro correo
                   </Button>
              </div>
          )}
        </CardContent>
        <CardFooter className="flex justify-center border-t border-gray-50 bg-gray-50/50 p-6 rounded-b-xl">
            <Link href="/login" className="flex items-center gap-2 text-sm text-gray-500 hover:text-gray-900 transition-colors font-medium">
                <ArrowLeft size={16} />
                Volver al inicio de sesión
            </Link>
        </CardFooter>
      </Card>
    </div>
  );
}
