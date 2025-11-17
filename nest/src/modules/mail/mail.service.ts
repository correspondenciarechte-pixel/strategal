import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import sgMail from '@sendgrid/mail';

@Injectable()
export class MailService {
  private readonly testingRecipient: string;
  private readonly fromEmail: string;

  constructor(private readonly configService: ConfigService) {
    sgMail.setApiKey(this.configService.get<string>('SENDGRID_API_KEY_BACKEND'));
    this.fromEmail = this.configService.get<string>('SENDGRID_EMAIL_FROM_BACKEND');
    this.testingRecipient = this.configService.get<string>('DEV_EMAIL_REDIRECT');
  }

  async SendEmail(
    to: string[],
    subject: string,
    text: string,
    html?: string,
  ) {
    if (!this.testingRecipient) {
      return { message: 'Error: Correo de prueba no configurado.' };
    }

    const msg = {
      // Logica temporal. Esto debe cambiarse
      to: this.testingRecipient,
      from: this.fromEmail,
      subject: subject,
      text: text,
      html: html || `<p>${text}</p>`,
    };

    try {
      await sgMail.send(msg);
      return { message: 'Correo de prueba enviado correctamente' };
    } catch (error) {
      throw error;
    }
  }
}
