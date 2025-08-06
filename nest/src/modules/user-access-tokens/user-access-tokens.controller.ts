import { Body, Controller, Post } from '@nestjs/common';
import { Public } from './jwt-public';
import { UserAccessTokensService } from './user-access-tokens.service';

@Controller('user-access-tokens')
export class UserAccessTokensController {
    constructor(private readonly userAccessTokenService: UserAccessTokensService) {}

    @Post('/VerifyToken')
    VerifyToken(@Body() token: string) {
    return this.userAccessTokenService.VerifyToken(token);
    }


}
