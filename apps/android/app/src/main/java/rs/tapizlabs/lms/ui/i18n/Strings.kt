package rs.tapizlabs.lms.ui.i18n

import androidx.compose.runtime.staticCompositionLocalOf

/**
 * Supported UI languages. Serbian (Latin) is the shipped default; English is
 * fully translated, so the in-app picker is enabled (see [LANGUAGE_SELECTION_ENABLED]).
 */
enum class AppLanguage(val code: String) {
    SR("sr"),
    EN("en"),
}

/**
 * i18n foundation for the app. Strings are resolved from the active
 * [AppLanguage] through [LocalStrings]. Add a field here, then a value in both
 * [SrStrings] and [EnStrings], and read it via `LocalStrings.current` in the
 * composable.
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
    lateinit var accountAccess: AccountAccessStrings
    lateinit var teams: TeamsStrings
    lateinit var quizHistory: QuizHistoryStrings
    lateinit var settingsLayout: SettingsLayoutStrings
    lateinit var learning: LearningStrings
    lateinit var posts: PostStrings
    lateinit var webEditors: WebEditorStrings
    lateinit var materials: MaterialStrings
    lateinit var practical: PracticalStrings
    lateinit var notificationPreferences: NotificationPreferenceStrings
    lateinit var settingsThemeKeyword: String
    lateinit var settingsHomeKeyword: String
    lateinit var toolsTitle: String
    lateinit var toolsAll: String
    lateinit var toolsSubtitle: String
    lateinit var toolsSearch: String
    lateinit var toolsPinHint: String
    lateinit var toolsPin: String
    lateinit var toolsUnpin: String
    lateinit var toolsPinned: String
    lateinit var toolsEmptyTitle: String
    lateinit var toolsEmptySubtitle: String
    lateinit var dashboardCustomize: String
    lateinit var dashboardCustomizeHint: String
    lateinit var dashboardInsights: String
    lateinit var dashboardInsightsHint: String
    lateinit var dashboardActivity: String
    lateinit var dashboardActivityHint: String
    lateinit var dashboardReset: String
    lateinit var displayDensity: String
    lateinit var displayDensityHint: String
    lateinit var displayCompact: String
    lateinit var displayContrast: String
    lateinit var displayContrastHint: String
    lateinit var settingsNoResults: String
    lateinit var settingsNoResultsHint: String
    lateinit var settingsProfile: String
    lateinit var settingsProfileHint: String
    lateinit var weekTitle: String
    lateinit var weekSubtitle: String
    lateinit var weekEmptyTitle: String
    lateinit var weekEmptySubtitle: String
    lateinit var weekOpenWeb: String
    lateinit var weekLecture: String
    lateinit var weekQuiz: String
    lateinit var weekPractical: String
    lateinit var weekForm: String
    lateinit var weekExam: String
    lateinit var weekOfficeHours: String
    lateinit var weekUpcoming: String
    lateinit var weekOpen: String
    lateinit var weekClosed: String
    lateinit var weekCompleted: String
    lateinit var weekRegistered: String
    lateinit var weekSubmitted: String
    lateinit var weekResponded: String
    lateinit var toolsNewsHint: String
    lateinit var toolsScoresHint: String
    lateinit var toolsCalendarHint: String
    lateinit var toolsTodosHint: String
    lateinit var toolsOfficeHoursHint: String
    lateinit var toolsFormsHint: String
    lateinit var toolsReportsHint: String

    // Settings — appearance
    lateinit var settingsTitle: String
    lateinit var sectionAppearance: String
    lateinit var themeAuto: String
    lateinit var themeLight: String
    lateinit var themeDark: String
    lateinit var sectionSkin: String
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
    lateinit var actionMore: String
    lateinit var accessibilityExpanded: String
    lateinit var accessibilityCollapsed: String
    lateinit var scoresMaximum: (String) -> String
    lateinit var scoresOverview: String
    lateinit var scoresRequirementsMet: String
    lateinit var scoresRequirementsMissing: (Int, Int) -> String
    lateinit var scoresThresholdMet: String
    lateinit var scoresNotEntered: String
    lateinit var scoresThresholdMissing: String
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
    lateinit var navSubjectsSubtitle: String
    lateinit var navAttendanceSubtitle: String
    lateinit var navSettingsSubtitle: String
    lateinit var navSubjectsSubtitleAssistant: String
    lateinit var navAttendanceSubtitleAssistant: String
    lateinit var navSettingsSubtitleAssistant: String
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
    lateinit var homeQuickActionCalendar: String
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
    // "Moj QR" — the student's personal attendance QR sheet
    lateinit var myQrAction: String
    lateinit var myQrSheetTitle: String
    lateinit var myQrSheetSubtitle: String
    lateinit var myQrRefreshFormat: (Int) -> String
    lateinit var myQrLoadError: String
    lateinit var myQrHint: String
    // Assistant — scan students' personal QR codes
    lateinit var assistantScanStudentsAction: String
    lateinit var assistantScanStudentsTitle: String
    lateinit var assistantScanScannedCountFormat: (Int) -> String
    lateinit var assistantScanEmptyHint: String
    lateinit var assistantScanRoleHint: String
    lateinit var assistantScanCreateSession: String
    lateinit var assistantScanCreateAndSelect: String
    lateinit var assistantScanRosterTitle: String
    lateinit var assistantScanRosterLoading: String
    lateinit var assistantScanNoSessionsHint: String
    lateinit var assistantScanSessionPlaceholder: String
    lateinit var studentScanRoleHint: String
    // Attendance overview — errors
    lateinit var attendancePartiallyUnavailableError: String
    // Search — errors
    lateinit var materialsPartiallyUnavailableError: String
    // Scores screen
    lateinit var scoresEmptyTitle: String
    lateinit var scoresEmptySubtitle: String
    lateinit var scoresTitle: String
    lateinit var scoresSubtitle: String
    lateinit var scoresLoadErrorFallback: String
    lateinit var scoresNoColumnsYet: String
    // Student calendar screen
    lateinit var calendarTitle: String
    lateinit var calendarSubtitle: String
    lateinit var calendarSubjectPlaceholder: String
    lateinit var calendarSelectSubjectTitle: String
    lateinit var calendarSelectSubjectSubtitle: String
    lateinit var calendarNoAttendanceTitle: String
    lateinit var calendarNoAttendanceSubtitle: String
    lateinit var calendarSessionsThisMonthFormat: (Int) -> String
    lateinit var calendarNoSessionsThisMonth: String
    lateinit var calendarTodayAction: String
    lateinit var calendarDayDetailTitleFormat: (String) -> String
    lateinit var calendarSessionNumberFormat: (Int) -> String
    // Search overlay
    lateinit var settingsSearchPlaceholder: String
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
    lateinit var assistantNoAcademicYearLabel: String
    // Assistant — dashboard KPI grid
    lateinit var assistantKpiRegisteredStudents: String
    lateinit var assistantKpiActiveSubjects: String
    lateinit var assistantKpiAvgAttendance: String
    lateinit var assistantKpiStudentsAtRisk: String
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
    lateinit var assistantTodoActionsDescription: String
    lateinit var assistantTodoMarkDoneAction: String
    lateinit var assistantTodoMarkActiveAction: String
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
    lateinit var assistantFormActionsDescription: String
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
    lateinit var assistantSubjectRequiredPlaceholder: String
    lateinit var assistantSlotSubjectRequiredError: String
    lateinit var assistantBookingsSheetTitle: String
    lateinit var assistantNoBookingsTitle: String
    lateinit var assistantNoBookingsSubtitle: String
    lateinit var assistantBookingStudentFallbackFormat: (Int) -> String
    lateinit var assistantSlotTabUpcoming: String
    lateinit var assistantSlotTabPast: String
    lateinit var assistantNoPastSlotsTitle: String
    lateinit var assistantNoPastSlotsSubtitle: String
    lateinit var assistantSlotViewBookingsAction: String
    lateinit var assistantSlotActionsDescription: String
    // Assistant — reports (ui/assistant/reports/AssistantReportsScreen.kt)
    lateinit var assistantQuickActionReports: String
    lateinit var assistantReportsTitle: String
    lateinit var assistantReportsSubtitle: String
    lateinit var assistantReportsInfoBanner: String
    lateinit var assistantReportPeriodWeekly: String
    lateinit var assistantReportPeriodMonthly: String
    lateinit var assistantReportsAtRiskTotalFormat: (Int) -> String
    lateinit var assistantReportsEmptyTitle: String
    lateinit var assistantReportsEmptySubtitle: String
    lateinit var assistantReportTabOverview: String
    lateinit var assistantReportTabAtRisk: String
    lateinit var assistantReportEnrolledSessionsFormat: (Int, Int) -> String
    lateinit var assistantReportAtRiskCountFormat: (Int) -> String
    lateinit var assistantReportNoSessionsTitle: String
    lateinit var assistantReportLowestSessionsLabel: String
    lateinit var assistantReportSessionTurnoutLabel: String
    lateinit var assistantReportTurnoutFormat: (Int, Int) -> String
    lateinit var assistantReportNoAtRiskTitle: String
    lateinit var assistantReportNoAtRiskSubtitle: String
    lateinit var assistantReportRemainingAllowedFormat: (Int) -> String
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
    // Attendance scan error codes (both self-scan and assistant scan-student)
    lateinit var errorAttendanceDuplicate: String
    lateinit var errorNotEnrolled: String
    lateinit var errorQrInvalid: String
    lateinit var errorQrExpired: String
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
    lateinit var navScoresTab: String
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

    // ui/components/PagedTable.kt
    lateinit var pagedTableShowingFormat: (Int, Int, Int) -> String
    lateinit var pagedTablePageOfFormat: (Int, Int) -> String
    lateinit var pagedTablePreviousDescription: String
    lateinit var pagedTableNextDescription: String

    // ui/assistant/dashboard/MonthlyAtRiskSection.kt
    lateinit var dashboardMonthlyNoData: String
    lateinit var dashboardMonthlyColSessions: String
    lateinit var dashboardMonthlyColAvg: String

    // ui/assistant/dashboard/RecentActivitySection.kt
    lateinit var assistantActivityEmptyTitle: String
    lateinit var assistantActivityEmptySubtitle: String
    lateinit var assistantActivityActionCreated: String
    lateinit var assistantActivityActionUpdated: String
    lateinit var assistantActivityActionDeleted: String
    lateinit var assistantActivityActionPublished: String
    lateinit var assistantActivityActionUnpublished: String
    lateinit var assistantActivityActionLocked: String
    lateinit var assistantActivityActionGraded: String
    lateinit var assistantActivityActionSubmitted: String
    lateinit var assistantActivityLabelFormat: (String, String) -> String

    // ui/assistant/dashboard/AttendanceSubjectsSection.kt
    lateinit var assistantSessionTypeAll: String
    lateinit var dashboardSubjectsByAttendanceTitle: String
    lateinit var dashboardRecentSessionsChartTitle: String

    // ui/assistant/dashboard/AssistantDashboardScreen.kt — new section headers
    lateinit var assistantKpiSectionTitle: String
    lateinit var assistantAttendanceSubjectsSectionTitle: String
    lateinit var assistantMonthlySectionTitle: String
    lateinit var assistantActivitySectionTitle: String

    // ui/assistant/dashboard/AssistantDashboardScreen.kt — InstitutionClockStrip
    lateinit var assistantInstitutionUnknown: String
    lateinit var assistantClockLabel: String

    // App lock — ui/AppLockViewModel.kt / ui/AppLockScreen.kt / ui/settings/AppLockSettingsViewModel.kt
    lateinit var appLockSectionTitle: String
    lateinit var appLockSectionSubtitle: String
    lateinit var appLockEnabledSwitchLabel: String
    lateinit var appLockBiometricSwitchLabel: String
    lateinit var appLockBiometricSwitchDescription: String
    lateinit var appLockSetPinTitle: String
    lateinit var appLockChangePinTitle: String
    lateinit var appLockSetPinSubtitle: String
    lateinit var appLockChangePinSubtitle: String
    lateinit var appLockPinSheetSetTitle: String
    lateinit var appLockPinSheetChangeTitle: String
    lateinit var appLockNewPinLabel: String
    lateinit var appLockConfirmPinLabel: String
    lateinit var appLockPinMismatchError: String
    lateinit var appLockPinLengthErrorFormat: (Int, Int) -> String
    lateinit var appLockSavePinAction: String
    lateinit var appLockPinSavedToast: String
    lateinit var appLockScreenTitle: String
    lateinit var appLockScreenSubtitle: String
    lateinit var appLockUsePinInsteadAction: String
    lateinit var appLockTryBiometricAgainAction: String
    lateinit var appLockUnlockAction: String
    lateinit var appLockWrongPinError: String
    lateinit var appLockBiometricFailedError: String
}

/**
 * [EnStrings] is fully translated, so the in-app language picker is enabled.
 */
const val LANGUAGE_SELECTION_ENABLED = true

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
