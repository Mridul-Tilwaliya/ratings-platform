// backend/src/ratings/ratings.controller.ts
import { 
  Controller, 
  Get, 
  Post, 
  Body, 
  Patch, 
  Param, 
  Query, 
  UseGuards,
  Req,
  Delete,
  HttpStatus,
  HttpCode,
} from '@nestjs/common';
import { RatingsService } from './ratings.service';
import { CreateRatingDto } from './dto/create-rating.dto';
import { UpdateRatingDto } from './dto/update-rating.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { UserRole } from '../users/entities/user.entity';
import { Request } from 'express';

@Controller('ratings')
@UseGuards(JwtAuthGuard)
export class RatingsController {
  constructor(private readonly ratingsService: RatingsService) {}

  @Post()
  @Roles(UserRole.USER)
  @HttpCode(HttpStatus.CREATED)
  async create(@Body() createRatingDto: CreateRatingDto, @Req() req: Request) {
    return this.ratingsService.submitRating(
      req.user.id, 
      createRatingDto.storeId, 
      createRatingDto.rating,
      createRatingDto.comment
    );
  }

  @Get()
  @Roles(UserRole.ADMIN)
  async findAll(
    @Query('page') page: number = 1,
    @Query('limit') limit: number = 10,
    @Query('storeId') storeId: string,
    @Query('userId') userId: string,
    @Query('minRating') minRating: number,
    @Query('sort') sort: string = 'createdAt:desc'
  ) {
    const filters = { storeId, userId, minRating };
    return this.ratingsService.findAll({ 
      page: Number(page), 
      limit: Number(limit), 
      filters 
    });
  }

  @Get('my-ratings')
  async getMyRatings(@Req() req: Request) {
    return this.ratingsService.getUserRatings(req.user.id);
  }

  @Get('store/:storeId')
  async getStoreRatings(
    @Param('storeId') storeId: string,
    @Query('page') page: number = 1,
    @Query('limit') limit: number = 10
  ) {
    return this.ratingsService.getStoreRatings(storeId, { 
      page: Number(page), 
      limit: Number(limit) 
    });
  }

  @Get('store-owner/dashboard')
  @Roles(UserRole.STORE_OWNER)
  async getStoreOwnerDashboard(@Req() req: Request) {
    return this.ratingsService.getStoreOwnerDashboard(req.user.id);
  }

  @Get('analytics')
  @Roles(UserRole.ADMIN)
  async getRatingAnalytics() {
    return this.ratingsService.getRatingAnalytics();
  }

  @Get('analytics/store/:storeId')
  @Roles(UserRole.STORE_OWNER, UserRole.ADMIN)
  async getStoreRatingAnalytics(@Param('storeId') storeId: string) {
    return this.ratingsService.getStoreRatingAnalytics(storeId);
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    return this.ratingsService.findById(id);
  }

  @Patch(':id')
  async update(
    @Param('id') id: string, 
    @Body() updateRatingDto: UpdateRatingDto,
    @Req() req: Request
  ) {
    return this.ratingsService.updateUserRating(id, req.user.id, updateRatingDto);
  }

  @Delete(':id')
  async remove(@Param('id') id: string, @Req() req: Request) {
    if (req.user.role === UserRole.ADMIN) {
      return this.ratingsService.remove(id);
    }
    return this.ratingsService.removeUserRating(id, req.user.id);
  }
}