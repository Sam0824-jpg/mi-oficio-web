"use client";

import { Card, CardContent, CardHeader } from "@/components/ui/card";

export function FeedLoading() {
  return (
    <div className="space-y-6">
      {[1, 2, 3].map((i) => (
        <Card key={i} className="animate-pulse">
          <CardHeader className="h-20 bg-muted/50 rounded-t-xl" />
          <CardContent className="h-32 bg-muted/30" />
        </Card>
      ))}
    </div>
  );
}

export function FeedEmpty() {
  return (
    <div className="text-center py-12 text-muted-foreground">
      <p>No hay publicaciones recientes.</p>
    </div>
  );
}
