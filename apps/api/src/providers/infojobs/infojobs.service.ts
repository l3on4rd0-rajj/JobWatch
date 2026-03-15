import axios from "axios";

import { env } from "../../config/env.js";
import { createContentHash } from "../../utils/hash.js";
import { normalizeDate } from "../../utils/dates.js";

type FetchRecentJobsInput = {
  keywordsInclude: string[];
  regions: string[];
  modalities: string[];
  onlyRecentDays: number;
};

export type ProviderJob = {
  externalId: string;
  title: string;
  company?: string | null;
  location?: string | null;
  modality?: string | null;
  description?: string | null;
  requirements: string[];
  url: string;
  postedAt: Date;
  metadata?: Record<string, unknown>;
};

function mapItemToJob(item: Record<string, any>): ProviderJob | null {
  const externalId = String(item.id ?? item.offerId ?? createContentHash([item.title, item.link]));
  const postedAt = normalizeDate(item.updatedAt ?? item.publishedAt ?? item.creationDate);

  if (!postedAt || !item.title || !item.link) {
    return null;
  }

  return {
    externalId,
    title: String(item.title),
    company: item.author?.name ?? item.company ?? null,
    location: item.province?.value ?? item.city ?? item.location ?? null,
    modality: item.teleworking?.value ?? item.workday ?? item.modality ?? null,
    description: item.description ?? null,
    requirements: Array.isArray(item.skillsList)
      ? item.skillsList.map((skill: { skill?: string }) => String(skill.skill ?? "")).filter(Boolean)
      : [],
    url: String(item.link),
    postedAt,
    metadata: item
  };
}

export const infojobsService = {
  async fetchRecentJobs(input: FetchRecentJobsInput) {
    if (!env.INFOJOBS_CLIENT_ID || !env.INFOJOBS_CLIENT_SECRET) {
      return [] as ProviderJob[];
    }

    try {
      const response = await axios.get(`${env.INFOJOBS_BASE_URL}/offer`, {
        auth: {
          username: env.INFOJOBS_CLIENT_ID,
          password: env.INFOJOBS_CLIENT_SECRET
        },
        params: {
          q: input.keywordsInclude.join(" "),
          city: input.regions[0],
          teleworking: input.modalities[0],
          maxResults: Math.max(10, input.keywordsInclude.length * 10)
        }
      });

      const items = Array.isArray(response.data?.items)
        ? response.data.items
        : Array.isArray(response.data)
          ? response.data
          : [];

      return items.map(mapItemToJob).filter(Boolean) as ProviderJob[];
    } catch (error) {
      console.error("InfoJobs fetch failed", error);
      return [] as ProviderJob[];
    }
  }
};
