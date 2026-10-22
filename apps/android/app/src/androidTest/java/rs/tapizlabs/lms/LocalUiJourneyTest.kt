package rs.tapizlabs.lms

import android.content.Context
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createEmptyComposeRule
import androidx.test.core.app.ActivityScenario
import androidx.test.core.app.ApplicationProvider
import dagger.hilt.android.EntryPointAccessors
import kotlinx.coroutines.runBlocking
import kotlinx.coroutines.flow.first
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
        try { compose.waitUntil(20_000) { compose.onAllNodesWithText(text).fetchSemanticsNodes().isNotEmpty() } }
        catch (failure: androidx.compose.ui.test.ComposeTimeoutException) {
            capture("failure-wait-for-text")
            throw failure
        }
    }

    private fun waitSelected(text: String) {
        // DataStore writes finish on IO after Compose is idle; wait on the actual selection.
        compose.waitUntil(20_000) { compose.onAllNodes(hasText(text) and isSelected()).fetchSemanticsNodes().isNotEmpty() }
        compose.onNodeWithText(text).assertIsSelected()
    }

    private fun capture(name: String) {
        // Theme system-bar updates use a delayed Compose effect; settle its virtual clock too.
        compose.mainClock.advanceTimeBy(500)
        compose.waitForIdle()
        val instrumentation = androidx.test.platform.app.InstrumentationRegistry.getInstrumentation()
        instrumentation.waitForIdleSync()
        instrumentation.uiAutomation.waitForIdle(250, 2_000)
        // Allow SurfaceFlinger to present the settled Compose frame before the screenshot.
        android.os.SystemClock.sleep(600)
        val bitmap = instrumentation.uiAutomation.takeScreenshot()
        androidx.test.platform.io.PlatformTestStorageRegistry.getInstance().openOutputFile("screenshots/$name.png").use {
            bitmap.compress(android.graphics.Bitmap.CompressFormat.PNG, 100, it)
        }

    }
    private fun assertBottomLabelsFit() {
        val labels = listOf(CurrentStrings.value.navHomeTab, CurrentStrings.value.navScoresTab, CurrentStrings.value.navAttendanceTitle, CurrentStrings.value.navSettingsTitle, CurrentStrings.value.attendanceTabScan)
        labels.forEach { label ->
            compose.onNode(hasText(label) and hasAnyAncestor(hasTestTag("bottom-scan") or hasTestTag("bottom-tab:home") or hasTestTag("bottom-tab:scores") or hasTestTag("bottom-tab:attendance") or hasTestTag("bottom-tab:settings")), useUnmergedTree = true)
                .performSemanticsAction(androidx.compose.ui.semantics.SemanticsActions.GetTextLayoutResult) { getLayout ->
                    val layouts = mutableListOf<androidx.compose.ui.text.TextLayoutResult>()
                    check(getLayout(layouts) && layouts.isNotEmpty())
                    check(layouts.none { it.hasVisualOverflow }) { "Bottom navigation label is clipped: $label, " + layouts.joinToString { "size=${it.size}, input=${it.layoutInput.constraints}, widthOverflow=${it.didOverflowWidth}, heightOverflow=${it.didOverflowHeight}, lines=${it.lineCount}, lastWidth=${it.getLineRight(it.lineCount-1)}" } }
                }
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
                (deps.flashcards().sets() as? Outcome.Success)?.data?.filter { it.name.startsWith("Android UI QA") }?.forEach { deps.flashcards().deleteSet(it.id) }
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
            compose.onNodeWithText(CurrentStrings.value.navHomeTab).assertIsSelected()
            compose.onNode(hasContentDescription(CurrentStrings.value.profileTitle, substring = true) and hasClickAction()).assertExists()
            assertBottomLabelsFit()
            capture("student-home-light")
            compose.onNodeWithText(CurrentStrings.value.navScoresTab).performClick()
            waitFor(CurrentStrings.value.scoresTitle)
            compose.onNodeWithText(CurrentStrings.value.navScoresTab).assertIsSelected()
            compose.onNodeWithText(CurrentStrings.value.scoresTitle).assertIsDisplayed()
            capture("student-scores-light")
            compose.onNodeWithText(CurrentStrings.value.navHomeTab).performClick()
            openTool("subjects")
            waitFor(CurrentStrings.value.navSubjectsSubtitle)
            compose.onNodeWithText(CurrentStrings.value.navSubjectsSubtitle).assertIsDisplayed()
        }
    }

    @Test fun studentScoresShowServerCellsAndCollapseOnlyFromTheHeader() {
        login("student01@demo.tapiz.local")
        val deps = EntryPointAccessors.fromApplication(ApplicationProvider.getApplicationContext<Context>(), LocalTestDependencies::class.java)
        val sheet = runBlocking {
            (deps.scores().subjects() as Outcome.Success).data.filter { it.subject.code.startsWith("DEMO-") }.flatMap { it.sheets }
                .first { ref -> (deps.scores().sheet(ref.id) as Outcome.Success).data.row != null }
        }
        val detail = runBlocking { (deps.scores().sheet(sheet.id) as Outcome.Success).data }
        ActivityScenario.launch(MainActivity::class.java).use {
            waitFor(CurrentStrings.value.navScoresTab)
            compose.onNodeWithText(CurrentStrings.value.navScoresTab).performClick()
            waitTag("score-sheet:${sheet.id}")
            compose.onNodeWithTag("scores-list").performScrollToNode(hasTestTag("score-sheet:${sheet.id}"))
            compose.onNodeWithTag("score-sheet:${sheet.id}").performClick()
            detail.columns.firstOrNull()?.let { column ->
                waitTag("score-cell:${column.id}")
                compose.onNodeWithTag("score-sheet:${sheet.id}").assert(SemanticsMatcher.expectValue(androidx.compose.ui.semantics.SemanticsProperties.StateDescription, CurrentStrings.value.accessibilityExpanded))
                val value = detail.row?.computedCells?.get(column.id).orEmpty().ifBlank { "–" }
                compose.onNode(hasText(value) and hasAnyAncestor(hasTestTag("score-cell:${column.id}")), useUnmergedTree = true).assertExists()
                // Reading/tapping a result is not a collapse gesture.
                compose.onNodeWithTag("score-cell:${column.id}", useUnmergedTree = true).performScrollTo().performTouchInput { click() }
                compose.onNodeWithTag("score-cell:${column.id}", useUnmergedTree = true).assertExists()
                if (detail.columns.any { it.type == "formula" }) compose.onNodeWithTag("score-overview").assertDoesNotExist()
                capture("student-scores-expanded")
            }
            compose.onNodeWithTag("score-sheet:${sheet.id}").performScrollTo().performClick()
            compose.onNodeWithTag("score-sheet:${sheet.id}").assert(SemanticsMatcher.expectValue(androidx.compose.ui.semantics.SemanticsProperties.StateDescription, CurrentStrings.value.accessibilityCollapsed))
        }
    }

    @Test fun languageAndThemeSelectionStayReadableInEnglish() {
        login("student01@demo.tapiz.local")
        val store = rs.tapizlabs.lms.data.local.LanguageStore(ApplicationProvider.getApplicationContext<Context>())
        val original = runBlocking { store.language.first() }
        try {
            ActivityScenario.launch(MainActivity::class.java).use {
                waitFor(CurrentStrings.value.navSettingsTitle)
                compose.onNodeWithText(CurrentStrings.value.navSettingsTitle).performClick()
                compose.onNodeWithText(CurrentStrings.value.languageEnglish).performScrollTo().performClick()
                compose.waitUntil(20_000) { CurrentStrings.value === rs.tapizlabs.lms.ui.i18n.EnStrings }
                compose.onNodeWithText(CurrentStrings.value.languageEnglish).assertIsSelected()
                capture("settings-english")
                compose.onNodeWithText(CurrentStrings.value.themeDark).performScrollTo().performClick()
                waitSelected(CurrentStrings.value.themeDark)
                compose.onNodeWithText(CurrentStrings.value.navHomeTab).performClick().assertIsSelected()
                waitTag("subject-action:Objave")
                assertBottomLabelsFit()
                capture("student-home-english-dark")
                compose.onNodeWithText(CurrentStrings.value.navScoresTab).performClick().assertIsSelected()
                waitFor(CurrentStrings.value.scoresTitle)
            }
        } finally { runBlocking { store.set(original) } }
    }

    @Test fun assistantDashboardAndSubjects() {
        login("asistent@demo.tapiz.local")
        ActivityScenario.launch(MainActivity::class.java).use {
            waitFor(CurrentStrings.value.navSubjectsTab)
            compose.onNodeWithText(CurrentStrings.value.navSubjectsTab).performClick()
            compose.waitUntil(20_000) { compose.onAllNodes(hasText("Demo", substring = true)).fetchSemanticsNodes().isNotEmpty() }
            compose.onNodeWithText(CurrentStrings.value.assistantSubjectsTabActive).assertIsSelected()
            capture("assistant-subjects-active")
            compose.onNodeWithText(CurrentStrings.value.assistantSubjectsTabArchived).performClick().assertIsSelected()
            capture("assistant-subjects-archived")
            compose.onNodeWithText(CurrentStrings.value.assistantSubjectsTabActive).performClick().assertIsSelected()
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

    @Test fun flashcardsSharingCanBeCopiedCancelledRevokedAndRecreated() {
        login("student01@demo.tapiz.local")
        val deps = EntryPointAccessors.fromApplication(ApplicationProvider.getApplicationContext<Context>(), LocalTestDependencies::class.java)
        val subject = runBlocking { (deps.student().enrolledSubjects() as Outcome.Success).data.first { it.code.startsWith("DEMO-") } }
        val set = runBlocking {
            (deps.flashcards().createSet(subject.id, "Android UI QA Share ${System.currentTimeMillis()}") as Outcome.Success).data.also {
                check(deps.flashcards().saveCard(it.id, null, "Share question", "Share answer") is Outcome.Success)
            }
        }
        ActivityScenario.launch(MainActivity::class.java).use { scenario ->
            waitFor(CurrentStrings.value.navScoresTab)
            openTool("flashcards")
            pickSubject("learning-subject-picker", subject.name)
            waitFor(set.name)
            compose.onNodeWithTag("learning-list").performScrollToNode(hasText(set.name))
            compose.onNodeWithText(set.name).performClick()
            waitFor(CurrentStrings.value.learning.showAnswer)
            compose.onNodeWithContentDescription(CurrentStrings.value.learning.setActions).performScrollTo().performClick()
            compose.onNodeWithText(CurrentStrings.value.learning.share).performClick()
            waitTag("flashcards-create-link")
            compose.onNodeWithText(CurrentStrings.value.learning.shareHint).assertIsDisplayed()
            compose.onNodeWithTag("flashcards-create-link").performScrollTo().performClick()
            waitTag("flashcards-share-url")
            val firstLink = runBlocking { (deps.flashcards().shareLink(set.id) as Outcome.Success).data!! }
            val url = firstLink.publicUrl(BuildConfig.WEB_BASE_URL)
            compose.onNodeWithText(url).assertIsDisplayed()
            capture("student-flashcards-sharing")
            scenario.recreate()
            waitTag("flashcards-share-url")
            compose.onNodeWithText(url).assertIsDisplayed()
            compose.onNodeWithTag("flashcards-revoke-link").performScrollTo().performClick()
            waitFor(CurrentStrings.value.learning.revokeTitle)
            capture("student-flashcards-revoke-confirmation")
            compose.onAllNodesWithText(CurrentStrings.value.actionCancel).onLast().performClick()
            compose.onNodeWithText(url).assertIsDisplayed()
            compose.onNodeWithTag("flashcards-revoke-link").performScrollTo().performClick()
            waitTag("destructive-confirm-action")
            compose.onNodeWithTag("destructive-confirm-action").performClick()
            waitTag("flashcards-create-link")
            check(runBlocking { (deps.flashcards().shareLink(set.id) as Outcome.Success).data } == null)
            compose.onNodeWithTag("flashcards-create-link").performScrollTo().performClick()
            waitTag("flashcards-share-url")
            val secondLink = runBlocking { (deps.flashcards().shareLink(set.id) as Outcome.Success).data!! }
            check(secondLink.token != firstLink.token)
            // Back closes the sharing sheet first and preserves the study card beneath it.
            androidx.test.espresso.Espresso.pressBack()
            waitTag("study-card")
            compose.waitUntil(20_000) { compose.onAllNodesWithTag("flashcards-share-url", useUnmergedTree = true).fetchSemanticsNodes().isEmpty() }
            compose.onNodeWithTag("study-card", useUnmergedTree = true).performScrollTo().assertIsDisplayed()
            compose.onNodeWithContentDescription(CurrentStrings.value.learning.setActions).performScrollTo().performClick()
            compose.onNodeWithText(CurrentStrings.value.learning.share).performClick()
            waitTag("flashcards-copy-link")
            compose.onNodeWithTag("flashcards-copy-link").performScrollTo().performClick()
            scenario.onActivity { activity ->
                val clipboard = activity.getSystemService(android.content.ClipboardManager::class.java)
                check(clipboard.primaryClip?.getItemAt(0)?.text.toString() == secondLink.publicUrl(BuildConfig.WEB_BASE_URL))
            }
        }
    }

    @Test fun expiredFlashcardLinkCanBeRenewedInEnglishDarkTheme() {
        login("student01@demo.tapiz.local")
        val context = ApplicationProvider.getApplicationContext<Context>()
        val deps = EntryPointAccessors.fromApplication(context, LocalTestDependencies::class.java)
        val languages = rs.tapizlabs.lms.data.local.LanguageStore(context)
        val previousLanguage = runBlocking { languages.language.first() }
        val subject = runBlocking { (deps.student().enrolledSubjects() as Outcome.Success).data.first { it.code.startsWith("DEMO-") } }
        val set = runBlocking {
            (deps.flashcards().createSet(subject.id, "Android UI QA Expired share") as Outcome.Success).data.also {
                check(deps.flashcards().createShareLink(it.id, "2020-01-01T00:00:00.000Z") is Outcome.Success)
                languages.set(rs.tapizlabs.lms.ui.i18n.AppLanguage.EN)
                deps.theme().set(rs.tapizlabs.lms.data.local.ThemePref.Dark)
            }
        }
        try {
            ActivityScenario.launch(MainActivity::class.java).use {
                compose.waitUntil(20_000) { CurrentStrings.value === rs.tapizlabs.lms.ui.i18n.EnStrings }
                waitFor(CurrentStrings.value.navScoresTab)
                openTool("flashcards")
                pickSubject("learning-subject-picker", subject.name)
                waitFor(set.name)
                compose.onNodeWithTag("learning-list").performScrollToNode(hasText(set.name))
                compose.onNodeWithText(set.name).performClick()
                waitFor(CurrentStrings.value.learning.addCard)
                compose.onNodeWithContentDescription(CurrentStrings.value.learning.setActions).performScrollTo().performClick()
                compose.onNodeWithText(CurrentStrings.value.learning.share).performClick()
                waitTag("flashcards-create-link")
                compose.onNodeWithText(CurrentStrings.value.learning.linkExpired, useUnmergedTree = true).performScrollTo().assertIsDisplayed()
                compose.onNodeWithTag("flashcards-copy-link").assertDoesNotExist()
                capture("student-flashcards-sharing-expired-english-dark")
                compose.onNodeWithTag("flashcards-create-link").performScrollTo().performClick()
                waitTag("flashcards-copy-link")
                compose.onNodeWithTag("flashcards-copy-link").performScrollTo().assertIsDisplayed()
                compose.onNodeWithText(CurrentStrings.value.learning.linkNeverExpires, useUnmergedTree = true).performScrollTo().assertIsDisplayed()
                capture("student-flashcards-sharing-renewed-english-dark")
            }
        } finally {
            runBlocking { languages.set(previousLanguage); deps.theme().set(rs.tapizlabs.lms.data.local.ThemePref.Light) }
        }
    }

    private fun openStudentQuizzes() {
        waitTag("subject-action:Objave")
        pickSubject("home-subject-picker", fixtureSubject())
        compose.onNodeWithTag("student-home-list").performScrollToNode(hasTestTag("subject-action:Kvizovi"))
        compose.onNodeWithTag("student-home-list").performTouchInput { swipeUp(startY = height * 0.8f, endY = height * 0.6f) }
        compose.onNodeWithTag("subject-action:Kvizovi").performClick()
        waitTag("subject-detail-list")
    }
    private fun demoQuizzes() = runBlocking {
        val deps = EntryPointAccessors.fromApplication(ApplicationProvider.getApplicationContext<Context>(), LocalTestDependencies::class.java)
        val subject = (deps.learning().exams() as Outcome.Success).data.first { it.name.startsWith("Android QA") }.subjectId
        (deps.quizzes().quizzes(subject) as Outcome.Success).data
    }

    @Test fun closedQuizHistoryShowsBestScoreAndDetailsWithoutStartingAnAttempt() {
        login("student01@demo.tapiz.local")
        val deps = EntryPointAccessors.fromApplication(ApplicationProvider.getApplicationContext<Context>(), LocalTestDependencies::class.java)
        val quiz = demoQuizzes().first { it.title == "Android QA Istorija zatvorena" }
        val attempts = runBlocking { (deps.quizzes().myAttempts(quiz.id) as Outcome.Success).data }
        val best = attempts.maxBy { it.percentage }
        val incorrect = attempts.first { it.answers.any { answer -> !answer.isCorrect } }
        ActivityScenario.launch(MainActivity::class.java).use { scenario ->
            waitFor(CurrentStrings.value.navScoresTab)
            openStudentQuizzes()
            waitTag("quiz-history-open:${quiz.id}")
            compose.onNodeWithTag("quiz-start:${quiz.id}").assertIsNotEnabled()
            compose.onNodeWithTag("quiz-history-open:${quiz.id}").performScrollTo()
            capture("student-quiz-list")
            compose.onNodeWithTag("quiz-history-open:${quiz.id}").performClick()
            waitTag("quiz-history-best")
            compose.onNode(hasText(CurrentStrings.value.quizScoreFormat("1.5", "1.5")) and hasAnyAncestor(hasTestTag("quiz-history-best")), useUnmergedTree = true).assertIsDisplayed()
            capture("student-quiz-history-best")
            val list = compose.onNodeWithTag("quiz-history-list", useUnmergedTree = true)
            list.performScrollToNode(hasTestTag("quiz-history-toggle:${best.attemptId}"))
            compose.onNodeWithTag("quiz-history-toggle:${best.attemptId}").performClick()
            compose.onNodeWithTag("quiz-history-toggle:${best.attemptId}").assert(SemanticsMatcher.expectValue(androidx.compose.ui.semantics.SemanticsProperties.StateDescription, CurrentStrings.value.accessibilityExpanded))
            list.performScrollToNode(hasTestTag("quiz-history-answer:${best.attemptId}:${best.answers.first().questionId}"))
            capture("student-quiz-history-correct")
            list.performScrollToNode(hasTestTag("quiz-history-toggle:${incorrect.attemptId}"))
            compose.onNodeWithTag("quiz-history-toggle:${incorrect.attemptId}").performClick()
            val answerTag = "quiz-history-answer:${incorrect.attemptId}:${incorrect.answers.first().questionId}"
            list.performScrollToNode(hasTestTag(answerTag))
            compose.onNodeWithText(CurrentStrings.value.quizAnswerIncorrect, useUnmergedTree = true).assertIsDisplayed()
            capture("student-quiz-history-incorrect")
            scenario.recreate()
            waitTag("quiz-history-list")
            compose.onNodeWithTag("quiz-history-list", useUnmergedTree = true).performScrollToNode(hasTestTag(answerTag))
            compose.onNodeWithTag(answerTag, useUnmergedTree = true).assertIsDisplayed()
            androidx.test.espresso.Espresso.pressBack()
            compose.waitUntil(20_000) { compose.onAllNodesWithTag("quiz-history-list", useUnmergedTree = true).fetchSemanticsNodes().isEmpty() }
            compose.onNodeWithTag("quiz-start:${quiz.id}").assertIsNotEnabled()
        }
        check(runBlocking { (deps.quizzes().myAttempts(quiz.id) as Outcome.Success).data.size } == attempts.size)
    }

    @Test fun quizHistoryKeepsDeferredAnswersHiddenAndShowsEmptyStateInEnglishDark() {
        login("student01@demo.tapiz.local")
        val context = ApplicationProvider.getApplicationContext<Context>()
        val deps = EntryPointAccessors.fromApplication(context, LocalTestDependencies::class.java)
        val languages = rs.tapizlabs.lms.data.local.LanguageStore(context)
        val original = runBlocking { languages.language.first() }
        val quizzes = demoQuizzes()
        val deferred = quizzes.first { it.title == "Android QA Odloženi detalji" }
        val empty = quizzes.first { it.title == "Android QA Istorija prazna" }
        runBlocking { languages.set(rs.tapizlabs.lms.ui.i18n.AppLanguage.EN); deps.theme().set(rs.tapizlabs.lms.data.local.ThemePref.Dark) }
        try {
            ActivityScenario.launch(MainActivity::class.java).use {
                compose.waitUntil(20_000) { CurrentStrings.value === rs.tapizlabs.lms.ui.i18n.EnStrings }
                waitFor(CurrentStrings.value.navScoresTab)
                openStudentQuizzes()
                waitTag("quiz-history-open:${deferred.id}")
                compose.onNodeWithTag("quiz-history-open:${deferred.id}").performScrollTo().performClick()
                waitTag("quiz-history-best")
                compose.onNodeWithTag("quiz-history-list", useUnmergedTree = true).performScrollToNode(hasText(CurrentStrings.value.quizHistory.feedbackUnavailable))
                compose.onNodeWithText(CurrentStrings.value.quizHistory.feedbackUnavailable, useUnmergedTree = true).assertIsDisplayed()
                compose.onNodeWithText("Android QA: 2 + 2?", useUnmergedTree = true).assertDoesNotExist()
                capture("student-quiz-history-feedback-hidden-english-dark")
                compose.onNodeWithTag("quiz-history-list", useUnmergedTree = true).performScrollToNode(hasTestTag("quiz-history-refresh"))
                compose.onNodeWithTag("quiz-history-refresh").performClick()
                waitTag("quiz-history-best")
                androidx.test.espresso.Espresso.pressBack()
                compose.waitUntil(20_000) { compose.onAllNodesWithTag("quiz-history-list", useUnmergedTree = true).fetchSemanticsNodes().isEmpty() }
                compose.onNodeWithTag("quiz-history-open:${empty.id}").performScrollTo().performClick()
                waitFor(CurrentStrings.value.quizHistory.empty)
                compose.onNodeWithText(CurrentStrings.value.quizHistory.empty, useUnmergedTree = true).assertIsDisplayed()
                compose.onNodeWithTag("quiz-history-best", useUnmergedTree = true).assertDoesNotExist()
                capture("student-quiz-history-empty-english-dark")
            }
        } finally { runBlocking { languages.set(original); deps.theme().set(rs.tapizlabs.lms.data.local.ThemePref.Light) } }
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
        ActivityScenario.launch(MainActivity::class.java).use { scenario ->
            waitFor(CurrentStrings.value.navSettingsTitle)
            compose.onNodeWithText(CurrentStrings.value.navSettingsTitle).performClick()
            waitFor(CurrentStrings.value.themeDark)
            compose.onNodeWithText(CurrentStrings.value.themeDark).performScrollTo().performClick()
            waitSelected(CurrentStrings.value.themeDark)
            capture("settings-theme-dark")
            compose.onNodeWithText(CurrentStrings.value.navHomeTab).performClick()
            waitFor(CurrentStrings.value.navScoresTab)
            waitTag("subject-action:Objave")
            capture("student-home-dark")
            compose.onNodeWithText(CurrentStrings.value.navSettingsTitle).performClick()
            compose.onNodeWithText(CurrentStrings.value.themeLight).performScrollTo().performClick()
            waitSelected(CurrentStrings.value.themeLight)
            compose.mainClock.advanceTimeBy(1_000)
            var lightBars = false
            compose.waitUntil(5_000) {
                scenario.onActivity { activity -> lightBars = androidx.core.view.WindowCompat.getInsetsController(activity.window, activity.window.decorView).isAppearanceLightStatusBars }
                lightBars
            }
            capture("settings-theme-light")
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

    private fun openAssistantSubjectTool(label: String) {
        waitTag("assistant-subject-ready")
        // Lazy content below the viewport is not composed until the parent is scrolled.
        compose.onNodeWithTag("assistant-subject-detail-list").performScrollToNode(hasText(label))
        compose.onNodeWithText(label).performClick()
    }

    private fun openAssistantTeams() {
        waitTag("assistant-home-list")
        waitFor(CurrentStrings.value.toolsAll)
        compose.onNodeWithTag("assistant-home-list").performScrollToIndex(0)
        compose.onNodeWithText(CurrentStrings.value.toolsAll).assertIsDisplayed().performClick()
        waitTag("feature-hub-list")
        compose.onNodeWithTag("feature-hub-list", useUnmergedTree = true).performScrollToNode(hasTestTag("tool:teams"))
        compose.onNodeWithTag("tool:teams", useUnmergedTree = true).performClick()
        waitTag("team-create")
    }
    private fun teamInput(tag: String) = compose.onNode(hasSetTextAction() and hasAnyAncestor(hasTestTag(tag)), useUnmergedTree = true)
    private fun teamMenu(id: Int, action: String) {
        compose.onNodeWithTag("teams-list").performScrollToNode(hasTestTag("team-$id"))
        compose.onNode(hasContentDescription(CurrentStrings.value.actionMore) and hasAnyAncestor(hasTestTag("team-$id")), useUnmergedTree = true).performClick()
        compose.onNodeWithText(action).performClick()
    }

    @Test fun assistantTeamsCreateBulkAddRenameRemoveAndDeleteWithRecreation() {
        login("asistent@demo.tapiz.local")
        val deps = EntryPointAccessors.fromApplication(ApplicationProvider.getApplicationContext<Context>(), LocalTestDependencies::class.java)
        val subject = runBlocking { (deps.subjects().subjects(false) as Outcome.Success).data.first { it.code.startsWith("DEMO-") } }
        val candidates = runBlocking {
            val assigned = (deps.teams().teams(subject.id) as Outcome.Success).data.flatMap { it.members }.map { it.studentId }.toSet()
            (deps.subjects().enrolledStudents(subject.id) as Outcome.Success).data.map { it.student }.filterNot { it.id in assigned }.take(2)
        }
        check(candidates.size == 2)
        val title = "Android UI QA Tim ${System.currentTimeMillis()}"
        var teamId = 0
        try {
            ActivityScenario.launch(MainActivity::class.java).use { scenario ->
                openAssistantTeams(); pickSubject("teams-subject", subject.name)
                waitTag("team-create"); compose.onNodeWithTag("team-create").performClick()
                teamInput("team-name").performTextInput(title)
                androidx.test.espresso.Espresso.closeSoftKeyboard(); scenario.recreate()
                waitFor(title); teamInput("team-name").assertTextEquals(title)
                compose.onNodeWithTag("team-save", useUnmergedTree = true).performClick()
                compose.waitUntil(20_000) { compose.onAllNodesWithTag("team-name", useUnmergedTree = true).fetchSemanticsNodes().isEmpty() }
                teamId = runBlocking { (deps.teams().teams(subject.id) as Outcome.Success).data.first { it.name == title }.id }
                compose.onNodeWithTag("teams-list").performScrollToNode(hasTestTag("team-$teamId"))
                compose.onNodeWithTag("team-$teamId").performClick(); waitTag("team-add-open")
                compose.onNodeWithTag("team-add-open", useUnmergedTree = true).performClick()
                waitTag("team-student-${candidates.first().id}")
                teamInput("team-student-search").performTextInput(candidates.first().indexLabel!!)
                androidx.test.espresso.Espresso.closeSoftKeyboard()
                compose.onNodeWithTag("team-student-${candidates.first().id}", useUnmergedTree = true).performClick().assertIsOn()
                scenario.recreate(); waitTag("team-student-${candidates.first().id}")
                compose.onNodeWithTag("team-student-${candidates.first().id}", useUnmergedTree = true).assertIsOn()
                teamInput("team-student-search").performTextClearance()
                compose.onNodeWithTag("team-available-list", useUnmergedTree = true).performScrollToNode(hasTestTag("team-student-${candidates.last().id}"))
                compose.onNodeWithTag("team-student-${candidates.last().id}", useUnmergedTree = true).performClick().assertIsOn()
                capture("assistant-teams-member-picker-light")
                compose.onNodeWithTag("team-add-save", useUnmergedTree = true).performClick()
                waitTag("team-members"); waitFor(candidates.first().fullName)
                capture("assistant-teams-members-light")
                compose.onNodeWithTag("team-remove-${candidates.first().id}", useUnmergedTree = true).onChildren().filter(hasClickAction()).onFirst().performClick()
                waitTag("destructive-confirm-action"); compose.onNodeWithText(CurrentStrings.value.actionCancel).performClick()
                waitTag("team-members"); compose.onNodeWithText(candidates.first().fullName).assertIsDisplayed()
                compose.onNodeWithTag("team-remove-${candidates.first().id}", useUnmergedTree = true).onChildren().filter(hasClickAction()).onFirst().performClick()
                waitTag("destructive-confirm-action"); compose.onNodeWithTag("destructive-confirm-action", useUnmergedTree = true).performClick()
                waitTag("team-members")
                compose.waitUntil(20_000) { compose.onAllNodesWithTag("team-remove-${candidates.first().id}", useUnmergedTree = true).fetchSemanticsNodes().isEmpty() }
                androidx.test.espresso.Espresso.pressBack()
                teamMenu(teamId, CurrentStrings.value.actionEdit)
                teamInput("team-name").performTextReplacement("$title A & B")
                androidx.test.espresso.Espresso.closeSoftKeyboard()
                compose.onNodeWithTag("team-save", useUnmergedTree = true).performClick()
                waitFor("$title A & B"); capture("assistant-teams-list-light")
                teamMenu(teamId, CurrentStrings.value.actionDelete)
                waitTag("destructive-confirm-action"); capture("assistant-teams-delete-confirmation-light")
                compose.onNodeWithText(CurrentStrings.value.actionCancel).performClick()
                compose.onNodeWithTag("team-$teamId").assertExists()
                teamMenu(teamId, CurrentStrings.value.actionDelete)
                waitTag("destructive-confirm-action"); compose.onNodeWithTag("destructive-confirm-action", useUnmergedTree = true).performClick()
                compose.waitUntil(20_000) { compose.onAllNodesWithTag("team-$teamId").fetchSemanticsNodes().isEmpty() }
                check(runBlocking { (deps.teams().teams(subject.id) as Outcome.Success).data.none { it.id == teamId } })
            }
        } finally { runBlocking {
            (deps.teams().teams(subject.id) as? Outcome.Success)?.data?.filter { it.name.startsWith(title) }?.forEach { deps.teams().delete(subject.id, it.id) }
        } }
    }

    @Test fun assistantSubjectTeamsShortcutKeepsTheSelectedSubject() {
        login("asistent@demo.tapiz.local")
        val deps = EntryPointAccessors.fromApplication(ApplicationProvider.getApplicationContext<Context>(), LocalTestDependencies::class.java)
        val subject = runBlocking { (deps.subjects().subjects(false) as Outcome.Success).data.last { it.code.startsWith("DEMO-") } }
        ActivityScenario.launch(MainActivity::class.java).use {
            waitFor(CurrentStrings.value.navSubjectsTab)
            compose.onNodeWithText(CurrentStrings.value.navSubjectsTab).performClick()
            waitFor(subject.name); compose.onAllNodesWithText(subject.name).onFirst().performClick()
            openAssistantSubjectTool(CurrentStrings.value.teams.title)
            waitTag("team-create")
            compose.onNode(hasText(subject.name, substring = true) and hasAnyAncestor(hasTestTag("teams-subject")), useUnmergedTree = true).assertIsDisplayed()
            compose.onNodeWithTag("team-create").performClick()
            compose.onNodeWithTag("team-save", useUnmergedTree = true).assertIsNotEnabled()
            teamInput("team-name").performTextInput("   ")
            compose.onNodeWithTag("team-save", useUnmergedTree = true).assertIsNotEnabled()
            androidx.test.espresso.Espresso.closeSoftKeyboard(); androidx.test.espresso.Espresso.pressBack()
            waitTag("team-create")
            capture("assistant-teams-exact-subject-light")
        }
    }

    @Test fun assistantTeamsEnglishDarkPickerAndEmptyMembers() {
        login("asistent@demo.tapiz.local")
        val context = ApplicationProvider.getApplicationContext<Context>()
        val deps = EntryPointAccessors.fromApplication(context, LocalTestDependencies::class.java)
        val languages = rs.tapizlabs.lms.data.local.LanguageStore(context)
        val previousLanguage = runBlocking { languages.language.first() }
        val subject = runBlocking { (deps.subjects().subjects(false) as Outcome.Success).data.first { it.code.startsWith("DEMO-") } }
        val team = runBlocking { (deps.teams().create(subject.id, "Android UI QA English team") as Outcome.Success).data }
        runBlocking { languages.set(rs.tapizlabs.lms.ui.i18n.AppLanguage.EN); deps.theme().set(rs.tapizlabs.lms.data.local.ThemePref.Dark) }
        try {
            ActivityScenario.launch(MainActivity::class.java).use {
                compose.waitUntil(20_000) { CurrentStrings.value === rs.tapizlabs.lms.ui.i18n.EnStrings }
                openAssistantTeams(); pickSubject("teams-subject", subject.name)
                compose.onNodeWithTag("teams-list").performScrollToNode(hasTestTag("team-${team.id}"))
                compose.onNodeWithTag("team-${team.id}").performClick()
                waitFor(CurrentStrings.value.teams.noMembers)
                compose.onNodeWithText(CurrentStrings.value.teams.noMembers).assertIsDisplayed()
                capture("assistant-teams-empty-english-dark")
                compose.onNodeWithTag("team-add-open", useUnmergedTree = true).performClick()
                waitTag("team-student-search"); teamInput("team-student-search").performTextInput("NoSuchDemoStudent")
                androidx.test.espresso.Espresso.closeSoftKeyboard()
                waitFor(CurrentStrings.value.searchNoResultsTitle); capture("assistant-teams-search-empty-english-dark")
                compose.onNodeWithTag("team-add-save", useUnmergedTree = true).assertIsNotEnabled()
            }
        } finally { runBlocking {
            languages.set(previousLanguage); deps.theme().set(rs.tapizlabs.lms.data.local.ThemePref.Light)
            deps.teams().delete(subject.id, team.id)
        } }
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
                openAssistantSubjectTool(CurrentStrings.value.subjectTabPosts)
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

    @Test fun assistantCreatesAndEditsMaterialFromTheUi() = materialJourney(false)
    @Test fun assistantMaterialFolderMoveAndDeleteInEnglishDark() = materialJourney(true)

    private fun materialJourney(english: Boolean) {
        login("asistent@demo.tapiz.local")
        val context = ApplicationProvider.getApplicationContext<Context>()
        val deps = EntryPointAccessors.fromApplication(context, LocalTestDependencies::class.java)
        val languages = rs.tapizlabs.lms.data.local.LanguageStore(context)
        runBlocking {
            languages.set(if (english) rs.tapizlabs.lms.ui.i18n.AppLanguage.EN else rs.tapizlabs.lms.ui.i18n.AppLanguage.SR)
            deps.theme().set(if (english) rs.tapizlabs.lms.data.local.ThemePref.Dark else rs.tapizlabs.lms.data.local.ThemePref.Light)
        }
        val subject = runBlocking { (deps.subjects().subjects(false) as Outcome.Success).data.first { it.code.startsWith("DEMO-") } }
        val title = "Android UI QA Materijal ${System.currentTimeMillis() % 100000}"
        var createdId: Int? = null
        fun detailList() = compose.onNodeWithTag("material-detail-list", useUnmergedTree = true)
        fun edit(titleValue: String, folderValue: String, descriptionValue: String) {
            detailList().performScrollToNode(hasTestTag("material-edit"))
            compose.onNodeWithTag("material-edit", useUnmergedTree = true).performClick()
            compose.onAllNodes(hasSetTextAction()).onFirst().performTextReplacement(titleValue)
            compose.onAllNodes(hasSetTextAction())[1].performTextReplacement(descriptionValue)
            compose.onAllNodes(hasSetTextAction()).onLast().performTextReplacement(folderValue)
            androidx.test.espresso.Espresso.closeSoftKeyboard()
            compose.onAllNodesWithText(CurrentStrings.value.actionSave).onLast().performScrollTo().performClick()
            compose.waitUntil(20_000) { compose.onAllNodesWithText(descriptionValue, substring = true).fetchSemanticsNodes().isNotEmpty() }
            compose.onNodeWithText(descriptionValue, substring = true).assertIsDisplayed()
        }
        try {
            ActivityScenario.launch(MainActivity::class.java).use { scenario ->
                waitFor(CurrentStrings.value.navSubjectsTab)
                compose.onNodeWithText(CurrentStrings.value.navSubjectsTab).performClick()
                waitFor(subject.name)
                compose.onAllNodesWithText(subject.name).onFirst().performClick()
                openAssistantSubjectTool(CurrentStrings.value.subjectTabMaterials)
                waitFor(CurrentStrings.value.materials.create)
                compose.onNodeWithText(CurrentStrings.value.materials.create).performClick()
                compose.onAllNodes(hasSetTextAction()).onFirst().performTextInput(title)
                compose.onAllNodes(hasSetTextAction())[1].performTextInput("Materijal A & B < C > D")
                compose.onAllNodes(hasSetTextAction()).onLast().performTextInput("Android QA")
                androidx.test.espresso.Espresso.closeSoftKeyboard()
                compose.onAllNodesWithText(CurrentStrings.value.actionSave).onLast().performScrollTo().performClick()
                waitFor(CurrentStrings.value.materials.upload)
                compose.onNodeWithText("Materijal A & B < C > D", substring = true).assertIsDisplayed()
                createdId = runBlocking {
                    var page = 1
                    var found: Int? = null
                    do {
                        val result = (deps.materials().page(subject.id, page) as Outcome.Success).data
                        found = result.materials.find { it.title == title }?.id
                        if (found != null || page >= result.totalPages) break
                        page++
                    } while (true)
                    checkNotNull(found)
                }
                val suffix = if (english) "english-dark" else "serbian-light"
                capture("assistant-material-created-$suffix")
                val renamed = "$title izmenjen"
                edit(renamed, "Android QA", "Izmenjen opis A & B < C > D")
                scenario.recreate(); waitTag("material-detail-list")
                compose.onNodeWithText("Izmenjen opis A & B < C > D", substring = true).assertIsDisplayed()
                capture("assistant-material-edited-$suffix")
                androidx.test.espresso.Espresso.pressBack(); waitTag("materials-list")
                compose.onNodeWithTag("materials-list").performScrollToNode(hasTestTag("material-row:$createdId"))
                compose.onNodeWithTag("material-row:$createdId").assertTextContains(renamed).performClick()
                waitTag("material-detail-list")
                edit(renamed, "Android QA Preseljeno", "Materijal u novoj fascikli")
                runBlocking { check((deps.materials().detail(requireNotNull(createdId)) as Outcome.Success).data.folder == "Android QA Preseljeno") }
                capture("assistant-material-folder-moved-$suffix")
                detailList().performScrollToNode(hasTestTag("material-delete"))
                compose.onNodeWithTag("material-delete", useUnmergedTree = true).performClick()
                waitTag("destructive-confirm-action")
                compose.onNodeWithText(CurrentStrings.value.actionCancel).performClick()
                detailList().performScrollToNode(hasTestTag("material-delete"))
                compose.onNodeWithTag("material-delete", useUnmergedTree = true).performClick()
                waitTag("destructive-confirm-action")
                compose.onNodeWithTag("destructive-confirm-action", useUnmergedTree = true).performClick()
                compose.waitUntil(20_000) { compose.onAllNodesWithTag("material-detail-list", useUnmergedTree = true).fetchSemanticsNodes().isEmpty() }
                runBlocking { check(deps.materials().detail(requireNotNull(createdId)) is Outcome.Failure) }
                createdId = null
            }
        } finally { runBlocking {
            createdId?.let { deps.materials().delete(subject.id, it) }
            languages.set(rs.tapizlabs.lms.ui.i18n.AppLanguage.SR)
            deps.theme().set(rs.tapizlabs.lms.data.local.ThemePref.Light)
        } }
    }

}
