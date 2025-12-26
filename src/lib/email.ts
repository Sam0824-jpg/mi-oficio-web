import { Resend } from 'resend';

const resend = new Resend(process.env.RESEND_API_KEY || 're_123456789'); // Default mock key to prevent crash on init

const IS_PRODUCTION = process.env.NODE_ENV === 'production';
const HAS_KEY = !!process.env.RESEND_API_KEY;
const APP_URL = process.env.NEXT_PUBLIC_APP_URL || 'https://fyne.mx';

/**
 * Generates a professional HTML email template.
 */
export function getHtmlTemplate(title: string, bodyContent: string, ctaLink?: string, ctaText?: string, logoUrl?: string | null) {
  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>${title}</title>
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
        .business-logo { display: block; width: 64px; height: 64px; border-radius: 50%; object-fit: cover; margin: 0 auto 16px auto; border: 1px solid #eee; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <img src="${APP_URL}/3.png" alt="FyNe" style="max-width: 120px; height: auto;" />
        </div>
        <div class="content">
          ${logoUrl ? `<img src="${logoUrl}" alt="Logo" class="business-logo" />` : ''}
          <h2>${title}</h2>
          ${bodyContent}
          ${ctaLink ? `<div style="text-align: center;"><a href="${ctaLink}" class="cta-button">${ctaText || 'Ver Detalles'}</a></div>` : ''}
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
    console.log(`
    [MOCK EMAIL] 
    To: ${to}
    Subject: ${subject}
    HTML Preview: ${html.substring(0, 200)}...
    (Add RESEND_API_KEY to .env to send real emails)
    `);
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
    console.error('Error sending email:', error);
    return { success: false, error };
  }
}

export async function sendNewApplicationEmail(to: string, applicantName: string, jobTitle: string) {
  const subject = `Nueva postulación para ${jobTitle}`;
  const body = `
    <p><strong>${applicantName}</strong> se ha postulado para tu vacante de <strong>${jobTitle}</strong>.</p>
    <p>Ingresa a tu panel para revisar su perfil completo y gestionar la solicitud.</p>
  `;
  const html = getHtmlTemplate('¡Tienes un nuevo candidato!', body, `${APP_URL}/empleos`, 'Ver Postulaciones');
  return sendEmail({ to, subject, html });
}

export async function sendApplicationStatusEmail(to: string, applicantName: string, jobTitle: string, status: string, logoUrl?: string | null) {
  const isAccepted = status === 'ACCEPTED';
  const subject = `Actualización de tu postulación: ${jobTitle}`;
  
  const body = `
    <p>Hola <strong>${applicantName}</strong>,</p>
    <p>El estado de tu postulación para <strong>${jobTitle}</strong> ha cambiado.</p>
    <p>Nuevo estado: <strong style="color: ${isAccepted ? '#10b981' : '#ef4444'}">${isAccepted ? 'ACEPTADA' : 'RECHAZADA'}</strong></p>
    ${isAccepted ? '<p>¡Felicidades! El empleador se pondrá en contacto contigo pronto.</p>' : '<p>Gracias por tu interés. Te deseamos éxito en tus futuras búsquedas.</p>'}
  `;
  const html = getHtmlTemplate('Estado de Postulación Actualizado', body, `${APP_URL}/mis-postulaciones`, 'Ver Mis Postulaciones', logoUrl);
  return sendEmail({ to, subject, html });
}

export async function sendServiceRequestEmail(to: string, clientName: string, serviceTitle: string, description: string) {
  const subject = `Nueva solicitud de servicio: ${serviceTitle}`;
  const body = `
    <p><strong>${clientName}</strong> está interesado en tus servicios de <strong>${serviceTitle}</strong>.</p>
    <p><strong>Detalles de la solicitud:</strong></p>
    <div class="quote">
      ${description}
    </div>
    <p>Ingresa a tu panel para responder o contactar al cliente.</p>
  `;
  const html = getHtmlTemplate('¡Nueva Solicitud de Servicio!', body, `${APP_URL}/profile`, 'Gestionar Solicitudes');
  return sendEmail({ to, subject, html });
}

export async function sendNewMessageEmail(to: string, senderName: string, messagePreview: string) {
  const subject = `Nuevo mensaje de ${senderName}`;
  const body = `
    <p><strong>${senderName}</strong> te ha enviado un mensaje:</p>
    <div class="quote">
      ${messagePreview}
    </div>
    <p>No dejes esperando a tu cliente/profesional. Responde ahora mismo.</p>
  `;
  const html = getHtmlTemplate('¡Tienes un mensaje nuevo!', body, `${APP_URL}/messages`, 'Ir al Chat');
  return sendEmail({ to, subject, html });
}

export async function sendNewPostEmail(to: string, oficioName: string, postPreview: string, postId: number, logoUrl?: string | null) {
  const subject = `Nueva publicación de ${oficioName}`;
  const body = `
    <p><strong>${oficioName}</strong> ha compartido una nueva actualización:</p>
    <div class="quote">
      ${postPreview.length > 100 ? postPreview.substring(0, 100) + '...' : postPreview}
    </div>
    <p>Entra para verla completa e interactuar.</p>
  `;
  const html = getHtmlTemplate('Nueva Publicación', body, `${APP_URL}/posts/${postId}`, 'Ver Publicación', logoUrl);
  return sendEmail({ to, subject, html });
}

export async function sendNewJobEmail(to: string, oficioName: string, jobTitle: string, jobId: number, logoUrl?: string | null) {
  const subject = `Nueva vacante en ${oficioName}: ${jobTitle}`;
  const body = `
    <p><strong>${oficioName}</strong> está buscando talento:</p>
    <h2>${jobTitle}</h2>
    <p>Si cumples con el perfil, no dudes en postularte.</p>
  `;
  const html = getHtmlTemplate('Oportunidad de Empleo', body, `${APP_URL}/empleos`, 'Ver Vacante', logoUrl); // Directing to main job board or specific job if detail page exists
  return sendEmail({ to, subject, html });
}

export async function sendRequestRejectedEmail(to: string, clientName: string, serviceTitle: string, userMessage?: string, logoUrl?: string | null) {
    const subject = `Actualización de solicitud: ${serviceTitle}`;
    const body = `
      <p>Hola <strong>${clientName}</strong>,</p>
      <p>Lamentamos informarte que tu solicitud de servicio para <strong>${serviceTitle}</strong> no ha podido ser aceptada en esta ocasión.</p>
      ${userMessage ? `<p>Mensaje del profesional: "${userMessage}"</p>` : ''}
      <p>Te invitamos a buscar otros profesionales en la plataforma que puedan ayudarte.</p>
    `;
    const html = getHtmlTemplate('Solicitud Rechazada', body, `${APP_URL}/categorias`, 'Buscar otros profesionales', logoUrl);
    return sendEmail({ to, subject, html });
}

export async function sendServiceScheduledEmail(to: string, ownerName: string, clientName: string, serviceTitle: string, date: Date, logoUrl?: string | null) {
    const subject = `¡Cita Confirmada! - ${serviceTitle}`;
    const formattedDate = date.toLocaleDateString('es-MX', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' });
    
    const body = `
      <p>Hola <strong>${ownerName}</strong>,</p>
      <p>¡Buenas noticias! El cliente <strong>${clientName}</strong> ha aceptado tu propuesta y ha confirmado la cita.</p>
      
      <div class="quote">
        <strong>Servicio:</strong> ${serviceTitle}<br/>
        <strong>Fecha Agendada:</strong> ${formattedDate}
      </div>
      
      <p>Te recomendamos ponerte en contacto con el cliente si necesitas ultimar detalles.</p>
    `;
    const html = getHtmlTemplate('¡Cita Agendada!', body, `${APP_URL}/agenda`, 'Ver mi Agenda', logoUrl);
    return sendEmail({ to, subject, html });
}

/**
 * Send an email using Resend.
 * If no API key is present (dev mode), it logs the email to console instead.
 */
async function sendEmail({ to, subject, html }: { to: string; subject: string; html: string }) {
  if (!HAS_KEY) {
    console.log(`
    [MOCK EMAIL] 
    To: ${to}
    Subject: ${subject}
    HTML Preview: ${html.substring(0, 200)}...
    (Add RESEND_API_KEY to .env to send real emails)
    `);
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
    console.error('Error sending email:', error);
    return { success: false, error };
  }
}

export async function sendNewApplicationEmail(to: string, applicantName: string, jobTitle: string) {
  const subject = `Nueva postulación para ${jobTitle}`;
  const body = `
    <p><strong>${applicantName}</strong> se ha postulado para tu vacante de <strong>${jobTitle}</strong>.</p>
    <p>Ingresa a tu panel para revisar su perfil completo y gestionar la solicitud.</p>
  `;
  const html = getHtmlTemplate('¡Tienes un nuevo candidato!', body, `${APP_URL}/empleos`, 'Ver Postulaciones');
  return sendEmail({ to, subject, html });
}

export async function sendApplicationStatusEmail(to: string, applicantName: string, jobTitle: string, status: string) {
  const isAccepted = status === 'ACCEPTED';
  const subject = `Actualización de tu postulación: ${jobTitle}`;
  
  const body = `
    <p>Hola <strong>${applicantName}</strong>,</p>
    <p>El estado de tu postulación para <strong>${jobTitle}</strong> ha cambiado.</p>
    <p>Nuevo estado: <strong style="color: ${isAccepted ? '#10b981' : '#ef4444'}">${isAccepted ? 'ACEPTADA' : 'RECHAZADA'}</strong></p>
    ${isAccepted ? '<p>¡Felicidades! El empleador se pondrá en contacto contigo pronto.</p>' : '<p>Gracias por tu interés. Te deseamos éxito en tus futuras búsquedas.</p>'}
  `;
  const html = getHtmlTemplate('Estado de Postulación Actualizado', body, `${APP_URL}/mis-postulaciones`, 'Ver Mis Postulaciones');
  return sendEmail({ to, subject, html });
}

export async function sendServiceRequestEmail(to: string, clientName: string, serviceTitle: string, description: string) {
  const subject = `Nueva solicitud de servicio: ${serviceTitle}`;
  const body = `
    <p><strong>${clientName}</strong> está interesado en tus servicios de <strong>${serviceTitle}</strong>.</p>
    <p><strong>Detalles de la solicitud:</strong></p>
    <div class="quote">
      ${description}
    </div>
    <p>Ingresa a tu panel para responder o contactar al cliente.</p>
  `;
  const html = getHtmlTemplate('¡Nueva Solicitud de Servicio!', body, `${APP_URL}/profile`, 'Gestionar Solicitudes');
  return sendEmail({ to, subject, html });
}

export async function sendNewMessageEmail(to: string, senderName: string, messagePreview: string) {
  const subject = `Nuevo mensaje de ${senderName}`;
  const body = `
    <p><strong>${senderName}</strong> te ha enviado un mensaje:</p>
    <div class="quote">
      ${messagePreview}
    </div>
    <p>No dejes esperando a tu cliente/profesional. Responde ahora mismo.</p>
  `;
  const html = getHtmlTemplate('¡Tienes un mensaje nuevo!', body, `${APP_URL}/messages`, 'Ir al Chat');
  return sendEmail({ to, subject, html });
}

export async function sendNewPostEmail(to: string, oficioName: string, postPreview: string, postId: number) {
  const subject = `Nueva publicación de ${oficioName}`;
  const body = `
    <p><strong>${oficioName}</strong> ha compartido una nueva actualización:</p>
    <div class="quote">
      ${postPreview.length > 100 ? postPreview.substring(0, 100) + '...' : postPreview}
    </div>
    <p>Entra para verla completa e interactuar.</p>
  `;
  const html = getHtmlTemplate('Nueva Publicación', body, `${APP_URL}/posts/${postId}`, 'Ver Publicación');
  return sendEmail({ to, subject, html });
}

export async function sendNewJobEmail(to: string, oficioName: string, jobTitle: string, jobId: number) {
  const subject = `Nueva vacante en ${oficioName}: ${jobTitle}`;
  const body = `
    <p><strong>${oficioName}</strong> está buscando talento:</p>
    <h2>${jobTitle}</h2>
    <p>Si cumples con el perfil, no dudes en postularte.</p>
  `;
  const html = getHtmlTemplate('Oportunidad de Empleo', body, `${APP_URL}/empleos`, 'Ver Vacante'); // Directing to main job board or specific job if detail page exists
  return sendEmail({ to, subject, html });
}

export async function sendRequestRejectedEmail(to: string, clientName: string, serviceTitle: string, userMessage?: string) {
    const subject = `Actualización de solicitud: ${serviceTitle}`;
    const body = `
      <p>Hola <strong>${clientName}</strong>,</p>
      <p>Lamentamos informarte que tu solicitud de servicio para <strong>${serviceTitle}</strong> no ha podido ser aceptada en esta ocasión.</p>
      ${userMessage ? `<p>Mensaje del profesional: "${userMessage}"</p>` : ''}
      <p>Te invitamos a buscar otros profesionales en la plataforma que puedan ayudarte.</p>
    `;
    const html = getHtmlTemplate('Solicitud Rechazada', body, `${APP_URL}/categorias`, 'Buscar otros profesionales');
    return sendEmail({ to, subject, html });
}

export async function sendServiceScheduledEmail(to: string, ownerName: string, clientName: string, serviceTitle: string, date: Date) {
    const subject = `¡Cita Confirmada! - ${serviceTitle}`;
    const formattedDate = date.toLocaleDateString('es-MX', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' });
    
    const body = `
      <p>Hola <strong>${ownerName}</strong>,</p>
      <p>¡Buenas noticias! El cliente <strong>${clientName}</strong> ha aceptado tu propuesta y ha confirmado la cita.</p>
      
      <div class="quote">
        <strong>Servicio:</strong> ${serviceTitle}<br/>
        <strong>Fecha Agendada:</strong> ${formattedDate}
      </div>
      
      <p>Te recomendamos ponerte en contacto con el cliente si necesitas ultimar detalles.</p>
    `;
    const html = getHtmlTemplate('¡Cita Agendada!', body, `${APP_URL}/agenda`, 'Ver mi Agenda');
    return sendEmail({ to, subject, html });
}
