"use client";

import { useRouter } from "next/navigation";
import { User } from "lucide-react";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import type { FeedPost } from "@/components/feed/types";
import { SafeImage } from "@/components/SafeImage";

export function RecommendedPostCard({ post }: { post: FeedPost }) {
  const router = useRouter();

  return (
    <div
      className="min-w-[180px] max-w-[180px] snap-start shrink-0 h-[210px] cursor-pointer group"
      onClick={() => router.push(`/profile/${post.authorId}${post.oficio?.id ? `?oficioId=${post.oficio.id}` : ""}`)}
    >
      <Card className="w-full h-full border-border/60 shadow-md hover:shadow-xl transition-all duration-300 bg-card overflow-hidden flex flex-col rounded-2xl">
        <CardHeader className="p-3 pb-2 flex-row gap-2 items-center space-y-0 shrink-0">
          <div className="relative h-7 w-7 rounded-full bg-secondary flex items-center justify-center text-secondary-foreground shrink-0 border border-border overflow-hidden">
            {post.oficio?.logo ? (
              <SafeImage src={post.oficio.logo} alt="" fill sizes="28px" className="object-cover" />
            ) : (
              <User className="h-3.5 w-3.5" />
            )}
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="font-bold text-[11px] text-foreground truncate">
              {post.oficio?.titulo || post.author.oficios[0]?.titulo || post.author.name}
            </h3>
            <span className="text-[9px] text-muted-foreground">
              {new Date(post.createdAt).toLocaleDateString()}
            </span>
          </div>
        </CardHeader>
        <CardContent className="p-3 pt-0 flex-1 overflow-hidden">
          {(post.images?.[0] || post.imageUrl) ? (
            <div className="relative w-full h-[90px] rounded-lg overflow-hidden mb-1.5 shrink-0">
              <SafeImage
                src={post.images?.[0] || post.imageUrl || ""}
                alt=""
                fill
                sizes="180px"
                className="object-cover"
              />
            </div>
          ) : null}
          <p className="text-[10px] leading-snug text-muted-foreground line-clamp-3">
            {post.content}
          </p>
        </CardContent>
        <CardFooter className="p-2 pt-0 shrink-0">
          <span className="text-[10px] text-primary font-medium flex items-center gap-1">
            Ver Publicación <span>→</span>
          </span>
        </CardFooter>
      </Card>
    </div>
  );
}
