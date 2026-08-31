"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { Card, CardContent } from "@/components/ui/card";

import { SubscriptionPlans } from "@/components/SubscriptionPlans";
import { RegisterAuthStep } from "@/components/register/RegisterAuthStep";
import { RegisterRoleStep } from "@/components/register/RegisterRoleStep";
import { RegisterHeader } from "@/components/register/RegisterHeader";
import { RegisterError, RegisterPlanLoading } from "@/components/register/RegisterStatusView";
import { useRegister } from "@/hooks/useRegister";

export default function RegisterPage() {
  const router = useRouter();
  const { session, status, step, setStep, isTrialEligible, isLoading, setIsLoading, error, setError, selectPlan } = useRegister();

  const [role, setRole] = useState<"USER" | "OWNER" | null>(null);

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: ""
  });

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({
      ...formData,
      [e.target.id]: e.target.value
    });
  };

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    try {
        // Create basic USER account
        const res = await fetch("/api/users", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ ...formData, role: "USER" }) 
        });

        const data = await res.json();

        if (!res.ok) {
            throw new Error(data.error || "Error al registrarse");
        }

         // Auto-login
        const loginRes = await signIn("credentials", {
            redirect: false,
            email: formData.email,
            password: formData.password
        });

        if (loginRes?.ok && !loginRes.error) {
            setStep(2); // Move to Role Selection
        } else {
             // Should not happen if registration worked, but fallback
             router.push("/login");
        }

    } catch (err: any) {
        setError(err.message || "Ocurrió un error");
    } finally {
        setIsLoading(false);
    }
  };

  const handleRoleSelect = (selectedRole: "USER" | "OWNER") => {
    if (selectedRole === "USER") {
         // Client just goes to profile or home
         router.push("/profile");
         return;
    }
    setRole("OWNER");
    setStep(3); // Go to Plan Selection
  };

  return (
    <div className="flex items-center justify-center min-h-[calc(100vh-4rem)] py-12 px-4">
      <Card className={`w-full shadow-xl border-muted/40 transition-all duration-300 ${step === 3 ? 'max-w-5xl' : 'max-w-md'}`}>
        <RegisterHeader
          step={step}
          canGoBack={step > 1}
          backDisabled={step === 2 && status === "authenticated"}
          onBack={() => {
            if (step === 2 && !session) setStep(1);
            else if (step === 3) setStep(2);
          }}
        />
        
        <CardContent className="space-y-4">
          {error && <RegisterError error={error} />}

          {step === 1 && (
            <RegisterAuthStep
              formData={formData}
              isLoading={isLoading}
              onChange={handleInputChange}
              onSubmit={handleAuthSubmit}
              onError={setError}
            />
          )}

          {step === 2 && (
            <RegisterRoleStep onSelect={handleRoleSelect} />
          )}

          {/* STEP 3: PLAN SELECTION (PROFESSIONAL ONLY) */}
          {step === 3 && (
            <div className="space-y-4">
                {isLoading ? (
                    <RegisterPlanLoading />
                ) : (
                    <SubscriptionPlans 
                        type="PROFESSIONAL"
                        onSelect={selectPlan} 
                        isTrialEligible={isTrialEligible}
                    />
                )}
            </div>
          )}

        </CardContent>
      </Card>
    </div>
  );
}
