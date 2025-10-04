// backend/src/ratings/entities/rating.entity.ts
export class Rating {
  id: string;
  rating: number;
  comment?: string;
  userId: string;
  storeId: string;
  createdAt: Date;
  updatedAt: Date;

  // Relations
  user?: any;
  store?: any;
}