// backend/src/users/dto/update-user.dto.ts
import { 
  IsOptional, 
  IsString, 
  IsEmail, 
  IsEnum, 
  MaxLength, 
  Validate,
  ValidatorConstraint, 
  ValidatorConstraintInterface,
  ValidationArguments
} from 'class-validator';
import { UserRole } from '../entities/user.entity';
import { Type } from 'class-transformer';

// Custom validator for optional name length
@ValidatorConstraint({ name: 'optionalNameLength', async: false })
export class OptionalNameLengthConstraint implements ValidatorConstraintInterface {
  validate(name: string, args: ValidationArguments) {
    // If name is provided, validate length; if empty/undefined, it's valid (optional)
    if (!name || name.trim().length === 0) return true;
    return name.length >= 20 && name.length <= 60;
  }

  defaultMessage(args: ValidationArguments) {
    return 'Name must be between 20 and 60 characters long when provided';
  }
}

// Custom validator for password strength (when provided)
@ValidatorConstraint({ name: 'optionalPasswordStrength', async: false })
export class OptionalPasswordStrengthConstraint implements ValidatorConstraintInterface {
  validate(password: string, args: ValidationArguments) {
    // If password is provided, validate strength; if empty/undefined, it's valid (optional)
    if (!password || password.length === 0) return true;
    
    // Length check
    if (password.length < 8 || password.length > 16) return false;
    
    // Uppercase check
    if (!/(?=.*[A-Z])/.test(password)) return false;
    
    // Special character check
    if (!/(?=.*[^a-zA-Z0-9])/.test(password)) return false;
    
    return true;
  }

  defaultMessage(args: ValidationArguments) {
    return 'Password must be 8-16 characters with at least one uppercase letter and one special character when provided';
  }
}

export class UpdateUserDto {
  @IsOptional()
  @IsString({ 
    message: 'Name must be a string' 
  })
  @Validate(OptionalNameLengthConstraint)
  @Type(() => String)
  name?: string;

  @IsOptional()
  @IsEmail({}, { 
    message: 'Please provide a valid email address' 
  })
  @Type(() => String)
  email?: string;

  @IsOptional()
  @IsString({ 
    message: 'Password must be a string' 
  })
  @Validate(OptionalPasswordStrengthConstraint)
  @Type(() => String)
  password?: string;

  @IsOptional()
  @IsString({ message: 'Address must be a string' })
  @MaxLength(400, { message: 'Address cannot exceed 400 characters' })
  @Type(() => String)
  address?: string;

  @IsOptional()
  @IsString()
  resetToken?: string;

  @IsOptional()
  @IsString()
  verificationToken?: string;

  @IsOptional()
  @IsEnum(UserRole, { 
    message: 'Role must be one of: ADMIN, STORE_OWNER, USER' 
  })
  @Type(() => String)
  role?: UserRole;

  @IsOptional()
  @Type(() => Boolean)
  emailVerified?: boolean;

  // Method to check if the DTO has any actual updates (not just undefined values)
  hasUpdates(): boolean {
    return Object.keys(this).some(key => this[key] !== undefined && this[key] !== null);
  }

  // Method to get only the defined fields for update
  getUpdateFields(): Partial<UpdateUserDto> {
    const updateFields: Partial<UpdateUserDto> = {};
    
    Object.keys(this).forEach(key => {
      if (this[key] !== undefined && this[key] !== null) {
        updateFields[key] = this[key];
      }
    });
    
    return updateFields;
  }

  // Method to validate business logic rules
  validateBusinessRules(): { isValid: boolean; errors: string[] } {
    const errors: string[] = [];

    // If password is being updated, it must meet strength requirements
    if (this.password && this.password.length > 0) {
      if (this.password.length < 8 || this.password.length > 16) {
        errors.push('Password must be 8-16 characters long');
      }
      if (!/(?=.*[A-Z])/.test(this.password)) {
        errors.push('Password must contain at least one uppercase letter');
      }
      if (!/(?=.*[^a-zA-Z0-9])/.test(this.password)) {
        errors.push('Password must contain at least one special character');
      }
    }

    // If name is provided, validate length
    if (this.name && this.name.length > 0) {
      if (this.name.length < 20) {
        errors.push('Name must be at least 20 characters long');
      }
      if (this.name.length > 60) {
        errors.push('Name cannot exceed 60 characters');
      }
    }

    // Address length validation
    if (this.address && this.address.length > 400) {
      errors.push('Address cannot exceed 400 characters');
    }

    // Email format validation
    if (this.email && this.email.length > 0) {
      const emailRegex = /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i;
      if (!emailRegex.test(this.email)) {
        errors.push('Please provide a valid email address');
      }
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  }
}

// DTO for updating user profile (excludes role and emailVerified for regular users)
export class UpdateProfileDto {
  @IsOptional()
  @IsString({ 
    message: 'Name must be a string' 
  })
  @Validate(OptionalNameLengthConstraint)
  @Type(() => String)
  name?: string;

  @IsOptional()
  @IsString({ 
    message: 'Password must be a string' 
  })
  @Validate(OptionalPasswordStrengthConstraint)
  @Type(() => String)
  password?: string;

  @IsOptional()
  @IsString({ 
    message: 'Address must be a string' 
  })
  @MaxLength(400, { 
    message: 'Address cannot exceed 400 characters' 
  })
  @Type(() => String)
  address?: string;

  @IsOptional()
  @IsString({ 
    message: 'Current password is required for security changes' 
  })
  @Type(() => String)
  currentPassword?: string;

  // Method to check if password is being updated
  isPasswordUpdate(): boolean {
    return !!this.password && this.password.length > 0;
  }

  // Method to validate profile update rules
  validateProfileRules(): { isValid: boolean; errors: string[] } {
    const errors: string[] = [];

    // If password is being updated, current password is required
    if (this.isPasswordUpdate() && (!this.currentPassword || this.currentPassword.length === 0)) {
      errors.push('Current password is required to change your password');
    }

    // Password strength validation
    if (this.password && this.password.length > 0) {
      if (this.password.length < 8 || this.password.length > 16) {
        errors.push('Password must be 8-16 characters long');
      }
      if (!/(?=.*[A-Z])/.test(this.password)) {
        errors.push('Password must contain at least one uppercase letter');
      }
      if (!/(?=.*[^a-zA-Z0-9])/.test(this.password)) {
        errors.push('Password must contain at least one special character');
      }
    }

    // Name validation
    if (this.name && this.name.length > 0) {
      if (this.name.length < 20) {
        errors.push('Name must be at least 20 characters long');
      }
      if (this.name.length > 60) {
        errors.push('Name cannot exceed 60 characters');
      }
    }

    // Address validation
    if (this.address && this.address.length > 400) {
      errors.push('Address cannot exceed 400 characters');
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  }
}

// DTO for admin bulk user updates
export class BulkUpdateUserDto {
  @IsOptional()
  @IsString({ 
    message: 'Name must be a string' 
  })
  @Validate(OptionalNameLengthConstraint)
  name?: string;

  @IsOptional()
  @IsEmail({}, { 
    message: 'Please provide a valid email address' 
  })
  email?: string;

  @IsOptional()
  @IsEnum(UserRole, { 
    message: 'Role must be one of: ADMIN, STORE_OWNER, USER' 
  })
  role?: UserRole;

  @IsOptional()
  @Type(() => Boolean)
  emailVerified?: boolean;

  // Array of user IDs to update
  @IsOptional()
  userIds: string[];

  // Method to validate bulk update
  validateBulkUpdate(): { isValid: boolean; errors: string[] } {
    const errors: string[] = [];

    if (!this.userIds || this.userIds.length === 0) {
      errors.push('At least one user ID must be provided');
    }

    if (this.userIds && this.userIds.length > 100) {
      errors.push('Cannot update more than 100 users at once');
    }

    // Validate individual fields if provided
    if (this.name && this.name.length > 0) {
      if (this.name.length < 20) {
        errors.push('Name must be at least 20 characters long');
      }
      if (this.name.length > 60) {
        errors.push('Name cannot exceed 60 characters');
      }
    }

    if (this.email && this.email.length > 0) {
      const emailRegex = /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i;
      if (!emailRegex.test(this.email)) {
        errors.push('Please provide a valid email address');
      }
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  }
}

// Response DTO for update operations
export class UpdateUserResponseDto {
  success: boolean;
  message: string;
  updatedFields: string[];
  user?: any;

  constructor(success: boolean, message: string, updatedFields: string[] = [], user?: any) {
    this.success = success;
    this.message = message;
    this.updatedFields = updatedFields;
    this.user = user;
  }

  static success(updatedFields: string[], user?: any): UpdateUserResponseDto {
    return new UpdateUserResponseDto(
      true, 
      'User updated successfully', 
      updatedFields, 
      user
    );
  }

  static error(message: string): UpdateUserResponseDto {
    return new UpdateUserResponseDto(false, message);
  }
}

// Validation groups for different update scenarios
export const UpdateValidationGroups = {
  ADMIN: 'admin',
  PROFILE: 'profile',
  BULK: 'bulk'
} as const;

export type UpdateValidationGroup = typeof UpdateValidationGroups[keyof typeof UpdateValidationGroups];