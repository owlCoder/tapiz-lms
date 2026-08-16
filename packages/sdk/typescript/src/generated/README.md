## @tapizlabs/sdk-generated-ts@0.0.0

This generator creates TypeScript/JavaScript client that utilizes [axios](https://github.com/axios/axios). The generated Node module can be used in the following environments:

Environment
* Node.js
* Webpack
* Browserify

Language level
* ES5 - you must have a Promises/A+ library installed
* ES6

Module system
* CommonJS
* ES6 module system

It can be used in both TypeScript and JavaScript. In TypeScript, the definition will be automatically resolved via `package.json`. ([Reference](https://www.typescriptlang.org/docs/handbook/declaration-files/consumption.html))

### Building

To build and compile the typescript sources to javascript use:
```
npm install
npm run build
```

### Publishing

First build the package then run `npm publish`

### Consuming

navigate to the folder of your consuming project and run one of the following commands.

_published:_

```
npm install @tapizlabs/sdk-generated-ts@0.0.0 --save
```

_unPublished (not recommended):_

```
npm install PATH_TO_GENERATED_PACKAGE --save
```

### Documentation for API Endpoints

All URIs are relative to */api*

Class | Method | HTTP request | Description
------------ | ------------- | ------------- | -------------
*AcademicCalendarApi* | [**academicBlackoutCreate**](docs/AcademicCalendarApi.md#academicblackoutcreate) | **POST** /academic-calendar/blackouts |
*AcademicCalendarApi* | [**academicBlackoutDelete**](docs/AcademicCalendarApi.md#academicblackoutdelete) | **DELETE** /academic-calendar/blackouts/{id} |
*AcademicCalendarApi* | [**academicBlackoutPatch**](docs/AcademicCalendarApi.md#academicblackoutpatch) | **PATCH** /academic-calendar/blackouts/{id} |
*AcademicCalendarApi* | [**academicCalendarCategories**](docs/AcademicCalendarApi.md#academiccalendarcategories) | **GET** /academic-calendar/categories |
*AcademicCalendarApi* | [**academicCalendarCategoryCreate**](docs/AcademicCalendarApi.md#academiccalendarcategorycreate) | **POST** /academic-calendar/categories |
*AcademicCalendarApi* | [**academicCalendarCategoryDelete**](docs/AcademicCalendarApi.md#academiccalendarcategorydelete) | **DELETE** /academic-calendar/categories/{key} |
*AcademicCalendarApi* | [**academicCalendarCategoryPatch**](docs/AcademicCalendarApi.md#academiccalendarcategorypatch) | **PATCH** /academic-calendar/categories/{key} |
*AcademicCalendarApi* | [**academicCalendarCopy**](docs/AcademicCalendarApi.md#academiccalendarcopy) | **POST** /academic-calendar/copy-template |
*AcademicCalendarApi* | [**academicCalendarCsvExport**](docs/AcademicCalendarApi.md#academiccalendarcsvexport) | **GET** /academic-calendar/export.csv |
*AcademicCalendarApi* | [**academicCalendarCsvImport**](docs/AcademicCalendarApi.md#academiccalendarcsvimport) | **POST** /academic-calendar/import.csv |
*AcademicCalendarApi* | [**academicCalendarList**](docs/AcademicCalendarApi.md#academiccalendarlist) | **GET** /academic-calendar |
*AcademicCalendarApi* | [**academicCalendarPdfExport**](docs/AcademicCalendarApi.md#academiccalendarpdfexport) | **GET** /academic-calendar/export.pdf |
*AcademicCalendarApi* | [**academicPeriodCreate**](docs/AcademicCalendarApi.md#academicperiodcreate) | **POST** /academic-calendar/periods |
*AcademicCalendarApi* | [**academicPeriodDelete**](docs/AcademicCalendarApi.md#academicperioddelete) | **DELETE** /academic-calendar/periods/{id} |
*AcademicCalendarApi* | [**academicPeriodPatch**](docs/AcademicCalendarApi.md#academicperiodpatch) | **PATCH** /academic-calendar/periods/{id} |
*ActivityLogApi* | [**activityLogFaculty**](docs/ActivityLogApi.md#activitylogfaculty) | **GET** /activity-log/faculty |
*ActivityLogApi* | [**activityLogMy**](docs/ActivityLogApi.md#activitylogmy) | **GET** /activity-log/my |
*AdminApi* | [**adminInstitutionCreateChair**](docs/AdminApi.md#admininstitutioncreatechair) | **POST** /institutions/admin/chairs |
*AdminApi* | [**adminInstitutionCreateDepartment**](docs/AdminApi.md#admininstitutioncreatedepartment) | **POST** /institutions/admin/departments |
*AdminApi* | [**adminInstitutionCreateFaculty**](docs/AdminApi.md#admininstitutioncreatefaculty) | **POST** /institutions/admin/faculties |
*AdminApi* | [**adminInstitutionCreateUniversity**](docs/AdminApi.md#admininstitutioncreateuniversity) | **POST** /institutions/admin/universities |
*AdminApi* | [**adminInstitutionDeleteChair**](docs/AdminApi.md#admininstitutiondeletechair) | **DELETE** /institutions/admin/chairs/{id} |
*AdminApi* | [**adminInstitutionDeleteDepartment**](docs/AdminApi.md#admininstitutiondeletedepartment) | **DELETE** /institutions/admin/departments/{id} |
*AdminApi* | [**adminInstitutionDeleteFaculty**](docs/AdminApi.md#admininstitutiondeletefaculty) | **DELETE** /institutions/admin/faculties/{id} |
*AdminApi* | [**adminInstitutionDeleteUniversity**](docs/AdminApi.md#admininstitutiondeleteuniversity) | **DELETE** /institutions/admin/universities/{id} |
*AdminApi* | [**adminInstitutionListChairsByDepartment**](docs/AdminApi.md#admininstitutionlistchairsbydepartment) | **GET** /institutions/admin/departments/{deptId}/chairs |
*AdminApi* | [**adminInstitutionListDepartmentsByFaculty**](docs/AdminApi.md#admininstitutionlistdepartmentsbyfaculty) | **GET** /institutions/admin/faculties/{facId}/departments |
*AdminApi* | [**adminInstitutionSetFacultyLicense**](docs/AdminApi.md#admininstitutionsetfacultylicense) | **PATCH** /institutions/admin/faculties/{id}/license |
*AdminApi* | [**adminInstitutionSetUniversityLicense**](docs/AdminApi.md#admininstitutionsetuniversitylicense) | **PATCH** /institutions/admin/universities/{id}/license |
*AdminApi* | [**adminInstitutionUpdateChair**](docs/AdminApi.md#admininstitutionupdatechair) | **PATCH** /institutions/admin/chairs/{id} |
*AdminApi* | [**adminInstitutionUpdateDepartment**](docs/AdminApi.md#admininstitutionupdatedepartment) | **PATCH** /institutions/admin/departments/{id} |
*AdminApi* | [**adminInstitutionUpdateFaculty**](docs/AdminApi.md#admininstitutionupdatefaculty) | **PATCH** /institutions/admin/faculties/{id} |
*AdminApi* | [**adminInstitutionUpdateUniversity**](docs/AdminApi.md#admininstitutionupdateuniversity) | **PATCH** /institutions/admin/universities/{id} |
*AdminApi* | [**departmentQuotaGet**](docs/AdminApi.md#departmentquotaget) | **GET** /admin/departments/{departmentId}/quota |
*AdminApi* | [**departmentQuotaUpsert**](docs/AdminApi.md#departmentquotaupsert) | **PUT** /admin/departments/{departmentId}/quota |
*AdminApi* | [**departmentUsageList**](docs/AdminApi.md#departmentusagelist) | **GET** /admin/faculties/{facultyId}/department-usage |
*AdminApi* | [**studentImportCommit**](docs/AdminApi.md#studentimportcommit) | **POST** /admin/students/import/commit |
*AdminApi* | [**studentImportPreview**](docs/AdminApi.md#studentimportpreview) | **POST** /admin/students/import/preview |
*AdminUserApi* | [**adminUserActivateAssistant**](docs/AdminUserApi.md#adminuseractivateassistant) | **PATCH** /admin/assistants/{id}/activate |
*AdminUserApi* | [**adminUserActivateManager**](docs/AdminUserApi.md#adminuseractivatemanager) | **PATCH** /admin/faculty-managers/{id}/activate |
*AdminUserApi* | [**adminUserActivateStudent**](docs/AdminUserApi.md#adminuseractivatestudent) | **PATCH** /admin/students/{id}/activate |
*AdminUserApi* | [**adminUserCreateManager**](docs/AdminUserApi.md#adminusercreatemanager) | **POST** /admin/faculty-managers |
*AdminUserApi* | [**adminUserCreateUniversity**](docs/AdminUserApi.md#adminusercreateuniversity) | **POST** /admin/universities |
*AdminUserApi* | [**adminUserDeleteFacultyLogo**](docs/AdminUserApi.md#adminuserdeletefacultylogo) | **DELETE** /admin/faculties/{id}/logo |
*AdminUserApi* | [**adminUserDeleteManager**](docs/AdminUserApi.md#adminuserdeletemanager) | **DELETE** /admin/faculty-managers/{id} |
*AdminUserApi* | [**adminUserDeleteUniversity**](docs/AdminUserApi.md#adminuserdeleteuniversity) | **DELETE** /admin/universities/{id} |
*AdminUserApi* | [**adminUserGetAssistant**](docs/AdminUserApi.md#adminusergetassistant) | **GET** /admin/assistants/{id} |
*AdminUserApi* | [**adminUserGetManagersByFaculty**](docs/AdminUserApi.md#adminusergetmanagersbyfaculty) | **GET** /admin/faculties/{facId}/managers |
*AdminUserApi* | [**adminUserGetUniversity**](docs/AdminUserApi.md#adminusergetuniversity) | **GET** /admin/universities/{id} |
*AdminUserApi* | [**adminUserListAssistants**](docs/AdminUserApi.md#adminuserlistassistants) | **GET** /admin/assistants |
*AdminUserApi* | [**adminUserListFaculties**](docs/AdminUserApi.md#adminuserlistfaculties) | **GET** /admin/faculties |
*AdminUserApi* | [**adminUserListManagers**](docs/AdminUserApi.md#adminuserlistmanagers) | **GET** /admin/faculty-managers |
*AdminUserApi* | [**adminUserListStudents**](docs/AdminUserApi.md#adminuserliststudents) | **GET** /admin/students |
*AdminUserApi* | [**adminUserListUniversities**](docs/AdminUserApi.md#adminuserlistuniversities) | **GET** /admin/universities |
*AdminUserApi* | [**adminUserResetManagerPassword**](docs/AdminUserApi.md#adminuserresetmanagerpassword) | **POST** /admin/faculty-managers/{id}/reset-password |
*AdminUserApi* | [**adminUserUpdateAssistantInstitution**](docs/AdminUserApi.md#adminuserupdateassistantinstitution) | **PATCH** /admin/assistants/{id}/institution |
*AdminUserApi* | [**adminUserUpdateManager**](docs/AdminUserApi.md#adminuserupdatemanager) | **PATCH** /admin/faculty-managers/{id} |
*AdminUserApi* | [**adminUserUpdateStudentFaculty**](docs/AdminUserApi.md#adminuserupdatestudentfaculty) | **PATCH** /admin/students/{id}/faculty |
*AdminUserApi* | [**adminUserUpdateUniversity**](docs/AdminUserApi.md#adminuserupdateuniversity) | **PATCH** /admin/universities/{id} |
*AdminUserApi* | [**adminUserUploadFacultyLogo**](docs/AdminUserApi.md#adminuseruploadfacultylogo) | **POST** /admin/faculties/{id}/logo |
*AgendaApi* | [**agendaMy**](docs/AgendaApi.md#agendamy) | **GET** /agenda/my |
*ApiContractApi* | [**apiContractChangeCreate**](docs/ApiContractApi.md#apicontractchangecreate) | **POST** /api-contract-versions/{id}/changes |
*ApiContractApi* | [**apiContractChangeList**](docs/ApiContractApi.md#apicontractchangelist) | **GET** /api-contract-versions/{id}/changes |
*ApiContractApi* | [**apiContractVersionCreate**](docs/ApiContractApi.md#apicontractversioncreate) | **POST** /api-contract-versions |
*ApiContractApi* | [**apiContractVersionGet**](docs/ApiContractApi.md#apicontractversionget) | **GET** /api-contract-versions/{id} |
*ApiContractApi* | [**apiContractVersionList**](docs/ApiContractApi.md#apicontractversionlist) | **GET** /api-contract-versions |
*ApiContractApi* | [**apiContractVersionPatch**](docs/ApiContractApi.md#apicontractversionpatch) | **PATCH** /api-contract-versions/{id} |
*ApiContractApi* | [**apiSubscriptionList**](docs/ApiContractApi.md#apisubscriptionlist) | **GET** /api-key-subscriptions |
*ApiContractApi* | [**apiSubscriptionUpsert**](docs/ApiContractApi.md#apisubscriptionupsert) | **PUT** /api-key-subscriptions |
*ApiKeyApi* | [**apiKeyCreate**](docs/ApiKeyApi.md#apikeycreate) | **POST** /api-keys |
*ApiKeyApi* | [**apiKeyList**](docs/ApiKeyApi.md#apikeylist) | **GET** /api-keys |
*ApiKeyApi* | [**apiKeyRevoke**](docs/ApiKeyApi.md#apikeyrevoke) | **PATCH** /api-keys/{id}/revoke |
*ApiUsageApi* | [**apiUsageAlertAcknowledge**](docs/ApiUsageApi.md#apiusagealertacknowledge) | **POST** /api-usage/alerts/{id}/acknowledge |
*ApiUsageApi* | [**apiUsageAlerts**](docs/ApiUsageApi.md#apiusagealerts) | **GET** /api-usage/alerts |
*ApiUsageApi* | [**apiUsageApiKeyDetails**](docs/ApiUsageApi.md#apiusageapikeydetails) | **GET** /api-usage/api-keys/{id} |
*ApiUsageApi* | [**apiUsageQuotaUpdate**](docs/ApiUsageApi.md#apiusagequotaupdate) | **PUT** /api-usage/api-keys/{id}/quota |
*ApiUsageApi* | [**apiUsageSeries**](docs/ApiUsageApi.md#apiusageseries) | **GET** /api-usage/series |
*ApiUsageApi* | [**apiUsageSummary**](docs/ApiUsageApi.md#apiusagesummary) | **GET** /api-usage/summary |
*AssistantsApi* | [**assistantGetAll**](docs/AssistantsApi.md#assistantgetall) | **GET** /assistants |
*AssistantsApi* | [**assistantUpdateMyInstitution**](docs/AssistantsApi.md#assistantupdatemyinstitution) | **PATCH** /assistants/me/institution |
*AttendanceApi* | [**attendanceAll**](docs/AttendanceApi.md#attendanceall) | **GET** /attendance/all |
*AttendanceApi* | [**attendanceBySession**](docs/AttendanceApi.md#attendancebysession) | **GET** /attendance/by-session/{sessionId} |
*AttendanceApi* | [**attendanceDelete**](docs/AttendanceApi.md#attendancedelete) | **DELETE** /attendance/{id} |
*AttendanceApi* | [**attendanceHeatmap**](docs/AttendanceApi.md#attendanceheatmap) | **GET** /attendance/heatmap |
*AttendanceApi* | [**attendanceManualAdd**](docs/AttendanceApi.md#attendancemanualadd) | **POST** /attendance/manual |
*AttendanceApi* | [**attendanceManualBulkAdd**](docs/AttendanceApi.md#attendancemanualbulkadd) | **POST** /attendance/manual-bulk |
*AttendanceApi* | [**attendanceMatrix**](docs/AttendanceApi.md#attendancematrix) | **GET** /attendance/matrix |
*AttendanceApi* | [**attendanceMy**](docs/AttendanceApi.md#attendancemy) | **GET** /attendance/my |
*AttendanceApi* | [**attendanceMyAll**](docs/AttendanceApi.md#attendancemyall) | **GET** /attendance/my-all |
*AttendanceApi* | [**attendanceMyQrToken**](docs/AttendanceApi.md#attendancemyqrtoken) | **GET** /attendance/my-qr-token |
*AttendanceApi* | [**attendanceScan**](docs/AttendanceApi.md#attendancescan) | **POST** /attendance/scan |
*AttendanceApi* | [**attendanceScanStudent**](docs/AttendanceApi.md#attendancescanstudent) | **POST** /attendance/scan-student |
*AttendanceApi* | [**attendanceStats**](docs/AttendanceApi.md#attendancestats) | **GET** /attendance/stats |
*AttendanceApi* | [**attendanceStudentStats**](docs/AttendanceApi.md#attendancestudentstats) | **GET** /attendance/student-stats |
*AttendanceApi* | [**attendanceWeeklyTrend**](docs/AttendanceApi.md#attendanceweeklytrend) | **GET** /attendance/weekly-trend |
*AuditApi* | [**auditGetAll**](docs/AuditApi.md#auditgetall) | **GET** /audit |
*AuditApi* | [**auditGetForFaculty**](docs/AuditApi.md#auditgetforfaculty) | **GET** /audit/my-faculty |
*AuthApi* | [**authApproveStudent**](docs/AuthApi.md#authapprovestudent) | **PATCH** /auth/approve-student/{id} |
*AuthApi* | [**authChangePassword**](docs/AuthApi.md#authchangepassword) | **POST** /auth/change-password |
*AuthApi* | [**authChangePasswordAssistant**](docs/AuthApi.md#authchangepasswordassistant) | **POST** /auth/change-password-assistant |
*AuthApi* | [**authConfirmPasswordReset**](docs/AuthApi.md#authconfirmpasswordreset) | **POST** /auth/confirm-password-reset |
*AuthApi* | [**authDeactivateAccount**](docs/AuthApi.md#authdeactivateaccount) | **POST** /auth/deactivate-account |
*AuthApi* | [**authDeactivateStudentAccount**](docs/AuthApi.md#authdeactivatestudentaccount) | **POST** /auth/deactivate-student-account |
*AuthApi* | [**authGetAdminProfile**](docs/AuthApi.md#authgetadminprofile) | **GET** /auth/admin-profile |
*AuthApi* | [**authGetAssistantEmailPreferences**](docs/AuthApi.md#authgetassistantemailpreferences) | **GET** /auth/assistant-email-preferences |
*AuthApi* | [**authGetAssistantProfile**](docs/AuthApi.md#authgetassistantprofile) | **GET** /auth/assistant-profile |
*AuthApi* | [**authGetStudentEmailPreferences**](docs/AuthApi.md#authgetstudentemailpreferences) | **GET** /auth/student-email-preferences |
*AuthApi* | [**authGetStudentProfile**](docs/AuthApi.md#authgetstudentprofile) | **GET** /auth/student-profile |
*AuthApi* | [**authListActiveSessions**](docs/AuthApi.md#authlistactivesessions) | **GET** /auth/sessions |
*AuthApi* | [**authLogin**](docs/AuthApi.md#authlogin) | **POST** /auth/login |
*AuthApi* | [**authRefresh**](docs/AuthApi.md#authrefresh) | **POST** /auth/refresh |
*AuthApi* | [**authRegister**](docs/AuthApi.md#authregister) | **POST** /auth/register |
*AuthApi* | [**authRequestPasswordReset**](docs/AuthApi.md#authrequestpasswordreset) | **POST** /auth/request-password-reset |
*AuthApi* | [**authResetStudentPassword**](docs/AuthApi.md#authresetstudentpassword) | **POST** /auth/reset-student-password |
*AuthApi* | [**authRevokeActiveSession**](docs/AuthApi.md#authrevokeactivesession) | **DELETE** /auth/sessions/{id} |
*AuthApi* | [**authRevokeOtherActiveSessions**](docs/AuthApi.md#authrevokeotheractivesessions) | **POST** /auth/sessions/revoke-others |
*AuthApi* | [**authSignInHistory**](docs/AuthApi.md#authsigninhistory) | **GET** /auth/sign-ins |
*AuthApi* | [**authToggle2fa**](docs/AuthApi.md#authtoggle2fa) | **POST** /auth/toggle-2fa |
*AuthApi* | [**authTwoFAStatus**](docs/AuthApi.md#authtwofastatus) | **GET** /auth/2fa-status |
*AuthApi* | [**authUpdateAssistantEmailPreferences**](docs/AuthApi.md#authupdateassistantemailpreferences) | **PATCH** /auth/assistant-email-preferences |
*AuthApi* | [**authUpdateAssistantProfile**](docs/AuthApi.md#authupdateassistantprofile) | **PATCH** /auth/assistant-profile |
*AuthApi* | [**authUpdateStudentEmailPreferences**](docs/AuthApi.md#authupdatestudentemailpreferences) | **PATCH** /auth/student-email-preferences |
*AuthApi* | [**authUpdateStudentProfile**](docs/AuthApi.md#authupdatestudentprofile) | **PATCH** /auth/student-profile |
*AuthApi* | [**authVerify2fa**](docs/AuthApi.md#authverify2fa) | **POST** /auth/verify-2fa |
*AuthApi* | [**webauthnDeleteCredential**](docs/AuthApi.md#webauthndeletecredential) | **DELETE** /auth/webauthn/credentials/{id} |
*AuthApi* | [**webauthnListCredentials**](docs/AuthApi.md#webauthnlistcredentials) | **GET** /auth/webauthn/credentials |
*AuthApi* | [**webauthnLoginBegin**](docs/AuthApi.md#webauthnloginbegin) | **POST** /auth/webauthn/login/begin |
*AuthApi* | [**webauthnLoginFinish**](docs/AuthApi.md#webauthnloginfinish) | **POST** /auth/webauthn/login/finish |
*AuthApi* | [**webauthnRegisterBegin**](docs/AuthApi.md#webauthnregisterbegin) | **POST** /auth/webauthn/register/begin |
*AuthApi* | [**webauthnRegisterFinish**](docs/AuthApi.md#webauthnregisterfinish) | **POST** /auth/webauthn/register/finish |
*BillingApi* | [**billingAnalytics**](docs/BillingApi.md#billinganalytics) | **GET** /admin/billing/analytics |
*BillingApi* | [**billingCostSummary**](docs/BillingApi.md#billingcostsummary) | **GET** /admin/billing/cost-summary |
*BillingApi* | [**billingCreateDraft**](docs/BillingApi.md#billingcreatedraft) | **POST** /admin/billing |
*BillingApi* | [**billingGet**](docs/BillingApi.md#billingget) | **GET** /admin/billing/{id} |
*BillingApi* | [**billingIssue**](docs/BillingApi.md#billingissue) | **POST** /admin/billing/{id}/issue |
*BillingApi* | [**billingList**](docs/BillingApi.md#billinglist) | **GET** /admin/billing |
*BillingApi* | [**billingMarkPaid**](docs/BillingApi.md#billingmarkpaid) | **POST** /admin/billing/{id}/mark-paid |
*BillingApi* | [**billingPdf**](docs/BillingApi.md#billingpdf) | **GET** /admin/billing/{id}/pdf |
*BillingApi* | [**billingRegeneratePdf**](docs/BillingApi.md#billingregeneratepdf) | **POST** /admin/billing/{id}/regenerate-pdf |
*BillingApi* | [**billingUpdateDraft**](docs/BillingApi.md#billingupdatedraft) | **PUT** /admin/billing/{id} |
*BillingApi* | [**billingUsage**](docs/BillingApi.md#billingusage) | **GET** /admin/billing/usage/{boundType}/{boundId} |
*BillingApi* | [**billingUsageForecast**](docs/BillingApi.md#billingusageforecast) | **GET** /admin/billing/usage/{boundType}/{boundId}/forecast |
*BillingApi* | [**billingUsageOverview**](docs/BillingApi.md#billingusageoverview) | **GET** /admin/billing/usage-overview |
*BillingApi* | [**billingVoid**](docs/BillingApi.md#billingvoid) | **POST** /admin/billing/{id}/void |
*ContentLibraryApi* | [**contentLibraryCollectionArchive**](docs/ContentLibraryApi.md#contentlibrarycollectionarchive) | **POST** /content-library/collections/{id}/archive |
*ContentLibraryApi* | [**contentLibraryCollectionCreate**](docs/ContentLibraryApi.md#contentlibrarycollectioncreate) | **POST** /content-library/collections |
*ContentLibraryApi* | [**contentLibraryCollectionGet**](docs/ContentLibraryApi.md#contentlibrarycollectionget) | **GET** /content-library/collections/{id} |
*ContentLibraryApi* | [**contentLibraryCollectionList**](docs/ContentLibraryApi.md#contentlibrarycollectionlist) | **GET** /content-library/collections |
*ContentLibraryApi* | [**contentLibraryCollectionPatch**](docs/ContentLibraryApi.md#contentlibrarycollectionpatch) | **PATCH** /content-library/collections/{id} |
*ContentLibraryApi* | [**contentLibraryCollectionPublish**](docs/ContentLibraryApi.md#contentlibrarycollectionpublish) | **POST** /content-library/collections/{id}/publish |
*ContentLibraryApi* | [**contentLibraryCollectionReferencesReplace**](docs/ContentLibraryApi.md#contentlibrarycollectionreferencesreplace) | **PUT** /content-library/collections/{id}/references |
*ContentLibraryApi* | [**contentLibraryReferenceList**](docs/ContentLibraryApi.md#contentlibraryreferencelist) | **GET** /content-library/references |
*ContentLibraryApi* | [**contentLibraryReferenceTaxonomyReplace**](docs/ContentLibraryApi.md#contentlibraryreferencetaxonomyreplace) | **PUT** /content-library/references/{contentType}/{contentId}/taxonomies |
*ContentLibraryApi* | [**contentLibraryTaxonomyArchive**](docs/ContentLibraryApi.md#contentlibrarytaxonomyarchive) | **POST** /content-library/taxonomy/{id}/archive |
*ContentLibraryApi* | [**contentLibraryTaxonomyCreate**](docs/ContentLibraryApi.md#contentlibrarytaxonomycreate) | **POST** /content-library/taxonomy |
*ContentLibraryApi* | [**contentLibraryTaxonomyList**](docs/ContentLibraryApi.md#contentlibrarytaxonomylist) | **GET** /content-library/taxonomy |
*ContentLibraryApi* | [**contentLibraryTaxonomyRename**](docs/ContentLibraryApi.md#contentlibrarytaxonomyrename) | **PATCH** /content-library/taxonomy/{id} |
*CourseDesignApi* | [**courseDesignDiscardDraft**](docs/CourseDesignApi.md#coursedesigndiscarddraft) | **DELETE** /course-design/subjects/{subjectId}/draft |
*CourseDesignApi* | [**courseDesignGet**](docs/CourseDesignApi.md#coursedesignget) | **GET** /course-design/subjects/{subjectId} |
*CourseDesignApi* | [**courseDesignPublish**](docs/CourseDesignApi.md#coursedesignpublish) | **POST** /course-design/subjects/{subjectId}/publish |
*CourseDesignApi* | [**courseDesignSaveDraft**](docs/CourseDesignApi.md#coursedesignsavedraft) | **PUT** /course-design/subjects/{subjectId}/draft |
*CourseHealthApi* | [**courseHealthSubject**](docs/CourseHealthApi.md#coursehealthsubject) | **GET** /course-health/subjects/{subjectId} |
*CoursePreviewApi* | [**coursePreviewRun**](docs/CoursePreviewApi.md#coursepreviewrun) | **GET** /course-preview/subjects/{subjectId} |
*CoursePreviewApi* | [**coursePreviewViewers**](docs/CoursePreviewApi.md#coursepreviewviewers) | **GET** /course-preview/subjects/{subjectId}/viewers |
*DataQualityApi* | [**dataQualityExceptionGet**](docs/DataQualityApi.md#dataqualityexceptionget) | **GET** /data-quality/exceptions/{id} |
*DataQualityApi* | [**dataQualityExceptionList**](docs/DataQualityApi.md#dataqualityexceptionlist) | **GET** /data-quality/exceptions |
*DataQualityApi* | [**dataQualityExceptionPatch**](docs/DataQualityApi.md#dataqualityexceptionpatch) | **PATCH** /data-quality/exceptions/{id} |
*DataQualityApi* | [**dataQualityExceptionReopen**](docs/DataQualityApi.md#dataqualityexceptionreopen) | **POST** /data-quality/exceptions/{id}/reopen |
*DataQualityApi* | [**dataQualityRemediationApply**](docs/DataQualityApi.md#dataqualityremediationapply) | **POST** /data-quality/remediations/{id}/apply |
*DataQualityApi* | [**dataQualityRemediationApprove**](docs/DataQualityApi.md#dataqualityremediationapprove) | **POST** /data-quality/remediations/{id}/approve |
*DataQualityApi* | [**dataQualityRemediationCreate**](docs/DataQualityApi.md#dataqualityremediationcreate) | **POST** /data-quality/remediations |
*DataQualityApi* | [**dataQualityRemediationGet**](docs/DataQualityApi.md#dataqualityremediationget) | **GET** /data-quality/remediations/{id} |
*DataQualityApi* | [**dataQualityRemediationList**](docs/DataQualityApi.md#dataqualityremediationlist) | **GET** /data-quality/remediations |
*DataQualityApi* | [**dataQualityRemediationOptions**](docs/DataQualityApi.md#dataqualityremediationoptions) | **GET** /data-quality/exceptions/{id}/remediation-options |
*DataQualityApi* | [**dataQualityRemediationRollback**](docs/DataQualityApi.md#dataqualityremediationrollback) | **POST** /data-quality/remediations/{id}/rollback |
*DataQualityApi* | [**dataQualityRunList**](docs/DataQualityApi.md#dataqualityrunlist) | **GET** /data-quality/runs |
*DataQualityApi* | [**dataQualityRunStart**](docs/DataQualityApi.md#dataqualityrunstart) | **POST** /data-quality/runs |
*DecksApi* | [**deckAcquireLease**](docs/DecksApi.md#deckacquirelease) | **POST** /decks/{id}/lease |
*DecksApi* | [**deckCreate**](docs/DecksApi.md#deckcreate) | **POST** /decks |
*DecksApi* | [**deckDelete**](docs/DecksApi.md#deckdelete) | **DELETE** /decks/{id} |
*DecksApi* | [**deckDuplicate**](docs/DecksApi.md#deckduplicate) | **POST** /decks/{id}/duplicate |
*DecksApi* | [**deckExportArchive**](docs/DecksApi.md#deckexportarchive) | **GET** /decks/{id}/archive |
*DecksApi* | [**deckExportArchiveBulk**](docs/DecksApi.md#deckexportarchivebulk) | **POST** /decks/archive/bulk |
*DecksApi* | [**deckFolderCreate**](docs/DecksApi.md#deckfoldercreate) | **POST** /deck-folders |
*DecksApi* | [**deckFolderDelete**](docs/DecksApi.md#deckfolderdelete) | **DELETE** /deck-folders/{id} |
*DecksApi* | [**deckFolderMove**](docs/DecksApi.md#deckfoldermove) | **POST** /deck-folders/{id}/move |
*DecksApi* | [**deckFolderShare**](docs/DecksApi.md#deckfoldershare) | **POST** /deck-folders/{id}/shares |
*DecksApi* | [**deckFolderUnshare**](docs/DecksApi.md#deckfolderunshare) | **DELETE** /deck-folders/{id}/shares/{assistantId} |
*DecksApi* | [**deckFolderUpdate**](docs/DecksApi.md#deckfolderupdate) | **PATCH** /deck-folders/{id} |
*DecksApi* | [**deckGetById**](docs/DecksApi.md#deckgetbyid) | **GET** /decks/{id} |
*DecksApi* | [**deckGetShares**](docs/DecksApi.md#deckgetshares) | **GET** /decks/{id}/shares |
*DecksApi* | [**deckMove**](docs/DecksApi.md#deckmove) | **POST** /decks/{id}/move |
*DecksApi* | [**deckRealtimeToken**](docs/DecksApi.md#deckrealtimetoken) | **POST** /decks/{id}/realtime-token |
*DecksApi* | [**deckRefreshLease**](docs/DecksApi.md#deckrefreshlease) | **PATCH** /decks/{id}/lease |
*DecksApi* | [**deckReleaseLease**](docs/DecksApi.md#deckreleaselease) | **DELETE** /decks/{id}/lease |
*DecksApi* | [**deckSetLock**](docs/DecksApi.md#decksetlock) | **POST** /decks/{id}/lock |
*DecksApi* | [**deckShare**](docs/DecksApi.md#deckshare) | **POST** /decks/{id}/shares |
*DecksApi* | [**deckTree**](docs/DecksApi.md#decktree) | **GET** /decks/subject/{subjectId}/tree |
*DecksApi* | [**deckUnshare**](docs/DecksApi.md#deckunshare) | **DELETE** /decks/{id}/shares/{assistantId} |
*DecksApi* | [**deckUpdate**](docs/DecksApi.md#deckupdate) | **PATCH** /decks/{id} |
*DepartmentsApi* | [**departmentQuotaGet**](docs/DepartmentsApi.md#departmentquotaget) | **GET** /admin/departments/{departmentId}/quota |
*DepartmentsApi* | [**departmentQuotaUpsert**](docs/DepartmentsApi.md#departmentquotaupsert) | **PUT** /admin/departments/{departmentId}/quota |
*DepartmentsApi* | [**departmentUsageList**](docs/DepartmentsApi.md#departmentusagelist) | **GET** /admin/faculties/{facultyId}/department-usage |
*DocumentsApi* | [**documentAcquireLease**](docs/DocumentsApi.md#documentacquirelease) | **POST** /documents/{id}/lease |
*DocumentsApi* | [**documentCreate**](docs/DocumentsApi.md#documentcreate) | **POST** /documents |
*DocumentsApi* | [**documentDelete**](docs/DocumentsApi.md#documentdelete) | **DELETE** /documents/{id} |
*DocumentsApi* | [**documentDuplicate**](docs/DocumentsApi.md#documentduplicate) | **POST** /documents/{id}/duplicate |
*DocumentsApi* | [**documentExportArchive**](docs/DocumentsApi.md#documentexportarchive) | **GET** /documents/{id}/archive |
*DocumentsApi* | [**documentExportArchiveBulk**](docs/DocumentsApi.md#documentexportarchivebulk) | **POST** /documents/archive/bulk |
*DocumentsApi* | [**documentFolderCreate**](docs/DocumentsApi.md#documentfoldercreate) | **POST** /document-folders |
*DocumentsApi* | [**documentFolderDelete**](docs/DocumentsApi.md#documentfolderdelete) | **DELETE** /document-folders/{id} |
*DocumentsApi* | [**documentFolderMove**](docs/DocumentsApi.md#documentfoldermove) | **POST** /document-folders/{id}/move |
*DocumentsApi* | [**documentFolderShare**](docs/DocumentsApi.md#documentfoldershare) | **POST** /document-folders/{id}/shares |
*DocumentsApi* | [**documentFolderUnshare**](docs/DocumentsApi.md#documentfolderunshare) | **DELETE** /document-folders/{id}/shares/{assistantId} |
*DocumentsApi* | [**documentFolderUpdate**](docs/DocumentsApi.md#documentfolderupdate) | **PATCH** /document-folders/{id} |
*DocumentsApi* | [**documentGetById**](docs/DocumentsApi.md#documentgetbyid) | **GET** /documents/{id} |
*DocumentsApi* | [**documentGetShares**](docs/DocumentsApi.md#documentgetshares) | **GET** /documents/{id}/shares |
*DocumentsApi* | [**documentMove**](docs/DocumentsApi.md#documentmove) | **POST** /documents/{id}/move |
*DocumentsApi* | [**documentRealtimeToken**](docs/DocumentsApi.md#documentrealtimetoken) | **POST** /documents/{id}/realtime-token |
*DocumentsApi* | [**documentRefreshLease**](docs/DocumentsApi.md#documentrefreshlease) | **PATCH** /documents/{id}/lease |
*DocumentsApi* | [**documentReleaseLease**](docs/DocumentsApi.md#documentreleaselease) | **DELETE** /documents/{id}/lease |
*DocumentsApi* | [**documentShare**](docs/DocumentsApi.md#documentshare) | **POST** /documents/{id}/shares |
*DocumentsApi* | [**documentTemplateCreate**](docs/DocumentsApi.md#documenttemplatecreate) | **POST** /documents/templates |
*DocumentsApi* | [**documentTemplateDelete**](docs/DocumentsApi.md#documenttemplatedelete) | **DELETE** /documents/templates/{id} |
*DocumentsApi* | [**documentTemplateGet**](docs/DocumentsApi.md#documenttemplateget) | **GET** /documents/templates/{id} |
*DocumentsApi* | [**documentTemplateList**](docs/DocumentsApi.md#documenttemplatelist) | **GET** /documents/templates |
*DocumentsApi* | [**documentTemplateUpdate**](docs/DocumentsApi.md#documenttemplateupdate) | **PUT** /documents/templates/{id} |
*DocumentsApi* | [**documentTree**](docs/DocumentsApi.md#documenttree) | **GET** /documents/subject/{subjectId}/tree |
*DocumentsApi* | [**documentUnshare**](docs/DocumentsApi.md#documentunshare) | **DELETE** /documents/{id}/shares/{assistantId} |
*DocumentsApi* | [**documentUpdate**](docs/DocumentsApi.md#documentupdate) | **PATCH** /documents/{id} |
*DraftsApi* | [**draftDelete**](docs/DraftsApi.md#draftdelete) | **DELETE** /drafts/{entityType} |
*DraftsApi* | [**draftGet**](docs/DraftsApi.md#draftget) | **GET** /drafts/{entityType} |
*DraftsApi* | [**draftList**](docs/DraftsApi.md#draftlist) | **GET** /drafts |
*DraftsApi* | [**draftSave**](docs/DraftsApi.md#draftsave) | **PUT** /drafts |
*ExamsApi* | [**assessmentBlueprintGet**](docs/ExamsApi.md#assessmentblueprintget) | **GET** /exams/papers/{id}/blueprint |
*ExamsApi* | [**examAssignSlot**](docs/ExamsApi.md#examassignslot) | **PATCH** /exams/terms/{id}/registrations/{registrationId} |
*ExamsApi* | [**examEligibilityList**](docs/ExamsApi.md#exameligibilitylist) | **GET** /exams/terms/{id}/eligibility |
*ExamsApi* | [**examEligibilitySet**](docs/ExamsApi.md#exameligibilityset) | **PUT** /exams/terms/{id}/eligibility |
*ExamsApi* | [**examMyTerms**](docs/ExamsApi.md#exammyterms) | **GET** /exams/my |
*ExamsApi* | [**examPaperPackageCreate**](docs/ExamsApi.md#exampaperpackagecreate) | **POST** /exams/subjects/{subjectId}/papers |
*ExamsApi* | [**examPaperPackageFinalize**](docs/ExamsApi.md#exampaperpackagefinalize) | **POST** /exams/papers/{id}/finalize |
*ExamsApi* | [**examPaperPackageGet**](docs/ExamsApi.md#exampaperpackageget) | **GET** /exams/papers/{id} |
*ExamsApi* | [**examPaperPackageList**](docs/ExamsApi.md#exampaperpackagelist) | **GET** /exams/subjects/{subjectId}/papers |
*ExamsApi* | [**examRegister**](docs/ExamsApi.md#examregister) | **POST** /exams/terms/{id}/register |
*ExamsApi* | [**examRegistrationList**](docs/ExamsApi.md#examregistrationlist) | **GET** /exams/terms/{id}/registrations |
*ExamsApi* | [**examSeatingGenerate**](docs/ExamsApi.md#examseatinggenerate) | **POST** /exams/terms/{id}/seating |
*ExamsApi* | [**examSeatingList**](docs/ExamsApi.md#examseatinglist) | **GET** /exams/terms/{id}/seating |
*ExamsApi* | [**examTermCreate**](docs/ExamsApi.md#examtermcreate) | **POST** /exams/subjects/{subjectId}/terms |
*ExamsApi* | [**examTermDelete**](docs/ExamsApi.md#examtermdelete) | **DELETE** /exams/terms/{id} |
*ExamsApi* | [**examTermList**](docs/ExamsApi.md#examtermlist) | **GET** /exams/subjects/{subjectId}/terms |
*ExamsApi* | [**examTermUpdate**](docs/ExamsApi.md#examtermupdate) | **PATCH** /exams/terms/{id} |
*ExamsApi* | [**examUnregister**](docs/ExamsApi.md#examunregister) | **DELETE** /exams/terms/{id}/register |
*FacultyManagerApi* | [**fmActivateAssistant**](docs/FacultyManagerApi.md#fmactivateassistant) | **PATCH** /faculty-manager/assistants/{id}/activate |
*FacultyManagerApi* | [**fmActivateStudent**](docs/FacultyManagerApi.md#fmactivatestudent) | **PATCH** /faculty-manager/students/{id}/activate |
*FacultyManagerApi* | [**fmApproveStudent**](docs/FacultyManagerApi.md#fmapprovestudent) | **PATCH** /faculty-manager/students/{id}/approve |
*FacultyManagerApi* | [**fmAssignAssistantToChair**](docs/FacultyManagerApi.md#fmassignassistanttochair) | **POST** /faculty-manager/chairs/{id}/assign-assistant |
*FacultyManagerApi* | [**fmAssignSubjectDepartment**](docs/FacultyManagerApi.md#fmassignsubjectdepartment) | **PATCH** /faculty-manager/subjects/{id}/department |
*FacultyManagerApi* | [**fmCreateAssistant**](docs/FacultyManagerApi.md#fmcreateassistant) | **POST** /faculty-manager/assistants |
*FacultyManagerApi* | [**fmCreateChair**](docs/FacultyManagerApi.md#fmcreatechair) | **POST** /faculty-manager/chairs |
*FacultyManagerApi* | [**fmCreateDepartment**](docs/FacultyManagerApi.md#fmcreatedepartment) | **POST** /faculty-manager/departments |
*FacultyManagerApi* | [**fmCreateStudyProgram**](docs/FacultyManagerApi.md#fmcreatestudyprogram) | **POST** /faculty-manager/study-programs |
*FacultyManagerApi* | [**fmDeleteChair**](docs/FacultyManagerApi.md#fmdeletechair) | **DELETE** /faculty-manager/chairs/{id} |
*FacultyManagerApi* | [**fmDeleteDepartment**](docs/FacultyManagerApi.md#fmdeletedepartment) | **DELETE** /faculty-manager/departments/{id} |
*FacultyManagerApi* | [**fmGetAnalyticsKpi**](docs/FacultyManagerApi.md#fmgetanalyticskpi) | **GET** /faculty-manager/analytics/kpi |
*FacultyManagerApi* | [**fmGetAssistantById**](docs/FacultyManagerApi.md#fmgetassistantbyid) | **GET** /faculty-manager/assistants/{id} |
*FacultyManagerApi* | [**fmGetAssistantSubjects**](docs/FacultyManagerApi.md#fmgetassistantsubjects) | **GET** /faculty-manager/assistants/{id}/subjects |
*FacultyManagerApi* | [**fmGetAssistantWorkload**](docs/FacultyManagerApi.md#fmgetassistantworkload) | **GET** /faculty-manager/analytics/assistant-workload |
*FacultyManagerApi* | [**fmGetAssistants**](docs/FacultyManagerApi.md#fmgetassistants) | **GET** /faculty-manager/assistants |
*FacultyManagerApi* | [**fmGetChairs**](docs/FacultyManagerApi.md#fmgetchairs) | **GET** /faculty-manager/departments/{deptId}/chairs |
*FacultyManagerApi* | [**fmGetDepartmentAnalytics**](docs/FacultyManagerApi.md#fmgetdepartmentanalytics) | **GET** /faculty-manager/analytics/departments |
*FacultyManagerApi* | [**fmGetDepartmentSubjects**](docs/FacultyManagerApi.md#fmgetdepartmentsubjects) | **GET** /faculty-manager/subjects |
*FacultyManagerApi* | [**fmGetDepartments**](docs/FacultyManagerApi.md#fmgetdepartments) | **GET** /faculty-manager/departments |
*FacultyManagerApi* | [**fmGetHealthScore**](docs/FacultyManagerApi.md#fmgethealthscore) | **GET** /faculty-manager/analytics/health-score |
*FacultyManagerApi* | [**fmGetPendingStudents**](docs/FacultyManagerApi.md#fmgetpendingstudents) | **GET** /faculty-manager/students/pending |
*FacultyManagerApi* | [**fmGetProfile**](docs/FacultyManagerApi.md#fmgetprofile) | **GET** /faculty-manager/me |
*FacultyManagerApi* | [**fmGetStudentById**](docs/FacultyManagerApi.md#fmgetstudentbyid) | **GET** /faculty-manager/students/{id} |
*FacultyManagerApi* | [**fmGetStudents**](docs/FacultyManagerApi.md#fmgetstudents) | **GET** /faculty-manager/students |
*FacultyManagerApi* | [**fmGetStudyPrograms**](docs/FacultyManagerApi.md#fmgetstudyprograms) | **GET** /faculty-manager/study-programs |
*FacultyManagerApi* | [**fmSetStudyProgramActive**](docs/FacultyManagerApi.md#fmsetstudyprogramactive) | **PATCH** /faculty-manager/study-programs/{id}/activate |
*FacultyManagerApi* | [**fmUnassignAssistantFromChair**](docs/FacultyManagerApi.md#fmunassignassistantfromchair) | **POST** /faculty-manager/chairs/{id}/unassign-assistant |
*FacultyManagerApi* | [**fmUpdateAssistant**](docs/FacultyManagerApi.md#fmupdateassistant) | **PATCH** /faculty-manager/assistants/{id} |
*FacultyManagerApi* | [**fmUpdateChair**](docs/FacultyManagerApi.md#fmupdatechair) | **PATCH** /faculty-manager/chairs/{id} |
*FacultyManagerApi* | [**fmUpdateDepartment**](docs/FacultyManagerApi.md#fmupdatedepartment) | **PATCH** /faculty-manager/departments/{id} |
*FacultyManagerApi* | [**fmUpdateStudyProgram**](docs/FacultyManagerApi.md#fmupdatestudyprogram) | **PATCH** /faculty-manager/study-programs/{id} |
*FlashcardsApi* | [**flashcardCreate**](docs/FlashcardsApi.md#flashcardcreate) | **POST** /flashcards/sets/{id}/cards |
*FlashcardsApi* | [**flashcardDelete**](docs/FlashcardsApi.md#flashcarddelete) | **DELETE** /flashcards/sets/{id}/cards/{cardId} |
*FlashcardsApi* | [**flashcardList**](docs/FlashcardsApi.md#flashcardlist) | **GET** /flashcards/sets/{id}/cards |
*FlashcardsApi* | [**flashcardSetCreate**](docs/FlashcardsApi.md#flashcardsetcreate) | **POST** /flashcards/sets |
*FlashcardsApi* | [**flashcardSetDelete**](docs/FlashcardsApi.md#flashcardsetdelete) | **DELETE** /flashcards/sets/{id} |
*FlashcardsApi* | [**flashcardSetList**](docs/FlashcardsApi.md#flashcardsetlist) | **GET** /flashcards/sets |
*FlashcardsApi* | [**flashcardSetUpdate**](docs/FlashcardsApi.md#flashcardsetupdate) | **PATCH** /flashcards/sets/{id} |
*FlashcardsApi* | [**flashcardShareLinkCreate**](docs/FlashcardsApi.md#flashcardsharelinkcreate) | **POST** /flashcards/sets/{id}/share |
*FlashcardsApi* | [**flashcardShareLinkGet**](docs/FlashcardsApi.md#flashcardsharelinkget) | **GET** /flashcards/sets/{id}/share |
*FlashcardsApi* | [**flashcardShareLinkRevoke**](docs/FlashcardsApi.md#flashcardsharelinkrevoke) | **DELETE** /flashcards/sets/{id}/share |
*FlashcardsApi* | [**flashcardUpdate**](docs/FlashcardsApi.md#flashcardupdate) | **PATCH** /flashcards/sets/{id}/cards/{cardId} |
*FlashcardsApi* | [**publicFlashcardSetGet**](docs/FlashcardsApi.md#publicflashcardsetget) | **GET** /public/flashcard-sets/{token} |
*FlashcardsApi* | [**publishedFlashcardSetCards**](docs/FlashcardsApi.md#publishedflashcardsetcards) | **GET** /published-flashcards/{id}/cards |
*FlashcardsApi* | [**publishedFlashcardSetCreate**](docs/FlashcardsApi.md#publishedflashcardsetcreate) | **POST** /published-flashcards/bank/{bankId} |
*FlashcardsApi* | [**publishedFlashcardSetDelete**](docs/FlashcardsApi.md#publishedflashcardsetdelete) | **DELETE** /published-flashcards/{id} |
*FlashcardsApi* | [**publishedFlashcardSetList**](docs/FlashcardsApi.md#publishedflashcardsetlist) | **GET** /published-flashcards/mine |
*FlashcardsApi* | [**publishedFlashcardSetPublish**](docs/FlashcardsApi.md#publishedflashcardsetpublish) | **PATCH** /published-flashcards/{id}/publish |
*FlashcardsApi* | [**studentPublishedFlashcardCards**](docs/FlashcardsApi.md#studentpublishedflashcardcards) | **GET** /published-flashcards/study/{id}/cards |
*FlashcardsApi* | [**studentPublishedFlashcardSetList**](docs/FlashcardsApi.md#studentpublishedflashcardsetlist) | **GET** /published-flashcards/subject/{subjectId} |
*FormsApi* | [**formCreate**](docs/FormsApi.md#formcreate) | **POST** /forms |
*FormsApi* | [**formDelete**](docs/FormsApi.md#formdelete) | **DELETE** /forms/{id} |
*FormsApi* | [**formDeleteResponse**](docs/FormsApi.md#formdeleteresponse) | **DELETE** /forms/{id}/responses/{responseId} |
*FormsApi* | [**formGetForAssistant**](docs/FormsApi.md#formgetforassistant) | **GET** /forms/{id} |
*FormsApi* | [**formGetMyResponse**](docs/FormsApi.md#formgetmyresponse) | **GET** /forms/{id}/my-response |
*FormsApi* | [**formGetPublic**](docs/FormsApi.md#formgetpublic) | **GET** /forms/public/{token} |
*FormsApi* | [**formGetPublicResults**](docs/FormsApi.md#formgetpublicresults) | **GET** /forms/public/{token}/results |
*FormsApi* | [**formGetResponseStats**](docs/FormsApi.md#formgetresponsestats) | **GET** /forms/{id}/response-stats |
*FormsApi* | [**formGetResponses**](docs/FormsApi.md#formgetresponses) | **GET** /forms/{id}/responses |
*FormsApi* | [**formGetStudentView**](docs/FormsApi.md#formgetstudentview) | **GET** /forms/{id}/student-view |
*FormsApi* | [**formListForAssistant**](docs/FormsApi.md#formlistforassistant) | **GET** /forms |
*FormsApi* | [**formListOpenForSubject**](docs/FormsApi.md#formlistopenforsubject) | **GET** /forms/subject/{subjectId}/open |
*FormsApi* | [**formListShares**](docs/FormsApi.md#formlistshares) | **GET** /forms/{id}/shares |
*FormsApi* | [**formShare**](docs/FormsApi.md#formshare) | **POST** /forms/{id}/shares |
*FormsApi* | [**formSubmitAuth**](docs/FormsApi.md#formsubmitauth) | **POST** /forms/{id}/submit-auth |
*FormsApi* | [**formSubmitPublic**](docs/FormsApi.md#formsubmitpublic) | **POST** /forms/public/{token}/submit |
*FormsApi* | [**formUnshare**](docs/FormsApi.md#formunshare) | **DELETE** /forms/{id}/shares/{assistantId} |
*FormsApi* | [**formUpdate**](docs/FormsApi.md#formupdate) | **PUT** /forms/{id} |
*FormsApi* | [**formUpdateResponse**](docs/FormsApi.md#formupdateresponse) | **PUT** /forms/{id}/responses/{responseId} |
*InstitutionsApi* | [**adminInstitutionCreateChair**](docs/InstitutionsApi.md#admininstitutioncreatechair) | **POST** /institutions/admin/chairs |
*InstitutionsApi* | [**adminInstitutionCreateDepartment**](docs/InstitutionsApi.md#admininstitutioncreatedepartment) | **POST** /institutions/admin/departments |
*InstitutionsApi* | [**adminInstitutionCreateFaculty**](docs/InstitutionsApi.md#admininstitutioncreatefaculty) | **POST** /institutions/admin/faculties |
*InstitutionsApi* | [**adminInstitutionCreateUniversity**](docs/InstitutionsApi.md#admininstitutioncreateuniversity) | **POST** /institutions/admin/universities |
*InstitutionsApi* | [**adminInstitutionDeleteChair**](docs/InstitutionsApi.md#admininstitutiondeletechair) | **DELETE** /institutions/admin/chairs/{id} |
*InstitutionsApi* | [**adminInstitutionDeleteDepartment**](docs/InstitutionsApi.md#admininstitutiondeletedepartment) | **DELETE** /institutions/admin/departments/{id} |
*InstitutionsApi* | [**adminInstitutionDeleteFaculty**](docs/InstitutionsApi.md#admininstitutiondeletefaculty) | **DELETE** /institutions/admin/faculties/{id} |
*InstitutionsApi* | [**adminInstitutionDeleteUniversity**](docs/InstitutionsApi.md#admininstitutiondeleteuniversity) | **DELETE** /institutions/admin/universities/{id} |
*InstitutionsApi* | [**adminInstitutionListChairsByDepartment**](docs/InstitutionsApi.md#admininstitutionlistchairsbydepartment) | **GET** /institutions/admin/departments/{deptId}/chairs |
*InstitutionsApi* | [**adminInstitutionListDepartmentsByFaculty**](docs/InstitutionsApi.md#admininstitutionlistdepartmentsbyfaculty) | **GET** /institutions/admin/faculties/{facId}/departments |
*InstitutionsApi* | [**adminInstitutionSetFacultyLicense**](docs/InstitutionsApi.md#admininstitutionsetfacultylicense) | **PATCH** /institutions/admin/faculties/{id}/license |
*InstitutionsApi* | [**adminInstitutionSetUniversityLicense**](docs/InstitutionsApi.md#admininstitutionsetuniversitylicense) | **PATCH** /institutions/admin/universities/{id}/license |
*InstitutionsApi* | [**adminInstitutionUpdateChair**](docs/InstitutionsApi.md#admininstitutionupdatechair) | **PATCH** /institutions/admin/chairs/{id} |
*InstitutionsApi* | [**adminInstitutionUpdateDepartment**](docs/InstitutionsApi.md#admininstitutionupdatedepartment) | **PATCH** /institutions/admin/departments/{id} |
*InstitutionsApi* | [**adminInstitutionUpdateFaculty**](docs/InstitutionsApi.md#admininstitutionupdatefaculty) | **PATCH** /institutions/admin/faculties/{id} |
*InstitutionsApi* | [**adminInstitutionUpdateUniversity**](docs/InstitutionsApi.md#admininstitutionupdateuniversity) | **PATCH** /institutions/admin/universities/{id} |
*InstitutionsApi* | [**institutionListChairsByDepartment**](docs/InstitutionsApi.md#institutionlistchairsbydepartment) | **GET** /institutions/departments/{deptId}/chairs |
*InstitutionsApi* | [**institutionListDepartmentsByFaculty**](docs/InstitutionsApi.md#institutionlistdepartmentsbyfaculty) | **GET** /institutions/faculties/{facId}/departments |
*InstitutionsApi* | [**institutionListFacultiesByUniversity**](docs/InstitutionsApi.md#institutionlistfacultiesbyuniversity) | **GET** /institutions/universities/{univId}/faculties |
*InstitutionsApi* | [**institutionListStudyProgramsByFaculty**](docs/InstitutionsApi.md#institutionliststudyprogramsbyfaculty) | **GET** /institutions/faculties/{facId}/study-programs |
*InstitutionsApi* | [**institutionListUniversities**](docs/InstitutionsApi.md#institutionlistuniversities) | **GET** /institutions/universities |
*IntegrationApi* | [**integrationChangelog**](docs/IntegrationApi.md#integrationchangelog) | **GET** /integrations/v1/meta/changelog |
*IntegrationApi* | [**integrationGrades**](docs/IntegrationApi.md#integrationgrades) | **GET** /integrations/v1/grades |
*IntegrationApi* | [**integrationGradesExport**](docs/IntegrationApi.md#integrationgradesexport) | **GET** /integrations/v1/grades/export |
*IntegrationApi* | [**integrationStudents**](docs/IntegrationApi.md#integrationstudents) | **GET** /integrations/v1/students |
*IntegrationCatalogApi* | [**integrationCatalogList**](docs/IntegrationCatalogApi.md#integrationcataloglist) | **GET** /integration-catalog |
*KnowledgeApi* | [**knowledgeBankAttemptsExport**](docs/KnowledgeApi.md#knowledgebankattemptsexport) | **GET** /knowledge/banks/{bankId}/attempts-export |
*KnowledgeApi* | [**knowledgeBankCreate**](docs/KnowledgeApi.md#knowledgebankcreate) | **POST** /knowledge/banks/subject/{subjectId} |
*KnowledgeApi* | [**knowledgeBankDelete**](docs/KnowledgeApi.md#knowledgebankdelete) | **DELETE** /knowledge/banks/{bankId} |
*KnowledgeApi* | [**knowledgeBankDeleteSummary**](docs/KnowledgeApi.md#knowledgebankdeletesummary) | **GET** /knowledge/banks/{bankId}/delete-summary |
*KnowledgeApi* | [**knowledgeBankDetail**](docs/KnowledgeApi.md#knowledgebankdetail) | **GET** /knowledge/banks/{bankId} |
*KnowledgeApi* | [**knowledgeBankDrawByDistribution**](docs/KnowledgeApi.md#knowledgebankdrawbydistribution) | **POST** /knowledge/banks/{bankId}/draw-by-distribution |
*KnowledgeApi* | [**knowledgeBankDrawRandom**](docs/KnowledgeApi.md#knowledgebankdrawrandom) | **GET** /knowledge/banks/{bankId}/random |
*KnowledgeApi* | [**knowledgeBankImport**](docs/KnowledgeApi.md#knowledgebankimport) | **POST** /knowledge/banks/subject/{subjectId}/import |
*KnowledgeApi* | [**knowledgeBankLinkSubject**](docs/KnowledgeApi.md#knowledgebanklinksubject) | **POST** /knowledge/banks/{bankId}/subjects/{subjectId} |
*KnowledgeApi* | [**knowledgeBankQuestionBulkCreate**](docs/KnowledgeApi.md#knowledgebankquestionbulkcreate) | **POST** /knowledge/banks/{bankId}/questions/bulk |
*KnowledgeApi* | [**knowledgeBankQuestionCreate**](docs/KnowledgeApi.md#knowledgebankquestioncreate) | **POST** /knowledge/banks/{bankId}/questions |
*KnowledgeApi* | [**knowledgeBankQuestionDelete**](docs/KnowledgeApi.md#knowledgebankquestiondelete) | **DELETE** /knowledge/banks/{bankId}/questions/{questionId} |
*KnowledgeApi* | [**knowledgeBankQuestionUpdate**](docs/KnowledgeApi.md#knowledgebankquestionupdate) | **PATCH** /knowledge/banks/{bankId}/questions/{questionId} |
*KnowledgeApi* | [**knowledgeBankQuestionsPaged**](docs/KnowledgeApi.md#knowledgebankquestionspaged) | **GET** /knowledge/banks/{bankId}/questions |
*KnowledgeApi* | [**knowledgeBankTagCreate**](docs/KnowledgeApi.md#knowledgebanktagcreate) | **POST** /knowledge/banks/{bankId}/tags |
*KnowledgeApi* | [**knowledgeBankTagsList**](docs/KnowledgeApi.md#knowledgebanktagslist) | **GET** /knowledge/banks/{bankId}/tags |
*KnowledgeApi* | [**knowledgeBankUnlinkSubject**](docs/KnowledgeApi.md#knowledgebankunlinksubject) | **DELETE** /knowledge/banks/{bankId}/subjects/{subjectId} |
*KnowledgeApi* | [**knowledgeBankUpdate**](docs/KnowledgeApi.md#knowledgebankupdate) | **PATCH** /knowledge/banks/{bankId} |
*KnowledgeApi* | [**knowledgeBanksBySubject**](docs/KnowledgeApi.md#knowledgebanksbysubject) | **GET** /knowledge/banks/subject/{subjectId} |
*KnowledgeApi* | [**knowledgeDuplicateGroups**](docs/KnowledgeApi.md#knowledgeduplicategroups) | **GET** /knowledge/practical/{activityId}/duplicates |
*KnowledgeApi* | [**knowledgeGradingQueue**](docs/KnowledgeApi.md#knowledgegradingqueue) | **GET** /knowledge/practical/grading-queue |
*KnowledgeApi* | [**knowledgeMySubmission**](docs/KnowledgeApi.md#knowledgemysubmission) | **GET** /knowledge/practical/{activityId}/my-submission |
*KnowledgeApi* | [**knowledgePracticalAttachmentDelete**](docs/KnowledgeApi.md#knowledgepracticalattachmentdelete) | **DELETE** /knowledge/practical/{activityId}/attachments/{attachmentId} |
*KnowledgeApi* | [**knowledgePracticalAttachmentDownload**](docs/KnowledgeApi.md#knowledgepracticalattachmentdownload) | **GET** /knowledge/practical/attachments/{attachmentId}/download |
*KnowledgeApi* | [**knowledgePracticalBySubject**](docs/KnowledgeApi.md#knowledgepracticalbysubject) | **GET** /knowledge/practical/subject/{subjectId} |
*KnowledgeApi* | [**knowledgePracticalCreate**](docs/KnowledgeApi.md#knowledgepracticalcreate) | **POST** /knowledge/practical/subject/{subjectId} |
*KnowledgeApi* | [**knowledgePracticalDelete**](docs/KnowledgeApi.md#knowledgepracticaldelete) | **DELETE** /knowledge/practical/{activityId} |
*KnowledgeApi* | [**knowledgePracticalDetail**](docs/KnowledgeApi.md#knowledgepracticaldetail) | **GET** /knowledge/practical/{activityId} |
*KnowledgeApi* | [**knowledgePracticalUpdate**](docs/KnowledgeApi.md#knowledgepracticalupdate) | **PATCH** /knowledge/practical/{activityId} |
*KnowledgeApi* | [**knowledgeQuestionBulkTagsSet**](docs/KnowledgeApi.md#knowledgequestionbulktagsset) | **PUT** /knowledge/questions/bulk-tags |
*KnowledgeApi* | [**knowledgeQuestionTagsSet**](docs/KnowledgeApi.md#knowledgequestiontagsset) | **PUT** /knowledge/questions/{questionId}/tags |
*KnowledgeApi* | [**knowledgeQuizAvailabilityClear**](docs/KnowledgeApi.md#knowledgequizavailabilityclear) | **DELETE** /knowledge/quizzes/{quizId}/availability/team/{teamId} |
*KnowledgeApi* | [**knowledgeQuizAvailabilityList**](docs/KnowledgeApi.md#knowledgequizavailabilitylist) | **GET** /knowledge/quizzes/{quizId}/availability |
*KnowledgeApi* | [**knowledgeQuizAvailabilitySet**](docs/KnowledgeApi.md#knowledgequizavailabilityset) | **PUT** /knowledge/quizzes/{quizId}/availability/team/{teamId} |
*KnowledgeApi* | [**knowledgeQuizCreate**](docs/KnowledgeApi.md#knowledgequizcreate) | **POST** /knowledge/quizzes/subject/{subjectId} |
*KnowledgeApi* | [**knowledgeQuizDelete**](docs/KnowledgeApi.md#knowledgequizdelete) | **DELETE** /knowledge/quizzes/{quizId} |
*KnowledgeApi* | [**knowledgeQuizDetail**](docs/KnowledgeApi.md#knowledgequizdetail) | **GET** /knowledge/quizzes/{quizId} |
*KnowledgeApi* | [**knowledgeQuizMyAvailability**](docs/KnowledgeApi.md#knowledgequizmyavailability) | **GET** /knowledge/quizzes/{quizId}/my-availability |
*KnowledgeApi* | [**knowledgeQuizQuestionStats**](docs/KnowledgeApi.md#knowledgequizquestionstats) | **GET** /knowledge/quizzes/{quizId}/question-stats |
*KnowledgeApi* | [**knowledgeQuizResults**](docs/KnowledgeApi.md#knowledgequizresults) | **GET** /knowledge/quizzes/{quizId}/results |
*KnowledgeApi* | [**knowledgeQuizSyncGrades**](docs/KnowledgeApi.md#knowledgequizsyncgrades) | **POST** /knowledge/quizzes/{quizId}/sync-grades |
*KnowledgeApi* | [**knowledgeQuizUpdate**](docs/KnowledgeApi.md#knowledgequizupdate) | **PATCH** /knowledge/quizzes/{quizId} |
*KnowledgeApi* | [**knowledgeSubmissionFileDelete**](docs/KnowledgeApi.md#knowledgesubmissionfiledelete) | **DELETE** /knowledge/practical/{activityId}/submit/{fileId} |
*KnowledgeApi* | [**knowledgeSubmissionFileDownload**](docs/KnowledgeApi.md#knowledgesubmissionfiledownload) | **GET** /knowledge/practical/submission-files/{fileId}/download |
*KnowledgeApi* | [**knowledgeSubmissionGrade**](docs/KnowledgeApi.md#knowledgesubmissiongrade) | **PATCH** /knowledge/practical/submissions/{submissionId}/grade |
*KnowledgeApi* | [**knowledgeSubmissionsList**](docs/KnowledgeApi.md#knowledgesubmissionslist) | **GET** /knowledge/practical/{activityId}/submissions |
*KnowledgeApi* | [**knowledgeTagDelete**](docs/KnowledgeApi.md#knowledgetagdelete) | **DELETE** /knowledge/tags/{tagId} |
*KnowledgeApi* | [**knowledgeTagUpdate**](docs/KnowledgeApi.md#knowledgetagupdate) | **PATCH** /knowledge/tags/{tagId} |
*LicenseApi* | [**licenseActivate**](docs/LicenseApi.md#licenseactivate) | **POST** /licenses/activate |
*LicenseApi* | [**licenseCurrent**](docs/LicenseApi.md#licensecurrent) | **GET** /licenses/current |
*LicenseAdminApi* | [**licenseAdminActivate**](docs/LicenseAdminApi.md#licenseadminactivate) | **POST** /admin/licenses/activate |
*LicenseAdminApi* | [**licenseAdminDeactivate**](docs/LicenseAdminApi.md#licenseadmindeactivate) | **POST** /admin/licenses/{id}/deactivate |
*LicenseAdminApi* | [**licenseAdminDelete**](docs/LicenseAdminApi.md#licenseadmindelete) | **DELETE** /admin/licenses/{id} |
*LicenseAdminApi* | [**licenseAdminExtend**](docs/LicenseAdminApi.md#licenseadminextend) | **POST** /admin/licenses/{id}/extend |
*LicenseAdminApi* | [**licenseAdminGet**](docs/LicenseAdminApi.md#licenseadminget) | **GET** /admin/licenses/{id} |
*LicenseAdminApi* | [**licenseAdminIssue**](docs/LicenseAdminApi.md#licenseadminissue) | **POST** /admin/licenses |
*LicenseAdminApi* | [**licenseAdminList**](docs/LicenseAdminApi.md#licenseadminlist) | **GET** /admin/licenses |
*LicenseAdminApi* | [**licenseAdminReactivate**](docs/LicenseAdminApi.md#licenseadminreactivate) | **POST** /admin/licenses/{id}/reactivate |
*LicenseAdminApi* | [**licenseAdminRevoke**](docs/LicenseAdminApi.md#licenseadminrevoke) | **POST** /admin/licenses/{id}/revoke |
*LicenseAdminApi* | [**licenseAdminSend**](docs/LicenseAdminApi.md#licenseadminsend) | **POST** /admin/licenses/{id}/send |
*LicenseAdminApi* | [**licenseAdminUpgrade**](docs/LicenseAdminApi.md#licenseadminupgrade) | **POST** /admin/licenses/{id}/upgrade |
*MailboxApi* | [**mailboxCreateAccount**](docs/MailboxApi.md#mailboxcreateaccount) | **POST** /mailbox/accounts |
*MailboxApi* | [**mailboxDeleteAccount**](docs/MailboxApi.md#mailboxdeleteaccount) | **DELETE** /mailbox/accounts/{id} |
*MailboxApi* | [**mailboxDeleteMessage**](docs/MailboxApi.md#mailboxdeletemessage) | **DELETE** /mailbox/messages/{uid} |
*MailboxApi* | [**mailboxGetAttachment**](docs/MailboxApi.md#mailboxgetattachment) | **GET** /mailbox/messages/{uid}/attachments/{index} |
*MailboxApi* | [**mailboxGetMessageBody**](docs/MailboxApi.md#mailboxgetmessagebody) | **GET** /mailbox/messages/{uid}/body |
*MailboxApi* | [**mailboxListAccounts**](docs/MailboxApi.md#mailboxlistaccounts) | **GET** /mailbox/accounts |
*MailboxApi* | [**mailboxListFolders**](docs/MailboxApi.md#mailboxlistfolders) | **GET** /mailbox/folders |
*MailboxApi* | [**mailboxListMessages**](docs/MailboxApi.md#mailboxlistmessages) | **GET** /mailbox/messages |
*MailboxApi* | [**mailboxPresets**](docs/MailboxApi.md#mailboxpresets) | **GET** /mailbox/presets |
*MailboxApi* | [**mailboxSend**](docs/MailboxApi.md#mailboxsend) | **POST** /mailbox/send |
*MailboxApi* | [**mailboxSetFlags**](docs/MailboxApi.md#mailboxsetflags) | **PATCH** /mailbox/messages/{uid}/flags |
*MailboxApi* | [**mailboxSync**](docs/MailboxApi.md#mailboxsync) | **POST** /mailbox/sync |
*MailboxApi* | [**mailboxTestConnection**](docs/MailboxApi.md#mailboxtestconnection) | **POST** /mailbox/accounts/test-connection |
*MaterialsApi* | [**materialCreate**](docs/MaterialsApi.md#materialcreate) | **POST** /materials/subject/{subjectId} |
*MaterialsApi* | [**materialCreatePublicToken**](docs/MaterialsApi.md#materialcreatepublictoken) | **POST** /materials/{id}/public-token |
*MaterialsApi* | [**materialDelete**](docs/MaterialsApi.md#materialdelete) | **DELETE** /materials/{id} |
*MaterialsApi* | [**materialDeleteAttachment**](docs/MaterialsApi.md#materialdeleteattachment) | **DELETE** /materials/{id}/attachments/{attachmentId} |
*MaterialsApi* | [**materialDownloadArchive**](docs/MaterialsApi.md#materialdownloadarchive) | **GET** /materials/subject/{subjectId}/archive |
*MaterialsApi* | [**materialGetAttachmentDownloadUrl**](docs/MaterialsApi.md#materialgetattachmentdownloadurl) | **GET** /materials/attachments/{attachmentId}/download |
*MaterialsApi* | [**materialGetById**](docs/MaterialsApi.md#materialgetbyid) | **GET** /materials/{id} |
*MaterialsApi* | [**materialGetBySubject**](docs/MaterialsApi.md#materialgetbysubject) | **GET** /materials/subject/{subjectId} |
*MaterialsApi* | [**materialGetBySubjectGrouped**](docs/MaterialsApi.md#materialgetbysubjectgrouped) | **GET** /materials/subject/{subjectId}/grouped |
*MaterialsApi* | [**materialGetPublicToken**](docs/MaterialsApi.md#materialgetpublictoken) | **GET** /materials/{id}/public-token |
*MaterialsApi* | [**materialReorder**](docs/MaterialsApi.md#materialreorder) | **POST** /materials/reorder |
*MaterialsApi* | [**materialRevokePublicToken**](docs/MaterialsApi.md#materialrevokepublictoken) | **DELETE** /materials/{id}/public-token |
*MaterialsApi* | [**materialSchedule**](docs/MaterialsApi.md#materialschedule) | **PATCH** /materials/{id}/schedule |
*MaterialsApi* | [**materialUpdate**](docs/MaterialsApi.md#materialupdate) | **PATCH** /materials/{id} |
*MaterialsApi* | [**publicMaterialDownload**](docs/MaterialsApi.md#publicmaterialdownload) | **GET** /public/materials/{token}/attachments/{attachmentId}/download |
*MaterialsApi* | [**publicMaterialGet**](docs/MaterialsApi.md#publicmaterialget) | **GET** /public/materials/{token} |
*NewsApi* | [**newsCreate**](docs/NewsApi.md#newscreate) | **POST** /news |
*NewsApi* | [**newsDelete**](docs/NewsApi.md#newsdelete) | **DELETE** /news/{id} |
*NewsApi* | [**newsListAll**](docs/NewsApi.md#newslistall) | **GET** /news |
*NewsApi* | [**newsListPublic**](docs/NewsApi.md#newslistpublic) | **GET** /news/public |
*NewsApi* | [**newsUpdate**](docs/NewsApi.md#newsupdate) | **PATCH** /news/{id} |
*NotificationsApi* | [**notificationGetPreferences**](docs/NotificationsApi.md#notificationgetpreferences) | **GET** /notifications/preferences |
*NotificationsApi* | [**notificationGetSnooze**](docs/NotificationsApi.md#notificationgetsnooze) | **GET** /notifications/snooze |
*NotificationsApi* | [**notificationList**](docs/NotificationsApi.md#notificationlist) | **GET** /notifications |
*NotificationsApi* | [**notificationMarkAllRead**](docs/NotificationsApi.md#notificationmarkallread) | **POST** /notifications/read-all |
*NotificationsApi* | [**notificationMarkOneRead**](docs/NotificationsApi.md#notificationmarkoneread) | **PATCH** /notifications/{id}/read |
*NotificationsApi* | [**notificationSend**](docs/NotificationsApi.md#notificationsend) | **POST** /notifications/send |
*NotificationsApi* | [**notificationSetSnooze**](docs/NotificationsApi.md#notificationsetsnooze) | **PUT** /notifications/snooze |
*NotificationsApi* | [**notificationUnreadCount**](docs/NotificationsApi.md#notificationunreadcount) | **GET** /notifications/unread-count |
*NotificationsApi* | [**notificationUpdatePreferences**](docs/NotificationsApi.md#notificationupdatepreferences) | **PUT** /notifications/preferences |
*OauthApi* | [**oauthAuthorize**](docs/OauthApi.md#oauthauthorize) | **POST** /oauth/authorize |
*OauthApi* | [**oauthConnectionList**](docs/OauthApi.md#oauthconnectionlist) | **GET** /oauth/connections |
*OauthApi* | [**oauthConnectionRevoke**](docs/OauthApi.md#oauthconnectionrevoke) | **DELETE** /oauth/connections/{id} |
*OauthApi* | [**oauthToken**](docs/OauthApi.md#oauthtoken) | **POST** /oauth/token |
*OauthApi* | [**oauthUserinfo**](docs/OauthApi.md#oauthuserinfo) | **GET** /oauth/userinfo |
*OfficeHoursApi* | [**officeHoursBookSlot**](docs/OfficeHoursApi.md#officehoursbookslot) | **POST** /office-hours/slots/{slotId}/book |
*OfficeHoursApi* | [**officeHoursBySubject**](docs/OfficeHoursApi.md#officehoursbysubject) | **GET** /office-hours/subject/{subjectId} |
*OfficeHoursApi* | [**officeHoursCancelBooking**](docs/OfficeHoursApi.md#officehourscancelbooking) | **DELETE** /office-hours/slots/{slotId}/book |
*OfficeHoursApi* | [**officeHoursCreateSlot**](docs/OfficeHoursApi.md#officehourscreateslot) | **POST** /office-hours/slots |
*OfficeHoursApi* | [**officeHoursDeleteSlot**](docs/OfficeHoursApi.md#officehoursdeleteslot) | **DELETE** /office-hours/slots/{slotId} |
*OfficeHoursApi* | [**officeHoursListSlots**](docs/OfficeHoursApi.md#officehourslistslots) | **GET** /office-hours/slots |
*OfficeHoursApi* | [**officeHoursMyBookings**](docs/OfficeHoursApi.md#officehoursmybookings) | **GET** /office-hours/my-bookings |
*OfficeHoursApi* | [**officeHoursSlotBookings**](docs/OfficeHoursApi.md#officehoursslotbookings) | **GET** /office-hours/slots/{slotId}/bookings |
*OfficeHoursApi* | [**officeHoursUpdateSlot**](docs/OfficeHoursApi.md#officehoursupdateslot) | **PATCH** /office-hours/slots/{slotId} |
*PlanApi* | [**planCatalog**](docs/PlanApi.md#plancatalog) | **GET** /plans/catalog |
*PlanAdminApi* | [**planAdminCreate**](docs/PlanAdminApi.md#planadmincreate) | **POST** /admin/plans |
*PlanAdminApi* | [**planAdminGet**](docs/PlanAdminApi.md#planadminget) | **GET** /admin/plans/{id} |
*PlanAdminApi* | [**planAdminList**](docs/PlanAdminApi.md#planadminlist) | **GET** /admin/plans |
*PlanAdminApi* | [**planAdminUpdate**](docs/PlanAdminApi.md#planadminupdate) | **PUT** /admin/plans/{id} |
*PostsApi* | [**postAttachmentDownload**](docs/PostsApi.md#postattachmentdownload) | **GET** /posts/attachments/{attachmentId}/download |
*PostsApi* | [**postCreate**](docs/PostsApi.md#postcreate) | **POST** /posts/subject/{subjectId} |
*PostsApi* | [**postDelete**](docs/PostsApi.md#postdelete) | **DELETE** /posts/{id} |
*PostsApi* | [**postDeleteAttachment**](docs/PostsApi.md#postdeleteattachment) | **DELETE** /posts/{id}/attachments/{attachmentId} |
*PostsApi* | [**postGetById**](docs/PostsApi.md#postgetbyid) | **GET** /posts/{id} |
*PostsApi* | [**postListBySubject**](docs/PostsApi.md#postlistbysubject) | **GET** /posts/subject/{subjectId} |
*PostsApi* | [**postSchedule**](docs/PostsApi.md#postschedule) | **PATCH** /posts/{id}/schedule |
*PostsApi* | [**postTemplateCreate**](docs/PostsApi.md#posttemplatecreate) | **POST** /posts/templates |
*PostsApi* | [**postTemplateDelete**](docs/PostsApi.md#posttemplatedelete) | **DELETE** /posts/templates/{templateId} |
*PostsApi* | [**postTemplateList**](docs/PostsApi.md#posttemplatelist) | **GET** /posts/templates |
*PostsApi* | [**postTemplateUpdate**](docs/PostsApi.md#posttemplateupdate) | **PATCH** /posts/templates/{templateId} |
*PostsApi* | [**postUpdate**](docs/PostsApi.md#postupdate) | **PATCH** /posts/{id} |
*PostsApi* | [**postUploadAttachment**](docs/PostsApi.md#postuploadattachment) | **POST** /posts/{id}/attachments |
*PostsApi* | [**postVotePoll**](docs/PostsApi.md#postvotepoll) | **POST** /posts/{id}/poll/vote |
*ReleaseCalendarApi* | [**releaseCalendarList**](docs/ReleaseCalendarApi.md#releasecalendarlist) | **GET** /release-calendar |
*ReleaseCalendarApi* | [**releaseCalendarSchedule**](docs/ReleaseCalendarApi.md#releasecalendarschedule) | **POST** /release-calendar |
*ReleaseCalendarApi* | [**releaseCalendarUnschedule**](docs/ReleaseCalendarApi.md#releasecalendarunschedule) | **DELETE** /release-calendar/{id} |
*ReleaseCalendarApi* | [**releaseContentCatalog**](docs/ReleaseCalendarApi.md#releasecontentcatalog) | **GET** /release-calendar/catalog |
*ReportsApi* | [**reportMonthly**](docs/ReportsApi.md#reportmonthly) | **GET** /reports/monthly |
*ReportsApi* | [**reportWeekly**](docs/ReportsApi.md#reportweekly) | **GET** /reports/weekly |
*ResourceBookingApi* | [**resourceBookingAddRoomEquipment**](docs/ResourceBookingApi.md#resourcebookingaddroomequipment) | **POST** /resource-booking/rooms/{roomId}/equipment |
*ResourceBookingApi* | [**resourceBookingApprove**](docs/ResourceBookingApi.md#resourcebookingapprove) | **POST** /resource-booking/bookings/{bookingId}/approve |
*ResourceBookingApi* | [**resourceBookingCancel**](docs/ResourceBookingApi.md#resourcebookingcancel) | **DELETE** /resource-booking/bookings/{bookingId} |
*ResourceBookingApi* | [**resourceBookingCreate**](docs/ResourceBookingApi.md#resourcebookingcreate) | **POST** /resource-booking/bookings |
*ResourceBookingApi* | [**resourceBookingCreateResource**](docs/ResourceBookingApi.md#resourcebookingcreateresource) | **POST** /resource-booking/resources |
*ResourceBookingApi* | [**resourceBookingCreateRoom**](docs/ResourceBookingApi.md#resourcebookingcreateroom) | **POST** /resource-booking/rooms |
*ResourceBookingApi* | [**resourceBookingDeleteResource**](docs/ResourceBookingApi.md#resourcebookingdeleteresource) | **DELETE** /resource-booking/resources/{resourceId} |
*ResourceBookingApi* | [**resourceBookingDeleteRoom**](docs/ResourceBookingApi.md#resourcebookingdeleteroom) | **DELETE** /resource-booking/rooms/{roomId} |
*ResourceBookingApi* | [**resourceBookingGetRoomEquipmentForBooking**](docs/ResourceBookingApi.md#resourcebookinggetroomequipmentforbooking) | **GET** /resource-booking/bookable-rooms/{roomId}/equipment |
*ResourceBookingApi* | [**resourceBookingListBookable**](docs/ResourceBookingApi.md#resourcebookinglistbookable) | **GET** /resource-booking/bookable-resources |
*ResourceBookingApi* | [**resourceBookingListBookableRooms**](docs/ResourceBookingApi.md#resourcebookinglistbookablerooms) | **GET** /resource-booking/bookable-rooms |
*ResourceBookingApi* | [**resourceBookingListForResource**](docs/ResourceBookingApi.md#resourcebookinglistforresource) | **GET** /resource-booking/resources/{resourceId}/bookings |
*ResourceBookingApi* | [**resourceBookingListForResourceOnDate**](docs/ResourceBookingApi.md#resourcebookinglistforresourceondate) | **GET** /resource-booking/resources/{resourceId}/bookings/day |
*ResourceBookingApi* | [**resourceBookingListForRoom**](docs/ResourceBookingApi.md#resourcebookinglistforroom) | **GET** /resource-booking/rooms/{roomId}/bookings |
*ResourceBookingApi* | [**resourceBookingListForRoomOnDate**](docs/ResourceBookingApi.md#resourcebookinglistforroomondate) | **GET** /resource-booking/rooms/{roomId}/bookings/day |
*ResourceBookingApi* | [**resourceBookingListPending**](docs/ResourceBookingApi.md#resourcebookinglistpending) | **GET** /resource-booking/pending-bookings |
*ResourceBookingApi* | [**resourceBookingListResources**](docs/ResourceBookingApi.md#resourcebookinglistresources) | **GET** /resource-booking/resources |
*ResourceBookingApi* | [**resourceBookingListRoomEquipment**](docs/ResourceBookingApi.md#resourcebookinglistroomequipment) | **GET** /resource-booking/rooms/{roomId}/equipment |
*ResourceBookingApi* | [**resourceBookingListRooms**](docs/ResourceBookingApi.md#resourcebookinglistrooms) | **GET** /resource-booking/rooms |
*ResourceBookingApi* | [**resourceBookingMyBookings**](docs/ResourceBookingApi.md#resourcebookingmybookings) | **GET** /resource-booking/my-bookings |
*ResourceBookingApi* | [**resourceBookingReject**](docs/ResourceBookingApi.md#resourcebookingreject) | **POST** /resource-booking/bookings/{bookingId}/reject |
*ResourceBookingApi* | [**resourceBookingRemoveRoomEquipment**](docs/ResourceBookingApi.md#resourcebookingremoveroomequipment) | **DELETE** /resource-booking/rooms/{roomId}/equipment/{equipmentId} |
*ResourceBookingApi* | [**resourceBookingRequest**](docs/ResourceBookingApi.md#resourcebookingrequest) | **POST** /resource-booking/booking-requests |
*ResourceBookingApi* | [**resourceBookingUpdateResource**](docs/ResourceBookingApi.md#resourcebookingupdateresource) | **PATCH** /resource-booking/resources/{resourceId} |
*ResourceBookingApi* | [**resourceBookingUpdateRoom**](docs/ResourceBookingApi.md#resourcebookingupdateroom) | **PATCH** /resource-booking/rooms/{roomId} |
*ResourceBookingApi* | [**resourceBookingUpdateRoomEquipment**](docs/ResourceBookingApi.md#resourcebookingupdateroomequipment) | **PATCH** /resource-booking/rooms/{roomId}/equipment/{equipmentId} |
*ScoresheetApi* | [**bulkGradeImportCommit**](docs/ScoresheetApi.md#bulkgradeimportcommit) | **POST** /score-sheets/bulk-grade-import/commit |
*ScoresheetApi* | [**bulkGradeImportPreview**](docs/ScoresheetApi.md#bulkgradeimportpreview) | **POST** /score-sheets/bulk-grade-import/preview |
*ScoresheetApi* | [**scoreSheetAddColumn**](docs/ScoresheetApi.md#scoresheetaddcolumn) | **POST** /score-sheets/{id}/columns |
*ScoresheetApi* | [**scoreSheetAddRow**](docs/ScoresheetApi.md#scoresheetaddrow) | **POST** /score-sheets/{id}/rows |
*ScoresheetApi* | [**scoreSheetCopyColumns**](docs/ScoresheetApi.md#scoresheetcopycolumns) | **POST** /score-sheets/{id}/copy-columns |
*ScoresheetApi* | [**scoreSheetCreate**](docs/ScoresheetApi.md#scoresheetcreate) | **POST** /score-sheets |
*ScoresheetApi* | [**scoreSheetDelete**](docs/ScoresheetApi.md#scoresheetdelete) | **DELETE** /score-sheets/{id} |
*ScoresheetApi* | [**scoreSheetDeleteColumn**](docs/ScoresheetApi.md#scoresheetdeletecolumn) | **DELETE** /score-sheets/columns/{colId} |
*ScoresheetApi* | [**scoreSheetDeleteRow**](docs/ScoresheetApi.md#scoresheetdeleterow) | **DELETE** /score-sheets/rows/{rowId} |
*ScoresheetApi* | [**scoreSheetDistribution**](docs/ScoresheetApi.md#scoresheetdistribution) | **GET** /score-sheets/{id}/distribution |
*ScoresheetApi* | [**scoreSheetGet**](docs/ScoresheetApi.md#scoresheetget) | **GET** /score-sheets/{id} |
*ScoresheetApi* | [**scoreSheetImportStudents**](docs/ScoresheetApi.md#scoresheetimportstudents) | **POST** /score-sheets/{id}/import-students |
*ScoresheetApi* | [**scoreSheetList**](docs/ScoresheetApi.md#scoresheetlist) | **GET** /score-sheets |
*ScoresheetApi* | [**scoreSheetLock**](docs/ScoresheetApi.md#scoresheetlock) | **PATCH** /score-sheets/{id}/lock |
*ScoresheetApi* | [**scoreSheetRename**](docs/ScoresheetApi.md#scoresheetrename) | **PATCH** /score-sheets/{id}/rename |
*ScoresheetApi* | [**scoreSheetReorderColumns**](docs/ScoresheetApi.md#scoresheetreordercolumns) | **POST** /score-sheets/{id}/columns/reorder |
*ScoresheetApi* | [**scoreSheetSetCell**](docs/ScoresheetApi.md#scoresheetsetcell) | **PUT** /score-sheets/cells |
*ScoresheetApi* | [**scoreSheetStudentSheet**](docs/ScoresheetApi.md#scoresheetstudentsheet) | **GET** /score-sheets/student/sheet/{sheetId} |
*ScoresheetApi* | [**scoreSheetStudentSubjects**](docs/ScoresheetApi.md#scoresheetstudentsubjects) | **GET** /score-sheets/student/subjects |
*ScoresheetApi* | [**scoreSheetTransfer**](docs/ScoresheetApi.md#scoresheettransfer) | **POST** /score-sheets/transfer |
*ScoresheetApi* | [**scoreSheetUnlock**](docs/ScoresheetApi.md#scoresheetunlock) | **PATCH** /score-sheets/{id}/unlock |
*ScoresheetApi* | [**scoreSheetUpdateColumn**](docs/ScoresheetApi.md#scoresheetupdatecolumn) | **PATCH** /score-sheets/columns/{colId} |
*ScoresheetApi* | [**scoreSheetUpdateRow**](docs/ScoresheetApi.md#scoresheetupdaterow) | **PATCH** /score-sheets/rows/{rowId} |
*ScoresheetApi* | [**scoresheetVersionCreate**](docs/ScoresheetApi.md#scoresheetversioncreate) | **POST** /versions |
*ScoresheetApi* | [**scoresheetVersionGet**](docs/ScoresheetApi.md#scoresheetversionget) | **GET** /versions/{id} |
*ScoresheetApi* | [**scoresheetVersionList**](docs/ScoresheetApi.md#scoresheetversionlist) | **GET** /versions |
*SessionApi* | [**sessionActive**](docs/SessionApi.md#sessionactive) | **GET** /sessions/active |
*SessionApi* | [**sessionDelete**](docs/SessionApi.md#sessiondelete) | **DELETE** /sessions/{id} |
*SessionApi* | [**sessionGenerate**](docs/SessionApi.md#sessiongenerate) | **POST** /sessions/generate |
*SessionApi* | [**sessionInvalidate**](docs/SessionApi.md#sessioninvalidate) | **POST** /sessions/invalidate |
*SessionApi* | [**sessionList**](docs/SessionApi.md#sessionlist) | **GET** /sessions |
*SessionApi* | [**sessionRotate**](docs/SessionApi.md#sessionrotate) | **POST** /sessions/rotate/{id} |
*SessionApi* | [**sessionStudent**](docs/SessionApi.md#sessionstudent) | **GET** /sessions/student |
*SisSyncApi* | [**sisConflictList**](docs/SisSyncApi.md#sisconflictlist) | **GET** /sis-sync/connectors/{id}/conflicts |
*SisSyncApi* | [**sisConflictResolve**](docs/SisSyncApi.md#sisconflictresolve) | **POST** /sis-sync/connectors/{id}/conflicts/{conflictId}/resolve |
*SisSyncApi* | [**sisConnectorCreate**](docs/SisSyncApi.md#sisconnectorcreate) | **POST** /sis-sync/connectors |
*SisSyncApi* | [**sisConnectorDelete**](docs/SisSyncApi.md#sisconnectordelete) | **DELETE** /sis-sync/connectors/{id} |
*SisSyncApi* | [**sisConnectorGet**](docs/SisSyncApi.md#sisconnectorget) | **GET** /sis-sync/connectors/{id} |
*SisSyncApi* | [**sisConnectorList**](docs/SisSyncApi.md#sisconnectorlist) | **GET** /sis-sync/connectors |
*SisSyncApi* | [**sisConnectorPatch**](docs/SisSyncApi.md#sisconnectorpatch) | **PATCH** /sis-sync/connectors/{id} |
*SisSyncApi* | [**sisConnectorPreview**](docs/SisSyncApi.md#sisconnectorpreview) | **POST** /sis-sync/connectors/{id}/preview |
*SisSyncApi* | [**sisConnectorRun**](docs/SisSyncApi.md#sisconnectorrun) | **POST** /sis-sync/connectors/{id}/run |
*SisSyncApi* | [**sisConnectorTest**](docs/SisSyncApi.md#sisconnectortest) | **POST** /sis-sync/connectors/{id}/test |
*SisSyncApi* | [**sisMappingList**](docs/SisSyncApi.md#sismappinglist) | **GET** /sis-sync/connectors/{id}/mappings |
*SisSyncApi* | [**sisMappingUpsert**](docs/SisSyncApi.md#sismappingupsert) | **PUT** /sis-sync/connectors/{id}/mappings |
*SisSyncApi* | [**sisRunGet**](docs/SisSyncApi.md#sisrunget) | **GET** /sis-sync/connectors/{id}/runs/{runId} |
*SisSyncApi* | [**sisRunList**](docs/SisSyncApi.md#sisrunlist) | **GET** /sis-sync/connectors/{id}/runs |
*StorageSettingsApi* | [**storageSettingsCurrent**](docs/StorageSettingsApi.md#storagesettingscurrent) | **GET** /storage-settings/current |
*StorageSettingsApi* | [**storageSettingsDisableByos**](docs/StorageSettingsApi.md#storagesettingsdisablebyos) | **DELETE** /storage-settings/byos |
*StorageSettingsApi* | [**storageSettingsEnableByos**](docs/StorageSettingsApi.md#storagesettingsenablebyos) | **PUT** /storage-settings/byos |
*StudentsApi* | [**studentDelete**](docs/StudentsApi.md#studentdelete) | **DELETE** /students/{id} |
*StudentsApi* | [**studentFilterOptions**](docs/StudentsApi.md#studentfilteroptions) | **GET** /students/filter-options |
*StudentsApi* | [**studentImportCommit**](docs/StudentsApi.md#studentimportcommit) | **POST** /admin/students/import/commit |
*StudentsApi* | [**studentImportPreview**](docs/StudentsApi.md#studentimportpreview) | **POST** /admin/students/import/preview |
*StudentsApi* | [**studentList**](docs/StudentsApi.md#studentlist) | **GET** /students |
*StudentsApi* | [**studentMe**](docs/StudentsApi.md#studentme) | **GET** /students/me |
*StudentsApi* | [**studentPending**](docs/StudentsApi.md#studentpending) | **GET** /students/pending |
*StudentsApi* | [**studentUpdate**](docs/StudentsApi.md#studentupdate) | **PUT** /students/{id} |
*SubjectsApi* | [**subjectActivate**](docs/SubjectsApi.md#subjectactivate) | **PATCH** /subjects/{id}/activate |
*SubjectsApi* | [**subjectAddAssistant**](docs/SubjectsApi.md#subjectaddassistant) | **POST** /subjects/{id}/assistants |
*SubjectsApi* | [**subjectCreate**](docs/SubjectsApi.md#subjectcreate) | **POST** /subjects |
*SubjectsApi* | [**subjectCreateFromTemplate**](docs/SubjectsApi.md#subjectcreatefromtemplate) | **POST** /subjects/from-template |
*SubjectsApi* | [**subjectDeactivate**](docs/SubjectsApi.md#subjectdeactivate) | **DELETE** /subjects/{id} |
*SubjectsApi* | [**subjectEnrollByCode**](docs/SubjectsApi.md#subjectenrollbycode) | **POST** /subjects/enroll-by-code |
*SubjectsApi* | [**subjectEnrollStudent**](docs/SubjectsApi.md#subjectenrollstudent) | **POST** /subjects/{id}/enroll |
*SubjectsApi* | [**subjectEnrollStudentsBulk**](docs/SubjectsApi.md#subjectenrollstudentsbulk) | **POST** /subjects/{id}/enroll-bulk |
*SubjectsApi* | [**subjectGetAll**](docs/SubjectsApi.md#subjectgetall) | **GET** /subjects |
*SubjectsApi* | [**subjectGetAssistants**](docs/SubjectsApi.md#subjectgetassistants) | **GET** /subjects/{id}/assistants |
*SubjectsApi* | [**subjectGetAvailableStudents**](docs/SubjectsApi.md#subjectgetavailablestudents) | **GET** /subjects/{subjectId}/available-students |
*SubjectsApi* | [**subjectGetBrowsable**](docs/SubjectsApi.md#subjectgetbrowsable) | **GET** /subjects/browsable |
*SubjectsApi* | [**subjectGetEnrolled**](docs/SubjectsApi.md#subjectgetenrolled) | **GET** /subjects/enrolled |
*SubjectsApi* | [**subjectGetMy**](docs/SubjectsApi.md#subjectgetmy) | **GET** /subjects/my |
*SubjectsApi* | [**subjectGetMyInactive**](docs/SubjectsApi.md#subjectgetmyinactive) | **GET** /subjects/my/inactive |
*SubjectsApi* | [**subjectGetStorageUsage**](docs/SubjectsApi.md#subjectgetstorageusage) | **GET** /subjects/{id}/storage-usage |
*SubjectsApi* | [**subjectGetStudents**](docs/SubjectsApi.md#subjectgetstudents) | **GET** /subjects/{id}/students |
*SubjectsApi* | [**subjectGetStudentsPaged**](docs/SubjectsApi.md#subjectgetstudentspaged) | **GET** /subjects/{id}/students/paged |
*SubjectsApi* | [**subjectRegenerateEnrollCode**](docs/SubjectsApi.md#subjectregenerateenrollcode) | **POST** /subjects/{id}/enroll-code |
*SubjectsApi* | [**subjectRemoveAssistant**](docs/SubjectsApi.md#subjectremoveassistant) | **DELETE** /subjects/{id}/assistants/{assistantId} |
*SubjectsApi* | [**subjectReorder**](docs/SubjectsApi.md#subjectreorder) | **PATCH** /subjects/reorder |
*SubjectsApi* | [**subjectSelfEnroll**](docs/SubjectsApi.md#subjectselfenroll) | **POST** /subjects/{id}/self-enroll |
*SubjectsApi* | [**subjectSelfUnenroll**](docs/SubjectsApi.md#subjectselfunenroll) | **DELETE** /subjects/{id}/self-enroll |
*SubjectsApi* | [**subjectTemplatePreview**](docs/SubjectsApi.md#subjecttemplatepreview) | **GET** /subjects/from-template/{templateSubjectId}/preview |
*SubjectsApi* | [**subjectUnenrollStudent**](docs/SubjectsApi.md#subjectunenrollstudent) | **DELETE** /subjects/{id}/enroll/{studentId} |
*SubjectsApi* | [**subjectUpdate**](docs/SubjectsApi.md#subjectupdate) | **PATCH** /subjects/{id} |
*SyllabusApi* | [**syllabusCreate**](docs/SyllabusApi.md#syllabuscreate) | **POST** /syllabus/subjects/{subjectId} |
*SyllabusApi* | [**syllabusDelete**](docs/SyllabusApi.md#syllabusdelete) | **DELETE** /syllabus/{id} |
*SyllabusApi* | [**syllabusList**](docs/SyllabusApi.md#syllabuslist) | **GET** /syllabus/subjects/{subjectId} |
*SyllabusApi* | [**syllabusUpdate**](docs/SyllabusApi.md#syllabusupdate) | **PATCH** /syllabus/{id} |
*SystemApi* | [**healthLive**](docs/SystemApi.md#healthlive) | **GET** /health/live |
*SystemApi* | [**healthReady**](docs/SystemApi.md#healthready) | **GET** /health/ready |
*SystemApi* | [**healthStatus**](docs/SystemApi.md#healthstatus) | **GET** /health/status |
*SystemApi* | [**maintenanceCancelSchedule**](docs/SystemApi.md#maintenancecancelschedule) | **POST** /maintenance/schedule/cancel |
*SystemApi* | [**maintenanceSchedule**](docs/SystemApi.md#maintenanceschedule) | **POST** /maintenance/schedule |
*SystemApi* | [**maintenanceStart**](docs/SystemApi.md#maintenancestart) | **POST** /maintenance/start |
*SystemApi* | [**maintenanceStatus**](docs/SystemApi.md#maintenancestatus) | **GET** /maintenance/status |
*SystemApi* | [**maintenanceStop**](docs/SystemApi.md#maintenancestop) | **POST** /maintenance/stop |
*TeamsApi* | [**teamAddMember**](docs/TeamsApi.md#teamaddmember) | **POST** /teams/{teamId}/members |
*TeamsApi* | [**teamAddMembersBulk**](docs/TeamsApi.md#teamaddmembersbulk) | **POST** /teams/{teamId}/members/bulk |
*TeamsApi* | [**teamCreate**](docs/TeamsApi.md#teamcreate) | **POST** /teams/subjects/{subjectId} |
*TeamsApi* | [**teamDelete**](docs/TeamsApi.md#teamdelete) | **DELETE** /teams/{teamId} |
*TeamsApi* | [**teamList**](docs/TeamsApi.md#teamlist) | **GET** /teams/subjects/{subjectId} |
*TeamsApi* | [**teamMyTeam**](docs/TeamsApi.md#teammyteam) | **GET** /teams/subjects/{subjectId}/my |
*TeamsApi* | [**teamRandomize**](docs/TeamsApi.md#teamrandomize) | **POST** /teams/subjects/{subjectId}/randomize |
*TeamsApi* | [**teamRemoveMember**](docs/TeamsApi.md#teamremovemember) | **DELETE** /teams/{teamId}/members/{studentId} |
*TeamsApi* | [**teamRename**](docs/TeamsApi.md#teamrename) | **PATCH** /teams/{teamId} |
*TimetableApi* | [**timetableApproveChangeRequest**](docs/TimetableApi.md#timetableapprovechangerequest) | **POST** /timetable/change-requests/{requestId}/approve |
*TimetableApi* | [**timetableCheckEntryConflicts**](docs/TimetableApi.md#timetablecheckentryconflicts) | **GET** /timetable/entries/{entryId}/conflicts |
*TimetableApi* | [**timetableCreateEntry**](docs/TimetableApi.md#timetablecreateentry) | **POST** /timetable/versions/{versionId}/entries |
*TimetableApi* | [**timetableCreateRoomAvailability**](docs/TimetableApi.md#timetablecreateroomavailability) | **POST** /timetable/room-availability |
*TimetableApi* | [**timetableCreateStudentGroup**](docs/TimetableApi.md#timetablecreatestudentgroup) | **POST** /timetable/student-groups |
*TimetableApi* | [**timetableCreateTeacherAvailability**](docs/TimetableApi.md#timetablecreateteacheravailability) | **POST** /timetable/teacher-availability |
*TimetableApi* | [**timetableDeleteEntry**](docs/TimetableApi.md#timetabledeleteentry) | **DELETE** /timetable/entries/{entryId} |
*TimetableApi* | [**timetableDeleteRoomAvailability**](docs/TimetableApi.md#timetabledeleteroomavailability) | **DELETE** /timetable/room-availability/{roomId}/{availabilityId} |
*TimetableApi* | [**timetableDeleteStudentGroup**](docs/TimetableApi.md#timetabledeletestudentgroup) | **DELETE** /timetable/student-groups/{groupId} |
*TimetableApi* | [**timetableDeleteTeacherAvailability**](docs/TimetableApi.md#timetabledeleteteacheravailability) | **DELETE** /timetable/teacher-availability/{assistantId}/{availabilityId} |
*TimetableApi* | [**timetableDeleteVersion**](docs/TimetableApi.md#timetabledeleteversion) | **DELETE** /timetable/versions/{versionId} |
*TimetableApi* | [**timetableGenerateFacultySchedule**](docs/TimetableApi.md#timetablegeneratefacultyschedule) | **POST** /timetable/faculty-schedules/generate |
*TimetableApi* | [**timetableGenerateVersion**](docs/TimetableApi.md#timetablegenerateversion) | **POST** /timetable/versions/generate |
*TimetableApi* | [**timetableGetRoomOccupancyPdf**](docs/TimetableApi.md#timetablegetroomoccupancypdf) | **GET** /timetable/versions/{versionId}/room-occupancy/pdf |
*TimetableApi* | [**timetableGetVersionHistory**](docs/TimetableApi.md#timetablegetversionhistory) | **GET** /timetable/versions/{versionId}/history |
*TimetableApi* | [**timetableGetVersionPdf**](docs/TimetableApi.md#timetablegetversionpdf) | **GET** /timetable/versions/{versionId}/pdf |
*TimetableApi* | [**timetableListEntries**](docs/TimetableApi.md#timetablelistentries) | **GET** /timetable/versions/{versionId}/entries |
*TimetableApi* | [**timetableListPendingChangeRequests**](docs/TimetableApi.md#timetablelistpendingchangerequests) | **GET** /timetable/pending-change-requests |
*TimetableApi* | [**timetableListRoomAvailability**](docs/TimetableApi.md#timetablelistroomavailability) | **GET** /timetable/room-availability/{roomId} |
*TimetableApi* | [**timetableListStudentGroups**](docs/TimetableApi.md#timetableliststudentgroups) | **GET** /timetable/student-groups |
*TimetableApi* | [**timetableListTeacherAvailability**](docs/TimetableApi.md#timetablelistteacheravailability) | **GET** /timetable/teacher-availability/{assistantId} |
*TimetableApi* | [**timetableListVersions**](docs/TimetableApi.md#timetablelistversions) | **GET** /timetable/versions |
*TimetableApi* | [**timetableLockEntry**](docs/TimetableApi.md#timetablelockentry) | **POST** /timetable/entries/{entryId}/lock |
*TimetableApi* | [**timetableMyChangeRequests**](docs/TimetableApi.md#timetablemychangerequests) | **GET** /timetable/my-change-requests |
*TimetableApi* | [**timetableMyTimetable**](docs/TimetableApi.md#timetablemytimetable) | **GET** /timetable/my-timetable |
*TimetableApi* | [**timetableMyTimetableForYear**](docs/TimetableApi.md#timetablemytimetableforyear) | **GET** /timetable/my-timetable/current |
*TimetableApi* | [**timetablePublishVersion**](docs/TimetableApi.md#timetablepublishversion) | **POST** /timetable/versions/{versionId}/publish |
*TimetableApi* | [**timetableRejectChangeRequest**](docs/TimetableApi.md#timetablerejectchangerequest) | **POST** /timetable/change-requests/{requestId}/reject |
*TimetableApi* | [**timetableSubmitChangeRequest**](docs/TimetableApi.md#timetablesubmitchangerequest) | **POST** /timetable/change-requests |
*TimetableApi* | [**timetableUnlockEntry**](docs/TimetableApi.md#timetableunlockentry) | **DELETE** /timetable/entries/{entryId}/lock |
*TimetableApi* | [**timetableUpdateEntry**](docs/TimetableApi.md#timetableupdateentry) | **PATCH** /timetable/entries/{entryId} |
*TimetableApi* | [**timetableUpdateStudentGroup**](docs/TimetableApi.md#timetableupdatestudentgroup) | **PATCH** /timetable/student-groups/{groupId} |
*TodosApi* | [**todoCreate**](docs/TodosApi.md#todocreate) | **POST** /todos |
*TodosApi* | [**todoDelete**](docs/TodosApi.md#tododelete) | **DELETE** /todos/{id} |
*TodosApi* | [**todoList**](docs/TodosApi.md#todolist) | **GET** /todos |
*TodosApi* | [**todoUpdate**](docs/TodosApi.md#todoupdate) | **PATCH** /todos/{id} |
*WebhooksApi* | [**webhookDeliveryList**](docs/WebhooksApi.md#webhookdeliverylist) | **GET** /webhooks/endpoints/{id}/deliveries |
*WebhooksApi* | [**webhookDeliveryRetry**](docs/WebhooksApi.md#webhookdeliveryretry) | **POST** /webhooks/deliveries/{id}/retry |
*WebhooksApi* | [**webhookEndpointCreate**](docs/WebhooksApi.md#webhookendpointcreate) | **POST** /webhooks/endpoints |
*WebhooksApi* | [**webhookEndpointDelete**](docs/WebhooksApi.md#webhookendpointdelete) | **DELETE** /webhooks/endpoints/{id} |
*WebhooksApi* | [**webhookEndpointGet**](docs/WebhooksApi.md#webhookendpointget) | **GET** /webhooks/endpoints/{id} |
*WebhooksApi* | [**webhookEndpointList**](docs/WebhooksApi.md#webhookendpointlist) | **GET** /webhooks/endpoints |
*WebhooksApi* | [**webhookEndpointPatch**](docs/WebhooksApi.md#webhookendpointpatch) | **PATCH** /webhooks/endpoints/{id} |
*WebhooksApi* | [**webhookRotateSecret**](docs/WebhooksApi.md#webhookrotatesecret) | **POST** /webhooks/endpoints/{id}/rotate-secret |
*WebhooksApi* | [**webhookSubscriptionsPut**](docs/WebhooksApi.md#webhooksubscriptionsput) | **PUT** /webhooks/endpoints/{id}/subscriptions |
*WebhooksApi* | [**webhookTest**](docs/WebhooksApi.md#webhooktest) | **POST** /webhooks/endpoints/{id}/test |


### Documentation For Models

 - [AcademicBlackoutCreateRequest](docs/AcademicBlackoutCreateRequest.md)
 - [AcademicBlackoutPatchRequest](docs/AcademicBlackoutPatchRequest.md)
 - [AcademicCalendarCategoryCreateRequest](docs/AcademicCalendarCategoryCreateRequest.md)
 - [AcademicCalendarCategoryPatchRequest](docs/AcademicCalendarCategoryPatchRequest.md)
 - [AcademicCalendarCopyRequest](docs/AcademicCalendarCopyRequest.md)
 - [AcademicCalendarCsvImportRequest](docs/AcademicCalendarCsvImportRequest.md)
 - [AcademicCalendarList200Response](docs/AcademicCalendarList200Response.md)
 - [AcademicCalendarList200ResponseBlackoutsInner](docs/AcademicCalendarList200ResponseBlackoutsInner.md)
 - [AcademicCalendarList200ResponseCategoriesInner](docs/AcademicCalendarList200ResponseCategoriesInner.md)
 - [AcademicCalendarList200ResponsePeriodsInner](docs/AcademicCalendarList200ResponsePeriodsInner.md)
 - [AcademicCalendarList200ResponseScope](docs/AcademicCalendarList200ResponseScope.md)
 - [AcademicPeriodCreateRequest](docs/AcademicPeriodCreateRequest.md)
 - [AcademicPeriodCreateRequestScope](docs/AcademicPeriodCreateRequestScope.md)
 - [AcademicPeriodPatchRequest](docs/AcademicPeriodPatchRequest.md)
 - [ActivityLogMy200Response](docs/ActivityLogMy200Response.md)
 - [ActivityLogMy200ResponseDataInner](docs/ActivityLogMy200ResponseDataInner.md)
 - [AdminInstitutionCreateChairRequest](docs/AdminInstitutionCreateChairRequest.md)
 - [AdminInstitutionCreateDepartmentRequest](docs/AdminInstitutionCreateDepartmentRequest.md)
 - [AdminInstitutionCreateFacultyRequest](docs/AdminInstitutionCreateFacultyRequest.md)
 - [AdminInstitutionCreateUniversityRequest](docs/AdminInstitutionCreateUniversityRequest.md)
 - [AdminInstitutionUpdateChairRequest](docs/AdminInstitutionUpdateChairRequest.md)
 - [AdminInstitutionUpdateDepartmentRequest](docs/AdminInstitutionUpdateDepartmentRequest.md)
 - [AdminInstitutionUpdateFacultyRequest](docs/AdminInstitutionUpdateFacultyRequest.md)
 - [AdminInstitutionUpdateUniversityRequest](docs/AdminInstitutionUpdateUniversityRequest.md)
 - [AdminUserCreateManagerRequest](docs/AdminUserCreateManagerRequest.md)
 - [AdminUserCreateUniversityRequest](docs/AdminUserCreateUniversityRequest.md)
 - [AdminUserGetUniversity200Response](docs/AdminUserGetUniversity200Response.md)
 - [AdminUserListAssistants200Response](docs/AdminUserListAssistants200Response.md)
 - [AdminUserListAssistants200ResponseDataInner](docs/AdminUserListAssistants200ResponseDataInner.md)
 - [AdminUserListStudents200Response](docs/AdminUserListStudents200Response.md)
 - [AdminUserResetManagerPassword200Response](docs/AdminUserResetManagerPassword200Response.md)
 - [AdminUserUpdateManagerRequest](docs/AdminUserUpdateManagerRequest.md)
 - [AdminUserUpdateStudentFacultyRequest](docs/AdminUserUpdateStudentFacultyRequest.md)
 - [AdminUserUpdateUniversityRequest](docs/AdminUserUpdateUniversityRequest.md)
 - [AdminUserUploadFacultyLogoRequest](docs/AdminUserUploadFacultyLogoRequest.md)
 - [AgendaMy200Response](docs/AgendaMy200Response.md)
 - [AgendaMy200ResponseItemsInner](docs/AgendaMy200ResponseItemsInner.md)
 - [AgendaMy200ResponseItemsInnerTarget](docs/AgendaMy200ResponseItemsInnerTarget.md)
 - [ApiContractChangeCreateRequest](docs/ApiContractChangeCreateRequest.md)
 - [ApiContractVersionCreateRequest](docs/ApiContractVersionCreateRequest.md)
 - [ApiContractVersionList200ResponseInner](docs/ApiContractVersionList200ResponseInner.md)
 - [ApiContractVersionPatchRequest](docs/ApiContractVersionPatchRequest.md)
 - [ApiKeyCreate201Response](docs/ApiKeyCreate201Response.md)
 - [ApiKeyCreateRequest](docs/ApiKeyCreateRequest.md)
 - [ApiKeyList200ResponseInner](docs/ApiKeyList200ResponseInner.md)
 - [ApiSubscriptionList200ResponseInner](docs/ApiSubscriptionList200ResponseInner.md)
 - [ApiSubscriptionUpsertRequest](docs/ApiSubscriptionUpsertRequest.md)
 - [ApiUsageAlerts200ResponseInner](docs/ApiUsageAlerts200ResponseInner.md)
 - [ApiUsageQuotaUpdate200Response](docs/ApiUsageQuotaUpdate200Response.md)
 - [ApiUsageQuotaUpdateRequest](docs/ApiUsageQuotaUpdateRequest.md)
 - [ApiUsageSeries200ResponseInner](docs/ApiUsageSeries200ResponseInner.md)
 - [ApiUsageSummary200Response](docs/ApiUsageSummary200Response.md)
 - [ApiUsageSummary200ResponseQuota](docs/ApiUsageSummary200ResponseQuota.md)
 - [ApiUsageSummary200ResponseTotals](docs/ApiUsageSummary200ResponseTotals.md)
 - [AssistantGetAll200ResponseInner](docs/AssistantGetAll200ResponseInner.md)
 - [AssistantUpdateMyInstitutionRequest](docs/AssistantUpdateMyInstitutionRequest.md)
 - [AttendanceAll200Response](docs/AttendanceAll200Response.md)
 - [AttendanceBySession200ResponseInner](docs/AttendanceBySession200ResponseInner.md)
 - [AttendanceBySession200ResponseInnerStudent](docs/AttendanceBySession200ResponseInnerStudent.md)
 - [AttendanceHeatmap200Response](docs/AttendanceHeatmap200Response.md)
 - [AttendanceHeatmap200ResponseCellsInner](docs/AttendanceHeatmap200ResponseCellsInner.md)
 - [AttendanceManualAddRequest](docs/AttendanceManualAddRequest.md)
 - [AttendanceManualBulkAdd201Response](docs/AttendanceManualBulkAdd201Response.md)
 - [AttendanceManualBulkAddRequest](docs/AttendanceManualBulkAddRequest.md)
 - [AttendanceMatrix200Response](docs/AttendanceMatrix200Response.md)
 - [AttendanceMatrix200ResponseRowsInner](docs/AttendanceMatrix200ResponseRowsInner.md)
 - [AttendanceMy200Response](docs/AttendanceMy200Response.md)
 - [AttendanceMy200ResponseAttendancesInner](docs/AttendanceMy200ResponseAttendancesInner.md)
 - [AttendanceMy200ResponseAttendancesInnerSession](docs/AttendanceMy200ResponseAttendancesInnerSession.md)
 - [AttendanceMyAll200Response](docs/AttendanceMyAll200Response.md)
 - [AttendanceMyAll200ResponseSubjectsInner](docs/AttendanceMyAll200ResponseSubjectsInner.md)
 - [AttendanceMyQrToken200Response](docs/AttendanceMyQrToken200Response.md)
 - [AttendanceScan200Response](docs/AttendanceScan200Response.md)
 - [AttendanceScanRequest](docs/AttendanceScanRequest.md)
 - [AttendanceScanStudent200Response](docs/AttendanceScanStudent200Response.md)
 - [AttendanceScanStudentRequest](docs/AttendanceScanStudentRequest.md)
 - [AttendanceStats200Response](docs/AttendanceStats200Response.md)
 - [AttendanceStats200ResponsePerSessionInner](docs/AttendanceStats200ResponsePerSessionInner.md)
 - [AttendanceStats200ResponsePerStudentInner](docs/AttendanceStats200ResponsePerStudentInner.md)
 - [AttendanceStudentStats200Response](docs/AttendanceStudentStats200Response.md)
 - [AttendanceStudentStats200ResponseDataInner](docs/AttendanceStudentStats200ResponseDataInner.md)
 - [AttendanceStudentStats200ResponseDataInnerEnrollmentYear](docs/AttendanceStudentStats200ResponseDataInnerEnrollmentYear.md)
 - [AttendanceWeeklyTrend200Response](docs/AttendanceWeeklyTrend200Response.md)
 - [AttendanceWeeklyTrend200ResponseWeeksInner](docs/AttendanceWeeklyTrend200ResponseWeeksInner.md)
 - [AuditGetAll200Response](docs/AuditGetAll200Response.md)
 - [AuditGetAll200ResponseDataInner](docs/AuditGetAll200ResponseDataInner.md)
 - [AuthChangePasswordRequest](docs/AuthChangePasswordRequest.md)
 - [AuthConfirmPasswordResetRequest](docs/AuthConfirmPasswordResetRequest.md)
 - [AuthDeactivateAccountRequest](docs/AuthDeactivateAccountRequest.md)
 - [AuthGetAdminProfile200Response](docs/AuthGetAdminProfile200Response.md)
 - [AuthGetAssistantEmailPreferences200Response](docs/AuthGetAssistantEmailPreferences200Response.md)
 - [AuthGetAssistantProfile200Response](docs/AuthGetAssistantProfile200Response.md)
 - [AuthGetStudentEmailPreferences200Response](docs/AuthGetStudentEmailPreferences200Response.md)
 - [AuthGetStudentProfile200Response](docs/AuthGetStudentProfile200Response.md)
 - [AuthListActiveSessions200ResponseInner](docs/AuthListActiveSessions200ResponseInner.md)
 - [AuthLogin200Response](docs/AuthLogin200Response.md)
 - [AuthLogin200ResponseOneOf](docs/AuthLogin200ResponseOneOf.md)
 - [AuthLogin200ResponseOneOf1](docs/AuthLogin200ResponseOneOf1.md)
 - [AuthLogin200ResponseOneOf2](docs/AuthLogin200ResponseOneOf2.md)
 - [AuthLoginRequest](docs/AuthLoginRequest.md)
 - [AuthRefreshRequest](docs/AuthRefreshRequest.md)
 - [AuthRegister201Response](docs/AuthRegister201Response.md)
 - [AuthRegister201ResponseParamsValue](docs/AuthRegister201ResponseParamsValue.md)
 - [AuthRegister400Response](docs/AuthRegister400Response.md)
 - [AuthRegisterRequest](docs/AuthRegisterRequest.md)
 - [AuthRegisterRequestEnrollmentYear](docs/AuthRegisterRequestEnrollmentYear.md)
 - [AuthRegisterRequestIndexNumber](docs/AuthRegisterRequestIndexNumber.md)
 - [AuthRequestPasswordResetRequest](docs/AuthRequestPasswordResetRequest.md)
 - [AuthResetStudentPassword200Response](docs/AuthResetStudentPassword200Response.md)
 - [AuthResetStudentPasswordRequest](docs/AuthResetStudentPasswordRequest.md)
 - [AuthResetStudentPasswordRequestStudentId](docs/AuthResetStudentPasswordRequestStudentId.md)
 - [AuthSignInHistory200ResponseInner](docs/AuthSignInHistory200ResponseInner.md)
 - [AuthToggle2faRequest](docs/AuthToggle2faRequest.md)
 - [AuthTwoFAStatus200Response](docs/AuthTwoFAStatus200Response.md)
 - [AuthUpdateAssistantEmailPreferencesRequest](docs/AuthUpdateAssistantEmailPreferencesRequest.md)
 - [AuthUpdateAssistantProfileRequest](docs/AuthUpdateAssistantProfileRequest.md)
 - [AuthUpdateAssistantProfileRequestEmail](docs/AuthUpdateAssistantProfileRequestEmail.md)
 - [AuthUpdateStudentEmailPreferencesRequest](docs/AuthUpdateStudentEmailPreferencesRequest.md)
 - [AuthUpdateStudentProfileRequest](docs/AuthUpdateStudentProfileRequest.md)
 - [AuthVerify2faRequest](docs/AuthVerify2faRequest.md)
 - [BillingAnalytics200Response](docs/BillingAnalytics200Response.md)
 - [BillingAnalytics200ResponseByBoundTypeInner](docs/BillingAnalytics200ResponseByBoundTypeInner.md)
 - [BillingAnalytics200ResponseByPlanInner](docs/BillingAnalytics200ResponseByPlanInner.md)
 - [BillingAnalytics200ResponseKpis](docs/BillingAnalytics200ResponseKpis.md)
 - [BillingAnalytics200ResponseMonthsInner](docs/BillingAnalytics200ResponseMonthsInner.md)
 - [BillingAnalytics200ResponseRecentPaidInner](docs/BillingAnalytics200ResponseRecentPaidInner.md)
 - [BillingCostSummary200Response](docs/BillingCostSummary200Response.md)
 - [BillingCostSummary200ResponsePlanPrice](docs/BillingCostSummary200ResponsePlanPrice.md)
 - [BillingCreateDraft201Response](docs/BillingCreateDraft201Response.md)
 - [BillingCreateDraftRequest](docs/BillingCreateDraftRequest.md)
 - [BillingCreateDraftRequestLinesInner](docs/BillingCreateDraftRequestLinesInner.md)
 - [BillingGet200Response](docs/BillingGet200Response.md)
 - [BillingGet200ResponseLinesInner](docs/BillingGet200ResponseLinesInner.md)
 - [BillingList200ResponseInner](docs/BillingList200ResponseInner.md)
 - [BillingList200ResponseInnerSellerSnapshot](docs/BillingList200ResponseInnerSellerSnapshot.md)
 - [BillingMarkPaidRequest](docs/BillingMarkPaidRequest.md)
 - [BillingUsage200Response](docs/BillingUsage200Response.md)
 - [BillingUsageForecast200Response](docs/BillingUsageForecast200Response.md)
 - [BillingUsageOverview200ResponseInner](docs/BillingUsageOverview200ResponseInner.md)
 - [BillingUsageOverview200ResponseInnerFacultiesInner](docs/BillingUsageOverview200ResponseInnerFacultiesInner.md)
 - [BillingVoidRequest](docs/BillingVoidRequest.md)
 - [BulkGradeImportCommit200Response](docs/BulkGradeImportCommit200Response.md)
 - [BulkGradeImportCommit200ResponseErrorsInner](docs/BulkGradeImportCommit200ResponseErrorsInner.md)
 - [BulkGradeImportCommitRequest](docs/BulkGradeImportCommitRequest.md)
 - [BulkGradeImportCommitRequestRowsInner](docs/BulkGradeImportCommitRequestRowsInner.md)
 - [BulkGradeImportPreview200Response](docs/BulkGradeImportPreview200Response.md)
 - [BulkGradeImportPreview200ResponseRowsInner](docs/BulkGradeImportPreview200ResponseRowsInner.md)
 - [ContentLibraryCollectionCreateRequest](docs/ContentLibraryCollectionCreateRequest.md)
 - [ContentLibraryCollectionCreateRequestReferencesInner](docs/ContentLibraryCollectionCreateRequestReferencesInner.md)
 - [ContentLibraryCollectionList200ResponseInner](docs/ContentLibraryCollectionList200ResponseInner.md)
 - [ContentLibraryCollectionPatchRequest](docs/ContentLibraryCollectionPatchRequest.md)
 - [ContentLibraryCollectionReferencesReplaceRequest](docs/ContentLibraryCollectionReferencesReplaceRequest.md)
 - [ContentLibraryReferenceList200ResponseInner](docs/ContentLibraryReferenceList200ResponseInner.md)
 - [ContentLibraryReferenceTaxonomyReplaceRequest](docs/ContentLibraryReferenceTaxonomyReplaceRequest.md)
 - [ContentLibraryTaxonomyCreateRequest](docs/ContentLibraryTaxonomyCreateRequest.md)
 - [ContentLibraryTaxonomyList200ResponseInner](docs/ContentLibraryTaxonomyList200ResponseInner.md)
 - [ContentLibraryTaxonomyRenameRequest](docs/ContentLibraryTaxonomyRenameRequest.md)
 - [CourseDesignGet200Response](docs/CourseDesignGet200Response.md)
 - [CourseDesignGet200ResponseChangesInner](docs/CourseDesignGet200ResponseChangesInner.md)
 - [CourseDesignGet200ResponseDiagnosticsInner](docs/CourseDesignGet200ResponseDiagnosticsInner.md)
 - [CourseDesignGet200ResponseEdgesInner](docs/CourseDesignGet200ResponseEdgesInner.md)
 - [CourseDesignGet200ResponseNodesInner](docs/CourseDesignGet200ResponseNodesInner.md)
 - [CourseDesignGet200ResponseNodesInnerCurrent](docs/CourseDesignGet200ResponseNodesInnerCurrent.md)
 - [CourseDesignGet200ResponsePlan](docs/CourseDesignGet200ResponsePlan.md)
 - [CourseDesignGet200ResponsePlanEstimatesInner](docs/CourseDesignGet200ResponsePlanEstimatesInner.md)
 - [CourseDesignGet200ResponsePlanPrerequisitesInner](docs/CourseDesignGet200ResponsePlanPrerequisitesInner.md)
 - [CourseDesignGet200ResponsePlanScheduleChangesInner](docs/CourseDesignGet200ResponsePlanScheduleChangesInner.md)
 - [CourseDesignGet200ResponseWorkload](docs/CourseDesignGet200ResponseWorkload.md)
 - [CourseDesignGet200ResponseWorkloadCurrentInner](docs/CourseDesignGet200ResponseWorkloadCurrentInner.md)
 - [CourseDesignGet200ResponseWorkloadCurrentInnerItemsInner](docs/CourseDesignGet200ResponseWorkloadCurrentInnerItemsInner.md)
 - [CourseDesignSaveDraftRequest](docs/CourseDesignSaveDraftRequest.md)
 - [CourseHealthSubject200Response](docs/CourseHealthSubject200Response.md)
 - [CourseHealthSubject200ResponseActivitiesInner](docs/CourseHealthSubject200ResponseActivitiesInner.md)
 - [CourseHealthSubject200ResponseCoverage](docs/CourseHealthSubject200ResponseCoverage.md)
 - [CourseHealthSubject200ResponseCoverageMaterials](docs/CourseHealthSubject200ResponseCoverageMaterials.md)
 - [CourseHealthSubject200ResponseDeadlinesInner](docs/CourseHealthSubject200ResponseDeadlinesInner.md)
 - [CourseHealthSubject200ResponseQuizzesInner](docs/CourseHealthSubject200ResponseQuizzesInner.md)
 - [CourseHealthSubject200ResponseSummary](docs/CourseHealthSubject200ResponseSummary.md)
 - [CourseHealthSubject200ResponseThresholds](docs/CourseHealthSubject200ResponseThresholds.md)
 - [CoursePreviewRun200Response](docs/CoursePreviewRun200Response.md)
 - [CoursePreviewRun200ResponseItemsInner](docs/CoursePreviewRun200ResponseItemsInner.md)
 - [CoursePreviewRun200ResponseSubject](docs/CoursePreviewRun200ResponseSubject.md)
 - [CoursePreviewRun200ResponseSummary](docs/CoursePreviewRun200ResponseSummary.md)
 - [CoursePreviewRun200ResponseTarget](docs/CoursePreviewRun200ResponseTarget.md)
 - [CoursePreviewViewers200Response](docs/CoursePreviewViewers200Response.md)
 - [CoursePreviewViewers200ResponseDirectionsInner](docs/CoursePreviewViewers200ResponseDirectionsInner.md)
 - [CoursePreviewViewers200ResponseStudentsInner](docs/CoursePreviewViewers200ResponseStudentsInner.md)
 - [DataQualityExceptionList200Response](docs/DataQualityExceptionList200Response.md)
 - [DataQualityExceptionList200ResponseDataInner](docs/DataQualityExceptionList200ResponseDataInner.md)
 - [DataQualityExceptionPatchRequest](docs/DataQualityExceptionPatchRequest.md)
 - [DataQualityRemediationCreate200Response](docs/DataQualityRemediationCreate200Response.md)
 - [DataQualityRemediationCreate200ResponseItemsInner](docs/DataQualityRemediationCreate200ResponseItemsInner.md)
 - [DataQualityRemediationCreateRequest](docs/DataQualityRemediationCreateRequest.md)
 - [DataQualityRemediationList200Response](docs/DataQualityRemediationList200Response.md)
 - [DataQualityRemediationList200ResponseDataInner](docs/DataQualityRemediationList200ResponseDataInner.md)
 - [DataQualityRemediationOptions200Response](docs/DataQualityRemediationOptions200Response.md)
 - [DataQualityRemediationOptions200ResponseOptionsInner](docs/DataQualityRemediationOptions200ResponseOptionsInner.md)
 - [DataQualityRunList200Response](docs/DataQualityRunList200Response.md)
 - [DataQualityRunList200ResponseDataInner](docs/DataQualityRunList200ResponseDataInner.md)
 - [DataQualityRunList200ResponseDataInnerSummary](docs/DataQualityRunList200ResponseDataInnerSummary.md)
 - [DataQualityRunStartRequest](docs/DataQualityRunStartRequest.md)
 - [DeckCreate201Response](docs/DeckCreate201Response.md)
 - [DeckCreate201ResponseDeckConfig](docs/DeckCreate201ResponseDeckConfig.md)
 - [DeckCreate201ResponseSlides](docs/DeckCreate201ResponseSlides.md)
 - [DeckCreateRequest](docs/DeckCreateRequest.md)
 - [DeckDuplicateRequest](docs/DeckDuplicateRequest.md)
 - [DeckSetLockRequest](docs/DeckSetLockRequest.md)
 - [DeckTree200Response](docs/DeckTree200Response.md)
 - [DeckTree200ResponseMine](docs/DeckTree200ResponseMine.md)
 - [DeckTree200ResponseMineDecksInner](docs/DeckTree200ResponseMineDecksInner.md)
 - [DeckUpdateRequest](docs/DeckUpdateRequest.md)
 - [DeckUpdateRequestDeckConfig](docs/DeckUpdateRequestDeckConfig.md)
 - [DeckUpdateRequestSlides](docs/DeckUpdateRequestSlides.md)
 - [DeckUpdateRequestSlidesSlidesInner](docs/DeckUpdateRequestSlidesSlidesInner.md)
 - [DeckUpdateRequestSlidesSlidesInnerBackground](docs/DeckUpdateRequestSlidesSlidesInnerBackground.md)
 - [DeckUpdateRequestSlidesSlidesInnerBackgroundOneOf](docs/DeckUpdateRequestSlidesSlidesInnerBackgroundOneOf.md)
 - [DeckUpdateRequestSlidesSlidesInnerBackgroundOneOf1](docs/DeckUpdateRequestSlidesSlidesInnerBackgroundOneOf1.md)
 - [DeckUpdateRequestSlidesSlidesInnerElementsInner](docs/DeckUpdateRequestSlidesSlidesInnerElementsInner.md)
 - [DeckUpdateRequestSlidesSlidesInnerElementsInnerAnyOf](docs/DeckUpdateRequestSlidesSlidesInnerElementsInnerAnyOf.md)
 - [DeckUpdateRequestSlidesSlidesInnerElementsInnerAnyOf1](docs/DeckUpdateRequestSlidesSlidesInnerElementsInnerAnyOf1.md)
 - [DeckUpdateRequestSlidesSlidesInnerElementsInnerAnyOf1CellsInner](docs/DeckUpdateRequestSlidesSlidesInnerElementsInnerAnyOf1CellsInner.md)
 - [DeckUpdateRequestSlidesSlidesInnerElementsInnerAnyOfOneOf](docs/DeckUpdateRequestSlidesSlidesInnerElementsInnerAnyOfOneOf.md)
 - [DeckUpdateRequestSlidesSlidesInnerElementsInnerAnyOfOneOf1](docs/DeckUpdateRequestSlidesSlidesInnerElementsInnerAnyOfOneOf1.md)
 - [DeckUpdateRequestSlidesSlidesInnerElementsInnerAnyOfOneOf2](docs/DeckUpdateRequestSlidesSlidesInnerElementsInnerAnyOfOneOf2.md)
 - [DeckUpdateRequestSlidesSlidesInnerElementsInnerAnyOfOneOf2Fill](docs/DeckUpdateRequestSlidesSlidesInnerElementsInnerAnyOfOneOf2Fill.md)
 - [DeckUpdateRequestSlidesSlidesInnerElementsInnerAnyOfOneOf3](docs/DeckUpdateRequestSlidesSlidesInnerElementsInnerAnyOfOneOf3.md)
 - [DeckUpdateRequestSlidesSlidesInnerElementsInnerAnyOfOneOfShadow](docs/DeckUpdateRequestSlidesSlidesInnerElementsInnerAnyOfOneOfShadow.md)
 - [DepartmentQuotaGet200Response](docs/DepartmentQuotaGet200Response.md)
 - [DepartmentQuotaUpsertRequest](docs/DepartmentQuotaUpsertRequest.md)
 - [DepartmentUsageList200ResponseInner](docs/DepartmentUsageList200ResponseInner.md)
 - [DepartmentUsageList200ResponseInnerBySmerInner](docs/DepartmentUsageList200ResponseInnerBySmerInner.md)
 - [DocumentAcquireLease200Response](docs/DocumentAcquireLease200Response.md)
 - [DocumentAcquireLeaseRequest](docs/DocumentAcquireLeaseRequest.md)
 - [DocumentCreate201Response](docs/DocumentCreate201Response.md)
 - [DocumentCreateRequest](docs/DocumentCreateRequest.md)
 - [DocumentCreateRequestContent](docs/DocumentCreateRequestContent.md)
 - [DocumentDuplicateRequest](docs/DocumentDuplicateRequest.md)
 - [DocumentExportArchiveBulkRequest](docs/DocumentExportArchiveBulkRequest.md)
 - [DocumentFolderCreate201Response](docs/DocumentFolderCreate201Response.md)
 - [DocumentFolderCreateRequest](docs/DocumentFolderCreateRequest.md)
 - [DocumentFolderMoveRequest](docs/DocumentFolderMoveRequest.md)
 - [DocumentFolderUpdateRequest](docs/DocumentFolderUpdateRequest.md)
 - [DocumentMoveRequest](docs/DocumentMoveRequest.md)
 - [DocumentRealtimeToken200Response](docs/DocumentRealtimeToken200Response.md)
 - [DocumentTemplateCreateRequest](docs/DocumentTemplateCreateRequest.md)
 - [DocumentTemplateGet200Response](docs/DocumentTemplateGet200Response.md)
 - [DocumentTemplateGet200ResponseContent](docs/DocumentTemplateGet200ResponseContent.md)
 - [DocumentTemplateGet200ResponseFooterConfig](docs/DocumentTemplateGet200ResponseFooterConfig.md)
 - [DocumentTemplateGet200ResponseHeaderConfig](docs/DocumentTemplateGet200ResponseHeaderConfig.md)
 - [DocumentTemplateGet200ResponsePageConfig](docs/DocumentTemplateGet200ResponsePageConfig.md)
 - [DocumentTemplateList200ResponseInner](docs/DocumentTemplateList200ResponseInner.md)
 - [DocumentTemplateUpdateRequest](docs/DocumentTemplateUpdateRequest.md)
 - [DocumentTree200Response](docs/DocumentTree200Response.md)
 - [DocumentTree200ResponseMine](docs/DocumentTree200ResponseMine.md)
 - [DocumentTree200ResponseMineDocumentsInner](docs/DocumentTree200ResponseMineDocumentsInner.md)
 - [DocumentTree200ResponseMineFoldersInner](docs/DocumentTree200ResponseMineFoldersInner.md)
 - [DocumentUpdateRequest](docs/DocumentUpdateRequest.md)
 - [DocumentUpdateRequestFooterConfig](docs/DocumentUpdateRequestFooterConfig.md)
 - [DocumentUpdateRequestHeaderConfig](docs/DocumentUpdateRequestHeaderConfig.md)
 - [DraftDelete200Response](docs/DraftDelete200Response.md)
 - [DraftGet200Response](docs/DraftGet200Response.md)
 - [DraftList200ResponseInner](docs/DraftList200ResponseInner.md)
 - [DraftSaveRequest](docs/DraftSaveRequest.md)
 - [ExamAssignSlotRequest](docs/ExamAssignSlotRequest.md)
 - [ExamEligibilityList200ResponseInner](docs/ExamEligibilityList200ResponseInner.md)
 - [ExamEligibilitySetRequest](docs/ExamEligibilitySetRequest.md)
 - [ExamEligibilitySetRequestConditionsInner](docs/ExamEligibilitySetRequestConditionsInner.md)
 - [ExamMyTerms200ResponseInner](docs/ExamMyTerms200ResponseInner.md)
 - [ExamPaperPackageCreate201Response](docs/ExamPaperPackageCreate201Response.md)
 - [ExamPaperPackageCreate201ResponseBlueprint](docs/ExamPaperPackageCreate201ResponseBlueprint.md)
 - [ExamPaperPackageCreate201ResponseBlueprintMatrixInner](docs/ExamPaperPackageCreate201ResponseBlueprintMatrixInner.md)
 - [ExamPaperPackageCreate201ResponseBlueprintOutcomesInner](docs/ExamPaperPackageCreate201ResponseBlueprintOutcomesInner.md)
 - [ExamPaperPackageCreate201ResponseExportMetadata](docs/ExamPaperPackageCreate201ResponseExportMetadata.md)
 - [ExamPaperPackageCreate201ResponseExportMetadataAnswerKey](docs/ExamPaperPackageCreate201ResponseExportMetadataAnswerKey.md)
 - [ExamPaperPackageCreate201ResponseQuestionsInner](docs/ExamPaperPackageCreate201ResponseQuestionsInner.md)
 - [ExamPaperPackageCreate201ResponseQuestionsInnerOptionsInner](docs/ExamPaperPackageCreate201ResponseQuestionsInnerOptionsInner.md)
 - [ExamPaperPackageCreate201ResponseVariantsInner](docs/ExamPaperPackageCreate201ResponseVariantsInner.md)
 - [ExamPaperPackageCreateRequest](docs/ExamPaperPackageCreateRequest.md)
 - [ExamPaperPackageCreateRequestQuestionsInner](docs/ExamPaperPackageCreateRequestQuestionsInner.md)
 - [ExamPaperPackageList200ResponseInner](docs/ExamPaperPackageList200ResponseInner.md)
 - [ExamRegisterRequest](docs/ExamRegisterRequest.md)
 - [ExamRegistrationList200ResponseInner](docs/ExamRegistrationList200ResponseInner.md)
 - [ExamSeatingList200ResponseInner](docs/ExamSeatingList200ResponseInner.md)
 - [ExamTermCreateRequest](docs/ExamTermCreateRequest.md)
 - [ExamTermList200ResponseInner](docs/ExamTermList200ResponseInner.md)
 - [ExamTermUpdateRequest](docs/ExamTermUpdateRequest.md)
 - [FlashcardCreateRequest](docs/FlashcardCreateRequest.md)
 - [FlashcardList200ResponseInner](docs/FlashcardList200ResponseInner.md)
 - [FlashcardSetCreateRequest](docs/FlashcardSetCreateRequest.md)
 - [FlashcardSetList200ResponseInner](docs/FlashcardSetList200ResponseInner.md)
 - [FlashcardSetUpdateRequest](docs/FlashcardSetUpdateRequest.md)
 - [FlashcardUpdateRequest](docs/FlashcardUpdateRequest.md)
 - [FmAssignAssistantToChairRequest](docs/FmAssignAssistantToChairRequest.md)
 - [FmAssignSubjectDepartmentRequest](docs/FmAssignSubjectDepartmentRequest.md)
 - [FmCreateAssistant201Response](docs/FmCreateAssistant201Response.md)
 - [FmCreateAssistantRequest](docs/FmCreateAssistantRequest.md)
 - [FmCreateChairRequest](docs/FmCreateChairRequest.md)
 - [FmCreateDepartmentRequest](docs/FmCreateDepartmentRequest.md)
 - [FmCreateStudyProgramRequest](docs/FmCreateStudyProgramRequest.md)
 - [FmGetAnalyticsKpi200Response](docs/FmGetAnalyticsKpi200Response.md)
 - [FmGetAnalyticsKpi200ResponseAtRiskStudentsInner](docs/FmGetAnalyticsKpi200ResponseAtRiskStudentsInner.md)
 - [FmGetAnalyticsKpi200ResponseSubjectActivityInner](docs/FmGetAnalyticsKpi200ResponseSubjectActivityInner.md)
 - [FmGetAssistantWorkload200ResponseInner](docs/FmGetAssistantWorkload200ResponseInner.md)
 - [FmGetAssistants200ResponseInner](docs/FmGetAssistants200ResponseInner.md)
 - [FmGetDepartmentAnalytics200ResponseInner](docs/FmGetDepartmentAnalytics200ResponseInner.md)
 - [FmGetDepartmentSubjects200ResponseInner](docs/FmGetDepartmentSubjects200ResponseInner.md)
 - [FmGetHealthScore200Response](docs/FmGetHealthScore200Response.md)
 - [FmGetHealthScore200ResponseAttendance](docs/FmGetHealthScore200ResponseAttendance.md)
 - [FmGetProfile200Response](docs/FmGetProfile200Response.md)
 - [FmGetStudents200ResponseInner](docs/FmGetStudents200ResponseInner.md)
 - [FmUnassignAssistantFromChairRequest](docs/FmUnassignAssistantFromChairRequest.md)
 - [FmUpdateAssistantRequest](docs/FmUpdateAssistantRequest.md)
 - [FmUpdateDepartmentRequest](docs/FmUpdateDepartmentRequest.md)
 - [FmUpdateStudyProgramRequest](docs/FmUpdateStudyProgramRequest.md)
 - [FormCreate201Response](docs/FormCreate201Response.md)
 - [FormCreateRequest](docs/FormCreateRequest.md)
 - [FormCreateRequestQuestionsInner](docs/FormCreateRequestQuestionsInner.md)
 - [FormCreateRequestQuestionsInnerCondition](docs/FormCreateRequestQuestionsInnerCondition.md)
 - [FormGetForAssistant200Response](docs/FormGetForAssistant200Response.md)
 - [FormGetMyResponse200Response](docs/FormGetMyResponse200Response.md)
 - [FormGetPublic200Response](docs/FormGetPublic200Response.md)
 - [FormGetPublic200ResponseQuestionsInner](docs/FormGetPublic200ResponseQuestionsInner.md)
 - [FormGetPublic200ResponseQuestionsInnerCondition](docs/FormGetPublic200ResponseQuestionsInnerCondition.md)
 - [FormGetPublicResults200Response](docs/FormGetPublicResults200Response.md)
 - [FormGetPublicResults200ResponseData](docs/FormGetPublicResults200ResponseData.md)
 - [FormGetPublicResults200ResponseDataResponsesInner](docs/FormGetPublicResults200ResponseDataResponsesInner.md)
 - [FormGetPublicResults200ResponseDataResponsesInnerAnswersValue](docs/FormGetPublicResults200ResponseDataResponsesInnerAnswersValue.md)
 - [FormGetPublicResults200ResponseStats](docs/FormGetPublicResults200ResponseStats.md)
 - [FormGetPublicResults200ResponseStatsQuestionsInner](docs/FormGetPublicResults200ResponseStatsQuestionsInner.md)
 - [FormGetPublicResults200ResponseStatsQuestionsInnerOptionsInner](docs/FormGetPublicResults200ResponseStatsQuestionsInnerOptionsInner.md)
 - [FormGetResponseStats200Response](docs/FormGetResponseStats200Response.md)
 - [FormGetStudentView200Response](docs/FormGetStudentView200Response.md)
 - [FormListForAssistant200ResponseInner](docs/FormListForAssistant200ResponseInner.md)
 - [FormListOpenForSubject200ResponseInner](docs/FormListOpenForSubject200ResponseInner.md)
 - [FormListShares200ResponseInner](docs/FormListShares200ResponseInner.md)
 - [FormShareRequest](docs/FormShareRequest.md)
 - [FormSubmitAuth201Response](docs/FormSubmitAuth201Response.md)
 - [FormSubmitPublicRequest](docs/FormSubmitPublicRequest.md)
 - [FormUpdateRequest](docs/FormUpdateRequest.md)
 - [HealthLive200Response](docs/HealthLive200Response.md)
 - [HealthReady200Response](docs/HealthReady200Response.md)
 - [HealthReady200ResponseDatabase](docs/HealthReady200ResponseDatabase.md)
 - [HealthStatus200Response](docs/HealthStatus200Response.md)
 - [HealthStatus200ResponseComponents](docs/HealthStatus200ResponseComponents.md)
 - [HealthStatus200ResponseComponentsApi](docs/HealthStatus200ResponseComponentsApi.md)
 - [InstitutionListChairsByDepartment200ResponseInner](docs/InstitutionListChairsByDepartment200ResponseInner.md)
 - [InstitutionListDepartmentsByFaculty200ResponseInner](docs/InstitutionListDepartmentsByFaculty200ResponseInner.md)
 - [InstitutionListFacultiesByUniversity200ResponseInner](docs/InstitutionListFacultiesByUniversity200ResponseInner.md)
 - [InstitutionListStudyProgramsByFaculty200ResponseInner](docs/InstitutionListStudyProgramsByFaculty200ResponseInner.md)
 - [InstitutionListUniversities200ResponseInner](docs/InstitutionListUniversities200ResponseInner.md)
 - [IntegrationCatalogList200Response](docs/IntegrationCatalogList200Response.md)
 - [IntegrationCatalogList200ResponseProvidersInner](docs/IntegrationCatalogList200ResponseProvidersInner.md)
 - [IntegrationChangelog200ResponseInner](docs/IntegrationChangelog200ResponseInner.md)
 - [IntegrationChangelog200ResponseInnerChangesInner](docs/IntegrationChangelog200ResponseInnerChangesInner.md)
 - [IntegrationGrades200ResponseInner](docs/IntegrationGrades200ResponseInner.md)
 - [IntegrationStudents200ResponseInner](docs/IntegrationStudents200ResponseInner.md)
 - [KnowledgeBankAttemptsExport200ResponseInner](docs/KnowledgeBankAttemptsExport200ResponseInner.md)
 - [KnowledgeBankCreate201Response](docs/KnowledgeBankCreate201Response.md)
 - [KnowledgeBankCreateRequest](docs/KnowledgeBankCreateRequest.md)
 - [KnowledgeBankDeleteSummary200Response](docs/KnowledgeBankDeleteSummary200Response.md)
 - [KnowledgeBankDetail200Response](docs/KnowledgeBankDetail200Response.md)
 - [KnowledgeBankDetail200ResponseQuestionsInner](docs/KnowledgeBankDetail200ResponseQuestionsInner.md)
 - [KnowledgeBankDetail200ResponseQuestionsInnerOptionsInner](docs/KnowledgeBankDetail200ResponseQuestionsInnerOptionsInner.md)
 - [KnowledgeBankDetail200ResponseQuestionsInnerTagsInner](docs/KnowledgeBankDetail200ResponseQuestionsInnerTagsInner.md)
 - [KnowledgeBankDrawByDistributionRequest](docs/KnowledgeBankDrawByDistributionRequest.md)
 - [KnowledgeBankDrawByDistributionRequestDistributionInner](docs/KnowledgeBankDrawByDistributionRequestDistributionInner.md)
 - [KnowledgeBankDrawRandom200ResponseInner](docs/KnowledgeBankDrawRandom200ResponseInner.md)
 - [KnowledgeBankImport201Response](docs/KnowledgeBankImport201Response.md)
 - [KnowledgeBankImportRequest](docs/KnowledgeBankImportRequest.md)
 - [KnowledgeBankImportRequestQuestionsInner](docs/KnowledgeBankImportRequestQuestionsInner.md)
 - [KnowledgeBankImportRequestQuestionsInnerTagsInner](docs/KnowledgeBankImportRequestQuestionsInnerTagsInner.md)
 - [KnowledgeBankQuestionBulkCreateRequest](docs/KnowledgeBankQuestionBulkCreateRequest.md)
 - [KnowledgeBankQuestionCreateRequest](docs/KnowledgeBankQuestionCreateRequest.md)
 - [KnowledgeBankQuestionCreateRequestOptionsInner](docs/KnowledgeBankQuestionCreateRequestOptionsInner.md)
 - [KnowledgeBankQuestionUpdateRequest](docs/KnowledgeBankQuestionUpdateRequest.md)
 - [KnowledgeBankQuestionsPaged200Response](docs/KnowledgeBankQuestionsPaged200Response.md)
 - [KnowledgeBankTagCreateRequest](docs/KnowledgeBankTagCreateRequest.md)
 - [KnowledgeBankTagsList200ResponseInner](docs/KnowledgeBankTagsList200ResponseInner.md)
 - [KnowledgeBanksBySubject200Response](docs/KnowledgeBanksBySubject200Response.md)
 - [KnowledgeBanksBySubject200ResponseDataInner](docs/KnowledgeBanksBySubject200ResponseDataInner.md)
 - [KnowledgeDuplicateGroups200ResponseInner](docs/KnowledgeDuplicateGroups200ResponseInner.md)
 - [KnowledgeDuplicateGroups200ResponseInnerFilesInner](docs/KnowledgeDuplicateGroups200ResponseInnerFilesInner.md)
 - [KnowledgeGradingQueue200ResponseInner](docs/KnowledgeGradingQueue200ResponseInner.md)
 - [KnowledgeMySubmission200Response](docs/KnowledgeMySubmission200Response.md)
 - [KnowledgePracticalBySubject200ResponseInner](docs/KnowledgePracticalBySubject200ResponseInner.md)
 - [KnowledgePracticalCreate201Response](docs/KnowledgePracticalCreate201Response.md)
 - [KnowledgePracticalCreateRequest](docs/KnowledgePracticalCreateRequest.md)
 - [KnowledgePracticalDetail200Response](docs/KnowledgePracticalDetail200Response.md)
 - [KnowledgePracticalDetail200ResponseAttachmentsInner](docs/KnowledgePracticalDetail200ResponseAttachmentsInner.md)
 - [KnowledgePracticalUpdateRequest](docs/KnowledgePracticalUpdateRequest.md)
 - [KnowledgeQuestionBulkTagsSetRequest](docs/KnowledgeQuestionBulkTagsSetRequest.md)
 - [KnowledgeQuestionBulkTagsSetRequestAssignmentsInner](docs/KnowledgeQuestionBulkTagsSetRequestAssignmentsInner.md)
 - [KnowledgeQuestionTagsSetRequest](docs/KnowledgeQuestionTagsSetRequest.md)
 - [KnowledgeQuizAvailabilityList200Response](docs/KnowledgeQuizAvailabilityList200Response.md)
 - [KnowledgeQuizAvailabilityList200ResponseOverridesInner](docs/KnowledgeQuizAvailabilityList200ResponseOverridesInner.md)
 - [KnowledgeQuizAvailabilitySetRequest](docs/KnowledgeQuizAvailabilitySetRequest.md)
 - [KnowledgeQuizCreateRequest](docs/KnowledgeQuizCreateRequest.md)
 - [KnowledgeQuizDetail200Response](docs/KnowledgeQuizDetail200Response.md)
 - [KnowledgeQuizMyAvailability200Response](docs/KnowledgeQuizMyAvailability200Response.md)
 - [KnowledgeQuizQuestionStats200Response](docs/KnowledgeQuizQuestionStats200Response.md)
 - [KnowledgeQuizQuestionStats200ResponseQuestionsInner](docs/KnowledgeQuizQuestionStats200ResponseQuestionsInner.md)
 - [KnowledgeQuizQuestionStats200ResponseQuestionsInnerOptionsInner](docs/KnowledgeQuizQuestionStats200ResponseQuestionsInnerOptionsInner.md)
 - [KnowledgeQuizQuestionStats200ResponseQuestionsInnerQuality](docs/KnowledgeQuizQuestionStats200ResponseQuestionsInnerQuality.md)
 - [KnowledgeQuizResults200Response](docs/KnowledgeQuizResults200Response.md)
 - [KnowledgeQuizResults200ResponseDistributionInner](docs/KnowledgeQuizResults200ResponseDistributionInner.md)
 - [KnowledgeQuizResults200ResponseSubmissionsInner](docs/KnowledgeQuizResults200ResponseSubmissionsInner.md)
 - [KnowledgeQuizResults200ResponseSubmissionsInnerFocusEventsInner](docs/KnowledgeQuizResults200ResponseSubmissionsInnerFocusEventsInner.md)
 - [KnowledgeQuizSyncGrades200Response](docs/KnowledgeQuizSyncGrades200Response.md)
 - [KnowledgeQuizUpdate200Response](docs/KnowledgeQuizUpdate200Response.md)
 - [KnowledgeQuizUpdateRequest](docs/KnowledgeQuizUpdateRequest.md)
 - [KnowledgeSubmissionGradeRequest](docs/KnowledgeSubmissionGradeRequest.md)
 - [KnowledgeSubmissionsList200ResponseInner](docs/KnowledgeSubmissionsList200ResponseInner.md)
 - [KnowledgeTagUpdateRequest](docs/KnowledgeTagUpdateRequest.md)
 - [LicenseActivate200Response](docs/LicenseActivate200Response.md)
 - [LicenseActivate200ResponseLicense](docs/LicenseActivate200ResponseLicense.md)
 - [LicenseActivateRequest](docs/LicenseActivateRequest.md)
 - [LicenseAdminActivateRequest](docs/LicenseAdminActivateRequest.md)
 - [LicenseAdminExtendRequest](docs/LicenseAdminExtendRequest.md)
 - [LicenseAdminIssueRequest](docs/LicenseAdminIssueRequest.md)
 - [LicenseAdminRevokeRequest](docs/LicenseAdminRevokeRequest.md)
 - [LicenseAdminSendRequest](docs/LicenseAdminSendRequest.md)
 - [LicenseCurrent200Response](docs/LicenseCurrent200Response.md)
 - [MailboxCreateAccount201Response](docs/MailboxCreateAccount201Response.md)
 - [MailboxCreateAccountRequest](docs/MailboxCreateAccountRequest.md)
 - [MailboxGetMessageBody200Response](docs/MailboxGetMessageBody200Response.md)
 - [MailboxGetMessageBody200ResponseAttachmentsInner](docs/MailboxGetMessageBody200ResponseAttachmentsInner.md)
 - [MailboxListAccounts200Response](docs/MailboxListAccounts200Response.md)
 - [MailboxListAccounts200ResponseAccountsInner](docs/MailboxListAccounts200ResponseAccountsInner.md)
 - [MailboxListFolders200Response](docs/MailboxListFolders200Response.md)
 - [MailboxListFolders200ResponseFoldersInner](docs/MailboxListFolders200ResponseFoldersInner.md)
 - [MailboxListMessages200Response](docs/MailboxListMessages200Response.md)
 - [MailboxListMessages200ResponseMessagesInner](docs/MailboxListMessages200ResponseMessagesInner.md)
 - [MailboxPresets200Response](docs/MailboxPresets200Response.md)
 - [MailboxPresets200ResponsePresetsInner](docs/MailboxPresets200ResponsePresetsInner.md)
 - [MailboxSend200Response](docs/MailboxSend200Response.md)
 - [MailboxSendRequest](docs/MailboxSendRequest.md)
 - [MailboxSendRequestAttachmentsInner](docs/MailboxSendRequestAttachmentsInner.md)
 - [MailboxSetFlags200Response](docs/MailboxSetFlags200Response.md)
 - [MailboxSetFlagsRequest](docs/MailboxSetFlagsRequest.md)
 - [MailboxSync200Response](docs/MailboxSync200Response.md)
 - [MailboxSyncRequest](docs/MailboxSyncRequest.md)
 - [MailboxTestConnection200Response](docs/MailboxTestConnection200Response.md)
 - [MailboxTestConnectionRequest](docs/MailboxTestConnectionRequest.md)
 - [MailboxTestConnectionRequestOneOf](docs/MailboxTestConnectionRequestOneOf.md)
 - [MailboxTestConnectionRequestOneOf1](docs/MailboxTestConnectionRequestOneOf1.md)
 - [MaintenanceCancelSchedule200Response](docs/MaintenanceCancelSchedule200Response.md)
 - [MaintenanceSchedule201Response](docs/MaintenanceSchedule201Response.md)
 - [MaintenanceScheduleRequest](docs/MaintenanceScheduleRequest.md)
 - [MaintenanceStartRequest](docs/MaintenanceStartRequest.md)
 - [MaintenanceStatus200Response](docs/MaintenanceStatus200Response.md)
 - [MaintenanceStop200Response](docs/MaintenanceStop200Response.md)
 - [MaterialCreate201Response](docs/MaterialCreate201Response.md)
 - [MaterialCreatePublicToken201Response](docs/MaterialCreatePublicToken201Response.md)
 - [MaterialCreatePublicTokenRequest](docs/MaterialCreatePublicTokenRequest.md)
 - [MaterialCreateRequest](docs/MaterialCreateRequest.md)
 - [MaterialGetById200Response](docs/MaterialGetById200Response.md)
 - [MaterialGetBySubject200Response](docs/MaterialGetBySubject200Response.md)
 - [MaterialGetBySubjectGrouped200ResponseInner](docs/MaterialGetBySubjectGrouped200ResponseInner.md)
 - [MaterialGetBySubjectGrouped200ResponseInnerAttachmentsInner](docs/MaterialGetBySubjectGrouped200ResponseInnerAttachmentsInner.md)
 - [MaterialGetPublicToken200Response](docs/MaterialGetPublicToken200Response.md)
 - [MaterialReorderRequest](docs/MaterialReorderRequest.md)
 - [MaterialScheduleRequest](docs/MaterialScheduleRequest.md)
 - [MaterialUpdateRequest](docs/MaterialUpdateRequest.md)
 - [NewsCreateRequest](docs/NewsCreateRequest.md)
 - [NewsDelete200Response](docs/NewsDelete200Response.md)
 - [NewsListPublic200ResponseInner](docs/NewsListPublic200ResponseInner.md)
 - [NewsUpdateRequest](docs/NewsUpdateRequest.md)
 - [NotificationGetPreferences200Response](docs/NotificationGetPreferences200Response.md)
 - [NotificationGetPreferences200ResponsePreferencesInner](docs/NotificationGetPreferences200ResponsePreferencesInner.md)
 - [NotificationGetSnooze200Response](docs/NotificationGetSnooze200Response.md)
 - [NotificationList200Response](docs/NotificationList200Response.md)
 - [NotificationList200ResponseDataInner](docs/NotificationList200ResponseDataInner.md)
 - [NotificationList200ResponseDataInnerSubject](docs/NotificationList200ResponseDataInnerSubject.md)
 - [NotificationList200ResponseDataInnerTarget](docs/NotificationList200ResponseDataInnerTarget.md)
 - [NotificationSend200Response](docs/NotificationSend200Response.md)
 - [NotificationSendRequest](docs/NotificationSendRequest.md)
 - [NotificationSendRequestTarget](docs/NotificationSendRequestTarget.md)
 - [NotificationSetSnoozeRequest](docs/NotificationSetSnoozeRequest.md)
 - [NotificationUnreadCount200Response](docs/NotificationUnreadCount200Response.md)
 - [NotificationUpdatePreferencesRequest](docs/NotificationUpdatePreferencesRequest.md)
 - [OauthAuthorize200Response](docs/OauthAuthorize200Response.md)
 - [OauthAuthorize400Response](docs/OauthAuthorize400Response.md)
 - [OauthAuthorizeRequest](docs/OauthAuthorizeRequest.md)
 - [OauthConnectionList200ResponseInner](docs/OauthConnectionList200ResponseInner.md)
 - [OauthToken200Response](docs/OauthToken200Response.md)
 - [OauthUserinfo200Response](docs/OauthUserinfo200Response.md)
 - [OfficeHoursBookSlotRequest](docs/OfficeHoursBookSlotRequest.md)
 - [OfficeHoursCreateSlotRequest](docs/OfficeHoursCreateSlotRequest.md)
 - [OfficeHoursListSlots200ResponseInner](docs/OfficeHoursListSlots200ResponseInner.md)
 - [OfficeHoursSlotBookings200ResponseInner](docs/OfficeHoursSlotBookings200ResponseInner.md)
 - [PlanAdminCreateRequest](docs/PlanAdminCreateRequest.md)
 - [PlanAdminList200ResponseInner](docs/PlanAdminList200ResponseInner.md)
 - [PlanAdminUpdateRequest](docs/PlanAdminUpdateRequest.md)
 - [PlanCatalog200Response](docs/PlanCatalog200Response.md)
 - [PlanCatalog200ResponseLimitsValue](docs/PlanCatalog200ResponseLimitsValue.md)
 - [PostAttachmentDownload200Response](docs/PostAttachmentDownload200Response.md)
 - [PostCreate201Response](docs/PostCreate201Response.md)
 - [PostCreateRequest](docs/PostCreateRequest.md)
 - [PostCreateRequestPollOptionsInner](docs/PostCreateRequestPollOptionsInner.md)
 - [PostGetById200Response](docs/PostGetById200Response.md)
 - [PostListBySubject200Response](docs/PostListBySubject200Response.md)
 - [PostListBySubject200ResponseDataInner](docs/PostListBySubject200ResponseDataInner.md)
 - [PostListBySubject200ResponseDataInnerAttachmentsInner](docs/PostListBySubject200ResponseDataInnerAttachmentsInner.md)
 - [PostListBySubject200ResponseDataInnerPoll](docs/PostListBySubject200ResponseDataInnerPoll.md)
 - [PostListBySubject200ResponseDataInnerPollOptionsInner](docs/PostListBySubject200ResponseDataInnerPollOptionsInner.md)
 - [PostScheduleRequest](docs/PostScheduleRequest.md)
 - [PostTemplateCreateRequest](docs/PostTemplateCreateRequest.md)
 - [PostTemplateList200ResponseInner](docs/PostTemplateList200ResponseInner.md)
 - [PostTemplateUpdateRequest](docs/PostTemplateUpdateRequest.md)
 - [PostUpdateRequest](docs/PostUpdateRequest.md)
 - [PostVotePoll200Response](docs/PostVotePoll200Response.md)
 - [PostVotePollRequest](docs/PostVotePollRequest.md)
 - [PublicFlashcardSetGet200Response](docs/PublicFlashcardSetGet200Response.md)
 - [PublicFlashcardSetGet200ResponseCardsInner](docs/PublicFlashcardSetGet200ResponseCardsInner.md)
 - [PublicMaterialGet200Response](docs/PublicMaterialGet200Response.md)
 - [PublicMaterialGet200ResponseAttachmentsInner](docs/PublicMaterialGet200ResponseAttachmentsInner.md)
 - [PublishedFlashcardSetCreateRequest](docs/PublishedFlashcardSetCreateRequest.md)
 - [PublishedFlashcardSetList200ResponseInner](docs/PublishedFlashcardSetList200ResponseInner.md)
 - [PublishedFlashcardSetPublishRequest](docs/PublishedFlashcardSetPublishRequest.md)
 - [ReleaseCalendarList200ResponseInner](docs/ReleaseCalendarList200ResponseInner.md)
 - [ReleaseCalendarScheduleRequest](docs/ReleaseCalendarScheduleRequest.md)
 - [ReleaseContentCatalog200ResponseInner](docs/ReleaseContentCatalog200ResponseInner.md)
 - [ReportMonthly200Response](docs/ReportMonthly200Response.md)
 - [ReportWeekly200Response](docs/ReportWeekly200Response.md)
 - [ReportWeekly200ResponseReportsInner](docs/ReportWeekly200ResponseReportsInner.md)
 - [ReportWeekly200ResponseReportsInnerLowestSessionsInner](docs/ReportWeekly200ResponseReportsInnerLowestSessionsInner.md)
 - [ReportWeekly200ResponseReportsInnerSessionAttendanceInner](docs/ReportWeekly200ResponseReportsInnerSessionAttendanceInner.md)
 - [ReportWeekly200ResponseReportsInnerStudentsAtRiskInner](docs/ReportWeekly200ResponseReportsInnerStudentsAtRiskInner.md)
 - [ResourceBookingAddRoomEquipmentRequest](docs/ResourceBookingAddRoomEquipmentRequest.md)
 - [ResourceBookingApproveRequest](docs/ResourceBookingApproveRequest.md)
 - [ResourceBookingCreateRequest](docs/ResourceBookingCreateRequest.md)
 - [ResourceBookingCreateRequestExtraEquipmentInner](docs/ResourceBookingCreateRequestExtraEquipmentInner.md)
 - [ResourceBookingCreateResourceRequest](docs/ResourceBookingCreateResourceRequest.md)
 - [ResourceBookingCreateRoomRequest](docs/ResourceBookingCreateRoomRequest.md)
 - [ResourceBookingListForRoom200ResponseInner](docs/ResourceBookingListForRoom200ResponseInner.md)
 - [ResourceBookingListForRoom200ResponseInnerExtraEquipmentInner](docs/ResourceBookingListForRoom200ResponseInnerExtraEquipmentInner.md)
 - [ResourceBookingListResources200ResponseInner](docs/ResourceBookingListResources200ResponseInner.md)
 - [ResourceBookingListRoomEquipment200ResponseInner](docs/ResourceBookingListRoomEquipment200ResponseInner.md)
 - [ResourceBookingListRooms200ResponseInner](docs/ResourceBookingListRooms200ResponseInner.md)
 - [ResourceBookingRequestRequest](docs/ResourceBookingRequestRequest.md)
 - [ResourceBookingUpdateResourceRequest](docs/ResourceBookingUpdateResourceRequest.md)
 - [ResourceBookingUpdateRoomRequest](docs/ResourceBookingUpdateRoomRequest.md)
 - [ScoreSheetAddColumnRequest](docs/ScoreSheetAddColumnRequest.md)
 - [ScoreSheetAddRow201Response](docs/ScoreSheetAddRow201Response.md)
 - [ScoreSheetAddRowRequest](docs/ScoreSheetAddRowRequest.md)
 - [ScoreSheetCopyColumns200Response](docs/ScoreSheetCopyColumns200Response.md)
 - [ScoreSheetCopyColumnsRequest](docs/ScoreSheetCopyColumnsRequest.md)
 - [ScoreSheetCreate201Response](docs/ScoreSheetCreate201Response.md)
 - [ScoreSheetCreate201ResponseRowsInner](docs/ScoreSheetCreate201ResponseRowsInner.md)
 - [ScoreSheetCreate201ResponseRowsInnerCellsInner](docs/ScoreSheetCreate201ResponseRowsInnerCellsInner.md)
 - [ScoreSheetCreateRequest](docs/ScoreSheetCreateRequest.md)
 - [ScoreSheetDistribution200Response](docs/ScoreSheetDistribution200Response.md)
 - [ScoreSheetDistribution200ResponseColumnsInner](docs/ScoreSheetDistribution200ResponseColumnsInner.md)
 - [ScoreSheetDistribution200ResponseColumnsInnerBucketsInner](docs/ScoreSheetDistribution200ResponseColumnsInnerBucketsInner.md)
 - [ScoreSheetGet200Response](docs/ScoreSheetGet200Response.md)
 - [ScoreSheetGet200ResponseColumnsInner](docs/ScoreSheetGet200ResponseColumnsInner.md)
 - [ScoreSheetGet200ResponseRowsInner](docs/ScoreSheetGet200ResponseRowsInner.md)
 - [ScoreSheetGet200ResponseSubject](docs/ScoreSheetGet200ResponseSubject.md)
 - [ScoreSheetImportStudents200Response](docs/ScoreSheetImportStudents200Response.md)
 - [ScoreSheetList200ResponseInner](docs/ScoreSheetList200ResponseInner.md)
 - [ScoreSheetList200ResponseInnerColumnsInner](docs/ScoreSheetList200ResponseInnerColumnsInner.md)
 - [ScoreSheetRenameRequest](docs/ScoreSheetRenameRequest.md)
 - [ScoreSheetReorderColumnsRequest](docs/ScoreSheetReorderColumnsRequest.md)
 - [ScoreSheetSetCellRequest](docs/ScoreSheetSetCellRequest.md)
 - [ScoreSheetStudentSheet200Response](docs/ScoreSheetStudentSheet200Response.md)
 - [ScoreSheetStudentSheet200ResponseColumnsInner](docs/ScoreSheetStudentSheet200ResponseColumnsInner.md)
 - [ScoreSheetStudentSheet200ResponseRow](docs/ScoreSheetStudentSheet200ResponseRow.md)
 - [ScoreSheetStudentSubjects200ResponseInner](docs/ScoreSheetStudentSubjects200ResponseInner.md)
 - [ScoreSheetStudentSubjects200ResponseInnerSheetsInner](docs/ScoreSheetStudentSubjects200ResponseInnerSheetsInner.md)
 - [ScoreSheetStudentSubjects200ResponseInnerSubject](docs/ScoreSheetStudentSubjects200ResponseInnerSubject.md)
 - [ScoreSheetTransfer200Response](docs/ScoreSheetTransfer200Response.md)
 - [ScoreSheetTransferRequest](docs/ScoreSheetTransferRequest.md)
 - [ScoreSheetTransferRequestColumnMappingInner](docs/ScoreSheetTransferRequestColumnMappingInner.md)
 - [ScoreSheetUpdateColumnRequest](docs/ScoreSheetUpdateColumnRequest.md)
 - [ScoreSheetUpdateRowRequest](docs/ScoreSheetUpdateRowRequest.md)
 - [ScoresheetVersionCreateRequest](docs/ScoresheetVersionCreateRequest.md)
 - [ScoresheetVersionList200ResponseInner](docs/ScoresheetVersionList200ResponseInner.md)
 - [ScoresheetVersionList200ResponseInnerSnapshot](docs/ScoresheetVersionList200ResponseInnerSnapshot.md)
 - [SessionGenerateRequest](docs/SessionGenerateRequest.md)
 - [SessionGenerateRequestSessionNumber](docs/SessionGenerateRequestSessionNumber.md)
 - [SessionInvalidateRequest](docs/SessionInvalidateRequest.md)
 - [SessionList200ResponseInner](docs/SessionList200ResponseInner.md)
 - [SessionRotate200Response](docs/SessionRotate200Response.md)
 - [SessionStudent200ResponseInner](docs/SessionStudent200ResponseInner.md)
 - [SessionStudent200ResponseInnerAssistant](docs/SessionStudent200ResponseInnerAssistant.md)
 - [SisConflictList200ResponseInner](docs/SisConflictList200ResponseInner.md)
 - [SisConflictResolveRequest](docs/SisConflictResolveRequest.md)
 - [SisConnectorCreateRequest](docs/SisConnectorCreateRequest.md)
 - [SisConnectorDelete200Response](docs/SisConnectorDelete200Response.md)
 - [SisConnectorList200ResponseInner](docs/SisConnectorList200ResponseInner.md)
 - [SisConnectorPatchRequest](docs/SisConnectorPatchRequest.md)
 - [SisConnectorPreview200Response](docs/SisConnectorPreview200Response.md)
 - [SisConnectorPreview200ResponseItemsInner](docs/SisConnectorPreview200ResponseItemsInner.md)
 - [SisConnectorRun200Response](docs/SisConnectorRun200Response.md)
 - [SisConnectorRun200ResponseItemsInner](docs/SisConnectorRun200ResponseItemsInner.md)
 - [SisConnectorRun200ResponseRun](docs/SisConnectorRun200ResponseRun.md)
 - [SisConnectorTest200Response](docs/SisConnectorTest200Response.md)
 - [SisConnectorTestRequest](docs/SisConnectorTestRequest.md)
 - [SisMappingList200ResponseInner](docs/SisMappingList200ResponseInner.md)
 - [SisMappingUpsertRequest](docs/SisMappingUpsertRequest.md)
 - [StorageSettingsCurrent200Response](docs/StorageSettingsCurrent200Response.md)
 - [StorageSettingsEnableByosRequest](docs/StorageSettingsEnableByosRequest.md)
 - [StudentFilterOptions200Response](docs/StudentFilterOptions200Response.md)
 - [StudentImportCommit200Response](docs/StudentImportCommit200Response.md)
 - [StudentImportPreview200Response](docs/StudentImportPreview200Response.md)
 - [StudentImportPreview200ResponseRowsInner](docs/StudentImportPreview200ResponseRowsInner.md)
 - [StudentImportPreviewRequest](docs/StudentImportPreviewRequest.md)
 - [StudentList200Response](docs/StudentList200Response.md)
 - [StudentList200ResponseDataInner](docs/StudentList200ResponseDataInner.md)
 - [StudentPublishedFlashcardCards200ResponseInner](docs/StudentPublishedFlashcardCards200ResponseInner.md)
 - [StudentPublishedFlashcardSetList200ResponseInner](docs/StudentPublishedFlashcardSetList200ResponseInner.md)
 - [StudentUpdate200Response](docs/StudentUpdate200Response.md)
 - [StudentUpdateRequest](docs/StudentUpdateRequest.md)
 - [SubjectAddAssistantRequest](docs/SubjectAddAssistantRequest.md)
 - [SubjectCreateFromTemplate201Response](docs/SubjectCreateFromTemplate201Response.md)
 - [SubjectCreateFromTemplateRequest](docs/SubjectCreateFromTemplateRequest.md)
 - [SubjectCreateRequest](docs/SubjectCreateRequest.md)
 - [SubjectEnrollByCodeRequest](docs/SubjectEnrollByCodeRequest.md)
 - [SubjectEnrollStudentsBulk200Response](docs/SubjectEnrollStudentsBulk200Response.md)
 - [SubjectEnrollStudentsBulkRequest](docs/SubjectEnrollStudentsBulkRequest.md)
 - [SubjectGetAll200ResponseInner](docs/SubjectGetAll200ResponseInner.md)
 - [SubjectGetAll200ResponseInnerAssistant](docs/SubjectGetAll200ResponseInnerAssistant.md)
 - [SubjectGetAssistants200ResponseInner](docs/SubjectGetAssistants200ResponseInner.md)
 - [SubjectGetAvailableStudents200Response](docs/SubjectGetAvailableStudents200Response.md)
 - [SubjectGetAvailableStudents200ResponseDataInner](docs/SubjectGetAvailableStudents200ResponseDataInner.md)
 - [SubjectGetStorageUsage200Response](docs/SubjectGetStorageUsage200Response.md)
 - [SubjectGetStudents200ResponseInner](docs/SubjectGetStudents200ResponseInner.md)
 - [SubjectGetStudents200ResponseInnerStudent](docs/SubjectGetStudents200ResponseInnerStudent.md)
 - [SubjectGetStudentsPaged200Response](docs/SubjectGetStudentsPaged200Response.md)
 - [SubjectRegenerateEnrollCode200Response](docs/SubjectRegenerateEnrollCode200Response.md)
 - [SubjectReorderRequest](docs/SubjectReorderRequest.md)
 - [SubjectTemplatePreview200Response](docs/SubjectTemplatePreview200Response.md)
 - [SubjectUpdateRequest](docs/SubjectUpdateRequest.md)
 - [SyllabusCreateRequest](docs/SyllabusCreateRequest.md)
 - [SyllabusList200ResponseInner](docs/SyllabusList200ResponseInner.md)
 - [SyllabusUpdateRequest](docs/SyllabusUpdateRequest.md)
 - [TeamAddMemberRequest](docs/TeamAddMemberRequest.md)
 - [TeamAddMembersBulk200Response](docs/TeamAddMembersBulk200Response.md)
 - [TeamAddMembersBulkRequest](docs/TeamAddMembersBulkRequest.md)
 - [TeamCreateRequest](docs/TeamCreateRequest.md)
 - [TeamList200ResponseInner](docs/TeamList200ResponseInner.md)
 - [TeamList200ResponseInnerMembersInner](docs/TeamList200ResponseInnerMembersInner.md)
 - [TeamMyTeam200Response](docs/TeamMyTeam200Response.md)
 - [TeamRandomizeRequest](docs/TeamRandomizeRequest.md)
 - [TeamRenameRequest](docs/TeamRenameRequest.md)
 - [TimetableApproveChangeRequestRequest](docs/TimetableApproveChangeRequestRequest.md)
 - [TimetableCreateEntryRequest](docs/TimetableCreateEntryRequest.md)
 - [TimetableCreateRoomAvailabilityRequest](docs/TimetableCreateRoomAvailabilityRequest.md)
 - [TimetableCreateStudentGroupRequest](docs/TimetableCreateStudentGroupRequest.md)
 - [TimetableCreateTeacherAvailabilityRequest](docs/TimetableCreateTeacherAvailabilityRequest.md)
 - [TimetableGenerateFacultySchedule200Response](docs/TimetableGenerateFacultySchedule200Response.md)
 - [TimetableGenerateFacultySchedule200ResponseOneOf](docs/TimetableGenerateFacultySchedule200ResponseOneOf.md)
 - [TimetableGenerateFacultySchedule200ResponseOneOfUnscheduledInner](docs/TimetableGenerateFacultySchedule200ResponseOneOfUnscheduledInner.md)
 - [TimetableGenerateFacultyScheduleRequest](docs/TimetableGenerateFacultyScheduleRequest.md)
 - [TimetableGenerateFacultyScheduleRequestPlansInner](docs/TimetableGenerateFacultyScheduleRequestPlansInner.md)
 - [TimetableGenerateVersion200Response](docs/TimetableGenerateVersion200Response.md)
 - [TimetableGenerateVersion200ResponseOneOf](docs/TimetableGenerateVersion200ResponseOneOf.md)
 - [TimetableGenerateVersion200ResponseOneOf1](docs/TimetableGenerateVersion200ResponseOneOf1.md)
 - [TimetableGenerateVersion200ResponseOneOf1DiagnosticsInner](docs/TimetableGenerateVersion200ResponseOneOf1DiagnosticsInner.md)
 - [TimetableGenerateVersion200ResponseOneOfUnscheduledInner](docs/TimetableGenerateVersion200ResponseOneOfUnscheduledInner.md)
 - [TimetableGenerateVersionRequest](docs/TimetableGenerateVersionRequest.md)
 - [TimetableGenerateVersionRequestRequirementsInner](docs/TimetableGenerateVersionRequestRequirementsInner.md)
 - [TimetableGenerateVersionRequestWorkloadsInner](docs/TimetableGenerateVersionRequestWorkloadsInner.md)
 - [TimetableGenerateVersionRequestWorkloadsInnerGroupSizes](docs/TimetableGenerateVersionRequestWorkloadsInnerGroupSizes.md)
 - [TimetableGetVersionHistory200ResponseInner](docs/TimetableGetVersionHistory200ResponseInner.md)
 - [TimetableGetVersionHistory200ResponseInnerSnapshotJsonInner](docs/TimetableGetVersionHistory200ResponseInnerSnapshotJsonInner.md)
 - [TimetableListRoomAvailability200ResponseInner](docs/TimetableListRoomAvailability200ResponseInner.md)
 - [TimetableListStudentGroups200ResponseInner](docs/TimetableListStudentGroups200ResponseInner.md)
 - [TimetableListTeacherAvailability200ResponseInner](docs/TimetableListTeacherAvailability200ResponseInner.md)
 - [TimetableListVersions200ResponseInner](docs/TimetableListVersions200ResponseInner.md)
 - [TimetableMyTimetable200ResponseInner](docs/TimetableMyTimetable200ResponseInner.md)
 - [TimetableSubmitChangeRequest201Response](docs/TimetableSubmitChangeRequest201Response.md)
 - [TimetableSubmitChangeRequestRequest](docs/TimetableSubmitChangeRequestRequest.md)
 - [TimetableUpdateEntryRequest](docs/TimetableUpdateEntryRequest.md)
 - [TimetableUpdateStudentGroupRequest](docs/TimetableUpdateStudentGroupRequest.md)
 - [TodoCreateRequest](docs/TodoCreateRequest.md)
 - [TodoList200ResponseInner](docs/TodoList200ResponseInner.md)
 - [TodoUpdateRequest](docs/TodoUpdateRequest.md)
 - [WebauthnListCredentials200ResponseInner](docs/WebauthnListCredentials200ResponseInner.md)
 - [WebauthnLoginFinishRequest](docs/WebauthnLoginFinishRequest.md)
 - [WebauthnRegisterBegin200Response](docs/WebauthnRegisterBegin200Response.md)
 - [WebauthnRegisterFinishRequest](docs/WebauthnRegisterFinishRequest.md)
 - [WebauthnRegisterFinishRequestCredential](docs/WebauthnRegisterFinishRequestCredential.md)
 - [WebhookDeliveryList200Response](docs/WebhookDeliveryList200Response.md)
 - [WebhookDeliveryList200ResponseDataInner](docs/WebhookDeliveryList200ResponseDataInner.md)
 - [WebhookEndpointCreate201Response](docs/WebhookEndpointCreate201Response.md)
 - [WebhookEndpointCreateRequest](docs/WebhookEndpointCreateRequest.md)
 - [WebhookEndpointList200ResponseInner](docs/WebhookEndpointList200ResponseInner.md)
 - [WebhookEndpointPatchRequest](docs/WebhookEndpointPatchRequest.md)
 - [WebhookSubscriptionsPutRequest](docs/WebhookSubscriptionsPutRequest.md)
 - [WebhookTest200Response](docs/WebhookTest200Response.md)


<a id="documentation-for-authorization"></a>
## Documentation For Authorization


Authentication schemes defined for the API:
<a id="bearerAuth"></a>
### bearerAuth

- **Type**: Bearer authentication (JWT)

<a id="basicAuth"></a>
### basicAuth

- **Type**: HTTP basic authentication

<a id="apiKeyAuth"></a>
### apiKeyAuth

- **Type**: Bearer authentication (API key)

