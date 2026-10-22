package rs.tapizlabs.lms.ui.i18n

data class QuizHistoryStrings(
    val title: String, val hint: String, val empty: String, val best: String,
    val count: (Int) -> String, val attempt: (Int) -> String,
    val feedbackUnavailable: String, val viewDetails: String, val hideDetails: String,
    val refresh: String,
)
val SrQuizHistory = QuizHistoryStrings(
    title = "Moji pokušaji", hint = "Predati pokušaji i rezultati koje je asistent objavio.",
    empty = "Još nema predatih pokušaja", best = "Najbolji rezultat",
    count = { "Predatih pokušaja: $it" }, attempt = { "Pokušaj #$it" },
    feedbackUnavailable = "Detaljni odgovori nisu objavljeni za ovaj pokušaj.",
    viewDetails = "Prikaži detalje", hideDetails = "Sakrij detalje", refresh = "Osveži",
)
val EnQuizHistory = QuizHistoryStrings(
    title = "My attempts", hint = "Submitted attempts and results released by your assistant.",
    empty = "No submitted attempts yet", best = "Best result",
    count = { "Submitted attempts: $it" }, attempt = { "Attempt #$it" },
    feedbackUnavailable = "Detailed answers have not been released for this attempt.",
    viewDetails = "Show details", hideDetails = "Hide details", refresh = "Refresh",
)
