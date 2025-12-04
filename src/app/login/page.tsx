"use client";

import { useState, useEffect, Suspense } from 'react';
import { signIn } from "next-auth/react";
import Link from 'next/link';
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
        // Set auth_mode to login when visiting the login page
        document.cookie = "auth_mode=login; path=/; max-age=3600";
        
        // Check for error param
        const errorParam = searchParams.get('error');
        if (errorParam === 'UnregisteredAccount') {
            setError('Esta cuenta no está registrada. Por favor regístrate primero.');
        } else if (errorParam === 'OAuthAccountNotLinked') {
            setError('Este email ya está registrado con otro método. Por favor inicia sesión con ese método.');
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
            const res = await fetch('/api/auth/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password }),
            });

            const data = await res.json();
            
            if (res.ok) {
                localStorage.setItem('token', data.token);
                // Guardamos el rol también por si acaso
                localStorage.setItem('role', data.role);
                localStorage.setItem('userId', String(data.userId));
                
                setStatus(`Login exitoso. Redirigiendo...`);
                
                // Forzamos la recarga para actualizar el UserMenu
                window.location.href = '/profile';
            } else {
                setError(data.error || 'Fallo al iniciar sesión.');
                setStatus('');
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
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <Button 
                            variant="outline" 
                            className="w-full bg-white text-gray-700 hover:bg-gray-50 border border-gray-300 font-medium"
                            onClick={() => signIn("google", { callbackUrl: "/profile" })}
                        >
                            <svg className="mr-2 h-4 w-4" aria-hidden="true" focusable="false" data-prefix="fab" data-icon="google" role="img" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 488 512">
                                <path fill="#4285F4" d="M488 261.8C488 403.3 391.1 504 248 504 110.8 504 0 393.2 0 256S110.8 8 248 8c66.8 0 123 24.5 166.3 64.9l-67.5 64.9C258.5 52.6 94.3 116.6 94.3 256c0 86.5 69.1 156.6 153.7 156.6 98.2 0 135-70.4 140.8-106.9H248v-85.3h236.1c2.3 12.7 3.9 24.9 3.9 41.4z"></path>
                            </svg>
                            Continuar con Google
                        </Button>
                        <Button 
                            className="w-full bg-[#1877F2] text-white hover:bg-[#1877F2]/90"
                            onClick={() => signIn("facebook", { callbackUrl: "/profile" })}
                        >
                            <svg className="mr-2 h-4 w-4" aria-hidden="true" focusable="false" data-prefix="fab" data-icon="facebook" role="img" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
                                <path fill="currentColor" d="M504 256C504 119 393 8 256 8S8 119 8 256c0 123.78 90.69 226.38 209.25 245V327.69h-63V256h63v-54.64c0-62.15 37-96.48 93.67-96.48 27.14 0 55.52 4.84 55.52 4.84v61h-31.28c-30.8 0-40.41 19.12-40.41 38.73V256h68.78l-11 71.69h-57.78V501C413.31 482.38 504 379.78 504 256z"></path>
                            </svg>
                            Facebook
                        </Button>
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