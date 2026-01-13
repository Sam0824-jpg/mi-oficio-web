"use client";

import { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Calendar, Clock, User, ArrowLeft, Loader2, ChevronLeft, ChevronRight, Briefcase, Bell } from "lucide-react";
import Link from "next/link";
import { format, startOfWeek, addDays, isSameDay, startOfMonth, endOfMonth, eachDayOfInterval, addMonths, isSameMonth } from "date-fns";
import { es } from "date-fns/locale";
import { NotificationPreferencesDialog } from "@/components/NotificationPreferencesDialog";

interface ScheduledService {
    id: number;
    description: string;
    scheduledDate: string;
    status: string;
    client: { name: string; email: string };
    oficio: { titulo: string };
    notificationPreferences?: string | null;
}

export default function AgendaPage() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const oficioId = searchParams.get('oficioId');
    
    const dateParam = searchParams.get('date');
    const [services, setServices] = useState<ScheduledService[]>([]);
    const [loading, setLoading] = useState(true);
    const [selectedDate, setSelectedDate] = useState(dateParam ? new Date(dateParam) : new Date());

    const [viewMode, setViewMode] = useState<'DAY' | 'MONTH'>('DAY');

    const { data: session, status } = useSession();

    // Notification Dialog State
    const [notificationServiceId, setNotificationServiceId] = useState<number | null>(null);
    const [isNotificationOpen, setIsNotificationOpen] = useState(false);
    const [updating, setUpdating] = useState<number | null>(null);

    const handleUpdateNotifications = async (preferences: string) => {
        if (!notificationServiceId) return;
        setUpdating(notificationServiceId);
        try {
            // Re-fetch current service to get its schedule date if needed, or just send what we have
            const service = services.find(s => s.id === notificationServiceId);
            if (!service) return;

            const res = await fetch(`/api/requests/${notificationServiceId}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ 
                    status: 'SCHEDULED', // Maintain status
                    scheduledDate: service.scheduledDate,
                    notificationPreferences: preferences 
                })
            });

            if (res.ok) {
                 setIsNotificationOpen(false);
                 setNotificationServiceId(null);
                 // Optional: Show success toast or feedback
            }
        } catch (error) {
            console.error("Error updating notifications:", error);
        } finally {
            setUpdating(null);
        }
    };

    useEffect(() => {
        if (status === "unauthenticated") {
            router.push('/login');
            return;
        }

        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const userRole = (session?.user as any)?.role;

        if (status === "authenticated" && userRole) {
            const fetchAgenda = async () => {
                try {
                    setLoading(true);
                    
                    let combinedServices: any[] = [];

                    // 1. Fetch "Sent Requests" (Personal/Client side) - ONLY if Global/Unified view (no oficioId)
                    if (!oficioId) {
                        const queryParamsUser = new URLSearchParams({ role: 'user' });
                        const resUser = await fetch(`/api/requests?${queryParamsUser.toString()}`);
                        if (resUser.ok) {
                            const dataUser = await resUser.json();
                            combinedServices = [...combinedServices, ...dataUser];
                        }
                    }

                    // 2. Fetch "Received Requests" (Owner/Provider side) - ONLY if OWNER
                    if (userRole === 'OWNER') {
                         const queryParamsOwner = new URLSearchParams({ role: 'owner' });
                         if (oficioId) queryParamsOwner.append('oficioId', oficioId);
                         
                         const resOwner = await fetch(`/api/requests?${queryParamsOwner.toString()}`);
                         if (resOwner.ok) {
                             const dataOwner = await resOwner.json();
                             // Remove duplicates if any (unlikely unless self-hiring, but good practice)
                             const existingIds = new Set(combinedServices.map(s => s.id));
                             const uniqueOwnerData = dataOwner.filter((s: any) => !existingIds.has(s.id));
                             combinedServices = [...combinedServices, ...uniqueOwnerData];
                         }
                    }
                    
                    // Filter for only scheduled items
                    // eslint-disable-next-line @typescript-eslint/no-explicit-any
                    setServices(combinedServices.filter((s: any) => s.scheduledDate && s.status === 'SCHEDULED')); 

                } catch (error) {
                    console.error("Error loading agenda:", error);
                } finally {
                    setLoading(false);
                }
            };
            fetchAgenda();
        }
    }, [status, router, session, oficioId]);

    // ... (view logic remains same up to rendering)

    // Helper to determine view context
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const getServiceContext = (service: any) => {
        const myUserId = parseInt((session?.user as any)?.id || "0");
        const isClient = service.clientId === myUserId; // I am the client
        // If I am NOT the client, I must be the provider (owner)

        return {
            isClient,
            title: isClient ? service.oficio.titulo : service.client.name,
            subtitle: isClient ? service.oficio.titulo : service.client.email, // Or description?
            icon: isClient ? Briefcase : User
        };
    };

    // Timeline / Month Carousel View
    const renderWeekView = () => {
        const monthStart = startOfMonth(selectedDate);
        const monthEnd = endOfMonth(selectedDate);
        const daysInMonth = eachDayOfInterval({ start: monthStart, end: monthEnd });

        const handlePrevMonth = () => setSelectedDate(addMonths(selectedDate, -1));
        const handleNextMonth = () => setSelectedDate(addMonths(selectedDate, 1));
        const handleToday = () => {
            const today = new Date();
            setSelectedDate(today);
            setViewMode('DAY');
        };

        return (
            <div className="space-y-8">
                {/* Visual Header for Calendar */}
                <div className="flex flex-col md:flex-row justify-between items-center gap-4">
                     <div>
                        <h2 className="text-2xl font-bold capitalize flex items-center gap-2 text-foreground">
                            {format(selectedDate, 'MMMM yyyy', { locale: es })}
                        </h2>
                        <p className="text-sm text-muted-foreground hidden md:block">
                            Selecciona un día para ver tus servicios
                        </p>
                     </div>
                     
                     <div className="flex items-center gap-2 bg-card border shadow-sm p-1.5 rounded-xl">
                        <Button variant="ghost" size="icon" className="h-9 w-9 hover:bg-secondary rounded-lg" onClick={handlePrevMonth}>
                            <ChevronLeft className="h-5 w-5" />
                        </Button>
                        <Button variant="ghost" size="sm" className="h-9 text-xs font-semibold px-4 hover:bg-secondary rounded-lg uppercase tracking-wide" onClick={handleToday}>
                            MES
                        </Button>
                        <Button variant="ghost" size="icon" className="h-9 w-9 hover:bg-secondary rounded-lg" onClick={handleNextMonth}>
                            <ChevronRight className="h-5 w-5" />
                        </Button>
                     </div>
                </div>

                {/* Days Strip (Month Carousel) */}
                <div className="flex w-full overflow-x-auto py-4 gap-2 md:gap-4 snap-x scrollbar-hide">
                    {daysInMonth.map((day, idx) => {
                        const dayServices = services.filter(s => isSameDay(new Date(s.scheduledDate), day));
                        const isSelected = isSameDay(day, selectedDate) && viewMode === 'DAY';
                        const isToday = isSameDay(day, new Date());
                        const hasEvents = dayServices.length > 0;

                        return (
                            <div 
                                key={idx} 
                                onClick={() => {
                                    setSelectedDate(day);
                                    setViewMode('DAY');
                                }}
                                className={`
                                    min-w-[45px] md:min-w-[55px] flex-1 snap-center shrink-0
                                    group flex flex-col items-center justify-center py-8 md:py-10 rounded-full cursor-pointer transition-all duration-300 relative overflow-hidden
                                    ${isSelected ? 'bg-primary text-primary-foreground shadow-xl scale-110 z-10' : 'bg-card border shadow-sm hover:border-primary/50 hover:bg-accent hover:-translate-y-1'}
                                    ${isToday && !isSelected ? 'ring-2 ring-primary/20 bg-primary/5' : ''}
                                `}
                            >
                                <span className={`text-[10px] uppercase font-bold tracking-widest mb-1.5 ${isSelected ? 'text-primary-foreground/90' : 'text-muted-foreground'}`}>
                                    {format(day, 'EEE', { locale: es }).slice(0, 3)}
                                </span>
                                <span className={`text-xl md:text-2xl font-black ${isSelected ? 'text-primary-foreground' : 'text-foreground'}`}>
                                    {format(day, 'd')}
                                </span>
                                
                                {/* Event Indicator Dots */}
                                <div className="flex gap-1 mt-3 h-1.5">
                                    {hasEvents && (
                                        <div className={`h-1.5 w-1.5 rounded-full ${isSelected ? 'bg-white' : 'bg-primary'}`} />
                                    )}
                                    {dayServices.length > 1 && (
                                        <div className={`h-1.5 w-1.5 rounded-full ${isSelected ? 'bg-white/60' : 'bg-primary/40'}`} />
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>
        );
    };

    const displayedServices = services
        .filter(s => {
            if (viewMode === 'MONTH') {
                return isSameMonth(new Date(s.scheduledDate), selectedDate);
            }
            return isSameDay(new Date(s.scheduledDate), selectedDate);
        })
        .sort((a, b) => new Date(a.scheduledDate).getTime() - new Date(b.scheduledDate).getTime());

    if (loading) return <div className="flex justify-center items-center h-screen bg-background"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const userRole = (session?.user as any)?.role;

    return (
        <div className="min-h-screen bg-secondary/5 pb-20">
            {/* Header Background */}
            <div className="bg-background border-b px-4 pt-8 pb-12 md:px-8 md:pt-10 md:pb-16 shadow-sm relative overflow-hidden">
                <div className="absolute top-0 right-0 w-64 h-64 bg-primary/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2 pointer-events-none" />
                
                <div className="container mx-auto max-w-6xl relative z-10">
                    <div className="flex items-center gap-4 mb-2">
                        <Button variant="outline" size="icon" className="h-10 w-10 rounded-full bg-background/50 backdrop-blur border-border hover:bg-secondary" asChild>
                            <Link href="/profile"><ArrowLeft className="h-5 w-5" /></Link>
                        </Button>
                        <div>
                             <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-foreground">
                                Agenda
                             </h1>
                             <p className="text-muted-foreground text-sm md:text-base font-medium">
                                Gestiona tu tiempo profesional
                             </p>
                        </div>
                    </div>
                </div>
            </div>

            <div className="container mx-auto p-4 md:p-8 max-w-6xl space-y-8">
                <div className="grid lg:grid-cols-12 gap-8">
                    
                    {/* LEFT COLUMN: Calendar (Week View) */}
                    <div className="lg:col-span-8 space-y-8 min-w-0">
                         {renderWeekView()}

                         {/* Quick Stats or Tips Area (Optional) */}
                         <div className="grid grid-cols-2 gap-4">
                            <Card 
                                onClick={() => {
                                    setSelectedDate(new Date());
                                    setViewMode('DAY');
                                }}
                                className="bg-gradient-to-br from-primary/5 to-primary/10 border-none shadow-sm hover:shadow-md transition-all cursor-pointer hover:ring-2 hover:ring-primary/20"
                            >
                                <CardContent className="p-6 flex flex-col items-center text-center justify-center h-full">
                                    <span className="text-3xl font-black text-primary">{services.filter(s => isSameDay(new Date(s.scheduledDate), new Date())).length}</span>
                                    <span className="text-xs text-muted-foreground font-bold uppercase tracking-wider mt-2">Citas Hoy</span>
                                </CardContent>
                            </Card>
                            <Card 
                                onClick={() => setViewMode('MONTH')}
                                className={`bg-gradient-to-br from-orange-500/5 to-orange-500/10 border-none shadow-sm hover:shadow-md transition-all cursor-pointer ${
                                    viewMode === 'MONTH' ? 'ring-2 ring-orange-500 ring-offset-2' : 'hover:ring-2 hover:ring-orange-500/20'
                                }`}
                            >
                                <CardContent className="p-6 flex flex-col items-center text-center justify-center h-full">
                                    <span className="text-3xl font-black text-orange-600">
                                        {services.filter(s => isSameMonth(new Date(s.scheduledDate), selectedDate)).length}
                                    </span>
                                    <span className="text-xs text-muted-foreground font-bold uppercase tracking-wider mt-2">Total Mes</span>
                                </CardContent>
                            </Card>
                         </div>
                    </div>

                    {/* RIGHT COLUMN: Daily Timeline */}
                    <div className="lg:col-span-4">
                        <Card className="h-full border-none shadow-lg bg-background/80 backdrop-blur rounded-3xl overflow-hidden sticky top-6">
                            <CardHeader className="bg-secondary/20 pb-4 border-b">
                                <div className="flex justify-between items-center">
                                    <div>
                                        <CardTitle className="text-base font-bold text-primary uppercase tracking-wide">
                                            {viewMode === 'MONTH' ? (
                                                `Mes de ${format(selectedDate, 'MMMM', { locale: es })}`
                                            ) : (
                                                isSameDay(selectedDate, new Date()) ? 'Hoy' : format(selectedDate, 'EEEE', { locale: es })
                                            )}
                                        </CardTitle>
                                        <CardDescription className="text-xs font-medium text-foreground/80 mt-1">
                                            {viewMode === 'MONTH' ? 'Resumen de Servicios' : format(selectedDate, 'd MMMM yyyy', { locale: es })}
                                        </CardDescription>
                                    </div>
                                    <div className="text-xs font-bold bg-primary/10 text-primary px-3 py-1 rounded-full">
                                        {displayedServices.length} Citas
                                    </div>
                                </div>
                            </CardHeader>
                            <CardContent className="p-0 overflow-y-auto max-h-[600px] scrollbar-hide">
                                {displayedServices.length === 0 ? (
                                    <div className="flex flex-col items-center justify-center py-16 text-center px-6">
                                        <div className="h-24 w-24 bg-muted/30 rounded-full flex items-center justify-center mb-4">
                                            <Calendar className="h-10 w-10 text-muted-foreground/40" />
                                        </div>
                                        <p className="font-medium text-foreground">Sin actividades</p>
                                        <p className="text-sm text-muted-foreground mt-1 max-w-[200px]">
                                            {viewMode === 'MONTH' 
                                                ? 'No tienes servicios programados para este mes.'
                                                : 'No tienes servicios programados para este día.'}
                                        </p>
                                    </div>
                                ) : (
                                    <div className="relative p-6 space-y-8">
                                        {/* Vertical Line */}
                                        <div className="absolute left-[2.25rem] top-6 bottom-6 w-px bg-border/60" />

                                        {displayedServices.map((service, idx) => (
                                            <div key={service.id} className="relative pl-10 group">
                                                {(() => {
                                                    const { isClient, title } = getServiceContext(service);
                                                    return (
                                                        <>
                                                        {/* Timestamp Bubble */}
                                                        <div className="absolute left-0 top-0 h-16 flex flex-col items-center">
                                                             <div className="z-10 bg-primary text-primary-foreground text-[10px] font-bold px-1.5 py-0.5 rounded shadow-sm mb-1">
                                                                {/* Force Local Time Display */}
                                                                {format(new Date(service.scheduledDate.endsWith('Z') ? service.scheduledDate.slice(0, -1) : service.scheduledDate), 'hh:mm a')}
                                                             </div>
                                                             {viewMode === 'MONTH' && (
                                                                 <div className="z-10 text-[9px] text-muted-foreground font-bold mb-1">
                                                                     {format(new Date(service.scheduledDate), 'dd/MM')}
                                                                 </div>
                                                             )}
                                                             <div className="w-2.5 h-2.5 rounded-full border-2 border-primary bg-background z-10 group-hover:bg-primary transition-colors" />
                                                        </div>

                                                        {/* Card */}
                                                        <div className="bg-card border rounded-2xl p-4 shadow-sm hover:shadow-md transition-all hover:border-primary/30 group-hover:-translate-y-0.5">
                                                            <div className="flex justify-between items-start mb-2">
                                                                <div className="flex flex-col">
                                                                    {/* Show Date in Title if Month View */}
                                                                    {viewMode === 'MONTH' && (
                                                                        <span className="text-[10px] font-bold text-primary mb-0.5 uppercase">
                                                                            {format(new Date(service.scheduledDate), 'EEEE d', { locale: es })}
                                                                        </span>
                                                                    )}
                                                                    <h4 className="font-bold text-sm text-foreground line-clamp-1">
                                                                        {title}
                                                                    </h4>
                                                                </div>
                                                                <div className="flex items-center gap-1.5">
                                                                    {userRole === 'OWNER' && (
                                                                        <Button 
                                                                            variant="ghost" 
                                                                            size="icon" 
                                                                            className="h-6 w-6 rounded-full hover:bg-secondary text-muted-foreground hover:text-primary"
                                                                            onClick={(e) => {
                                                                                e.stopPropagation();
                                                                                setNotificationServiceId(service.id);
                                                                                setIsNotificationOpen(true);
                                                                            }}
                                                                        >
                                                                            <Bell className="h-3.5 w-3.5" />
                                                                        </Button>
                                                                    )}
                                                                    <span className="text-[10px] font-bold bg-green-100 text-green-700 px-2 py-0.5 rounded-full border border-green-200">
                                                                        CONFIRMADO
                                                                    </span>
                                                                </div>
                                                            </div>
                                                            
                                                            <div className="space-y-2">

                                                                <div className="flex items-start gap-2 text-xs text-secondary-foreground italic">
                                                                    <Clock className="h-3.5 w-3.5 shrink-0 text-primary mt-0.5" />
                                                                    <span className="line-clamp-2">"{service.description}"</span>
                                                                </div>
                                                            </div>
                                                        </div>
                                                        </>
                                                    );
                                                })()}
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </CardContent>
                        </Card>
                    </div>
                </div>
            </div>

            <NotificationPreferencesDialog 
                open={isNotificationOpen} 
                onOpenChange={setIsNotificationOpen}
                onConfirm={handleUpdateNotifications}
                isLoading={!!updating}
                initialPreferences={services.find(s => s.id === notificationServiceId)?.notificationPreferences}
            />
        </div>
    );
}

