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
  const actionClass =
    "h-9 shrink-0 gap-1.5 rounded-full border-border bg-transparent px-3.5 text-xs font-medium text-foreground shadow-none hover:scale-100 hover:bg-transparent";

  return (
    <div className="-mx-4 overflow-x-auto px-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      <div className="flex w-max items-center gap-2">
        <Button variant="outline" className={actionClass} onClick={() => onSelect("MESSAGES")}>
          <MessageCircle className="h-3.5 w-3.5" /> Mensajes
        </Button>

        {isOwnerWithProfiles ? (
          <Button variant="outline" className={actionClass} onClick={() => onSelect("SOLICITUDES_ROOT")}>
            <Clock className="h-3.5 w-3.5" /> Solicitudes
          </Button>
        ) : (
          <Button variant="outline" className={actionClass} onClick={onOpenClientRequests}>
            <Clock className="h-3.5 w-3.5" /> Solicitudes
          </Button>
        )}

        {isOwnerWithProfiles ? (
          <Button variant="outline" className={actionClass} onClick={() => onSelect("AGENDA")}>
            <Calendar className="h-3.5 w-3.5" /> Agenda
          </Button>
        ) : (
          <Button variant="outline" className={actionClass} asChild>
            <Link href="/agenda">
              <Calendar className="h-3.5 w-3.5" /> Agenda
            </Link>
          </Button>
        )}

        {isOwnerWithProfiles && canPostJobs && (
          <Button variant="outline" className={actionClass} onClick={() => onSelect("JOBS")}>
            <Briefcase className="h-3.5 w-3.5" /> Empleos
          </Button>
        )}

        <Button variant="outline" className={actionClass} asChild>
          <Link href="/mis-postulaciones">
            <Briefcase className="h-3.5 w-3.5" /> Postulaciones
          </Link>
        </Button>
      </div>
    </div>
  );
}
