import { Body, Controller, Post } from '@nestjs/common';
import { Public } from './jwt-public';
import { UserAccessTokensService } from './user-access-tokens.service';

@Controller('UserAccessTokens')
export class UserAccessTokensController {
    constructor(private readonly userAccessTokenService: UserAccessTokensService) {}

    @Post('/VerifyToken')
    VerifyToken(@Body() token: string) {
    return this.userAccessTokenService.VerifyToken(token);
    }

    @Post('/CleanupExpiredTokens')
    async CleanupExpiredTokens() {
        const cleanedCount = await this.userAccessTokenService.CleanupExpiredTokens();
        return {
            success: true,
            message: `Cleaned up ${cleanedCount} expired tokens`,
            cleanedCount,
            timestamp: new Date().toISOString()
        };
    }

}
