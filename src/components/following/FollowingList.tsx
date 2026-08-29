import { User as UserIcon } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export type FollowedItem = {
  id: number;
  createdAt: Date;
  oficio: {
    id: number;
    ownerId: number;
    titulo: string;
    logo: string | null;
  };
};

export function FollowingList({ follows }: { follows: FollowedItem[] }) {
  if (follows.length === 0) {
    return (
      <div className="text-center py-16 bg-muted/20 rounded-xl border border-dashed">
        <UserIcon className="h-12 w-12 mx-auto mb-4 text-muted-foreground opacity-50" />
        <h3 className="text-lg font-semibold text-muted-foreground">No sigues a nadie aún</h3>
        <p className="text-sm text-muted-foreground mb-4">Sigue oficios para enterarte de sus novedades.</p>
        <Button asChild>
          <Link href="/">Explorar Oficios</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {follows.map((follow) => (
        <Link href={`/profile/${follow.oficio.ownerId}?oficioId=${follow.oficio.id}`} key={follow.id}>
          <div className="flex items-center gap-4 p-3 border rounded-xl shadow-sm bg-card hover:bg-accent/50 transition-colors cursor-pointer">
            <div className="h-12 w-12 rounded-full overflow-hidden bg-muted border">
              {follow.oficio.logo ? (
                <img src={follow.oficio.logo} className="w-full h-full object-cover" />
              ) : (
                <div className="flex items-center justify-center h-full w-full bg-primary/10 text-primary font-bold text-lg">
                  {follow.oficio.titulo.charAt(0)}
                </div>
              )}
            </div>
            <div>
              <h4 className="font-bold text-sm">{follow.oficio.titulo}</h4>
              <p className="text-xs text-muted-foreground">Seguido desde {new Date(follow.createdAt).toLocaleDateString()}</p>
            </div>
          </div>
        </Link>
      ))}
    </div>
  );
}
