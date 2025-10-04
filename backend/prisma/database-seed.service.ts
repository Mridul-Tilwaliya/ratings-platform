// backend/src/prisma/database-seed.service.ts
import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from './prisma.service';
import * as bcrypt from 'bcryptjs';

@Injectable()
export class DatabaseSeedService {
  private readonly logger = new Logger(DatabaseSeedService.name);

  constructor(private prisma: PrismaService) {}

  async seedIfEmpty(): Promise<void> {
    const userCount = await this.prisma.user.count();
    
    if (userCount === 0) {
      this.logger.log('Database is empty. Starting seeding process...');
      await this.seed();
    } else {
      this.logger.log('Database already contains data. Skipping seeding.');
    }
  }

  async seed(): Promise<void> {
    try {
      await this.cleanDatabase();
      await this.seedUsers();
      await this.seedStores();
      await this.seedStoreOwners();
      await this.seedRatings();
      
      this.logger.log('Database seeding completed successfully!');
      this.logCredentials();
    } catch (error) {
      this.logger.error('Database seeding failed:', error);
      throw error;
    }
  }

  private async cleanDatabase(): Promise<void> {
    const tables = ['ratings', 'store_owners', 'stores', 'users'];
    
    // Disable foreign key checks
    await this.prisma.$executeRaw`SET FOREIGN_KEY_CHECKS = 0`;

    for (const table of tables) {
      try {
        await this.prisma.$executeRawUnsafe(`TRUNCATE TABLE ${table}`);
      } catch (error) {
        this.logger.warn(`Could not truncate table ${table}: ${error.message}`);
      }
    }

    // Re-enable foreign key checks
    await this.prisma.$executeRaw`SET FOREIGN_KEY_CHECKS = 1`;
  }

  private async seedUsers(): Promise<void> {
    const users = [
      {
        name: 'System Administrator User Account For Platform',
        email: 'admin@ratingsplatform.com',
        password: await bcrypt.hash('Admin123!', 12),
        address: '123 Admin Street, Tech City, Innovation Country 12345',
        role: 'ADMIN' as const,
        emailVerified: true,
      },
      {
        name: 'John StoreOwner Business Manager Smith',
        email: 'owner1@store.com',
        password: await bcrypt.hash('Owner123!', 12),
        address: '456 Business Avenue, Commerce District, Market City 67890',
        role: 'STORE_OWNER' as const,
        emailVerified: true,
      },
      {
        name: 'Sarah Retail Store Owner Johnson',
        email: 'owner2@store.com',
        password: await bcrypt.hash('Owner123!', 12),
        address: '789 Retail Street, Shopping Center, Trade City 11223',
        role: 'STORE_OWNER' as const,
        emailVerified: true,
      },
      {
        name: 'Alice Customer User Thompson Williams',
        email: 'alice@user.com',
        password: await bcrypt.hash('User123!', 12),
        address: '100 Customer Road, Residential Area, User Town 44556',
        role: 'USER' as const,
        emailVerified: true,
      },
      {
        name: 'Bob Regular Consumer Johnson Brown',
        email: 'bob@user.com',
        password: await bcrypt.hash('User123!', 12),
        address: '200 Client Street, Downtown District, Consumer City 77889',
        role: 'USER' as const,
        emailVerified: true,
      },
    ];

    await this.prisma.user.createMany({ data: users });
    this.logger.log(`Created ${users.length} users`);
  }

  private async seedStores(): Promise<void> {
    const stores = [
      {
        name: 'Tech Gadgets Emporium & Electronics Store',
        email: 'tech@gadgets.com',
        address: '123 Technology Drive, Innovation Park, Tech City, TC 12345',
      },
      {
        name: 'Fashion Trends Boutique and Clothing',
        email: 'fashion@trends.com',
        address: '456 Style Avenue, Fashion District, Metro City, MC 67890',
      },
      {
        name: 'Fresh Market Groceries & Organic Foods',
        email: 'fresh@market.com',
        address: '789 Nutrition Street, Health Town, Wellness Country, WC 11223',
      },
      {
        name: 'Bookworm Paradise Library and Bookstore',
        email: 'books@paradise.com',
        address: '321 Knowledge Road, Education City, Learning Country, LC 44556',
      },
      {
        name: 'Home Essentials Furniture and Decor',
        email: 'home@essentials.com',
        address: '654 Comfort Lane, Residential Area, Living City, LC 77889',
      },
    ];

    await this.prisma.store.createMany({ data: stores });
    this.logger.log(`Created ${stores.length} stores`);
  }

  private async seedStoreOwners(): Promise<void> {
    // Get users and stores
    const users = await this.prisma.user.findMany();
    const stores = await this.prisma.store.findMany();

    const admin = users.find(u => u.role === 'ADMIN');
    const owner1 = users.find(u => u.email === 'owner1@store.com');
    const owner2 = users.find(u => u.email === 'owner2@store.com');

    const storeOwners = [
      { userId: owner1!.id, storeId: stores[0].id }, // Tech store - owner1
      { userId: owner1!.id, storeId: stores[1].id }, // Fashion store - owner1
      { userId: owner2!.id, storeId: stores[2].id }, // Grocery store - owner2
      { userId: owner2!.id, storeId: stores[3].id }, // Book store - owner2
      { userId: admin!.id, storeId: stores[0].id },  // Tech store also has admin
      { userId: admin!.id, storeId: stores[4].id },  // Home store - admin
    ];

    await this.prisma.storeOwner.createMany({ data: storeOwners });
    this.logger.log(`Created ${storeOwners.length} store ownership records`);
  }

  private async seedRatings(): Promise<void> {
    const users = await this.prisma.user.findMany({ where: { role: 'USER' } });
    const stores = await this.prisma.store.findMany();

    const ratings = [
      // User1 ratings
      { userId: users[0].id, storeId: stores[0].id, rating: 5, comment: 'Excellent tech products and great customer service! The staff was very knowledgeable.' },
      { userId: users[0].id, storeId: stores[1].id, rating: 4, comment: 'Good fashion selection but a bit pricey. Quality is excellent though.' },
      { userId: users[0].id, storeId: stores[2].id, rating: 3, comment: 'Average grocery store, could use more organic options. Produce is fresh.' },
      { userId: users[0].id, storeId: stores[3].id, rating: 5, comment: 'Amazing book collection and cozy atmosphere! Perfect for book lovers.' },
      
      // User2 ratings
      { userId: users[1].id, storeId: stores[0].id, rating: 4, comment: 'Great gadgets but delivery was slower than expected. Products are top quality.' },
      { userId: users[1].id, storeId: stores[3].id, rating: 5, comment: 'Best bookstore in town! Knowledgeable staff and great recommendations.' },
      { userId: users[1].id, storeId: stores[2].id, rating: 2, comment: 'Disappointing produce quality recently. Need to improve freshness.' },
      { userId: users[1].id, storeId: stores[4].id, rating: 4, comment: 'Good furniture quality and reasonable prices. Delivery was prompt.' },
      
      // Additional diverse ratings
      { userId: users[0].id, storeId: stores[4].id, rating: 3, comment: 'Average home store. Could use more variety in decor items.' },
      { userId: users[1].id, storeId: stores[1].id, rating: 3, comment: 'Limited sizes available for popular items. Styles are trendy though.' },
      
      // More ratings for better analytics
      { userId: users[0].id, storeId: stores[0].id, rating: 5, comment: 'Second visit - even better experience! Highly recommended.' },
      { userId: users[1].id, storeId: stores[3].id, rating: 4, comment: 'Great selection of books. Atmosphere could be more comfortable.' },
    ];

    await this.prisma.rating.createMany({ data: ratings });
    this.logger.log(`Created ${ratings.length} ratings`);
  }

  private logCredentials(): void {
    this.logger.log('=== SEEDED CREDENTIALS ===');
    this.logger.log('Admin: admin@ratingsplatform.com / Admin123!');
    this.logger.log('Store Owner 1: owner1@store.com / Owner123!');
    this.logger.log('Store Owner 2: owner2@store.com / Owner123!');
    this.logger.log('User 1: alice@user.com / User123!');
    this.logger.log('User 2: bob@user.com / User123!');
    this.logger.log('==========================');
  }

  async resetAndSeed(): Promise<void> {
    this.logger.log('Starting database reset and seed...');
    await this.seed();
  }
}