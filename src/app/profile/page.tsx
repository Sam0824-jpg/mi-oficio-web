"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Briefcase } from "lucide-react";
import { getSubscriptionFeatures, getUserActivePlan } from "@/lib/permissions";
import { DeleteAccountSection } from "@/components/profile/DeleteAccountSection";
import { ProfileActionDialogs, type ProfileSelectionType } from "@/components/profile/ProfileActionDialogs";
import { ProfileQuickActions } from "@/components/profile/ProfileQuickActions";
import { ProfilePersonalCard } from "@/components/profile/ProfilePersonalCard";
import { ProfileAddButton } from "@/components/profile/ProfileAddButton";
import { ProfileOficioTabs } from "@/components/profile/ProfileOficioTabs";
import { ProfileStatusCards } from "@/components/profile/ProfileStatusCards";
import { useProfileDashboard } from "@/hooks/useProfileDashboard";

export default function ProfilePage() {
  const {
    user,
    oficios,
    setOficios,
    selectedOficioId,
    setSelectedOficioId,
    loading,
    error,
    isJustSubscribed,
    optimisticPlan,
    selectedSub,
    activePlan,
    effectivePlan,
    isStatusActive,
    isMercaditoUser,
    handleOficioUpdate,
  } = useProfileDashboard();

  const [isJobsOpen, setIsJobsOpen] = useState(false);
  const [selectedJobOficioId, setSelectedJobOficioId] = useState<number | null>(null);
  const [isRequestsOpen, setIsRequestsOpen] = useState(false);
  const [selectedRequestOficioId, setSelectedRequestOficioId] = useState<number | undefined>(undefined);
  const [isRequestsClientView, setIsRequestsClientView] = useState(false);
  const [isApplicationsOpen, setIsApplicationsOpen] = useState(false);
  const [selectedApplicationOficioId, setSelectedApplicationOficioId] = useState<number | null>(null);
  const [profileSelectionType, setProfileSelectionType] = useState<ProfileSelectionType | null>(null);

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
