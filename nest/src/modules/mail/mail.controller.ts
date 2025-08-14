import { Body, Controller, Post } from '@nestjs/common';
import { MailService } from './mail.service';
import { Public } from '../user-access-tokens/jwt-public'
import { SendMailDto } from './dto/send-mail.dto';

@Controller('mail')
export class MailController {
  constructor(private readonly mailService: MailService) {}
  
  // Endpoint normal con JWT, campos rellenables desde Swagger
  @Post('send')
  async sendMail(@Body() sendMailDto: SendMailDto) {
    const { to, subject, text } = sendMailDto;
    return await this.mailService.sendEmail(to, subject, text);
  }

// Endpoint público de prueba, destinatarios fijos
@Public()
@Post('send-test')
async sendTestMail() {
  const to = ['carlosesteban783@gmail.com', 'a21310259@ceti.mx']; 
  const subject = 'Correo de prueba múltiple';
  const text = 'Este es un correo de prueba';
  return await this.mailService.sendEmail(to, subject, text);
  }
}
