import { IsString, Validate } from 'class-validator';
import { PasswordStrengthConstraint } from '../../users/dto/create-user.dto';

export class ChangePasswordDto {
  @IsString({ message: 'Current password is required' })
  currentPassword: string;

  @IsString({ message: 'New password is required' })
  @Validate(PasswordStrengthConstraint)
  newPassword: string;
}