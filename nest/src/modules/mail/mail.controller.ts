import { Body, Controller, Post } from '@nestjs/common';
import { MailService } from './mail.service';
import { Public } from '../user-access-tokens/jwt-public';
import { SendMailDto } from './dto/send-mail.dto';
import { ApiBearerAuth } from '@nestjs/swagger';

@Controller('mail')
export class MailController {
  constructor(private readonly mailService: MailService) {}

  @ApiBearerAuth()
  @Public()
  @Post('send')
  async SendMail(@Body() sendMailDto: SendMailDto) {
    const { to, subject, text } = sendMailDto;
    return await this.mailService.SendEmail(to, subject, text);
  }
}
