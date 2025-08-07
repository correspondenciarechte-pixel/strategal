import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { UsersService } from './users.service';
import { User } from './users.entity';
import { Repository } from 'typeorm';

describe('UsersService', () => {
  let service: UsersService;
  let userRepository: Repository<User>;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsersService,
        {
          provide: getRepositoryToken(User),
          useClass: Repository,
        },
      ],
    }).compile();

    service = module.get<UsersService>(UsersService);
    userRepository = module.get<Repository<User>>(getRepositoryToken(User));
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('CreateUser', () => {
    it('should create a user and return { result: true } if the user does not exist', async () => {
      jest.spyOn(userRepository, 'findOne').mockResolvedValueOnce(undefined);
      jest.spyOn(userRepository, 'create').mockReturnValueOnce({
        username: 'testuser',
        email: 'test@example.com',
        password: 'hashedpassword',
      } as any); 
      jest.spyOn(userRepository, 'save').mockResolvedValueOnce(undefined);

      const result = await service.CreateUser({
        username: 'testuser',
        email: 'test@example.com',
        password: 'password',
      });

      expect(result).toEqual({ result: true });
    });

    it('should return { result: false } if the user already exists', async () => {
      jest.spyOn(userRepository, 'findOne').mockResolvedValueOnce({
        username: 'existinguser',
        email: 'existing@example.com',
        password: 'hashedpassword',
      } as any); // Aquí, ajusta el contenido según tu entidad User

      const result = await service.CreateUser({
        username: 'existinguser',
        email: 'existing@example.com',
        password: 'password',
      });

      expect(result).toEqual({ result: false });
    });

    it('should throw an error if an exception occurs during user creation', async () => {
      jest.spyOn(userRepository, 'findOne').mockImplementationOnce(() => {
        throw new Error('Mocked error');
      });

      await expect(
        service.CreateUser({
          username: 'testuser',
          email: 'test@example.com',
          password: 'password',
        }),
      ).rejects.toThrowError('Error creating user');
    });
  });
});
