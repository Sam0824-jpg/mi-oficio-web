"use client"

import * as React from "react"
import { ChevronDown } from "lucide-react"

import { cn } from "@/lib/utils"

const AccordionContext = React.createContext<{
  value?: string | string[]
  onValueChange?: (value: string) => void
  type?: "single" | "multiple"
}>({})

const AccordionItemContext = React.createContext<{
  value?: string
  isOpen?: boolean
}>({})

const Accordion = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement> & {
    type?: "single" | "multiple"
    collapsible?: boolean
    value?: string | string[]
    defaultValue?: string | string[]
    onValueChange?: (value: string | string[]) => void
  }
>(({ className, type = "single", collapsible, value: controlledValue, defaultValue, onValueChange, ...props }, ref) => {
  const [internalValue, setInternalValue] = React.useState<string | string[] | undefined>(
    defaultValue || (type === "multiple" ? [] : undefined)
  )

  const value = controlledValue !== undefined ? controlledValue : internalValue

  const handleValueChange = (itemValue: string) => {
    if (type === "multiple") {
        const currentValues = Array.isArray(value) ? value : (value ? [value] : [])
        let newValues: string[]
        if (currentValues.includes(itemValue)) {
            newValues = currentValues.filter(v => v !== itemValue)
        } else {
            newValues = [...currentValues, itemValue]
        }
        setInternalValue(newValues)
        onValueChange?.(newValues)
    } else {
        // Single
        const newValue = itemValue === value ? (collapsible ? "" : itemValue) : itemValue
        setInternalValue(newValue)
        onValueChange?.(newValue)
    }
  }

  return (
    <AccordionContext.Provider value={{ value, onValueChange: handleValueChange, type }}>
      <div ref={ref} className={cn("space-y-2", className)} {...props} />
    </AccordionContext.Provider>
  )
})
Accordion.displayName = "Accordion"

const AccordionItem = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement> & { value: string }
>(({ className, value, ...props }, ref) => {
  const { value: selectedValue, type } = React.useContext(AccordionContext)
  
  let isOpen = false
  if (type === "multiple") {
      isOpen = Array.isArray(selectedValue) && selectedValue.includes(value)
  } else {
      isOpen = selectedValue === value
  }

  return (
    <AccordionItemContext.Provider value={{ value, isOpen }}>
      <div ref={ref} className={cn("border rounded-2xl overflow-hidden", className)} {...props} />
    </AccordionItemContext.Provider>
  )
})
AccordionItem.displayName = "AccordionItem"

const AccordionTrigger = React.forwardRef<
  HTMLButtonElement,
  React.ButtonHTMLAttributes<HTMLButtonElement>
>(({ className, children, ...props }, ref) => {
  const { onValueChange } = React.useContext(AccordionContext)
  const { value: itemValue, isOpen } = React.useContext(AccordionItemContext)

  return (
    <button
      ref={ref}
      onClick={() => onValueChange?.(itemValue!)}
      className={cn(
        "flex flex-1 items-center justify-between py-4 px-4 font-medium transition-all hover:bg-muted/50 w-full text-left",
        className
      )}
      {...props}
    >
      {children}
      <ChevronDown
        className={cn(
          "h-4 w-4 shrink-0 transition-transform duration-200",
          isOpen && "rotate-180"
        )}
      />
    </button>
  )
})
AccordionTrigger.displayName = "AccordionTrigger"

const AccordionContent = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, children, ...props }, ref) => {
  const { isOpen } = React.useContext(AccordionItemContext)

  return (
    <div
      ref={ref}
      className={cn(
        "overflow-hidden text-sm transition-all duration-300 ease-in-out",
        isOpen ? "max-h-[2000px] opacity-100" : "max-h-0 opacity-0"
      )}
      {...props}
    >
      <div className={cn("pb-4 pt-0 px-4", className)}>{children}</div>
    </div>
  )
})
AccordionContent.displayName = "AccordionContent"

export { Accordion, AccordionItem, AccordionTrigger, AccordionContent }
