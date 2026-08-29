"use client";

import { Bell } from "lucide-react";
import { Card } from "@/components/ui/card";

export function NotificationLoginEmpty() {
  return (
    <div className="min-h-screen flex items-center justify-center">
      <Card className="p-8 text-center">
        <Bell className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
        <p className="text-muted-foreground">Inicia sesión para ver tus notificaciones</p>
      </Card>
    </div>
  );
}
