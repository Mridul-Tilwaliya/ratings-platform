// backend/src/prisma/prisma.module.ts
import { Global, Module, OnModuleInit } from '@nestjs/common';
import { PrismaService } from './prisma.service';
import { DatabaseValidationsService } from './database-validations.service';
import { DatabaseSeedService } from './database-seed.service';
import { DatabaseHealthIndicator } from './database-health.indicator';

@Global()
@Module({
  providers: [
    PrismaService,
    DatabaseValidationsService,
    DatabaseSeedService,
    DatabaseHealthIndicator,
  ],
  exports: [
    PrismaService,
    DatabaseValidationsService,
    DatabaseSeedService,
    DatabaseHealthIndicator,
  ],
})
export class PrismaModule implements OnModuleInit {
  constructor(private readonly seedService: DatabaseSeedService) {}

  async onModuleInit() {
    // Optional: Auto-seed in development
    if (process.env.NODE_ENV === 'development') {
      await this.seedService.seedIfEmpty();
    }
  }
}