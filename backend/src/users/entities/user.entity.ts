// backend/src/users/entities/user.entity.ts
export enum UserRole {
  ADMIN = 'ADMIN',
  STORE_OWNER = 'STORE_OWNER',
  USER = 'USER'
}

export interface User {
  id: string;
  name: string;
  email: string;
  password: string;
  address?: string;
  role: UserRole;
  emailVerified: boolean;
  verificationToken?: string;
  resetToken?: string;
  createdAt: Date;
  updatedAt: Date;
}

// For responses (exclude sensitive fields)
export class UserResponse {
  id: string;
  name: string;
  email: string;
  address?: string;
  role: UserRole;
  emailVerified: boolean;
  createdAt: Date;
  updatedAt: Date;

  constructor(user: User) {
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