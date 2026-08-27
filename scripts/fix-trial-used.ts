/**
 * Script de reparación: fix-trial-used.ts
 * 
 * Busca en Stripe todos los usuarios que tuvieron un trial (trial_end != null)
 * y actualiza trialUsed=true en la BD si está incorrectamente en false.
 * 
 * Uso: npx tsx scripts/fix-trial-used.ts
 */

import Stripe from 'stripe';
import { PrismaClient } from '@prisma/client';
import * as dotenv from 'dotenv';

dotenv.config({ path: '.env' });

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, { apiVersion: '2025-12-15.clover' });
const prisma = new PrismaClient();

async function fixTrialUsed() {
    console.log('🔍 Buscando usuarios con trial mal registrado...');
    
    // Obtener todas las suscripciones en nuestra BD donde trialUsed=false
    const dbSubs = await (prisma.subscription as any).findMany({
        where: { trialUsed: false },
        select: { userId: true, stripeCustomerId: true, status: true, planType: true }
    });
    
    console.log(`📋 Encontradas ${dbSubs.length} suscripciones con trialUsed=false`);
    
    let fixed = 0;
    let skipped = 0;
    
    for (const dbSub of dbSubs) {
        if (!dbSub.stripeCustomerId) {
            skipped++;
            continue;
        }
        
        try {
            // Buscar suscripciones en Stripe para este cliente
            const stripeSubs = await stripe.subscriptions.list({
                customer: dbSub.stripeCustomerId,
                status: 'all',
                limit: 10,
            });
            
            // ¿Alguna de las suscripciones de Stripe tuvo trial?
            const hadTrial = stripeSubs.data.some(s => (s as any).trial_end != null);
            
            if (hadTrial) {
                await (prisma.subscription as any).update({
                    where: { userId: dbSub.userId },
                    data: { trialUsed: true }
                });
                console.log(`✅ userId=${dbSub.userId} (${dbSub.status}/${dbSub.planType}): trialUsed corregido a true`);
                fixed++;
            } else {
                skipped++;
            }
        } catch (err) {
            console.error(`❌ Error procesando userId=${dbSub.userId}:`, err);
        }
    }
    
    console.log(`\n✅ Completado: ${fixed} usuarios corregidos, ${skipped} omitidos`);
    await prisma.$disconnect();
}

fixTrialUsed().catch(console.error);
