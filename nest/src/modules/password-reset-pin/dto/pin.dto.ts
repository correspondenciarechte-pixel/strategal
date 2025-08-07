import { IsString, Length } from "class-validator";

export class PinDto {
 
    @IsString()
    @Length(4, 6, { message: 'PIN must be between 4 and 6 characters' })
    readonly pin: string;

    @IsString()
    readonly email: string;

}
