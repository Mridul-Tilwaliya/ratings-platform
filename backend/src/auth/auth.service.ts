// backend/src/auth/auth.service.ts
import { Injectable, ConflictException, BadRequestException, NotFoundException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';
import { UsersService } from '../users/users.service';
import { EmailService } from '../email/email.service';
import { UpdateUserDto } from '../users/dto/update-user.dto';
import { UserRole } from '@prisma/client';
import { LoginDto } from './dto/login.dto';

@Injectable()
export class AuthService {
  constructor(
    private usersService: UsersService,
    private jwtService: JwtService,
    private emailService: EmailService,
    private configService: ConfigService,
  ) {}

  async register(createUserDto: any) {
    const { email, password, name, address } = createUserDto;

    // Check if user exists
    const existingUser = await this.usersService.findByEmail(email);
    if (existingUser) {
      throw new ConflictException('User already exists');
    }

    // Validate password strength
    this.validatePassword(password);

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 12);

    // Create user with verification token
    const verificationToken = this.jwtService.sign({ email }, { expiresIn: '1d' });
    
    const user = await this.usersService.create({
      email,
      password: hashedPassword,
      name,
      address,
      role: UserRole.USER,
    });

    await this.usersService.update(user.id, { verificationToken } as UpdateUserDto);

    // Send verification email
    const frontendUrl = this.configService.get<string>('FRONTEND_URL');
    const verificationUrl = `${frontendUrl}/verify-email?token=${verificationToken}`;
    const expiryHours = 24; // Corresponds to '1d' expiresIn

    await this.emailService.sendVerificationEmail({
      userEmail: email,
      userName: name,
      verificationUrl,
      expiryHours,
    });

    return { message: 'Registration successful. Please check your email for verification.' };
  }

  async login(loginDto: LoginDto) {
    const { email, password } = loginDto;
    const user = await this.usersService.findByEmail(email);

    if (!user) {
      throw new NotFoundException('User not found');
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      throw new BadRequestException('Invalid credentials');
    }

    const payload = { email: user.email, sub: user.id, role: user.role };
    return {
      access_token: this.jwtService.sign(payload),
    };
  }

  private validatePassword(password: string) {
    const passwordRegex = /^(?=.*[A-Z])(?=.*[^a-zA-Z0-9]).{8,16}$/;
    if (!passwordRegex.test(password)) {
      throw new BadRequestException(
        'Password must be 8-16 characters with at least one uppercase letter and one special character'
      );
    }
  }

  async verifyEmail(token: string) {
    try {
      const payload = this.jwtService.verify(token);
      await this.usersService.verifyEmail(payload.email);
      return { message: 'Email verified successfully' };
    } catch (error) {
      throw new BadRequestException('Invalid or expired verification token');
    }
  }

  async changePassword(userId: string, changePasswordDto: any) {
    const user = await this.usersService.findById(userId);
    if (!user) {
      throw new NotFoundException('User not found');
    }

    const isPasswordValid = await bcrypt.compare(changePasswordDto.oldPassword, user.password);
    if (!isPasswordValid) {
      throw new BadRequestException('Invalid old password');
    }

    this.validatePassword(changePasswordDto.newPassword);

    const hashedPassword = await bcrypt.hash(changePasswordDto.newPassword, 12);
    await this.usersService.update(userId, { password: hashedPassword } as UpdateUserDto);
    return { message: 'Password changed successfully' };
  }

  async forgotPassword(email: string) {
    const user = await this.usersService.findByEmail(email);
    if (!user) {
      throw new NotFoundException('User not found');
    }

    const resetToken = this.jwtService.sign({ email }, { expiresIn: '1h' });
    await this.usersService.update(user.id, { resetToken } as UpdateUserDto);

    const frontendUrl = this.configService.get<string>('FRONTEND_URL');
    const resetUrl = `${frontendUrl}/reset-password?token=${resetToken}`;
    const expiryHours = 1; // Corresponds to '1h' expiresIn

    await this.emailService.sendPasswordResetEmail({
      userEmail: email,
      userName: user.name,
      resetUrl,
      expiryHours,
    });
    return { message: 'Password reset email sent' };
  }

  async resetPassword(token: string, newPassword: string) {
    try {
      const payload = this.jwtService.verify(token);
      const user = await this.usersService.findByEmail(payload.email);
      if (!user) {
        throw new NotFoundException('User not found');
      }

      this.validatePassword(newPassword);

      const hashedPassword = await bcrypt.hash(newPassword, 12);
      await this.usersService.update(user.id, { password: hashedPassword, resetToken: null } as UpdateUserDto);
      return { message: 'Password reset successfully' };
    } catch (error) {
      throw new BadRequestException('Invalid or expired reset token');
    }
  }

  async logout(userId: string) {
    // Invalidate JWT token on the client side by removing it from local storage.
    // On the server side, if using a blacklist for tokens, add the current token to the blacklist.
    // For this example, we'll just return a success message.
    return { message: 'Logged out successfully' };
  }
}