import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as schema from './schema';

const connectionString = process.env.DATABASE_URL || 'postgresql://eigen_user:eigen_password@localhost:5432/eigen_library_db';

const sql = postgres(connectionString, { max: 1 });
const db = drizzle(sql, { schema });

const genres = [
  { name: 'Fantasy', slug: 'fantasy' },
  { name: 'Romance', slug: 'romance' },
  { name: 'Sci-Fi', slug: 'sci-fi' },
  { name: 'Mystery', slug: 'mystery' },
  { name: 'Horror', slug: 'horror' },
  { name: 'Fanfiction', slug: 'fanfiction' },
  { name: 'Poetry', slug: 'poetry' },
  { name: 'Short Story', slug: 'short-story' },
  { name: 'Adventure', slug: 'adventure' },
  { name: 'Humor', slug: 'humor' },
];

async function main() {
  console.log('Seeding genres...');

  try {
    await db.insert(schema.genres).values(genres).onConflictDoNothing();
    console.log('Genres seeded successfully.');
  } catch (error) {
    console.error('Error seeding genres:', error);
  }

  await sql.end();
}

main().catch((err) => {
  console.error('Seeding failed', err);
  process.exit(1);
});
