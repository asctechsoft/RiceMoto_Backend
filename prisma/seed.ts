import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding...');

  const user = await prisma.user.upsert({
    where: { email: 'test@ridemoto.vn' },
    update: {},
    create: {
      email: 'test@ridemoto.vn',
      name: 'Test User',
      plan: 'FREE',
    },
  });

  const vehicle = await prisma.vehicle.upsert({
    where: { id: 'seed-vehicle-1' },
    update: {},
    create: {
      id: 'seed-vehicle-1',
      ownerId: user.id,
      name: 'Honda Wave Alpha',
      brand: 'Honda',
      model: 'Wave Alpha',
      year: 2022,
      licensePlate: '51G-12345',
      currentKm: 5000,
    },
  });

  console.log('Seeded:', { user: user.email, vehicle: vehicle.name });
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
