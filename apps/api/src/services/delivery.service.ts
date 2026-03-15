import { DeliveryStatus, DestinationType } from "@prisma/client";

import { prisma } from "../lib/prisma.js";
import { whatsappService } from "../providers/whatsapp/whatsapp.service.js";

function buildJobMessage(job) {
  return [
    `*${job.title}*`,
    job.company ? `Empresa: ${job.company}` : null,
    job.location ? `Local: ${job.location}` : null,
    job.modality ? `Modalidade: ${job.modality}` : null,
    `Publicado em: ${new Date(job.postedAt).toLocaleDateString("pt-BR")}`,
    job.url
  ]
    .filter(Boolean)
    .join("\n");
}

export const deliveryService = {
  async deliverJob(input: {
    runId?: string;
    userId: string;
    filterProfileId?: string;
    jobId: string;
    destinationId: string;
  }) {
    const existingDelivery = await prisma.delivery.findUnique({
      where: {
        jobId_destinationId: {
          jobId: input.jobId,
          destinationId: input.destinationId
        }
      }
    });

    if (existingDelivery) {
      return existingDelivery;
    }

    const [job, destination] = await Promise.all([
      prisma.job.findUnique({ where: { id: input.jobId } }),
      prisma.destination.findUnique({ where: { id: input.destinationId } })
    ]);

    if (!job || !destination) {
      throw new Error("delivery_dependencies_not_found");
    }

    const message = buildJobMessage(job);

    if (destination.type === DestinationType.WHATSAPP_GROUP) {
      return prisma.delivery.create({
        data: {
          runId: input.runId,
          userId: input.userId,
          filterProfileId: input.filterProfileId,
          jobId: job.id,
          destinationId: destination.id,
          status: DeliveryStatus.SKIPPED,
          recipient: destination.groupIdentifier ?? destination.inviteLink ?? null,
          messagePreview: message,
          errorMessage: "whatsapp_group_delivery_not_supported_in_official_api"
        }
      });
    }

    if (!destination.phoneNumber) {
      return prisma.delivery.create({
        data: {
          runId: input.runId,
          userId: input.userId,
          filterProfileId: input.filterProfileId,
          jobId: job.id,
          destinationId: destination.id,
          status: DeliveryStatus.FAILED,
          messagePreview: message,
          errorMessage: "destination_phone_missing"
        }
      });
    }

    const result = await whatsappService.sendTextMessage(destination.phoneNumber, message);

    return prisma.delivery.create({
      data: {
        runId: input.runId,
        userId: input.userId,
        filterProfileId: input.filterProfileId,
        jobId: job.id,
        destinationId: destination.id,
        status: result.success ? DeliveryStatus.SENT : DeliveryStatus.FAILED,
        recipient: destination.phoneNumber,
        messagePreview: message,
        providerMessageId: result.providerMessageId,
        errorMessage: result.error,
        sentAt: result.success ? new Date() : null
      }
    });
  }
};
