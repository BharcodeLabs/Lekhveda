// Creates the first Super Admin account so you can log in.
// Run with: npm run db:seed
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const email = process.env.SEED_ADMIN_EMAIL;
  const password = process.env.SEED_ADMIN_PASSWORD;

  if (!email || !password) {
    throw new Error(
      "Set SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD in your .env before seeding."
    );
  }

  const existing = await prisma.systemAdmin.findUnique({ where: { email } });
  if (existing) {
    console.log(`Admin ${email} already exists. Skipping.`);
    return;
  }

  const passwordHash = await bcrypt.hash(password, 12);

  await prisma.systemAdmin.create({
    data: {
      name: "Super Admin",
      email,
      passwordHash,
      role: "super_admin",
      status: "active",
    },
  });

  console.log(`Created super admin: ${email}`);
  console.log("You can now log in with the password you set in .env");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
