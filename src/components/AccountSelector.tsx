"use client";

import { useState } from "react";
import { Check, ChevronsUpDown, User, ChevronDown, ChevronUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface Account {
  id: number | string;
  name: string | string; // Handle name or titulo logic outside or normalize
  titulo: string;
  logo?: string | null;
  categories?: { slug: string }[];
}

interface AccountSelectorProps {
  accounts: Account[];
  selectedId: string;
  onSelect: (id: string) => void;
  label?: string;
  className?: string;
  isMercadoMode?: boolean; // If true, warns/disables non-Market accounts
}

export function AccountSelector({
  accounts,
  selectedId,
  onSelect,
  label = "Publicar como:",
  className,
  isMercadoMode = false,
}: AccountSelectorProps) {
  const [isOpen, setIsOpen] = useState(false);

  // Normalize selected ID to string
  const currentId = selectedId.toString();
  
  const selectedAccount = accounts.find((a) => a.id.toString() === currentId);

  // Helper to checking if allowed in Mercado
  const isAllowed = (account: Account) => {
    if (!isMercadoMode) {
        // In "Publicar" (Main Feed), Market accounts are NOT allowed (per original logic)
        // Original logic: "Este perfil es de Compra/Venta... selecciona otro"
        const isMarket = account.categories?.some((c: any) => ["mi-mercadito", "mercado"].includes(c.slug));
        return !isMarket;
    } else {
        // In "Mi Mercado", ONLY Market accounts are allowed
        const isMarket = account.categories?.some((c: any) => ["mi-mercadito", "mercado"].includes(c.slug));
        return !!isMarket;
    }
  };

  const handleSelect = (account: Account) => {
      onSelect(account.id.toString());
      setIsOpen(false);
  };

  return (
    <div className={cn("space-y-2", className)}>
      {label && <label className="text-sm font-medium block">{label}</label>}

      <div className="relative">
        {/* TRIGGER BUTTON (Like the screenshot: Black/Dark rounded button) */}
        <Button
          type="button"
          variant="default" // Uses primary color (usually dark)
          role="combobox"
          aria-expanded={isOpen}
          onClick={() => setIsOpen(!isOpen)}
          className="w-full justify-between rounded-full h-auto py-3 px-4 bg-primary text-primary-foreground hover:bg-primary/90"
        >
          {selectedAccount ? (
            <div className="flex items-center gap-3 overflow-hidden">
               {selectedAccount.logo ? (
                  <img src={selectedAccount.logo} alt="" className="w-6 h-6 rounded-full object-cover border border-white/20" />
               ) : (
                  <div className="w-6 h-6 rounded-full bg-white/20 flex items-center justify-center text-[10px]">
                      {selectedAccount.titulo.charAt(0)}
                  </div>
               )}
               <span className="truncate font-medium text-base">{selectedAccount.titulo}</span>
            </div>
          ) : (
            <span className="text-muted-foreground">Seleccionar perfil...</span>
          )}
          {isOpen ? <ChevronUp className="h-4 w-4 opacity-50 ml-2 shrink-0" /> : <ChevronDown className="h-4 w-4 opacity-50 ml-2 shrink-0" />}
        </Button>

        {/* DROPDOWN LIST (Accordion content) */}
        {isOpen && (
          <div className="absolute top-full mt-2 w-full z-50 bg-popover text-popover-foreground rounded-xl border shadow-lg animate-in fade-in zoom-in-95 duration-200 overflow-hidden max-h-[300px] overflow-y-auto">
             <div className="p-1">
                {accounts.map((account) => {
                    const valid = isAllowed(account);
                    const isSelected = account.id.toString() === currentId;

                    return (
                        <div
                            key={account.id}
                            onClick={() => handleSelect(account)}
                            className={cn(
                                "flex items-center gap-3 p-3 rounded-lg cursor-pointer transition-colors",
                                isSelected ? "bg-accent/50" : "hover:bg-accent",
                                !valid && "opacity-50 cursor-not-allowed hidden" // Hide invalid ones or show disabled?
                                // User request implies choosing. If we hide them, they can't switch away from an invalid one if pre-selected?
                                // Actually original UI filtered warnings.
                                // Let's show them but marked if we want, or just hide them to clean up.
                                // The user said "aparecan las cuentas que tengo".
                                // Better to show all but dim strictly invalid ones unless it's strictly filtered.
                                // I'll visually dim them but allow selection so the user can see the warning message I'll render below.
                            )}
                        >
                             <div className="relative shrink-0">
                                {account.logo ? (
                                    <img src={account.logo} alt="" className="w-8 h-8 rounded-full object-cover" />
                                ) : (
                                    <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center text-xs">
                                        {account.titulo.charAt(0)}
                                    </div>
                                )}
                                {!valid && (
                                    <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-red-500 rounded-full flex items-center justify-center border-2 border-background text-[8px] text-white">!</div>
                                )}
                             </div>
                             
                             <div className="flex-1 truncate text-left">
                                <p className={cn("font-medium text-sm", !valid && "text-muted-foreground")}>{account.titulo}</p>
                                {!valid && (
                                    <p className="text-[10px] text-red-500">
                                        {isMercadoMode ? "No apto para Mi Mercado" : "Solo para Mi Mercado"}
                                    </p>
                                )}
                             </div>

                             {isSelected && <Check className="h-4 w-4 opacity-50" />}
                        </div>
                    );
                })}
             </div>
          </div>
        )}
      </div>
    </div>
  );
}
