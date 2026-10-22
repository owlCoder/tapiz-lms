package rs.tapizlabs.lms

import android.content.Context
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createEmptyComposeRule
import androidx.test.core.app.ActivityScenario
import androidx.test.core.app.ApplicationProvider
import dagger.hilt.android.EntryPointAccessors
import kotlinx.coroutines.runBlocking
import kotlinx.coroutines.flow.first
import org.junit.Rule
import org.junit.Test
import rs.tapizlabs.lms.core.Outcome
import rs.tapizlabs.lms.data.local.LanguageStore
import rs.tapizlabs.lms.data.local.ThemePref
import rs.tapizlabs.lms.ui.i18n.*

/** Real settings navigation and revocations, isolated to local DEMO identities. */
class AccountAccessUiTest {
    @get:Rule val compose = createEmptyComposeRule()
    private val context get() = ApplicationProvider.getApplicationContext<Context>()
    private val deps get() = EntryPointAccessors.fromApplication(context, LocalTestDependencies::class.java)
    private fun <T> Outcome<T>.ok(): T = when (this) {
        is Outcome.Success -> data
        is Outcome.Failure -> error("Local account activity HTTP $code: $message")
    }
    private fun login(email: String) = runBlocking {
        check(BuildConfig.LOCAL_TEST_MODE && email.endsWith("@demo.tapiz.local"))
        deps.onboarding().setDone(); deps.auth().logout()
        deps.theme().set(ThemePref.Light)
        LanguageStore(context).set(AppLanguage.SR)
        deps.auth().login(email, "DemoLozinka123!").ok()
    }
    private fun waitTag(tag: String) = compose.waitUntil(30_000) { compose.onAllNodesWithTag(tag, useUnmergedTree = true).fetchSemanticsNodes().isNotEmpty() }
    private fun waitText(text: String) = compose.waitUntil(20_000) { compose.onAllNodesWithText(text).fetchSemanticsNodes().isNotEmpty() }
    private fun open() {
        waitText(CurrentStrings.value.navSettingsTitle)
        compose.onNodeWithText(CurrentStrings.value.navSettingsTitle).performClick()
        waitTag("settings-list")
        compose.onNodeWithTag("settings-list").performScrollToNode(hasTestTag("settings-account-access"))
        // Center the row above floating navigation at every font scale; a fixed swipe can overshoot.
        val list = compose.onNodeWithTag("settings-list").fetchSemanticsNode().boundsInRoot
        val row = compose.onNodeWithTag("settings-account-access").fetchSemanticsNode().boundsInRoot
        compose.onNodeWithTag("settings-list").performSemanticsAction(androidx.compose.ui.semantics.SemanticsActions.ScrollBy) { scroll ->
            scroll(0f, row.center.y - list.center.y)
        }
        compose.onNodeWithTag("settings-account-access").assertIsDisplayed().performClick()
        waitTag("account-access-list")
    }
    private fun clickList(tag: String) {
        compose.onNodeWithTag("account-access-list").performScrollToNode(hasTestTag(tag))
        compose.onNodeWithTag(tag, useUnmergedTree = true).performClick()
    }
    private fun history() {
        compose.onNodeWithTag("account-access-list").performScrollToIndex(0)
        compose.onNodeWithText(CurrentStrings.value.accountAccess.history).performClick()
    }
    private fun input() = compose.onNode(hasSetTextAction() and hasAnyAncestor(hasTestTag("account-access-search")), useUnmergedTree = true)
    private fun capture(name: String) {
        compose.mainClock.advanceTimeBy(500); compose.waitForIdle()
        val instrumentation = androidx.test.platform.app.InstrumentationRegistry.getInstrumentation()
        instrumentation.waitForIdleSync(); instrumentation.uiAutomation.waitForIdle(250, 2_000)
        android.os.SystemClock.sleep(600)
        val bitmap = instrumentation.uiAutomation.takeScreenshot()
        androidx.test.platform.io.PlatformTestStorageRegistry.getInstance().openOutputFile("screenshots/$name.png").use {
            bitmap.compress(android.graphics.Bitmap.CompressFormat.PNG, 100, it)
        }
    }

    @Test fun studentDevicesConfirmCancelRecreateRevokeOneAndOthersThenSearchHistory() {
        login("student01@demo.tapiz.local")
        val current = runBlocking { deps.accountAccess().sessions().ok().single { it.isCurrent } }
        LocalDeviceSession.open("student01@demo.tapiz.local").use { first ->
            LocalDeviceSession.open("student01@demo.tapiz.local", firefox = true).use { second ->
                ActivityScenario.launch(MainActivity::class.java).use { scenario ->
                    open(); waitTag("account-session:${current.id}")
                    compose.onNodeWithTag("account-access-list").performScrollToNode(hasTestTag("account-session:${current.id}"))
                    compose.onNodeWithText(CurrentStrings.value.accountAccess.current).assertIsDisplayed()
                    capture("account-devices-student-light")
                    clickList("account-revoke:${first.id}"); waitTag("destructive-confirm-action")
                    compose.onNodeWithText(CurrentStrings.value.actionCancel).performClick()
                    check(first.status() == 200)
                    clickList("account-revoke:${first.id}"); waitTag("destructive-confirm-action")
                    scenario.recreate(); waitTag("destructive-confirm-action")
                    capture("account-revoke-other-confirmation-light")
                    compose.onNodeWithTag("destructive-confirm-action", useUnmergedTree = true).performClick()
                    compose.waitUntil(20_000) { first.status() == 401 }
                    waitTag("account-access-revoke-others"); clickList("account-access-revoke-others")
                    waitTag("destructive-confirm-action")
                    compose.onNodeWithTag("destructive-confirm-action", useUnmergedTree = true).performClick()
                    compose.waitUntil(20_000) { second.status() == 401 }
                    waitTag("account-session:${current.id}")
                    check(runBlocking { deps.tokens().current() } != null)
                    check(runBlocking { deps.accountAccess().sessions().ok().single().isCurrent })
                    history()
                    val event = runBlocking { deps.accountAccess().history().ok().first() }
                    waitTag("account-sign-in:${event.id}")
                    capture("account-history-student-light")
                    compose.onNodeWithTag("account-access-list").performScrollToIndex(0)
                    input().performTextInput("NoSuchLocalDevice")
                    androidx.test.espresso.Espresso.closeSoftKeyboard()
                    waitText(CurrentStrings.value.searchNoResultsTitle)
                    scenario.recreate(); waitText(CurrentStrings.value.searchNoResultsTitle)
                    input().assertTextEquals("NoSuchLocalDevice")
                    compose.onNodeWithText(CurrentStrings.value.accountAccess.history).assertIsSelected()
                    capture("account-history-empty-search-light")
                    input().performTextClearance(); androidx.test.espresso.Espresso.closeSoftKeyboard()
                    waitTag("account-sign-in:${event.id}")
                    androidx.test.espresso.Espresso.pressBack(); waitTag("settings-list")
                }
            }
        }
    }

    @Test fun assistantDevicesAndHistoryWorkInEnglishDarkTheme() {
        login("asistent@demo.tapiz.local")
        val languages = LanguageStore(context)
        val original = runBlocking { languages.language.first() }
        val current = runBlocking { deps.accountAccess().sessions().ok().single { it.isCurrent } }
        LocalDeviceSession.open("asistent@demo.tapiz.local").use { extra ->
            runBlocking { languages.set(AppLanguage.EN); deps.theme().set(ThemePref.Dark) }
            try {
                ActivityScenario.launch(MainActivity::class.java).use {
                    compose.waitUntil(20_000) { CurrentStrings.value === EnStrings }
                    open(); waitTag("account-session:${current.id}")
                    clickList("account-revoke:${extra.id}"); waitTag("destructive-confirm-action")
                    capture("account-revoke-assistant-english-dark")
                    compose.onNodeWithText(CurrentStrings.value.actionCancel).performClick()
                    check(extra.status() == 200)
                    history()
                    val event = runBlocking { deps.accountAccess().history().ok().first() }
                    waitTag("account-sign-in:${event.id}")
                    capture("account-history-assistant-english-dark")
                }
            } finally { runBlocking { languages.set(original); deps.theme().set(ThemePref.Light) } }
        }
    }

    @Test fun currentDeviceSignOutConfirmsAndReturnsToLoginWithNoCredentials() {
        login("student24@demo.tapiz.local")
        val current = runBlocking { deps.accountAccess().sessions().ok().single { it.isCurrent } }
        ActivityScenario.launch(MainActivity::class.java).use {
            open(); waitTag("account-session:${current.id}")
            clickList("account-revoke:${current.id}"); waitTag("destructive-confirm-action")
            compose.onNodeWithText(CurrentStrings.value.accountAccess.confirmCurrent).assertIsDisplayed()
            capture("account-current-sign-out-confirmation-light")
            compose.onNodeWithTag("destructive-confirm-action", useUnmergedTree = true).performClick()
            waitText(CurrentStrings.value.actionLogin)
            check(runBlocking { deps.tokens().current() } == null)
            check(runBlocking { deps.tokens().currentRefreshToken() } == null)
            capture("account-current-signed-out-light")
        }
    }
}
