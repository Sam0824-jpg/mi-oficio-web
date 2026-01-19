
import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { stripe } from "@/lib/stripe";

export async function POST(req: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const { code } = await req.json();

    console.log(`[VERIFY_COUPON] Request for code: '${code}'`);

    if (!code) {
      return new NextResponse("Code is required", { status: 400 });
    }

    const trimmedCode = code.trim();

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
    console.log("[VERIFY_COUPON] Found promo raw:", JSON.stringify(promo, null, 2));

    // Fallback: If coupon is missing or just an ID string, retrieve explicitly
    if (!promo.coupon || typeof promo.coupon === 'string') {
        console.log("[VERIFY_COUPON] Coupon missing or ID only. Retrieving explicitly...");
        try {
            promo = await stripe.promotionCodes.retrieve(promo.id, {
                expand: ['coupon']
            });
            console.log("[VERIFY_COUPON] Retrieved promo:", JSON.stringify(promo, null, 2));
        } catch (err) {
            console.error("[VERIFY_COUPON] Failed to retrieve promo details:", err);
            return NextResponse.json({ valid: false, message: "Error técnico: No se pudo verificar el cupón." });
        }
    }

    const coupon = promo.coupon;

    // Safety check again
    if (!coupon || typeof coupon === 'string') {
         console.error("[VERIFY_COUPON] Coupon still missing/string after retrieve:", coupon);
         return NextResponse.json({ valid: false, message: "Error técnico: Estructura de cupón inválida." });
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
