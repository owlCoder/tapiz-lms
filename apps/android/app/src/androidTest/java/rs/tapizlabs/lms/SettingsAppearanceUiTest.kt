package rs.tapizlabs.lms

import android.content.Context
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.toPixelMap
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createEmptyComposeRule
import androidx.test.core.app.ActivityScenario
import androidx.test.core.app.ApplicationProvider
import dagger.hilt.android.EntryPointAccessors
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.runBlocking
import org.junit.Rule
import org.junit.Test
import rs.tapizlabs.lms.core.Outcome
import rs.tapizlabs.lms.data.local.LanguageStore
import rs.tapizlabs.lms.data.local.ThemePref
import rs.tapizlabs.lms.ui.i18n.*
import rs.tapizlabs.lms.ui.theme.DarkColors
import rs.tapizlabs.lms.ui.theme.LightColors
import kotlin.math.abs

/** Actual login/settings views. All authenticated checks use local DEMO identities. */
class SettingsAppearanceUiTest {
    @get:Rule val compose = createEmptyComposeRule()
    private val context get() = ApplicationProvider.getApplicationContext<Context>()
    private val deps get() = EntryPointAccessors.fromApplication(context, LocalTestDependencies::class.java)
    private fun prepare(dark: Boolean, assistant: Boolean = false, authenticated: Boolean = true) = runBlocking {
        check(BuildConfig.LOCAL_TEST_MODE)
        deps.onboarding().setDone(); deps.auth().logout()
        LanguageStore(context).set(if (assistant) AppLanguage.EN else AppLanguage.SR)
        deps.theme().set(if (dark) ThemePref.Dark else ThemePref.Light)
        if (authenticated) check(deps.auth().login(if (assistant) "asistent@demo.tapiz.local" else "student01@demo.tapiz.local", "DemoLozinka123!") is Outcome.Success)
    }
    private fun waitTag(tag: String) = compose.waitUntil(30_000) { compose.onAllNodesWithTag(tag, useUnmergedTree = true).fetchSemanticsNodes().isNotEmpty() }
    private fun capture(name: String) {
        compose.mainClock.advanceTimeBy(1_000); compose.waitForIdle()
        val instrumentation = androidx.test.platform.app.InstrumentationRegistry.getInstrumentation()
        instrumentation.waitForIdleSync(); instrumentation.uiAutomation.waitForIdle(250, 2_000)
        android.os.SystemClock.sleep(600)
        val bitmap = instrumentation.uiAutomation.takeScreenshot()
        androidx.test.platform.io.PlatformTestStorageRegistry.getInstance().openOutputFile("screenshots/$name.png").use {
            bitmap.compress(android.graphics.Bitmap.CompressFormat.PNG, 100, it)
        }
    }
    private fun input(tag: String) = compose.onNode(hasSetTextAction() and hasAnyAncestor(hasTestTag(tag)), useUnmergedTree = true)
    private fun assertNeutralRing(tag: String, expected: Color) {
        compose.mainClock.advanceTimeBy(1_000); compose.waitForIdle()
        val image = compose.onNodeWithTag(tag).captureToImage()
        val pixels = image.toPixelMap()
        var neutralPixels = 0
        for (y in 0 until pixels.height) for (x in 0 until pixels.width) {
            val c = pixels[x, y]
            if (c.alpha > 0.95f && abs(c.red - expected.red) < 0.06f && abs(c.green - expected.green) < 0.06f && abs(c.blue - expected.blue) < 0.06f) neutralPixels++
        }
        check(neutralPixels > image.width) { "Focused field must render a full neutral outline, not only a caret." }
    }
    private fun loginFocus(dark: Boolean) {
        prepare(dark, authenticated = false)
        try {
            ActivityScenario.launch(MainActivity::class.java).use {
                waitTag("login-email")
                input("login-email").performScrollTo().performClick().assertIsFocused()
                assertNeutralRing("login-email", if (dark) DarkColors.primary else LightColors.primary)
                androidx.test.espresso.Espresso.closeSoftKeyboard()
                capture("login-email-focus-${if (dark) "dark" else "light"}")
                input("login-email").performImeAction()
                input("login-password").assertIsFocused()
                assertNeutralRing("login-password", if (dark) DarkColors.primary else LightColors.primary)
                androidx.test.espresso.Espresso.closeSoftKeyboard()
                capture("login-password-focus-${if (dark) "dark" else "light"}")
            }
        } finally { runBlocking { deps.theme().set(ThemePref.Light) } }
    }
    @Test fun loginFieldsUseNeutralFocusInLightTheme() = loginFocus(false)
    @Test fun loginFieldsUseNeutralFocusInDarkTheme() = loginFocus(true)

    private fun openSettings() {
        compose.waitUntil(25_000) { compose.onAllNodesWithText(CurrentStrings.value.navSettingsTitle).fetchSemanticsNodes().isNotEmpty() }
        compose.onNodeWithText(CurrentStrings.value.navSettingsTitle).performClick(); waitTag("settings-list")
    }
    private fun clickRow(tag: String) {
        val list = compose.onNodeWithTag("settings-list")
        list.performScrollToNode(hasTestTag(tag))
        val bounds = list.fetchSemanticsNode().boundsInRoot
        val row = compose.onNodeWithTag(tag).fetchSemanticsNode().boundsInRoot
        list.performSemanticsAction(androidx.compose.ui.semantics.SemanticsActions.ScrollBy) { it(0f, row.center.y - bounds.center.y) }
        compose.onNodeWithTag(tag).assertIsDisplayed().performClick()
    }
    private fun assertNavigationHidden() {
        compose.waitUntil(10_000) { compose.onAllNodesWithTag("bottom-scan", useUnmergedTree = true).fetchSemanticsNodes().isEmpty() }
    }
    @Test fun studentSettingsDisplayHomeSearchAndRecreation() {
        prepare(false)
        val original = runBlocking { deps.experience().preferences.first() }
        try {
            ActivityScenario.launch(MainActivity::class.java).use { scenario ->
                openSettings(); waitTag("settings-appearance")
                capture("settings-overview-student-light")
                clickRow("settings-display"); waitTag("settings-detail-panel"); assertNavigationHidden()
                compose.onNodeWithText(CurrentStrings.value.displayCompact).performClick()
                compose.waitUntil(10_000) { runBlocking { deps.experience().preferences.first().compact != original.compact } }
                scenario.recreate(); waitTag("settings-detail-panel"); assertNavigationHidden()
                capture("settings-display-light")
                compose.onNodeWithText(CurrentStrings.value.displayContrast).performClick()
                compose.waitUntil(10_000) { runBlocking { deps.experience().preferences.first().highContrast != original.highContrast } }
                androidx.test.espresso.Espresso.pressBack(); waitTag("settings-list"); waitTag("bottom-scan")
                clickRow("settings-home"); waitTag("settings-detail-panel"); assertNavigationHidden()
                compose.onNodeWithText(CurrentStrings.value.dashboardActivity).performClick()
                compose.waitUntil(10_000) { runBlocking { deps.experience().preferences.first().studentActivity != original.studentActivity } }
                capture("settings-home-customization-light")
                androidx.test.espresso.Espresso.pressBack(); waitTag("settings-list"); waitTag("bottom-scan")
                compose.onNodeWithTag("settings-list").performScrollToIndex(0)
                input("settings-search").performTextInput("PIN"); androidx.test.espresso.Espresso.closeSoftKeyboard()
                waitTag("settings-security")
                compose.onNodeWithTag("settings-account").assertDoesNotExist()
                capture("settings-search-security-light")
                input("settings-search").performTextReplacement("NoSuchLocalSetting")
                androidx.test.espresso.Espresso.closeSoftKeyboard()
                compose.waitUntil(10_000) { compose.onAllNodesWithText(CurrentStrings.value.settingsNoResults).fetchSemanticsNodes().isNotEmpty() }
                scenario.recreate(); input("settings-search").assertTextEquals("NoSuchLocalSetting")
                capture("settings-search-empty-light")
                input("settings-search").performTextClearance(); androidx.test.espresso.Espresso.closeSoftKeyboard()
                waitTag("settings-appearance")
            }
        } finally { runBlocking {
            deps.experience().setCompact(original.compact); deps.experience().setHighContrast(original.highContrast)
            deps.experience().setSection(false, false, original.studentActivity)
        } }
    }
    @Test fun assistantSettingsEnglishDarkKeepsLicenseAndAccountNavigation() {
        prepare(true, assistant = true)
        try {
            ActivityScenario.launch(MainActivity::class.java).use {
                openSettings(); waitTag("settings-appearance")
                capture("settings-overview-assistant-english-dark")
                compose.onNodeWithTag("settings-list").performScrollToNode(hasTestTag("settings-account-access"))
                capture("settings-account-assistant-english-dark")
                compose.onNodeWithTag("settings-list").performScrollToIndex(0)
                input("settings-search").performTextInput(CurrentStrings.value.sectionLicense)
                androidx.test.espresso.Espresso.closeSoftKeyboard()
                waitTag("settings-license")
                capture("settings-license-assistant-english-dark")
                input("settings-search").performTextClearance(); androidx.test.espresso.Espresso.closeSoftKeyboard()
                clickRow("settings-account-access"); waitTag("account-access-list")
                androidx.test.espresso.Espresso.pressBack(); waitTag("settings-list"); waitTag("bottom-scan")
                clickRow("settings-home"); waitTag("settings-detail-panel"); assertNavigationHidden()
                compose.onNodeWithText(CurrentStrings.value.dashboardReset).assertExists()
                capture("settings-home-assistant-english-dark")
            }
        } finally { runBlocking { LanguageStore(context).set(AppLanguage.SR); deps.theme().set(ThemePref.Light) } }
    }
}
