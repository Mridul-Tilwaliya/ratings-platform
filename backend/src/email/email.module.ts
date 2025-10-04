// backend/src/email/email.module.ts
import { Global, Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { EmailService } from './email.service';
import { EmailTemplateService } from './email-template.service';
import { EmailController } from './email.controller';

@Global()
@Module({
  imports: [ConfigModule],
  providers: [EmailService, EmailTemplateService],
  controllers: [EmailController],
  exports: [EmailService, EmailTemplateService],
})
export class EmailModule {}