// backend/src/users/dto/create-user.dto.ts
import { 
  IsEmail, 
  IsEnum, 
  IsString, 
  MinLength, 
  MaxLength, 
  Matches, 
  IsOptional, 
  Validate,
  ValidatorConstraint,
  ValidatorConstraintInterface,
  ValidationArguments
} from 'class-validator';
import { UserRole } from '@prisma/client';

// Custom validator for name length
@ValidatorConstraint({ name: 'nameLength', async: false })
export class NameLengthConstraint implements ValidatorConstraintInterface {
  validate(name: string, args: ValidationArguments) {
    return name.length >= 20 && name.length <= 60;
  }

  defaultMessage(args: ValidationArguments) {
    return 'Name must be between 20 and 60 characters long';
  }
}

// Custom validator for password strength
@ValidatorConstraint({ name: 'passwordStrength', async: false })
export class PasswordStrengthConstraint implements ValidatorConstraintInterface {
  validate(password: string, args: ValidationArguments) {
    // Length check
    if (password.length < 8 || password.length > 16) return false;
    
    // Uppercase check
    if (!/(?=.*[A-Z])/.test(password)) return false;
    
    // Special character check
    if (!/(?=.*[^a-zA-Z0-9])/.test(password)) return false;
    
    return true;
  }

  defaultMessage(args: ValidationArguments) {
    return 'Password must be 8-16 characters with at least one uppercase letter and one special character';
  }
}

export class CreateUserDto {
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

// Additional DTO for response (to exclude password)
export class UserResponseDto {
  id: string;
  name: string;
  email: string;
  address?: string;
  role: UserRole;
  emailVerified: boolean;
  createdAt: Date;
  updatedAt: Date;

  constructor(user: any) {
    this.id = user.id;
    this.name = user.name;
    this.email = user.email;
    this.address = user.address;
    this.role = user.role;
    this.emailVerified = user.emailVerified;
    this.createdAt = user.createdAt;
    this.updatedAt = user.updatedAt;
  }
}

// DTO for user updates (all fields optional)
export class UpdateUserDto {
  @IsOptional()
  @IsString({ message: 'Name must be a string' })
  @Validate(NameLengthConstraint)
  name?: string;

  @IsOptional()
  @IsEmail({}, { message: 'Please provide a valid email address' })
  email?: string;

  @IsOptional()
  @IsString({ message: 'Address must be a string' })
  @MaxLength(400, { message: 'Address cannot exceed 400 characters' })
  address?: string;

  @IsOptional()
  @IsEnum(UserRole, { 
    message: 'Role must be one of: ADMIN, STORE_OWNER, USER' 
  })
  role?: UserRole;
}

// DTO for password change
export class ChangePasswordDto {
  @IsString({ message: 'Current password is required' })
  currentPassword: string;

  @IsString({ message: 'New password is required' })
  @Validate(PasswordStrengthConstraint)
  newPassword: string;
}