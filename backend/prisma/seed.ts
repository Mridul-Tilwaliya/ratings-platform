// backend/prisma/seed.ts
import { PrismaClient, UserRole } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('Starting database seeding...');

  // Clean existing data
  await prisma.rating.deleteMany();
  await prisma.storeOwner.deleteMany();
  await prisma.store.deleteMany();
  await prisma.user.deleteMany();

  // Create admin user
  const adminPassword = await bcrypt.hash('Admin123!', 12);
  const admin = await prisma.user.create({
    data: {
      name: 'System Administrator User Account',
      email: 'admin@ratingsplatform.com',
      password: adminPassword,
      address: '123 Admin Street, City, Country',
      role: UserRole.ADMIN,
      emailVerified: true,
    },
  });

  // Create store owners
  const owner1Password = await bcrypt.hash('Owner123!', 12);
  const owner1 = await prisma.user.create({
    data: {
      name: 'John StoreOwner Smith Johnson',
      email: 'owner1@store.com',
      password: owner1Password,
      address: '456 Business Ave, Commerce City, Country',
      role: UserRole.STORE_OWNER,
      emailVerified: true,
    },
  });

  const owner2Password = await bcrypt.hash('Owner123!', 12);
  const owner2 = await prisma.user.create({
    data: {
      name: 'Sarah Business Owner Williams',
      email: 'owner2@store.com',
      password: owner2Password,
      address: '789 Market Street, Trade City, Country',
      role: UserRole.STORE_OWNER,
      emailVerified: true,
    },
  });

  // Create regular users
  const user1Password = await bcrypt.hash('User123!', 12);
  const user1 = await prisma.user.create({
    data: {
      name: 'Alice Customer User Thompson',
      email: 'alice@user.com',
      password: user1Password,
      address: '100 Customer Road, User Town, Country',
      role: UserRole.USER,
      emailVerified: true,
    },
  });

  const user2Password = await bcrypt.hash('User123!', 12);
  const user2 = await prisma.user.create({
    data: {
      name: 'Bob Regular Customer Johnson',
      email: 'bob@user.com',
      password: user2Password,
      address: '200 Client Street, Consumer City, Country',
      role: UserRole.USER,
      emailVerified: true,
    },
  });

  // Create stores
  const stores = await Promise.all([
    prisma.store.create({
      data: {
        name: 'Tech Gadgets Emporium',
        email: 'tech@gadgets.com',
        address: '123 Technology Drive, Innovation City, Tech Country',
      },
    }),
    prisma.store.create({
      data: {
        name: 'Fashion Trends Boutique',
        email: 'fashion@trends.com',
        address: '456 Style Avenue, Fashion District, Metro City',
      },
    }),
    prisma.store.create({
      data: {
        name: 'Fresh Market Groceries',
        email: 'fresh@market.com',
        address: '789 Nutrition Street, Health Town, Wellness Country',
      },
    }),
    prisma.store.create({
      data: {
        name: 'Bookworm Paradise',
        email: 'books@paradise.com',
        address: '321 Knowledge Road, Education City, Learning Country',
      },
    }),
  ]);

  // Assign store ownership (multiple owners for some stores)
  await prisma.storeOwner.createMany({
    data: [
      { userId: owner1.id, storeId: stores[0].id }, // Tech store - owner1
      { userId: owner1.id, storeId: stores[1].id }, // Fashion store - owner1
      { userId: owner2.id, storeId: stores[2].id }, // Grocery store - owner2
      { userId: owner2.id, storeId: stores[3].id }, // Book store - owner2
      { userId: admin.id, storeId: stores[0].id },  // Tech store also has admin as owner
    ],
  });

  // Create sample ratings
  const ratings = [
    // User1 ratings
    { userId: user1.id, storeId: stores[0].id, rating: 5, comment: 'Excellent tech products and great customer service!' },
    { userId: user1.id, storeId: stores[1].id, rating: 4, comment: 'Good fashion selection but a bit pricey.' },
    { userId: user1.id, storeId: stores[2].id, rating: 3, comment: 'Average grocery store, could use more organic options.' },
    
    // User2 ratings
    { userId: user2.id, storeId: stores[0].id, rating: 4, comment: 'Great gadgets but delivery was slow.' },
    { userId: user2.id, storeId: stores[3].id, rating: 5, comment: 'Amazing book collection and cozy atmosphere!' },
    { userId: user2.id, storeId: stores[2].id, rating: 2, comment: 'Disappointing produce quality recently.' },
    
    // More diverse ratings for better analytics
    { userId: user1.id, storeId: stores[3].id, rating: 5, comment: 'Perfect place for book lovers!' },
    { userId: user2.id, storeId: stores[1].id, rating: 3, comment: 'Limited sizes available for popular items.' },
  ];

  for (const ratingData of ratings) {
    await prisma.rating.create({
      data: ratingData,
    });
  }

  console.log('Database seeded successfully!');
  console.log('Admin credentials: admin@ratingsplatform.com / Admin123!');
  console.log('Store Owner 1: owner1@store.com / Owner123!');
  console.log('Store Owner 2: owner2@store.com / Owner123!');
  console.log('Regular User 1: alice@user.com / User123!');
  console.log('Regular User 2: bob@user.com / User123!');
}

main()
  .catch((e) => {
    console.error('Seeding error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });