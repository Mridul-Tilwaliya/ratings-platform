// backend/src/stores/stores.controller.ts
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
  UnauthorizedException,
  ForbiddenException,
} from "@nestjs/common";
import { StoresService } from "./stores.service";
import { RatingsService } from "../ratings/ratings.service";
import { CreateStoreDto } from "./dto/create-store.dto";
import { UpdateStoreDto } from "./dto/update-store.dto";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import { RolesGuard } from "../auth/guards/roles.guard";
import { Roles } from "../auth/decorators/roles.decorator";
import { User, UserRole } from "../users/entities/user.entity";
import { Request } from "express";

// Define user type for Request
interface AuthenticatedRequest extends Request {
  user: {
    id: string;
    email: string;
    role: UserRole;
    name: string;
  };
}

@Controller("stores")
export class StoresController {
  constructor(
    private readonly storesService: StoresService,
    private readonly ratingsService: RatingsService
  ) {}

 @Post()
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN)
  async create(@Body() createStoreDto: CreateStoreDto, @Req() req: Request) {
    return this.storesService.createStore(createStoreDto, req.user.id);
  }

  @Get()
  async findAll(
    @Query("page") page: number = 1,
    @Query("limit") limit: number = 10,
    @Query("search") search: string,
    @Query("address") address: string,
    @Query("minRating") minRating: number,
    @Query("sort") sort: string = "name:asc"
  ) {
    const filters = { search, address, minRating, sort };
    return this.storesService.getStoresWithRatings({ page, limit, filters });
  }

  @Get("search")
  async searchStores(
    @Query("q") query: string,
    @Query("limit") limit: number = 5
  ) {
    return this.storesService.searchStores(query, limit);
  }

  @Get("dashboard/stats")
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  async getStoreStats() {
    return this.storesService.getStoreStats();
  }

  @Get(":id")
  async findOne(@Param("id") id: string) {
    return this.storesService.findById(id);
  }

  @Get(":id/ratings")
  async getStoreRatings(
    @Param("id") id: string,
    @Query("page") page: number = 1,
    @Query("limit") limit: number = 10
  ) {
    return this.ratingsService.getStoreRatings(id, { page, limit });
  }

  @Get("store-owner/my-stores")
  @UseGuards(JwtAuthGuard)
  async getMyStores(@Req() req: AuthenticatedRequest) {
    if (req.user.role !== UserRole.STORE_OWNER && req.user.role !== UserRole.ADMIN) {
      throw new ForbiddenException("Only store owners and admins can access this resource");
    }
    return this.storesService.getStoresByOwner(req.user.id);
  }

  @Get("store-owner/:storeId/ratings")
  @UseGuards(JwtAuthGuard)
  async getStoreRatingsWithUsers(
    @Param("storeId") storeId: string,
    @Req() req: AuthenticatedRequest,
    @Query("page") page: number = 1,
    @Query("limit") limit: number = 10
  ) {
    // Allow admins to view any store ratings
    if (req.user.role !== UserRole.ADMIN) {
      // Verify the store belongs to the owner
      const isOwner = await this.storesService.validateStoreOwnership(
        req.user.id,
        storeId
      );
      if (!isOwner) {
        throw new UnauthorizedException("You do not own this store");
      }
    }

    return this.ratingsService.getStoreRatingsWithUsers(storeId, {
      page,
      limit,
    });
  }

  @Patch(":id")
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  async update(
    @Param("id") id: string,
    @Body() updateStoreDto: UpdateStoreDto
  ) {
    return this.storesService.update(id, updateStoreDto);
  }

  @Post(":id/owners")
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  async addStoreOwner(
    @Param("id") storeId: string,
    @Body("userId") userId: string
  ) {
    return this.storesService.addStoreOwner(storeId, userId);
  }

  @Delete(":id/owners/:ownerId")
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  async removeStoreOwner(
    @Param("id") storeId: string,
    @Param("ownerId") ownerId: string
  ) {
    return this.storesService.removeStoreOwner(storeId, ownerId);
  }

  @Delete(":id")
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  async remove(@Param("id") id: string) {
    return this.storesService.remove(id);
  }
}
