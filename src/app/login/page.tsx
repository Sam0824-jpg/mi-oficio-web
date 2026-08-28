"use client";

import { useState, useEffect, Suspense } from 'react';
import { signIn } from "next-auth/react";
import { startOAuth } from "@/lib/start-oauth";
import Link from 'next/link';
import Image from "next/image";
import { useSearchParams } from 'next/navigation';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";

function LoginContent() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [status, setStatus] = useState('');
    
    const searchParams = useSearchParams();

    useEffect(() => {
        void fetch("/api/auth/oauth-intent", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ mode: "login" }),
        });

        // Check for error param
        const errorParam = searchParams.get('error');
        if (errorParam === 'UnregisteredAccount') {
            setError('Esta cuenta no está registrada. Por favor regístrate primero.');
        } else if (errorParam === 'OAuthAccountNotLinked') {
            setError('Este email ya está registrado con otro método. Por favor inicia sesión con ese método.');
        } else if (errorParam === 'Configuration') {
            setError('Error temporal de conexión. Por favor intenta de nuevo en unos segundos.');
        } else if (errorParam) {
            // Show generic error for debugging and fallback
            setError(`Error al iniciar sesión: ${errorParam}`);
        }
    }, [searchParams]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setStatus('Iniciando sesión...');

        try {
            const res = await signIn("credentials", {
                redirect: false,
                email,
                password,
            });

            if (res?.error) {
                if (res.error === "CredentialsSignin") {
                    setError("Credenciales incorrectas.");
                } else {
                    setError("Error al iniciar sesión.");
                }
                setStatus('');
            } else {
                setStatus(`Login exitoso. Redirigiendo...`);
                // Force reload to ensure session is picked up
                window.location.href = '/profile';
            }
        } catch {
            setError('Ocurrió un error inesperado.');
            setStatus('');
        }
    };

    return (
        <div className="flex items-center justify-center min-h-[calc(100vh-4rem)] py-12">
            <Card className="w-full max-w-md mx-4">
                <CardHeader className="space-y-1">
                    <div className="flex justify-center mb-4">
                        <Image src="/3.png" alt="FyNe Logo" width={80} height={80} className="object-contain dark:invert" />
                    </div>
                    <CardTitle className="text-2xl font-bold text-center">Iniciar Sesión</CardTitle>
                    <CardDescription className="text-center">
                        Ingresa tus credenciales para acceder
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div className="space-y-2">
                            <label htmlFor="email" className="text-sm font-medium leading-none">Email</label>
                            <Input 
                                id="email"
                                type="email" 
                                required 
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                placeholder="nombre@ejemplo.com"
                            />
                        </div>
                        <div className="space-y-2">
                            <div className="flex items-center justify-between">
                                <label htmlFor="password" className="text-sm font-medium leading-none">Contraseña</label>
                                <Link href="/forgot-password" className="text-sm font-medium text-primary hover:underline">
                                    ¿Olvidaste tu contraseña?
                                </Link>
                            </div>
                            <Input 
                                id="password"
                                type="password" 
                                required 
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                            />
                        </div>
                        <Button type="submit" className="w-full" disabled={!!status}>
                            {status || "Ingresar"}
                        </Button>
                    </form>
                    {error && <p className="mt-4 text-sm text-destructive text-center">{error}</p>}
                </CardContent>

                <div className="px-6 pb-6">
                    <div className="relative mb-4">
                        <div className="absolute inset-0 flex items-center">
                            <span className="w-full border-t" />
                        </div>
                        <div className="relative flex justify-center text-xs uppercase">
                            <span className="bg-background px-2 text-muted-foreground">
                                O continúa con
                            </span>
                        </div>
                    </div>
                    <div className="grid grid-cols-1 gap-4">
                        <Button 
                            variant="outline" 
                            className="w-full bg-white text-gray-700 hover:bg-gray-50 border border-gray-300 font-medium flex items-center justify-center gap-2"
                            onClick={async () => {
                                try {
                                    await startOAuth("google", "login", "/profile");
                                } catch (err) {
                                    setError(err instanceof Error ? err.message : "Error al iniciar sesión.");
                                }
                            }}
                        >
                            <svg className="h-5 w-5" aria-hidden="true" viewBox="0 0 24 24">
                                <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
                                <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                                <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
                                <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
                            </svg>
                            Google
                        </Button>
                        {/* <Button 
                            className="w-full bg-[#1877F2] text-white hover:bg-[#1877F2]/90"
                            onClick={() => signIn("facebook", { callbackUrl: "/profile" })}
                        >
                            <svg className="mr-2 h-4 w-4" aria-hidden="true" focusable="false" data-prefix="fab" data-icon="facebook" role="img" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
                                <path fill="currentColor" d="M504 256C504 119 393 8 256 8S8 119 8 256c0 123.78 90.69 226.38 209.25 245V327.69h-63V256h63v-54.64c0-62.15 37-96.48 93.67-96.48 27.14 0 55.52 4.84 55.52 4.84v61h-31.28c-30.8 0-40.41 19.12-40.41 38.73V256h68.78l-11 71.69h-57.78V501C413.31 482.38 504 379.78 504 256z"></path>
                            </svg>
                            Facebook
                        </Button> */}
                    </div>
                </div>
                <CardFooter className="flex flex-col space-y-2">
                    <div className="text-sm text-center text-muted-foreground">
                        ¿No tienes cuenta?{" "}
                        <Link href="/register" className="text-primary hover:underline">
                            Regístrate aquí
                        </Link>
                    </div>
                </CardFooter>
            </Card>
        </div>
    );
}

export default function LoginPage() {
    return (
        <Suspense fallback={<div className="flex items-center justify-center min-h-screen">Cargando...</div>}>
            <LoginContent />
        </Suspense>
    );
}