// frontend/src/types/index.ts
export interface User {
  id: string;
  name: string;
  email: string;
  address?: string;
  role: 'ADMIN' | 'STORE_OWNER' | 'USER';
  emailVerified: boolean;
  createdAt: string;
}

export interface Store {
  id: string;
  name: string;
  email: string;
  address: string;
  createdAt: string;
  averageRating?: number;
  totalRatings?: number;
  owners?: StoreOwner[];
  ratings?: Rating[];
}

export interface StoreOwner {
  id: string;
  user: User;
  storeId: string;
  createdAt: string;
}

export interface Rating {
  id: string;
  rating: number;
  comment?: string;
  createdAt: string;
  updatedAt: string;
  user: User;
  store: Store;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  meta?: PaginationMeta;
  message?: string;
}