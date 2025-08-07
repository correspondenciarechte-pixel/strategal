import { Injectable, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { PasswordResetPin } from './password-reset-pin.entity';
import { Repository } from 'typeorm';
import { PinDto } from './dto/pin.dto';
import * as moment from 'moment-timezone';

@Injectable()
export class PasswordResetPinService {
    constructor(
        @InjectRepository(PasswordResetPin)
        private readonly userRepository: Repository<PasswordResetPin>
      ) {}

    // ✅ Jarabesoft Standard: English method names and error handling
    async SavePin(pinData: { pin: string; email: string; expDate: string }) {
        try {
            const newPin = this.userRepository.create(pinData);
            await this.userRepository.save(newPin);
            return this.SendEmail();
        } catch (error) {
            throw new BadRequestException(error.message || 'Failed to save PIN');
        }
    }

    SendEmail() {
        // TODO: Implement email service integration
        return true;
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
