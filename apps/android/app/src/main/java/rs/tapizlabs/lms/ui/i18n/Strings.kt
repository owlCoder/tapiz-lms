package rs.tapizlabs.lms.ui.i18n

import androidx.compose.runtime.staticCompositionLocalOf

/**
 * Supported UI languages. Serbian (Latin) is the shipped default; English is
 * scaffolded and translated incrementally. The in-app picker stays hidden
 * (see [LANGUAGE_SELECTION_ENABLED]) until [EnStrings] is complete.
 */
enum class AppLanguage(val code: String) {
    SR("sr"),
    EN("en"),
}

/**
 * i18n foundation for the app. Strings are resolved from the active
 * [AppLanguage] through [LocalStrings]. Only the first slice of the UI
 * (settings) is wired up so far — the rest of the app is still inline Serbian
 * and gets migrated into this dictionary key-by-key. Add a field here, then a
 * value in both [SrStrings] and [EnStrings], and read it via
 * `LocalStrings.current` in the composable.
 *
 * NOT a data class on purpose: with 400+ entries a primary constructor exceeds
 * the DEX 255-register limit for a single invoke — the build succeeds but ART's
 * verifier rejects `StringsKt.<clinit>` at runtime (VerifyError, app crashes on
 * launch). `lateinit var` + `apply` blocks keep one property per line without
 * any giant constructor call. Every field MUST be assigned in BOTH [SrStrings]
 * and [EnStrings] — a missed one throws UninitializedPropertyAccessException
 * on first read.
 */
class Strings internal constructor() {
    // Settings — appearance
    lateinit var settingsTitle: String
    lateinit var sectionAppearance: String
    lateinit var themeAuto: String
    lateinit var themeLight: String
    lateinit var themeDark: String
    // Settings — language
    lateinit var sectionLanguage: String
    lateinit var languageSerbian: String
    lateinit var languageEnglish: String
    // Settings — account & about (remaining hardcoded strings)
    lateinit var sectionAccount: String
    lateinit var scanQrLoginTitle: String
    lateinit var scanQrLoginSubtitle: String
    lateinit var sectionMore: String
    lateinit var aboutAppTitle: String
    lateinit var aboutAppSubtitle: String
    // Shared actions
    lateinit var actionCancel: String
    lateinit var actionSave: String
    lateinit var actionRetry: String
    lateinit var actionClose: String
    lateinit var actionOk: String
    lateinit var actionEdit: String
    lateinit var actionDelete: String
    // Date/time picker dialogs
    lateinit var timePickerTitle: String
    // Subjects — SubjectsScreen
    lateinit var subjectsTabEnrolled: String
    lateinit var subjectsTabAvailable: String
    lateinit var subjectsEmptyEnrolledTitle: String
    lateinit var subjectsEmptyEnrolledSubtitle: String
    lateinit var subjectsEmptyAvailableTitle: String
    lateinit var subjectsEmptyAvailableSubtitle: String
    lateinit var subjectsEnrollConfirmTitle: String
    lateinit var subjectsEnrollConfirmMessage: (String) -> String
    lateinit var subjectsEnrollConfirmAction: String
    lateinit var subjectStatusActive: String
    lateinit var subjectStatusInactive: String
    lateinit var subjectsEnrollAction: String
    // Subjects — attendance / termini
    lateinit var terminAttendedLabel: String
    lateinit var terminRecordedPrefix: String
    lateinit var attendancePresent: String
    lateinit var attendanceAbsent: String
    lateinit var attendanceTotal: String
    lateinit var terminNumberLabel: (Int) -> String
    lateinit var terminSearchPlaceholder: String
    lateinit var terminClearFilters: String
    lateinit var terminEmptyTitle: String
    lateinit var terminEmptySubtitle: String
    lateinit var terminEmptyFiltered: String
    lateinit var searchClearDescription: String
    // Subjects — detail screen tabs & content
    lateinit var subjectTabTermini: String
    lateinit var subjectTabPosts: String
    lateinit var subjectTabMaterials: String
    lateinit var subjectTabQuizzes: String
    lateinit var subjectTabForms: String
    lateinit var subjectTabOfficeHours: String
    lateinit var subjectsEmptyPostsTitle: String
    lateinit var subjectsEmptyPostsSubtitle: String
    lateinit var materialsLockedTitle: String
    lateinit var materialsLockedSubtitle: String
    lateinit var subjectsEmptyMaterialsTitle: String
    lateinit var subjectsEmptyMaterialsSubtitle: String
    lateinit var quizzesLockedTitle: String
    lateinit var quizzesLockedSubtitle: String
    lateinit var subjectsEmptyQuizzesTitle: String
    lateinit var subjectsEmptyQuizzesSubtitle: String
    lateinit var subjectsEmptyFormsTitle: String
    lateinit var subjectsEmptyFormsSubtitle: String
    lateinit var subjectsEmptyOfficeHoursTitle: String
    lateinit var subjectsEmptyOfficeHoursSubtitle: String
    lateinit var quizStartSheetTitle: String
    lateinit var quizQuestionCountLabel: String
    lateinit var quizTimeLimitLabel: String
    lateinit var quizMinutesFormat: (Int) -> String
    lateinit var quizMaxAttemptsLabel: String
    lateinit var quizStartWarning: String
    lateinit var quizStartAction: String
    lateinit var formDefaultTitle: String
    lateinit var quizOpenStatus: String
    lateinit var quizClosedStatus: String
    lateinit var officeHoursSlotDefault: String
    lateinit var officeHoursSeatsFormat: (Int, Int) -> String
    lateinit var officeHoursCancelAction: String
    lateinit var officeHoursFullStatus: String
    lateinit var officeHoursBookAction: String
    // Subjects — student forms
    lateinit var formOpenUntilFormat: (String) -> String
    lateinit var formRespondedBadge: String
    lateinit var formNumberQuestionFormat: (Int, String) -> String
    lateinit var formAnswerNumberLabel: String
    lateinit var formAnswerTextLabel: String
    lateinit var formSubmitAction: String
    lateinit var formSubmittingLabel: String
    lateinit var formNoAnswer: String
    lateinit var formSubmittedThanks: String
    // Subjects — posts / resources
    lateinit var postDefaultTitle: String
    lateinit var attachmentDefaultName: String
    lateinit var attachmentOpenDescription: String
    lateinit var attachmentDownloadDescription: String
    lateinit var quizQuestionsCountFormat: (Int) -> String
    // Settings — Security overlay
    lateinit var securityTitle: String
    lateinit var securityTab2fa: String
    lateinit var securityTabAccount: String
    lateinit var securityEmail2faOn: String
    lateinit var securityEmail2faOff: String
    lateinit var securityEmail2faMethodFormat: (String) -> String
    lateinit var securityEmail2faDescription: String
    lateinit var securityTotpTitle: String
    lateinit var securityTotpSetupInstructions: String
    lateinit var securityTotpCodeLabel: String
    lateinit var securityTotpConfirmAction: String
    lateinit var securityTotpCheckingLabel: String
    lateinit var securityTotpDescription: String
    lateinit var securityTotpSetupAction: String
    lateinit var securityTotpLoadingLabel: String
    lateinit var securityRecoveryCodesTitle: String
    lateinit var securityRecoveryCodesDescription: String
    lateinit var securityDeactivateTitle: String
    lateinit var securityDeactivateConfirmDescription: String
    lateinit var securityPasswordLabel: String
    lateinit var securityDeactivateAction: String
    lateinit var securityDeactivateSendingLabel: String
    lateinit var securityDeactivateSectionTitle: String
    lateinit var securityDeactivateSectionDescription: String
    lateinit var securityMethodAuthenticator: String
    lateinit var securityCopiedToast: String
    lateinit var securityCopyDescription: String
    lateinit var navBackDescription: String
    // About screen
    lateinit var aboutTopBarTitle: String
    lateinit var aboutAppName: String
    lateinit var aboutAppDescription: String
    lateinit var aboutCopyrightFormat: (Int) -> String
    lateinit var aboutVersionLabel: String
    lateinit var aboutEnvironmentLabel: String
    lateinit var aboutEnvironmentProduction: String
    lateinit var aboutEnvironmentDevelopment: String
    lateinit var aboutPlatformLabel: String
    lateinit var aboutPlatformValue: String
    lateinit var aboutAuthorLabel: String
    lateinit var aboutAuthorValue: String
    // Gating — lock/upsell
    lateinit var gatingLockedDescription: String
    lateinit var gatingPlanLabel: String
    lateinit var gatingUpsellTitle: String
    lateinit var gatingUpsellDescription: String
    // Auth — LoginScreen
    lateinit var loginSubtitle: String
    lateinit var loginWelcomeBackTitle: String
    lateinit var loginWelcomeBackSubtitle: String
    lateinit var emailLabel: String
    lateinit var actionNext: String
    lateinit var registerPromptAction: String
    lateinit var loginEnterPasswordTitle: String
    lateinit var passwordLabel: String
    lateinit var actionLogin: String
    lateinit var loginInProgressLabel: String
    lateinit var actionBack: String
    lateinit var forgotPasswordAction: String
    lateinit var loginOneMoreStepTitle: String
    lateinit var loginTwoFactorSubtitle: String
    lateinit var twoFactorCodeLabel: String
    lateinit var actionConfirm: String
    lateinit var checkingLabel: String
    lateinit var loginEnterEmailError: String
    // Auth — RegisterScreen
    lateinit var registerStepInstitutionLabel: String
    lateinit var registerStepInstitutionDesc: String
    lateinit var registerStepStudiesLabel: String
    lateinit var registerStepStudiesDesc: String
    lateinit var registerStepPersonalLabel: String
    lateinit var registerStepPersonalDesc: String
    lateinit var registerStepPasswordLabel: String
    lateinit var registerStepPasswordDesc: String
    lateinit var registerTitle: String
    lateinit var registerSubtitle: String
    lateinit var actionCreateAccount: String
    lateinit var registerCreatingLabel: String
    lateinit var registerPendingApprovalNote: String
    lateinit var backToLoginAction: String
    lateinit var universityLabel: String
    lateinit var universityPlaceholder: String
    lateinit var facultyLabel: String
    lateinit var facultyPlaceholder: String
    lateinit var loadingLabel: String
    lateinit var studyProgramLabel: String
    lateinit var studyProgramPlaceholder: String
    lateinit var indexNumberLabel: String
    lateinit var indexNumberPlaceholder: String
    lateinit var enrollmentYearLabel: String
    lateinit var enrollmentYearPlaceholder: String
    lateinit var groupOptionalLabel: String
    lateinit var groupPlaceholder: String
    lateinit var firstNameLabel: String
    lateinit var firstNamePlaceholder: String
    lateinit var lastNameLabel: String
    lateinit var lastNamePlaceholder: String
    lateinit var emailGeneratedLabel: String
    lateinit var confirmPasswordLabel: String
    lateinit var passwordMinCharsPlaceholder: String
    lateinit var repeatPasswordPlaceholder: String
    // Auth — ChangePasswordOverlay
    lateinit var changePasswordTitle: String
    lateinit var changePasswordDescription: String
    lateinit var currentPasswordLabel: String
    lateinit var newPasswordLabel: String
    lateinit var confirmNewPasswordLabel: String
    lateinit var actionSavePassword: String
    lateinit var savingLabel: String
    lateinit var changePasswordSuccessTitle: String
    lateinit var changePasswordSuccessMessage: String
    // Auth — ForgotPasswordOverlay
    lateinit var resetPasswordTitle: String
    lateinit var resetPasswordSentMessage: String
    lateinit var resetPasswordInstructions: String
    lateinit var actionSendLink: String
    lateinit var sendingLabel: String
    // Onboarding — language step
    lateinit var onboardingChooseLanguageTitle: String
    lateinit var onboardingLanguageDescription: String
    lateinit var actionContinue: String
    // Onboarding — terms step
    lateinit var actionIAccept: String
    // Onboarding — pages step
    lateinit var actionSkip: String
    lateinit var actionGetStarted: String
    // Profile
    lateinit var profileEditTitle: String
    lateinit var profileTitle: String
    lateinit var profileLoadErrorFallback: String
    lateinit var actionLogout: String
    lateinit var profileEditDataTitle: String
    lateinit var profileEditDataSubtitle: String
    lateinit var profileChangePasswordSubtitle: String
    lateinit var profileSecurityTitle: String
    lateinit var profileSecuritySubtitle: String
    lateinit var roleStudent: String
    lateinit var roleAssistant: String
    lateinit var profileAccountSectionTitle: String
    lateinit var profileGroupLabel: String
    lateinit var actionReset: String
    lateinit var actionSaveChanges: String
    // News
    lateinit var newsTitle: String
    lateinit var newsEmptyTitle: String
    lateinit var newsEmptySubtitle: String
    lateinit var newsTypeMaintenance: String
    lateinit var newsTypeInfo: String
    lateinit var newsTypeGeneric: String
    // Navigation — headers
    lateinit var navSubjectsTitle: String
    lateinit var navAttendanceTitle: String
    lateinit var navSettingsTitle: String
    lateinit var qrScannerTitle: String
    // Charts — captions
    lateinit var chartAttendanceCaption: String
    lateinit var chartOccupancyCaption: String
    // TopBar / shared descriptions
    lateinit var searchDescription: String
    lateinit var notificationsDescription: String
    // Destructive/confirm overlays
    lateinit var destructiveActionAppliesImmediately: String
    // GlassControls
    lateinit var actionWait: String
    lateinit var passwordStrengthWeak: String
    lateinit var passwordStrengthFair: String
    lateinit var passwordStrengthStrong: String
    // Home — list components
    lateinit var calendarCollapseAction: String
    lateinit var calendarExpandAction: String
    // Home — dashboard
    lateinit var greetingMorning: String
    lateinit var greetingAfternoon: String
    lateinit var greetingEvening: String
    lateinit var greetingNight: String
    lateinit var homeWeekdayMonday: String
    lateinit var homeWeekdayTuesday: String
    lateinit var homeWeekdayWednesday: String
    lateinit var homeWeekdayThursday: String
    lateinit var homeWeekdayFriday: String
    lateinit var homeWeekdaySaturday: String
    lateinit var homeWeekdaySunday: String
    lateinit var homeRecordedLabel: String
    lateinit var homeSubjectsCountLabel: String
    lateinit var homeAttendedOfTotalFormat: (Int, Int) -> String
    // Home — screen sections
    lateinit var homeSectionActivity: String
    lateinit var homeSectionAttendanceBySubject: String
    lateinit var homeAtRiskCountFormat: (Int) -> String
    lateinit var homeSectionQuickActions: String
    lateinit var homeQuickActionScan: String
    lateinit var homeQuickActionMyScores: String
    lateinit var homeQuickActionSubjects: String
    lateinit var homeQuickActionAttendance: String
    lateinit var homeSectionSchedule: String
    lateinit var homeNoSessionsForDay: String
    // Month calendar — weekday abbreviations
    lateinit var monthCalMon: String
    lateinit var monthCalTue: String
    lateinit var monthCalWed: String
    lateinit var monthCalThu: String
    lateinit var monthCalFri: String
    lateinit var monthCalSat: String
    lateinit var monthCalSun: String
    // Attendance screen
    lateinit var attendanceTabScan: String
    lateinit var attendanceTabOverview: String
    lateinit var attendanceSectionDetails: String
    lateinit var attendanceSectionBySubject: String
    lateinit var attendanceNoData: String
    lateinit var attendanceRiskCountFormat: (Int) -> String
    lateinit var attendanceRiskWarningBody: String
    lateinit var attendanceRiskChipLabel: String
    lateinit var attendanceScanStepOpen: String
    lateinit var attendanceScanStepAim: String
    lateinit var attendanceScanStepRecorded: String
    lateinit var attendanceCheckInTitle: String
    lateinit var attendanceCheckInSubtitle: String
    lateinit var attendanceOpenScannerAction: String
    lateinit var attendanceTipShortLivedTitle: String
    lateinit var attendanceTipShortLivedBody: String
    lateinit var attendanceTipOneCheckInTitle: String
    lateinit var attendanceTipOneCheckInBody: String
    lateinit var attendanceTipLowLightTitle: String
    lateinit var attendanceTipLowLightBody: String
    lateinit var attendancePresentCountFormat: (Int) -> String
    lateinit var attendanceMissedCountFormat: (Int) -> String
    // Scan screen
    lateinit var scanCameraPermissionNeededTitle: String
    lateinit var scanCameraPermissionBody: String
    lateinit var scanAllowCameraAction: String
    lateinit var scanAlignQrPrompt: String
    lateinit var scanProcessingLabel: String
    lateinit var scanApproveLoginTitle: String
    lateinit var scanApproveLoginBody: String
    lateinit var scanApproveLoginAction: String
    // Attendance overview — errors
    lateinit var attendancePartiallyUnavailableError: String
    // Scores screen
    lateinit var scoresEmptyTitle: String
    lateinit var scoresEmptySubtitle: String
    lateinit var scoresTitle: String
    lateinit var scoresSubtitle: String
    lateinit var scoresLoadErrorFallback: String
    lateinit var scoresNoColumnsYet: String
    // Search overlay
    lateinit var searchPlaceholder: String
    lateinit var searchPromptEmpty: String
    lateinit var searchNoResultsTitle: String
    lateinit var searchNoResultsSubtitle: String
    lateinit var searchResultsSubjectsHeader: String
    lateinit var searchResultsMaterialsHeader: String
    lateinit var materialDefaultTitle: String
    // Quiz attempt screen
    lateinit var quizDefaultTitle: String
    lateinit var quizAnsweredCountFormat: (Int, Int) -> String
    lateinit var quizSubmitAction: String
    lateinit var quizSubmitSheetTitle: String
    lateinit var quizLeaveConfirmTitle: String
    lateinit var quizLeaveConfirmMessage: String
    lateinit var quizLeaveConfirmAction: String
    lateinit var quizTimeRemainingLabel: String
    lateinit var quizMultipleAnswersHint: String
    lateinit var quizAnsweredQuestionsLabel: String
    lateinit var quizIncompleteWarning: String
    lateinit var quizSubmittingLabel: String
    lateinit var quizFinishAction: String
    lateinit var quizScoreFormat: (String, String) -> String
    lateinit var quizAnswerCorrect: String
    lateinit var quizAnswerIncorrect: String
    lateinit var quizPointsFormat: (String, Double) -> String
    lateinit var quizResultDefaultTitle: String
    // Notifications overlay
    lateinit var notificationsTitle: String
    lateinit var notificationsMarkAllReadAction: String
    lateinit var notificationsEmptyTitle: String
    lateinit var notificationsEmptySubtitle: String
    lateinit var notificationsLoadingMoreLabel: String
    lateinit var notificationsLoadMoreAction: String
    // Assistant — dashboard
    lateinit var assistantOccupancyLabel: String
    lateinit var assistantActiveSessionsLabel: String
    lateinit var assistantTopSubjectsHeader: String
    lateinit var assistantQuickActionCreateQr: String
    lateinit var assistantQuickActionTodos: String
    lateinit var assistantQuickActionOfficeHours: String
    lateinit var assistantLiveSessionsEmptyTitle: String
    lateinit var assistantLiveSessionsEmptySubtitle: String
    lateinit var assistantSessionNumberFormat: (Int) -> String
    lateinit var assistantLiveSessionsCountFormat: (Int) -> String
    lateinit var assistantLiveSessionsHint: String
    lateinit var assistantStartSessionTitle: String
    lateinit var assistantStartSessionSubtitle: String
    lateinit var assistantStatsLockedTitle: String
    lateinit var assistantStatsLockedSubtitle: String
    lateinit var assistantStatsEmptyTitle: String
    lateinit var assistantStatsEmptySubtitle: String
    lateinit var attendancePresentPluralLabel: String
    lateinit var attendanceAbsentPluralLabel: String
    lateinit var attendanceMaxLabel: String
    lateinit var assistantStudentsLabel: String
    lateinit var assistantSessionsLabel: String
    lateinit var assistantAttendancesLabel: String
    // Assistant — search overlay
    lateinit var assistantSearchPlaceholder: String
    lateinit var assistantSearchPrompt: String
    lateinit var assistantSearchEmptySubtitle: String
    // Assistant — create/display QR
    lateinit var assistantScanHint: String
    lateinit var assistantRotateAction: String
    lateinit var assistantCloseSessionAction: String
    lateinit var assistantSubjectPlaceholder: String
    lateinit var assistantSessionTypePlaceholder: String
    lateinit var assistantSessionNumberLabel: String
    lateinit var assistantGenerateAction: String
    lateinit var assistantGeneratingLabel: String
    lateinit var assistantCloseSessionConfirmTitle: String
    lateinit var assistantCloseSessionConfirmMessage: String
    lateinit var assistantDefaultSessionTitle: String
    lateinit var assistantQrCodeDefaultTitle: String
    lateinit var assistantQrExpiredHint: String
    lateinit var assistantQrExpiresInFormat: (String) -> String
    lateinit var assistantQrContentDescription: String
    // Assistant — subject attendance screen
    lateinit var assistantGenerateQrDescription: String
    lateinit var assistantNoSessionsTitle: String
    lateinit var assistantNoSessionsSubtitle: String
    lateinit var assistantTabActive: String
    lateinit var assistantTabClosed: String
    lateinit var assistantSearchSessionsPlaceholder: String
    lateinit var assistantNoClosedSessionsTitle: String
    lateinit var assistantSessionsWillAppearHint: String
    lateinit var assistantNoResultsSessionSubtitle: String
    lateinit var assistantAttendanceAction: String
    lateinit var assistantNewQrAction: String
    lateinit var assistantStatusActive: String
    lateinit var assistantStatusClosed: String
    // Assistant — manual attendance sheet
    lateinit var assistantManualAttendanceTitle: String
    lateinit var assistantPresentCountFormat: (Int, Int) -> String
    lateinit var assistantMarkAllPresentAction: String
    lateinit var assistantSearchStudentPlaceholder: String
    lateinit var assistantNoStudentsTitle: String
    lateinit var assistantNoStudentsSubtitle: String
    lateinit var assistantNoResultsStudentSubtitle: String
    lateinit var assistantRemoveAttendanceTitle: String
    lateinit var assistantRemoveAttendanceMessageFormat: (String) -> String
    lateinit var assistantRemoveAction: String
    // Assistant — attendance picker
    lateinit var assistantNoActiveSubjectsTitle: String
    lateinit var assistantNoActiveSubjectsSubtitle: String
    lateinit var assistantNoResultsSubjectFormat: (String) -> String
    // Assistant — analytics
    lateinit var assistantAnalyticsSubtitle: String
    lateinit var assistantNoDataTitle: String
    lateinit var assistantNoDataSubtitle: String
    lateinit var assistantPerSessionHeader: String
    lateinit var assistantPresentCountLabelFormat: (Int) -> String
    lateinit var assistantAbsentCountLabelFormat: (Int) -> String
    // Assistant — todos
    lateinit var assistantTodosTitle: String
    lateinit var assistantTodosSubtitle: String
    lateinit var assistantNewTodoDescription: String
    lateinit var assistantTabInProgress: String
    lateinit var assistantTabDone: String
    lateinit var assistantNoActiveTodosTitle: String
    lateinit var assistantNoActiveTodosSubtitle: String
    lateinit var assistantNoDoneTodosTitle: String
    lateinit var assistantNoDoneTodosSubtitle: String
    lateinit var assistantTodoDoneDescription: String
    lateinit var assistantEditTodoDescription: String
    lateinit var assistantDeleteTodoDescription: String
    lateinit var assistantEditTodoTitle: String
    lateinit var assistantNewTodoTitle: String
    lateinit var assistantTodoContentLabel: String
    // Assistant — forms list
    lateinit var assistantFormsTitle: String
    lateinit var assistantFormsSubtitle: String
    lateinit var assistantNewFormTitle: String
    lateinit var assistantNoActiveFormsTitle: String
    lateinit var assistantNoActiveFormsSubtitle: String
    lateinit var assistantNoClosedFormsTitle: String
    lateinit var assistantNoClosedFormsSubtitle: String
    lateinit var assistantDeleteFormConfirmTitle: String
    lateinit var assistantDeleteFormConfirmMessage: String
    lateinit var assistantFormResponsesCountFormat: (Int) -> String
    // Assistant — form detail
    lateinit var assistantFormsLockedTitle: String
    lateinit var assistantFormsLockedSubtitle: String
    lateinit var assistantFormTabResponses: String
    lateinit var assistantFormTabStats: String
    lateinit var assistantFormNoResponsesTitle: String
    lateinit var assistantFormNoResponsesSubtitle: String
    lateinit var assistantFormNoStatsSubtitle: String
    lateinit var assistantFormResponseNumberFormat: (Int) -> String
    // Assistant — form builder
    lateinit var assistantFormEditTitle: String
    lateinit var assistantFormNameLabel: String
    lateinit var assistantFormDescriptionLabel: String
    lateinit var assistantSubjectOptionalPlaceholder: String
    lateinit var assistantFormOpenFromPlaceholder: String
    lateinit var assistantFormCloseAtPlaceholder: String
    lateinit var assistantFormQuestionsHeader: String
    lateinit var assistantFormAddQuestionAction: String
    lateinit var assistantFormQuestionLabel: String
    lateinit var assistantFormRemoveQuestionDescription: String
    lateinit var assistantFormQuestionTextLabel: String
    lateinit var assistantFormQuestionTypePlaceholder: String
    lateinit var assistantFormRequiredLabel: String
    lateinit var assistantFormOptionsHeader: String
    lateinit var assistantFormOptionNumberFormat: (Int) -> String
    lateinit var assistantFormRemoveOptionDescription: String
    lateinit var assistantFormAddOptionAction: String
    lateinit var assistantFormTypeText: String
    lateinit var assistantFormTypeTextarea: String
    lateinit var assistantFormTypeNumber: String
    lateinit var assistantFormTypeSelect: String
    lateinit var assistantFormTitleRequiredError: String
    lateinit var assistantFormQuestionTextRequiredError: String
    lateinit var assistantFormSelectNeedsOptionError: String
    // Assistant — office hours
    lateinit var assistantOfficeHoursTitle: String
    lateinit var assistantOfficeHoursSubtitle: String
    lateinit var assistantNewSlotTitle: String
    lateinit var assistantEditSlotTitle: String
    lateinit var assistantNoSlotsTitle: String
    lateinit var assistantNoSlotsSubtitle: String
    lateinit var assistantDeleteSlotConfirmTitle: String
    lateinit var assistantDeleteSlotConfirmMessage: String
    lateinit var assistantSlotNoSubjectLabel: String
    lateinit var assistantSlotBookedCountFormat: (Int, Int) -> String
    lateinit var assistantSlotPickStartPlaceholder: String
    lateinit var assistantSlotPickEndPlaceholder: String
    lateinit var assistantSlotLocationLabel: String
    lateinit var assistantSlotMaxBookingsLabel: String
    lateinit var assistantSlotNotesLabel: String
    lateinit var assistantBookingsSheetTitle: String
    lateinit var assistantNoBookingsTitle: String
    lateinit var assistantNoBookingsSubtitle: String
    lateinit var assistantBookingStudentFallbackFormat: (Int) -> String
    // Assistant — subjects list
    lateinit var assistantSubjectsTabActive: String
    lateinit var assistantSubjectsTabArchived: String
    lateinit var assistantNoArchivedSubjectsTitle: String
    lateinit var assistantNoArchivedSubjectsSubtitle: String
    lateinit var assistantNoSubjectsYetSubtitle: String
    lateinit var assistantSubjectStatusArchived: String
    // Assistant — subject detail
    lateinit var assistantActivateAction: String
    lateinit var assistantArchiveAction: String
    lateinit var assistantChartsHeader: String
    lateinit var assistantViewsHeader: String
    lateinit var assistantViewStudentsSubtitle: String
    lateinit var assistantViewAttendanceTitle: String
    lateinit var assistantViewAttendanceSubtitle: String
    lateinit var assistantViewAnalyticsTitle: String
    lateinit var assistantViewAnalyticsSubtitle: String
    lateinit var assistantViewDocumentsSubtitle: String
    lateinit var assistantArchiveConfirmTitle: String
    lateinit var assistantArchiveConfirmMessage: String
    lateinit var assistantEditSubjectTitle: String
    lateinit var assistantSubjectNameLabel: String
    lateinit var assistantSubjectCodeLabel: String
    lateinit var assistantSubjectYearLabel: String
    lateinit var assistantAbsenceThresholdLabel: String
    // Assistant — roster (students screen)
    lateinit var assistantStudentsTabEnrolled: String
    lateinit var assistantStudentsTabAvailable: String
    lateinit var assistantSearchEnrolledPlaceholder: String
    lateinit var assistantNoEnrolledTitle: String
    lateinit var assistantNoEnrolledSubtitle: String
    lateinit var assistantNoResultsEnrolledSubtitle: String
    lateinit var assistantSearchAvailablePlaceholder: String
    lateinit var assistantNoAvailableTitle: String
    lateinit var assistantNoAvailableSubtitle: String
    lateinit var assistantUnenrollConfirmTitle: String
    lateinit var assistantUnenrollConfirmMessageFormat: (String) -> String
    lateinit var assistantUnenrollAction: String
    lateinit var assistantAllYearsChip: String
    lateinit var assistantStudentScoresDescription: String
    lateinit var assistantStudentIndexLabel: String
    lateinit var assistantAddStudentsTitle: String
    lateinit var assistantSearchNameIndexPlaceholder: String
    lateinit var assistantTypeToSearchHint: String
    lateinit var assistantSelectStudentsAction: String
    lateinit var assistantEnrollCountFormat: (Int) -> String
    lateinit var assistantEnrollingLabel: String
    lateinit var assistantSelectedDescription: String
    // Assistant — student scores overlay
    lateinit var assistantStudentScoresTitle: String
    lateinit var assistantNoScoresTitle: String
    lateinit var assistantNoScoresSubtitle: String
    lateinit var assistantSheetLockedLabel: String
    lateinit var assistantMaxPointsFormat: (String) -> String
    lateinit var assistantSaveScoresAction: String
    // Assistant — documents overlay
    lateinit var assistantDocumentsTitle: String
    lateinit var assistantNoDocumentsTitle: String
    lateinit var assistantNoDocumentsSubtitle: String
    lateinit var assistantMyDocumentsHeader: String
    lateinit var assistantSharedWithMeHeader: String
    lateinit var assistantRenameFolderTitle: String
    lateinit var assistantRenameDocumentTitle: String
    lateinit var assistantFolderNameLabel: String
    lateinit var assistantDocumentNameLabel: String
    lateinit var assistantDeleteFolderTitle: String
    lateinit var assistantDeleteDocumentTitle: String
    lateinit var assistantDeleteFolderMessageFormat: (String) -> String
    lateinit var assistantDeleteDocumentMessageFormat: (String) -> String
    lateinit var assistantFolderFallbackName: String
    lateinit var assistantDocumentFallbackName: String
    lateinit var assistantCollapseDescription: String
    lateinit var assistantExpandDescription: String
    lateinit var assistantRenameDescription: String

    // core/Outcome.kt — API error mapping (non-composable, via CurrentStrings)
    lateinit var errorSessionExpired: String
    lateinit var errorNoConnection: String
    lateinit var errorUnexpectedGeneric: String
    lateinit var errorInvalidCredentials: String
    lateinit var errorUserNotFound: String
    lateinit var errorInvalidOrExpiredCode: String
    lateinit var errorInvalidTotpCode: String
    lateinit var errorSetupSessionExpired: String
    lateinit var errorEmailAlreadyInUse: String
    lateinit var errorIndexAlreadyRegistered: String
    lateinit var errorEmailDomainRestricted: String
    lateinit var errorPasswordTooShort: String
    lateinit var errorIndexRangeInvalid: String
    lateinit var errorGroupRangeInvalid: String
    lateinit var errorEnrollmentYearInvalid: String
    lateinit var errorProgramNotFound: String
    lateinit var errorInvalidPassword: String
    lateinit var errorInvalidToken: String
    lateinit var errorAccessDenied: String
    lateinit var errorNotFoundGeneric: String
    lateinit var errorServerGeneric: String
    lateinit var errorRequestFailedFormat: (Int) -> String

    // ui/gating/FeatureLabels.kt — plan/feature display names
    lateinit var featureQrAttendance: String
    lateinit var featureScoreSheets: String
    lateinit var featurePdfExport: String
    lateinit var featureTwoFa: String
    lateinit var featureMaterials: String
    lateinit var featurePosts: String
    lateinit var featureNotifications: String
    lateinit var featureAnalytics: String
    lateinit var featureQuizzes: String
    lateinit var featurePracticalActivities: String
    lateinit var featureForms: String
    lateinit var featureCsvExport: String
    lateinit var featureDocuments: String
    lateinit var featureAbsenceReports: String
    lateinit var featureAdminPanel: String
    lateinit var featureSso: String
    lateinit var featureSla: String
    lateinit var featureGeneric: String

    // ui/assistant/settings/AssistantProfileOverlay.kt
    lateinit var assistantProfileSavedToast: String
    lateinit var assistantProfileNameSubtitle: String

    // ui/assistant/subjects/AssistantStudentsScreen.kt
    lateinit var studentDetailSheetTitle: String

    // ui/assistant/subjects/AssistantSubjectDetailScreen.kt
    lateinit var assistantSubjectDetailsHeader: String
    lateinit var subjectFallbackLabel: String

    // ui/subjects/SubjectDetailViewModel.kt
    lateinit var errorSavingFile: String
    lateinit var errorNoAppToOpenSaved: String
    lateinit var errorNoAppToOpenAttachment: String
    lateinit var officeHoursBookingCancelledToast: String
    lateinit var officeHoursBookingSuccessToast: String
    lateinit var monthsFull: List<String>
    lateinit var noDateLabel: String

    // ui/assistant/subjects/AssistantSubjectsScreen.kt
    lateinit var assistantNoSubjectsEmptyTitle: String

    // ui/auth/RegisterViewModel.kt
    lateinit var registerChooseUniversityError: String
    lateinit var registerChooseFacultyError: String
    lateinit var registerChooseProgramError: String
    lateinit var registerEnterIndexError: String
    lateinit var registerChooseEnrollmentYearError: String
    lateinit var registerEnterNameError: String
    lateinit var registerEmailNotGeneratedStepError: String
    lateinit var registerEmailNotGeneratedError: String
    lateinit var registerPasswordLengthErrorMessage: String
    lateinit var registerPasswordMismatchError: String

    // ui/assistant/settings/LicenseCard.kt
    lateinit var sectionLicense: String
    lateinit var licensePlanFormat: (String) -> String
    lateinit var licenseDetailsLabel: String
    lateinit var licenseTrialBadge: String
    lateinit var licenseValidUntilFormat: (String) -> String
    lateinit var licenseGraceUntilFormat: (String) -> String
    lateinit var licenseIncludedLabel: String
    lateinit var licenseStatusActive: String
    lateinit var licenseStatusExpired: String
    lateinit var licenseStatusRevoked: String
    lateinit var licenseStatusDeactivated: String
    lateinit var licenseUnusedLabel: String
    lateinit var licenseNoneLabel: String

    // ui/settings/SecurityViewModel.kt
    lateinit var security2faEnabledToast: String
    lateinit var security2faDisabledToast: String
    lateinit var securityTotpActivatedToast: String
    lateinit var securityEnter6DigitCodeError: String
    lateinit var securityEnterPasswordConfirmError: String

    // ui/navigation/Destinations.kt
    lateinit var navHomeTab: String
    lateinit var navSubjectsTab: String
    lateinit var assistantDashboardTab: String

    // ui/auth/PasswordViewModel.kt
    lateinit var passwordEnterCurrentError: String
    lateinit var passwordNewLengthErrorMessage: String

    // ui/assistant/subjects/AssistantSubjectDetailViewModel.kt
    lateinit var assistantDocumentRenamedToast: String
    lateinit var assistantDocumentDeletedToast: String
    lateinit var assistantFolderRenamedToast: String
    lateinit var assistantFolderDeletedToast: String
    lateinit var assistantSubjectSavedToast: String
    lateinit var assistantSubjectArchivedToast: String
    lateinit var assistantSubjectActivatedToast: String
    lateinit var assistantStudentUnenrolledToast: String
    lateinit var assistantEnrolledCountToast: (Int) -> String


    // data/repository/AuthRepository.kt
    lateinit var authUnauthorizedMessage: String
    lateinit var authNoLoginTokenError: String
    lateinit var authRoleNotSupportedError: String

    // data/model/AssistantSessionModels.kt — SESSION_TYPES display labels. The
    // stored/sent value (SESSION_TYPES, matches the backend SessionType contract)
    // stays the fixed Serbian key; only the label shown in the dropdown is
    // localized via sessionTypeLabel(key).
    lateinit var sessionTypeLecture: String
    lateinit var sessionTypeComputerLab: String
    lateinit var sessionTypeTutorial: String
    lateinit var sessionTypeLab: String
    lateinit var sessionTypeConsultations: String

    /** Localized display label for a [rs.tapizlabs.lms.data.model.SESSION_TYPES] key; falls back to the key itself. */
    fun sessionTypeLabel(key: String): String = when (key) {
        "Predavanja" -> sessionTypeLecture
        "Računarske vežbe" -> sessionTypeComputerLab
        "Auditorne vežbe" -> sessionTypeTutorial
        "Laboratorijske vežbe" -> sessionTypeLab
        "Konsultacije" -> sessionTypeConsultations
        else -> key
    }

    // ui/profile/ProfileViewModel.kt
    lateinit var profileNameRequiredError: String
    lateinit var profileUpdatedToast: String

    // ui/attendance/ScanViewModel.kt
    lateinit var attendanceRecordedToast: String
    lateinit var scanLoginApprovedToast: String

    // core/DateFormat.kt
    lateinit var dateToday: String
    lateinit var dateYesterday: String
    lateinit var dateTomorrow: String
    lateinit var dateDaysAgoFormat: (Long) -> String
    lateinit var dateInDaysFormat: (Long) -> String

    // ui/subjects/SubjectAttendanceComponents.kt
    lateinit var subjectAttendanceRecordedLabel: String

    // ui/RootViewModel.kt
    lateinit var userFallbackName: String


    // ui/components/StateViews.kt
    lateinit var stateNoInternetConnection: String

    // ui/components/SessionLoadingScreen.kt
    lateinit var sessionLoadingEyebrow: String
    lateinit var sessionLoadingTitle: String

    // ui/auth/ChangePasswordScreen.kt / AuthViewModel.kt
    lateinit var authEnterEmailPasswordError: String

    // ui/assistant/subjects/AssistantStudentsViewModel.kt
    lateinit var assistantScoresSavedToast: String

    // ui/assistant/attendance/AssistantAttendanceViewModel.kt
    lateinit var assistantAllMarkedPresentToast: String
    lateinit var assistantQrGeneratedToast: String
    lateinit var assistantQrRotatedToast: String
    lateinit var assistantSessionDeactivatedToast: String

    // ui/assistant/subjects/AssistantStudentsViewModel.kt (enroll toast; unenroll reuses assistantStudentUnenrolledToast)
    lateinit var assistantStudentEnrolledToast: String

    // ui/assistant/subjects/AssistantSubjectsViewModel.kt — dashboard quick-create QR
    lateinit var assistantQrCreatedToast: String
    lateinit var assistantQrRotatedShortToast: String
    lateinit var assistantSessionClosedToast: String

    // ui/assistant/forms/AssistantFormsViewModel.kt
    lateinit var assistantFormEditedToast: String
    lateinit var assistantFormCreatedToast: String
    lateinit var assistantFormDeletedToast: String

    // ui/assistant/officehours/AssistantOfficeHoursViewModel.kt
    lateinit var assistantSlotEditedToast: String
    lateinit var assistantSlotCreatedToast: String
    lateinit var assistantSlotDeletedToast: String

    // ui/assistant/todos/AssistantTodosViewModel.kt
    lateinit var assistantTodoAddedToast: String
    lateinit var assistantTodoEditedToast: String
    lateinit var assistantTodoDeletedToast: String

    // ui/subjects/SubjectDetailControls.kt (SubjectTab labels reuse existing subjectTab* keys)

    // ui/gating/FeatureLabels.kt — PlanMarketing "what's included" bullet lists
    lateinit var planFeaturesStarter: List<String>
    lateinit var planFeaturesPro: List<String>
    lateinit var planFeaturesInstitution: List<String>
}

/**
 * Reveal the in-app language picker once [EnStrings] is fully translated.
 * Until then the mechanism is wired but the UI stays hidden (ships Serbian).
 */
const val LANGUAGE_SELECTION_ENABLED = true

val SrStrings = Strings().apply {
    settingsTitle = "Podešavanja"
    sectionAppearance = "Izgled"
    themeAuto = "Auto"
    themeLight = "Svetla"
    themeDark = "Tamna"
    sectionLanguage = "Jezik"
    languageSerbian = "Srpski"
    languageEnglish = "Engleski"
    sectionAccount = "Nalog"
    scanQrLoginTitle = "Skeniraj QR kod za prijavu"
    scanQrLoginSubtitle = "Prijavi se na drugi uređaj"
    sectionMore = "Više"
    aboutAppTitle = "O aplikaciji"
    aboutAppSubtitle = "Verzija, informacije i šta je novo"
    actionCancel = "Otkaži"
    actionSave = "Sačuvaj"
    actionRetry = "Pokušaj ponovo"
    actionClose = "Zatvori"
    actionOk = "U redu"
    actionEdit = "Izmeni"
    actionDelete = "Obriši"
    timePickerTitle = "Izaberi vreme"
    subjectsTabEnrolled = "Upisano"
    subjectsTabAvailable = "Dostupno"
    subjectsEmptyEnrolledTitle = "Nema upisanih predmeta"
    subjectsEmptyEnrolledSubtitle = "Predmeti će se pojaviti čim te asistent upiše."
    subjectsEmptyAvailableTitle = "Nema dostupnih predmeta"
    subjectsEmptyAvailableSubtitle = "Trenutno nema predmeta otvorenih za samostalni upis."
    subjectsEnrollConfirmTitle = "Upiši se na predmet"
    subjectsEnrollConfirmMessage = { name -> "Da li želiš da se upišeš na „$name“?" }
    subjectsEnrollConfirmAction = "Upiši se"
    subjectStatusActive = "Aktivan"
    subjectStatusInactive = "Neaktivan"
    subjectsEnrollAction = "Upiši se"
    terminAttendedLabel = "Prisutan"
    terminRecordedPrefix = "Evidentiran"
    attendancePresent = "Prisutan"
    attendanceAbsent = "Izostao"
    attendanceTotal = "Ukupno"
    terminNumberLabel = { n -> "Termin $n" }
    terminSearchPlaceholder = "Pretraži termine…"
    terminClearFilters = "Poništi"
    terminEmptyTitle = "Nema termina"
    terminEmptySubtitle = "Za ovaj predmet još nema evidentiranih termina."
    terminEmptyFiltered = "Nema termina za izabrani filter."
    searchClearDescription = "Obriši"
    subjectTabTermini = "Termini"
    subjectTabPosts = "Objave"
    subjectTabMaterials = "Materijali"
    subjectTabQuizzes = "Kvizovi"
    subjectTabForms = "Forme"
    subjectTabOfficeHours = "Konsultacije"
    subjectsEmptyPostsTitle = "Nema objava"
    subjectsEmptyPostsSubtitle = "Asistent još nije objavio nijednu objavu za ovaj predmet."
    materialsLockedTitle = "Materijali nisu u tvom planu"
    materialsLockedSubtitle = "Nadogradnja se obavlja na tapiz.site."
    subjectsEmptyMaterialsTitle = "Još uvek nema materijala"
    subjectsEmptyMaterialsSubtitle = "Asistent još nije objavio materijale za ovaj predmet."
    quizzesLockedTitle = "Kvizovi nisu u tvom planu"
    quizzesLockedSubtitle = "Nadogradnja se obavlja na tapiz.site."
    subjectsEmptyQuizzesTitle = "Nema kvizova"
    subjectsEmptyQuizzesSubtitle = "Za ovaj predmet trenutno nema kvizova."
    subjectsEmptyFormsTitle = "Nema formi"
    subjectsEmptyFormsSubtitle = "Za ovaj predmet trenutno nema otvorenih formi."
    subjectsEmptyOfficeHoursTitle = "Nema konsultacija"
    subjectsEmptyOfficeHoursSubtitle = "Trenutno nema otvorenih termina za konsultacije."
    quizStartSheetTitle = "Pokreni kviz"
    quizQuestionCountLabel = "Broj pitanja"
    quizTimeLimitLabel = "Vremenski limit"
    quizMinutesFormat = { m -> "$m min" }
    quizMaxAttemptsLabel = "Dozvoljeni pokušaji"
    quizStartWarning = "Nakon pokretanja kviz odmah počinje. Uveri se da si spreman/na pre nego što nastaviš."
    quizStartAction = "Pokreni"
    formDefaultTitle = "Forma"
    quizOpenStatus = "Otvoren"
    quizClosedStatus = "Zatvoren"
    officeHoursSlotDefault = "Termin"
    officeHoursSeatsFormat = { booked, max -> "$booked/$max mesta" }
    officeHoursCancelAction = "Otkaži"
    officeHoursFullStatus = "Popunjeno"
    officeHoursBookAction = "Prijavi se"
    formOpenUntilFormat = { date -> "Otvoreno do $date" }
    formRespondedBadge = "Popunjeno"
    formNumberQuestionFormat = { n, label -> "$n. $label" }
    formAnswerNumberLabel = "Unesi broj"
    formAnswerTextLabel = "Tvoj odgovor"
    formSubmitAction = "Pošalji"
    formSubmittingLabel = "Slanje…"
    formNoAnswer = "Bez odgovora"
    formSubmittedThanks = "Hvala — tvoj odgovor je sačuvan."
    postDefaultTitle = "Objava"
    attachmentDefaultName = "Prilog"
    attachmentOpenDescription = "Otvori"
    attachmentDownloadDescription = "Preuzmi"
    quizQuestionsCountFormat = { n -> "$n pitanja" }
    securityTitle = "Bezbednost"
    securityTab2fa = "2FA"
    securityTabAccount = "Nalog"
    securityEmail2faOn = "Uključena"
    securityEmail2faOff = "Isključena"
    securityEmail2faMethodFormat = { method -> " ($method)" }
    securityEmail2faDescription = "Email kod uz lozinku pri prijavi."
    securityTotpTitle = "Authenticator app (TOTP)"
    securityTotpSetupInstructions = "Unesi ovaj ključ u svoju authenticator aplikaciju, pa potvrdi kodom:"
    securityTotpCodeLabel = "6-cifreni kod"
    securityTotpConfirmAction = "Potvrdi"
    securityTotpCheckingLabel = "Provera…"
    securityTotpDescription = "Sigurnije od email koda — kodovi se generišu u aplikaciji."
    securityTotpSetupAction = "Podesi authenticator"
    securityTotpLoadingLabel = "Učitavanje…"
    securityRecoveryCodesTitle = "Rezervni kodovi"
    securityRecoveryCodesDescription = "Sačuvaj ih na sigurno — svaki radi jednom ako izgubiš pristup."
    securityDeactivateTitle = "Deaktivacija naloga"
    securityDeactivateConfirmDescription = "Potvrdi lozinkom. Nakon deaktivacije bićeš odjavljen."
    securityPasswordLabel = "Lozinka"
    securityDeactivateAction = "Deaktiviraj"
    securityDeactivateSendingLabel = "Slanje…"
    securityDeactivateSectionTitle = "Deaktiviraj nalog"
    securityDeactivateSectionDescription = "Tvoji podaci se zadržavaju, ali se ne možeš prijaviti dok ga fakultet ponovo ne aktivira."
    securityMethodAuthenticator = "authenticator"
    securityCopiedToast = "Kopirano"
    securityCopyDescription = "Kopiraj"
    navBackDescription = "Nazad"
    aboutTopBarTitle = "O aplikaciji"
    aboutAppName = "Tapiz LMS"
    aboutAppDescription = "Aplikacija Tapiz LMS ekosistema za studente i asistente — raspored, prisustvo, materijali, bodovi i upravljanje predmetima na jednom mestu."
    aboutCopyrightFormat = { year -> "© $year Tapiz Labs. Sva prava zadržana." }
    aboutVersionLabel = "Verzija"
    aboutEnvironmentLabel = "Okruženje"
    aboutEnvironmentProduction = "Production"
    aboutEnvironmentDevelopment = "Development"
    aboutPlatformLabel = "Platforma"
    aboutPlatformValue = "Android (Kotlin + Compose)"
    aboutAuthorLabel = "Autor"
    aboutAuthorValue = "Tapiz Labs"
    gatingLockedDescription = "Zaključano"
    gatingPlanLabel = "Plan"
    gatingUpsellTitle = "Nadogradnja"
    gatingUpsellDescription = "Ova funkcionalnost je dostupna na višem planu. Nadogradnja se obavlja na tapiz.site — kada se plan aktivira, otključaće se i ovde."
    loginSubtitle = "Tvoj studentski prostor, na jednom mestu."
    loginWelcomeBackTitle = "Dobro došao nazad"
    loginWelcomeBackSubtitle = "Unesi svoj fakultetski email da nastaviš."
    emailLabel = "Email"
    actionNext = "Dalje"
    registerPromptAction = "Nemaš nalog? Registruj se"
    loginEnterPasswordTitle = "Unesi lozinku"
    passwordLabel = "Lozinka"
    actionLogin = "Prijavi se"
    loginInProgressLabel = "Prijavljivanje…"
    actionBack = "Nazad"
    forgotPasswordAction = "Zaboravljena lozinka?"
    loginOneMoreStepTitle = "Još samo jedan korak"
    loginTwoFactorSubtitle = "Unesi 6-cifreni kod za potvrdu identiteta."
    twoFactorCodeLabel = "Kod"
    actionConfirm = "Potvrdi"
    checkingLabel = "Provera…"
    loginEnterEmailError = "Unesi email."
    registerStepInstitutionLabel = "Institucija"
    registerStepInstitutionDesc = "Univerzitet, fakultet i smer"
    registerStepStudiesLabel = "Studije"
    registerStepStudiesDesc = "Indeks i godina upisa"
    registerStepPersonalLabel = "Lični podaci"
    registerStepPersonalDesc = "Ime i kontakt"
    registerStepPasswordLabel = "Lozinka"
    registerStepPasswordDesc = "Pristup nalogu"
    registerTitle = "Napravi nalog"
    registerSubtitle = "Par koraka do tvog studentskog prostora."
    actionCreateAccount = "Kreiraj nalog"
    registerCreatingLabel = "Kreiranje…"
    registerPendingApprovalNote = "Nakon registracije, fakultet potvrđuje nalog pre prve prijave."
    backToLoginAction = "Nazad na prijavu"
    universityLabel = "Univerzitet"
    universityPlaceholder = "Izaberi univerzitet"
    facultyLabel = "Fakultet"
    facultyPlaceholder = "Izaberi fakultet"
    loadingLabel = "Učitavanje…"
    studyProgramLabel = "Smer"
    studyProgramPlaceholder = "Izaberi smer"
    indexNumberLabel = "Broj indeksa"
    indexNumberPlaceholder = "npr. 55"
    enrollmentYearLabel = "Godina upisa"
    enrollmentYearPlaceholder = "Godina"
    groupOptionalLabel = "Grupa (opciono)"
    groupPlaceholder = "npr. 1"
    firstNameLabel = "Ime"
    firstNamePlaceholder = "Ime"
    lastNameLabel = "Prezime"
    lastNamePlaceholder = "Prezime"
    emailGeneratedLabel = "Email (generisan, možeš izmeniti)"
    confirmPasswordLabel = "Potvrdi lozinku"
    passwordMinCharsPlaceholder = "Lozinka (min 8)"
    repeatPasswordPlaceholder = "Ponovi lozinku"
    changePasswordTitle = "Promena lozinke"
    changePasswordDescription = "Unesi trenutnu i novu lozinku (min. 8 karaktera)."
    currentPasswordLabel = "Trenutna lozinka"
    newPasswordLabel = "Nova lozinka"
    confirmNewPasswordLabel = "Potvrdi novu lozinku"
    actionSavePassword = "Sačuvaj lozinku"
    savingLabel = "Čuvanje…"
    changePasswordSuccessTitle = "Lozinka promenjena"
    changePasswordSuccessMessage = "Tvoja lozinka je uspešno ažurirana."
    resetPasswordTitle = "Reset lozinke"
    resetPasswordSentMessage = "Ako nalog sa tim email-om postoji, poslali smo link za reset lozinke. " +
        "Otvori ga na telefonu ili računaru da postaviš novu lozinku, pa se vrati i prijavi."
    resetPasswordInstructions = "Unesi email svog naloga. Poslaćemo ti link za reset lozinke na email."
    actionSendLink = "Pošalji link"
    sendingLabel = "Slanje…"
    onboardingChooseLanguageTitle = "Izaberi jezik"
    onboardingLanguageDescription = "Aplikacija je dostupna na srpskom i engleskom. Izbor kasnije možeš promeniti u Postavkama."
    actionContinue = "Dalje"
    actionIAccept = "Prihvatam"
    actionSkip = "Preskoči"
    actionGetStarted = "Započni"
    profileEditTitle = "Izmena podataka"
    profileTitle = "Profil"
    profileLoadErrorFallback = "Greška pri učitavanju profila."
    actionLogout = "Odjavi se"
    profileEditDataTitle = "Izmena podataka"
    profileEditDataSubtitle = "Ime, prezime i ostalo"
    profileChangePasswordSubtitle = "Ažuriraj lozinku naloga"
    profileSecurityTitle = "2FA i nalog"
    profileSecuritySubtitle = "Dvofaktorska zaštita i deaktivacija"
    roleStudent = "Student"
    roleAssistant = "Asistent"
    profileAccountSectionTitle = "Nalog"
    profileGroupLabel = "Grupa"
    actionReset = "Poništi"
    actionSaveChanges = "Sačuvaj promene"
    newsTitle = "Novosti"
    newsEmptyTitle = "Nema novosti"
    newsEmptySubtitle = "Ovde će se pojaviti vesti i obaveštenja Tapiz platforme."
    newsTypeMaintenance = "Održavanje"
    newsTypeInfo = "Info"
    newsTypeGeneric = "Vest"
    navSubjectsTitle = "Predmeti"
    navAttendanceTitle = "Prisustvo"
    navSettingsTitle = "Postavke"
    qrScannerTitle = "QR skener"
    chartAttendanceCaption = "prisustvo"
    chartOccupancyCaption = "popunjenost"
    searchDescription = "Pretraga"
    notificationsDescription = "Obaveštenja"
    destructiveActionAppliesImmediately = "Ova radnja se primenjuje odmah."
    actionWait = "Sačekaj…"
    passwordStrengthWeak = "Slaba"
    passwordStrengthFair = "Solidna"
    passwordStrengthStrong = "Jaka"
    calendarCollapseAction = "Sažmi"
    calendarExpandAction = "Mesec"
    greetingMorning = "DOBRO JUTRO"
    greetingAfternoon = "DOBAR DAN"
    greetingEvening = "DOBRO VEČE"
    greetingNight = "DOBRO DOŠAO"
    homeWeekdayMonday = "ponedeljak"
    homeWeekdayTuesday = "utorak"
    homeWeekdayWednesday = "sreda"
    homeWeekdayThursday = "četvrtak"
    homeWeekdayFriday = "petak"
    homeWeekdaySaturday = "subota"
    homeWeekdaySunday = "nedelja"
    homeRecordedLabel = "Evidentirano"
    homeSubjectsCountLabel = "Predmeta"
    homeAttendedOfTotalFormat = { attended, total -> "Prisutan $attended / $total" }
    homeSectionActivity = "Aktivnosti"
    homeSectionAttendanceBySubject = "Prisustvo po predmetu"
    homeAtRiskCountFormat = { n -> "$n u riziku" }
    homeSectionQuickActions = "Brze prečice"
    homeQuickActionScan = "Skener"
    homeQuickActionMyScores = "Moji poeni"
    homeQuickActionSubjects = "Predmeti"
    homeQuickActionAttendance = "Prisustvo"
    homeSectionSchedule = "Raspored"
    homeNoSessionsForDay = "Nema evidentiranih sesija za ovaj dan."
    monthCalMon = "Pon"
    monthCalTue = "Uto"
    monthCalWed = "Sre"
    monthCalThu = "Čet"
    monthCalFri = "Pet"
    monthCalSat = "Sub"
    monthCalSun = "Ned"
    attendanceTabScan = "Skeniraj"
    attendanceTabOverview = "Pregled"
    attendanceSectionDetails = "Detalji"
    attendanceSectionBySubject = "Pregled po predmetu"
    attendanceNoData = "Nema podataka o prisustvu."
    attendanceRiskCountFormat = { n -> if (n == 1) "1 predmet u riziku" else "$n predmeta u riziku" }
    attendanceRiskWarningBody = "Prisustvo je ispod 50% — pazi na naredne termine."
    attendanceRiskChipLabel = "rizik"
    attendanceScanStepOpen = "Otvori skener"
    attendanceScanStepAim = "Uperi na kod"
    attendanceScanStepRecorded = "Zabeleženo"
    attendanceCheckInTitle = "Check-in QR kodom"
    attendanceCheckInSubtitle = "Skeniraj kod koji asistent prikaže na času\ni tvoje prisustvo se beleži istog trenutka."
    attendanceOpenScannerAction = "Otvori skener"
    attendanceTipShortLivedTitle = "Kod važi kratko"
    attendanceTipShortLivedBody = "Svaki QR ističe za nekoliko sekundi i osvežava se — skeniraj dok je na ekranu."
    attendanceTipOneCheckInTitle = "Jedan check-in po terminu"
    attendanceTipOneCheckInBody = "Dovoljno je da skeniraš jednom, ponovni pokušaji za isti čas se ignorišu."
    attendanceTipLowLightTitle = "Loše svetlo?"
    attendanceTipLowLightBody = "Primakni telefon i drži ga mirno — skener uhvati kod čim je u fokusu."
    attendancePresentCountFormat = { n -> "Prisutan $n" }
    attendanceMissedCountFormat = { n -> "izostao $n" }
    scanCameraPermissionNeededTitle = "Potrebna je dozvola za kameru"
    scanCameraPermissionBody = "Kamera se koristi samo za očitavanje QR koda na času."
    scanAllowCameraAction = "Dozvoli kameru"
    scanAlignQrPrompt = "Postavi QR kod unutar okvira"
    scanProcessingLabel = "Obrađujem…"
    scanApproveLoginTitle = "Prijavi se na drugi uređaj"
    scanApproveLoginBody = "Skenirao si QR kod sa veb prijave. Želiš li da odobriš prijavu na svoj nalog?"
    scanApproveLoginAction = "Odobri prijavu"
    attendancePartiallyUnavailableError = "Neki podaci o prisustvu trenutno nisu dostupni."
    scoresEmptyTitle = "Još nema bodova"
    scoresEmptySubtitle = "Poeni će se pojaviti čim ih asistent unese."
    scoresTitle = "Moji poeni"
    scoresSubtitle = "Bodovi po predmetima i listama"
    scoresLoadErrorFallback = "Nije moguće učitati bodove."
    scoresNoColumnsYet = "Lista još nema kolone."
    searchPlaceholder = "Pretraži predmete i materijale"
    searchPromptEmpty = "Upiši naziv predmeta ili materijala."
    searchNoResultsTitle = "Nema rezultata"
    searchNoResultsSubtitle = "Ništa ne odgovara pretrazi."
    searchResultsSubjectsHeader = "Predmeti"
    searchResultsMaterialsHeader = "Materijali"
    materialDefaultTitle = "Materijal"
    quizDefaultTitle = "Kviz"
    quizAnsweredCountFormat = { answered, total -> "Odgovoreno $answered/$total" }
    quizSubmitAction = "Predaj kviz"
    quizSubmitSheetTitle = "Predaj kviz"
    quizLeaveConfirmTitle = "Izlazak iz kviza"
    quizLeaveConfirmMessage = "Napuštanjem se kviz ne predaje. Izaći?"
    quizLeaveConfirmAction = "Izađi"
    quizTimeRemainingLabel = "Preostalo vreme"
    quizMultipleAnswersHint = "Moguće više tačnih odgovora"
    quizAnsweredQuestionsLabel = "Odgovoreno pitanja"
    quizIncompleteWarning = "Nisi odgovorio/la na sva pitanja. Možeš i dalje predati kviz."
    quizSubmittingLabel = "Predaja…"
    quizFinishAction = "Završi"
    quizScoreFormat = { score, max -> "Osvojeno $score / $max poena" }
    quizAnswerCorrect = "Tačno"
    quizAnswerIncorrect = "Netačno"
    quizPointsFormat = { earned, points -> "$earned / $points poena" }
    quizResultDefaultTitle = "Rezultat"
    notificationsTitle = "Obaveštenja"
    notificationsMarkAllReadAction = "Pročitaj sve"
    notificationsEmptyTitle = "Nema obaveštenja"
    notificationsEmptySubtitle = "Ovde će se pojaviti poruke sa tvojih predmeta."
    notificationsLoadingMoreLabel = "Učitavam…"
    notificationsLoadMoreAction = "Učitaj još"
    assistantOccupancyLabel = "Popunjenost"
    assistantActiveSessionsLabel = "Aktivne sesije"
    assistantTopSubjectsHeader = "Najaktivniji predmeti"
    assistantQuickActionCreateQr = "Kreiraj QR"
    assistantQuickActionTodos = "Zadaci"
    assistantQuickActionOfficeHours = "Konsultacije"
    assistantLiveSessionsEmptyTitle = "Nema aktivnih sesija"
    assistantLiveSessionsEmptySubtitle = "Kreiraj QR da pokreneš sesiju."
    assistantSessionNumberFormat = { n -> "Sesija $n" }
    assistantLiveSessionsCountFormat = { n -> if (n == 1) "1 aktivna sesija" else "$n aktivne sesije" }
    assistantLiveSessionsHint = "QR je trenutno aktivan — otvori prisustvo."
    assistantStartSessionTitle = "Pokreni sesiju"
    assistantStartSessionSubtitle = "Generiši QR kod koji studenti skeniraju za prisustvo."
    assistantStatsLockedTitle = "Statistika prisustva"
    assistantStatsLockedSubtitle = "Analitika nije u tvom planu. Nadogradnja na tapiz.site."
    assistantStatsEmptyTitle = "Još nema statistike"
    assistantStatsEmptySubtitle = "Prikazaće se čim počneš da beležiš prisustvo."
    attendancePresentPluralLabel = "Prisutni"
    attendanceAbsentPluralLabel = "Odsutni"
    attendanceMaxLabel = "Maksimum"
    assistantStudentsLabel = "Studenti"
    assistantSessionsLabel = "Sesije"
    assistantAttendancesLabel = "Prisustva"
    assistantSearchPlaceholder = "Pretraži predmete"
    assistantSearchPrompt = "Upiši naziv predmeta."
    assistantSearchEmptySubtitle = "Nijedan predmet ne odgovara pretrazi."
    assistantScanHint = "Studenti skeniraju ovaj kod da evidentiraju prisustvo."
    assistantRotateAction = "Rotiraj"
    assistantCloseSessionAction = "Zatvori sesiju"
    assistantSubjectPlaceholder = "Predmet"
    assistantSessionTypePlaceholder = "Tip sesije"
    assistantSessionNumberLabel = "Broj sesije"
    assistantGenerateAction = "Generiši"
    assistantGeneratingLabel = "Generisanje…"
    assistantCloseSessionConfirmTitle = "Zatvoriti sesiju?"
    assistantCloseSessionConfirmMessage = "QR kod više neće važiti i studenti ga neće moći skenirati za evidentiranje prisustva."
    assistantDefaultSessionTitle = "Sesija"
    assistantQrCodeDefaultTitle = "QR kod"
    assistantQrExpiredHint = "QR je istekao — rotiraj za novi"
    assistantQrExpiresInFormat = { time -> "Ističe za $time" }
    assistantQrContentDescription = "QR kod za prisustvo"
    assistantGenerateQrDescription = "Generiši QR"
    assistantNoSessionsTitle = "Nema sesija"
    assistantNoSessionsSubtitle = "Generiši QR dugmetom u zaglavlju da pokreneš prvu sesiju."
    assistantTabActive = "Aktivne"
    assistantTabClosed = "Zatvorene"
    assistantSearchSessionsPlaceholder = "Pretraži sesije (tip ili broj)"
    assistantNoClosedSessionsTitle = "Nema zatvorenih sesija"
    assistantSessionsWillAppearHint = "Sesije će se ovde pojaviti."
    assistantNoResultsSessionSubtitle = "Nijedna sesija ne odgovara pretrazi."
    assistantAttendanceAction = "Prisustvo"
    assistantNewQrAction = "Novi QR"
    assistantStatusActive = "Aktivna"
    assistantStatusClosed = "Zatvorena"
    assistantManualAttendanceTitle = "Ručno prisustvo"
    assistantPresentCountFormat = { present, total -> "Prisutno: $present/$total" }
    assistantMarkAllPresentAction = "Svi prisutni"
    assistantSearchStudentPlaceholder = "Pretraži studenta (ime ili indeks)"
    assistantNoStudentsTitle = "Nema upisanih studenata"
    assistantNoStudentsSubtitle = "Upiši studente na predmet da bi vodio prisustvo."
    assistantNoResultsStudentSubtitle = "Nijedan student ne odgovara pretrazi."
    assistantRemoveAttendanceTitle = "Ukloni prisustvo?"
    assistantRemoveAttendanceMessageFormat = { name -> "Evidentirano prisustvo za $name biće uklonjeno iz ove sesije." }
    assistantRemoveAction = "Ukloni"
    assistantNoActiveSubjectsTitle = "Nema aktivnih predmeta"
    assistantNoActiveSubjectsSubtitle = "Prisustvo se vodi po predmetu — dodaj ili aktiviraj predmet."
    assistantNoResultsSubjectFormat = { query -> "Nijedan predmet ne odgovara pretrazi „$query“." }
    assistantAnalyticsSubtitle = "Analitika prisustva"
    assistantNoDataTitle = "Nema podataka"
    assistantNoDataSubtitle = "Analitika će se pojaviti kada bude prisustva."
    assistantPerSessionHeader = "Po sesiji"
    assistantPresentCountLabelFormat = { n -> "Prisutni $n" }
    assistantAbsentCountLabelFormat = { n -> "odsutni $n" }
    assistantTodosTitle = "Zadaci"
    assistantTodosSubtitle = "Tvoja lična lista"
    assistantNewTodoDescription = "Novi zadatak"
    assistantTabInProgress = "U toku"
    assistantTabDone = "Završeno"
    assistantNoActiveTodosTitle = "Nema zadataka u toku"
    assistantNoActiveTodosSubtitle = "Dodaj zadatak dugmetom u zaglavlju."
    assistantNoDoneTodosTitle = "Nema završenih"
    assistantNoDoneTodosSubtitle = "Završeni zadaci se pojavljuju ovde."
    assistantTodoDoneDescription = "Završeno"
    assistantEditTodoDescription = "Izmeni"
    assistantDeleteTodoDescription = "Obriši"
    assistantEditTodoTitle = "Izmeni zadatak"
    assistantNewTodoTitle = "Novi zadatak"
    assistantTodoContentLabel = "Sadržaj zadatka"
    assistantFormsTitle = "Forme"
    assistantFormsSubtitle = "Pregled i statistika"
    assistantNewFormTitle = "Nova forma"
    assistantNoActiveFormsTitle = "Nema aktivnih formi"
    assistantNoActiveFormsSubtitle = "Dodaj formu dugmetom u zaglavlju."
    assistantNoClosedFormsTitle = "Nema zatvorenih formi"
    assistantNoClosedFormsSubtitle = "Zatvorene forme se pojavljuju ovde."
    assistantDeleteFormConfirmTitle = "Obriši formu?"
    assistantDeleteFormConfirmMessage = "Ova radnja se ne može opozvati. Svi prikupljeni odgovori se trajno brišu."
    assistantFormResponsesCountFormat = { n -> "$n odgovora" }
    assistantFormsLockedTitle = "Forme nisu u tvom planu"
    assistantFormsLockedSubtitle = "Nadogradnja se obavlja na tapiz.site."
    assistantFormTabResponses = "Odgovori"
    assistantFormTabStats = "Statistika"
    assistantFormNoResponsesTitle = "Nema odgovora"
    assistantFormNoResponsesSubtitle = "Odgovori će se pojaviti kada studenti popune formu."
    assistantFormNoStatsSubtitle = "Statistika će se pojaviti kada stignu odgovori."
    assistantFormResponseNumberFormat = { n -> "Odgovor #$n" }
    assistantFormEditTitle = "Izmeni formu"
    assistantFormNameLabel = "Naziv forme"
    assistantFormDescriptionLabel = "Opis (opciono)"
    assistantSubjectOptionalPlaceholder = "Predmet (opciono)"
    assistantFormOpenFromPlaceholder = "Otvori od (opciono)"
    assistantFormCloseAtPlaceholder = "Zatvori u (opciono)"
    assistantFormQuestionsHeader = "Pitanja"
    assistantFormAddQuestionAction = "Dodaj pitanje"
    assistantFormQuestionLabel = "Pitanje"
    assistantFormRemoveQuestionDescription = "Ukloni pitanje"
    assistantFormQuestionTextLabel = "Tekst pitanja"
    assistantFormQuestionTypePlaceholder = "Tip pitanja"
    assistantFormRequiredLabel = "Obavezno"
    assistantFormOptionsHeader = "Opcije"
    assistantFormOptionNumberFormat = { n -> "Opcija $n" }
    assistantFormRemoveOptionDescription = "Ukloni opciju"
    assistantFormAddOptionAction = "Dodaj opciju"
    assistantFormTypeText = "Kratak odgovor"
    assistantFormTypeTextarea = "Dugačak odgovor"
    assistantFormTypeNumber = "Broj"
    assistantFormTypeSelect = "Padajući izbor"
    assistantFormTitleRequiredError = "Naziv forme je obavezan."
    assistantFormQuestionTextRequiredError = "Svako pitanje mora imati tekst."
    assistantFormSelectNeedsOptionError = "Pitanja sa izborom moraju imati bar jednu opciju."
    assistantOfficeHoursTitle = "Konsultacije"
    assistantOfficeHoursSubtitle = "Termini i prijave"
    assistantNewSlotTitle = "Novi termin"
    assistantEditSlotTitle = "Izmeni termin"
    assistantNoSlotsTitle = "Nema termina"
    assistantNoSlotsSubtitle = "Zakaži prvi termin konsultacija dugmetom u zaglavlju."
    assistantDeleteSlotConfirmTitle = "Obriši termin?"
    assistantDeleteSlotConfirmMessage = "Ova radnja se ne može opozvati. Studenti koji su prijavljeni gube rezervaciju."
    assistantSlotNoSubjectLabel = "Bez predmeta"
    assistantSlotBookedCountFormat = { booked, max -> "$booked/$max prijavljeno" }
    assistantSlotPickStartPlaceholder = "Izaberi početak"
    assistantSlotPickEndPlaceholder = "Izaberi kraj"
    assistantSlotLocationLabel = "Lokacija"
    assistantSlotMaxBookingsLabel = "Maksimalan broj prijava"
    assistantSlotNotesLabel = "Napomena (opciono)"
    assistantBookingsSheetTitle = "Prijave"
    assistantNoBookingsTitle = "Nema prijava"
    assistantNoBookingsSubtitle = "Niko se još nije prijavio za ovaj termin."
    assistantBookingStudentFallbackFormat = { id -> "Student #$id" }
    assistantSubjectsTabActive = "Aktivni"
    assistantSubjectsTabArchived = "Arhivirani"
    assistantNoArchivedSubjectsTitle = "Nema arhiviranih predmeta"
    assistantNoArchivedSubjectsSubtitle = "Arhivirani predmeti će se ovde pojaviti."
    assistantNoSubjectsYetSubtitle = "Predmeti koje vodiš pojaviće se ovde."
    assistantSubjectStatusArchived = "Arhiviran"
    assistantActivateAction = "Aktiviraj"
    assistantArchiveAction = "Arhiviraj"
    assistantChartsHeader = "Grafici"
    assistantViewsHeader = "Pregledi"
    assistantViewStudentsSubtitle = "Upisani i dostupni studenti"
    assistantViewAttendanceTitle = "Prisustvo i QR"
    assistantViewAttendanceSubtitle = "Sesije, QR i ručni unos"
    assistantViewAnalyticsTitle = "Analitika"
    assistantViewAnalyticsSubtitle = "Grafici prisustva"
    assistantViewDocumentsSubtitle = "Deljeni dokumenti predmeta"
    assistantArchiveConfirmTitle = "Arhiviraj predmet?"
    assistantArchiveConfirmMessage = "Predmet će biti uklonjen iz aktivnih predmeta. Kasnije ga možeš ponovo aktivirati."
    assistantEditSubjectTitle = "Izmeni predmet"
    assistantSubjectNameLabel = "Naziv"
    assistantSubjectCodeLabel = "Šifra"
    assistantSubjectYearLabel = "Akademska godina (npr. 2024/2025)"
    assistantAbsenceThresholdLabel = "Prag izostanaka"
    assistantStudentsTabEnrolled = "Upisani"
    assistantStudentsTabAvailable = "Dostupni"
    assistantSearchEnrolledPlaceholder = "Pretraži upisane (ime ili indeks)"
    assistantNoEnrolledTitle = "Nema upisanih"
    assistantNoEnrolledSubtitle = "Upiši studente sa kartice „Dostupni\"."
    assistantNoResultsEnrolledSubtitle = "Nijedan upisani student ne odgovara pretrazi."
    assistantSearchAvailablePlaceholder = "Pretraži dostupne (ime ili indeks)"
    assistantNoAvailableTitle = "Nema dostupnih"
    assistantNoAvailableSubtitle = "Svi studenti su upisani ili nema rezultata pretrage."
    assistantUnenrollConfirmTitle = "Ispiši studenta?"
    assistantUnenrollConfirmMessageFormat = { name -> "$name će biti ispisan/a sa ovog predmeta." }
    assistantUnenrollAction = "Ispiši"
    assistantAllYearsChip = "Sve godine"
    assistantStudentScoresDescription = "Poeni"
    assistantStudentIndexLabel = "Indeks"
    assistantAddStudentsTitle = "Dodaj studente"
    assistantSearchNameIndexPlaceholder = "Pretraži po imenu ili indeksu"
    assistantTypeToSearchHint = "Počni da kucaš da pronađeš studente."
    assistantSelectStudentsAction = "Izaberi studente"
    assistantEnrollCountFormat = { n -> "Upiši ($n)" }
    assistantEnrollingLabel = "Upisivanje…"
    assistantSelectedDescription = "Izabran"
    assistantStudentScoresTitle = "Izmena poena studenta"
    assistantNoScoresTitle = "Nema poena"
    assistantNoScoresSubtitle = "Ovaj student nije u tabelama poena ovog predmeta."
    assistantSheetLockedLabel = "Tabela je zaključana"
    assistantMaxPointsFormat = { v -> "Maksimalno $v" }
    assistantSaveScoresAction = "Sačuvaj izmene"
    assistantDocumentsTitle = "Dokumenti"
    assistantNoDocumentsTitle = "Nema dokumenata"
    assistantNoDocumentsSubtitle = "Za ovaj predmet još nema deljenih dokumenata."
    assistantMyDocumentsHeader = "Moji dokumenti"
    assistantSharedWithMeHeader = "Deljeno sa mnom"
    assistantRenameFolderTitle = "Preimenuj folder"
    assistantRenameDocumentTitle = "Preimenuj dokument"
    assistantFolderNameLabel = "Naziv foldera"
    assistantDocumentNameLabel = "Naziv dokumenta"
    assistantDeleteFolderTitle = "Obriši folder"
    assistantDeleteDocumentTitle = "Obriši dokument"
    assistantDeleteFolderMessageFormat = { name -> "Folder „$name\" i sav njegov sadržaj biće trajno obrisani. Ova akcija je nepovratna." }
    assistantDeleteDocumentMessageFormat = { name -> "Dokument „$name\" biće trajno obrisan. Ova akcija je nepovratna." }
    assistantFolderFallbackName = "Folder"
    assistantDocumentFallbackName = "Dokument"
    assistantCollapseDescription = "Skupi"
    assistantExpandDescription = "Proširi"
    assistantRenameDescription = "Preimenuj"

    // core/Outcome.kt
    errorSessionExpired = "Sesija je istekla. Prijavi se ponovo."
    errorNoConnection = "Nema veze sa serverom. Proveri internet konekciju."
    errorUnexpectedGeneric = "Došlo je do neočekivane greške. Pokušaj ponovo."
    errorInvalidCredentials = "Pogrešan email ili lozinka."
    errorUserNotFound = "Nalog sa tim podacima ne postoji."
    errorInvalidOrExpiredCode = "Kod je netačan ili je istekao. Zatraži novi i pokušaj ponovo."
    errorInvalidTotpCode = "Kod nije ispravan — proveri da li je vreme na uređaju tačno."
    errorSetupSessionExpired = "Sesija je istekla. Pokreni postupak ponovo."
    errorEmailAlreadyInUse = "Taj email je već u upotrebi."
    errorIndexAlreadyRegistered = "Taj broj indeksa je već registrovan."
    errorEmailDomainRestricted = "Koristi svoj fakultetski email da bi se registrovao."
    errorPasswordTooShort = "Lozinka mora imati najmanje 8 karaktera."
    errorIndexRangeInvalid = "Broj indeksa mora biti između 1 i 300."
    errorGroupRangeInvalid = "Broj grupe mora biti između 1 i 100."
    errorEnrollmentYearInvalid = "Godina upisa je van dozvoljenog opsega."
    errorProgramNotFound = "Izabrani smer nije pronađen ili nije aktivan."
    errorInvalidPassword = "Pogrešna trenutna lozinka."
    errorInvalidToken = "Link nije važeći ili je istekao."
    errorAccessDenied = "Nemaš pristup ovom resursu."
    errorNotFoundGeneric = "Traženi podatak ne postoji."
    errorServerGeneric = "Greška na serveru. Pokušaj ponovo."
    errorRequestFailedFormat = { code -> "Zahtev nije uspeo ($code)." }

    // ui/gating/FeatureLabels.kt
    featureQrAttendance = "QR prisustvo"
    featureScoreSheets = "Tabele poena"
    featurePdfExport = "PDF izvoz"
    featureTwoFa = "Dvofaktorska zaštita"
    featureMaterials = "Materijali"
    featurePosts = "Objave"
    featureNotifications = "Notifikacije"
    featureAnalytics = "Analitika"
    featureQuizzes = "Kvizovi"
    featurePracticalActivities = "Praktične aktivnosti"
    featureForms = "Forme"
    featureCsvExport = "CSV izvoz"
    featureDocuments = "Dokumenti"
    featureAbsenceReports = "Izveštaji o odsustvu"
    featureAdminPanel = "Admin panel"
    featureSso = "SSO prijava"
    featureSla = "SLA podrška"
    featureGeneric = "Sve funkcionalnosti"

    // ui/assistant/settings/AssistantProfileOverlay.kt
    assistantProfileSavedToast = "Podaci sačuvani"
    assistantProfileNameSubtitle = "Ime, prezime i email"

    // ui/assistant/subjects/AssistantStudentsScreen.kt
    studentDetailSheetTitle = "Student"

    // ui/assistant/subjects/AssistantSubjectDetailScreen.kt
    assistantSubjectDetailsHeader = "Detalji"
    subjectFallbackLabel = "Predmet"

    // ui/subjects/SubjectDetailViewModel.kt
    errorSavingFile = "Greška pri čuvanju fajla."
    errorNoAppToOpenSaved = "Sačuvano, ali nema aplikacije za otvaranje."
    errorNoAppToOpenAttachment = "Nema aplikacije za otvaranje priloga."
    officeHoursBookingCancelledToast = "Prijava otkazana"
    officeHoursBookingSuccessToast = "Uspešno prijavljen"
    monthsFull = listOf(
        "januar", "februar", "mart", "april", "maj", "jun",
        "jul", "avgust", "septembar", "oktobar", "novembar", "decembar",
    )
    noDateLabel = "Bez datuma"

    // ui/assistant/subjects/AssistantSubjectsScreen.kt
    assistantNoSubjectsEmptyTitle = "Nema predmeta"

    // ui/auth/RegisterViewModel.kt
    registerChooseUniversityError = "Izaberi univerzitet."
    registerChooseFacultyError = "Izaberi fakultet."
    registerChooseProgramError = "Izaberi smer."
    registerEnterIndexError = "Unesi broj indeksa."
    registerChooseEnrollmentYearError = "Izaberi godinu upisa."
    registerEnterNameError = "Unesi ime i prezime."
    registerEmailNotGeneratedStepError = "Email nije generisan — proveri podatke iz prethodnih koraka."
    registerEmailNotGeneratedError = "Email nije generisan — proveri podatke."
    registerPasswordLengthErrorMessage = "Lozinka mora imati najmanje 8 karaktera."
    registerPasswordMismatchError = "Lozinke se ne poklapaju."

    // ui/assistant/settings/LicenseCard.kt
    sectionLicense = "Licenca"
    licensePlanFormat = { plan -> "$plan plan" }
    licenseDetailsLabel = "Detalji licence"
    licenseTrialBadge = "Probni"
    licenseValidUntilFormat = { expires -> "važi do $expires" }
    licenseGraceUntilFormat = { date -> "Grejs period do $date" }
    licenseIncludedLabel = "Uključeno"
    licenseStatusActive = "Aktivna"
    licenseStatusExpired = "Istekla"
    licenseStatusRevoked = "Opozvana"
    licenseStatusDeactivated = "Deaktivirana"
    licenseUnusedLabel = "Neiskorišćena"
    licenseNoneLabel = "Nema licence"

    // ui/settings/SecurityViewModel.kt
    security2faEnabledToast = "2FA uključena"
    security2faDisabledToast = "2FA isključena"
    securityTotpActivatedToast = "TOTP aktiviran"
    securityEnter6DigitCodeError = "Unesi 6-cifreni kod."
    securityEnterPasswordConfirmError = "Unesi lozinku za potvrdu."

    // ui/navigation/Destinations.kt
    navHomeTab = "Početna"
    navSubjectsTab = "Predmeti"
    assistantDashboardTab = "Pregled"

    // ui/auth/PasswordViewModel.kt
    passwordEnterCurrentError = "Unesi trenutnu lozinku."
    passwordNewLengthErrorMessage = "Nova lozinka mora imati najmanje 8 karaktera."

    // ui/assistant/subjects/AssistantSubjectDetailViewModel.kt
    assistantDocumentRenamedToast = "Dokument preimenovan"
    assistantDocumentDeletedToast = "Dokument obrisan"
    assistantFolderRenamedToast = "Folder preimenovan"
    assistantFolderDeletedToast = "Folder obrisan"
    assistantSubjectSavedToast = "Predmet sačuvan"
    assistantSubjectArchivedToast = "Predmet arhiviran"
    assistantSubjectActivatedToast = "Predmet aktiviran"
    assistantStudentUnenrolledToast = "Student otpisan"
    assistantEnrolledCountToast = { n -> "Upisano $n studenata" }

    // data/repository/AuthRepository.kt
    authUnauthorizedMessage = "Pogrešan email ili lozinka."
    authNoLoginTokenError = "Nije dobijen token za prijavu."
    authRoleNotSupportedError = "Ova aplikacija je za studente i asistente."

    // data/model/AssistantSessionModels.kt
    sessionTypeLecture = "Predavanja"
    sessionTypeComputerLab = "Računarske vežbe"
    sessionTypeTutorial = "Auditorne vežbe"
    sessionTypeLab = "Laboratorijske vežbe"
    sessionTypeConsultations = "Konsultacije"

    // ui/profile/ProfileViewModel.kt
    profileNameRequiredError = "Ime i prezime su obavezni."
    profileUpdatedToast = "Profil ažuriran"

    // ui/attendance/ScanViewModel.kt
    attendanceRecordedToast = "Prisustvo zabeleženo!"
    scanLoginApprovedToast = "Prijava na sajtu je odobrena."

    // core/DateFormat.kt
    dateToday = "danas"
    dateYesterday = "juče"
    dateTomorrow = "sutra"
    dateDaysAgoFormat = { days -> "pre $days dana" }
    dateInDaysFormat = { days -> "za $days dana" }

    // ui/subjects/SubjectAttendanceComponents.kt
    subjectAttendanceRecordedLabel = "Evidentirano"

    // ui/RootViewModel.kt
    userFallbackName = "Korisnik"

    // ui/components/StateViews.kt
    stateNoInternetConnection = "Nema internet veze"

    // ui/components/SessionLoadingScreen.kt
    sessionLoadingEyebrow = "Učitavamo tvoj sadržaj"
    sessionLoadingTitle = "Sve će biti spremno za nekoliko trenutaka."

    // ui/auth/ChangePasswordScreen.kt / AuthViewModel.kt
    authEnterEmailPasswordError = "Unesi email i lozinku."

    // ui/assistant/subjects/AssistantStudentsViewModel.kt
    assistantScoresSavedToast = "Poeni su sačuvani"

    // ui/assistant/attendance/AssistantAttendanceViewModel.kt
    assistantAllMarkedPresentToast = "Svi označeni kao prisutni"
    assistantQrGeneratedToast = "QR generisan"
    assistantQrRotatedToast = "QR rotiran"
    assistantSessionDeactivatedToast = "Sesija deaktivirana"

    // ui/assistant/subjects/AssistantStudentsViewModel.kt
    assistantStudentEnrolledToast = "Student upisan"

    // ui/assistant/subjects/AssistantSubjectsViewModel.kt
    assistantQrCreatedToast = "QR kod kreiran"
    assistantQrRotatedShortToast = "QR kod rotiran"
    assistantSessionClosedToast = "Sesija zatvorena"

    // ui/assistant/forms/AssistantFormsViewModel.kt
    assistantFormEditedToast = "Forma izmenjena"
    assistantFormCreatedToast = "Forma kreirana"
    assistantFormDeletedToast = "Forma obrisana"

    // ui/assistant/officehours/AssistantOfficeHoursViewModel.kt
    assistantSlotEditedToast = "Termin izmenjen"
    assistantSlotCreatedToast = "Termin kreiran"
    assistantSlotDeletedToast = "Termin obrisan"

    // ui/assistant/todos/AssistantTodosViewModel.kt
    assistantTodoAddedToast = "Zadatak dodat"
    assistantTodoEditedToast = "Zadatak izmenjen"
    assistantTodoDeletedToast = "Zadatak obrisan"

    // ui/gating/FeatureLabels.kt — PlanMarketing
    planFeaturesStarter = listOf(
        "Do 2 predmeta",
        "QR evidencija prisustva",
        "Bodovne tabele",
        "PDF izvoz",
        "2FA zaštita",
    )
    planFeaturesPro = listOf(
        "Neograničen broj predmeta",
        "Nastavne objave i materijali",
        "Upravljanje studentima i grupama",
        "Kvizovi i provera znanja",
        "Praktične aktivnosti",
        "Obaveštenja",
        "PDF izvoz",
        "Prioritetna podrška",
    )
    planFeaturesInstitution = listOf(
        "Sve iz Pro plana",
        "Kompletna analitika i napredni izveštaji",
        "Session compare i poređenje predmeta",
        "Tapiz Forms kroz departmane i timove",
        "Tapiz Docs radni prostor za institucionalne materijale",
        "CSV izvoz i izveštaji o izostancima",
    )
}

val EnStrings = Strings().apply {
    settingsTitle = "Settings"
    sectionAppearance = "Appearance"
    themeAuto = "Auto"
    themeLight = "Light"
    themeDark = "Dark"
    sectionLanguage = "Language"
    languageSerbian = "Serbian"
    languageEnglish = "English"
    sectionAccount = "Account"
    scanQrLoginTitle = "Scan QR code to log in"
    scanQrLoginSubtitle = "Log in on another device"
    sectionMore = "More"
    aboutAppTitle = "About the app"
    aboutAppSubtitle = "Version, info and what's new"
    actionCancel = "Cancel"
    actionSave = "Save"
    actionRetry = "Retry"
    actionClose = "Close"
    actionOk = "OK"
    actionEdit = "Edit"
    actionDelete = "Delete"
    timePickerTitle = "Pick a time"
    subjectsTabEnrolled = "Enrolled"
    subjectsTabAvailable = "Available"
    subjectsEmptyEnrolledTitle = "No enrolled subjects"
    subjectsEmptyEnrolledSubtitle = "Subjects will appear as soon as an assistant enrolls you."
    subjectsEmptyAvailableTitle = "No available subjects"
    subjectsEmptyAvailableSubtitle = "There are currently no subjects open for self-enrollment."
    subjectsEnrollConfirmTitle = "Enroll in subject"
    subjectsEnrollConfirmMessage = { name -> "Do you want to enroll in “$name”?" }
    subjectsEnrollConfirmAction = "Enroll"
    subjectStatusActive = "Active"
    subjectStatusInactive = "Inactive"
    subjectsEnrollAction = "Enroll"
    terminAttendedLabel = "Present"
    terminRecordedPrefix = "Recorded"
    attendancePresent = "Present"
    attendanceAbsent = "Absent"
    attendanceTotal = "Total"
    terminNumberLabel = { n -> "Session $n" }
    terminSearchPlaceholder = "Search sessions…"
    terminClearFilters = "Clear"
    terminEmptyTitle = "No sessions"
    terminEmptySubtitle = "There are no recorded sessions for this subject yet."
    terminEmptyFiltered = "No sessions match the selected filter."
    searchClearDescription = "Clear"
    subjectTabTermini = "Sessions"
    subjectTabPosts = "Posts"
    subjectTabMaterials = "Materials"
    subjectTabQuizzes = "Quizzes"
    subjectTabForms = "Forms"
    subjectTabOfficeHours = "Office hours"
    subjectsEmptyPostsTitle = "No posts"
    subjectsEmptyPostsSubtitle = "The assistant hasn't published any posts for this subject yet."
    materialsLockedTitle = "Materials aren't in your plan"
    materialsLockedSubtitle = "Upgrade on tapiz.site."
    subjectsEmptyMaterialsTitle = "No materials yet"
    subjectsEmptyMaterialsSubtitle = "The assistant hasn't published materials for this subject yet."
    quizzesLockedTitle = "Quizzes aren't in your plan"
    quizzesLockedSubtitle = "Upgrade on tapiz.site."
    subjectsEmptyQuizzesTitle = "No quizzes"
    subjectsEmptyQuizzesSubtitle = "There are currently no quizzes for this subject."
    subjectsEmptyFormsTitle = "No forms"
    subjectsEmptyFormsSubtitle = "There are currently no open forms for this subject."
    subjectsEmptyOfficeHoursTitle = "No office hours"
    subjectsEmptyOfficeHoursSubtitle = "There are currently no open office hours slots."
    quizStartSheetTitle = "Start quiz"
    quizQuestionCountLabel = "Number of questions"
    quizTimeLimitLabel = "Time limit"
    quizMinutesFormat = { m -> "$m min" }
    quizMaxAttemptsLabel = "Allowed attempts"
    quizStartWarning = "The quiz starts immediately once launched. Make sure you're ready before continuing."
    quizStartAction = "Start"
    formDefaultTitle = "Form"
    quizOpenStatus = "Open"
    quizClosedStatus = "Closed"
    officeHoursSlotDefault = "Slot"
    officeHoursSeatsFormat = { booked, max -> "$booked/$max seats" }
    officeHoursCancelAction = "Cancel"
    officeHoursFullStatus = "Full"
    officeHoursBookAction = "Book"
    formOpenUntilFormat = { date -> "Open until $date" }
    formRespondedBadge = "Submitted"
    formNumberQuestionFormat = { n, label -> "$n. $label" }
    formAnswerNumberLabel = "Enter a number"
    formAnswerTextLabel = "Your answer"
    formSubmitAction = "Submit"
    formSubmittingLabel = "Submitting…"
    formNoAnswer = "No answer"
    formSubmittedThanks = "Thanks — your answer has been saved."
    postDefaultTitle = "Post"
    attachmentDefaultName = "Attachment"
    attachmentOpenDescription = "Open"
    attachmentDownloadDescription = "Download"
    quizQuestionsCountFormat = { n -> "$n questions" }
    securityTitle = "Security"
    securityTab2fa = "2FA"
    securityTabAccount = "Account"
    securityEmail2faOn = "On"
    securityEmail2faOff = "Off"
    securityEmail2faMethodFormat = { method -> " ($method)" }
    securityEmail2faDescription = "An email code alongside your password at login."
    securityTotpTitle = "Authenticator app (TOTP)"
    securityTotpSetupInstructions = "Enter this key into your authenticator app, then confirm with a code:"
    securityTotpCodeLabel = "6-digit code"
    securityTotpConfirmAction = "Confirm"
    securityTotpCheckingLabel = "Checking…"
    securityTotpDescription = "More secure than an email code — codes are generated in the app."
    securityTotpSetupAction = "Set up authenticator"
    securityTotpLoadingLabel = "Loading…"
    securityRecoveryCodesTitle = "Recovery codes"
    securityRecoveryCodesDescription = "Save these somewhere safe — each works once if you lose access."
    securityDeactivateTitle = "Deactivate account"
    securityDeactivateConfirmDescription = "Confirm with your password. You'll be logged out after deactivation."
    securityPasswordLabel = "Password"
    securityDeactivateAction = "Deactivate"
    securityDeactivateSendingLabel = "Sending…"
    securityDeactivateSectionTitle = "Deactivate account"
    securityDeactivateSectionDescription = "Your data is retained, but you won't be able to log in until your faculty reactivates it."
    securityMethodAuthenticator = "authenticator"
    securityCopiedToast = "Copied"
    securityCopyDescription = "Copy"
    navBackDescription = "Back"
    aboutTopBarTitle = "About the app"
    aboutAppName = "Tapiz LMS"
    aboutAppDescription = "The Tapiz LMS ecosystem app for students and assistants — schedule, attendance, materials, grades and subject management in one place."
    aboutCopyrightFormat = { year -> "© $year Tapiz Labs. All rights reserved." }
    aboutVersionLabel = "Version"
    aboutEnvironmentLabel = "Environment"
    aboutEnvironmentProduction = "Production"
    aboutEnvironmentDevelopment = "Development"
    aboutPlatformLabel = "Platform"
    aboutPlatformValue = "Android (Kotlin + Compose)"
    aboutAuthorLabel = "Author"
    aboutAuthorValue = "Tapiz Labs"
    gatingLockedDescription = "Locked"
    gatingPlanLabel = "Plan"
    gatingUpsellTitle = "Upgrade"
    gatingUpsellDescription = "This feature is available on a higher plan. Upgrades happen on tapiz.site — once the plan is active it will unlock here too."
    loginSubtitle = "Your student space, all in one place."
    loginWelcomeBackTitle = "Welcome back"
    loginWelcomeBackSubtitle = "Enter your faculty email to continue."
    emailLabel = "Email"
    actionNext = "Next"
    registerPromptAction = "Don't have an account? Sign up"
    loginEnterPasswordTitle = "Enter your password"
    passwordLabel = "Password"
    actionLogin = "Log in"
    loginInProgressLabel = "Logging in…"
    actionBack = "Back"
    forgotPasswordAction = "Forgot password?"
    loginOneMoreStepTitle = "Just one more step"
    loginTwoFactorSubtitle = "Enter the 6-digit code to confirm your identity."
    twoFactorCodeLabel = "Code"
    actionConfirm = "Confirm"
    checkingLabel = "Checking…"
    loginEnterEmailError = "Enter your email."
    registerStepInstitutionLabel = "Institution"
    registerStepInstitutionDesc = "University, faculty and program"
    registerStepStudiesLabel = "Studies"
    registerStepStudiesDesc = "Index number and enrollment year"
    registerStepPersonalLabel = "Personal info"
    registerStepPersonalDesc = "Name and contact"
    registerStepPasswordLabel = "Password"
    registerStepPasswordDesc = "Account access"
    registerTitle = "Create an account"
    registerSubtitle = "A few steps to your student space."
    actionCreateAccount = "Create account"
    registerCreatingLabel = "Creating…"
    registerPendingApprovalNote = "After registering, your faculty confirms the account before your first login."
    backToLoginAction = "Back to login"
    universityLabel = "University"
    universityPlaceholder = "Choose a university"
    facultyLabel = "Faculty"
    facultyPlaceholder = "Choose a faculty"
    loadingLabel = "Loading…"
    studyProgramLabel = "Program"
    studyProgramPlaceholder = "Choose a program"
    indexNumberLabel = "Index number"
    indexNumberPlaceholder = "e.g. 55"
    enrollmentYearLabel = "Enrollment year"
    enrollmentYearPlaceholder = "Year"
    groupOptionalLabel = "Group (optional)"
    groupPlaceholder = "e.g. 1"
    firstNameLabel = "First name"
    firstNamePlaceholder = "First name"
    lastNameLabel = "Last name"
    lastNamePlaceholder = "Last name"
    emailGeneratedLabel = "Email (generated, you can edit it)"
    confirmPasswordLabel = "Confirm password"
    passwordMinCharsPlaceholder = "Password (min 8)"
    repeatPasswordPlaceholder = "Repeat password"
    changePasswordTitle = "Change password"
    changePasswordDescription = "Enter your current and new password (min. 8 characters)."
    currentPasswordLabel = "Current password"
    newPasswordLabel = "New password"
    confirmNewPasswordLabel = "Confirm new password"
    actionSavePassword = "Save password"
    savingLabel = "Saving…"
    changePasswordSuccessTitle = "Password changed"
    changePasswordSuccessMessage = "Your password has been updated successfully."
    resetPasswordTitle = "Reset password"
    resetPasswordSentMessage = "If an account with that email exists, we've sent a password reset link. " +
        "Open it on your phone or computer to set a new password, then come back and log in."
    resetPasswordInstructions = "Enter your account email. We'll send you a password reset link."
    actionSendLink = "Send link"
    sendingLabel = "Sending…"
    onboardingChooseLanguageTitle = "Choose your language"
    onboardingLanguageDescription = "The app is available in Serbian and English. You can change this later in Settings."
    actionContinue = "Continue"
    actionIAccept = "I accept"
    actionSkip = "Skip"
    actionGetStarted = "Get started"
    profileEditTitle = "Edit info"
    profileTitle = "Profile"
    profileLoadErrorFallback = "Error loading profile."
    actionLogout = "Log out"
    profileEditDataTitle = "Edit info"
    profileEditDataSubtitle = "First name, last name and more"
    profileChangePasswordSubtitle = "Update your account password"
    profileSecurityTitle = "2FA and account"
    profileSecuritySubtitle = "Two-factor protection and deactivation"
    roleStudent = "Student"
    roleAssistant = "Assistant"
    profileAccountSectionTitle = "Account"
    profileGroupLabel = "Group"
    actionReset = "Reset"
    actionSaveChanges = "Save changes"
    newsTitle = "News"
    newsEmptyTitle = "No news"
    newsEmptySubtitle = "Tapiz platform news and announcements will appear here."
    newsTypeMaintenance = "Maintenance"
    newsTypeInfo = "Info"
    newsTypeGeneric = "News"
    navSubjectsTitle = "Subjects"
    navAttendanceTitle = "Attendance"
    navSettingsTitle = "Settings"
    qrScannerTitle = "QR scanner"
    chartAttendanceCaption = "attendance"
    chartOccupancyCaption = "occupancy"
    searchDescription = "Search"
    notificationsDescription = "Notifications"
    destructiveActionAppliesImmediately = "This action applies immediately."
    actionWait = "Please wait…"
    passwordStrengthWeak = "Weak"
    passwordStrengthFair = "Fair"
    passwordStrengthStrong = "Strong"
    calendarCollapseAction = "Collapse"
    calendarExpandAction = "Month"
    greetingMorning = "GOOD MORNING"
    greetingAfternoon = "GOOD AFTERNOON"
    greetingEvening = "GOOD EVENING"
    greetingNight = "WELCOME"
    homeWeekdayMonday = "Monday"
    homeWeekdayTuesday = "Tuesday"
    homeWeekdayWednesday = "Wednesday"
    homeWeekdayThursday = "Thursday"
    homeWeekdayFriday = "Friday"
    homeWeekdaySaturday = "Saturday"
    homeWeekdaySunday = "Sunday"
    homeRecordedLabel = "Recorded"
    homeSubjectsCountLabel = "Subjects"
    homeAttendedOfTotalFormat = { attended, total -> "Present $attended / $total" }
    homeSectionActivity = "Activity"
    homeSectionAttendanceBySubject = "Attendance by subject"
    homeAtRiskCountFormat = { n -> "$n at risk" }
    homeSectionQuickActions = "Quick actions"
    homeQuickActionScan = "Scan"
    homeQuickActionMyScores = "My scores"
    homeQuickActionSubjects = "Subjects"
    homeQuickActionAttendance = "Attendance"
    homeSectionSchedule = "Schedule"
    homeNoSessionsForDay = "No recorded sessions for this day."
    monthCalMon = "Mon"
    monthCalTue = "Tue"
    monthCalWed = "Wed"
    monthCalThu = "Thu"
    monthCalFri = "Fri"
    monthCalSat = "Sat"
    monthCalSun = "Sun"
    attendanceTabScan = "Scan"
    attendanceTabOverview = "Overview"
    attendanceSectionDetails = "Details"
    attendanceSectionBySubject = "Overview by subject"
    attendanceNoData = "No attendance data."
    attendanceRiskCountFormat = { n -> if (n == 1) "1 subject at risk" else "$n subjects at risk" }
    attendanceRiskWarningBody = "Attendance is below 50% — watch upcoming sessions."
    attendanceRiskChipLabel = "at risk"
    attendanceScanStepOpen = "Open scanner"
    attendanceScanStepAim = "Aim at code"
    attendanceScanStepRecorded = "Recorded"
    attendanceCheckInTitle = "QR code check-in"
    attendanceCheckInSubtitle = "Scan the code the assistant shows in class\nand your attendance is recorded instantly."
    attendanceOpenScannerAction = "Open scanner"
    attendanceTipShortLivedTitle = "The code expires quickly"
    attendanceTipShortLivedBody = "Each QR expires in a few seconds and refreshes — scan while it's on screen."
    attendanceTipOneCheckInTitle = "One check-in per session"
    attendanceTipOneCheckInBody = "Scanning once is enough — repeated attempts for the same session are ignored."
    attendanceTipLowLightTitle = "Poor lighting?"
    attendanceTipLowLightBody = "Bring the phone closer and hold it steady — the scanner picks up the code as soon as it's in focus."
    attendancePresentCountFormat = { n -> "Present $n" }
    attendanceMissedCountFormat = { n -> "absent $n" }
    scanCameraPermissionNeededTitle = "Camera permission needed"
    scanCameraPermissionBody = "The camera is only used to read the QR code in class."
    scanAllowCameraAction = "Allow camera"
    scanAlignQrPrompt = "Place the QR code inside the frame"
    scanProcessingLabel = "Processing…"
    scanApproveLoginTitle = "Log in on another device"
    scanApproveLoginBody = "You scanned the QR code from the web login. Do you want to approve the login to your account?"
    scanApproveLoginAction = "Approve login"
    attendancePartiallyUnavailableError = "Some attendance data is currently unavailable."
    scoresEmptyTitle = "No scores yet"
    scoresEmptySubtitle = "Scores will appear once an assistant enters them."
    scoresTitle = "My scores"
    scoresSubtitle = "Scores by subject and sheet"
    scoresLoadErrorFallback = "Unable to load scores."
    scoresNoColumnsYet = "This sheet has no columns yet."
    searchPlaceholder = "Search subjects and materials"
    searchPromptEmpty = "Type a subject or material name."
    searchNoResultsTitle = "No results"
    searchNoResultsSubtitle = "Nothing matches your search."
    searchResultsSubjectsHeader = "Subjects"
    searchResultsMaterialsHeader = "Materials"
    materialDefaultTitle = "Material"
    quizDefaultTitle = "Quiz"
    quizAnsweredCountFormat = { answered, total -> "Answered $answered/$total" }
    quizSubmitAction = "Submit quiz"
    quizSubmitSheetTitle = "Submit quiz"
    quizLeaveConfirmTitle = "Leave quiz"
    quizLeaveConfirmMessage = "Leaving won't submit the quiz. Leave anyway?"
    quizLeaveConfirmAction = "Leave"
    quizTimeRemainingLabel = "Time remaining"
    quizMultipleAnswersHint = "Multiple correct answers possible"
    quizAnsweredQuestionsLabel = "Answered questions"
    quizIncompleteWarning = "You haven't answered all questions. You can still submit the quiz."
    quizSubmittingLabel = "Submitting…"
    quizFinishAction = "Finish"
    quizScoreFormat = { score, max -> "Scored $score / $max points" }
    quizAnswerCorrect = "Correct"
    quizAnswerIncorrect = "Incorrect"
    quizPointsFormat = { earned, points -> "$earned / $points points" }
    quizResultDefaultTitle = "Result"
    notificationsTitle = "Notifications"
    notificationsMarkAllReadAction = "Mark all read"
    notificationsEmptyTitle = "No notifications"
    notificationsEmptySubtitle = "Messages from your subjects will appear here."
    notificationsLoadingMoreLabel = "Loading…"
    notificationsLoadMoreAction = "Load more"
    assistantOccupancyLabel = "Occupancy"
    assistantActiveSessionsLabel = "Active sessions"
    assistantTopSubjectsHeader = "Top subjects"
    assistantQuickActionCreateQr = "Create QR"
    assistantQuickActionTodos = "Todos"
    assistantQuickActionOfficeHours = "Office hours"
    assistantLiveSessionsEmptyTitle = "No active sessions"
    assistantLiveSessionsEmptySubtitle = "Create a QR to start a session."
    assistantSessionNumberFormat = { n -> "Session $n" }
    assistantLiveSessionsCountFormat = { n -> if (n == 1) "1 active session" else "$n active sessions" }
    assistantLiveSessionsHint = "A QR is currently active — open attendance."
    assistantStartSessionTitle = "Start a session"
    assistantStartSessionSubtitle = "Generate a QR code for students to scan for attendance."
    assistantStatsLockedTitle = "Attendance statistics"
    assistantStatsLockedSubtitle = "Analytics isn't in your plan. Upgrade on tapiz.site."
    assistantStatsEmptyTitle = "No statistics yet"
    assistantStatsEmptySubtitle = "This will show up once you start recording attendance."
    attendancePresentPluralLabel = "Present"
    attendanceAbsentPluralLabel = "Absent"
    attendanceMaxLabel = "Maximum"
    assistantStudentsLabel = "Students"
    assistantSessionsLabel = "Sessions"
    assistantAttendancesLabel = "Attendances"
    assistantSearchPlaceholder = "Search subjects"
    assistantSearchPrompt = "Type a subject name."
    assistantSearchEmptySubtitle = "No subject matches your search."
    assistantScanHint = "Students scan this code to record attendance."
    assistantRotateAction = "Rotate"
    assistantCloseSessionAction = "Close session"
    assistantSubjectPlaceholder = "Subject"
    assistantSessionTypePlaceholder = "Session type"
    assistantSessionNumberLabel = "Session number"
    assistantGenerateAction = "Generate"
    assistantGeneratingLabel = "Generating…"
    assistantCloseSessionConfirmTitle = "Close session?"
    assistantCloseSessionConfirmMessage = "The QR code will no longer be valid and students won't be able to scan it to record attendance."
    assistantDefaultSessionTitle = "Session"
    assistantQrCodeDefaultTitle = "QR code"
    assistantQrExpiredHint = "QR has expired — rotate for a new one"
    assistantQrExpiresInFormat = { time -> "Expires in $time" }
    assistantQrContentDescription = "QR code for attendance"
    assistantGenerateQrDescription = "Generate QR"
    assistantNoSessionsTitle = "No sessions"
    assistantNoSessionsSubtitle = "Generate a QR with the button in the header to start the first session."
    assistantTabActive = "Active"
    assistantTabClosed = "Closed"
    assistantSearchSessionsPlaceholder = "Search sessions (type or number)"
    assistantNoClosedSessionsTitle = "No closed sessions"
    assistantSessionsWillAppearHint = "Sessions will appear here."
    assistantNoResultsSessionSubtitle = "No session matches your search."
    assistantAttendanceAction = "Attendance"
    assistantNewQrAction = "New QR"
    assistantStatusActive = "Active"
    assistantStatusClosed = "Closed"
    assistantManualAttendanceTitle = "Manual attendance"
    assistantPresentCountFormat = { present, total -> "Present: $present/$total" }
    assistantMarkAllPresentAction = "Mark all present"
    assistantSearchStudentPlaceholder = "Search a student (name or index)"
    assistantNoStudentsTitle = "No enrolled students"
    assistantNoStudentsSubtitle = "Enroll students in the subject to take attendance."
    assistantNoResultsStudentSubtitle = "No student matches your search."
    assistantRemoveAttendanceTitle = "Remove attendance?"
    assistantRemoveAttendanceMessageFormat = { name -> "The recorded attendance for $name will be removed from this session." }
    assistantRemoveAction = "Remove"
    assistantNoActiveSubjectsTitle = "No active subjects"
    assistantNoActiveSubjectsSubtitle = "Attendance is tracked per subject — add or activate a subject."
    assistantNoResultsSubjectFormat = { query -> "No subject matches “$query”." }
    assistantAnalyticsSubtitle = "Attendance analytics"
    assistantNoDataTitle = "No data"
    assistantNoDataSubtitle = "Analytics will appear once there's attendance."
    assistantPerSessionHeader = "By session"
    assistantPresentCountLabelFormat = { n -> "Present $n" }
    assistantAbsentCountLabelFormat = { n -> "absent $n" }
    assistantTodosTitle = "Todos"
    assistantTodosSubtitle = "Your personal list"
    assistantNewTodoDescription = "New todo"
    assistantTabInProgress = "In progress"
    assistantTabDone = "Done"
    assistantNoActiveTodosTitle = "No todos in progress"
    assistantNoActiveTodosSubtitle = "Add a todo with the button in the header."
    assistantNoDoneTodosTitle = "No completed todos"
    assistantNoDoneTodosSubtitle = "Completed todos appear here."
    assistantTodoDoneDescription = "Done"
    assistantEditTodoDescription = "Edit"
    assistantDeleteTodoDescription = "Delete"
    assistantEditTodoTitle = "Edit todo"
    assistantNewTodoTitle = "New todo"
    assistantTodoContentLabel = "Todo content"
    assistantFormsTitle = "Forms"
    assistantFormsSubtitle = "Overview and statistics"
    assistantNewFormTitle = "New form"
    assistantNoActiveFormsTitle = "No active forms"
    assistantNoActiveFormsSubtitle = "Add a form with the button in the header."
    assistantNoClosedFormsTitle = "No closed forms"
    assistantNoClosedFormsSubtitle = "Closed forms appear here."
    assistantDeleteFormConfirmTitle = "Delete form?"
    assistantDeleteFormConfirmMessage = "This action cannot be undone. All collected responses are permanently deleted."
    assistantFormResponsesCountFormat = { n -> "$n responses" }
    assistantFormsLockedTitle = "Forms aren't in your plan"
    assistantFormsLockedSubtitle = "Upgrade on tapiz.site."
    assistantFormTabResponses = "Responses"
    assistantFormTabStats = "Statistics"
    assistantFormNoResponsesTitle = "No responses"
    assistantFormNoResponsesSubtitle = "Responses will appear once students fill in the form."
    assistantFormNoStatsSubtitle = "Statistics will appear once responses come in."
    assistantFormResponseNumberFormat = { n -> "Response #$n" }
    assistantFormEditTitle = "Edit form"
    assistantFormNameLabel = "Form name"
    assistantFormDescriptionLabel = "Description (optional)"
    assistantSubjectOptionalPlaceholder = "Subject (optional)"
    assistantFormOpenFromPlaceholder = "Opens at (optional)"
    assistantFormCloseAtPlaceholder = "Closes at (optional)"
    assistantFormQuestionsHeader = "Questions"
    assistantFormAddQuestionAction = "Add question"
    assistantFormQuestionLabel = "Question"
    assistantFormRemoveQuestionDescription = "Remove question"
    assistantFormQuestionTextLabel = "Question text"
    assistantFormQuestionTypePlaceholder = "Question type"
    assistantFormRequiredLabel = "Required"
    assistantFormOptionsHeader = "Options"
    assistantFormOptionNumberFormat = { n -> "Option $n" }
    assistantFormRemoveOptionDescription = "Remove option"
    assistantFormAddOptionAction = "Add option"
    assistantFormTypeText = "Short answer"
    assistantFormTypeTextarea = "Long answer"
    assistantFormTypeNumber = "Number"
    assistantFormTypeSelect = "Dropdown choice"
    assistantFormTitleRequiredError = "The form name is required."
    assistantFormQuestionTextRequiredError = "Every question must have text."
    assistantFormSelectNeedsOptionError = "Choice questions must have at least one option."
    assistantOfficeHoursTitle = "Office hours"
    assistantOfficeHoursSubtitle = "Slots and bookings"
    assistantNewSlotTitle = "New slot"
    assistantEditSlotTitle = "Edit slot"
    assistantNoSlotsTitle = "No slots"
    assistantNoSlotsSubtitle = "Schedule the first office hours slot with the button in the header."
    assistantDeleteSlotConfirmTitle = "Delete slot?"
    assistantDeleteSlotConfirmMessage = "This action cannot be undone. Students who booked lose their reservation."
    assistantSlotNoSubjectLabel = "No subject"
    assistantSlotBookedCountFormat = { booked, max -> "$booked/$max booked" }
    assistantSlotPickStartPlaceholder = "Pick a start time"
    assistantSlotPickEndPlaceholder = "Pick an end time"
    assistantSlotLocationLabel = "Location"
    assistantSlotMaxBookingsLabel = "Maximum bookings"
    assistantSlotNotesLabel = "Note (optional)"
    assistantBookingsSheetTitle = "Bookings"
    assistantNoBookingsTitle = "No bookings"
    assistantNoBookingsSubtitle = "No one has booked this slot yet."
    assistantBookingStudentFallbackFormat = { id -> "Student #$id" }
    assistantSubjectsTabActive = "Active"
    assistantSubjectsTabArchived = "Archived"
    assistantNoArchivedSubjectsTitle = "No archived subjects"
    assistantNoArchivedSubjectsSubtitle = "Archived subjects will appear here."
    assistantNoSubjectsYetSubtitle = "Subjects you teach will appear here."
    assistantSubjectStatusArchived = "Archived"
    assistantActivateAction = "Activate"
    assistantArchiveAction = "Archive"
    assistantChartsHeader = "Charts"
    assistantViewsHeader = "Views"
    assistantViewStudentsSubtitle = "Enrolled and available students"
    assistantViewAttendanceTitle = "Attendance & QR"
    assistantViewAttendanceSubtitle = "Sessions, QR and manual entry"
    assistantViewAnalyticsTitle = "Analytics"
    assistantViewAnalyticsSubtitle = "Attendance charts"
    assistantViewDocumentsSubtitle = "The subject's shared documents"
    assistantArchiveConfirmTitle = "Archive subject?"
    assistantArchiveConfirmMessage = "The subject will be removed from active subjects. You can reactivate it later."
    assistantEditSubjectTitle = "Edit subject"
    assistantSubjectNameLabel = "Name"
    assistantSubjectCodeLabel = "Code"
    assistantSubjectYearLabel = "Academic year (e.g. 2024/2025)"
    assistantAbsenceThresholdLabel = "Absence threshold"
    assistantStudentsTabEnrolled = "Enrolled"
    assistantStudentsTabAvailable = "Available"
    assistantSearchEnrolledPlaceholder = "Search enrolled (name or index)"
    assistantNoEnrolledTitle = "No enrolled students"
    assistantNoEnrolledSubtitle = "Enroll students from the “Available” tab."
    assistantNoResultsEnrolledSubtitle = "No enrolled student matches your search."
    assistantSearchAvailablePlaceholder = "Search available (name or index)"
    assistantNoAvailableTitle = "No available students"
    assistantNoAvailableSubtitle = "All students are enrolled, or nothing matches the search."
    assistantUnenrollConfirmTitle = "Unenroll student?"
    assistantUnenrollConfirmMessageFormat = { name -> "$name will be unenrolled from this subject." }
    assistantUnenrollAction = "Unenroll"
    assistantAllYearsChip = "All years"
    assistantStudentScoresDescription = "Scores"
    assistantStudentIndexLabel = "Index"
    assistantAddStudentsTitle = "Add students"
    assistantSearchNameIndexPlaceholder = "Search by name or index"
    assistantTypeToSearchHint = "Start typing to find students."
    assistantSelectStudentsAction = "Select students"
    assistantEnrollCountFormat = { n -> "Enroll ($n)" }
    assistantEnrollingLabel = "Enrolling…"
    assistantSelectedDescription = "Selected"
    assistantStudentScoresTitle = "Edit student scores"
    assistantNoScoresTitle = "No scores"
    assistantNoScoresSubtitle = "This student isn't in any of this subject's score sheets."
    assistantSheetLockedLabel = "The sheet is locked"
    assistantMaxPointsFormat = { v -> "Max $v" }
    assistantSaveScoresAction = "Save changes"
    assistantDocumentsTitle = "Documents"
    assistantNoDocumentsTitle = "No documents"
    assistantNoDocumentsSubtitle = "There are no shared documents for this subject yet."
    assistantMyDocumentsHeader = "My documents"
    assistantSharedWithMeHeader = "Shared with me"
    assistantRenameFolderTitle = "Rename folder"
    assistantRenameDocumentTitle = "Rename document"
    assistantFolderNameLabel = "Folder name"
    assistantDocumentNameLabel = "Document name"
    assistantDeleteFolderTitle = "Delete folder"
    assistantDeleteDocumentTitle = "Delete document"
    assistantDeleteFolderMessageFormat = { name -> "The folder “$name” and all of its contents will be permanently deleted. This action is irreversible." }
    assistantDeleteDocumentMessageFormat = { name -> "The document “$name” will be permanently deleted. This action is irreversible." }
    assistantFolderFallbackName = "Folder"
    assistantDocumentFallbackName = "Document"
    assistantCollapseDescription = "Collapse"
    assistantExpandDescription = "Expand"
    assistantRenameDescription = "Rename"

    // core/Outcome.kt
    errorSessionExpired = "Your session has expired. Please log in again."
    errorNoConnection = "No connection to the server. Check your internet connection."
    errorUnexpectedGeneric = "An unexpected error occurred. Please try again."
    errorInvalidCredentials = "Incorrect email or password."
    errorUserNotFound = "No account exists with that information."
    errorInvalidOrExpiredCode = "The code is incorrect or has expired. Request a new one and try again."
    errorInvalidTotpCode = "The code isn't correct — check that your device's clock is accurate."
    errorSetupSessionExpired = "The session has expired. Start the process again."
    errorEmailAlreadyInUse = "That email is already in use."
    errorIndexAlreadyRegistered = "That index number is already registered."
    errorEmailDomainRestricted = "Use your faculty email to register."
    errorPasswordTooShort = "The password must be at least 8 characters."
    errorIndexRangeInvalid = "The index number must be between 1 and 300."
    errorGroupRangeInvalid = "The group number must be between 1 and 100."
    errorEnrollmentYearInvalid = "The enrollment year is out of the allowed range."
    errorProgramNotFound = "The selected program was not found or isn't active."
    errorInvalidPassword = "Incorrect current password."
    errorInvalidToken = "The link is invalid or has expired."
    errorAccessDenied = "You don't have access to this resource."
    errorNotFoundGeneric = "The requested item doesn't exist."
    errorServerGeneric = "Server error. Please try again."
    errorRequestFailedFormat = { code -> "Request failed ($code)." }

    // ui/gating/FeatureLabels.kt
    featureQrAttendance = "QR attendance"
    featureScoreSheets = "Score sheets"
    featurePdfExport = "PDF export"
    featureTwoFa = "Two-factor protection"
    featureMaterials = "Materials"
    featurePosts = "Posts"
    featureNotifications = "Notifications"
    featureAnalytics = "Analytics"
    featureQuizzes = "Quizzes"
    featurePracticalActivities = "Practical activities"
    featureForms = "Forms"
    featureCsvExport = "CSV export"
    featureDocuments = "Documents"
    featureAbsenceReports = "Absence reports"
    featureAdminPanel = "Admin panel"
    featureSso = "SSO login"
    featureSla = "SLA support"
    featureGeneric = "All features"

    // ui/assistant/settings/AssistantProfileOverlay.kt
    assistantProfileSavedToast = "Info saved"
    assistantProfileNameSubtitle = "First name, last name and email"

    // ui/assistant/subjects/AssistantStudentsScreen.kt
    studentDetailSheetTitle = "Student"

    // ui/assistant/subjects/AssistantSubjectDetailScreen.kt
    assistantSubjectDetailsHeader = "Details"
    subjectFallbackLabel = "Subject"

    // ui/subjects/SubjectDetailViewModel.kt
    errorSavingFile = "Error saving the file."
    errorNoAppToOpenSaved = "Saved, but there's no app to open it with."
    errorNoAppToOpenAttachment = "There's no app to open the attachment with."
    officeHoursBookingCancelledToast = "Booking cancelled"
    officeHoursBookingSuccessToast = "Successfully booked"
    monthsFull = listOf(
        "January", "February", "March", "April", "May", "June",
        "July", "August", "September", "October", "November", "December",
    )
    noDateLabel = "No date"

    // ui/assistant/subjects/AssistantSubjectsScreen.kt
    assistantNoSubjectsEmptyTitle = "No subjects"

    // ui/auth/RegisterViewModel.kt
    registerChooseUniversityError = "Choose a university."
    registerChooseFacultyError = "Choose a faculty."
    registerChooseProgramError = "Choose a program."
    registerEnterIndexError = "Enter your index number."
    registerChooseEnrollmentYearError = "Choose an enrollment year."
    registerEnterNameError = "Enter your first and last name."
    registerEmailNotGeneratedStepError = "The email wasn't generated — check the info from the previous steps."
    registerEmailNotGeneratedError = "The email wasn't generated — check your info."
    registerPasswordLengthErrorMessage = "The password must be at least 8 characters."
    registerPasswordMismatchError = "Passwords don't match."

    // ui/assistant/settings/LicenseCard.kt
    sectionLicense = "License"
    licensePlanFormat = { plan -> "$plan plan" }
    licenseDetailsLabel = "License details"
    licenseTrialBadge = "Trial"
    licenseValidUntilFormat = { expires -> "valid until $expires" }
    licenseGraceUntilFormat = { date -> "Grace period until $date" }
    licenseIncludedLabel = "Included"
    licenseStatusActive = "Active"
    licenseStatusExpired = "Expired"
    licenseStatusRevoked = "Revoked"
    licenseStatusDeactivated = "Deactivated"
    licenseUnusedLabel = "Unused"
    licenseNoneLabel = "No license"

    // ui/settings/SecurityViewModel.kt
    security2faEnabledToast = "2FA enabled"
    security2faDisabledToast = "2FA disabled"
    securityTotpActivatedToast = "TOTP activated"
    securityEnter6DigitCodeError = "Enter the 6-digit code."
    securityEnterPasswordConfirmError = "Enter your password to confirm."

    // ui/navigation/Destinations.kt
    navHomeTab = "Home"
    navSubjectsTab = "Subjects"
    assistantDashboardTab = "Overview"

    // ui/auth/PasswordViewModel.kt
    passwordEnterCurrentError = "Enter your current password."
    passwordNewLengthErrorMessage = "The new password must be at least 8 characters."

    // ui/assistant/subjects/AssistantSubjectDetailViewModel.kt
    assistantDocumentRenamedToast = "Document renamed"
    assistantDocumentDeletedToast = "Document deleted"
    assistantFolderRenamedToast = "Folder renamed"
    assistantFolderDeletedToast = "Folder deleted"
    assistantSubjectSavedToast = "Subject saved"
    assistantSubjectArchivedToast = "Subject archived"
    assistantSubjectActivatedToast = "Subject activated"
    assistantStudentUnenrolledToast = "Student unenrolled"
    assistantEnrolledCountToast = { n -> "Enrolled $n students" }

    // data/repository/AuthRepository.kt
    authUnauthorizedMessage = "Incorrect email or password."
    authNoLoginTokenError = "No login token was received."
    authRoleNotSupportedError = "This app is for students and assistants."

    // data/model/AssistantSessionModels.kt
    sessionTypeLecture = "Lectures"
    sessionTypeComputerLab = "Computer labs"
    sessionTypeTutorial = "Tutorials"
    sessionTypeLab = "Labs"
    sessionTypeConsultations = "Office hours"

    // ui/profile/ProfileViewModel.kt
    profileNameRequiredError = "First and last name are required."
    profileUpdatedToast = "Profile updated"

    // ui/attendance/ScanViewModel.kt
    attendanceRecordedToast = "Attendance recorded!"
    scanLoginApprovedToast = "The web login has been approved."

    // core/DateFormat.kt
    dateToday = "today"
    dateYesterday = "yesterday"
    dateTomorrow = "tomorrow"
    dateDaysAgoFormat = { days -> "$days days ago" }
    dateInDaysFormat = { days -> "in $days days" }

    // ui/subjects/SubjectAttendanceComponents.kt
    subjectAttendanceRecordedLabel = "Recorded"

    // ui/RootViewModel.kt
    userFallbackName = "User"

    // ui/components/StateViews.kt
    stateNoInternetConnection = "No internet connection"

    // ui/components/SessionLoadingScreen.kt
    sessionLoadingEyebrow = "Loading your content"
    sessionLoadingTitle = "Everything will be ready in a few moments."

    // ui/auth/ChangePasswordScreen.kt / AuthViewModel.kt
    authEnterEmailPasswordError = "Enter your email and password."

    // ui/assistant/subjects/AssistantStudentsViewModel.kt
    assistantScoresSavedToast = "Scores saved"

    // ui/assistant/attendance/AssistantAttendanceViewModel.kt
    assistantAllMarkedPresentToast = "All marked present"
    assistantQrGeneratedToast = "QR generated"
    assistantQrRotatedToast = "QR rotated"
    assistantSessionDeactivatedToast = "Session deactivated"

    // ui/assistant/subjects/AssistantStudentsViewModel.kt
    assistantStudentEnrolledToast = "Student enrolled"

    // ui/assistant/subjects/AssistantSubjectsViewModel.kt
    assistantQrCreatedToast = "QR code created"
    assistantQrRotatedShortToast = "QR code rotated"
    assistantSessionClosedToast = "Session closed"

    // ui/assistant/forms/AssistantFormsViewModel.kt
    assistantFormEditedToast = "Form updated"
    assistantFormCreatedToast = "Form created"
    assistantFormDeletedToast = "Form deleted"

    // ui/assistant/officehours/AssistantOfficeHoursViewModel.kt
    assistantSlotEditedToast = "Slot updated"
    assistantSlotCreatedToast = "Slot created"
    assistantSlotDeletedToast = "Slot deleted"

    // ui/assistant/todos/AssistantTodosViewModel.kt
    assistantTodoAddedToast = "Todo added"
    assistantTodoEditedToast = "Todo updated"
    assistantTodoDeletedToast = "Todo deleted"

    // ui/gating/FeatureLabels.kt — PlanMarketing
    planFeaturesStarter = listOf(
        "Up to 2 subjects",
        "QR attendance tracking",
        "Score sheets",
        "PDF export",
        "2FA protection",
    )
    planFeaturesPro = listOf(
        "Unlimited subjects",
        "Posts and materials",
        "Manage students and groups",
        "Quizzes and knowledge checks",
        "Practical activities",
        "Notifications",
        "PDF export",
        "Priority support",
    )
    planFeaturesInstitution = listOf(
        "Everything in Pro",
        "Full analytics and advanced reports",
        "Session compare and subject comparison",
        "Tapiz Forms across departments and teams",
        "Tapiz Docs workspace for institutional materials",
        "CSV export and absence reports",
    )
}

fun stringsFor(language: AppLanguage): Strings = when (language) {
    AppLanguage.SR -> SrStrings
    AppLanguage.EN -> EnStrings
}

/** The active dictionary. Defaults to Serbian; overridden at the app root. */
val LocalStrings = staticCompositionLocalOf { SrStrings }

/**
 * Snapshot of the active dictionary for non-composable layers (ViewModel /
 * repository / core error-mapping messages). Kept in sync at the app root
 * (MainActivity) whenever the language changes.
 */
object CurrentStrings {
    @Volatile
    var value: Strings = SrStrings
}
