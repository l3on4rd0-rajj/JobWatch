import { Prisma, ProviderType, RunStatus } from "@prisma/client";

import { prisma } from "../lib/prisma.js";
import { collectorQueue, deliveryQueue } from "../lib/queue.js";
import { infojobsService } from "../providers/infojobs/infojobs.service.js";
import { isWithinLastDays } from "../utils/dates.js";

function containsSome(haystack: string, needles: string[]) {
  if (needles.length === 0) {
    return true;
  }

  return needles.some((needle) => haystack.includes(needle.toLowerCase()));
}

function containsNone(haystack: string, needles: string[]) {
  return needles.every((needle) => !haystack.includes(needle.toLowerCase()));
}

function jobMatchesFilter(job, filter) {
  const searchable = [
    job.title,
    job.company,
    job.location,
    job.modality,
    job.description,
    ...(job.requirements ?? [])
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();

  return (
    isWithinLastDays(job.postedAt, filter.onlyRecentDays) &&
    containsSome(searchable, filter.keywordsInclude) &&
    containsNone(searchable, filter.keywordsExclude) &&
    containsSome(searchable, filter.regions) &&
    containsSome(searchable, filter.modalities)
  );
}

export const collectorService = {
  async enqueueActiveFilters() {
    const activeFilters = await prisma.filterProfile.findMany({
      where: {
        isActive: true
      },
      select: {
        id: true
      }
    });

    for (const filter of activeFilters) {
      await collectorQueue.add("collect-filter", {
          filterProfileId: filter.id
        });
    }

    return activeFilters.length;
  },

  async collectForFilter(filterProfileId: string) {
    const filter = await prisma.filterProfile.findUnique({
      where: {
        id: filterProfileId
      },
      include: {
        user: true
      }
    });

    if (!filter || !filter.isActive) {
      return null;
    }

    const run = await prisma.collectionRun.create({
      data: {
        userId: filter.userId,
        filterProfileId: filter.id,
        provider: ProviderType.INFOJOBS,
        status: RunStatus.RUNNING
      }
    });

    try {
      const providerJobs = await infojobsService.fetchRecentJobs({
        keywordsInclude: filter.keywordsInclude,
        regions: filter.regions,
        modalities: filter.modalities,
        onlyRecentDays: filter.onlyRecentDays
      });

      const matchedJobs = providerJobs.filter((job) => jobMatchesFilter(job, filter));
      const limitedJobs = matchedJobs.slice(0, filter.maxPostsPerRun);

      const activeDestinations = await prisma.destination.findMany({
        where: {
          userId: filter.userId,
          isActive: true
        }
      });

      for (const providerJob of limitedJobs) {
        const job = await prisma.job.upsert({
          where: {
            provider_externalId: {
              provider: ProviderType.INFOJOBS,
              externalId: providerJob.externalId
            }
          },
          update: {
            title: providerJob.title,
            company: providerJob.company,
            location: providerJob.location,
            modality: providerJob.modality,
            description: providerJob.description,
            requirements: providerJob.requirements,
            url: providerJob.url,
            postedAt: providerJob.postedAt,
            metadata: providerJob.metadata as Prisma.InputJsonValue
          },
          create: {
            provider: ProviderType.INFOJOBS,
            externalId: providerJob.externalId,
            title: providerJob.title,
            company: providerJob.company,
            location: providerJob.location,
            modality: providerJob.modality,
            description: providerJob.description,
            requirements: providerJob.requirements,
            url: providerJob.url,
            postedAt: providerJob.postedAt,
            metadata: providerJob.metadata as Prisma.InputJsonValue
          }
        });

        for (const destination of activeDestinations) {
          await deliveryQueue.add("deliver-job", {
            runId: run.id,
            userId: filter.userId,
            filterProfileId: filter.id,
            jobId: job.id,
            destinationId: destination.id
          });
        }
      }

      return prisma.collectionRun.update({
        where: {
          id: run.id
        },
        data: {
          status: RunStatus.COMPLETED,
          totalCollected: providerJobs.length,
          totalMatched: matchedJobs.length,
          totalEnqueued: limitedJobs.length * activeDestinations.length,
          finishedAt: new Date()
        }
      });
    } catch (error: any) {
      return prisma.collectionRun.update({
        where: {
          id: run.id
        },
        data: {
          status: RunStatus.FAILED,
          errorMessage: error.message ?? "collector_failed",
          finishedAt: new Date()
        }
      });
    }
  }
};
