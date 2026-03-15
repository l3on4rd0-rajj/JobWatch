import "dotenv/config";

import bcrypt from "bcryptjs";
import { PrismaClient, DestinationType } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const email = "demo@jobs.local";
  const passwordHash = await bcrypt.hash("123456", 10);

  const user = await prisma.user.upsert({
    where: { email },
    update: {
      name: "Demo User",
      passwordHash
    },
    create: {
      name: "Demo User",
      email,
      passwordHash
    }
  });

  await prisma.filterProfile.upsert({
    where: { id: "demo-filter-profile" },
    update: {
      userId: user.id,
      name: "Vagas Node Remotas",
      keywordsInclude: ["node", "typescript", "backend"],
      keywordsExclude: ["senior manager"],
      regions: ["sao paulo", "brasil"],
      modalities: ["remote", "hybrid"],
      maxPostsPerRun: 5,
      onlyRecentDays: 7,
      isActive: true
    },
    create: {
      id: "demo-filter-profile",
      userId: user.id,
      name: "Vagas Node Remotas",
      keywordsInclude: ["node", "typescript", "backend"],
      keywordsExclude: ["senior manager"],
      regions: ["sao paulo", "brasil"],
      modalities: ["remote", "hybrid"],
      maxPostsPerRun: 5,
      onlyRecentDays: 7,
      isActive: true
    }
  });

  await prisma.destination.upsert({
    where: { id: "demo-destination" },
    update: {
      userId: user.id,
      name: "WhatsApp Demo",
      type: DestinationType.WHATSAPP_DIRECT,
      phoneNumber: "5511999999999",
      isActive: true
    },
    create: {
      id: "demo-destination",
      userId: user.id,
      name: "WhatsApp Demo",
      type: DestinationType.WHATSAPP_DIRECT,
      phoneNumber: "5511999999999",
      isActive: true
    }
  });
}

main()
  .catch(async (error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
