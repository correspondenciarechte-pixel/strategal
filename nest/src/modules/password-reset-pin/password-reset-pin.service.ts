import { Injectable, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { PasswordResetPin } from './password-reset-pin.entity';
import { Repository } from 'typeorm';
import { PinDto } from './dto/pin.dto';
import * as moment from 'moment-timezone';
import { MailService } from '../mail/mail.service'; // Importar el MailService


@Injectable()
export class PasswordResetPinService {
    constructor(
        @InjectRepository(PasswordResetPin)
        private readonly userRepository: Repository<PasswordResetPin>
        ,private readonly mailService: MailService
      ) {}

    // ✅ Jarabesoft Standard: English method names and error handling
    async SavePin(pinData: { pin: string; email: string; expDate: string }) {
        try {
            const newPin = this.userRepository.create(pinData);
            await this.userRepository.save(newPin);
            
            return await this.SendEmail(pinData.email, pinData.pin, pinData.expDate);
        } catch (error) {
            throw new BadRequestException(error.message || 'Failed to save PIN');
        }
    }

    async SendEmail(email: string, pin: string, expDate: string) {
        try {
            const subject = 'Tu PIN de verificación';
            const text = `Tu PIN es: ${pin}. Válido hasta: ${expDate}`;
            const html = `
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                    <h2 style="color: #333;">PIN de Verificación</h2>
                    <p>Hola</p>
                    <p>Tu PIN de verificación es:</p>
                    <div style="background-color: #f0f0f0; padding: 20px; text-align: center; margin: 20px 0;">
                        <h1 style="color: #007bff; margin: 0; font-size: 2.5em; letter-spacing: 3px;">${pin}</h1>
                    </div>
                    <p><strong>Fecha de expiración:</strong> ${new Date(expDate).toLocaleString('es-ES')}</p>
                    <p style="color: #666; font-size: 0.9em;">
                        Este PIN es válido por tiempo limitado. No lo compartas con nadie.
                    </p>
                </div>
            `;

            const result = await this.mailService.sendEmail(email, subject, text, html);
            return result;
        } catch (error) {
            console.error('Error enviando PIN por email:', error);
            throw new BadRequestException('Failed to send PIN email');
        }
    }


    async ValidatePin(email: string, pin: string): Promise<boolean> {
        try {
            const foundPin = await this.userRepository.findOne({ 
                where: { email }, 
                order: { id: 'DESC' } 
            });

            if (!foundPin) {
                return false;
            }

            if (pin !== foundPin.pin) {
                return false;
            }

            const today = moment();
            const expirationDate = moment(foundPin.expDate);
            const hasExpired = today.isAfter(expirationDate);

            return !hasExpired;
        } catch (error) {
            throw new BadRequestException(error.message || 'PIN validation failed');
        }
    }

    async InvalidatePin(email: string, pin: string): Promise<boolean> {
        try {
            const foundPin = await this.userRepository.findOne({ 
                where: { email, pin } 
            });

            if (foundPin) {
                await this.userRepository.remove(foundPin);
            }

            return true;
        } catch (error) {
            throw new BadRequestException(error.message || 'Failed to invalidate PIN');
        }
    }

    // ✅ Keep existing method for backward compatibility
    async VerifyPin(pin: PinDto) {
        try {
            const findPin = await this.userRepository.findOne({ 
                where: { email: pin.email }, 
                order: { id: 'DESC' } 
            });

            if (!findPin) {
                throw new Error('Email not found');
            }

            if (pin.pin !== findPin.pin) {
                throw new Error('PIN does not match');
            }

            const today = moment();
            const expirationDate = moment(findPin.expDate);
            const hasExpired = today.isAfter(expirationDate);

            if (hasExpired) {
                throw new Error('PIN has expired');
            }

            return true;
        } catch (error) {
            throw new BadRequestException(error.message);
        }
    }
}
