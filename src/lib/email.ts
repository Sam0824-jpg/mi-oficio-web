import { Resend } from 'resend';

const resend = new Resend(process.env.RESEND_API_KEY || 're_123456789'); // Default mock key to prevent crash on init

const IS_PRODUCTION = process.env.NODE_ENV === 'production';
const HAS_KEY = !!process.env.RESEND_API_KEY;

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
    HTML: ${html.substring(0, 100)}...
    (Add RESEND_API_KEY to .env to send real emails)
    `);
    return { success: true, id: 'mock-id' };
  }

  try {
    const data = await resend.emails.send({
      from: process.env.EMAIL_FROM || 'Mi Oficio <noreply@fyne.mx>', // Use custom domain or fallback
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
  const html = `
    <h1>¡Tienes un nuevo candidato!</h1>
    <p><strong>${applicantName}</strong> se ha postulado para tu vacante de <strong>${jobTitle}</strong>.</p>
    <p>Ingresa a tu panel para revisar su perfil y solicitud.</p>
    <br/>
    <p>Saludos,<br/>El equipo de Mi Oficio</p>
  `;
  return sendEmail({ to, subject, html });
}

export async function sendApplicationStatusEmail(to: string, applicantName: string, jobTitle: string, status: string) {
  const isAccepted = status === 'ACCEPTED';
  const subject = `Actualización de tu postulación: ${jobTitle}`;
  
  const html = `
    <h1>Hola ${applicantName},</h1>
    <p>El estado de tu postulación para <strong>${jobTitle}</strong> ha cambiado.</p>
    <p>Nuevo estado: <strong style="color: ${isAccepted ? 'green' : 'red'}">${isAccepted ? 'ACEPTADA' : 'RECHAZADA'}</strong></p>
    ${isAccepted ? '<p>¡Felicidades! El empleador se pondrá en contacto contigo pronto.</p>' : '<p>Gracias por tu interés. Te deseamos éxito en tus futuras búsquedas.</p>'}
    <br/>
    <p>Saludos,<br/>El equipo de Mi Oficio</p>
  `;
  return sendEmail({ to, subject, html });
}

export async function sendServiceRequestEmail(to: string, clientName: string, serviceTitle: string, description: string) {
  const subject = `Nueva solicitud de servicio: ${serviceTitle}`;
  const html = `
    <h1>¡Tienes una nueva solicitud de servicio!</h1>
    <p><strong>${clientName}</strong> está interesado en tus servicios de <strong>${serviceTitle}</strong>.</p>
    <p><strong>Descripción de la solicitud:</strong></p>
    <blockquote style="background: #f9f9f9; border-left: 10px solid #ccc; margin: 1.5em 10px; padding: 0.5em 10px;">
      ${description}
    </blockquote>
    <p>Ingresa a tu panel para responder o contactar al cliente.</p>
    <br/>
    <p>Saludos,<br/>El equipo de Mi Oficio</p>
  `;
  return sendEmail({ to, subject, html });
}

export async function sendNewMessageEmail(to: string, senderName: string, messagePreview: string) {
  const subject = `Nuevo mensaje de ${senderName}`;
  const html = `
    <h1>¡Tienes un nuevo mensaje!</h1>
    <p><strong>${senderName}</strong> te ha enviado un mensaje:</p>
    <blockquote style="background: #f9f9f9; border-left: 10px solid #ccc; margin: 1.5em 10px; padding: 0.5em 10px;">
      ${messagePreview}
    </blockquote>
    <p>Ingresa a tu panel de mensajes para responder.</p>
    <br/>
    <p>Saludos,<br/>El equipo de Mi Oficio</p>
  `;
  return sendEmail({ to, subject, html });
}
