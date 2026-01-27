import 'dotenv/config';
import { stripe } from "@/lib/stripe";

async function main() {
  const customerEmail = "test_simulation_" + Date.now() + "@test.com";
  const planPriceId = process.env.NEXT_PUBLIC_STRIPE_PRICE_PROFESSIONAL_PREMIUM!; 
  const couponId = "DZNGeXwz";

  console.log("Creating customer...");
  const customer = await stripe.customers.create({ email: customerEmail });
  
  console.log("Creating subscription (incomplete)...");
  const subscription = await stripe.subscriptions.create({
        customer: customer.id,
        items: [{ price: planPriceId }],
        payment_behavior: 'default_incomplete',
        expand: ['latest_invoice.payment_intent'],
  });
  console.log("Sub created:", subscription.id, "Status:", subscription.status);
  
  console.log("Canceling old sub...");
  await stripe.subscriptions.cancel(subscription.id);

  console.log("Creating NEW sub with coupon...");
  const newSub = await stripe.subscriptions.create({
        customer: customer.id,
        items: [{ price: planPriceId }],
        payment_behavior: 'default_incomplete',
        expand: ['latest_invoice.payment_intent'],
        discounts: [{ coupon: couponId }]
  });

  const updatedSub = newSub; // Just for variable naming alignment
  console.log("New Sub ID:", newSub.id);
  console.log("Update complete.");
  console.log("New Status:", updatedSub.status);
  
  const latestInvoice = updatedSub.latest_invoice as any;
  console.log("Latest Invoice Amount Due:", latestInvoice.amount_due);
  console.log("Latest Invoice Status:", latestInvoice.status);
  
  if (latestInvoice.amount_due === 0) {
      console.log("SUCCESS: Amount is 0. Would trigger SetupIntent creation.");
  } else {
      console.log("FAILURE: Amount is NOT 0.");
  }
}

main();
