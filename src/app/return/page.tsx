"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ReturnStatusView, type ReturnStatus } from "@/components/return/ReturnStatusView";
import { appReturnHref, isAppClient } from "@/lib/app-return";
import { loginWithCallback } from "@/lib/safe-callback-url";

export default function ReturnPage() {
  const [status, setStatus] = useState<ReturnStatus>(null);
  const [syncError, setSyncError] = useState<string | null>(null);
  const searchParams = useSearchParams();
  const sessionId = searchParams.get("session_id");

  useEffect(() => {
    const paymentIntent = searchParams.get("payment_intent");
    const setupIntent = searchParams.get("setup_intent");

    if (!sessionId && !paymentIntent && !setupIntent && !searchParams.get("planType")) {
      setStatus("missing_session");
      return;
    }

    const verifyStatus = async () => {
      try {
        const res = await fetch("/api/stripe/force-sync", { method: "POST" });
        if (res.status === 401) {
          window.location.href = loginWithCallback();
          return;
        }
        if (res.ok) {
          const data = await res.json();

          if (data.success && (data.newStatus === "active" || data.newStatus === "trialing")) {
            setStatus("complete");
          } else {
            setStatus("open");
          }
        } else {
          const data = await res.json().catch(() => ({}));
          setSyncError(typeof data.error === "string" ? data.error : null);
          setStatus("sync_failed");
        }
      } catch (e) {
        console.error(e);
        setStatus("sync_failed");
      }
    };

    verifyStatus();
  }, [sessionId, searchParams]);

  const planType = searchParams.get("planType");
  const profileHref = `/profile?success=true${planType ? `&planType=${planType}` : ""}`;
  const appHref = isAppClient(searchParams.get("client")) ? appReturnHref("suscripcion") : null;

  useEffect(() => {
    if (status === "complete" && appHref) {
      window.location.href = appHref;
    }
  }, [status, appHref]);

  return (
    <ReturnStatusView
      status={status}
      profileHref={profileHref}
      onRetry={() => window.location.reload()}
      syncError={syncError}
      appHref={appHref}
    />
  );
}
