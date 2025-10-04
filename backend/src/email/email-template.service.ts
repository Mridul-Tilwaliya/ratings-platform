// backend/src/email/email-template.service.ts
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { 
  EmailVerificationData, 
  PasswordResetData, 
  RatingNotificationData, 
  WelcomeData 
} from './email.service';

@Injectable()
export class EmailTemplateService {
  constructor(private configService: ConfigService) {}

  getVerificationEmailTemplate(data: EmailVerificationData): { html: string; text: string } {
    const frontendUrl = this.configService.get<string>('FRONTEND_URL') || 'http://localhost:3001';
    
    const html = `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Verify Your Email - Ratings Platform</title>
    <style>
        body { 
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; 
            line-height: 1.6; 
            color: #333; 
            margin: 0; 
            padding: 0; 
            background-color: #f9fafb;
        }
        .container { 
            max-width: 600px; 
            margin: 0 auto; 
            background: white; 
            border-radius: 12px; 
            overflow: hidden; 
            box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
        }
        .header { 
            background: linear-gradient(135deg, #f97316, #facc15); 
            padding: 30px 20px; 
            text-align: center; 
            color: white;
        }
        .content { 
            padding: 30px; 
        }
        .button { 
            display: inline-block; 
            background: linear-gradient(135deg, #f97316, #facc15); 
            color: white; 
            padding: 14px 28px; 
            text-decoration: none; 
            border-radius: 8px; 
            font-weight: 600; 
            font-size: 16px;
            margin: 20px 0;
            transition: transform 0.2s, box-shadow 0.2s;
        }
        .button:hover { 
            transform: translateY(-2px); 
            box-shadow: 0 6px 12px rgba(249, 115, 22, 0.3);
        }
        .footer { 
            background: #f8fafc; 
            padding: 20px; 
            text-align: center; 
            color: #6b7280; 
            font-size: 14px;
            border-top: 1px solid #e5e7eb;
        }
        .code { 
            background: #f3f4f6; 
            padding: 15px; 
            border-radius: 6px; 
            margin: 20px 0; 
            text-align: center; 
            font-family: monospace; 
            font-size: 18px; 
            color: #1f2937;
        }
        .warning { 
            background: #fef3c7; 
            border-left: 4px solid #f59e0b; 
            padding: 12px 16px; 
            margin: 20px 0; 
            border-radius: 4px;
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>Verify Your Email</h1>
            <p>Welcome to Ratings Platform!</p>
        </div>
        
        <div class="content">
            <h2>Hello ${data.userName},</h2>
            
            <p>Thank you for registering with Ratings Platform! To complete your registration and start using our platform, please verify your email address by clicking the button below:</p>
            
            <div style="text-align: center;">
                <a href="${data.verificationUrl}" class="button">Verify Email Address</a>
            </div>
            
            <p>Or copy and paste this link into your browser:</p>
            <div class="code">${data.verificationUrl}</div>
            
            <div class="warning">
                <strong>Important:</strong> This verification link will expire in ${data.expiryHours} hours. If you didn't create an account with Ratings Platform, please ignore this email.
            </div>
            
            <p>If you have any questions or need assistance, please don't hesitate to contact our support team.</p>
            
            <p>Best regards,<br>The Ratings Platform Team</p>
        </div>
        
        <div class="footer">
            <p>&copy; ${new Date().getFullYear()} Ratings Platform. All rights reserved.</p>
            <p>This email was sent to ${data.userEmail}. If you believe this was sent in error, please contact us.</p>
        </div>
    </div>
</body>
</html>`;

    const text = `
Verify Your Email - Ratings Platform

Hello ${data.userName},

Thank you for registering with Ratings Platform! To complete your registration and start using our platform, please verify your email address by visiting the following link:

${data.verificationUrl}

This verification link will expire in ${data.expiryHours} hours.

If you didn't create an account with Ratings Platform, please ignore this email.

Best regards,
The Ratings Platform Team

© ${new Date().getFullYear()} Ratings Platform. All rights reserved.
`;

    return { html, text };
  }

  getPasswordResetEmailTemplate(data: PasswordResetData): { html: string; text: string } {
    const html = `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Password Reset - Ratings Platform</title>
    <style>
        body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 0; background-color: #f9fafb; }
        .container { max-width: 600px; margin: 0 auto; background: white; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1); }
        .header { background: linear-gradient(135deg, #ef4444, #f97316); padding: 30px 20px; text-align: center; color: white; }
        .content { padding: 30px; }
        .button { display: inline-block; background: linear-gradient(135deg, #ef4444, #f97316); color: white; padding: 14px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; transition: transform 0.2s; }
        .button:hover { transform: translateY(-2px); }
        .footer { background: #f8fafc; padding: 20px; text-align: center; color: #6b7280; font-size: 14px; border-top: 1px solid #e5e7eb; }
        .warning { background: #fef3c7; border-left: 4px solid #f59e0b; padding: 12px 16px; margin: 20px 0; border-radius: 4px; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>Password Reset Request</h1>
        </div>
        
        <div class="content">
            <h2>Hello ${data.userName},</h2>
            
            <p>We received a request to reset your password for your Ratings Platform account. Click the button below to create a new password:</p>
            
            <div style="text-align: center;">
                <a href="${data.resetUrl}" class="button">Reset Your Password</a>
            </div>
            
            <p>Or copy this link into your browser:</p>
            <div style="background: #f3f4f6; padding: 15px; border-radius: 6px; margin: 20px 0; font-family: monospace; word-break: break-all;">${data.resetUrl}</div>
            
            <div class="warning">
                <strong>Security Notice:</strong> This link will expire in ${data.expiryHours} hour(s). If you didn't request a password reset, please ignore this email and ensure your account is secure.
            </div>
        </div>
        
        <div class="footer">
            <p>&copy; ${new Date().getFullYear()} Ratings Platform</p>
        </div>
    </div>
</body>
</html>`;

    const text = `
Password Reset Request - Ratings Platform

Hello ${data.userName},

We received a request to reset your password for your Ratings Platform account. Visit the following link to create a new password:

${data.resetUrl}

This link will expire in ${data.expiryHours} hour(s).

If you didn't request a password reset, please ignore this email.

Best regards,
The Ratings Platform Team
`;

    return { html, text };
  }

  getRatingNotificationTemplate(data: RatingNotificationData): { html: string; text: string } {
    const stars = '⭐'.repeat(data.rating);
    const commentSection = data.comment ? `
        <div style="background: #f8fafc; padding: 16px; border-radius: 8px; margin: 16px 0; border-left: 4px solid #f97316;">
            <p style="margin: 0; font-style: italic; color: #4b5563;">"${data.comment}"</p>
        </div>
    ` : '';

    const html = `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>New Rating Received - Ratings Platform</title>
    <style>
        body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 0; background-color: #f9fafb; }
        .container { max-width: 600px; margin: 0 auto; background: white; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1); }
        .header { background: linear-gradient(135deg, #10b981, #34d399); padding: 30px 20px; text-align: center; color: white; }
        .content { padding: 30px; }
        .rating { text-align: center; font-size: 24px; margin: 20px 0; }
        .button { display: inline-block; background: linear-gradient(135deg, #10b981, #34d399); color: white; padding: 12px 24px; text-decoration: none; border-radius: 8px; font-weight: 600; }
        .footer { background: #f8fafc; padding: 20px; text-align: center; color: #6b7280; font-size: 14px; border-top: 1px solid #e5e7eb; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>New Store Rating! 🎉</h1>
        </div>
        
        <div class="content">
            <h2>Hello ${data.ownerName},</h2>
            
            <p>Great news! Your store <strong>${data.storeName}</strong> just received a new rating from <strong>${data.customerName}</strong>.</p>
            
            <div class="rating">
                ${stars}<br>
                <strong>${data.rating} out of 5 stars</strong>
            </div>

            ${commentSection}

            <p>This feedback helps you understand your customers better and improve your services. Keep up the great work!</p>
            
            <div style="text-align: center; margin-top: 30px;">
                <a href="${data.storeUrl}" class="button">View Store Dashboard</a>
            </div>
        </div>
        
        <div class="footer">
            <p>&copy; ${new Date().getFullYear()} Ratings Platform</p>
        </div>
    </div>
</body>
</html>`;

    const text = `
New Rating Received - Ratings Platform

Hello ${data.ownerName},

Great news! Your store "${data.storeName}" just received a new rating from ${data.customerName}.

Rating: ${data.rating} out of 5 stars
${data.comment ? `Comment: "${data.comment}"` : ''}

View your store dashboard: ${data.storeUrl}

Best regards,
Ratings Platform Team
`;

    return { html, text };
  }

  getWelcomeEmailTemplate(data: WelcomeData): { html: string; text: string } {
    const roleDescription = this.getRoleDescription(data.role);

    const html = `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Welcome to Ratings Platform!</title>
    <style>
        body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 0; background-color: #f9fafb; }
        .container { max-width: 600px; margin: 0 auto; background: white; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1); }
        .header { background: linear-gradient(135deg, #f97316, #facc15); padding: 40px 20px; text-align: center; color: white; }
        .content { padding: 30px; }
        .feature { background: #f0f9ff; padding: 15px; border-radius: 8px; margin: 10px 0; border-left: 4px solid #0ea5e9; }
        .button { display: inline-block; background: linear-gradient(135deg, #f97316, #facc15); color: white; padding: 14px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; margin: 20px 0; }
        .footer { background: #f8fafc; padding: 20px; text-align: center; color: #6b7280; font-size: 14px; border-top: 1px solid #e5e7eb; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>Welcome to Ratings Platform! 👋</h1>
            <p>We're excited to have you on board</p>
        </div>
        
        <div class="content">
            <h2>Hello ${data.userName},</h2>
            
            <p>Welcome to Ratings Platform! Your account has been successfully created and you're now part of our community.</p>
            
            <div class="feature">
                <h3>Your Role: ${data.role}</h3>
                <p>${roleDescription}</p>
            </div>
            
            <p>Here's what you can do now:</p>
            <ul>
                <li>Explore stores and submit ratings</li>
                <li>Manage your profile and preferences</li>
                <li>Connect with other users and store owners</li>
                <li>Get insights from your ratings and feedback</li>
            </ul>
            
            <div style="text-align: center;">
                <a href="${data.loginUrl}" class="button">Get Started</a>
            </div>
            
            <p>If you have any questions or need help getting started, don't hesitate to reach out to our support team.</p>
            
            <p>Happy rating!<br>The Ratings Platform Team</p>
        </div>
        
        <div class="footer">
            <p>&copy; ${new Date().getFullYear()} Ratings Platform. Transforming customer feedback into business growth.</p>
        </div>
    </div>
</body>
</html>`;

    const text = `
Welcome to Ratings Platform!

Hello ${data.userName},

Welcome to Ratings Platform! Your account has been successfully created and you're now part of our community.

Your Role: ${data.role}
${roleDescription}

Get started by visiting: ${data.loginUrl}

If you have any questions or need help getting started, don't hesitate to reach out to our support team.

Happy rating!
The Ratings Platform Team

© ${new Date().getFullYear()} Ratings Platform
`;

    return { html, text };
  }

  getAdminNotificationTemplate(subject: string, message: string): string {
    return `
<!DOCTYPE html>
<html>
<head>
    <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .alert { background: #fef2f2; border: 1px solid #fecaca; padding: 15px; border-radius: 5px; }
    </style>
</head>
<body>
    <div class="container">
        <h2>Admin Notification: ${subject}</h2>
        <div class="alert">
            <p><strong>Message:</strong> ${message}</p>
        </div>
        <p>This is an automated notification from the Ratings Platform system.</p>
    </div>
</body>
</html>`;
  }

  private getRoleDescription(role: string): string {
    const descriptions = {
      'ADMIN': 'As an administrator, you have full access to manage users, stores, and platform settings.',
      'STORE_OWNER': 'As a store owner, you can manage your stores, view ratings, and analyze customer feedback.',
      'USER': 'As a user, you can browse stores, submit ratings, and share your experiences with the community.',
      'TEST': 'This is a test account for verification purposes.',
    };

    return descriptions[role] || 'Welcome to our platform!';
  }
}