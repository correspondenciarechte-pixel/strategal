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
        const newAccesstoken = {
          token, 
          userId: payload.id,
          created: new Date(),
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
          // const decoded = this.jwtService.verify(token);
            const findToken = await this.tokenRepository.findOne( { where: { token: token } });
            if (findToken.active) return true
            else return false
        } catch (error) {
          throw new BadRequestException(error.message);
        }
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
      
}
