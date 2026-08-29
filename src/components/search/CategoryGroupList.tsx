"use client";

import Link from "next/link";
import { ChevronDown, ChevronUp } from "lucide-react";
import { Card } from "@/components/ui/card";
import { CategoryIcon } from "@/components/CategoryIcon";
import { cn } from "@/lib/utils";
import type { LocationScope } from "@/hooks/useUserLocation";
import type { Category, CategoryGroup } from "@/components/CategorySearchResults";

export function CategoryGroupList({
  groups,
  openGroups,
  toggleGroup,
  saveRecent,
  searchTerm,
  locationScope,
  locationAwareCounts,
}: {
  groups: CategoryGroup[];
  openGroups: Record<string, boolean>;
  toggleGroup: (groupName: string) => void;
  saveRecent: (cat: Category) => void;
  searchTerm: string;
  locationScope: LocationScope;
  locationAwareCounts: Record<string, number>;
}) {
  return (
    <div className="space-y-4">
      {groups.map(({ groupName, cats }) => {
        const isGroupOpen = openGroups[groupName];
        return (
          <div
            key={groupName}
            className="border border-border/40 rounded-3xl overflow-hidden bg-card/50 shadow-sm transition-all duration-200 hover:border-border/80"
          >
            <button
              type="button"
              onClick={() => toggleGroup(groupName)}
              className="w-full flex items-center justify-between p-4 md:p-5 text-left transition-colors hover:bg-accent/5"
            >
              <div className="flex items-center gap-3">
                <div
                  className={cn(
                    "h-8 w-8 rounded-full flex items-center justify-center transition-colors shrink-0",
                    isGroupOpen ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground"
                  )}
                >
                  {isGroupOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                </div>
                <h2 className="text-sm md:text-base font-bold tracking-tight uppercase">{groupName}</h2>
              </div>
              <span className="text-[10px] md:text-xs font-medium bg-secondary/80 text-secondary-foreground px-2.5 py-1 rounded-full ml-2 shrink-0">
                {cats.length} servicios
              </span>
            </button>

            {isGroupOpen && (
              <div className="p-4 md:p-5 pt-0 animate-in slide-in-from-top-2 duration-200">
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 mt-1">
                  {cats.map((cat) => (
                    <Link
                      key={cat.slug}
                      href={`/oficios/${cat.slug}`}
                      onClick={() => saveRecent(cat)}
                      className="group"
                    >
                      <Card className="h-full bg-background/50 border-border/40 hover:border-primary/50 hover:bg-accent/5 transition-all duration-200 flex items-center p-3 gap-3 rounded-xl hover:-translate-y-0.5 hover:shadow-sm">
                        <div className="p-2 rounded-full bg-secondary/50 text-foreground group-hover:bg-primary/10 group-hover:text-primary transition-all duration-200 shrink-0">
                          <CategoryIcon slug={cat.slug} className="h-4 w-4" />
                        </div>
                        <div className="overflow-hidden">
                          <h3 className="font-semibold text-sm capitalize truncate group-hover:text-primary transition-colors">
                            {cat.nombre}
                          </h3>
                          <p className="text-[10px] text-muted-foreground truncate">
                            {(!searchTerm || searchTerm.trim().length === 0 || locationScope === "pais")
                              ? cat.cantidad
                              : locationAwareCounts[cat.slug] || 0}{" "}
                            servicios
                          </p>
                        </div>
                      </Card>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
