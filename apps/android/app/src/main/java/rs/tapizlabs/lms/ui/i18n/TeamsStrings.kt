package rs.tapizlabs.lms.ui.i18n

data class TeamsStrings(
    val title: String, val hint: String, val unavailable: String, val newTeam: String, val name: String,
    val members: String, val remove: String, val add: String, val search: String, val empty: String, val noMembers: String,
    val noAvailable: String, val availableHint: String, val deleteTitle: String, val removeTitle: String,
    val deleteMessage: (String) -> String, val removeMessage: (String, String) -> String,
    val selected: (Int) -> String, val memberCount: (Int) -> String,
    val added: (Int, Int) -> String, val saved: String, val deleted: String, val removed: String,
)
val SrTeams = TeamsStrings(
    title = "Timovi", unavailable = "Predmet više nije dostupan. Vrati se na spisak predmeta.", hint = "Timovi i članovi na tvojim predmetima.", newTeam = "Novi tim", name = "Naziv tima",
    members = "Članovi", remove = "Ukloni", add = "Dodaj članove", search = "Ime, prezime ili indeks", empty = "Još nema timova",
    noMembers = "Tim još nema članove", noAvailable = "Nema dostupnih studenata",
    availableHint = "Prikazani su upisani studenti bez tima na ovom predmetu. Izaberi do 200 članova.",
    deleteTitle = "Obriši tim?", removeTitle = "Ukloni člana?",
    deleteMessage = { "Tim „$it” i njegova članstva biće obrisani. Studenti ostaju upisani na predmet." },
    removeMessage = { name, team -> "$name više neće biti član tima „$team”. Upis na predmet ostaje sačuvan." },
    selected = { "Izabrano: $it / 200" }, memberCount = { "Članova: $it" },
    added = { added, skipped -> "Dodato članova: $added." + if (skipped > 0) " Preskočeno: $skipped — već imaju tim ili više nisu upisani." else "" },
    saved = "Tim je sačuvan.", deleted = "Tim je obrisan.", removed = "Član je uklonjen.",
)
val EnTeams = TeamsStrings(
    title = "Teams", unavailable = "This subject is no longer available. Return to the subject list.", hint = "Teams and members across your subjects.", newTeam = "New team", name = "Team name",
    members = "Members", remove = "Remove", add = "Add members", search = "Name or student index", empty = "No teams yet",
    noMembers = "This team has no members yet", noAvailable = "No available students",
    availableHint = "Enrolled students without a team in this subject are shown. Select up to 200 members.",
    deleteTitle = "Delete team?", removeTitle = "Remove member?",
    deleteMessage = { "Team “$it” and its memberships will be deleted. Students stay enrolled in the subject." },
    removeMessage = { name, team -> "$name will leave team “$team”. Their subject enrollment is preserved." },
    selected = { "Selected: $it / 200" }, memberCount = { "Members: $it" },
    added = { added, skipped -> "Members added: $added." + if (skipped > 0) " Skipped: $skipped — already assigned or no longer enrolled." else "" },
    saved = "Team saved.", deleted = "Team deleted.", removed = "Member removed.",
)
