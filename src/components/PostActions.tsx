"use client";

import { useState, useRef } from "react";
import { MoreVertical, Pencil, Trash2, Loader2, EyeOff, Flag, Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { shareContent } from "@/lib/utils";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/lib/toast";
import { loginWithCallback } from "@/lib/safe-callback-url";

interface PostActionsProps {
  postId: number;
  initialContent: string;
  isOwner?: boolean;
  onPostDeleted?: (id: number) => void;
  onPostUpdated?: (id: number, newContent: string) => void;
  onHide?: () => void;
  onReport?: () => void;
  authorId?: number | string;
  oficioId?: number;
}



export function PostActions({ postId, initialContent, isOwner, onPostDeleted, onPostUpdated, onHide, onReport, authorId, oficioId }: PostActionsProps) {
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const [editContent, setEditContent] = useState(initialContent);
  const actionBusyRef = useRef(false);

  const handleDelete = async () => {
    if (isDeleting || actionBusyRef.current) return;
    actionBusyRef.current = true;
    setIsDeleting(true);
    try {
      const res = await fetch(`/api/posts/${postId}`, {
        method: "DELETE",
      });

      if (res.status === 401) {
        window.location.href = loginWithCallback();
        return;
      }
      if (res.ok) {
        onPostDeleted?.(postId);
      } else {
        const data = await res.json().catch(() => ({}));
        toast.error(typeof data.error === "string" ? data.error : "Error al eliminar la publicación");
      }
    } catch (error) {
      console.error(error);
      toast.error("Error de conexión");
    } finally {
      actionBusyRef.current = false;
      setIsDeleting(false);
      setShowDeleteDialog(false);
    }
  };

  const handleUpdate = async () => {
    if (isUpdating || actionBusyRef.current) return;
    if (!editContent.trim()) return;
    actionBusyRef.current = true;
    setIsUpdating(true);
    try {
      const res = await fetch(`/api/posts/${postId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: editContent }),
      });

      if (res.status === 401) {
        window.location.href = loginWithCallback();
        return;
      }
      if (res.ok) {
        onPostUpdated?.(postId, editContent);
        setShowEditDialog(false);
      } else {
        const data = await res.json().catch(() => ({}));
        toast.error(typeof data.error === "string" ? data.error : "Error al actualizar la publicación");
      }
    } catch (error) {
      console.error(error);
      toast.error("Error de conexión");
    } finally {
      actionBusyRef.current = false;
      setIsUpdating(false);
    }
  };

  return (
    <>
      <div onClick={(e) => e.stopPropagation()}>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-foreground rounded-full">
            <MoreVertical className="h-4 w-4" />
            <span className="sr-only">Opciones</span>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-48">
          <DropdownMenuItem onClick={() => {
            const origin = window.location.origin;
            const shareUrl = authorId
              ? `${origin}/profile/${authorId}${oficioId ? `?oficioId=${oficioId}` : ""}`
              : window.location.href;
            shareContent({ title: "Publicación en FyNe", url: shareUrl });
          }}>
              <Share2 className="mr-2 h-4 w-4" /> Compartir
          </DropdownMenuItem>
          {isOwner ? (
             <>
                <DropdownMenuItem onClick={() => setShowEditDialog(true)}>
                    <Pencil className="mr-2 h-4 w-4" /> Editar
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setShowDeleteDialog(true)} className="text-destructive focus:text-destructive">
                    <Trash2 className="mr-2 h-4 w-4" /> Eliminar
                </DropdownMenuItem>
             </>
          ) : (
             <>
                <DropdownMenuItem onClick={onHide}>
                    <EyeOff className="mr-2 h-4 w-4" /> No volver a mostrar
                </DropdownMenuItem>
                {onReport ? (
                  <DropdownMenuItem onClick={onReport} className="text-red-600 focus:text-red-600">
                    <Flag className="mr-2 h-4 w-4" /> Reportar
                  </DropdownMenuItem>
                ) : null}
             </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
      </div>

      {/* Delete Dialog */}
      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Eliminar publicación?</AlertDialogTitle>
            <AlertDialogDescription>
              Si la eliminas, desaparecerá de tu perfil y del inicio de forma permanente.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={(e) => { e.preventDefault(); handleDelete(); }} disabled={isDeleting} className="bg-red-600 text-white hover:bg-red-700 font-bold border border-red-800">
              {isDeleting ? <Loader2 className="h-4 w-4 animate-spin" /> : "Sí, eliminar publicación"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Edit Dialog */}
      <Dialog open={showEditDialog} onOpenChange={setShowEditDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Editar Publicación</DialogTitle>
            <DialogDescription>
              Haz los cambios necesarios a tu publicación.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <Textarea
              value={editContent}
              onChange={(e) => setEditContent(e.target.value)}
              className="min-h-[150px]"
              placeholder="Escribe tu publicación aquí..."
            />
          </div>
          <DialogFooter>
             <Button variant="outline" onClick={() => setShowEditDialog(false)} disabled={isUpdating}>Cancelar</Button>
             <Button onClick={handleUpdate} disabled={isUpdating || !editContent.trim()}>
                {isUpdating ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                Guardar Cambios
             </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
