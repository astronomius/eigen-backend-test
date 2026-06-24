import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as schema from './schema';

const connectionString = process.env.DATABASE_URL || 'postgresql://eigen_user:eigen_password@localhost:5432/eigen_library_db';

const sql = postgres(connectionString, { max: 1 });
const db = drizzle(sql, { schema });

const mockBooks = [
  { code: "JK-45", title: "Harry Potter", author: "J.K Rowling", stock: 1 },
  { code: "SHR-1", title: "A Study in Scarlet", author: "Arthur Conan Doyle", stock: 1 },
  { code: "TW-11", title: "Twilight", author: "Stephenie Meyer", stock: 1 },
  { code: "HOB-83", title: "The Hobbit, or There and Back Again", author: "J.R.R. Tolkien", stock: 1 },
  { code: "NRN-7", title: "The Lion, the Witch and the Wardrobe", author: "C.S. Lewis", stock: 1 },
];

const mockMembers = [
  { code: "M001", name: "Angga" },
  { code: "M002", name: "Ferry" },
  { code: "M003", name: "Putri" },
];

async function main() {
  console.log('Seeding mock data...');

  try {
    await db.insert(schema.books).values(mockBooks).onConflictDoNothing();
    console.log('Books seeded.');

    await db.insert(schema.members).values(mockMembers).onConflictDoNothing();
    console.log('Members seeded.');

  } catch (error) {
    console.error('Error seeding data', error);
  }

  await sql.end();
}

main().catch((err) => {
  console.error('Seeding failed', err);
  process.exit(1);
});
