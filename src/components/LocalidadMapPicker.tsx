import dynamic from "next/dynamic";

export const LocalidadMapPicker = dynamic(
  () => import("./_LocalidadMapPicker").then((m) => m.LocalidadMapPicker),
  {
    ssr: false,
    loading: () => (
      <div className="h-[220px] w-full bg-secondary/20 animate-pulse rounded-2xl" />
    ),
  }
);
