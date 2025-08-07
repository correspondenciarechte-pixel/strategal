import { Test, TestingModule } from '@nestjs/testing';
import { UserAccessTokensService } from './user-access-tokens.service';

describe('UserAccessTokensService', () => {
  let service: UserAccessTokensService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [UserAccessTokensService],
    }).compile();

    service = module.get<UserAccessTokensService>(UserAccessTokensService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
