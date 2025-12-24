"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Calendar, Clock, User, ArrowLeft, Loader2, ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { format, startOfWeek, addDays, isSameDay } from "date-fns";
import { es } from "date-fns/locale";

interface ScheduledService {
    id: number;
    description: string;
    scheduledDate: string;
    status: string;
    client: { name: string; email: string };
    oficio: { titulo: string };
}

export default function AgendaPage() {
    const router = useRouter();
    const [services, setServices] = useState<ScheduledService[]>([]);
    const [loading, setLoading] = useState(true);
    const [selectedDate, setSelectedDate] = useState(new Date());

    const { data: session, status } = useSession();

    useEffect(() => {
        if (status === "unauthenticated") {
            router.push('/login');
            return;
        }

        if (status === "authenticated") {
            const fetchAgenda = async () => {
                try {
                    // Fetch scheduled services (API uses session cookies)
                    const res = await fetch('/api/requests?role=owner&status=SCHEDULED');
                    if (res.ok) {
                        const data = await res.json();
                        setServices(data.filter((s: any) => s.scheduledDate)); 
                    }
                } catch (error) {
                    console.error("Error loading agenda:", error);
                } finally {
                    setLoading(false);
                }
            };
            fetchAgenda();
        }
    }, [status, router]);

    // Timeline / Modern Week View
    const renderWeekView = () => {
        const startDate = startOfWeek(selectedDate, { weekStartsOn: 1 }); // Monday start
        const weekDays = [];

        for (let i = 0; i < 7; i++) {
            weekDays.push(addDays(startDate, i));
        }

        return (
            <div className="space-y-6">
                {/* Visual Header for Calendar */}
                <div className="flex justify-between items-center bg-card p-4 rounded-2xl border shadow-sm">
                     <h2 className="text-xl font-bold capitalize flex items-center gap-2">
                        <Calendar className="h-5 w-5 text-primary" />
                        {format(selectedDate, 'MMMM yyyy', { locale: es })}
                     </h2>
                     <div className="flex items-center gap-1 bg-secondary/50 p-1 rounded-lg">
                        <Button variant="ghost" size="icon" className="h-8 w-8 hover:bg-background" onClick={() => setSelectedDate(addDays(selectedDate, -7))}>
                            <ChevronLeft className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="sm" className="h-8 text-xs font-medium px-3 hover:bg-background" onClick={() => setSelectedDate(new Date())}>
                            Hoy
                        </Button>
                        <Button variant="ghost" size="icon" className="h-8 w-8 hover:bg-background" onClick={() => setSelectedDate(addDays(selectedDate, 7))}>
                            <ChevronRight className="h-4 w-4" />
                        </Button>
                     </div>
                </div>

                {/* Days Strip */}
                <div className="grid grid-cols-7 gap-2 md:gap-4">
                    {weekDays.map((day, idx) => {
                        const dayServices = services.filter(s => isSameDay(new Date(s.scheduledDate), day));
                        const isSelected = isSameDay(day, selectedDate);
                        const isToday = isSameDay(day, new Date());
                        const hasEvents = dayServices.length > 0;

                        return (
                            <div 
                                key={idx} 
                                onClick={() => setSelectedDate(day)}
                                className={`
                                    group flex flex-col items-center justify-center py-4 rounded-2xl cursor-pointer transition-all duration-300 relative overflow-hidden
                                    ${isSelected ? 'bg-primary text-primary-foreground shadow-lg scale-105 ring-2 ring-primary ring-offset-2' : 'bg-card border hover:border-primary/50 hover:bg-accent'}
                                    ${isToday && !isSelected ? 'border-primary/50 bg-primary/5' : ''}
                                `}
                            >
                                <span className={`text-[10px] uppercase font-bold tracking-wider mb-1 ${isSelected ? 'text-primary-foreground/80' : 'text-muted-foreground'}`}>
                                    {format(day, 'EEE', { locale: es })}
                                </span>
                                <span className={`text-xl font-bold ${isSelected ? 'text-primary-foreground' : 'text-foreground'}`}>
                                    {format(day, 'd')}
                                </span>
                                
                                {/* Event Indicator Dots */}
                                <div className="flex gap-1 mt-2 h-1.5">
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

    const selectedDayServices = services
        .filter(s => isSameDay(new Date(s.scheduledDate), selectedDate))
        .sort((a, b) => new Date(a.scheduledDate).getTime() - new Date(b.scheduledDate).getTime());

    if (loading) return <div className="flex justify-center items-center h-screen bg-background"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;

    return (
        <div className="min-h-screen bg-secondary/5 pb-20">
            {/* Header Background */}
            <div className="bg-background border-b px-4 py-6 md:px-8 md:py-8 shadow-sm relative">
                <div className="container mx-auto max-w-6xl">
                    <div className="flex items-center gap-4 mb-2">
                        <Button variant="ghost" size="icon" className="rounded-full hover:bg-secondary" asChild>
                            <Link href="/profile"><ArrowLeft className="h-6 w-6" /></Link>
                        </Button>
                        <div>
                             <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-foreground">
                                Agenda Profesional
                             </h1>
                             <p className="text-muted-foreground text-sm md:text-base">
                                Administra tus citas y organiza tu tiempo
                             </p>
                        </div>
                    </div>
                </div>
            </div>

            <div className="container mx-auto p-4 md:p-8 max-w-6xl space-y-8 -mt-6">
                <div className="grid lg:grid-cols-12 gap-6 md:gap-8">
                    
                    {/* LEFT COLUMN: Calendar (Week View) */}
                    <div className="lg:col-span-8 space-y-6">
                         {renderWeekView()}

                         {/* Quick Stats or Tips Area (Optional) */}
                         <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                            <Card className="bg-primary/5 border-primary/10 shadow-none">
                                <CardContent className="p-4 flex flex-col items-center text-center justify-center h-full">
                                    <span className="text-2xl font-bold text-primary">{services.filter(s => isSameDay(new Date(s.scheduledDate), new Date())).length}</span>
                                    <span className="text-xs text-muted-foreground font-medium uppercase mt-1">Citas Hoy</span>
                                </CardContent>
                            </Card>
                            <Card className="bg-orange-500/5 border-orange-500/10 shadow-none">
                                <CardContent className="p-4 flex flex-col items-center text-center justify-center h-full">
                                    <span className="text-2xl font-bold text-orange-600">{services.length}</span>
                                    <span className="text-xs text-muted-foreground font-medium uppercase mt-1">Total Mes</span>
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
                                            {isSameDay(selectedDate, new Date()) ? 'Hoy' : format(selectedDate, 'EEEE', { locale: es })}
                                        </CardTitle>
                                        <CardDescription className="text-xs font-medium text-foreground/80 mt-1">
                                            {format(selectedDate, 'd MMMM yyyy', { locale: es })}
                                        </CardDescription>
                                    </div>
                                    <div className="text-xs font-bold bg-primary/10 text-primary px-3 py-1 rounded-full">
                                        {selectedDayServices.length} Citas
                                    </div>
                                </div>
                            </CardHeader>
                            <CardContent className="p-0 overflow-y-auto max-h-[600px] scrollbar-hide">
                                {selectedDayServices.length === 0 ? (
                                    <div className="flex flex-col items-center justify-center py-16 text-center px-6">
                                        <div className="h-24 w-24 bg-muted/30 rounded-full flex items-center justify-center mb-4">
                                            <Calendar className="h-10 w-10 text-muted-foreground/40" />
                                        </div>
                                        <p className="font-medium text-foreground">Sin actividades</p>
                                        <p className="text-sm text-muted-foreground mt-1 max-w-[200px]">
                                            No tienes servicios programados para este día.
                                        </p>
                                    </div>
                                ) : (
                                    <div className="relative p-6 space-y-8">
                                        {/* Vertical Line */}
                                        <div className="absolute left-[2.25rem] top-6 bottom-6 w-px bg-border/60" />

                                        {selectedDayServices.map((service, idx) => (
                                            <div key={service.id} className="relative pl-10 group">
                                                {/* Timestamp Bubble */}
                                                <div className="absolute left-0 top-0 h-16 flex flex-col items-center">
                                                     <div className="z-10 bg-primary text-primary-foreground text-[10px] font-bold px-1.5 py-0.5 rounded shadow-sm mb-1">
                                                        {format(new Date(service.scheduledDate), 'HH:mm')}
                                                     </div>
                                                     <div className="w-2.5 h-2.5 rounded-full border-2 border-primary bg-background z-10 group-hover:bg-primary transition-colors" />
                                                </div>

                                                {/* Card */}
                                                <div className="bg-card border rounded-2xl p-4 shadow-sm hover:shadow-md transition-all hover:border-primary/30 group-hover:-translate-y-0.5">
                                                    <div className="flex justify-between items-start mb-2">
                                                        <h4 className="font-bold text-sm text-foreground line-clamp-1">
                                                            {service.client.name}
                                                        </h4>
                                                        <span className="text-[10px] font-bold bg-green-100 text-green-700 px-2 py-0.5 rounded-full border border-green-200">
                                                            CONFIRMADO
                                                        </span>
                                                    </div>
                                                    
                                                    <div className="space-y-2">
                                                        <div className="flex items-start gap-2 text-xs text-muted-foreground bg-secondary/30 p-2 rounded-lg">
                                                            <User className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                                                            <span className="truncate">{service.client.email}</span>
                                                        </div>
                                                        <div className="flex items-start gap-2 text-xs text-secondary-foreground italic">
                                                            <Clock className="h-3.5 w-3.5 shrink-0 text-primary mt-0.5" />
                                                            <span className="line-clamp-2">"{service.description}"</span>
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </CardContent>
                        </Card>
                    </div>
                </div>
            </div>
        </div>
    );
}
