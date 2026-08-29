"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Briefcase, Calendar, Clock, MessageCircle } from "lucide-react";
import type { ProfileSelectionType } from "@/components/profile/ProfileActionDialogs";

interface ProfileQuickActionsProps {
  role?: string;
  oficiosCount: number;
  canPostJobs: boolean;
  onSelect: (type: ProfileSelectionType) => void;
  onOpenClientRequests: () => void;
}

export function ProfileQuickActions({
  role,
  oficiosCount,
  canPostJobs,
  onSelect,
  onOpenClientRequests,
}: ProfileQuickActionsProps) {
  const isOwnerWithProfiles = role === "OWNER" && oficiosCount > 0;

  return (
    <div className="w-full overflow-hidden">
      <div className="-mx-4 px-4 md:mx-0 md:px-0 overflow-x-auto no-scrollbar pb-2 flex items-center">
        <div className="flex items-center gap-3 w-max">
          <Button
            variant="secondary"
            size="sm"
            className="rounded-lg gap-1.5 font-medium"
            onClick={() => onSelect("MESSAGES")}
          >
            <MessageCircle className="h-3.5 w-3.5" /> Mensajes
          </Button>

          {isOwnerWithProfiles ? (
            <Button
              variant="secondary"
              size="sm"
              className="rounded-lg gap-1.5 font-medium"
              onClick={() => onSelect("SOLICITUDES_ROOT")}
            >
              <Clock className="h-3.5 w-3.5" /> Solicitudes
            </Button>
          ) : (
            <Button
              variant="secondary"
              size="sm"
              className="rounded-lg gap-1.5 font-medium"
              onClick={onOpenClientRequests}
            >
              <Clock className="h-3.5 w-3.5" /> Solicitudes
            </Button>
          )}

          {isOwnerWithProfiles ? (
            <Button
              variant="secondary"
              size="sm"
              className="rounded-lg gap-1.5 font-medium"
              onClick={() => onSelect("AGENDA")}
            >
              <Calendar className="h-3.5 w-3.5" /> Agenda
            </Button>
          ) : (
            <Button
              variant="secondary"
              size="sm"
              className="rounded-lg gap-1.5 font-medium"
              asChild
            >
              <Link href="/agenda">
                <Calendar className="h-3.5 w-3.5" /> Agenda
              </Link>
            </Button>
          )}

          {isOwnerWithProfiles && canPostJobs && (
            <Button
              variant="secondary"
              size="sm"
              className="rounded-lg gap-1.5 font-medium"
              onClick={() => onSelect("JOBS")}
            >
              <Briefcase className="h-3.5 w-3.5" /> Mis Empleos Publicados
            </Button>
          )}

          <Button variant="secondary" size="sm" className="rounded-lg gap-1.5 font-medium" asChild>
            <Link href="/mis-postulaciones">
              <Briefcase className="h-3.5 w-3.5" /> Postulaciones
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
