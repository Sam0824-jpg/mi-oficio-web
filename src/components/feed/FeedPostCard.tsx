"use client";

import Link from "next/link";
import { Clock, User } from "lucide-react";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import { SubscribeButton } from "@/components/SubscribeButton";
import { PostActions } from "@/components/PostActions";
import { PostLikeButton } from "@/components/PostLikeButton";
import { ExpandableText } from "@/components/ExpandableText";
import { PostCarousel } from "@/components/PostCarousel";
import { SafeImage } from "@/components/SafeImage";
import type { FeedPost } from "@/components/feed/types";

export function FeedPostCard({
  post,
  currentUserId,
  onImageClick,
  onPostDeleted,
  onPostUpdated,
  onHide,
  onReport,
}: {
  post: FeedPost;
  currentUserId?: string | null;
  onImageClick: (url: string) => void;
  onPostDeleted: (id: number) => void;
  onPostUpdated: (id: number, content: string) => void;
  onHide: (id: number) => void;
  onReport: (id: number) => void;
}) {
  return (
    <Card className="border-border/50 shadow-sm hover:shadow-md transition-shadow overflow-hidden">
      <CardHeader className="flex flex-row gap-3 p-3 px-4 pb-0 items-start">
        <Link
          href={`/profile/${post.authorId}${post.oficio?.id ? `?oficioId=${post.oficio.id}` : ""}`}
          className="flex-1 flex gap-3 items-center group cursor-pointer min-w-0"
        >
          <div className="relative h-10 w-10 rounded-full bg-secondary flex items-center justify-center text-secondary-foreground shrink-0 border border-border overflow-hidden group-hover:ring-2 ring-primary/20 transition-all">
            {post.oficio?.logo ? (
              <SafeImage src={post.oficio.logo} alt="" fill sizes="40px" className="object-cover" />
            ) : (
              <div className="flex items-center justify-center w-full h-full bg-muted text-muted-foreground">
                <User className="h-5 w-5" />
              </div>
            )}
          </div>
          <div className="flex-1 min-w-0 flex flex-col justify-center">
            <div className="flex items-center gap-1.5">
              <h3 className="font-bold text-sm text-foreground truncate group-hover:text-primary transition-colors max-w-[200px]">
                {post.oficio?.titulo || post.author.oficios[0]?.titulo || post.author.name}
              </h3>
              {post.oficio?.id && (
                <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                  <span className="text-[10px] text-muted-foreground">•</span>
                  <SubscribeButton oficioId={post.oficio.id} variant="text" />
                </div>
              )}
            </div>
            <span className="text-[10px] text-muted-foreground/70 flex items-center gap-1 font-medium leading-none mt-0.5">
              <Clock className="h-2.5 w-2.5" /> {new Date(post.createdAt).toLocaleDateString()}
            </span>
          </div>
        </Link>
      </CardHeader>
      <CardContent className="pb-3 pt-2 space-y-2">
        <div className="text-sm leading-snug">
          <ExpandableText content={post.content} maxLength={150} />
        </div>
        {(post.images?.length || post.imageUrl) ? (
          <div className="mt-2">
            <PostCarousel
              images={post.images && post.images.length > 0 ? post.images : post.imageUrl ? [post.imageUrl] : []}
              onImageClick={onImageClick}
            />
          </div>
        ) : null}
      </CardContent>
      <CardFooter className="pt-0 flex justify-between items-center pb-4 px-6">
        <PostLikeButton id={post.id} initialIsSaved={!!post.savedBy?.length} />
        <div onClick={(e) => e.stopPropagation()}>
          <PostActions
            postId={post.id}
            initialContent={post.content}
            isOwner={!!(currentUserId && String(currentUserId) === String(post.authorId))}
            authorId={post.authorId}
            onPostDeleted={onPostDeleted}
            onPostUpdated={onPostUpdated}
            onHide={() => onHide(post.id)}
            onReport={() => onReport(post.id)}
          />
        </div>
      </CardFooter>
    </Card>
  );
}
