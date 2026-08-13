import { Hono } from "hono";
import type { INewsService } from "../../../Domain/services/news/INewsService";
import { sendError } from "../../middleware/errorHandler";
import { mountContractRouter } from "../../contracts/mountContractRouter";
import { respond } from "../../contracts/respond";
import {
  createNewsContract,
  deleteNewsContract,
  listAllNewsContract,
  listPublicNewsContract,
  newsContractManifest,
  updateNewsContract,
} from "../../contracts/news/newsContracts";

export function createNewsRouter(newsService: INewsService): Hono {
  const r = new Hono();

  mountContractRouter(r, newsContractManifest, {
    newsListPublic: async (c) => {
      const result = await newsService.listPublic();
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      // Public, rarely-changing feed: let Vercel's edge serve it without invoking the function.
      c.header("Cache-Control", "public, s-maxage=300, stale-while-revalidate=600");
      return respond(c, listPublicNewsContract, 200, result.value);
    },

    newsListAll: async (c) => {
      const result = await newsService.listAll();
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, listAllNewsContract, 200, result.value);
    },

    newsCreate: async (c, { body }) => {
      const result = await newsService.create(c.get("user").sub, body);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, createNewsContract, 201, result.value);
    },

    newsUpdate: async (c, { params, body }) => {
      const result = await newsService.update(params.id, body);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, updateNewsContract, 200, result.value);
    },

    newsDelete: async (c, { params }) => {
      const result = await newsService.delete(params.id);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, deleteNewsContract, 200, { ok: true });
    },
  });

  return r;
}
