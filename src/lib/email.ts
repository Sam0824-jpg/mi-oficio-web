import { Resend } from 'resend';
import { escapeHtml, raw, safeHref, safeHtml } from '@/lib/html-escape';

const resend = new Resend(process.env.RESEND_API_KEY || 're_123456789'); // Default mock key to prevent crash on init

const IS_PRODUCTION = process.env.NODE_ENV === 'production';
const HAS_KEY = !!process.env.RESEND_API_KEY;
const APP_URL = process.env.NEXT_PUBLIC_APP_URL || 'https://fyne.mx';

/**
 * Generates a professional HTML email template.
 *
 * `bodyContent` se trata como HTML de confianza: quien llama debe construirlo
 * con la plantilla `safeHtml` de @/lib/html-escape, que escapa los datos de usuario.
 * El resto de parámetros se escapan aquí.
 */
export function getHtmlTemplate(title: string, bodyContent: string, ctaLink?: string, ctaText?: string) {
  const safeTitle = escapeHtml(title);
  const safeCtaText = escapeHtml(ctaText || 'Ver Detalles');
  const safeCtaLink = ctaLink ? safeHref(ctaLink, APP_URL) : null;
  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>${safeTitle}</title>
      <style>
        body { font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; background-color: #f6f9fc; margin: 0; padding: 0; -webkit-font-smoothing: antialiased; }
        .container { width: 100%; max-width: 600px; margin: 0 auto; background-color: #ffffff; border-radius: 8px; overflow: hidden; box-shadow: 0 4px 12px rgba(0,0,0,0.05); margin-top: 40px; margin-bottom: 40px; }
        .header { background-color: #ffffff; padding: 24px; text-align: center; border-bottom: 1px solid #e1e4e8; }
        .header h1 { color: #000000; margin: 0; font-size: 24px; font-weight: 700; letter-spacing: 1px; }
        .content { padding: 40px 32px; color: #333333; line-height: 1.6; font-size: 16px; }
        .content h2 { margin-top: 0; color: #1a1a1a; font-size: 20px; font-weight: 600; }
        .cta-button { display: inline-block; background-color: #000000; color: #ffffff; text-decoration: none; padding: 14px 28px; border-radius: 6px; font-weight: 600; margin-top: 24px; text-align: center; }
        .footer { background-color: #f6f9fc; padding: 24px; text-align: center; color: #8898aa; font-size: 12px; }
        .footer a { color: #8898aa; text-decoration: underline; }
        .quote { background: #f9f9f9; border-left: 4px solid #000; margin: 20px 0; padding: 16px; font-style: italic; color: #555; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <img src="${APP_URL}/3.png" alt="FyNe" style="max-width: 120px; height: auto;" />
        </div>
        <div class="content">
          <h2>${safeTitle}</h2>
          ${bodyContent}
          ${safeCtaLink ? `<div style="text-align: center;"><a href="${safeCtaLink}" class="cta-button">${safeCtaText}</a></div>` : ''}
        </div>
        <div class="footer">
          <p>&copy; ${new Date().getFullYear()} FyNe. Todos los derechos reservados.</p>
          <p><a href="${APP_URL}">Visitar Sitio Web</a></p>
        </div>
      </div>
    </body>
    </html>
  `;
}

/**
 * Send an email using Resend.
 * If no API key is present (dev mode), it logs the email to console instead.
 */
async function sendEmail({ to, subject, html }: { to: string; subject: string; html: string }) {
  if (!HAS_KEY) {
    // Sin destinatario ni contenido: son datos personales y estos registros
    // quedan accesibles a cualquiera con acceso al proyecto en Vercel.
    console.log(`[MOCK EMAIL] "${subject}" (${html.length} bytes). Añade RESEND_API_KEY a .env para enviar de verdad.`);

    return { success: true, id: 'mock-id' };
  }

  try {
    const data = await resend.emails.send({
      from: 'FyNe <notificaciones@fyne.mx>',
      to,
      subject,
      html,
    });
    return { success: true, data };
  } catch (error) {
    console.error("Error sending email");
    return { success: false, error };
  }
}

/**
 * Create an in-app notification for the user.
 * This runs in parallel with email sending.
 */
async function createNotification({
  toEmail,
  title,
  message,
  type,
  link
}: {
  toEmail: string;
  title: string;
  message: string;
  type: string;
  link?: string;
}) {
  try {
    // Dynamically import to avoid circular dependencies
    const { getPrisma } = await import('@/lib/prisma');
    const prisma = getPrisma();

    // Find user by email
    const user = await prisma.user.findUnique({
      where: { email: toEmail },
      select: { id: true }
    });

    if (!user) {
      console.warn("Cannot create notification: user not found");
      return;
    }

    // Create notification
    await prisma.notification.create({
      data: {
        userId: user.id,
        title,
        message,
        type,
        link: link || null,
        read: false
      }
    });

    console.log(`Created in-app notification for user ${user.id}: ${title}`);
  } catch (error) {
    console.error('Error creating notification:', error);
    // Don't throw - notification creation should not block email sending
  }
}

export async function sendVerificationEmail(to: string, userName: string, token: string, forApp = false) {
  const verifyLink = `${APP_URL}/verify-email?token=${token}${forApp ? "&client=app" : ""}`;
  const subject = "Verifica tu correo en FyNe";
  const body = safeHtml`
    <p>Hola <strong>${userName}</strong>,</p>
    <p>Confirma que este correo es tuyo para poder reseñar, escribir a otros, postularte y publicar en FyNe.</p>
    <p>El enlace caduca en 24 horas.</p>
  `;
  const html = getHtmlTemplate("Verifica tu correo", body, verifyLink, "Verificar correo");
  return sendEmail({ to, subject, html });
}

export async function sendNewApplicationEmail(to: string, applicantName: string, jobTitle: string) {
  const subject = `Nueva postulación para ${jobTitle}`;
  const body = safeHtml`
    <p><strong>${applicantName}</strong> se ha postulado para tu vacante de <strong>${jobTitle}</strong>.</p>
    <p>Ingresa a tu panel para revisar su perfil completo y gestionar la solicitud.</p>
  `;
  const html = getHtmlTemplate('¡Tienes un nuevo candidato!', body, `${APP_URL}/empleos`, 'Ver Postulaciones');
  
  // Create in-app notification
  await createNotification({
    toEmail: to,
    title: '¡Nueva postulación!',
    message: `${applicantName} se ha postulado para tu vacante de ${jobTitle}.`,
    type: 'NEW_APPLICATION',
    link: '/empleos'
  });
  
  return sendEmail({ to, subject, html });
}

export async function sendApplicationStatusEmail(to: string, applicantName: string, jobTitle: string, status: string) {
  const isAccepted = status === 'ACCEPTED';
  const subject = isAccepted 
      ? `¡Felicidades! Tu solicitud para ${jobTitle} ha sido ACEPTADA`
      : `Estado de tu solicitud para ${jobTitle}`;
  
  const body = safeHtml`
    <p>Hola <strong>${applicantName}</strong>,</p>
    <p>El estado de tu postulación para <strong>${jobTitle}</strong> ha cambiado.</p>
    <p>Nuevo estado: <strong style="color: ${isAccepted ? '#10b981' : '#ef4444'}">${isAccepted ? 'ACEPTADA' : 'RECHAZADA'}</strong></p>
    ${raw(isAccepted ? '<p>¡Felicidades! El empleador se pondrá en contacto contigo pronto.</p>' : '<p>Gracias por tu interés. Te deseamos éxito en tus futuras búsquedas.</p>')}
  `;
  const html = getHtmlTemplate(isAccepted ? '¡Solicitud Aceptada!' : 'Actualización de Solicitud', body, `${APP_URL}/mis-postulaciones`, 'Ver Mis Postulaciones');
  
  // Create in-app notification
  await createNotification({
    toEmail: to,
    title: isAccepted ? '¡Solicitud Aceptada!' : 'Solicitud Rechazada', 
    message: `El estado de tu postulación para ${jobTitle} ha cambiado a ${isAccepted ? 'ACEPTADA' : 'RECHAZADA'}.`,
    type: 'APPLICATION_STATUS',
    link: '/mis-postulaciones'
  });
  
  return sendEmail({ to, subject, html });
}

export async function sendServiceRequestEmail(to: string, clientName: string, serviceTitle: string, description: string) {
  const subject = `Nueva solicitud de servicio: ${serviceTitle}`;
  const body = safeHtml`
    <p><strong>${clientName}</strong> está interesado en tus servicios de <strong>${serviceTitle}</strong>.</p>
    <p><strong>Detalles de la solicitud:</strong></p>
    <div class="quote">
      ${description}
    </div>
    <p>Ingresa a tu panel para responder o contactar al cliente.</p>
  `;
  const html = getHtmlTemplate('¡Nueva Solicitud de Servicio!', body, `${APP_URL}/profile`, 'Gestionar Solicitudes');
  
  // Create in-app notification
  await createNotification({
    toEmail: to,
    title: 'Nueva solicitud de servicio',
    message: `${clientName} está interesado en tus servicios de ${serviceTitle}. ${description.length > 100 ? description.substring(0, 100) + '...' : description}`,
    type: 'SERVICE_REQUEST',
    link: '/profile'
  });
  
  return sendEmail({ to, subject, html });
}

export async function sendNewMessageEmail(to: string, senderName: string, messagePreview: string) {
  const subject = `Nuevo mensaje de ${senderName}`;
  const body = safeHtml`
    <p><strong>${senderName}</strong> te ha enviado un mensaje:</p>
    <div class="quote">
      ${messagePreview}
    </div>
    <p>No dejes esperando a tu cliente/profesional. Responde ahora mismo.</p>
  `;
  const html = getHtmlTemplate('¡Tienes un mensaje nuevo!', body, `${APP_URL}/messages`, 'Ir al Chat');
  
  // Create in-app notification
  await createNotification({
    toEmail: to,
    title: `Nuevo mensaje de ${senderName}`,
    message: messagePreview.length > 100 ? messagePreview.substring(0, 100) + '...' : messagePreview,
    type: 'NEW_MESSAGE',
    link: '/messages'
  });
  
  return sendEmail({ to, subject, html });
}

export async function sendNewPostEmail(
  to: string,
  oficioName: string,
  postPreview: string,
  ownerId: number,
  oficioId: number,
) {
  const postHref = `/profile/${ownerId}?oficioId=${oficioId}`;
  const subject = `Nueva publicación de ${oficioName}`;
  const body = safeHtml`
    <p><strong>${oficioName}</strong> ha compartido una nueva actualización:</p>
    <div class="quote">
      ${postPreview.length > 100 ? postPreview.substring(0, 100) + '...' : postPreview}
    </div>
    <p>Entra para verla completa e interactuar.</p>
  `;
  const html = getHtmlTemplate('Nueva Publicación', body, `${APP_URL}${postHref}`, 'Ver Publicación');
  
  // Create in-app notification
  await createNotification({
    toEmail: to,
    title: `Nueva publicación de ${oficioName}`,
    message: postPreview.length > 100 ? postPreview.substring(0, 100) + '...' : postPreview,
    type: 'NEW_POST',
    link: postHref
  });
  
  return sendEmail({ to, subject, html });
}

export async function sendNewJobEmail(to: string, oficioName: string, jobTitle: string, jobId: number) {
  const subject = `Nueva vacante en ${oficioName}: ${jobTitle}`;
  const body = safeHtml`
    <p><strong>${oficioName}</strong> está buscando talento:</p>
    <h2>${jobTitle}</h2>
    <p>Si cumples con el perfil, no dudes en postularte.</p>
  `;
  const html = getHtmlTemplate('Oportunidad de Empleo', body, `${APP_URL}/empleos`, 'Ver Vacante');
  
  // Create in-app notification
  await createNotification({
    toEmail: to,
    title: `Nueva vacante: ${jobTitle}`,
    message: `${oficioName} está buscando talento. Si cumples con el perfil, no dudes en postularte.`,
    type: 'NEW_JOB',
    link: '/empleos'
  });
  
  return sendEmail({ to, subject, html });
}

export async function sendRequestRejectedEmail(to: string, clientName: string, serviceTitle: string, userMessage?: string) {
    const subject = `Actualización de solicitud: ${serviceTitle}`;
    const body = safeHtml`
      <p>Hola <strong>${clientName}</strong>,</p>
      <p>Lamentamos informarte que tu solicitud de servicio para <strong>${serviceTitle}</strong> no ha podido ser aceptada en esta ocasión.</p>
      ${raw(userMessage ? safeHtml`<p>Mensaje del profesional: "${userMessage}"</p>` : '')}
      <p>Te invitamos a buscar otros profesionales en la plataforma que puedan ayudarte.</p>
    `;
    const html = getHtmlTemplate('Solicitud Rechazada', body, `${APP_URL}/categorias`, 'Buscar otros profesionales');
    
    // Create in-app notification
    await createNotification({
      toEmail: to,
      title: 'Solicitud Rechazada',
      message: `Tu solicitud de servicio para ${serviceTitle} no ha podido ser aceptada.${userMessage ? ` Mensaje: ${userMessage}` : ''}`,
      type: 'REQUEST_REJECTED',
      link: '/categorias'
    });
    
    return sendEmail({ to, subject, html });
}

export async function sendServiceScheduledEmail(to: string, ownerName: string, clientName: string, serviceTitle: string, date: Date, confirmLink?: string) {
    const subject = `¡Cita Confirmada! - ${serviceTitle}`;
    const formattedDate = date.toLocaleDateString('es-MX', { timeZone: 'America/Mexico_City', weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' });
    
    const body = safeHtml`
      <p>Hola <strong>${ownerName}</strong>,</p>
      <p>¡Buenas noticias! El cliente <strong>${clientName}</strong> ha aceptado tu propuesta y ha confirmado la cita.</p>
      
      <div class="quote">
        <strong>Servicio:</strong> ${serviceTitle}<br/>
        <strong>Fecha Agendada:</strong> ${formattedDate}
      </div>
      
      <p>Te recomendamos ponerte en contacto con el cliente si necesitas ultimar detalles.</p>
    `;
    const html = getHtmlTemplate('¡Cita Agendada!', body, confirmLink || `${APP_URL}/agenda`, 'Configurar Notificaciones');
    return sendEmail({ to, subject, html });
}

// ... existing code ...
export async function sendProposalReceivedEmail(to: string, clientName: string, serviceTitle: string, professionalName: string) {
    const subject = `Nueva propuesta para ${serviceTitle}`;
    const body = safeHtml`
      <p>Hola <strong>${clientName}</strong>,</p>
      <p>El profesional <strong>${professionalName}</strong> te ha enviado una propuesta de fechas/presupuesto para tu solicitud de <strong>${serviceTitle}</strong>.</p>
      <p>Ingresa a la plataforma para revisar los detalles y aceptarla o sugerir cambios.</p>
    `;
    const html = getHtmlTemplate('¡Tienes una Propuesta!', body, `${APP_URL}/profile?tab=requests`, 'Ver Propuesta');
    return sendEmail({ to, subject, html });
}

export async function sendAppointmentReminderEmail(to: string, userName: string, serviceTitle: string, date: Date, otherPartyName: string, label?: string) {
    const subject = `Recordatorio${label ? `: ${label}` : ''}: Cita Próxima - ${serviceTitle}`;
    const formattedDate = date.toLocaleDateString('es-MX', { timeZone: 'America/Mexico_City', weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' });
    
    const body = safeHtml`
      <p>Hola <strong>${userName}</strong>,</p>
      <p>Este es un recordatorio de que tienes una cita programada${label ? ` (${label})` : ''} para ${label === '1 hora' || label === '5 minutos' ? 'HOY' : 'mañana'} con <strong>${otherPartyName}</strong>.</p>
      
      <div class="quote">
        <strong>Servicio:</strong> ${serviceTitle}<br/>
        <strong>Fecha:</strong> ${formattedDate}
      </div>
      
      <p>Por favor asegúrate de estar disponible o contacta a la otra parte si hay algún inconveniente.</p>
    `;
    
    const html = getHtmlTemplate('Recordatorio de Cita', body, `${APP_URL}/agenda`, 'Ver Detalles de Cita');
    
    // Create in-app notification
    await createNotification({
      toEmail: to,
      title: `Recordatorio de cita: ${serviceTitle}`,
      message: `Tienes una cita programada${label ? ` (${label})` : ''} con ${otherPartyName} el ${formattedDate}.`,
      type: 'APPOINTMENT_REMINDER',
      link: '/agenda'
    });
    
    return sendEmail({ to, subject, html });
}

export async function sendRepostFailedEmail(to: string, userName: string, itemName: string, limit: number) {
    const subject = `No se pudo republicar tu artículo: ${itemName}`;
    const body = safeHtml`
      <p>Hola <strong>${userName}</strong>,</p>
      <p>Intentamos republicar automáticamente tu artículo <strong>"${itemName}"</strong> tal como lo programaste.</p>
      <p>Sin embargo, <strong>has alcanzado tu límite de ${limit} cargas por semana</strong> en tu plan actual.</p>
      <p>Para asegurar que tus publicaciones sigan visibles y automáticas, te recomendamos mejorar tu plan.</p>
    `;
    const html = getHtmlTemplate('Error al Republicar', body, `${APP_URL}/suscripcion`, 'Mejorar mi Plan');
    return sendEmail({ to, subject, html });
}

export async function sendRateProfessionalEmail(to: string, clientName: string, serviceTitle: string, professionalName: string, ownerId: number, oficioId: number) {
    const profilePath = `/profile/${ownerId}?oficioId=${oficioId}`;
    const subject = `¿Cómo estuvo tu servicio de ${serviceTitle}?`;
    const body = safeHtml`
      <p>Hola <strong>${clientName}</strong>,</p>
      <p>Esperamos que tu servicio de <strong>${serviceTitle}</strong> con <strong>${professionalName}</strong> haya sido excelente.</p>
      <p>Tu opinión es muy importante para nosotros y ayuda a otros usuarios a tomar mejores decisiones. Por favor, tómate un momento para calificar tu experiencia.</p>
    `;
    const html = getHtmlTemplate('¡Califica tu Servicio!', body, `${APP_URL}${profilePath}`, 'Calificar Ahora');
    
    // Create in-app notification
    await createNotification({
      toEmail: to,
      title: 'Califica tu servicio',
      message: `¿Cómo estuvo tu servicio de ${serviceTitle} con ${professionalName}? Tu opinión es importante.`,
      type: 'RATE_REMINDER',
      link: profilePath,
    });

    return sendEmail({ to, subject, html });
}

export async function sendTrialEndingEmail(to: string, userName: string, trialEndDate: Date) {
    const { getPrisma } = await import('@/lib/prisma');
    const prisma = getPrisma();
    const user = await prisma.user.findUnique({
      where: { email: to },
      select: { id: true },
    });
    if (user) {
      const alreadyNotified = await prisma.notification.findFirst({
        where: {
          userId: user.id,
          type: 'TRIAL_ENDING',
          createdAt: { gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) },
        },
        select: { id: true },
      });
      if (alreadyNotified) {
        return { success: true, skipped: true };
      }
    }

    const formattedDate = new Intl.DateTimeFormat('es-MX', { timeZone: 'America/Mexico_City', weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }).format(trialEndDate);
    const subject = `Tu prueba gratis está por terminar el ${formattedDate}`;
    const body = safeHtml`
      <p>Hola <strong>${userName}</strong>,</p>
      <p>Tu periodo de prueba está próximo a finalizar.</p>
      <div class="quote" style="text-align: center; font-weight: bold; font-size: 16px;">
        Tu prueba termina el: <br/>
        <span style="font-size: 20px; color: #d97706;">${formattedDate}</span>
      </div>
      <p>A partir de esa fecha, iniciará tu suscripción mensual automáticamente.</p>
      <p><strong>¿Quieres cancelar?</strong><br/>
      Puedes hacerlo en cualquier momento antes de la fecha mencionada desde tu perfil para evitar cargos.</p>
      <p>Si deseas continuar disfrutando de los beneficios, ¡no tienes que hacer nada!</p>
    `;
    const html = getHtmlTemplate('Tu prueba termina pronto', body, `${APP_URL}/profile`, 'Gestionar mi Suscripción');
    
    // Create in-app notification
    await createNotification({
      toEmail: to,
      title: 'Tu prueba gratis está por terminar',
      message: `Tu periodo de prueba termina el ${formattedDate}. A partir de esa fecha, iniciará tu suscripción mensual automáticamente.`,
      type: 'TRIAL_ENDING',
      link: '/suscripcion'
    });
    
    return sendEmail({ to, subject, html });
}

/**
 * Notifica al usuario que su pago falló y tiene 3 días de gracia para renovar.
 * Incluye la lista completa de beneficios que perderá si no renueva.
 */
export async function sendGracePeriodEmail(
    to: string,
    userName: string,
    planName: string,
    graceDeadline: Date,
    benefits: string[]
) {
    const graceDate = new Intl.DateTimeFormat('es-MX', {
        timeZone: 'America/Mexico_City',
        weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
    }).format(graceDeadline);

    const subject = `⚠️ Problema con tu pago: El cobro de tu plan ${planName} se reintentará mañana`;

    const benefitRows = benefits
        .map(b => safeHtml`<li style="margin-bottom: 6px;">${b}</li>`)
        .join('');

    const body = safeHtml`
      <p>Hola <strong>${userName}</strong>,</p>
      <p>Tu pago del plan <strong>${planName}</strong> no pudo procesarse.</p>
      <p>El sistema intentará realizar el cobro nuevamente en <strong>1 día</strong>. Hasta que el pago se acredite, los beneficios de tu plan de pago quedan en pausa. Tus datos se conservan.</p>

      <div class="quote" style="text-align: center; font-weight: bold; font-size: 16px;">
        Fecha límite para renovar:<br/>
        <span style="font-size: 20px; color: #d97706;">${graceDate}</span>
      </div>

      <p><strong>Beneficios que siguen en pausa y recuperarás al renovar:</strong></p>
      <ul style="padding-left: 20px; color: #333;">
        ${raw(benefitRows)}
      </ul>

      <p style="color: #6b7280; font-size: 14px;">
        💾 <strong>Tus datos están seguros:</strong> Tus fotos, reseñas, catálogo y vacantes se conservarán de forma segura aunque pases al plan gratuito. Podrás recuperarlos en cualquier momento al renovar tu suscripción.
      </p>

      <p>Haz clic en el botón de abajo para renovar tu plan ahora mismo:</p>
    `;

    const html = getHtmlTemplate(
        `⚠️ Tu plan ${planName} requiere atención`,
        body,
        `${APP_URL}/suscripcion`,
        'Renovar mi Plan Ahora'
    );

    return sendEmail({ to, subject, html });
}

/**
 * Notifica al usuario que su suscripción ha sido cancelada y fue degradado al plan gratuito.
 */
export async function sendSubscriptionDowngradedEmail(
    to: string,
    userName: string,
    planName: string
) {
    const subject = `Tu plan ${planName} ha sido cancelado`;

    const body = safeHtml`
      <p>Hola <strong>${userName}</strong>,</p>
      <p>El periodo de gracia de tu plan <strong>${planName}</strong> ha terminado y tu cuenta ha pasado automáticamente al <strong>Plan Gratuito</strong>.</p>

      <div class="quote">
        Tu cuenta ahora tiene acceso limitado a las funciones básicas de FyNe. Tus datos (fotos, catálogo, reseñas y vacantes) se han conservado de forma segura.
      </div>

      <p>Si deseas recuperar todos tus beneficios, puedes volver a suscribirte en cualquier momento desde tu perfil. Tu información estará disponible de inmediato.</p>
    `;

    const html = getHtmlTemplate(
        `Plan ${planName} cancelado`,
        body,
        `${APP_URL}/suscripcion`,
        'Volver a Suscribirme'
    );

    return sendEmail({ to, subject, html });
}

export async function sendDemandResponseEmail(
    to: string,
    clientName: string,
    businessName: string,
    requestDescription: string,
    status: 'ACCEPTED' | 'REJECTED',
    responseNote?: string | null
) {
    const isAccepted = status === 'ACCEPTED';
    const subject = isAccepted
        ? `✅ ${businessName} tiene lo que buscas`
        : `Tu solicitud no pudo ser atendida por ${businessName}`;

    const body = safeHtml`
      <p>Hola <strong>${clientName}</strong>,</p>
      <p>${raw(isAccepted
        ? safeHtml`Buenas noticias: <strong>${businessName}</strong> respondió a tu búsqueda.`
        : safeHtml`Lamentamos informarte que <strong>${businessName}</strong> no pudo atender tu solicitud en este momento.`
      )}</p>
      <div class="quote">
        <strong>Tu búsqueda:</strong> ${requestDescription}
      </div>
      ${raw(responseNote ? safeHtml`
      <p><strong>Respuesta del negocio:</strong></p>
      <div class="quote">${responseNote}</div>
      ` : '')}
      ${raw(isAccepted
        ? `<p>Puedes contactarlos directamente a través de la plataforma.</p>`
        : `<p>Te invitamos a explorar otros negocios que puedan ayudarte.</p>`
      )}
    `;

    const html = getHtmlTemplate(
        isAccepted ? `¡${businessName} puede ayudarte!` : 'Solicitud no atendida',
        body,
        `${APP_URL}/notifications`,
        isAccepted ? 'Ver Respuesta' : 'Buscar Otros Negocios'
    );

    return sendEmail({ to, subject, html });
}
