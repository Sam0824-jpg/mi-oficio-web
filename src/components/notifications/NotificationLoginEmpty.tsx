"use client";

import { Bell } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { loginWithCallback } from "@/lib/safe-callback-url";

export function NotificationLoginEmpty() {
  return (
    <div className="min-h-screen flex items-center justify-center">
      <Card className="p-8 text-center space-y-4">
        <Bell className="h-12 w-12 mx-auto text-muted-foreground" />
        <p className="text-muted-foreground">Inicia sesión para ver tus notificaciones</p>
        <Button onClick={() => { window.location.href = loginWithCallback(); }} variant="outline">
          Iniciar sesión
        </Button>
      </Card>
    </div>
  );
}
