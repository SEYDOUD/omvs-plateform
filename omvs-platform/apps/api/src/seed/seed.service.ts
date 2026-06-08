import { Injectable, OnApplicationBootstrap, Logger } from '@nestjs/common';
import { UsersService } from '../users/users.service';
import { Role } from '../users/schemas/user.schema';
import * as bcrypt from 'bcrypt';

@Injectable()
export class SeedService implements OnApplicationBootstrap {
  private readonly logger = new Logger(SeedService.name);

  constructor(private usersService: UsersService) {}

  async onApplicationBootstrap() {
    await this.seedDemoAccounts();
  }

  private async seedDemoAccounts() {
    const accounts = [
      {
        email: 'admin@omvs.org',
        password: 'admin123',
        role: Role.ADMIN,
        firstName: 'Admin',
        lastName: 'OMVS',
      },
      {
        email: 'doc@omvs.org',
        password: 'doc123',
        role: Role.DOCUMENTALISTE,
        firstName: 'Documentaliste',
        lastName: 'OMVS',
      },
    ];

    for (const account of accounts) {
      const exists = await this.usersService.existsByEmail(account.email);
      if (!exists) {
        const hashed = await bcrypt.hash(account.password, 12);
        await this.usersService.create({ ...account, password: hashed });
        this.logger.log(`Compte créé : ${account.email} (${account.role})`);
      }
    }
  }
}
