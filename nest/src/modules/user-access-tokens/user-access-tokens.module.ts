import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UserAccessTokensController } from './user-access-tokens.controller';
import { UserAccessTokensService } from './user-access-tokens.service';
import { JwtModule } from '@nestjs/jwt';
import { jwtConstants } from './jwt-constants';
import { AuthGuard } from './jwt.guard';
import { UserAccessToken } from './user-access-tokens.entity';


@Module({
    imports: [
        TypeOrmModule.forFeature([UserAccessToken]),
        JwtModule.register({
            global: true,
            secret: jwtConstants.secret,
            signOptions: { expiresIn: '5h' },
        }),
    ],
    controllers: [UserAccessTokensController],
    providers: [
        UserAccessTokensService,
        AuthGuard
    ],
    exports: [
        JwtModule,
        UserAccessTokensService,
        AuthGuard 
    ],
})
export class UserAccessTokensModule {}
