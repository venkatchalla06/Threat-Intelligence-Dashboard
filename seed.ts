import { prisma } from "./src/lib/prisma";
import bcrypt from "bcryptjs";

async function main() {
  const hash = await bcrypt.hash("password123", 10);
  await prisma.user.upsert({
    where: { email: "analyst@soc.local" },
    update: { password: hash },
    create: { email: "analyst@soc.local", name: "Lead Analyst", password: hash, role: "admin" }
  });
  console.log("Seeded user analyst@soc.local / password123");
}
main().catch(console.error);
