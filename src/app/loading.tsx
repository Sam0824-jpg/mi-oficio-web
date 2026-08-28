export default function Loading() {
  return (
    <div className="container mx-auto flex min-h-[50vh] flex-col items-center justify-center gap-3 px-4">
      <div className="h-10 w-10 animate-spin rounded-full border-2 border-border border-t-primary" />
      <span className="sr-only">Cargando</span>
    </div>
  );
}
