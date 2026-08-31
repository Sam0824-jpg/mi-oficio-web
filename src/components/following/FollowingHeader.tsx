import { Users } from "lucide-react";

export function FollowingHeader() {
  return (
    <div className="mb-6">
      <h1 className="text-2xl font-bold flex items-center gap-2">
        <Users className="h-6 w-6 text-primary" /> Mis Seguidos
      </h1>
      <p className="text-muted-foreground text-sm">Perfiles y oficios que sigues.</p>
    </div>
  );
}
