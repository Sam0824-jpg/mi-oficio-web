"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Calendar, Clock, User, ArrowLeft, Loader2 } from "lucide-react";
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

    useEffect(() => {
        const fetchAgenda = async () => {
            const token = localStorage.getItem('token');
            if (!token) {
                 // For safety if token is missing, though middleware usually handles
                 router.push('/login');
                 return;
            }

            try {
                // Fetch scheduled services
                const res = await fetch('/api/requests?role=owner&status=SCHEDULED', {
                    headers: { 'Authorization': `Bearer ${token}` }
                });
                if (res.ok) {
                    const data = await res.json();
                    setServices(data.filter((s: any) => s.scheduledDate)); // Ensure date exists
                }
            } catch (error) {
                console.error("Error loading agenda:", error);
            } finally {
                setLoading(false);
            }
        };

        fetchAgenda();
    }, [router]);

    // Simple Weekly Calendar View
    const renderWeekView = () => {
        const startDate = startOfWeek(selectedDate, { weekStartsOn: 1 }); // Monday start
        const weekDays = [];

        for (let i = 0; i < 7; i++) {
            weekDays.push(addDays(startDate, i));
        }

        return (
            <div className="space-y-4">
                <div className="flex justify-between items-center mb-4">
                     <h2 className="text-lg font-bold capitalize">
                        {format(selectedDate, 'MMMM yyyy', { locale: es })}
                     </h2>
                     <div className="flex gap-2">
                        <Button variant="outline" size="sm" onClick={() => setSelectedDate(addDays(selectedDate, -7))}>Anterior</Button>
                        <Button variant="outline" size="sm" onClick={() => setSelectedDate(new Date())}>Hoy</Button>
                        <Button variant="outline" size="sm" onClick={() => setSelectedDate(addDays(selectedDate, 7))}>Siguiente</Button>
                     </div>
                </div>

                <div className="grid grid-cols-7 gap-2 text-center text-sm mb-2">
                     {["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"].map(d => <div key={d} className="font-semibold text-muted-foreground">{d}</div>)}
                </div>
                
                <div className="grid grid-cols-7 gap-2">
                    {weekDays.map((day, idx) => {
                        const dayServices = services.filter(s => isSameDay(new Date(s.scheduledDate), day));
                        const isSelected = isSameDay(day, selectedDate);
                        const isToday = isSameDay(day, new Date());

                        return (
                            <div 
                                key={idx} 
                                onClick={() => setSelectedDate(day)}
                                className={`
                                    min-h-[100px] border rounded-lg p-2 cursor-pointer transition-colors flex flex-col gap-1
                                    ${isSelected ? 'border-primary bg-primary/5' : 'hover:bg-accent/50'}
                                    ${isToday ? 'bg-accent/30' : ''}
                                `}
                            >
                                <div className={`text-right text-xs mb-1 ${isToday ? 'font-bold text-primary' : ''}`}>
                                    {format(day, 'd')}
                                </div>
                                
                                {dayServices.map(service => (
                                    <div key={service.id} className="text-[10px] bg-primary text-primary-foreground p-1 rounded truncate">
                                        {format(new Date(service.scheduledDate), 'HH:mm')} - {service.client.name.split(' ')[0]}
                                    </div>
                                ))}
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

    if (loading) return <div className="flex justify-center items-center h-screen"><Loader2 className="animate-spin" /></div>;

    return (
        <div className="container mx-auto p-4 md:p-8 max-w-5xl space-y-8">
            <div className="flex items-center gap-4">
                <Button variant="ghost" size="icon" asChild>
                    <Link href="/profile"><ArrowLeft className="h-5 w-5" /></Link>
                </Button>
                <div>
                     <h1 className="text-3xl font-bold flex items-center gap-2">
                        <Calendar className="h-8 w-8" /> Agenda de Servicios
                     </h1>
                     <p className="text-muted-foreground">Gestiona tus citas y servicios programados</p>
                </div>
            </div>

            <div className="grid md:grid-cols-3 gap-8">
                {/* CALENDAR SECTION */}
                <div className="md:col-span-2">
                    <Card>
                        <CardContent className="p-6">
                            {renderWeekView()}
                        </CardContent>
                    </Card>
                </div>

                {/* DAILY DETAILS SECTION */}
                <div>
                    <Card className="h-full">
                        <CardHeader>
                            <CardTitle className="text-lg capitalize">
                                {format(selectedDate, 'EEEE, d MMMM', { locale: es })}
                            </CardTitle>
                            <CardDescription>
                                {selectedDayServices.length} servicios programados
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            {selectedDayServices.length === 0 ? (
                                <p className="text-sm text-muted-foreground text-center py-8">
                                    No hay servicios para este día.
                                </p>
                            ) : (
                                selectedDayServices.map(service => (
                                    <div key={service.id} className="p-3 border rounded-xl space-y-2 bg-secondary/5">
                                        <div className="flex justify-between items-start">
                                            <div className="font-semibold text-sm flex items-center gap-2">
                                                <Clock className="h-4 w-4 text-primary" />
                                                {format(new Date(service.scheduledDate), 'HH:mm')}
                                            </div>
                                            <div className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full border border-green-200">
                                                Confirmado
                                            </div>
                                        </div>
                                        <div className="text-sm">
                                            <div className="flex items-center gap-2 text-muted-foreground mb-1">
                                                <User className="h-3 w-3" /> {service.client.name}
                                            </div>
                                            <p className="text-xs italic border-t pt-2 mt-2">
                                                "{service.description}"
                                            </p>
                                        </div>
                                    </div>
                                ))
                            )}
                        </CardContent>
                    </Card>
                </div>
            </div>
        </div>
    );
}
