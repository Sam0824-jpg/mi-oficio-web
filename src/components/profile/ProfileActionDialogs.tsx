"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { User, Briefcase, Calendar, Clock } from "lucide-react";
import { getSubscriptionFeatures, getUserActivePlan } from "@/lib/permissions";
import { ServiceRequestsList } from "@/components/ServiceRequestsList";
import { EmployerApplications } from "@/components/EmployerApplications";
import { EmployerJobPosts } from "@/components/EmployerJobPosts";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { SafeImage } from "@/components/SafeImage";

export type ProfileSelectionType =
  | "MESSAGES"
  | "REQUESTS"
  | "AGENDA"
  | "JOBS"
  | "SOLICITUDES_ROOT"
  | "APPLICATIONS"
  | "SUBSCRIPTION";

type OficioOption = {
  id: number;
  titulo: string;
  logo: string | null;
};

type ProfileUser = {
  role: string;
  subscriptions?: unknown;
};

interface ProfileActionDialogsProps {
  user: ProfileUser | null;
  oficios: OficioOption[];
  isJobsOpen: boolean;
  setIsJobsOpen: (open: boolean) => void;
  selectedJobOficioId: number | null;
  setSelectedJobOficioId: (id: number | null) => void;
  isRequestsOpen: boolean;
  setIsRequestsOpen: (open: boolean) => void;
  selectedRequestOficioId: number | undefined;
  setSelectedRequestOficioId: (id: number | undefined) => void;
  isRequestsClientView: boolean;
  setIsRequestsClientView: (value: boolean) => void;
  isApplicationsOpen: boolean;
  setIsApplicationsOpen: (open: boolean) => void;
  selectedApplicationOficioId: number | null;
  setSelectedApplicationOficioId: (id: number | null) => void;
  profileSelectionType: ProfileSelectionType | null;
  setProfileSelectionType: (type: ProfileSelectionType | null) => void;
}

export function ProfileActionDialogs({
  user,
  oficios,
  isJobsOpen,
  setIsJobsOpen,
  selectedJobOficioId,
  isRequestsOpen,
  setIsRequestsOpen,
  selectedRequestOficioId,
  isRequestsClientView,
  setIsRequestsClientView,
  isApplicationsOpen,
  setIsApplicationsOpen,
  selectedApplicationOficioId,
  profileSelectionType,
  setProfileSelectionType,
  setSelectedJobOficioId,
  setSelectedRequestOficioId,
  setSelectedApplicationOficioId,
}: ProfileActionDialogsProps) {
  return (
    <>
      <Dialog open={isJobsOpen} onOpenChange={setIsJobsOpen}>
        <DialogContent className="max-w-2xl max-h-[85vh] flex flex-col">
          <DialogHeader>
            <DialogTitle>Mis Empleos Publicados</DialogTitle>
          </DialogHeader>
          <div className="flex-1 overflow-y-auto pr-2">
            {selectedJobOficioId && <EmployerJobPosts oficioId={selectedJobOficioId} />}
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={isRequestsOpen} onOpenChange={setIsRequestsOpen}>
        <DialogContent className="max-w-2xl max-h-[85vh] flex flex-col">
          <div className="flex-1 overflow-y-auto pr-2">
            <ServiceRequestsList
              role={isRequestsClientView ? "USER" : (user?.role as "OWNER" | "USER") || "USER"}
              oficioId={selectedRequestOficioId}
            />
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={isApplicationsOpen} onOpenChange={setIsApplicationsOpen}>
        <DialogContent className="max-w-2xl max-h-[85vh] flex flex-col">
          <DialogHeader>
            <DialogTitle>Solicitudes de Empleo Recibidas</DialogTitle>
          </DialogHeader>
          <div className="flex-1 overflow-y-auto pr-2">
            {selectedApplicationOficioId && <EmployerApplications oficioId={selectedApplicationOficioId} />}
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={!!profileSelectionType && profileSelectionType !== "SUBSCRIPTION"} onOpenChange={(open) => !open && setProfileSelectionType(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>
              {profileSelectionType === "SOLICITUDES_ROOT" ? "Elige las solicitudes" : "Elige un perfil"}
            </DialogTitle>
            <DialogDescription>
              {profileSelectionType === "SOLICITUDES_ROOT" ? "Selecciona que solicitudes quieres ver" : "Selecciona con qué perfil deseas continuar"}
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-2 mt-2">
            {profileSelectionType === "SOLICITUDES_ROOT" && (
              <>
                {user && getSubscriptionFeatures(getUserActivePlan(user)).canUseAgenda && (
                  <Button variant="outline" className="w-full justify-start gap-3 h-auto py-3 whitespace-normal" onClick={() => setProfileSelectionType("REQUESTS")}>
                    <Clock className="h-5 w-5 text-muted-foreground" />
                    <span className="flex-1 text-left">De Servicios</span>
                    <span className="text-xs text-muted-foreground bg-muted px-2 py-0.5 rounded">Clientes</span>
                  </Button>
                )}
                {user && !getSubscriptionFeatures(getUserActivePlan(user)).canUseAgenda && (
                  <Button variant="outline" className="w-full justify-start gap-3 h-auto py-3 whitespace-normal" onClick={() => {
                    setIsRequestsClientView(true);
                    setSelectedRequestOficioId(undefined);
                    setIsRequestsOpen(true);
                    setProfileSelectionType(null);
                  }}>
                    <User className="h-5 w-5 text-muted-foreground" />
                    <span className="flex-1 text-left">Mis Solicitudes Enviadas</span>
                  </Button>
                )}
                {user && getSubscriptionFeatures(getUserActivePlan(user)).canPostJobs && (
                  <Button variant="outline" className="w-full justify-start gap-3 h-auto py-3 whitespace-normal" onClick={() => setProfileSelectionType("APPLICATIONS")}>
                    <Briefcase className="h-5 w-5 text-muted-foreground" />
                    <span className="flex-1 text-left">De Empleo</span>
                    <span className="text-xs text-muted-foreground bg-muted px-2 py-0.5 rounded">Postulantes</span>
                  </Button>
                )}
              </>
            )}

            {profileSelectionType === "APPLICATIONS" && (
              oficios.map((oficio) => (
                <Button key={oficio.id} variant="outline" className="w-full justify-start gap-3 h-auto py-3 whitespace-normal" onClick={() => {
                  setSelectedApplicationOficioId(oficio.id);
                  setIsApplicationsOpen(true);
                  setProfileSelectionType(null);
                }}>
                  <Briefcase className="h-5 w-5 text-muted-foreground" />
                  <span className="flex-1 text-left">{oficio.titulo}</span>
                </Button>
              ))
            )}

            {profileSelectionType === "MESSAGES" && (
              <>
                <Button variant="outline" className="w-full justify-start gap-3 h-auto py-3 whitespace-normal" asChild onClick={() => setProfileSelectionType(null)}>
                  <Link href="/messages">
                    <User className="h-5 w-5 text-muted-foreground" />
                    <span className="flex-1 text-left">Perfil Personal</span>
                  </Link>
                </Button>
                {oficios.map((oficio) => (
                  <Button key={oficio.id} variant="outline" className="w-full justify-start gap-3 h-auto py-3 whitespace-normal" asChild onClick={() => setProfileSelectionType(null)}>
                    <Link href={`/messages?oficioId=${oficio.id}`}>
                      {oficio.logo ? (
                        <span className="relative h-6 w-6 rounded-full overflow-hidden border border-muted shrink-0">
                          <SafeImage src={oficio.logo} alt="" fill sizes="24px" className="object-cover" />
                        </span>
                      ) : (
                        <span className="h-6 w-6 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                          <Briefcase className="h-3.5 w-3.5 text-primary" />
                        </span>
                      )}
                      <span className="flex-1 text-left">{oficio.titulo}</span>
                    </Link>
                  </Button>
                ))}
              </>
            )}

            {profileSelectionType === "REQUESTS" && (
              <>
                <Button variant="outline" className="w-full justify-start gap-3 h-auto py-3 whitespace-normal" onClick={() => {
                  setIsRequestsClientView(true);
                  setSelectedRequestOficioId(undefined);
                  setIsRequestsOpen(true);
                  setProfileSelectionType(null);
                }}>
                  <User className="h-5 w-5 text-muted-foreground" />
                  <span className="flex-1 text-left">Mis Solicitudes Enviadas</span>
                  <span className="text-xs text-muted-foreground bg-muted px-2 py-0.5 rounded">Cliente</span>
                </Button>
                <div className="h-px bg-border my-1" />
                {user && getSubscriptionFeatures(getUserActivePlan(user)).canUseAgenda && oficios.map((oficio) => (
                  <Button key={oficio.id} variant="outline" className="w-full justify-start gap-3 h-auto py-3 whitespace-normal" onClick={() => {
                    setIsRequestsClientView(false);
                    setSelectedRequestOficioId(oficio.id);
                    setIsRequestsOpen(true);
                    setProfileSelectionType(null);
                  }}>
                    {oficio.logo ? (
                      <span className="relative h-6 w-6 rounded-full overflow-hidden border border-muted shrink-0">
                        <SafeImage src={oficio.logo} alt="" fill sizes="24px" className="object-cover" />
                      </span>
                    ) : (
                      <span className="h-6 w-6 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                        <Briefcase className="h-3.5 w-3.5 text-primary" />
                      </span>
                    )}
                    <span className="flex-1 text-left">{oficio.titulo}</span>
                  </Button>
                ))}
              </>
            )}

            {profileSelectionType === "AGENDA" && (
              <>
                <Button variant="outline" className="w-full justify-start gap-3 h-auto py-3 whitespace-normal" asChild onClick={() => setProfileSelectionType(null)}>
                  <Link href="/agenda">
                    <User className="h-5 w-5 text-muted-foreground" />
                    <span className="flex-1 text-left">Agenda Personal (Como Cliente)</span>
                  </Link>
                </Button>

                {user && getSubscriptionFeatures(getUserActivePlan(user)).canUseAgenda && (
                  <>
                    <div className="h-px bg-border my-1" />
                    <Button variant="outline" className="w-full justify-start gap-3 h-auto py-3 whitespace-normal" asChild onClick={() => setProfileSelectionType(null)}>
                      <Link href="/agenda">
                        <Calendar className="h-5 w-5 text-muted-foreground" />
                        <span className="flex-1 text-left">Ver Agenda Completa (Todos)</span>
                      </Link>
                    </Button>
                    {oficios.map((oficio) => (
                      <Button key={oficio.id} variant="outline" className="w-full justify-start gap-3 h-auto py-3 whitespace-normal" asChild onClick={() => setProfileSelectionType(null)}>
                        <Link href={`/agenda?oficioId=${oficio.id}`}>
                          {oficio.logo ? (
                            <span className="relative h-6 w-6 rounded-full overflow-hidden border border-muted shrink-0">
                              <SafeImage src={oficio.logo} alt="" fill sizes="24px" className="object-cover" />
                            </span>
                          ) : (
                            <span className="h-6 w-6 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                              <Briefcase className="h-3.5 w-3.5 text-primary" />
                            </span>
                          )}
                          <span className="flex-1 text-left">{oficio.titulo}</span>
                        </Link>
                      </Button>
                    ))}
                  </>
                )}
              </>
            )}

            {profileSelectionType === "JOBS" && (
              oficios.map((oficio) => (
                <Button key={oficio.id} variant="outline" className="w-full justify-start gap-3 h-auto py-3 whitespace-normal" onClick={() => {
                  setSelectedJobOficioId(oficio.id);
                  setIsJobsOpen(true);
                  setProfileSelectionType(null);
                }}>
                  {oficio.logo ? (
                    <span className="relative h-6 w-6 rounded-full overflow-hidden border border-muted shrink-0">
                      <SafeImage src={oficio.logo} alt="" fill sizes="24px" className="object-cover" />
                    </span>
                  ) : (
                    <span className="h-6 w-6 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                      <Briefcase className="h-3.5 w-3.5 text-primary" />
                    </span>
                  )}
                  <span className="flex-1 text-left">{oficio.titulo}</span>
                </Button>
              ))
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
