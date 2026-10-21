package rs.tapizlabs.lms.ui.i18n

data class LearningStrings(
    val cardCount: (Int) -> String, val calendar: String, val calendarHint: String, val noCalendar: String,
    val exams: String, val examsHint: String, val noExams: String,
    val closed: String, val full: String, val ineligible: String,
    val register: String, val unregister: String, val conflict: String,
    val confirmConflict: String, val registered: String, val seats: String,
    val flashcards: String, val cardsHint: String, val personal: String, val published: String,
    val createSet: String, val setName: String, val noCards: String, val addCard: String,
    val question: String, val answer: String, val showAnswer: String, val showQuestion: String,
    val previous: String, val syllabus: String, val syllabusHint: String, val noSyllabus: String,
    val team: String, val teamHint: String, val noTeam: String,
    val transcript: String, val transcriptHint: String, val sheets: String,
)

val SrLearning = LearningStrings(
    cardCount = { "Broj kartica: $it" },
    closed = "Rok za prijavu je istekao.", full = "Nema slobodnih mesta u ovom terminu.", ineligible = "Nisu ispunjeni uslovi za prijavu ovog ispita.",
    calendar = "Radni kalendar", calendarHint = "Nastavni periodi i neradni dani ustanove.", noCalendar = "Kalendar još nije objavljen",
    exams = "Ispiti", examsHint = "Termini, prijave i dodeljeni slotovi.", noExams = "Još nema ispitnih termina",
    register = "Prijavi ispit", unregister = "Odjavi ispit", conflict = "Ovaj termin se preklapa sa već prijavljenim ispitom.",
    confirmConflict = "Ipak prijavi", registered = "Prijavljeno", seats = "Mesta",
    flashcards = "Kartice za učenje", cardsHint = "Napravi svoje kartice i uči iz objavljenih setova.",
    personal = "Moji setovi", published = "Od asistenata", createSet = "Novi set", setName = "Naziv seta",
    noCards = "Još nema kartica", addCard = "Dodaj karticu", question = "Pitanje", answer = "Odgovor",
    showAnswer = "Prikaži odgovor", showQuestion = "Prikaži pitanje", previous = "Prethodna",
    syllabus = "Plan rada", syllabusHint = "Teme i materijali po nedeljama.", noSyllabus = "Program još nije objavljen",
    team = "Moj tim", teamHint = "Članovi tima na izabranom predmetu.", noTeam = "Još nisi u timu za ovaj predmet",
    transcript = "Pregled studija", transcriptHint = "Prisustvo, liste poena i prijavljeni ispiti kroz sve predmete.", sheets = "Liste poena",
)
val EnLearning = LearningStrings(
    cardCount = { "Cards: $it" },
    closed = "Registration has closed.", full = "No seats remain for this date.", ineligible = "The eligibility requirements for this exam are not met.",
    calendar = "Academic calendar", calendarHint = "Teaching periods and non-working days at your institution.", noCalendar = "The calendar has not been published yet",
    exams = "Exams", examsHint = "Dates, registrations and assigned slots.", noExams = "No exam dates yet",
    register = "Register for exam", unregister = "Unregister", conflict = "This date overlaps an exam you have already registered for.",
    confirmConflict = "Register anyway", registered = "Registered", seats = "Seats",
    flashcards = "Flashcards", cardsHint = "Create your own cards and study published sets.",
    personal = "My sets", published = "From assistants", createSet = "New set", setName = "Set name",
    noCards = "No cards yet", addCard = "Add card", question = "Question", answer = "Answer",
    showAnswer = "Show answer", showQuestion = "Show question", previous = "Previous",
    syllabus = "Syllabus", syllabusHint = "Weekly topics and materials.", noSyllabus = "The syllabus has not been published yet",
    team = "My team", teamHint = "Team members for the selected subject.", noTeam = "You have not joined a team for this subject yet",
    transcript = "Study overview", transcriptHint = "Attendance, score sheets and registered exams across all subjects.", sheets = "Score sheets",
)
