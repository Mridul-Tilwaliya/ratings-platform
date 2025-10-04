export interface User {
  id: string;
  email: string;
  name: string;
  role: "ADMIN" | "STORE_OWNER" | "USER";
  emailVerified: boolean;
  createdAt: string;
}

export interface PaginationMeta {
  totalItems: number;
  itemCount: number;
  itemsPerPage: number;
  totalPages: number;
  currentPage: number;
  page: number;
  hasPrev: boolean;
  hasNext: boolean;
}

export interface Store {
  id: string;
  name: string;
  address: string;
  phone: string;
  email: string;
  website: string;
  description: string;
  averageRating: number;
  totalRatings: number;
  ownerId: string;
  createdAt: string;
  updatedAt: string;
  owners: User[];
  ratings?: Rating[];
}

export interface Rating {
  id: string;
  rating: number;
  comment?: string;
  userId: string;
  storeId: string;
  createdAt: string;
  updatedAt: string;
  user: User;
}

export interface User {
  id: string;
  email: string;
  name: string;
  role: "ADMIN" | "STORE_OWNER" | "USER";
  emailVerified: boolean;
  createdAt: string;
  address?: string;
}