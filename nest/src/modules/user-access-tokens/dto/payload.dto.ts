import { IsNumber, IsString } from "class-validator";

export class PayloadDto {
 
    @IsString()
    readonly username: string;

    @IsNumber()
    readonly id: number;

}
