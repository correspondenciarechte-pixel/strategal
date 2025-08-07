import { Body, Controller, Post } from '@nestjs/common';
import { Public } from '../user-access-tokens/jwt-public';
import { PinDto } from './dto/pin.dto';
import { PasswordResetPinService } from './password-reset-pin.service';

@Controller('password-dreset-pin')
export class PasswordResetPinController {
    constructor(private readonly passwordResetService: PasswordResetPinService) {}

     @Public()
    @Post('/VerifyPin')
    Login(@Body() pin: PinDto) {
        return this.passwordResetService.VerifyPin(pin)
    }
}
