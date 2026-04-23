import prisma from './prisma';

const DEFAULT_CATEGORIES: Array<{ name: string; description: string }> = [
  { name: 'Electronics', description: 'Phones, laptops, accessories, gadgets' },
  { name: 'Furniture', description: 'Desks, chairs, storage, decor' },
  { name: 'Clothing', description: 'Jackets, shirts, pants, shoes' },
  { name: 'Textbooks', description: 'Course materials, textbooks, calculators' },
  { name: 'Dorm Essentials', description: 'Mini-fridges, microwaves, decor, organizers' },
  { name: 'Tickets & Events', description: 'Sports tickets, concerts, campus events' },
  { name: 'Transportation', description: 'Bicycles, scooters, skateboards, carpool' },
  { name: 'Fitness & Sports', description: 'Workout gear, weights, sports equipment' },
  { name: 'Services', description: 'Tutoring, moving help, cleaning, odd jobs' },
  { name: 'Housing & Subleases', description: 'Apartment subleases, room rentals' },
  { name: 'Free', description: 'Items being given away for free' },
];

export async function ensureDefaultCategories(): Promise<void> {
  const existing = await prisma.category.findMany({ select: { name: true } });
  const existingNames = new Set(existing.map((c) => c.name));

  const missing = DEFAULT_CATEGORIES.filter((c) => !existingNames.has(c.name));
  if (missing.length === 0) return;

  for (const cat of missing) {
    await prisma.category.create({ data: cat });
  }

  console.log(`[CATEGORIES] Seeded ${missing.length} default categories`);
}
