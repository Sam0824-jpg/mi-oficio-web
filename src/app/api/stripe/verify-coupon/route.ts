
import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { stripe } from "@/lib/stripe";
import { parseBody } from "@/lib/parse-body";
import { stripeCouponBody } from "@/lib/schemas";
import { checkRequestLimit } from "@/lib/rate-limit";

export async function POST(req: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const sessionUserId = String(session.user.id);

    // Sin límite, este endpoint es un oráculo: responde si un código existe o no,
    // así que permitía enumerar cupones por fuerza bruta y encontrar los internos
    // (incluidos los del 100%) para aplicarlos después.
    const limit = await checkRequestLimit(`verify-coupon:${sessionUserId}`, 10, 60 * 60 * 1000);
    if (!limit.success) {
      return NextResponse.json(
        { valid: false, message: "Demasiados intentos. Inténtalo más tarde." },
        { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds ?? 3600) } }
      );
    }

    const parsed = parseBody(stripeCouponBody, await req.json());
    if (!parsed.ok) return parsed.response;
    const trimmedCode = parsed.data.code;

    // List active promotion codes filtered by the code string
    const promotionCodes = await stripe.promotionCodes.list({
      code: trimmedCode,
      active: true,
      limit: 1,
      expand: ['data.coupon']
    });

    if (promotionCodes.data.length === 0) {
      return NextResponse.json({ valid: false, message: "Código inválido o expirado." });
    }

    let promo = promotionCodes.data[0] as any;
    console.log("[VERIFY_COUPON] Found promo:", promo.id);

    let coupon = promo.coupon;
    let couponId = typeof coupon === 'string' ? coupon : coupon?.id;

    // Handle weird case where coupon is in promo.promotion.coupon (as seen in logs)
    if (!coupon && promo.promotion && promo.promotion.coupon) {
        couponId = promo.promotion.coupon;
    }

    // Fallback: If we only have an ID (or found one), fetch the coupon object explicitly
    if (!coupon || typeof coupon === 'string') {
        if (couponId && typeof couponId === 'string') {
            console.log(`[VERIFY_COUPON] Fetching coupon details for ID: ${couponId}`);
            try {
                coupon = await stripe.coupons.retrieve(couponId);
            } catch (err) {
                 console.error("[VERIFY_COUPON] Failed to retrieve coupon:", err);
                 return NextResponse.json({ valid: false, message: "Error técnico: No se pudo obtener el cupón." });
            }
        } else {
             // If we still don't have a coupon or ID
             console.error(`[VERIFY_COUPON] Structure mismatch para el código promocional ${promo.id}`);
             return NextResponse.json({ valid: false, message: "Error técnico: Cupón no encontrado en la promoción." });
        }
    }
    
    // Check strict validity
    if (coupon.valid === false) {
          return NextResponse.json({ valid: false, message: "Este cupón ya no es válido." });
    }

    let discountLabel = "";
    if (coupon.percent_off) {
        discountLabel = `${coupon.percent_off}% de descuento`;
    } else if (coupon.amount_off) {
        const amount = (coupon.amount_off / 100).toFixed(2);
        discountLabel = `$${amount} ${coupon.currency?.toUpperCase()} de descuento`;
    }

    return NextResponse.json({
        valid: true,
        promotionCodeId: promo.id,
        code: promo.code,
        discountLabel: discountLabel,
        couponId: coupon.id
    });

  } catch (error: any) {
    console.error("[VERIFY_COUPON]", error);
    return new NextResponse("Internal Server Error", { status: 500 });
  }
}
