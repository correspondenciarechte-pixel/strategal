import { BadRequestException, Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PayloadDto } from './dto/payload.dto';
import { Repository } from 'typeorm';
import { UserAccessToken } from './user-access-tokens.entity';
import { InjectRepository } from '@nestjs/typeorm';

@Injectable()
export class UserAccessTokensService {

    constructor( 
      @InjectRepository(UserAccessToken)
      private readonly tokenRepository: Repository<UserAccessToken>,
      private readonly jwtService: JwtService) {}

    async GenerateToken(payload: PayloadDto): Promise<string> {
      try {
        const token = this.jwtService.sign(payload);
        const ttlSeconds = 5 * 60 * 60;
        const expiresAt = new Date(Date.now() + (ttlSeconds * 1000));
        
        const newAccesstoken = {
          token, 
          userId: payload.id,
          created: new Date(),
          ttl: expiresAt.toISOString(),
          active: true
        }
         const newToken = this.tokenRepository.create(newAccesstoken);
        await this.tokenRepository.save(newToken)
        return token
      } catch(error){
        throw new BadRequestException(error.message);
      }
       
      }

      async VerifyToken(token: string): Promise<any> {
        try {
          const findToken = await this.FindTokenInDatabase(token);
          if (!this.IsTokenValid(findToken)) {
            return false;
          }
          
          if (this.IsTokenExpired(findToken)) {
            await this.MarkTokenAsInactive(findToken);
            return false;
          }
          
          return true;
        } catch (error) {
          throw new BadRequestException(error.message);
        }
      }

       async FindTokenInDatabase(token: string): Promise<UserAccessToken | null> {
        return await this.tokenRepository.findOne({ where: { token: token } });
      }

      private IsTokenValid(token: UserAccessToken | null): boolean {
        return token !== null && token.active === true;
      }

      private IsTokenExpired(token: UserAccessToken | null): boolean {
        if (!token || !token.ttl) {
          return false;
        }
        
        const now = new Date();
        const expiresAt = new Date(token.ttl);
        return now > expiresAt;
      }

      private async MarkTokenAsInactive(token: UserAccessToken): Promise<void> {
        token.active = false;
        await this.tokenRepository.save(token);
      }

      async InvalidateToken(token:string){
        try {
          const findToken = await this.tokenRepository.findOne( { where: { token: token } });
            if (findToken.active) {
              findToken.active = false
              await this.tokenRepository.save(findToken);  
            }
            return findToken
        } catch (error) {
           throw new BadRequestException(error.message);
        }

      }

      async InvalidateAllUserTokens(userId: number): Promise<number> {
        try {
          const result = await this.tokenRepository
            .createQueryBuilder()
            .update(UserAccessToken)
            .set({ active: false })
            .where('userId = :userId AND active = :active', { 
              userId: userId, 
              active: true 
            })
            .execute();
          
          return result.affected || 0;
        } catch (error) {
          throw new BadRequestException(error.message);
        }
      }

      async CleanupExpiredTokens(): Promise<number> {
        try {
          const expiredTokens = await this.FindExpiredTokens();
          const cleanedCount = await this.MarkTokensAsInactive(expiredTokens);
          return cleanedCount;
        } catch (error) {
          throw new BadRequestException(error.message);
        }
      }

      private async FindExpiredTokens(): Promise<UserAccessToken[]> {
        const now = new Date();
        return await this.tokenRepository
          .createQueryBuilder('token')
          .where('token.ttl < :now AND token.active = :active', { 
            now: now.toISOString(), 
            active: true 
          })
          .getMany();
      }
      private async MarkTokensAsInactive(tokens: UserAccessToken[]): Promise<number> {
        if (tokens.length === 0) {
          return 0;
        }

        const tokenIds = tokens.map(token => token.id);
        const result = await this.tokenRepository
          .createQueryBuilder()
          .update(UserAccessToken)
          .set({ active: false })
          .where('id IN (:...ids)', { ids: tokenIds })
          .execute();

        return result.affected || 0;
      }
      
}
