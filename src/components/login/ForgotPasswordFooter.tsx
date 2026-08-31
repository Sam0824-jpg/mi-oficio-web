"use client";

import Link from "next/link";
import { CardFooter } from "@/components/ui/card";
import { ArrowLeft } from "lucide-react";

export function ForgotPasswordFooter() {
  return (
    <CardFooter className="flex justify-center border-t border-gray-50 bg-gray-50/50 p-6 rounded-b-xl">
      <Link href="/login" className="flex items-center gap-2 text-sm text-gray-500 hover:text-gray-900 transition-colors font-medium">
        <ArrowLeft size={16} />
        Volver al inicio de sesión
      </Link>
    </CardFooter>
  );
}
