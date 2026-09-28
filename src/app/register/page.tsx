"use client";

import { Card, CardContent } from "@/components/ui/card";

import { SubscriptionPlans } from "@/components/SubscriptionPlans";
import { RegisterAuthStep } from "@/components/register/RegisterAuthStep";
import { RegisterRoleStep } from "@/components/register/RegisterRoleStep";
import { RegisterHeader } from "@/components/register/RegisterHeader";
import { RegisterError, RegisterPlanLoading } from "@/components/register/RegisterStatusView";
import { useRegister } from "@/hooks/useRegister";

export default function RegisterPage() {
  const {
    session,
    status,
    step,
    setStep,
    isTrialEligible,
    isLoading,
    error,
    setError,
    formData,
    handleInputChange,
    submitAuth,
    selectRole,
    selectPlan,
  } = useRegister();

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
              onSubmit={submitAuth}
              onError={setError}
            />
          )}

          {step === 2 && (
            <RegisterRoleStep onSelect={selectRole} isLoading={isLoading} />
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
