"use client";

import { useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { OficioSearchCard } from "@/components/OficioSearchCard";
import { SearchResultFilters } from "@/components/search/SearchResultFilters";
import { CategoryResultsEmpty, CategoryResultsError, CategoryResultsHeader, CategoryResultsLoading } from "@/components/search/CategoryResultsChrome";
import { LocationFilterPanel } from "@/components/LocationFilterPanel";
import { useCategoryResults } from "@/hooks/useCategoryResults";
import dynamic from "next/dynamic";

const BusinessMap = dynamic(() => import("@/components/BusinessMap").then((mod) => mod.BusinessMap), {
  ssr: false,
  loading: () => <div className="h-[600px] w-full bg-secondary/20 animate-pulse rounded-3xl" />,
});

export default function SearchResultsPage() {
  const pathname = usePathname();
  const router = useRouter();
  const categorySlug = pathname.split("/").pop() || "";
  const [showMap, setShowMap] = useState(false);
  const [showLocalidadPanel, setShowLocalidadPanel] = useState(false);
  const {
    results,
    loading,
    error,
    sort,
    setSort,
    isOpen,
    setIsOpen,
    isNear,
    setIsNear,
    userLocation,
    userLoc,
    selectedLocalidades,
    toggleLocalidad,
    fetchResults,
  } = useCategoryResults(categorySlug);

  return (
    <div className="container mx-auto p-4 md:p-8 min-h-screen">
      <CategoryResultsHeader
        title={categorySlug === "todos" ? "Todos los profesionales" : categorySlug.replace(/-/g, " ")}
        showMap={showMap}
        onBack={() => router.back()}
        onToggleMap={() => setShowMap(!showMap)}
      />

      <SearchResultFilters
        isOpen={isOpen}
        onToggleOpen={() => setIsOpen(!isOpen)}
        isNear={isNear}
        onToggleNear={() => setIsNear(!isNear)}
        sort={sort}
        onToggleSort={(id) => setSort((prev) => (prev === id ? "none" : id))}
        className={`mb-3 transition-all duration-300 ${showMap ? "hidden" : ""}`}
      />

      <LocationFilterPanel
        location={userLoc}
        selectedLocalidades={selectedLocalidades}
        onToggleLocalidad={toggleLocalidad}
        open={showLocalidadPanel}
        onOpenChange={setShowLocalidadPanel}
        onApply={() => {
          setShowLocalidadPanel(false);
          fetchResults();
        }}
        mapCenter={userLocation ? [userLocation.lat, userLocation.lng] : undefined}
      />

      {loading ? (
        <CategoryResultsLoading />
      ) : error ? (
        <CategoryResultsError message={error} onRetry={() => void fetchResults()} />
      ) : showMap ? (
        <div className="animate-in fade-in zoom-in-95 duration-300">
          <BusinessMap businesses={results} userLocation={null} />
        </div>
      ) : (
        <div className="space-y-3 animate-in fade-in slide-in-from-bottom-4 duration-500">
          {results.map((oficio) => (
            <OficioSearchCard key={oficio.id} oficio={oficio} categorySlug={categorySlug} />
          ))}
        </div>
      )}

      {results.length === 0 && !loading && !error && (
        <CategoryResultsEmpty
          hasLocalidad={!!userLoc.localidad}
          onViewCountry={() => {
            userLoc.setScope("pais");
            fetchResults();
          }}
          onClearFilters={() => {
            setSort("none");
            setIsOpen(false);
          }}
        />
      )}
    </div>
  );
}
