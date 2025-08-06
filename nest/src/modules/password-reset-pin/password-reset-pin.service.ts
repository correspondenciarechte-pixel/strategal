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

      async SavePin(pin: object) {
        try {
          this.userRepository.save(pin)
        return this.SendEmail()
        } catch (error) {
           throw new BadRequestException(error.message);
        }
      } 

      SendEmail() {
        return true
      }

      async VerifyPin(pin: PinDto) {
         try {
     const findPin = await this.userRepository.findOne({ where: { email: pin.email }, order: { id: 'DESC' },  });
if (!findPin) throw Error('El correo no fue encontrado')
if (pin.pin != findPin.pin)  throw Error('El código no coincide')
const today = moment();
const expirationDate = moment(findPin.expDate);
const hasExpired = today.isAfter(expirationDate);
if (hasExpired)  throw Error('El código ha expirado')
else return true
     } catch (error) {
           throw new BadRequestException(error.message);
        }
     
      }
}
