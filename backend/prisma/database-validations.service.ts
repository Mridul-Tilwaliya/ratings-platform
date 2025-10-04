// backend/src/prisma/database-validations.service.ts
import { Injectable, BadRequestException, ConflictException } from '@nestjs/common';
import { PrismaService } from './prisma.service';

@Injectable()
export class DatabaseValidationsService {
  constructor(private prisma: PrismaService) {}

  async validateUserCreation(email: string, name: string): Promise<void> {
    // Check if user already exists
    const existingUser = await this.prisma.user.findUnique({
      where: { email },
    });

    if (existingUser) {
      throw new ConflictException('User with this email already exists');
    }

    // Validate name length
    if (name.length < 20 || name.length > 60) {
      throw new BadRequestException('Name must be between 20 and 60 characters');
    }
  }

  async validateStoreCreation(email: string, name: string): Promise<void> {
    const existingStore = await this.prisma.store.findFirst({
      where: {
        OR: [{ email }, { name }],
      },
    });

    if (existingStore) {
      if (existingStore.email === email) {
        throw new ConflictException('Store with this email already exists');
      }
      if (existingStore.name === name) {
        throw new ConflictException('Store with this name already exists');
      }
    }
  }

  async validateRatingCreation(userId: string, storeId: string): Promise<void> {
    // Check if user exists and is verified
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, emailVerified: true },
    });

    if (!user) {
      throw new BadRequestException('User not found');
    }

    if (!user.emailVerified) {
      throw new BadRequestException('Please verify your email before rating stores');
    }

    // Check if store exists
    const store = await this.prisma.store.findUnique({
      where: { id: storeId },
      include: { owners: true },
    });

    if (!store) {
      throw new BadRequestException('Store not found');
    }

    // Check if user is trying to rate their own store
    const isStoreOwner = store.owners.some(owner => owner.userId === userId);
    if (isStoreOwner) {
      throw new BadRequestException('You cannot rate your own store');
    }

    // Check if user has already rated this store
    const existingRating = await this.prisma.rating.findUnique({
      where: { userId_storeId: { userId, storeId } },
    });

    if (existingRating) {
      throw new ConflictException('You have already rated this store');
    }
  }

  async validateStoreOwnership(userId: string, storeId: string): Promise<boolean> {
    const ownership = await this.prisma.storeOwner.findFirst({
      where: { userId, storeId },
    });

    return !!ownership;
  }

  async validateEmailUniqueness(email: string, excludeUserId?: string): Promise<void> {
    const existingUser = await this.prisma.user.findUnique({
      where: { email },
    });

    if (existingUser && existingUser.id !== excludeUserId) {
      throw new ConflictException('Email is already registered');
    }
  }

  async validatePasswordStrength(password: string): Promise<void> {
    if (password.length < 8 || password.length > 16) {
      throw new BadRequestException('Password must be 8-16 characters long');
    }

    if (!/(?=.*[A-Z])/.test(password)) {
      throw new BadRequestException('Password must contain at least one uppercase letter');
    }

    if (!/(?=.*[^a-zA-Z0-9])/.test(password)) {
      throw new BadRequestException('Password must contain at least one special character');
    }
  }

  async validateAddressLength(address: string): Promise<void> {
    if (address && address.length > 400) {
      throw new BadRequestException('Address cannot exceed 400 characters');
    }
  }

  async validateRatingValue(rating: number): Promise<void> {
    if (rating < 1 || rating > 5) {
      throw new BadRequestException('Rating must be between 1 and 5');
    }

    if (!Number.isInteger(rating)) {
      throw new BadRequestException('Rating must be a whole number');
    }
  }

  async validateCommentLength(comment: string): Promise<void> {
    if (comment && comment.length > 500) {
      throw new BadRequestException('Comment cannot exceed 500 characters');
    }
  }

  // Bulk validation methods
  async validateBulkOperations(operations: any[]): Promise<{ valid: any[]; errors: string[] }> {
    const valid = [];
    const errors = [];

    for (const operation of operations) {
      try {
        // Validate based on operation type
        if (operation.type === 'user') {
          await this.validateUserCreation(operation.data.email, operation.data.name);
          await this.validatePasswordStrength(operation.data.password);
          valid.push(operation);
        } else if (operation.type === 'store') {
          await this.validateStoreCreation(operation.data.email, operation.data.name);
          valid.push(operation);
        } else if (operation.type === 'rating') {
          await this.validateRatingCreation(operation.data.userId, operation.data.storeId);
          await this.validateRatingValue(operation.data.rating);
          valid.push(operation);
        }
      } catch (error) {
        errors.push(`Operation ${operation.type} failed: ${error.message}`);
      }
    }

    return { valid, errors };
  }
}