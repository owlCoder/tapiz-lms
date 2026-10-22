package rs.tapizlabs.lms.ui.i18n

data class SettingsLayoutStrings(
    val intro: String, val appearanceHint: String, val display: String, val displayHint: String,
    val accountHint: String, val homeHint: String, val securityHint: String,
    val comfortable: String, val compact: String, val standardContrast: String, val highContrast: String,
)
val SrSettingsLayout = SettingsLayoutStrings(
    intro = "Tvoj nalog, izgled i način rada.", appearanceHint = "Izaberi temu i jezik aplikacije.",
    display = "Prikaz i čitljivost", displayHint = "Gustina sadržaja i jači kontrast.",
    accountHint = "Profil, prijave i obaveštenja.", homeHint = "Odaberi šta vidiš na početnoj strani.",
    securityHint = "Zaštiti pristup aplikaciji na ovom uređaju.",
    comfortable = "Udoban prikaz", compact = "Sažet prikaz", standardContrast = "Standardni kontrast", highContrast = "Pojačan kontrast",
)
val EnSettingsLayout = SettingsLayoutStrings(
    intro = "Your account, appearance and preferences.", appearanceHint = "Choose your app theme and language.",
    display = "Display and readability", displayHint = "Content density and stronger contrast.",
    accountHint = "Profile, sign-ins and notifications.", homeHint = "Choose what appears on your home screen.",
    securityHint = "Protect access to the app on this device.",
    comfortable = "Comfortable layout", compact = "Compact layout", standardContrast = "Standard contrast", highContrast = "High contrast",
)
