"use client";

import { useState } from 'react';
import { signIn } from "next-auth/react";
import Link from 'next/link';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";

export default function LoginPage() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [status, setStatus] = useState('');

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
                    <div className="grid grid-cols-2 gap-4">
                        <Button variant="outline" onClick={() => signIn("google", { callbackUrl: "/profile" })}>
                            Google
                        </Button>
                        <Button variant="outline" onClick={() => signIn("facebook", { callbackUrl: "/profile" })}>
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