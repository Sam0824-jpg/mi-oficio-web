import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="container mx-auto flex min-h-[50vh] flex-col items-center justify-center gap-4 px-4 text-center">
      <h1 className="text-2xl font-bold">Página no encontrada</h1>
      <p className="max-w-md text-muted-foreground">
        Esta ruta no existe o ya no está disponible.
      </p>
      <Button variant="outline" asChild>
        <Link href="/">Ir al inicio</Link>
      </Button>
    </div>
  );
}
