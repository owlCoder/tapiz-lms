package rs.tapizlabs.lms.ui.i18n

data class AccountAccessStrings(
    val title: String, val hint: String, val devices: String, val history: String,
    val current: String, val unknown: String, val search: String, val emptySessions: String,
    val emptyHistory: String, val newDevice: String, val knownDevice: String,
    val signOut: String, val signOutCurrent: String, val signOutOthers: String,
    val confirmSingle: (String) -> String, val confirmCurrent: String, val confirmOthers: String,
    val lastSeen: String, val created: String, val expires: String, val network: String,
    val done: String, val refresh: String, val webBrowser: String, val mobileBrowser: String, val methods: Map<String, String>, val otherMethod: String,
) {
    fun deviceName(value: String?): String = when (value?.trim()) {
        null, "" -> unknown
        "Android app" -> "Tapiz LMS Android"
        "Tapiz aplikacija" -> "Tapiz LMS"
        "Web browser" -> webBrowser
        "Mobile browser" -> mobileBrowser
        else -> value.orEmpty().trim()
    }
}
val SrAccountAccess = AccountAccessStrings(
    title = "Prijave i uređaji", hint = "Pregledaj aktivne uređaje i prethodna prijavljivanja.",
    devices = "Uređaji", history = "Istorija", current = "Ovaj uređaj", unknown = "Nepoznat uređaj",
    search = "Pretraži uređaje i prijave", emptySessions = "Nema aktivnih prijava", emptyHistory = "Još nema zabeleženih prijava",
    newDevice = "Nov uređaj", knownDevice = "Prepoznat uređaj",
    signOut = "Odjavi uređaj", signOutCurrent = "Odjavi ovaj uređaj", signOutOthers = "Odjavi ostale uređaje",
    confirmSingle = { "Prijava „$it” biće završena. Za ponovni pristup biće potrebno prijavljivanje." },
    confirmCurrent = "Bićeš odjavljen sa ovog uređaja i vraćen na prijavljivanje.",
    confirmOthers = "Sve druge aktivne prijave na ovom nalogu biće završene. Ovaj uređaj ostaje prijavljen.",
    lastSeen = "Poslednja aktivnost", created = "Prijavljen", expires = "Prijava važi do", network = "Mreža",
    done = "Prijava je završena.", refresh = "Osveži", webBrowser = "Web pregledač", mobileBrowser = "Mobilni pregledač", methods = mapOf("password" to "Lozinka", "passkey" to "Pristupni ključ", "qr" to "QR prijava", "two_factor" to "Dvostruka provera", "refresh" to "Obnovljena prijava"),
    otherMethod = "Prijavljivanje",
)
val EnAccountAccess = AccountAccessStrings(
    title = "Sign-ins and devices", hint = "Review active devices and previous sign-ins.",
    devices = "Devices", history = "History", current = "This device", unknown = "Unknown device",
    search = "Search devices and sign-ins", emptySessions = "No active sign-ins", emptyHistory = "No recorded sign-ins yet",
    newDevice = "New device", knownDevice = "Recognized device",
    signOut = "Sign out device", signOutCurrent = "Sign out this device", signOutOthers = "Sign out other devices",
    confirmSingle = { "The sign-in “$it” will end. Signing in again will be required to regain access." },
    confirmCurrent = "You will be signed out on this device and returned to sign-in.",
    confirmOthers = "All other active sign-ins for this account will end. This device stays signed in.",
    lastSeen = "Last active", created = "Signed in", expires = "Sign-in expires", network = "Network",
    done = "Sign-in ended.", refresh = "Refresh", webBrowser = "Web browser", mobileBrowser = "Mobile browser", methods = mapOf("password" to "Password", "passkey" to "Passkey", "qr" to "QR sign-in", "two_factor" to "Two-factor verification", "refresh" to "Renewed sign-in"),
    otherMethod = "Sign-in",
)
