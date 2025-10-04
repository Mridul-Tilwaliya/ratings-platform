// backend/src/ratings/dto/create-rating.dto.ts
import { 
  IsInt, 
  IsOptional, 
  IsString, 
  IsUUID, 
  Min, 
  Max, 
  IsNotEmpty,
  Validate,
  ValidatorConstraint,
  ValidatorConstraintInterface,
  MaxLength
} from 'class-validator';

@ValidatorConstraint({ name: 'ratingRange', async: false })
export class RatingRangeConstraint implements ValidatorConstraintInterface {
  validate(rating: number) {
    return rating >= 1 && rating <= 5;
  }

  defaultMessage() {
    return 'Rating must be between 1 and 5';
  }
}

export class CreateRatingDto {
  @IsUUID()
  @IsNotEmpty({ message: 'Store ID is required' })
  storeId: string;

  @IsInt({ message: 'Rating must be an integer' })
  @Min(1, { message: 'Rating must be at least 1' })
  @Max(5, { message: 'Rating cannot exceed 5' })
  @Validate(RatingRangeConstraint)
  rating: number;

  @IsOptional()
  @IsString({ message: 'Comment must be a string' })
  @IsNotEmpty({ message: 'Comment cannot be empty if provided' })
  @MaxLength(500, { message: 'Comment cannot exceed 500 characters' })
  comment?: string;
}