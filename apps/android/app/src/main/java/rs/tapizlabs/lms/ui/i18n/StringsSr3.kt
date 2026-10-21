package rs.tapizlabs.lms.ui.i18n

/**
 * Serbian (Latin) strings — part 3: Assistant roster (remainder), student scores/documents overlays, core error mapping, feature labels, and all ViewModel/repository toast + error strings.
 */
internal fun applySr3(s: Strings) {
    with(s) {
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
        errorInvalidTotpCode = "Kod nije ispravan. Proveri da li je vreme na uređaju tačno."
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
        errorAttendanceDuplicate = "Prisustvo je već evidentirano za ovaj termin."
        errorNotEnrolled = "Student nije upisan na ovaj predmet."
        errorQrInvalid = "QR kod nije važeći."
        errorQrExpired = "QR kod je istekao. Osveži ga i pokušaj ponovo."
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
        registerEmailNotGeneratedStepError = "Email nije generisan. Proveri podatke iz prethodnih koraka."
        registerEmailNotGeneratedError = "Email nije generisan. Proveri podatke."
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
        navScoresTab = "Poeni"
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
        sessionLoadingTitle = "Još samo koji trenutak"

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

        // ui/components/PagedTable.kt
        pagedTableShowingFormat = { from, to, total -> "Prikazano $from-$to od $total" }
        pagedTablePageOfFormat = { page, total -> "Strana $page od $total" }
        pagedTablePreviousDescription = "Prethodna strana"
        pagedTableNextDescription = "Sledeća strana"

        // ui/assistant/dashboard/MonthlyAtRiskSection.kt
        dashboardMonthlyNoData = "Nema mesečnih podataka"
        dashboardMonthlyColSessions = "Termini"
        dashboardMonthlyColAvg = "Prosek"

        // ui/assistant/dashboard/RecentActivitySection.kt
        assistantActivityEmptyTitle = "Nema nedavne aktivnosti"
        assistantActivityEmptySubtitle = "Aktivnosti na tvojim predmetima će se pojaviti ovde."
        assistantActivityActionCreated = "Kreirano"
        assistantActivityActionUpdated = "Izmenjeno"
        assistantActivityActionDeleted = "Obrisano"
        assistantActivityActionPublished = "Objavljeno"
        assistantActivityActionUnpublished = "Povučeno"
        assistantActivityActionLocked = "Zaključano"
        assistantActivityActionGraded = "Ocenjeno"
        assistantActivityActionSubmitted = "Predato"
        assistantActivityLabelFormat = { action, title -> "$action: $title" }

        // ui/assistant/dashboard/AttendanceSubjectsSection.kt
        assistantSessionTypeAll = "Sve"
        dashboardSubjectsByAttendanceTitle = "Predmeti po prisustvu"
        dashboardRecentSessionsChartTitle = "Prisustvo po poslednjim terminima"

        // ui/assistant/dashboard/AssistantDashboardScreen.kt — new section headers
        assistantKpiSectionTitle = "Ključni pokazatelji"
        assistantAttendanceSubjectsSectionTitle = "Prisustvo i predmeti"
        assistantMonthlySectionTitle = "Mesečni pregled"
        assistantActivitySectionTitle = "Nedavna aktivnost"

        // ui/assistant/dashboard/AssistantDashboardScreen.kt — InstitutionClockStrip
        assistantInstitutionUnknown = "Ustanova nije podešena"
        assistantClockLabel = "Vreme"

        // App lock — ui/AppLockViewModel.kt / ui/AppLockScreen.kt / ui/settings/AppLockSettingsViewModel.kt
        appLockSectionTitle = "Zaključavanje aplikacije"
        appLockSectionSubtitle = "Zaštiti pristup PIN-om ili biometrijom."
        appLockEnabledSwitchLabel = "Zaključavanje aplikacije"
        appLockBiometricSwitchLabel = "Koristi biometriju"
        appLockBiometricSwitchDescription = "Otisak prsta ili prepoznavanje lica pri otvaranju aplikacije."
        appLockSetPinTitle = "Podesi PIN"
        appLockChangePinTitle = "Promeni PIN"
        appLockSetPinSubtitle = "Nije podešen"
        appLockChangePinSubtitle = "Dodirni da promeniš"
        appLockPinSheetSetTitle = "Podesi PIN"
        appLockPinSheetChangeTitle = "Promeni PIN"
        appLockNewPinLabel = "Novi PIN"
        appLockConfirmPinLabel = "Potvrdi PIN"
        appLockPinMismatchError = "PIN-ovi se ne poklapaju."
        appLockPinLengthErrorFormat = { min, max -> "PIN mora imati $min-$max cifara." }
        appLockSavePinAction = "Sačuvaj PIN"
        appLockPinSavedToast = "PIN sačuvan"
        appLockScreenTitle = "Otključaj Tapiz"
        appLockScreenSubtitle = "Potvrdi identitet da nastaviš."
        appLockUsePinInsteadAction = "Koristi PIN"
        appLockTryBiometricAgainAction = "Pokušaj ponovo"
        appLockUnlockAction = "Otključaj"
        appLockWrongPinError = "Pogrešan PIN."
        appLockBiometricFailedError = "Biometrijska provera nije uspela."
    }
}
