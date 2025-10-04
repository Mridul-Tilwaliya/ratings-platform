// backend/src/email/email.service.ts
import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';
import Mail from 'nodemailer/lib/mailer';
import SMTPTransport from 'nodemailer/lib/smtp-transport';
import { EmailTemplateService } from './email-template.service.js';

export interface EmailOptions {
  to: string;
  subject: string;
  html: string;
  text?: string;
  cc?: string[];
  bcc?: string[];
  attachments?: Mail.Attachment[];
}

export interface EmailVerificationData {
  userEmail: string;
  userName: string;
  verificationUrl: string;
  expiryHours: number;
}

export interface PasswordResetData {
  userEmail: string;
  userName: string;
  resetUrl: string;
  expiryHours: number;
}

export interface RatingNotificationData {
  ownerEmail: string;
  ownerName: string;
  storeName: string;
  rating: number;
  comment?: string;
  customerName: string;
  storeUrl: string;
}

export interface WelcomeData {
  userEmail: string;
  userName: string;
  loginUrl: string;
  role: string;
}

@Injectable()
export class EmailService implements OnModuleInit {
  private readonly logger = new Logger(EmailService.name);
  private transporter: nodemailer.Transporter;
  private isConfigured = false;

  constructor(
    private configService: ConfigService,
    private templateService: EmailTemplateService,
  ) {}

  async onModuleInit() {
    await this.initializeTransporter();
  }

  private async initializeTransporter(): Promise<void> {
    const emailConfig = {
      host: this.configService.get<string>('EMAIL_HOST'),
      port: this.configService.get<number>('EMAIL_PORT') || 587,
      secure: this.configService.get<boolean>('EMAIL_SECURE') || false,
      auth: {
        user: this.configService.get<string>('EMAIL_USER'),
        pass: this.configService.get<string>('EMAIL_PASSWORD'),
      },
      connectionTimeout: 30000, // 30 seconds
      greetingTimeout: 30000,   // 30 seconds
      socketTimeout: 30000,     // 30 seconds
    };

    // Check if email configuration is available
    if (!emailConfig.host || !emailConfig.auth.user || !emailConfig.auth.pass) {
      this.logger.warn('Email configuration incomplete. Email service will run in demo mode.');
      this.setupDemoTransporter();
      return;
    }

    try {
      this.transporter = nodemailer.createTransport(emailConfig);
      
      // Verify connection
      await this.transporter.verify();
      this.isConfigured = true;
      
      this.logger.log('Email transporter configured successfully');
      this.logger.log(`Email service running with: ${emailConfig.auth.user}@${emailConfig.host}:${emailConfig.port}`);
    } catch (error) {
      this.logger.error('Failed to initialize email transporter:', error);
      this.logger.warn('Falling back to demo mode for email service');
      this.setupDemoTransporter();
    }
  }

  private setupDemoTransporter(): void {
    // Create a demo transporter that logs emails instead of sending them
    this.transporter = nodemailer.createTransport({
      streamTransport: true,
      newline: 'unix',
      buffer: true,
    });
    
    // Commenting out the 'log' event listener as it's causing a type error
    // this.transporter.on('log', (log) => {
    //   this.logger.log(`EMAIL DEMO: ${log.message}`);
    // });
    
    this.isConfigured = false;
  }

  async sendVerificationEmail(data: EmailVerificationData): Promise<boolean> {
    const { html, text } = this.templateService.getVerificationEmailTemplate(data);
    
    const emailOptions: EmailOptions = {
      to: data.userEmail,
      subject: 'Verify Your Email - Ratings Platform',
      html,
      text,
    };

    return this.sendEmail(emailOptions);
  }

  async sendPasswordResetEmail(data: PasswordResetData): Promise<boolean> {
    const { html, text } = this.templateService.getPasswordResetEmailTemplate(data);
    
    const emailOptions: EmailOptions = {
      to: data.userEmail,
      subject: 'Password Reset Request - Ratings Platform',
      html,
      text,
    };

    return this.sendEmail(emailOptions);
  }

  async sendRatingNotification(data: RatingNotificationData): Promise<boolean> {
    const { html, text } = this.templateService.getRatingNotificationTemplate(data);
    
    const emailOptions: EmailOptions = {
      to: data.ownerEmail,
      subject: `New Rating Received for ${data.storeName}`,
      html,
      text,
    };

    return this.sendEmail(emailOptions);
  }

  async sendWelcomeEmail(data: WelcomeData): Promise<boolean> {
    const { html, text } = this.templateService.getWelcomeEmailTemplate(data);
    
    const emailOptions: EmailOptions = {
      to: data.userEmail,
      subject: 'Welcome to Ratings Platform!',
      html,
      text,
    };

    return this.sendEmail(emailOptions);
  }

  async sendAdminNotification(subject: string, message: string): Promise<boolean> {
    const adminEmail = this.configService.get<string>('ADMIN_EMAIL');
    if (!adminEmail) {
      this.logger.warn('Admin email not configured for notifications');
      return false;
    }

    const emailOptions: EmailOptions = {
      to: adminEmail,
      subject: `Admin Notification: ${subject}`,
      html: this.templateService.getAdminNotificationTemplate(subject, message),
      text: message,
    };

    return this.sendEmail(emailOptions);
  }

  async sendBulkEmails(emails: EmailOptions[]): Promise<{ sent: number; failed: number }> {
    let sent = 0;
    let failed = 0;

    // Process emails in batches to avoid overwhelming the email service
    const batchSize = 10;
    for (let i = 0; i < emails.length; i += batchSize) {
      const batch = emails.slice(i, i + batchSize);
      
      const results = await Promise.allSettled(
        batch.map(email => this.sendEmail(email))
      );

      results.forEach(result => {
        if (result.status === 'fulfilled' && result.value) {
          sent++;
        } else {
          failed++;
          this.logger.error('Failed to send bulk email:', result.status === 'rejected' ? result.reason : 'Unknown error');
        }
      });

      // Small delay between batches to be respectful to the email service
      if (i + batchSize < emails.length) {
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
    }

    this.logger.log(`Bulk email sending completed: ${sent} sent, ${failed} failed`);
    return { sent, failed };
  }

  private async sendEmail(options: EmailOptions): Promise<boolean> {
    const mailOptions: Mail.Options = {
      from: this.getFromAddress(),
      to: options.to,
      subject: options.subject,
      html: options.html,
      text: options.text,
      cc: options.cc,
      bcc: options.bcc,
      attachments: options.attachments,
    };

    try {
      if (!this.isConfigured) {
        // In demo mode, log the email instead of sending it
        this.logger.log(`DEMO EMAIL: To: ${options.to}, Subject: ${options.subject}`);
        this.logger.debug(`DEMO EMAIL Content: ${options.text || 'HTML content'}`);
        return true;
      }

      const info = await this.transporter.sendMail(mailOptions);
      
      this.logger.log(`Email sent successfully to ${options.to} - Message ID: ${info.messageId}`);
      return true;
    } catch (error) {
      this.logger.error(`Failed to send email to ${options.to}:`, error);
      
      // Log email content for debugging (without sensitive data)
      this.logger.debug(`Failed email details - Subject: ${options.subject}, To: ${options.to}`);
      
      return false;
    }
  }

  private getFromAddress(): string {
    const fromEmail = this.configService.get<string>('EMAIL_FROM') || 'noreply@ratingsplatform.com';
    const fromName = this.configService.get<string>('EMAIL_FROM_NAME') || 'Ratings Platform';
    
    return `"${fromName}" <${fromEmail}>`;
  }

  async verifyConnection(): Promise<{ success: boolean; message: string }> {
    if (!this.transporter) {
      return { success: false, message: 'Email transporter not initialized' };
    }

    try {
      await this.transporter.verify();
      return { 
        success: true, 
        message: this.isConfigured 
          ? 'Email service is properly configured and connected' 
          : 'Email service is running in demo mode' 
      };
    } catch (error) {
      return { 
        success: false, 
        message: `Email connection failed: ${error.message}` 
      };
    }
  }

  getConfigurationStatus(): { isConfigured: boolean; mode: 'production' | 'demo' } {
    return {
      isConfigured: this.isConfigured,
      mode: this.isConfigured ? 'production' : 'demo',
    };
  }

  async testEmail(to?: string): Promise<{ success: boolean; message: string }> {
    const testEmail = to || this.configService.get<string>('ADMIN_EMAIL') || 'test@example.com';
    
    const testData: WelcomeData = {
      userEmail: testEmail,
      userName: 'Test User',
      loginUrl: `${this.configService.get('FRONTEND_URL')}/login`,
      role: 'TEST',
    };

    const success = await this.sendWelcomeEmail(testData);
    
    return {
      success,
      message: success 
        ? `Test email sent successfully to ${testEmail}`
        : `Failed to send test email to ${testEmail}`
    };
  }
}