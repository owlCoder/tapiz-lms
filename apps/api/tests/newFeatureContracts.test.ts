import test from "node:test";
import assert from "node:assert/strict";
import { academicCalendarContractManifest } from "../src/presentation/contracts/academicCalendar/academicCalendarContracts";
import { contentLibraryContractManifest } from "../src/presentation/contracts/contentLibrary/contentLibraryContracts";
import { integrationCatalogContractManifest } from "../src/presentation/contracts/integration/integrationCatalogContracts";
import { releaseCalendarContractManifest } from "../src/presentation/contracts/releaseCalendar/releaseCalendarContracts";

test("new LMS feature contracts expose every declared operation", () => {
  const operations = [
    ...academicCalendarContractManifest.routes,
    ...contentLibraryContractManifest.routes,
    ...integrationCatalogContractManifest.routes,
    ...releaseCalendarContractManifest.routes,
  ].map((route) => route.operationId);
  const expected = [
    "academicBlackoutCreate", "academicBlackoutDelete", "academicBlackoutPatch", "academicCalendarList",
    "academicPeriodCreate", "academicPeriodDelete", "academicPeriodPatch", "academicCalendarCategories", "academicCalendarCategoryCreate", "academicCalendarCategoryDelete", "academicCalendarCategoryPatch", "academicCalendarCsvExport", "academicCalendarCsvImport", "academicCalendarPdfExport", "academicCalendarCopy",
    "contentLibraryCollectionArchive", "contentLibraryCollectionCreate", "contentLibraryCollectionGet",
    "contentLibraryCollectionList", "contentLibraryCollectionPatch", "contentLibraryCollectionPublish",
    "contentLibraryCollectionReferencesReplace", "contentLibraryReferenceList", "contentLibraryReferenceTaxonomyReplace",
    "contentLibraryTaxonomyArchive", "contentLibraryTaxonomyCreate", "contentLibraryTaxonomyList", "contentLibraryTaxonomyRename",
    "integrationCatalogList", "releaseCalendarList", "releaseCalendarSchedule", "releaseCalendarUnschedule",
    "releaseContentCatalog",
  ];
  assert.deepEqual([...operations].sort(), [...expected].sort());
});
