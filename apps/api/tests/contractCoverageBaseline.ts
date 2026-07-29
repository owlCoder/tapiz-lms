/*
 * Accepted test-coverage debt, captured 2026-07-28.
 *
 * Each entry is a contract route that existed with no test when the coverage gate
 * (tests/contractCoverage.test.ts) was introduced. The gate ignores everything listed here, so it
 * fails only for routes added *after* the baseline — new work must come with a test, while the
 * existing backlog does not block every PR.
 *
 * This list may shrink, never grow. Adding an entry means shipping an untested route, which is the
 * exact thing the gate exists to prevent; write the test instead. When you cover a route, delete
 * its line — the gate then guards it forever.
 *
 * Counts by domain are in the comments below. timetable, resourceBooking, exam and mailbox have no
 * contract tests at all, so they are the highest-value places to start paying this down.
 */
export const UNTESTED_ROUTE_BASELINE: ReadonlySet<string> = new Set([
  // timetable (30)
  "timetableApproveChangeRequest",
  "timetableCheckEntryConflicts",
  "timetableCreateEntry",
  "timetableCreateRoomAvailability",
  "timetableCreateStudentGroup",
  "timetableCreateTeacherAvailability",
  "timetableDeleteEntry",
  "timetableDeleteRoomAvailability",
  "timetableDeleteStudentGroup",
  "timetableDeleteTeacherAvailability",
  "timetableDeleteVersion",
  "timetableGenerateVersion",
  "timetableGetVersionHistory",
  "timetableGetVersionPdf",
  "timetableListEntries",
  "timetableListPendingChangeRequests",
  "timetableListRoomAvailability",
  "timetableListStudentGroups",
  "timetableListTeacherAvailability",
  "timetableListVersions",
  "timetableLockEntry",
  "timetableMyChangeRequests",
  "timetableMyTimetable",
  "timetableMyTimetableForYear",
  "timetablePublishVersion",
  "timetableRejectChangeRequest",
  "timetableSubmitChangeRequest",
  "timetableUnlockEntry",
  "timetableUpdateEntry",
  "timetableUpdateStudentGroup",

  // resourceBooking (26)
  "resourceBookingAddRoomEquipment",
  "resourceBookingApprove",
  "resourceBookingCancel",
  "resourceBookingCreate",
  "resourceBookingCreateResource",
  "resourceBookingCreateRoom",
  "resourceBookingDeleteResource",
  "resourceBookingDeleteRoom",
  "resourceBookingGetRoomEquipmentForBooking",
  "resourceBookingListBookable",
  "resourceBookingListBookableRooms",
  "resourceBookingListForResource",
  "resourceBookingListForResourceOnDate",
  "resourceBookingListForRoom",
  "resourceBookingListForRoomOnDate",
  "resourceBookingListPending",
  "resourceBookingListResources",
  "resourceBookingListRoomEquipment",
  "resourceBookingListRooms",
  "resourceBookingMyBookings",
  "resourceBookingReject",
  "resourceBookingRemoveRoomEquipment",
  "resourceBookingRequest",
  "resourceBookingUpdateResource",
  "resourceBookingUpdateRoom",
  "resourceBookingUpdateRoomEquipment",

  // auth (19)
  "authApproveStudent",
  "authChangePassword",
  "authChangePasswordAssistant",
  "authConfirmPasswordReset",
  "authDeactivateAccount",
  "authDeactivateStudentAccount",
  "authGetAdminProfile",
  "authGetAssistantEmailPreferences",
  "authGetAssistantProfile",
  "authGetStudentProfile",
  "authRefresh",
  "authRegister",
  "authRequestPasswordReset",
  "authResetStudentPassword",
  "authToggle2fa",
  "authUpdateAssistantEmailPreferences",
  "authUpdateAssistantProfile",
  "authUpdateStudentProfile",
  "authVerify2fa",

  // exam (13)
  "examAssignSlot",
  "examEligibilityList",
  "examEligibilitySet",
  "examMyTerms",
  "examRegister",
  "examRegistrationList",
  "examSeatingGenerate",
  "examSeatingList",
  "examTermCreate",
  "examTermDelete",
  "examTermList",
  "examTermUpdate",
  "examUnregister",

  // mailbox (13)
  "mailboxCreateAccount",
  "mailboxDeleteAccount",
  "mailboxDeleteMessage",
  "mailboxGetAttachment",
  "mailboxGetMessageBody",
  "mailboxListAccounts",
  "mailboxListFolders",
  "mailboxListMessages",
  "mailboxPresets",
  "mailboxSend",
  "mailboxSetFlags",
  "mailboxSync",
  "mailboxTestConnection",

  // flashcard (12)
  "flashcardCreate",
  "flashcardDelete",
  "flashcardList",
  "flashcardSetCreate",
  "flashcardSetDelete",
  "flashcardSetList",
  "flashcardSetUpdate",
  "flashcardShareLinkCreate",
  "flashcardShareLinkGet",
  "flashcardShareLinkRevoke",
  "flashcardUpdate",
  "publicFlashcardSetGet",

  // knowledge (12)
  "knowledgeBankAttemptsExport",
  "knowledgeBankDeleteSummary",
  "knowledgeBankDrawRandom",
  "knowledgeBankLinkSubject",
  "knowledgeBankQuestionBulkCreate",
  "knowledgeBankQuestionCreate",
  "knowledgeBankQuestionsPaged",
  "knowledgeBankUnlinkSubject",
  "knowledgeBankUpdate",
  "knowledgeDuplicateGroups",
  "knowledgeGradingQueue",
  "knowledgePracticalUpdate",

  // scoresheet (9)
  "scoreSheetCopyColumns",
  "scoreSheetDelete",
  "scoreSheetDeleteColumn",
  "scoreSheetDistribution",
  "scoreSheetRename",
  "scoreSheetReorderColumns",
  "scoreSheetUnlock",
  "scoreSheetUpdateColumn",
  "scoreSheetUpdateRow",

  // team (9)
  "teamAddMember",
  "teamAddMembersBulk",
  "teamCreate",
  "teamDelete",
  "teamList",
  "teamMyTeam",
  "teamRandomize",
  "teamRemoveMember",
  "teamRename",

  // facultyManager (8)
  "fmAssignSubjectDepartment",
  "fmGetAssistantSubjects",
  "fmGetAssistantWorkload",
  "fmGetDepartmentAnalytics",
  "fmGetDepartmentSubjects",
  "fmGetHealthScore",
  "fmUpdateChair",
  "fmUpdateStudyProgram",

  // license (5)
  "licenseAdminDeactivate",
  "licenseAdminDelete",
  "licenseAdminExtend",
  "licenseAdminReactivate",
  "licenseAdminSend",

  // subject (5)
  "subjectCreateFromTemplate",
  "subjectEnrollByCode",
  "subjectGetStorageUsage",
  "subjectGetStudentsPaged",
  "subjectRegenerateEnrollCode",

  // institution (4)
  "institutionListChairsByDepartment",
  "institutionListDepartmentsByFaculty",
  "institutionListFacultiesByUniversity",
  "institutionListStudyProgramsByFaculty",

  // syllabus (4)
  "syllabusCreate",
  "syllabusDelete",
  "syllabusList",
  "syllabusUpdate",

  // admin (3)
  "departmentQuotaGet",
  "departmentQuotaUpsert",
  "departmentUsageList",

  // apiKey (3)
  "apiKeyCreate",
  "apiKeyList",
  "apiKeyRevoke",

  // decks (3)
  "deckExportArchive",
  "deckExportPdf",
  "deckSetLock",

  // integration (3)
  "integrationGrades",
  "integrationGradesExport",
  "integrationStudents",

  // system (2)
  "maintenanceCancelSchedule",
  "maintenanceSchedule",

  // documents (1)
  "documentExportArchive",

  // post (1)
  "postVotePoll",
]);
