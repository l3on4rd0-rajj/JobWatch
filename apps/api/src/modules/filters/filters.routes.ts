import { z } from "zod";

import { prisma } from "../../lib/prisma.js";
import { authenticate } from "../../middlewares/auth.middleware.js";

const filterSchema = z.object({
  name: z.string().min(2),
  keywordsInclude: z.array(z.string()).default([]),
  keywordsExclude: z.array(z.string()).default([]),
  regions: z.array(z.string()).default([]),
  modalities: z.array(z.string()).default([]),
  maxPostsPerRun: z.coerce.number().int().positive().max(50).default(10),
  onlyRecentDays: z.coerce.number().int().positive().max(30).default(7),
  isActive: z.boolean().optional()
});

export default async function (app) {
  app.get("/", { preHandler: authenticate }, async (request) => {
    return prisma.filterProfile.findMany({
      where: {
        userId: request.user.userId
      },
      orderBy: {
        createdAt: "desc"
      }
    });
  });

  app.post("/", { preHandler: authenticate }, async (request, reply) => {
    const input = filterSchema.parse(request.body);

    const profile = await prisma.filterProfile.create({
      data: {
        userId: request.user.userId,
        name: input.name,
        keywordsInclude: input.keywordsInclude,
        keywordsExclude: input.keywordsExclude,
        regions: input.regions,
        modalities: input.modalities,
        maxPostsPerRun: input.maxPostsPerRun,
        onlyRecentDays: input.onlyRecentDays,
        isActive: input.isActive ?? true
      }
    });

    return reply.code(201).send(profile);
  });
}
