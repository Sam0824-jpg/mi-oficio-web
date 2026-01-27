
import 'dotenv/config';
import { stripe } from "@/lib/stripe";

async function main() {
  const subId = "sub_1SriqFCnRTKOwKJSsiXOkEME";
  console.log(`Fetching subscription ${subId}...`);
  try {
    const sub = await stripe.subscriptions.retrieve(subId, {
      expand: ["latest_invoice.payment_intent", "pending_setup_intent", "items.data.price", "discount", "discount.coupon"]
    }) as any;

    console.log("Status:", sub.status);
    console.log("Discount:", sub.discount);
    
    const inv = sub.latest_invoice as any;
    if (inv && typeof inv === 'object') {
        console.log("Invoice Details:");
        console.log("  ID:", inv.id);
        console.log("  Status:", inv.status);
        console.log("  Paid:", inv.paid);
        console.log("  Amount Due:", inv.amount_due);
        console.log("  Total:", inv.total);
        console.log("  Amount Paid:", inv.amount_paid);
        console.log("  Payment Intent:", inv.payment_intent ? (typeof inv.payment_intent === 'object' ? inv.payment_intent.status : inv.payment_intent) : "null");
    } else {
        console.log("Invoice is not an object:", inv);
    }
    
    const setup = sub.pending_setup_intent;
    if (setup && typeof setup === 'object') {
        console.log("Setup Intent Details:");
        console.log("  Status:", setup.status);
    } else {
         console.log("Setup Intent:", setup);
    }

  } catch (e) {
    console.error("Error:", e);
  }
}

main();
