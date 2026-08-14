import { Hono } from "hono";
import type { IContentLibraryService } from "../../../Domain/services/contentLibrary/IContentLibraryService";
import type { ContentLibraryActor } from "../../../Domain/models/ContentLibrary";
import { mountContractRouter } from "../../contracts/mountContractRouter";
import { respond } from "../../contracts/respond";
import { sendError } from "../../middleware/errorHandler";
import { contentLibraryContractManifest, contentLibraryCollectionArchiveContract, contentLibraryCollectionCreateContract, contentLibraryCollectionGetContract, contentLibraryCollectionListContract, contentLibraryCollectionPatchContract, contentLibraryCollectionPublishContract, contentLibraryCollectionReferencesReplaceContract, contentLibraryReferenceListContract, contentLibraryReferenceTaxonomyReplaceContract, contentLibraryTaxonomyArchiveContract, contentLibraryTaxonomyCreateContract, contentLibraryTaxonomyListContract, contentLibraryTaxonomyRenameContract } from "../../contracts/contentLibrary/contentLibraryContracts";

export function createContentLibraryRouter(service: IContentLibraryService): Hono {
  const router = new Hono();
  mountContractRouter(router, contentLibraryContractManifest, {
    contentLibraryTaxonomyList: async (c, { query }) => result(c, contentLibraryTaxonomyListContract, service.listTaxonomies(actor(c), query.includeArchived === "true")),
    contentLibraryTaxonomyCreate: async (c, { body }) => result(c, contentLibraryTaxonomyCreateContract, service.createTaxonomy(actor(c), body)),
    contentLibraryTaxonomyRename: async (c, { params, body }) => result(c, contentLibraryTaxonomyRenameContract, service.renameTaxonomy(actor(c), params.id, body.name)),
    contentLibraryTaxonomyArchive: async (c, { params }) => result(c, contentLibraryTaxonomyArchiveContract, service.archiveTaxonomy(actor(c), params.id)),
    contentLibraryReferenceList: async (c, { query }) => result(c, contentLibraryReferenceListContract, service.listReferences(actor(c), query)),
    contentLibraryReferenceTaxonomyReplace: async (c, { params, body }) => result(c, contentLibraryReferenceTaxonomyReplaceContract, service.setReferenceTaxonomies(actor(c), { contentType: params.contentType, contentId: params.contentId }, body.taxonomyIds)),
    contentLibraryCollectionList: async (c, { query }) => result(c, contentLibraryCollectionListContract, service.listCollections(actor(c), query)),
    contentLibraryCollectionGet: async (c, { params }) => result(c, contentLibraryCollectionGetContract, service.getCollection(actor(c), params.id)),
    contentLibraryCollectionCreate: async (c, { body }) => result(c, contentLibraryCollectionCreateContract, service.createCollection(actor(c), body)),
    contentLibraryCollectionPatch: async (c, { params, body }) => result(c, contentLibraryCollectionPatchContract, service.updateCollection(actor(c), params.id, body)),
    contentLibraryCollectionReferencesReplace: async (c, { params, body }) => result(c, contentLibraryCollectionReferencesReplaceContract, service.replaceCollectionReferences(actor(c), params.id, body.references)),
    contentLibraryCollectionPublish: async (c, { params }) => result(c, contentLibraryCollectionPublishContract, service.publishCollection(actor(c), params.id)),
    contentLibraryCollectionArchive: async (c, { params }) => result(c, contentLibraryCollectionArchiveContract, service.archiveCollection(actor(c), params.id)),
  });
  return router;
}

function actor(c: import("hono").Context): ContentLibraryActor {
  const user = c.get("user");
  if (user.role !== "assistant" && user.role !== "student") throw new Error("content library route role mismatch");
  return { id: user.sub, role: user.role, tenant: c.get("tenant") };
}

async function result<T extends object>(c: import("hono").Context, contract: Parameters<typeof respond>[1], promise: Promise<import("../../../shared/result").Result<T>>): Promise<Response> {
  const value = await promise;
  return value.ok ? respond(c, contract as never, 200, value.value as never) : sendError(c, value.error, value.statusCode);
}
