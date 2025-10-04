// backend/src/ratings/dto/update-rating.dto.ts
import { 
  IsInt, 
  IsOptional, 
  IsString, 
  Min, 
  Max, 
  Validate,
  IsNotEmpty,
  MaxLength
} from 'class-validator';
import { RatingRangeConstraint } from './create-rating.dto';

export class UpdateRatingDto {
  @IsOptional()
  @IsInt({ message: 'Rating must be an integer' })
  @Min(1, { message: 'Rating must be at least 1' })
  @Max(5, { message: 'Rating cannot exceed 5' })
  @Validate(RatingRangeConstraint)
  rating?: number;

  @IsOptional()
  @IsString({ message: 'Comment must be a string' })
  @IsNotEmpty({ message: 'Comment cannot be empty if provided' })
  @MaxLength(500, { message: 'Comment cannot exceed 500 characters' })
  comment?: string;
}