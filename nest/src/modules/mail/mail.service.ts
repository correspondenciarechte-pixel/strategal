import { Injectable } from '@nestjs/common';
import * as sgMail from '@sendgrid/mail';

@Injectable()
export class MailService {
  constructor() {
    sgMail.setApiKey(process.env.SENDGRID_API_KEY);
  }

  async sendEmail(to: string[] | string, subject: string, text: string, html?: string) {
  const msg = {
    to,
    from: process.env.SENDGRID_EMAIL_FROM,
    subject,
    text,
    html: html || `<p>${text}</p>`,
  };

  try {
    await sgMail.send(msg);
    console.log(`Correo enviado a ${to}`);
    return { message: 'Correo enviado correctamente' };
  } catch (error) {
    console.error('Error enviando correo:', error);
    throw error;
  }
  }
}
