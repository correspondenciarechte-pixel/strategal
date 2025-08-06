import { IsNumber, IsString } from "class-validator";

export class PinDto {
 
    @IsNumber()
    readonly pin: number;

    @IsString()
    readonly email: string;

}
