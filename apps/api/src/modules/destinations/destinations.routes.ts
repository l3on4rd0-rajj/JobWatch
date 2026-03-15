import { z } from "zod";

import { prisma } from "../../lib/prisma.js";
import { authenticate } from "../../middlewares/auth.middleware.js";

const createDestinationSchema = z.object({
  name: z.string().min(2),
  type: z.enum(["WHATSAPP_DIRECT", "WHATSAPP_GROUP"]).default("WHATSAPP_DIRECT"),
  phoneNumber: z.string().optional(),
  groupIdentifier: z.string().optional(),
  inviteLink: z.string().url().optional(),
  isActive: z.boolean().optional()
});

export default async function (app) {
  app.get("/", { preHandler: authenticate }, async (request) => {
    return prisma.destination.findMany({
      where: {
        userId: request.user.userId
      },
      orderBy: {
        createdAt: "desc"
      }
    });
  });

  app.post("/", { preHandler: authenticate }, async (request, reply) => {
    const input = createDestinationSchema.parse(request.body);

    const destination = await prisma.destination.create({
      data: {
        userId: request.user.userId,
        name: input.name,
        type: input.type,
        phoneNumber: input.phoneNumber,
        groupIdentifier: input.groupIdentifier,
        inviteLink: input.inviteLink,
        isActive: input.isActive ?? true
      }
    });

    return reply.code(201).send(destination);
  });
}
