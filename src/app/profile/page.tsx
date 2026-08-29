
"use client";

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from "@/components/ui/button";
import { Briefcase } from "lucide-react";
import { getSubscriptionFeatures, getUserActivePlan } from "@/lib/permissions";
import { type OficioProfile } from "@/components/OficioDashboard";
import { DeleteAccountSection } from "@/components/profile/DeleteAccountSection";
import { ProfileActionDialogs, type ProfileSelectionType } from "@/components/profile/ProfileActionDialogs";
import { ProfileQuickActions } from "@/components/profile/ProfileQuickActions";
import { ProfilePersonalCard } from "@/components/profile/ProfilePersonalCard";
import { ProfileAddButton } from "@/components/profile/ProfileAddButton";
import { ProfileOficioTabs } from "@/components/profile/ProfileOficioTabs";
import { ProfileStatusCards } from "@/components/profile/ProfileStatusCards";

interface UserProfile {
  id: number;
  name: string;
  email: string;
  role: string;
  createdAt: string;
  subscriptions?: {
    id: number;
    planType: string; // broadened from 'BASIC' | 'PREMIUM' to allow new enum values
    status: 'active' | 'inactive' | 'cancelled' | 'trialing' | 'incomplete' | 'past_due' | 'unpaid';
    startDate: string;
    endDate: string;
    currentPeriodEnd?: string | null;
    cancelAtPeriodEnd?: boolean;
  }[];
}

export default function ProfilePage() {
  const router = useRouter();
  const [user, setUser] = useState<UserProfile | null>(null);
  const [oficios, setOficios] = useState<OficioProfile[]>([]);
  const [selectedOficioId, setSelectedOficioId] = useState<number | null>(null);
  
  // State defined first
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');


  // Dialog States for Top Carousel buttons
  const [isJobsOpen, setIsJobsOpen] = useState(false);
  const [selectedJobOficioId, setSelectedJobOficioId] = useState<number | null>(null);
  
  const [isRequestsOpen, setIsRequestsOpen] = useState(false);
  const [selectedRequestOficioId, setSelectedRequestOficioId] = useState<number | undefined>(undefined);
  const [isRequestsClientView, setIsRequestsClientView] = useState(false);

  // New State for Employment Applications
  const [isApplicationsOpen, setIsApplicationsOpen] = useState(false);
  const [selectedApplicationOficioId, setSelectedApplicationOficioId] = useState<number | null>(null);

  // Unified Profile Selection Dialog State
  const [profileSelectionType, setProfileSelectionType] = useState<ProfileSelectionType | null>(null);

  const [isJustSubscribed, setIsJustSubscribed] = useState(false);
  const [optimisticPlan, setOptimisticPlan] = useState<string | null>(null);

  // 1. ROBUST PLAN SELECTION (Matches Backend & Subscription Page)
  const getEffectiveActiveSubscription = () => {
        if (!user || !user.subscriptions || user.subscriptions.length === 0) return null;

        const now = new Date();

        const sorted = [...user.subscriptions].sort((a: any, b: any) => {
             // Plan Priority
             const PRIORITY: Record<string, number> = {
                'MERCADITO_PLUS': 50,
                'PROFESSIONAL_PREMIUM': 40,
                'MERCADITO_PREMIUM': 50,    // Deprecated
                'MERCADITO_BASIC': 10,      // Deprecated
                'PROFESSIONAL_BASIC': 20,
                'MERCADITO_FREE': 10,
                'PROFESSIONAL_FREE': 0,
            };
            const priorityA = PRIORITY[a.planType] || 0;
            const priorityB = PRIORITY[b.planType] || 0;
            if (priorityA !== priorityB) return priorityB - priorityA;

            // FIX C: Solo 'active'/'trialing' no vencidos reciben score.
            // 'incomplete' ya no da preferencia.
            const getStatusScore = (s: any) => {
                const notExpired = !s.currentPeriodEnd || new Date(s.currentPeriodEnd) > now;
                if ((s.status === 'active' || s.status === 'trialing') && notExpired) return 20;
                return 0;
            };
            const scoreA = getStatusScore(a);
            const scoreB = getStatusScore(b);
            if (scoreA !== scoreB) return scoreB - scoreA;

            // Date Priority
            const dateA = new Date(a.createdAt || 0).getTime();
            const dateB = new Date(b.createdAt || 0).getTime();
            return dateB - dateA;
        });

        return sorted[0];
  };

  const selectedSub = getEffectiveActiveSubscription();
  const activePlan = selectedSub ? selectedSub.planType : 'PROFESSIONAL_FREE';
  
  // Use optimistic plan if just returned from checkout, otherwise use selected logic
  const effectivePlan = optimisticPlan || activePlan;
  
  // FIX F: isStatusActive ahora verifica currentPeriodEnd, no solo status
  const now = typeof window !== 'undefined' ? new Date() : new Date();
  const isStatusActive = (
    selectedSub &&
    (selectedSub.status === 'active' || selectedSub.status === 'trialing') &&
    (!selectedSub.currentPeriodEnd || new Date(selectedSub.currentPeriodEnd) > now)
  ) || !!optimisticPlan;
  
  // Check for ANY Mercadito subscription (even incomplete) to show correct label
  const hasMercaditoSub = user?.subscriptions?.some(s => s.planType.includes('MERCADITO'));
  const isMercaditoUser = !!(effectivePlan && (effectivePlan.includes('MERCADITO') || hasMercaditoSub || (oficios.length > 0 && oficios.every(o => o.categories.some(c => c.slug === 'mi-mercadito')))));

  useEffect(() => {
      // Client-side search params
      const params = new URLSearchParams(window.location.search);
      // If success=true, we treat this session as optimistically active
      if (params.get('success')) {
           setIsJustSubscribed(true);
           if (params.get('planType')) {
               setOptimisticPlan(params.get('planType'));
           }
      }
  }, []);

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const params = new URLSearchParams(window.location.search);
        const isSuccess = params.get('success') === 'true';
        
        // If we just came back from a successful payment, trigger sync in background (fire and forget)
        if (isSuccess) {
            fetch('/api/stripe/sync', { method: 'POST' }).catch(e => console.error("Background sync failed", e));
        }

        // Fetch latest user data immediately (don't wait for sync)
        const res = await fetch('/api/users/me', { cache: 'no-store' });
        if (res.ok) {
            const data = await res.json();
            
            setUser(data.user);
            if (data.oficios && data.oficios.length > 0) {
                setOficios(data.oficios);
                setSelectedOficioId(data.oficios[0].id);
            }
        } else {
                if (res.status === 401) router.push('/login');
        }
      } catch (err) {
        console.error(err);
        setError('Error de conexión.');
      } finally {
        setLoading(false);
      }
    };

    fetchProfile(); // Initial Load

    // 4. Auto-Heal: (Removed Incomplete Check logic as we treat it as active now)

  }, [router]); // FIX G: Eliminadas dependencias de selectedSub?.status y user?.id
                // que generaban loops porque cambian dentro del propio efecto.

  const handleOficioUpdate = (updatedOficio: OficioProfile) => {
    setOficios(prev => prev.map(o => o.id === updatedOficio.id ? updatedOficio : o));
  };

  if (loading) {
    return (
      <div className="container mx-auto p-8 max-w-4xl flex justify-center items-center min-h-[50vh]">
        <div className="animate-pulse text-muted-foreground flex flex-col items-center gap-2">
            {isJustSubscribed ? (
                <>
                    <Briefcase className="h-8 w-8 text-primary animate-bounce" />
                    <span className="text-lg font-medium text-primary">Activando membresía...</span>
                </>
            ) : (
                "Cargando perfil..."
            )}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container mx-auto p-8 max-w-4xl text-center">
        <p className="text-destructive mb-4">{error}</p>
        <Button onClick={() => window.location.reload()}>Reintentar</Button>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-4 md:p-8 max-w-4xl space-y-8 pb-40">
      <div className="flex flex-col gap-4 w-full">
        <div className="flex items-center gap-4 w-full">
           {/* Title Section */}
           <div className="w-full">
            <div className="flex items-center justify-between gap-4">
                <h1 className="text-3xl font-bold tracking-tight">Mi Perfil</h1>
            </div>
            <p className="text-muted-foreground">Gestiona tu información personal y profesional</p>
           </div>
        </div>

        <ProfileQuickActions
          role={user?.role}
          oficiosCount={oficios.length}
          canPostJobs={!!user && getSubscriptionFeatures(getUserActivePlan(user)).canPostJobs}
          onSelect={setProfileSelectionType}
          onOpenClientRequests={() => {
            setIsRequestsClientView(true);
            setSelectedRequestOficioId(undefined);
            setIsRequestsOpen(true);
          }}
        />
      </div>

      <div className="flex flex-col gap-8 w-full max-w-4xl mx-auto items-stretch">
        {/* TOP SECTION: Personal Info */}
        <div className="w-full space-y-8">
      <ProfilePersonalCard
        name={user?.name}
        email={user?.email}
        role={user?.role}
        createdAt={user?.createdAt}
        activePlan={activePlan}
        isMercaditoUser={isMercaditoUser}
      />





        </div>

        <div className="w-full space-y-8">
          <ProfileAddButton
            visible={(user?.role === "OWNER" || !!optimisticPlan) && !isMercaditoUser && (isStatusActive || !!optimisticPlan)}
            oficiosCount={oficios.length}
            maxProfiles={user ? getSubscriptionFeatures(effectivePlan).maxProfiles : 1}
          />

          {user?.role === "OWNER" && oficios.length > 0 && (
            <ProfileOficioTabs
              oficios={oficios}
              selectedOficioId={selectedOficioId}
              onSelect={setSelectedOficioId}
              onUpdate={handleOficioUpdate}
              onDelete={(id) => {
                const remaining = oficios.filter((o) => o.id !== id);
                setOficios(remaining);
                setSelectedOficioId(remaining.length > 0 ? remaining[0].id : null);
              }}
              user={user}
            />
          )}

          <ProfileStatusCards
            selectedSub={selectedSub}
            isStatusActive={!!isStatusActive}
            isMercaditoUser={isMercaditoUser}
            role={user?.role}
            optimisticPlan={optimisticPlan}
            activePlan={activePlan}
            oficiosCount={oficios.length}
          />
        </div>
      </div>

      <DeleteAccountSection />

      <ProfileActionDialogs
        user={user}
        oficios={oficios}
        isJobsOpen={isJobsOpen}
        setIsJobsOpen={setIsJobsOpen}
        selectedJobOficioId={selectedJobOficioId}
        setSelectedJobOficioId={setSelectedJobOficioId}
        isRequestsOpen={isRequestsOpen}
        setIsRequestsOpen={setIsRequestsOpen}
        selectedRequestOficioId={selectedRequestOficioId}
        setSelectedRequestOficioId={setSelectedRequestOficioId}
        isRequestsClientView={isRequestsClientView}
        setIsRequestsClientView={setIsRequestsClientView}
        isApplicationsOpen={isApplicationsOpen}
        setIsApplicationsOpen={setIsApplicationsOpen}
        selectedApplicationOficioId={selectedApplicationOficioId}
        setSelectedApplicationOficioId={setSelectedApplicationOficioId}
        profileSelectionType={profileSelectionType}
        setProfileSelectionType={setProfileSelectionType}
      />

    </div>
  );
}
