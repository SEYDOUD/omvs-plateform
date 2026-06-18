import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { RedisModule } from './redis/redis.module';
import { SeedModule } from './seed/seed.module';
import { MigrationModule } from './migration/migration.module';
import { DocumentsModule } from './documents/documents.module';
import { SearchModule } from './search/search.module';
import { CollectionsModule } from './collections/collections.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),

    MongooseModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: (config: ConfigService) => ({
        uri: config.get<string>('MONGODB_URI'),
        dbName: config.get<string>('MONGO_DB', 'omvs_db'),
      }),
      inject: [ConfigService],
    }),

    RedisModule,
    UsersModule,
    AuthModule,
    SeedModule,
    MigrationModule,
    DocumentsModule,
    SearchModule,
    CollectionsModule,
  ],
})
export class AppModule {}
