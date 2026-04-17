"use client";

import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Button } from "@/components/ui/button";
import { CheckCircle2, Loader2, AlertCircle } from "lucide-react";
import Link from 'next/link';

export default function ReturnPage() {
  const [status, setStatus] = useState<string | null>(null);
  const [customerEmail, setCustomerEmail] = useState('');
  const searchParams = useSearchParams();
  const sessionId = searchParams.get('session_id');
  const router = useRouter();

  useEffect(() => {
    const paymentIntent = searchParams.get('payment_intent');
    const setupIntent = searchParams.get('setup_intent');
    const redirectStatus = searchParams.get('redirect_status');

    if (!sessionId && !paymentIntent && !setupIntent && !searchParams.get('planType')) {
        setStatus('missing_session');
        return;
    }
    
    // Server-side verification is safer
    const verifyStatus = async () => {
        try {
            // We need a verification endpoint. 
            // Reuse force-sync or a specific verify endpoint?
            // Let's rely on force-sync as it returns user data including sub status
            const res = await fetch('/api/stripe/force-sync', { method: 'POST' });
            if (res.ok) {
                 const data = await res.json();
                 // Check if ANY sub is active
                 // Note: force-sync might update the user, but we should check the result.
                 // Ideally we'd validte the SPECIFIC session, but checking if user has active sub is enough.
                 
                 // However, let's look at what we have.
                 // If setupIntent succeeded, but payment failed, status is still incomplete.
                 // Force-sync reads from Stripe.
                 
                 // Check if it successfully confirmed the new status
                 if (data.success && (data.newStatus === 'active' || data.newStatus === 'trialing')) {
                      setStatus('complete');
                 } else {
                      // Maybe delay?
                      setStatus('open');
                      // Retry once?
                 }
            } else {
                setStatus('open');
            }
        } catch (e) {
            console.error(e);
            setStatus('open');
        }
    };

    verifyStatus();
    
  }, [sessionId, searchParams]);

  if (status === 'open') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
          <p>El pago aún no se ha completado.</p>
      </div>
    );
  }

  if (status === 'complete') {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 dark:bg-zinc-950 p-4 animate-in fade-in duration-700">
        <div className="max-w-md w-full bg-background rounded-3xl shadow-xl p-8 text-center space-y-6 border">
            <div className="w-20 h-20 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center mx-auto mb-2">
                <CheckCircle2 className="h-10 w-10 text-green-600 dark:text-green-500" />
            </div>
            
            <div className="space-y-2">
                <h1 className="text-2xl font-bold tracking-tight">¡Suscripción Activada!</h1>
                <p className="text-muted-foreground">
                    Gracias por tu compra. Tu plan ha sido actualizado exitosamente.
                </p>
            </div>

            <div className="p-4 bg-secondary/20 rounded-xl text-sm text-muted-foreground">
                Hemos enviado un recibo a tu correo electrónico.
            </div>

            <Button size="lg" className="w-full rounded-full font-bold shadow-lg shadow-primary/20" asChild>
                <Link href={`/profile?success=true${searchParams.get('planType') ? `&planType=${searchParams.get('planType')}` : ''}`}>
                    Ir a mi Perfil
                </Link>
            </Button>
        </div>
      </div>
    );
  }

  if (status === 'missing_session') {
      return (
        <div className="min-h-screen flex flex-col items-center justify-center bg-background p-4">
            <AlertCircle className="h-12 w-12 text-destructive mb-4" />
            <h1 className="text-xl font-bold mb-2">Sesión inválida</h1>
            <Button asChild><Link href="/profile">Volver al inicio</Link></Button>
        </div>
      )
  }

  return (
      <div className="min-h-screen flex items-center justify-center bg-background">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
  );
}
