"use client";

import { ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import Link from "next/link";
import { formatNotificationDate, getActionButtonText, getNotificationIcon } from "./notification-helpers";
import type { NotificationItem } from "./types";

export function NotificationDetailDialog({
  notification,
  open,
  onOpenChange,
}: {
  notification: NotificationItem | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <div className="flex items-center gap-3 mb-2">
            <span className="text-3xl">{notification && getNotificationIcon(notification.type)}</span>
            <div className="flex-1">
              <DialogTitle className="text-xl">{notification?.title}</DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground mt-1">
                {notification && formatNotificationDate(notification.createdAt)}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="py-4">
          <div className="prose prose-sm dark:prose-invert max-w-none">
            <p className="text-base leading-relaxed whitespace-pre-wrap">
              {notification?.message}
            </p>
          </div>
        </div>

        <DialogFooter className="flex-col sm:flex-row gap-2">
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="w-full sm:w-auto"
          >
            Cerrar
          </Button>
          {notification?.link && (
            <Link href={notification.link} className="w-full sm:w-auto">
              <Button
                className="w-full gap-2"
                onClick={() => onOpenChange(false)}
              >
                {getActionButtonText(notification.type)}
                <ExternalLink className="h-4 w-4" />
              </Button>
            </Link>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
