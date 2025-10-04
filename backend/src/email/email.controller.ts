// backend/src/email/email.controller.ts
import { Controller, Get, Post, Body, Query, UseGuards } from '@nestjs/common';
import { EmailService } from './email.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { UserRole } from '../users/entities/user.entity';

@Controller('email')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN)
export class EmailController {
  constructor(private readonly emailService: EmailService) {}

  @Get('status')
  async getEmailStatus() {
    const connectionStatus = await this.emailService.verifyConnection();
    const configStatus = this.emailService.getConfigurationStatus();
    
    return {
      ...connectionStatus,
      ...configStatus,
      timestamp: new Date().toISOString(),
    };
  }

  @Post('test')
  async sendTestEmail(@Body() body: { email?: string }) {
    return this.emailService.testEmail(body.email);
  }

  @Get('config')
  async getEmailConfig() {
    // Return basic config status without sensitive data
    const status = this.emailService.getConfigurationStatus();
    return {
      mode: status.mode,
      isConfigured: status.isConfigured,
      timestamp: new Date().toISOString(),
    };
  }
}