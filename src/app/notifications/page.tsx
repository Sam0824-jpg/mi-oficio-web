"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { Bell, Loader2, Check, Trash2, Mail, MailOpen, ExternalLink } from "lucide-react";
import { Card } from "@/components/ui/card";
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
import { useSearchParams, useRouter } from "next/navigation";
import { DemandNotificationCard } from "@/components/DemandNotificationCard";
import { DemandResponsesModal } from "@/components/DemandResponsesModal";

interface Notification {
  id: number;
  title: string;
  message: string;
  type: string;
  link: string | null;
  read: boolean;
  createdAt: string;
}

export default function NotificationsPage() {
  const { data: session } = useSession();
  const searchParams = useSearchParams();
  const router = useRouter();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  // Persiste el filtro en la URL (?filter=unread) para que survive el botón Atrás
  const filterParam = searchParams.get('filter') as 'all' | 'unread' | null;
  const [filter, setFilterState] = useState<'all' | 'unread'>(filterParam === 'unread' ? 'unread' : 'all');
  const [selectedNotification, setSelectedNotification] = useState<Notification | null>(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [demandResponsesId, setDemandResponsesId] = useState<number | null>(null);
  const [showDemandResponsesModal, setShowDemandResponsesModal] = useState(false);

  // Función para cambiar el filtro y reflejarlo en la URL
  const setFilter = (f: 'all' | 'unread') => {
    setFilterState(f);
    const params = new URLSearchParams(searchParams.toString());
    if (f === 'unread') {
      params.set('filter', 'unread');
    } else {
      params.delete('filter');
    }
    router.replace(`/notifications?${params.toString()}`, { scroll: false });
  };

  // Auto-open demand responses modal if redirected from notification link
  const demandRequestIdParam = searchParams.get('demandRequestId');
  const oficioIdParam = searchParams.get('oficioId');

  const fetchNotifications = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams({
        unreadOnly: filter === 'unread' ? 'true' : 'false',
        limit: '50'
      });
      
      const res = await fetch(`/api/notifications?${params}`);
      const data = await res.json();
      
      if (res.ok) {
        setNotifications(data.notifications);
        setUnreadCount(data.unreadCount);
      }
    } catch (error) {
      console.error("Error fetching notifications:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (session) {
      fetchNotifications();
      
      // Poll for new notifications every 30 seconds
      const intervalId = setInterval(() => {
        fetchNotifications();
      }, 30000); // 30 seconds
      
      return () => clearInterval(intervalId); // Cleanup on unmount
    }
  }, [session, filter]);

  const markAsRead = async (notificationIds: number[], read: boolean = true) => {
    try {
      const res = await fetch('/api/notifications', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ notificationIds, read })
      });

      if (res.ok) {
        fetchNotifications();
      }
    } catch (error) {
      console.error("Error marking notification:", error);
    }
  };

  const markAllAsRead = async () => {
    try {
      const res = await fetch('/api/notifications', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ markAllAsRead: true })
      });

      if (res.ok) {
        fetchNotifications();
      }
    } catch (error) {
      console.error("Error marking all as read:", error);
    }
  };

  const deleteNotification = async (id: number) => {
    try {
      const res = await fetch(`/api/notifications?ids=${id}`, {
        method: 'DELETE'
      });

      if (res.ok) {
        fetchNotifications();
      }
    } catch (error) {
      console.error("Error deleting notification:", error);
    }
  };

  const openNotificationDetail = (notification: Notification) => {
    setSelectedNotification(notification);
    setShowDetailModal(true);
    // Mark as read when opening detail
    if (!notification.read) {
      markAsRead([notification.id]);
    }
  };

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'TRIAL_ENDING':
        return '⏰';
      case 'PAYMENT_SUCCESS':
        return '💳';
      case 'VERIFICATION_APPROVED':
        return '✅';
      case 'DEMAND_REQUEST':
        return '📣';
      case 'DEMAND_ACCEPTED':
        return '🎉';
      default:
        return '📬';
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Ahora mismo';
    if (diffMins < 60) return `Hace ${diffMins} min`;
    if (diffHours < 24) return `Hace ${diffHours}h`;
    if (diffDays < 7) return `Hace ${diffDays} días`;
    
    return date.toLocaleDateString('es-MX', { 
      day: 'numeric', 
      month: 'short', 
      year: date.getFullYear() !== now.getFullYear() ? 'numeric' : undefined 
    });
  };

  const getActionButtonText = (type: string) => {
    switch (type) {
      case 'NEW_MESSAGE':
        return 'Ver mensajes';
      case 'NEW_APPLICATION':
        return 'Ver solicitudes';
      case 'APPLICATION_STATUS':
        return 'Ver mis postulaciones';
      case 'NEW_JOB':
        return 'Ver empleos';
      case 'SERVICE_REQUEST':
        return 'Gestionar solicitudes';
      case 'REQUEST_REJECTED':
        return 'Buscar otros profesionales';
      case 'APPOINTMENT_REMINDER':
        return 'Ver mi agenda';
      case 'TRIAL_ENDING':
        return 'Gestionar mi plan';
      case 'PAYMENT_SUCCESS':
        return 'Ver mi suscripción';
      case 'VERIFICATION_APPROVED':
        return 'Ver mi perfil';
      case 'NEW_POST':
        return 'Ver publicación';
      case 'DEMAND_ACCEPTED':
        return 'Ver respuestas';
      default:
        return 'Ver detalles';
    }
  };

  // Extract demandRequestId from notification link
  const getDemandRequestId = (link: string | null): number | null => {
    if (!link) return null;
    try {
      const url = new URL(link, window.location.origin);
      const id = url.searchParams.get('demandRequestId');
      return id ? parseInt(id) : null;
    } catch { return null; }
  };

  const getDemandOficioId = (link: string | null): number | null => {
    if (!link) return null;
    try {
      const url = new URL(link, window.location.origin);
      const id = url.searchParams.get('oficioId');
      return id ? parseInt(id) : null;
    } catch { return null; }
  };

  if (!session) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Card className="p-8 text-center">
          <Bell className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
          <p className="text-muted-foreground">Inicia sesión para ver tus notificaciones</p>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background py-8 px-4">
      <div className="max-w-3xl mx-auto">
        {/* Header */}
        <div className="mb-6">
          <h1 className="text-3xl font-bold mb-2">Notificaciones</h1>
          <p className="text-muted-foreground">
            {unreadCount > 0 
              ? `Tienes ${unreadCount} notificación${unreadCount !== 1 ? 'es' : ''} sin leer`
              : 'No tienes notificaciones sin leer'
            }
          </p>
        </div>

        {/* Filter and Actions */}
        <div className="flex flex-wrap justify-between items-center gap-2 mb-4">
          <div className="flex gap-2">
            <Button
              variant={filter === 'all' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setFilter('all')}
            >
              Todas
            </Button>
            <Button
              variant={filter === 'unread' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setFilter('unread')}
            >
              Sin leer ({unreadCount})
            </Button>
          </div>

          {unreadCount > 0 && (
            <Button
              variant="ghost"
              size="sm"
              onClick={markAllAsRead}
              className="text-xs"
            >
              <Check className="h-4 w-4 sm:mr-2" />
              <span className="hidden sm:inline">Marcar todas como leídas</span>
              <span className="sm:hidden">Todas leídas</span>
            </Button>
          )}
        </div>

        {/* Notifications List */}
        {loading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : notifications.length === 0 ? (
          <Card className="p-12 text-center">
            <Bell className="h-16 w-16 mx-auto mb-4 text-muted-foreground" />
            <p className="text-lg text-muted-foreground">
              {filter === 'unread' 
                ? 'No tienes notificaciones sin leer'
                : 'No tienes notificaciones aún'
              }
            </p>
          </Card>
        ) : (
          <div className="space-y-3">
            {notifications.map((notification) => {
              // DEMAND_REQUEST: show inline card for business to respond
              if (notification.type === 'DEMAND_REQUEST') {
                const reqId = getDemandRequestId(notification.link);
                const ofId = getDemandOficioId(notification.link);
                if (reqId && ofId) {
                  return (
                    <div key={notification.id}>
                      <DemandNotificationCard
                        notificationId={notification.id}
                        demandRequestId={reqId}
                        oficioId={ofId}
                        description={notification.message}
                        scope="localidad"
                        locationLabel=""
                        onResponded={() => markAsRead([notification.id])}
                      />
                    </div>
                  );
                }
              }

              // DEMAND_ACCEPTED: client sees who accepted, click opens modal
              if (notification.type === 'DEMAND_ACCEPTED') {
                const reqId = getDemandRequestId(notification.link);
                return (
                  <Card
                    key={notification.id}
                    className={`p-4 transition-all hover:shadow-md cursor-pointer ${
                      !notification.read
                        ? 'bg-green-50/60 border-green-200 dark:bg-green-950/30 dark:border-green-500'
                        : ''
                    }`}
                    onClick={() => {
                      if (!notification.read) markAsRead([notification.id]);
                      if (reqId) {
                        setDemandResponsesId(reqId);
                        setShowDemandResponsesModal(true);
                      }
                    }}
                  >
                    <div className="flex items-start gap-4">
                      <div className="text-2xl flex-shrink-0 mt-1">🎉</div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2 mb-1">
                          <h3 className={`font-semibold ${!notification.read ? 'text-green-800 dark:text-green-400' : ''}`}>
                            {notification.title}
                          </h3>
                          <span className="text-xs text-muted-foreground whitespace-nowrap">
                            {formatDate(notification.createdAt)}
                          </span>
                        </div>
                        <p className="text-sm text-muted-foreground">{notification.message}</p>
                        <p className="text-xs text-primary mt-2 font-medium">Toca para ver quién respondió →</p>
                      </div>
                    </div>
                  </Card>
                );
              }

              // Default notification card
              return (
              <Card
                key={notification.id}
                className={`p-4 transition-all hover:shadow-md ${
                  !notification.read 
                    ? 'bg-blue-50/50 border-blue-200 dark:bg-blue-950/30 dark:border-blue-500' 
                    : ''
                }`}
              >
                <div className="flex items-start gap-4">
                  <div className="text-2xl flex-shrink-0 mt-1">
                    {getNotificationIcon(notification.type)}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2 mb-1">
                      <h3 className={`font-semibold ${!notification.read ? 'text-blue-900 dark:text-blue-400' : ''}`}>
                        {notification.title}
                      </h3>
                      <span className="text-xs text-muted-foreground whitespace-nowrap">
                        {formatDate(notification.createdAt)}
                      </span>
                    </div>

                    <p className="text-sm text-muted-foreground mb-3">
                      {notification.message}
                    </p>

                    <div className="flex flex-wrap items-center gap-2 mt-3">
                      <Button
                        variant="outline"
                        size="sm"
                        className="text-xs flex-shrink-0"
                        onClick={() => openNotificationDetail(notification)}
                      >
                        Ver detalles
                      </Button>

                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-xs flex-shrink-0"
                        onClick={() => markAsRead([notification.id], !notification.read)}
                      >
                        {notification.read ? (
                          <><Mail className="h-3 w-3 sm:mr-1" /> <span className="hidden sm:inline">Marcar sin leer</span></>
                        ) : (
                          <><MailOpen className="h-3 w-3 sm:mr-1" /> <span className="hidden sm:inline">Marcar como leída</span></>
                        )}
                      </Button>

                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-xs flex-shrink-0"
                        onClick={() => deleteNotification(notification.id)}
                      >
                        <Trash2 className="h-3 w-3 sm:mr-1" />
                        <span className="hidden sm:inline">Eliminar</span>
                      </Button>
                    </div>
                  </div>
                </div>
              </Card>
              );
            })}
          </div>
        )}
      </div>

      {/* Notification Detail Modal */}
      <Dialog open={showDetailModal} onOpenChange={setShowDetailModal}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <div className="flex items-center gap-3 mb-2">
              <span className="text-3xl">{selectedNotification && getNotificationIcon(selectedNotification.type)}</span>
              <div className="flex-1">
                <DialogTitle className="text-xl">{selectedNotification?.title}</DialogTitle>
                <DialogDescription className="text-xs text-muted-foreground mt-1">
                  {selectedNotification && formatDate(selectedNotification.createdAt)}
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          <div className="py-4">
            <div className="prose prose-sm dark:prose-invert max-w-none">
              <p className="text-base leading-relaxed whitespace-pre-wrap">
                {selectedNotification?.message}
              </p>
            </div>
          </div>

          <DialogFooter className="flex-col sm:flex-row gap-2">
            <Button
              variant="outline"
              onClick={() => setShowDetailModal(false)}
              className="w-full sm:w-auto"
            >
              Cerrar
            </Button>
            {selectedNotification?.link && (
              <Link href={selectedNotification.link} className="w-full sm:w-auto">
                <Button 
                  className="w-full gap-2"
                  onClick={() => setShowDetailModal(false)}
                >
                  {getActionButtonText(selectedNotification.type)}
                  <ExternalLink className="h-4 w-4" />
                </Button>
              </Link>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Demand Responses Modal (for client) */}
      <DemandResponsesModal
        open={showDemandResponsesModal}
        onClose={() => setShowDemandResponsesModal(false)}
        demandRequestId={demandResponsesId}
      />
    </div>
  );
}
