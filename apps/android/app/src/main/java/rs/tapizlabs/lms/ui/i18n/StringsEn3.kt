package rs.tapizlabs.lms.ui.i18n

/**
 * English strings — part 3: Assistant roster (remainder), student scores/documents overlays, core error mapping, feature labels, and all ViewModel/repository toast + error strings.
 */
internal fun applyEn3(s: Strings) {
    with(s) {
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
        errorInvalidTotpCode = "The code isn't correct. Check that your device's clock is accurate."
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
        errorAttendanceDuplicate = "Attendance is already recorded for this session."
        errorNotEnrolled = "The student isn't enrolled in this subject."
        errorQrInvalid = "Invalid QR code."
        errorQrExpired = "The QR code has expired. Refresh it and try again."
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
        registerEmailNotGeneratedStepError = "The email wasn't generated. Check the info from the previous steps."
        registerEmailNotGeneratedError = "The email wasn't generated. Check your info."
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
        navScoresTab = "Scores"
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
        sessionLoadingTitle = "Just a moment more"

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

        // ui/components/PagedTable.kt
        pagedTableShowingFormat = { from, to, total -> "Showing $from-$to of $total" }
        pagedTablePageOfFormat = { page, total -> "Page $page of $total" }
        pagedTablePreviousDescription = "Previous page"
        pagedTableNextDescription = "Next page"

        // ui/assistant/dashboard/MonthlyAtRiskSection.kt
        dashboardMonthlyNoData = "No monthly data"
        dashboardMonthlyColSessions = "Sessions"
        dashboardMonthlyColAvg = "Average"

        // ui/assistant/dashboard/RecentActivitySection.kt
        assistantActivityEmptyTitle = "No recent activity"
        assistantActivityEmptySubtitle = "Activity on your subjects will appear here."
        assistantActivityActionCreated = "Created"
        assistantActivityActionUpdated = "Updated"
        assistantActivityActionDeleted = "Deleted"
        assistantActivityActionPublished = "Published"
        assistantActivityActionUnpublished = "Unpublished"
        assistantActivityActionLocked = "Locked"
        assistantActivityActionGraded = "Graded"
        assistantActivityActionSubmitted = "Submitted"
        assistantActivityLabelFormat = { action, title -> "$action: $title" }

        // ui/assistant/dashboard/AttendanceSubjectsSection.kt
        assistantSessionTypeAll = "All"
        dashboardSubjectsByAttendanceTitle = "Subjects by attendance"
        dashboardRecentSessionsChartTitle = "Attendance in recent sessions"

        // ui/assistant/dashboard/AssistantDashboardScreen.kt — new section headers
        assistantKpiSectionTitle = "Key metrics"
        assistantAttendanceSubjectsSectionTitle = "Attendance and subjects"
        assistantMonthlySectionTitle = "Monthly overview"
        assistantActivitySectionTitle = "Recent activity"

        // ui/assistant/dashboard/AssistantDashboardScreen.kt — InstitutionClockStrip
        assistantInstitutionUnknown = "Institution not set"
        assistantClockLabel = "Time"

        // App lock — ui/AppLockViewModel.kt / ui/AppLockScreen.kt / ui/settings/AppLockSettingsViewModel.kt
        appLockSectionTitle = "App lock"
        appLockSectionSubtitle = "Protect access with a PIN or biometrics."
        appLockEnabledSwitchLabel = "App lock"
        appLockBiometricSwitchLabel = "Use biometrics"
        appLockBiometricSwitchDescription = "Fingerprint or face recognition when opening the app."
        appLockSetPinTitle = "Set PIN"
        appLockChangePinTitle = "Change PIN"
        appLockSetPinSubtitle = "Not set"
        appLockChangePinSubtitle = "Tap to change"
        appLockPinSheetSetTitle = "Set PIN"
        appLockPinSheetChangeTitle = "Change PIN"
        appLockNewPinLabel = "New PIN"
        appLockConfirmPinLabel = "Confirm PIN"
        appLockPinMismatchError = "PINs don't match."
        appLockPinLengthErrorFormat = { min, max -> "PIN must be $min-$max digits." }
        appLockSavePinAction = "Save PIN"
        appLockPinSavedToast = "PIN saved"
        appLockScreenTitle = "Unlock Tapiz"
        appLockScreenSubtitle = "Confirm your identity to continue."
        appLockUsePinInsteadAction = "Use PIN instead"
        appLockTryBiometricAgainAction = "Try again"
        appLockUnlockAction = "Unlock"
        appLockWrongPinError = "Wrong PIN."
        appLockBiometricFailedError = "Biometric check failed."
    }
}
