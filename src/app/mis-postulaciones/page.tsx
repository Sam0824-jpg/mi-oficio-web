"use client";

import { MisPostulacionesHeader } from "@/components/empleos/MisPostulacionesHeader";
import { MisPostulacionesList } from "@/components/empleos/MisPostulacionesList";
import { useMisPostulaciones } from "@/hooks/useMisPostulaciones";

export default function MisPostulacionesPage() {
  const { applications, loading, loadingMore, hasMore, loadMore } = useMisPostulaciones();

  return (
    <div className="container mx-auto py-10 px-4 max-w-4xl min-h-screen">
      <MisPostulacionesHeader />
      <MisPostulacionesList
        loading={loading}
        applications={applications}
        hasMore={hasMore}
        loadingMore={loadingMore}
        onLoadMore={loadMore}
      />
    </div>
  );
}
