import { IsString, IsEmail, MinLength, MaxLength } from "class-validator";

export class CreateUserDto {
 
    @IsString()
    @MinLength(3)
    @MaxLength(50)
    readonly username: string;

    @IsString()
    @MinLength(2)
    @MaxLength(100)
    readonly name: string;

    @IsEmail()
    readonly email: string;

    @IsString()
    @MinLength(8)
    readonly password: string;
}
