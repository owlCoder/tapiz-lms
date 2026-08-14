import { Hono } from "hono";
import type {
  AcademicCalendarBlackout,
  AcademicCalendarPeriod,
} from "../../../Domain/models/AcademicCalendar";
import type {
  AcademicCalendarActor,
  AcademicCalendarBlackoutPatch,
  AcademicCalendarPeriodPatch,
  IAcademicCalendarService,
} from "../../../Domain/services/academicCalendar/IAcademicCalendarService";
import type { AcademicCalendarPdfClient } from "../../../Application/services/academicCalendar/AcademicCalendarPdfClient";
import {
  academicBlackoutCreateContract,
  academicBlackoutDeleteContract,
  academicBlackoutPatchContract,
  academicCalendarCategoryCreateContract,
  academicCalendarCategoryDeleteContract,
  academicCalendarCategoryPatchContract,
  academicCalendarCategoriesContract,
  academicCalendarContractManifest,
  academicCalendarCopyContract,
  academicCalendarCsvExportContract,
  academicCalendarCsvImportContract,
  academicCalendarListContract,
  academicCalendarPdfExportContract,
  academicPeriodCreateContract,
  academicPeriodDeleteContract,
  academicPeriodPatchContract,
} from "../../contracts/academicCalendar/academicCalendarContracts";
import { serializeAcademicCalendarCsv } from "../../../Application/services/academicCalendar/academicCalendarCsv";
import { mountContractRouter } from "../../contracts/mountContractRouter";
import { respond } from "../../contracts/respond";
import { sendError } from "../../middleware/errorHandler";
import { MessageCode } from "../../../shared/errorCode";
import { structuredError } from "../../../shared/result";
import type { IInstitutionService } from "../../../Domain/services/institution/IInstitutionService";

function actor(c: import("hono").Context): AcademicCalendarActor {
  const user = c.get("user");
  const tenant = c.get("tenant");
  return {
    sub: user.sub,
    role: user.role,
    universityId: tenant.universityId,
    facultyId: tenant.facultyId,
  };
}

function scope(query: { universityId?: number; facultyId?: number }) {
  return query.facultyId !== undefined
    ? { type: "faculty" as const, id: query.facultyId }
    : { type: "university" as const, id: query.universityId! };
}

function serializePeriod(value: AcademicCalendarPeriod) {
  return {
    ...value,
    startsAt: value.startsAt.toISOString(),
    endsAt: value.endsAt.toISOString(),
    createdAt: value.createdAt.toISOString(),
    updatedAt: value.updatedAt.toISOString(),
  };
}

function serializeBlackout(value: AcademicCalendarBlackout) {
  return {
    ...value,
    startsAt: value.startsAt.toISOString(),
    endsAt: value.endsAt.toISOString(),
    createdAt: value.createdAt.toISOString(),
    updatedAt: value.updatedAt.toISOString(),
  };
}

function serializeCalendar(
  value: import("../../../Domain/models/AcademicCalendar").AcademicCalendar,
) {
  return {
    scope: value.scope,
    periods: value.periods.map(serializePeriod),
    blackouts: value.blackouts.map(serializeBlackout),
    categories: value.categories.map((category) => ({
      ...category,
      createdAt: category.createdAt?.toISOString() ?? null,
      updatedAt: category.updatedAt?.toISOString() ?? null,
    })),
  };
}

export function createAcademicCalendarRouter(
  service: IAcademicCalendarService,
  pdfClient: AcademicCalendarPdfClient,
  institutionService: IInstitutionService,
): Hono {
  const router = new Hono();
  mountContractRouter(router, academicCalendarContractManifest, {
    academicCalendarList: async (c, { query }) => {
      const result = await service.list(actor(c), scope(query), {
        startsAt: query.startsAt ? new Date(query.startsAt) : undefined,
        endsAt: query.endsAt ? new Date(query.endsAt) : undefined,
        academicYear: query.academicYear,
      });
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(
        c,
        academicCalendarListContract,
        200,
        serializeCalendar(result.value),
      );
    },
    academicPeriodCreate: async (c, { body }) => {
      const result = await service.createPeriod(actor(c), {
        ...body,
        startsAt: new Date(body.startsAt),
        endsAt: new Date(body.endsAt),
      });
      return result.ok
        ? respond(
            c,
            academicPeriodCreateContract,
            201,
            serializePeriod(result.value),
          )
        : sendError(c, result.error, result.statusCode);
    },
    academicPeriodPatch: async (c, { params, body }) => {
      const patch: AcademicCalendarPeriodPatch = {
        academicYear: body.academicYear,
        kind: body.kind,
        categoryKey: body.categoryKey,
        name: body.name,
        startsAt: body.startsAt ? new Date(body.startsAt) : undefined,
        endsAt: body.endsAt ? new Date(body.endsAt) : undefined,
      };
      const result = await service.updatePeriod(actor(c), params.id, patch);
      return result.ok
        ? respond(
            c,
            academicPeriodPatchContract,
            200,
            serializePeriod(result.value),
          )
        : sendError(c, result.error, result.statusCode);
    },
    academicPeriodDelete: async (c, { params }) => {
      const result = await service.deletePeriod(actor(c), params.id);
      return result.ok
        ? respond(c, academicPeriodDeleteContract, 204, undefined)
        : sendError(c, result.error, result.statusCode);
    },
    academicBlackoutCreate: async (c, { body }) => {
      const result = await service.createBlackout(actor(c), {
        ...body,
        reason: body.reason ?? null,
        startsAt: new Date(body.startsAt),
        endsAt: new Date(body.endsAt),
      });
      return result.ok
        ? respond(
            c,
            academicBlackoutCreateContract,
            201,
            serializeBlackout(result.value),
          )
        : sendError(c, result.error, result.statusCode);
    },
    academicBlackoutPatch: async (c, { params, body }) => {
      const patch: AcademicCalendarBlackoutPatch = {
        name: body.name,
        reason: body.reason,
        startsAt: body.startsAt ? new Date(body.startsAt) : undefined,
        endsAt: body.endsAt ? new Date(body.endsAt) : undefined,
      };
      const result = await service.updateBlackout(actor(c), params.id, patch);
      return result.ok
        ? respond(
            c,
            academicBlackoutPatchContract,
            200,
            serializeBlackout(result.value),
          )
        : sendError(c, result.error, result.statusCode);
    },
    academicBlackoutDelete: async (c, { params }) => {
      const result = await service.deleteBlackout(actor(c), params.id);
      return result.ok
        ? respond(c, academicBlackoutDeleteContract, 204, undefined)
        : sendError(c, result.error, result.statusCode);
    },
    academicCalendarCategories: async (c, { query }) => {
      const result = await service.listCategories(actor(c), query.facultyId);
      return result.ok
        ? respond(
            c,
            academicCalendarCategoriesContract,
            200,
            result.value.map((item) => ({
              ...item,
              createdAt: item.createdAt?.toISOString() ?? null,
              updatedAt: item.updatedAt?.toISOString() ?? null,
            })),
          )
        : sendError(c, result.error, result.statusCode);
    },
    academicCalendarCategoryCreate: async (c, { body }) => {
      const result = await service.upsertCategory(actor(c), body);
      return result.ok
        ? respond(c, academicCalendarCategoryCreateContract, 201, {
            ...result.value,
            createdAt: result.value.createdAt?.toISOString() ?? null,
            updatedAt: result.value.updatedAt?.toISOString() ?? null,
          })
        : sendError(c, result.error, result.statusCode);
    },
    academicCalendarCategoryPatch: async (c, { params, query, body }) => {
      const current = await service.listCategories(actor(c), query.facultyId);
      const category = current.ok
        ? current.value.find((item) => item.key === params.key)
        : undefined;
      if (!category)
        return sendError(
          c,
          structuredError(MessageCode.RESOURCE_NOT_FOUND),
          404,
        );
      const result = await service.upsertCategory(actor(c), {
        facultyId: query.facultyId,
        key: params.key,
        label: body.label ?? category.label,
        color: body.color ?? category.color,
        sortOrder: body.sortOrder ?? category.sortOrder,
      });
      return result.ok
        ? respond(c, academicCalendarCategoryPatchContract, 200, {
            ...result.value,
            createdAt: result.value.createdAt?.toISOString() ?? null,
            updatedAt: result.value.updatedAt?.toISOString() ?? null,
          })
        : sendError(c, result.error, result.statusCode);
    },
    academicCalendarCategoryDelete: async (c, { params, query }) => {
      const result = await service.deleteCategory(
        actor(c),
        query.facultyId,
        params.key,
      );
      return result.ok
        ? respond(c, academicCalendarCategoryDeleteContract, 204, undefined)
        : sendError(c, result.error, result.statusCode);
    },
    academicCalendarCsvExport: async (c, { query }) => {
      const result = await service.exportSnapshot(
        actor(c),
        query.facultyId,
        query.academicYear,
      );
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      const categories = new Map(
        result.value.categories.map((category) => [category.key, category]),
      );
      const periods = [
        ...result.value.periods.map((item) => {
          const category =
            categories.get(item.categoryKey) ??
            categories.get(item.kind) ??
            categories.get("custom")!;
          return {
            recordType: "period" as const,
            academicYear: item.academicYear,
            kind: item.kind,
            categoryKey: item.categoryKey,
            categoryLabel: category.label,
            categoryColor: category.color,
            name: item.name,
            startsAt: item.startsAt,
            endsAt: item.endsAt,
            reason: null,
          };
        }),
        ...result.value.blackouts.map((item) => {
          const category = categories.get("non_working")!;
          return {
            recordType: "blackout" as const,
            academicYear: query.academicYear,
            kind: "custom",
            categoryKey: "non_working",
            categoryLabel: category.label,
            categoryColor: category.color,
            name: item.name,
            startsAt: item.startsAt,
            endsAt: item.endsAt,
            reason: item.reason,
          };
        }),
      ];
      return respond(c, academicCalendarCsvExportContract, 200, {
        body: new TextEncoder().encode(
          serializeAcademicCalendarCsv({
            periods,
            categories: result.value.categories,
            academicYear: query.academicYear,
          }),
        ),
        contentDisposition: `attachment; filename="akademski-kalendar-${query.academicYear.replace("/", "-")}.csv"`,
        cacheControl: "private, no-store",
      });
    },
    academicCalendarPdfExport: async (c, { query }) => {
      const result = await service.exportSnapshot(
        actor(c),
        query.facultyId,
        query.academicYear,
      );
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      try {
        const user = c.get("user");
        const faculty = await institutionService.getFacultyById(
          query.facultyId,
        );
        const bytes = await pdfClient.renderCalendar(
          result.value,
          query.academicYear,
          {
            facultyName:
              faculty.ok && faculty.value
                ? faculty.value.name
                : (user.facultyName ?? user.facultyShortName ?? "Fakultet"),
            universityName: user.universityName ?? null,
            facultyLogo:
              faculty.ok && faculty.value ? faculty.value.logoUrl : null,
          },
          query.locale ?? "sr-Cyrl",
        );
        return respond(c, academicCalendarPdfExportContract, 200, {
          body: bytes as unknown as BodyInit,
          contentDisposition: `attachment; filename="akademski-kalendar-${query.academicYear.replace("/", "-")}.pdf"`,
          cacheControl: "private, no-store",
        });
      } catch {
        return sendError(
          c,
          structuredError(MessageCode.ACADEMIC_CALENDAR_PDF_RENDER_FAILED),
          500,
        );
      }
    },
    academicCalendarCsvImport: async (c, { body }) => {
      const result = await service.importCsv(
        actor(c),
        body.facultyId,
        body.academicYear,
        body.csv,
      );
      return result.ok
        ? respond(
            c,
            academicCalendarCsvImportContract,
            200,
            serializeCalendar(result.value),
          )
        : sendError(c, result.error, result.statusCode);
    },
    academicCalendarCopy: async (c, { body }) => {
      const result = await service.copyPreviousYear(
        actor(c),
        body.facultyId,
        body.sourceAcademicYear,
        body.targetAcademicYear,
      );
      return result.ok
        ? respond(
            c,
            academicCalendarCopyContract,
            200,
            serializeCalendar(result.value),
          )
        : sendError(c, result.error, result.statusCode);
    },
  });
  return router;
}
