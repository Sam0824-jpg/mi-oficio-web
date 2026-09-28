"use client";

import { NotificationPreferencesDialog } from "@/components/NotificationPreferencesDialog";
import { useAgenda } from "@/hooks/useAgenda";
import { AgendaCalendar } from "@/components/agenda/AgendaCalendar";
import { AgendaHeader, AgendaLoading, AgendaError } from "@/components/agenda/AgendaChrome";
import { AgendaTimeline } from "@/components/agenda/AgendaTimeline";

export default function AgendaPage() {
  const {
    loading,
    error,
    services,
    selectedDate,
    setSelectedDate,
    viewMode,
    setViewMode,
    displayedServices,
    myUserId,
    notificationServiceId,
    isNotificationOpen,
    setIsNotificationOpen,
    updating,
    handleUpdateNotifications,
    handleComplete,
  } = useAgenda();

  if (loading) return <AgendaLoading />;
  if (error) return <AgendaError onRetry={() => window.location.reload()} />;

  return (
    <div className="min-h-screen bg-secondary/5 pb-20">
      <AgendaHeader />

      <div className="container mx-auto p-4 md:p-8 max-w-6xl space-y-8">
        <div className="grid lg:grid-cols-12 gap-8">
          <AgendaCalendar
            services={services}
            selectedDate={selectedDate}
            viewMode={viewMode}
            onSelectDate={(date, view) => {
              setSelectedDate(date);
              if (view) setViewMode(view);
            }}
            onViewMonth={() => setViewMode("MONTH")}
          />
          <AgendaTimeline
            selectedDate={selectedDate}
            viewMode={viewMode}
            displayedServices={displayedServices}
            myUserId={myUserId}
            updatingId={updating}
            onComplete={handleComplete}
          />
        </div>
      </div>

      <NotificationPreferencesDialog
        open={isNotificationOpen}
        onOpenChange={setIsNotificationOpen}
        onConfirm={handleUpdateNotifications}
        isLoading={!!updating}
        initialPreferences={services.find((s) => s.id === notificationServiceId)?.notificationPreferences}
      />
    </div>
  );
}
