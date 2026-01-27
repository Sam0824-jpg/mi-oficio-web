"use client";

import dynamic from "next/dynamic";
import { Loader2 } from "lucide-react";

const BusinessMapInternal = dynamic(
  () => import("./_BusinessMap").then((mod) => mod.BusinessMap),
  {
    ssr: false,
    loading: () => (
      <div className="h-[600px] w-full rounded-3xl overflow-hidden border border-border/40 shadow-xl relative z-0 bg-muted/20 flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    ),
  }
);

export function BusinessMap(props: any) {
  return <BusinessMapInternal {...props} />;
}
