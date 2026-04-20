import { PrismaClient } from '@prisma/client';
import { Pool } from 'pg';
import { PrismaPg } from '@prisma/adapter-pg';

const connectionString = process.env.DATABASE_URL || 'postgresql://maronson:password@localhost:5432/hive_db';
const pool = new Pool({ connectionString });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

const newCategories = [
    { name: 'Electronics', description: 'Phones, laptops, accessories, gadgets' },
    { name: 'Furniture', description: 'Desks, chairs, storage, decor' },
    { name: 'Textbooks', description: 'Course materials, textbooks, calculators' },
    { name: 'Dorm Essentials', description: 'Mini-fridges, microwaves, decor, organizers' },
    { name: 'Tickets & Events', description: 'Sports tickets, concerts, campus events' },
    { name: 'Transportation', description: 'Bicycles, scooters, skateboards, carpool' },
    { name: 'Fitness & Sports', description: 'Workout gear, weights, sports equipment' },
    { name: 'Services', description: 'Tutoring, moving help, cleaning, odd jobs' },
    { name: 'Housing & Subleases', description: 'Apartment subleases, room rentals' },
    { name: 'Free', description: 'Items being given away for free' },

];

async function main() {
    console.log('Injecting new categories into the database...');

    // Fetch existing
    const existing = await prisma.category.findMany();
    const existingNames = new Set(existing.map(c => c.name));

    for (const cat of newCategories) {
        if (!existingNames.has(cat.name)) {
            await prisma.category.create({ data: cat });
            console.log(`+ Added category: ${cat.name}`);
        } else {
            console.log(`- Skipped ${cat.name} (already exists)`);
        }
    }

    console.log('Finished updating categories.');
}

main().finally(() => process.exit(0));
