import { Test, TestingModule } from '@nestjs/testing';
import { UserAccessTokensController } from './user-access-tokens.controller';

describe('UserAccessTokensController', () => {
  let controller: UserAccessTokensController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [UserAccessTokensController],
    }).compile();

    controller = module.get<UserAccessTokensController>(UserAccessTokensController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
