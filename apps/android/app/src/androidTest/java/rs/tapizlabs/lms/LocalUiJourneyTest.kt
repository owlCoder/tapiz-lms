package rs.tapizlabs.lms

import android.content.Context
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createEmptyComposeRule
import androidx.test.core.app.ActivityScenario
import androidx.test.core.app.ApplicationProvider
import dagger.hilt.android.EntryPointAccessors
import kotlinx.coroutines.runBlocking
import org.junit.After
import org.junit.Rule
import org.junit.Test
import rs.tapizlabs.lms.core.Outcome
import rs.tapizlabs.lms.ui.i18n.CurrentStrings

class LocalUiJourneyTest {
    @get:Rule val compose = createEmptyComposeRule()

    private fun login(email: String) = runBlocking {
        check(BuildConfig.LOCAL_TEST_MODE)
        val deps = EntryPointAccessors.fromApplication(ApplicationProvider.getApplicationContext<Context>(), LocalTestDependencies::class.java)
        deps.onboarding().setDone()
        deps.theme().set(rs.tapizlabs.lms.data.local.ThemePref.Light)
        deps.auth().logout()
        check(deps.auth().login(email, "DemoLozinka123!") is Outcome.Success)
    }
    private fun waitFor(text: String) {
        compose.waitUntil(20_000) { compose.onAllNodesWithText(text).fetchSemanticsNodes().isNotEmpty() }
    }

    private fun capture(name: String) {
        compose.waitForIdle()
        val instrumentation = androidx.test.platform.app.InstrumentationRegistry.getInstrumentation()
        val bitmap = instrumentation.uiAutomation.takeScreenshot()
        androidx.test.platform.io.PlatformTestStorageRegistry.getInstance().openOutputFile("screenshots/$name.png").use {
            bitmap.compress(android.graphics.Bitmap.CompressFormat.PNG, 100, it)
        }

    }
    private fun waitTag(tag: String) { compose.waitUntil(30_000) { compose.onAllNodesWithTag(tag, useUnmergedTree = true).fetchSemanticsNodes().isNotEmpty() } }
    private fun fixtureSubject() = runBlocking {
        val deps = EntryPointAccessors.fromApplication(ApplicationProvider.getApplicationContext<Context>(), LocalTestDependencies::class.java)
        val exams = (deps.learning().exams() as Outcome.Success).data
        exams.first { it.name == "Android QA Ispit A" }.subjectName
    }
    private fun pickSubject(tag: String, label: String) {
        waitTag(tag)
        compose.onNode(hasAnyAncestor(hasTestTag(tag)) and hasClickAction(), useUnmergedTree = true).performClick()
        compose.onAllNodes(hasText(label, substring = true)).onLast().performClick()
    }
    private fun openTool(id: String) {
        waitTag("subject-action:Objave")
        compose.onNodeWithTag("student-home-list").performScrollToNode(hasText(CurrentStrings.value.toolsAll))
        // Bring the row above the floating navigation before tapping, as a user would.
        compose.onNodeWithTag("student-home-list").performTouchInput { swipeUp(startY = height * 0.8f, endY = height * 0.55f) }
        compose.onNodeWithText(CurrentStrings.value.toolsAll).performClick()
        waitTag("feature-hub-list")
        compose.onNodeWithTag("feature-hub-list", useUnmergedTree = true).performScrollToNode(hasTestTag("tool:$id"))
        compose.onNodeWithTag("tool:$id", useUnmergedTree = true).performClick()
    }
    @After fun cleanUpUiFixtures() = runBlocking {
        if (BuildConfig.LOCAL_TEST_MODE) {
            val deps = EntryPointAccessors.fromApplication(ApplicationProvider.getApplicationContext<Context>(), LocalTestDependencies::class.java)
            if (deps.auth().login("student01@demo.tapiz.local", "DemoLozinka123!") is Outcome.Success) {
                (deps.learning().sets() as? Outcome.Success)?.data?.filter { it.name.startsWith("Android UI QA") }?.forEach { deps.learning().deleteSet(it.id) }
                (deps.learning().exams() as? Outcome.Success)?.data?.filter { it.name.startsWith("Android QA Ispit") && it.isRegistered }?.forEach { deps.learning().unregisterExam(it.id) }
            }
        }
    }

    @Test fun studentBottomNavigationAndTools() {
        login("student01@demo.tapiz.local")
        ActivityScenario.launch(MainActivity::class.java).use {
            waitFor(CurrentStrings.value.navScoresTab)
            waitTag("subject-action:Objave")
            val consultation = compose.onNodeWithTag("subject-action:Konsultacije").fetchSemanticsNode().boundsInRoot
            val practical = compose.onNodeWithTag("subject-action:Prakticni").fetchSemanticsNode().boundsInRoot
            check(kotlin.math.abs(consultation.height - practical.height) < 1f) { "Subject navigation tiles must align even when a label wraps" }
            capture("student-home-light")
            compose.onNodeWithText(CurrentStrings.value.navScoresTab).performClick()
            waitFor(CurrentStrings.value.scoresTitle)
            compose.onNodeWithText(CurrentStrings.value.scoresTitle).assertIsDisplayed()
            capture("student-scores-light")
            compose.onNodeWithText(CurrentStrings.value.navHomeTab).performClick()
            openTool("subjects")
            waitFor(CurrentStrings.value.navSubjectsSubtitle)
            compose.onNodeWithText(CurrentStrings.value.navSubjectsSubtitle).assertIsDisplayed()
        }
    }

    @Test fun assistantDashboardAndSubjects() {
        login("asistent@demo.tapiz.local")
        ActivityScenario.launch(MainActivity::class.java).use {
            waitFor(CurrentStrings.value.navSubjectsTab)
            compose.onNodeWithText(CurrentStrings.value.navSubjectsTab).performClick()
            compose.waitUntil(20_000) { compose.onAllNodes(hasText("Demo", substring = true)).fetchSemanticsNodes().isNotEmpty() }
        }
    }

    @Test fun personalCardsCanBeCreatedAndStudiedFromTheUi() {
        login("student01@demo.tapiz.local")
        ActivityScenario.launch(MainActivity::class.java).use {
            waitFor(CurrentStrings.value.navScoresTab)
            openTool("flashcards")
            waitFor(CurrentStrings.value.learning.createSet)
            compose.onNodeWithText(CurrentStrings.value.learning.createSet).performClick()
            compose.onAllNodes(hasSetTextAction()).onLast().performTextInput("Android UI QA ${System.currentTimeMillis()}")
            compose.onAllNodesWithText(CurrentStrings.value.actionSave).onLast().performScrollTo().performClick()
            waitFor(CurrentStrings.value.learning.addCard)
            compose.onNodeWithText(CurrentStrings.value.learning.addCard).performClick()
            compose.onAllNodes(hasSetTextAction()).onFirst().performTextInput("Android UI QA pitanje")
            compose.onAllNodes(hasSetTextAction()).onLast().performTextInput("Android UI QA odgovor")
            compose.onAllNodesWithText(CurrentStrings.value.actionSave).onLast().performScrollTo().performClick()
            waitFor(CurrentStrings.value.learning.showAnswer)
            compose.onNodeWithText(CurrentStrings.value.learning.showAnswer).performScrollTo().performClick()
            compose.onNodeWithText("Android UI QA odgovor").assertIsDisplayed()
            capture("student-flashcards")
            compose.onNodeWithText(CurrentStrings.value.learning.previous).assertIsNotEnabled()
            compose.onNodeWithText(CurrentStrings.value.actionNext).assertIsNotEnabled()
            compose.onNodeWithText(CurrentStrings.value.learning.editCard).performScrollTo().performClick()
            compose.onAllNodes(hasSetTextAction()).onLast().performTextReplacement("Izmenjen odgovor")
            compose.onAllNodesWithText(CurrentStrings.value.actionSave).onLast().performScrollTo().performClick()
            compose.waitUntil(20_000) { compose.onAllNodes(hasSetTextAction()).fetchSemanticsNodes().isEmpty() }
            waitFor(CurrentStrings.value.learning.showAnswer)
            compose.onNodeWithText(CurrentStrings.value.learning.showAnswer).performScrollTo().performClick()
            compose.onNodeWithText("Izmenjen odgovor").assertIsDisplayed()
            compose.onNodeWithContentDescription(CurrentStrings.value.learning.setActions).performScrollTo().performClick()
            compose.onNodeWithText(CurrentStrings.value.learning.editSet).performClick()
            compose.onAllNodes(hasSetTextAction()).onLast().performTextReplacement("Android UI QA Preimenovan set")
            compose.onAllNodesWithText(CurrentStrings.value.actionSave).onLast().performScrollTo().performClick()
            compose.waitUntil(20_000) { compose.onAllNodes(hasSetTextAction()).fetchSemanticsNodes().isEmpty() }
            waitFor("Android UI QA Preimenovan set")
            androidx.test.espresso.Espresso.pressBack()
            compose.waitUntil(20_000) { compose.onAllNodesWithTag("study-card", useUnmergedTree = true).fetchSemanticsNodes().isEmpty() }
            waitFor("Android UI QA Preimenovan set")
            capture("student-flashcard-sets")
        }
    }

    @Test fun examCanBeRegisteredFromTheUi() {
        login("student01@demo.tapiz.local")
        ActivityScenario.launch(MainActivity::class.java).use {
            waitFor(CurrentStrings.value.navScoresTab)
            openTool("exams")
            pickSubject("learning-subject-picker", fixtureSubject())
            waitFor("Android QA Ispit A")
            compose.onAllNodesWithText(CurrentStrings.value.learning.register).onFirst().performScrollTo().performClick()
            waitTag("confirm-action")
            compose.onNodeWithTag("confirm-action", useUnmergedTree = true).performClick()
            waitFor(CurrentStrings.value.learning.registered)
            compose.onAllNodesWithText(CurrentStrings.value.learning.registered).onFirst().assertIsDisplayed()
            capture("student-exams")
        }
    }

    @Test fun settingsApplyDarkThemeAndRemainNavigable() {
        login("student01@demo.tapiz.local")
        ActivityScenario.launch(MainActivity::class.java).use {
            waitFor(CurrentStrings.value.navSettingsTitle)
            compose.onNodeWithText(CurrentStrings.value.navSettingsTitle).performClick()
            waitFor(CurrentStrings.value.themeDark)
            compose.onNodeWithText(CurrentStrings.value.themeDark).performScrollTo().performClick()
            compose.onNodeWithText(CurrentStrings.value.navHomeTab).performClick()
            waitFor(CurrentStrings.value.navScoresTab)
            waitTag("subject-action:Objave")
            capture("student-home-dark")
            compose.onNodeWithText(CurrentStrings.value.navSettingsTitle).performClick()
            compose.onNodeWithText(CurrentStrings.value.themeLight).performScrollTo().performClick()
        }
    }
    @Test fun studentReadsFullPostAndPracticalWorkNatively() {
        login("student01@demo.tapiz.local")
        ActivityScenario.launch(MainActivity::class.java).use {
            waitFor(CurrentStrings.value.navScoresTab)
            waitTag("subject-action:Objave")
            pickSubject("home-subject-picker", fixtureSubject())
            compose.onNodeWithTag("student-home-list").performScrollToNode(hasTestTag("subject-action:Objave"))
            compose.onNodeWithTag("subject-action:Objave").performClick()
            compose.onNodeWithTag("posts-list").performScrollToNode(hasText("Android QA Objava"))
            compose.onNodeWithText("Android QA Objava").performClick()
            waitFor("Lokalna provera objava i čitljivosti sadržaja.")
            capture("student-post-detail")
        }
        ActivityScenario.launch(MainActivity::class.java).use {
            waitFor(CurrentStrings.value.navScoresTab)
            waitTag("subject-action:Objave")
            pickSubject("home-subject-picker", fixtureSubject())
            compose.onNodeWithTag("student-home-list").performScrollToNode(hasTestTag("subject-action:Prakticni"))
            compose.onNodeWithTag("subject-action:Prakticni").performClick()
            waitFor("Android QA Praktični rad")
            compose.onNodeWithText("Android QA Praktični rad").performClick()
            waitFor(CurrentStrings.value.practical.upload)
            compose.onNodeWithText(CurrentStrings.value.practical.upload).assertIsDisplayed()
            capture("student-practical-work")
        }
    }

    @Test fun studentAcademicCalendarAndNotificationSettingsOpen() {
        login("student01@demo.tapiz.local")
        ActivityScenario.launch(MainActivity::class.java).use {
            waitFor(CurrentStrings.value.navScoresTab)
            openTool("academic-calendar")
            waitFor("Android QA Nastava")
            val deps = EntryPointAccessors.fromApplication(ApplicationProvider.getApplicationContext<Context>(), LocalTestDependencies::class.java)
            val event = runBlocking { (deps.learning().academicCalendar() as Outcome.Success).data.first { it.name == "Android QA Nastava" } }
            val dates = "${rs.tapizlabs.lms.core.DateFormat.date(event.startsAt)} – ${rs.tapizlabs.lms.core.DateFormat.date(event.endsAt)}"
            val titleBounds = compose.onNodeWithText(event.name).fetchSemanticsNode().boundsInRoot
            val dateBounds = compose.onNodeWithText(dates).fetchSemanticsNode().boundsInRoot
            check(dateBounds.top >= titleBounds.bottom) { "Calendar metadata overlaps its title" }
            capture("student-academic-calendar")
        }
        ActivityScenario.launch(MainActivity::class.java).use {
            waitFor(CurrentStrings.value.navSettingsTitle)
            compose.onNodeWithText(CurrentStrings.value.navSettingsTitle).performClick()
            compose.onNodeWithTag("settings-list").performScrollToNode(hasText(CurrentStrings.value.notificationPreferences.title))
            compose.onNodeWithTag("settings-list").performTouchInput { swipeUp(startY = height * 0.8f, endY = height * 0.55f) }
            compose.onNodeWithText(CurrentStrings.value.notificationPreferences.title).performClick()
            waitFor(CurrentStrings.value.notificationPreferences.general)
            compose.onNodeWithText(CurrentStrings.value.notificationPreferences.general).assertIsDisplayed()
            capture("student-notification-preferences")
        }
    }

    @Test fun notificationDraftHasPersistentSaveAndSnoozeDoesNotMarkItSaved() {
        login("student01@demo.tapiz.local")
        val deps = EntryPointAccessors.fromApplication(ApplicationProvider.getApplicationContext<Context>(), LocalTestDependencies::class.java)
        val original = runBlocking { (deps.notifications().preferences() as Outcome.Success).data }
        val originalSnooze = runBlocking { (deps.notifications().snooze() as Outcome.Success).data }
        try {
            ActivityScenario.launch(MainActivity::class.java).use {
                waitFor(CurrentStrings.value.navSettingsTitle)
                compose.onNodeWithText(CurrentStrings.value.navSettingsTitle).performClick()
                compose.onNodeWithTag("settings-list").performScrollToNode(hasText(CurrentStrings.value.notificationPreferences.title))
                compose.onNodeWithTag("settings-list").performTouchInput { swipeUp(startY = height * 0.8f, endY = height * 0.55f) }
                compose.onNodeWithText(CurrentStrings.value.notificationPreferences.title).performClick()
                waitTag("notification-preferences-save")
                compose.onNodeWithTag("notification-preferences-save").assertIsDisplayed().assertIsNotEnabled()
                compose.onAllNodes(isToggleable()).onFirst().performClick()
                waitFor(CurrentStrings.value.notificationPreferences.unsaved)
                compose.onNodeWithTag("notification-preferences-save").assertIsEnabled()
                compose.onNodeWithTag("notification-preferences-list").performScrollToNode(hasText(CurrentStrings.value.notificationPreferences.hour))
                compose.onNodeWithText(CurrentStrings.value.notificationPreferences.hour).performClick()
                waitFor(CurrentStrings.value.notificationPreferences.resume)
                compose.onNodeWithText(CurrentStrings.value.notificationPreferences.unsaved).assertIsDisplayed()
                compose.onNodeWithTag("notification-preferences-save").assertIsEnabled().performClick()
                waitFor(CurrentStrings.value.notificationPreferences.saved)
                compose.onNodeWithTag("notification-preferences-save").assertIsNotEnabled()
                capture("student-notification-preferences-saved")
                check(runBlocking { (deps.notifications().preferences() as Outcome.Success).data } != original)
            }
        } finally { runBlocking {
            check(deps.notifications().savePreferences(original) is Outcome.Success)
            check(deps.notifications().setSnooze(originalSnooze?.let(java.time.OffsetDateTime::parse)) is Outcome.Success)
        } }
    }

    @Test fun loginFormUsesLocalDemoIdentity() {
        runBlocking {
            check(BuildConfig.LOCAL_TEST_MODE)
            val deps = EntryPointAccessors.fromApplication(ApplicationProvider.getApplicationContext<Context>(), LocalTestDependencies::class.java)
            deps.onboarding().setDone()
            deps.auth().logout()
        }
        ActivityScenario.launch(MainActivity::class.java).use {
            waitFor(CurrentStrings.value.actionLogin)
            compose.onAllNodes(hasSetTextAction()).onFirst().performTextInput("student01@demo.tapiz.local")
            compose.onAllNodes(hasSetTextAction()).onLast().performTextInput("DemoLozinka123!")
            compose.onNodeWithText(CurrentStrings.value.actionLogin).performScrollTo().performClick()
            waitFor(CurrentStrings.value.navScoresTab)
            waitTag("subject-action:Objave")
        }
    }

    @Test fun assistantPostDraftSurvivesRecreationAndPreservesSpecialCharacters() {
        login("asistent@demo.tapiz.local")
        val deps = EntryPointAccessors.fromApplication(ApplicationProvider.getApplicationContext<Context>(), LocalTestDependencies::class.java)
        val subject = runBlocking { (deps.subjects().subjects(false) as Outcome.Success).data.first { it.code.startsWith("DEMO-") } }
        val title = "Android UI QA Objava ${System.currentTimeMillis()}"
        val body = "A & B < C > D\nPosle rotacije ostaje isti nacrt."
        try {
            ActivityScenario.launch(MainActivity::class.java).use { scenario ->
                waitFor(CurrentStrings.value.navSubjectsTab)
                compose.onNodeWithText(CurrentStrings.value.navSubjectsTab).performClick()
                waitFor(subject.name)
                compose.onAllNodesWithText(subject.name).onFirst().performClick()
                waitFor(CurrentStrings.value.subjectTabPosts)
                compose.onNodeWithText(CurrentStrings.value.subjectTabPosts).performScrollTo().performClick()
                waitFor(CurrentStrings.value.posts.create)
                compose.onNodeWithText(CurrentStrings.value.posts.create).performClick()
                compose.onAllNodes(hasSetTextAction()).onFirst().performTextInput(title)
                compose.onAllNodes(hasSetTextAction()).onLast().performTextInput(body)
                androidx.test.espresso.Espresso.closeSoftKeyboard()
                scenario.recreate()
                waitFor(title)
                compose.onNode(hasSetTextAction() and hasText(title)).assertExists()
                compose.onNode(hasSetTextAction() and hasText(body)).assertExists()
                compose.onAllNodesWithText(CurrentStrings.value.actionSave).onLast().performScrollTo().performClick()
                compose.waitUntil(20_000) { compose.onAllNodes(hasText(body, substring = true) and hasSetTextAction()).fetchSemanticsNodes().isEmpty() }
                compose.onAllNodes(hasText(body, substring = true)).onLast().assertIsDisplayed()
                capture("assistant-post-detail")
            }
        } finally { runBlocking {
            (deps.posts().page(subject.id, 1) as? Outcome.Success)?.data?.posts?.filter { it.title == title }?.forEach { deps.posts().delete(subject.id, it.id) }
        } }
    }

    @Test fun assistantCreatesAndEditsMaterialFromTheUi() {
        login("asistent@demo.tapiz.local")
        val deps = EntryPointAccessors.fromApplication(ApplicationProvider.getApplicationContext<Context>(), LocalTestDependencies::class.java)
        val subject = runBlocking { (deps.subjects().subjects(false) as Outcome.Success).data.first { it.code.startsWith("DEMO-") } }
        val title = "Android UI QA Materijal ${System.currentTimeMillis()}"
        try {
            ActivityScenario.launch(MainActivity::class.java).use {
                waitFor(CurrentStrings.value.navSubjectsTab)
                compose.onNodeWithText(CurrentStrings.value.navSubjectsTab).performClick()
                waitFor(subject.name)
                compose.onAllNodesWithText(subject.name).onFirst().performClick()
                waitFor(CurrentStrings.value.subjectTabMaterials)
                compose.onNodeWithText(CurrentStrings.value.subjectTabMaterials).performScrollTo().performClick()
                waitFor(CurrentStrings.value.materials.create)
                compose.onNodeWithText(CurrentStrings.value.materials.create).performClick()
                compose.onAllNodes(hasSetTextAction()).onFirst().performTextInput(title)
                compose.onAllNodes(hasSetTextAction())[1].performTextInput("Materijal A & B < C > D")
                compose.onAllNodes(hasSetTextAction()).onLast().performTextInput("Android QA")
                androidx.test.espresso.Espresso.closeSoftKeyboard()
                compose.onAllNodesWithText(CurrentStrings.value.actionSave).onLast().performScrollTo().performClick()
                waitFor(CurrentStrings.value.materials.upload)
                compose.onNodeWithText("Materijal A & B < C > D", substring = true).assertIsDisplayed()
                capture("assistant-material-detail")
            }
        } finally { runBlocking {
            (deps.materials().page(subject.id, 1) as? Outcome.Success)?.data?.materials?.filter { it.title == title }?.forEach { deps.materials().delete(subject.id, it.id) }
        } }
    }

}
