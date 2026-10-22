package rs.tapizlabs.lms

import android.content.Context
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createEmptyComposeRule
import androidx.test.core.app.ActivityScenario
import androidx.test.core.app.ApplicationProvider
import dagger.hilt.android.EntryPointAccessors
import kotlinx.coroutines.runBlocking
import org.junit.Rule
import org.junit.Test
import rs.tapizlabs.lms.core.Outcome
import rs.tapizlabs.lms.data.local.LanguageStore
import rs.tapizlabs.lms.data.local.ThemePref
import rs.tapizlabs.lms.ui.i18n.*

class SyllabusUiTest {
    @get:Rule val compose = createEmptyComposeRule()
    private val context get() = ApplicationProvider.getApplicationContext<Context>()
    private val deps get() = EntryPointAccessors.fromApplication(context, LocalTestDependencies::class.java)
    private fun waitTag(tag: String) = compose.waitUntil(30_000) { compose.onAllNodesWithTag(tag, useUnmergedTree = true).fetchSemanticsNodes().isNotEmpty() }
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
    private fun open(fixture: LocalSyllabusFixture) {
        waitTag("home-subject-picker")
        compose.onNode(hasAnyAncestor(hasTestTag("home-subject-picker")) and hasClickAction(), useUnmergedTree = true).performClick()
        compose.onAllNodes(hasText(fixture.subjectName, substring = true)).onLast().performClick()
        compose.onNodeWithTag("student-home-list").performScrollToNode(hasTestTag("subject-action:@syllabus"))
        val list = compose.onNodeWithTag("student-home-list").fetchSemanticsNode().boundsInRoot
        val row = compose.onNodeWithTag("subject-action:@syllabus").fetchSemanticsNode().boundsInRoot
        compose.onNodeWithTag("student-home-list").performSemanticsAction(androidx.compose.ui.semantics.SemanticsActions.ScrollBy) { it(0f, row.center.y - list.center.y) }
        compose.onNodeWithTag("subject-action:@syllabus").performClick()
        waitTag("syllabus-list")
        compose.onNodeWithTag("syllabus-list").performScrollToNode(hasTestTag("syllabus-material:${fixture.weekId}:${fixture.linked.id}"))
    }
    private fun journey(english: Boolean) {
        check(BuildConfig.LOCAL_TEST_MODE)
        LocalSyllabusFixture(deps).use { fixture ->
            fixture.create()
            runBlocking {
                deps.onboarding().setDone(); deps.auth().logout()
                LanguageStore(context).set(if (english) AppLanguage.EN else AppLanguage.SR)
                deps.theme().set(if (english) ThemePref.Dark else ThemePref.Light)
                check(deps.auth().login("student01@demo.tapiz.local", "DemoLozinka123!") is Outcome.Success)
            }
            try {
                ActivityScenario.launch(MainActivity::class.java).use { scenario ->
                    open(fixture)
                    val suffix = if (english) "english-dark" else "serbian-light"
                    compose.onNodeWithText("Android QA Plan · Neobjavljen materijal").assertDoesNotExist()
                    compose.onNodeWithText("Android QA Plan · Obrisano").assertDoesNotExist()
                    capture("syllabus-linked-weeks-$suffix")
                    compose.onNodeWithTag("syllabus-material:${fixture.weekId}:${fixture.linked.id}").performClick()
                    waitTag("syllabus-material-detail")
                    fixture.linked.attachments.forEach { file ->
                        compose.onNodeWithTag("syllabus-material-detail", useUnmergedTree = true).performScrollToNode(hasTestTag("syllabus-download:${file.id}"))
                        compose.onNodeWithTag("syllabus-download:${file.id}", useUnmergedTree = true).assertIsDisplayed().assertIsEnabled()
                    }
                    capture("syllabus-multiple-attachments-$suffix")
                    scenario.recreate(); waitTag("syllabus-material-detail")
                    compose.onNodeWithTag("syllabus-material-detail", useUnmergedTree = true).performScrollToNode(hasTestTag("syllabus-download:${fixture.linked.attachments.first().id}"))
                    compose.onNodeWithTag("syllabus-download:${fixture.linked.attachments.first().id}", useUnmergedTree = true).assertIsDisplayed()
                    // Exercise the real signed-URL action; intercept only the final external handoff.
                    val launched = java.util.concurrent.atomic.AtomicReference<android.net.Uri>()
                    val instrumentation = androidx.test.platform.app.InstrumentationRegistry.getInstrumentation()
                    val monitor = object : android.app.Instrumentation.ActivityMonitor() {
                        override fun onStartActivity(intent: android.content.Intent): android.app.Instrumentation.ActivityResult? {
                            if (intent.action != android.content.Intent.ACTION_VIEW) return null
                            launched.set(intent.data)
                            return android.app.Instrumentation.ActivityResult(android.app.Activity.RESULT_OK, null)
                        }
                    }
                    instrumentation.addMonitor(monitor)
                    try {
                        compose.onNodeWithTag("syllabus-download:${fixture.linked.attachments.first().id}", useUnmergedTree = true).performClick()
                        compose.waitUntil(20_000) { launched.get() != null }
                        check(launched.get().host in setOf("127.0.0.1", "localhost", "10.0.2.2"))
                    } finally { instrumentation.removeMonitor(monitor) }
                    androidx.test.espresso.Espresso.pressBack(); waitTag("syllabus-list")
                    compose.onNodeWithTag("syllabus-list").performScrollToNode(hasTestTag("syllabus-material:${fixture.weekId}:${fixture.textOnly.id}"))
                    compose.onNodeWithTag("syllabus-material:${fixture.weekId}:${fixture.textOnly.id}").performClick()
                    waitTag("syllabus-material-detail")
                    compose.onNodeWithText(CurrentStrings.value.learning.noAttachments).assertIsDisplayed()
                    capture("syllabus-description-without-files-$suffix")
                    androidx.test.espresso.Espresso.pressBack(); waitTag("syllabus-list")
                    compose.onNodeWithTag("syllabus-list").performScrollToIndex(0)
                    compose.onNodeWithContentDescription(CurrentStrings.value.learning.refresh).performClick()
                    compose.onNodeWithTag("syllabus-list").performScrollToNode(hasTestTag("syllabus-material:${fixture.weekId}:${fixture.linked.id}"))
                }
            } finally { runBlocking { LanguageStore(context).set(AppLanguage.SR); deps.theme().set(ThemePref.Light) } }
        }
    }
    @Test fun studentSyllabusLinkedMaterialsRecreateAndRefreshInSerbianLight() = journey(false)
    @Test fun studentSyllabusLinkedMaterialsAndEmptyFilesInEnglishDark() = journey(true)
}
