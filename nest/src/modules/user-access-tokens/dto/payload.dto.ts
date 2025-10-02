import { IsNumber, IsObject, IsString } from "class-validator";
import { Role } from "src/modules/role/role.entity";

export class PayloadDto {
 
    @IsString()
    readonly username: string;

    @IsNumber()
    readonly id: number;

    @IsObject()
    readonly role: Role;

}
