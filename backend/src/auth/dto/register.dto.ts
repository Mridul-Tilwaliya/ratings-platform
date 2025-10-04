import { IsEmail, IsString, MinLength, MaxLength, IsOptional, IsEnum, Validate } from 'class-validator';
import { UserRole } from '@prisma/client';
import { NameLengthConstraint, PasswordStrengthConstraint } from '../../users/dto/create-user.dto';

export class RegisterDto {
  @IsString({ message: 'Name must be a string' })
  @Validate(NameLengthConstraint)
  name: string;

  @IsEmail({}, { message: 'Please provide a valid email address' })
  email: string;

  @IsString({ message: 'Password must be a string' })
  @Validate(PasswordStrengthConstraint)
  password: string;

  @IsOptional()
  @IsString({ message: 'Address must be a string' })
  @MaxLength(400, { message: 'Address cannot exceed 400 characters' })
  address?: string;

  @IsEnum(UserRole, {
    message: 'Role must be one of: ADMIN, STORE_OWNER, USER'
  })
  role: UserRole;
}