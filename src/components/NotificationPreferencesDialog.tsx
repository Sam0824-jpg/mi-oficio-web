"use client";

import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Bell, Clock } from "lucide-react";

interface NotificationPreferencesDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onConfirm: (preferences: any) => void;
    isLoading: boolean;
    initialPreferences?: string | null;
}

export function NotificationPreferencesDialog({ open, onOpenChange, onConfirm, isLoading, initialPreferences }: NotificationPreferencesDialogProps) {
    const [selectedOptions, setSelectedOptions] = useState<string[]>([]);
    const [customValue, setCustomValue] = useState("1");
    const [customUnit, setCustomUnit] = useState("hours");

    const options = [
        { id: "1_week", label: "1 semana antes" },
        { id: "1_month", label: "1 mes antes" },
        { id: "1_day", label: "1 día antes" },
        { id: "1_hour", label: "1 hora antes" },
        { id: "5_min", label: "5 minutos antes" },
    ];

    useEffect(() => {
        if (open) {
            if (initialPreferences) {
                try {
                    const parsed = JSON.parse(initialPreferences);
                    const savedOptions = parsed.options || [];
                    setSelectedOptions(savedOptions);
                    
                    if (parsed.custom) {
                        setCustomValue(parsed.custom.value.toString());
                        setCustomUnit(parsed.custom.unit);
                    } else if (!savedOptions.includes("custom")) {
                        // Reset defaults if custom not present
                        setCustomValue("1");
                        setCustomUnit("hours"); 
                    }
                } catch (e) {
                    console.error("Failed to parse preferences", e);
                    setSelectedOptions([]);
                }
            } else {
                setSelectedOptions([]);
                setCustomValue("1");
                setCustomUnit("hours");
            }
        }
    }, [open, initialPreferences]);


    const toggleOption = (id: string) => {
        if (id === "none") {
            setSelectedOptions(["none"]);
            return;
        }

        setSelectedOptions(prev => {
            if (prev.includes("none")) {
                return [id];
            }
            return prev.includes(id) 
                ? prev.filter(item => item !== id) 
                : [...prev, id];
        });
    };

    const handleConfirm = () => {
        const payload = {
            options: selectedOptions,
            custom: selectedOptions.includes("custom") ? { value: parseInt(customValue), unit: customUnit } : null
        };
        onConfirm(JSON.stringify(payload));
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-md rounded-3xl">
                <DialogHeader>
                    <DialogTitle className="text-center text-xl font-bold flex flex-col items-center gap-2">
                        <div className="h-12 w-12 bg-primary/10 rounded-full flex items-center justify-center text-primary mb-2">
                            <Bell className="h-6 w-6" />
                        </div>
                        Configurar Recordatorios
                    </DialogTitle>
                    <DialogDescription className="text-center">
                        Elige cuándo quieres que te avisemos antes de la cita.
                    </DialogDescription>
                </DialogHeader>

                <div className="grid gap-3 py-4">
                    {options.map((opt) => (
                        <div key={opt.id} className={`flex items-center space-x-3 p-3 rounded-xl border transition-all cursor-pointer hover:bg-accent/50 ${selectedOptions.includes(opt.id) ? 'border-primary bg-primary/5' : 'border-border'}`} onClick={() => toggleOption(opt.id)}>
                            <Checkbox 
                                id={opt.id} 
                                checked={selectedOptions.includes(opt.id)}
                                onCheckedChange={() => toggleOption(opt.id)}
                            />
                            <Label htmlFor={opt.id} className="cursor-pointer font-medium flex-1">{opt.label}</Label>
                        </div>
                    ))}

                    {/* Custom Option */}
                    <div className={`p-3 rounded-xl border transition-all ${selectedOptions.includes("custom") ? 'border-primary bg-primary/5' : 'border-border'}`}>
                        <div className="flex items-center space-x-3 cursor-pointer mb-2" onClick={() => toggleOption("custom")}>
                            <Checkbox 
                                id="custom" 
                                checked={selectedOptions.includes("custom")}
                                onCheckedChange={() => toggleOption("custom")}
                            />
                            <Label htmlFor="custom" className="cursor-pointer font-medium flex-1">Personalizada</Label>
                        </div>
                        
                        {selectedOptions.includes("custom") && (
                            <div className="pl-7 pt-2 flex items-center gap-2 animate-in slide-in-from-top-2">
                                <span className="text-sm text-muted-foreground whitespace-nowrap">Avisarme</span>
                                <Input 
                                    type="number" 
                                    min="1" 
                                    value={customValue} 
                                    onChange={(e) => setCustomValue(e.target.value)}
                                    className="h-8 w-16 text-center"
                                />
                                <Select value={customUnit} onValueChange={setCustomUnit}>
                                    <SelectTrigger className="h-8">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="days">Días</SelectItem>
                                        <SelectItem value="hours">Horas</SelectItem>
                                        <SelectItem value="minutes">Minutos</SelectItem>
                                    </SelectContent>
                                </Select>
                                <span className="text-sm text-muted-foreground">Antes</span>
                            </div>
                        )}
                    </div>

                    {/* None Option */}
                    <div className={`flex items-center space-x-3 p-3 rounded-xl border transition-all cursor-pointer hover:bg-accent/50 ${selectedOptions.includes("none") ? 'border-muted-foreground/50 bg-muted/20' : 'border-border'}`} onClick={() => toggleOption("none")}>
                        <Checkbox 
                            id="none" 
                            checked={selectedOptions.includes("none")}
                            onCheckedChange={() => toggleOption("none")}
                        />
                        <Label htmlFor="none" className="cursor-pointer font-medium flex-1 text-muted-foreground">No notificarme</Label>
                    </div>
                </div>

                <DialogFooter className="flex-col gap-2 sm:gap-0">
                    <Button 
                        onClick={handleConfirm} 
                        disabled={selectedOptions.length === 0 || isLoading}
                        className="w-full rounded-full h-11 text-base font-semibold shadow-md"
                    >
                        {isLoading ? "Guardando..." : "Guardar Configuración"}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
