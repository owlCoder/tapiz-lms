package rs.tapizlabs.lms

import android.content.Context
import androidx.test.core.app.ApplicationProvider
import dagger.hilt.android.EntryPointAccessors
import kotlinx.coroutines.runBlocking
import okhttp3.RequestBody.Companion.toRequestBody
import okhttp3.HttpUrl.Companion.toHttpUrl
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import org.junit.Assert.*
import org.junit.Before
import org.junit.Test
import rs.tapizlabs.lms.core.Outcome
import rs.tapizlabs.lms.data.local.OnboardingStore
import rs.tapizlabs.lms.data.repository.*

/** Runs only against seeded demo identities on a loopback API, through the real app repositories. */
class LocalApiJourneyTest {
    private lateinit var deps: LocalTestDependencies

    @Before fun localOnly() = runBlocking {
        check(BuildConfig.LOCAL_TEST_MODE) { "Refusing integration tests outside a local test build." }
        val host = java.net.URI(BuildConfig.API_BASE_URL).host
        check(host in setOf("127.0.0.1", "localhost", "10.0.2.2"))
        deps = EntryPointAccessors.fromApplication(ApplicationProvider.getApplicationContext<Context>(), LocalTestDependencies::class.java)
        deps.onboarding().setDone()
        deps.auth().logout()
    }

    private fun <T> Outcome<T>.ok(): T = when (this) {
        is Outcome.Success -> data
        is Outcome.Failure -> error("Local API failure: $message (HTTP $code)")
    }
    private fun writeDemoPdf(file: java.io.File) {
        val document = android.graphics.pdf.PdfDocument()
        try {
            val page = document.startPage(android.graphics.pdf.PdfDocument.PageInfo.Builder(300, 300, 1).create())
            page.canvas.drawText("Android isolated local QA", 20f, 50f, android.graphics.Paint().apply { textSize = 14f })
            document.finishPage(page)
            file.outputStream().use(document::writeTo)
        } finally { document.close() }
    }
    private fun downloadedBytes(url: String): ByteArray {
        val client = okhttp3.OkHttpClient.Builder().addInterceptor(rs.tapizlabs.lms.core.LocalTestNetworkGuard()).followRedirects(false).followSslRedirects(false).build()
        var current = url.toHttpUrl()
        repeat(4) {
            check(current.host in setOf("localhost", "127.0.0.1", "10.0.2.2"))
            client.newCall(okhttp3.Request.Builder().url(current).build()).execute().use { response ->
                if (response.code in setOf(301, 302, 303, 307, 308)) current = requireNotNull(current.resolve(requireNotNull(response.header("Location"))))
                else { assertTrue("Local file download HTTP ${response.code}", response.isSuccessful); return requireNotNull(response.body).bytes() }
            }
        }
        error("Too many local download redirects")
    }
    private suspend fun student() = deps.auth().login("student01@demo.tapiz.local", "DemoLozinka123!").ok()
    private suspend fun assistant() = deps.auth().login("asistent@demo.tapiz.local", "DemoLozinka123!").ok()

    @Test fun assistantTeamLifecycleBulkDuplicatesAndStudentRead(): Unit = runBlocking {
        val identity = deps.auth().login("student02@demo.tapiz.local", "DemoLozinka123!").ok()
        val freeSubjects = deps.student().enrolledSubjects().ok().filter { it.code.startsWith("DEMO-") && deps.learning().team(it.id).ok() == null }.map { it.id }
        deps.auth().logout(); assistant()
        val subject = deps.subjects().subjects(false).ok().first { it.id in freeSubjects }
        val before = deps.teams().teams(subject.id).ok()
        val assigned = before.flatMap { it.members }.map { it.studentId }.toSet()
        val available = deps.subjects().enrolledStudents(subject.id).ok().map { it.student }.filterNot { it.id in assigned }.sortedBy { if (it.fullName == identity.displayName) 0 else 1 }
        assertEquals(identity.displayName, available.first().fullName)
        assertTrue("Need two unassigned DEMO students", available.size >= 2)
        val team = deps.teams().create(subject.id, "Android API QA Tim ${System.currentTimeMillis()}").ok()
        try {
            val added = deps.teams().addMembers(subject.id, team.id, available.take(2).map { it.id }).ok()
            assertEquals(2, added.added.size); assertTrue(added.duplicates.isEmpty())
            assertEquals(2, added.team.members.size)
            deps.auth().logout(); deps.auth().login("student02@demo.tapiz.local", "DemoLozinka123!").ok()
            assertEquals(team.id, deps.learning().team(subject.id).ok()?.id)
            deps.auth().logout(); assistant()
            val duplicate = deps.teams().addMembers(subject.id, team.id, listOf(available.first().id)).ok()
            assertTrue(duplicate.added.isEmpty()); assertEquals(listOf(available.first().id), duplicate.duplicates)
            assigned.firstOrNull()?.let { otherTeamMember ->
                val crossTeam = deps.teams().addMembers(subject.id, team.id, listOf(otherTeamMember)).ok()
                assertTrue(crossTeam.added.isEmpty()); assertEquals(listOf(otherTeamMember), crossTeam.duplicates)
                assertTrue(crossTeam.team.members.none { it.studentId == otherTeamMember })
            }
            val renamed = deps.teams().rename(subject.id, team.id, "Android API QA Tim A & B").ok()
            assertEquals("Android API QA Tim A & B", renamed.name); assertEquals(2, renamed.members.size)
            assertEquals(1, deps.teams().removeMember(subject.id, team.id, available.first().id).ok().members.size)
            val rosterAfter = deps.subjects().enrolledStudents(subject.id).ok().map { it.student.id }.toSet()
            assertTrue(available.take(2).all { it.id in rosterAfter })
            deps.auth().logout(); student()
            assertEquals(403, (deps.teams().create(subject.id, "Forbidden") as Outcome.Failure).code)
            assertEquals(403, (deps.teams().addMembers(subject.id, team.id, listOf(available.first().id)) as Outcome.Failure).code)
            deps.auth().logout(); assistant()
        } finally {
            // Only the team created by this test is removed. Existing DEMO memberships are preserved.
            assistant(); deps.teams().delete(subject.id, team.id).ok()
        }
        assertTrue(deps.teams().teams(subject.id).ok().none { it.id == team.id })
        assertEquals(before.associateBy { it.id }, deps.teams().teams(subject.id).ok().associateBy { it.id })
    }

    @Test fun accountDevicesRevokeOtherBulkCurrentAndRejectForeignOwner(): Unit = runBlocking {
        deps.auth().login("student24@demo.tapiz.local", "DemoLozinka123!").ok()
        assertEquals("student24@demo.tapiz.local", deps.auth().profile().ok().email)
        LocalDeviceSession.open("student24@demo.tapiz.local").use { extra ->
            LocalDeviceSession.open("student23@demo.tapiz.local").use { foreign ->
                val rows = deps.accountAccess().sessions().ok()
                val current = rows.single { it.isCurrent }
                assertEquals("Android app", current.clientName)
                assertTrue(rows.any { it.id == extra.id && !it.isCurrent })
                val history = deps.accountAccess().history().ok()
                assertTrue(history.any { it.device == "Tapiz aplikacija" && it.method == "password" })
                assertTrue(history.map { it.id }.toSet().intersect(foreign.historyIds()).isEmpty())
                assertEquals(403, (deps.accountAccess().revoke(rs.tapizlabs.lms.data.model.DeviceSession(foreign.id)) as Outcome.Failure).code)
                assertEquals(200, foreign.status())
                deps.accountAccess().revoke(rows.single { it.id == extra.id }).ok()
                assertEquals(401, extra.status()); assertEquals(401, extra.refreshStatus())
                LocalDeviceSession.open("student24@demo.tapiz.local").use { second ->
                    LocalDeviceSession.open("student24@demo.tapiz.local", firefox = true).use { third ->
                        deps.accountAccess().revokeOthers().ok()
                        assertEquals(401, second.status()); assertEquals(401, third.status())
                        val remaining = deps.accountAccess().sessions().ok()
                        assertEquals(1, remaining.size); assertEquals(current.id, remaining.single().id)
                        assertTrue(remaining.single().isCurrent)
                    }
                }
                deps.accountAccess().revoke(current).ok()
                assertNull(deps.tokens().current()); assertNull(deps.tokens().currentRefreshToken())
                deps.auth().login("student23@demo.tapiz.local", "DemoLozinka123!").ok()
                assertEquals("student23@demo.tapiz.local", deps.auth().profile().ok().email)
            }
        }
    }

    @Test fun assistantAccountDevicesAndHistoryUseTheSameNativeContracts(): Unit = runBlocking {
        assistant()
        LocalDeviceSession.open("asistent@demo.tapiz.local").use { extra ->
            val rows = deps.accountAccess().sessions().ok()
            assertEquals("Android app", rows.single { it.isCurrent }.clientName)
            assertTrue(deps.accountAccess().history().ok().isNotEmpty())
            deps.accountAccess().revoke(rows.single { it.id == extra.id }).ok()
            assertEquals(401, extra.status()); assertTrue(deps.accountAccess().sessions().ok().any { it.isCurrent })
        }
    }

    @Test fun studentSubjectsAttendanceAndProfile(): Unit = runBlocking {
        student()
        assertTrue(deps.auth().profile().ok().email.orEmpty().endsWith("@demo.tapiz.local"))
        val subjects = deps.student().enrolledSubjects().ok().filter { it.code.startsWith("DEMO-") }
        assertTrue("Seed demo subjects first", subjects.isNotEmpty())
        subjects.forEach { subject ->
            val attendance = deps.student().attendance(subject.id).ok()
            assertTrue(attendance.totalSessions >= attendance.attendedCount)
            assertTrue(deps.student().sessions(subject.id).ok().isNotEmpty())
        }
    }

    @Test fun studentScoresDecodeRealMysqlValues(): Unit = runBlocking {
        student()
        val subjects = deps.scores().subjects().ok()
        assertTrue(subjects.isNotEmpty())
        val sheet = subjects.flatMap { it.sheets }.first()
        assertTrue(deps.scores().sheet(sheet.id).ok().columns.isNotEmpty())
    }

    @Test fun studentSubjectResourcesAndAgenda(): Unit = runBlocking {
        student()
        val subject = deps.student().enrolledSubjects().ok().first { it.code.startsWith("DEMO-") }
        deps.student().materials(subject.id).ok()
        deps.posts().posts(subject.id).ok()
        deps.forms().openForms(subject.id).ok()
        deps.quizzes().quizzes(subject.id).ok()
        deps.officeHours().slots(subject.id).ok()
        deps.officeHours().myBookings().ok()
        deps.agenda().week(refresh = true).ok()
    }

    @Test fun assistantSubjectsRosterScoresAndReports(): Unit = runBlocking {
        assistant()
        val subject = deps.subjects().subjects(false).ok().first { it.code.startsWith("DEMO-") }
        assertTrue(deps.subjects().enrolledStudents(subject.id).ok().isNotEmpty())
        deps.attendance().sessions(subject.id).ok()
        deps.attendance().stats(subject.id).ok()
        val sheet = deps.reads().scoreSheets(subject.id).ok().first()
        deps.reads().scoreSheet(sheet.id).ok()
        deps.reads().forms().ok()
        deps.reports().weekly().ok()
        deps.reports().monthly().ok()
    }

    @Test fun assistantTodoCreateUpdateDelete(): Unit = runBlocking {
        assistant()
        val todo = deps.todos().create("Android local QA ${System.currentTimeMillis()}").ok()
        try {
            deps.todos().update(todo.id, isDone = true).ok()
            assertTrue(deps.todos().list().ok().first { it.id == todo.id }.isDone)
        } finally { deps.todos().delete(todo.id).ok() }
    }

    @Test fun studentScanAssistantRosterAndCloseSession(): Unit = runBlocking {
        assistant()
        val subject = deps.subjects().subjects(false).ok().first { it.code.startsWith("DEMO-") }
        val qr = deps.attendance().generateSession(subject.id, (System.currentTimeMillis() / 1000 % 1_000_000).toInt() + 1000, "Predavanja").ok()
        try {
            val bytes = android.util.Base64.decode(qr.qrDataUrl.substringAfter(','), android.util.Base64.DEFAULT)
            val bitmap = android.graphics.BitmapFactory.decodeByteArray(bytes, 0, bytes.size)
            val pixels = IntArray(bitmap.width * bitmap.height)
            bitmap.getPixels(pixels, 0, bitmap.width, 0, 0, bitmap.width, bitmap.height)
            val source = com.google.zxing.RGBLuminanceSource(bitmap.width, bitmap.height, pixels)
            val payload = com.google.zxing.MultiFormatReader().decode(com.google.zxing.BinaryBitmap(com.google.zxing.common.HybridBinarizer(source))).text
            val token = kotlinx.serialization.json.Json.parseToJsonElement(payload).let {
                (it as kotlinx.serialization.json.JsonObject)["token"].let { value -> (value as kotlinx.serialization.json.JsonPrimitive).content }
            }
            student()
            deps.student().scan(qr.sessionId, token).ok()
            assistant()
            val roster = deps.attendance().sessionRoster(qr.sessionId).ok()
            assertTrue("Accepted QR must appear before the DB flush", roster.isNotEmpty())
        } finally {
            assistant()
            deps.attendance().invalidateSession(subject.id, qr.sessionId).ok()
        }
    }

    @Test fun learningReadsPublishedCardsTeamAndSyllabus(): Unit = runBlocking {
        student()
        assertTrue(deps.learning().attendanceSummary().ok().isNotEmpty())
        val exams = deps.learning().exams().ok()
        assertTrue(exams.any { it.name.startsWith("Android QA") })
        // Fixtures can be attached to either demo subject depending on the existing demo order.
        val fixtureSubject = exams.first { it.name.startsWith("Android QA") }.subjectId
        assertTrue(deps.learning().syllabus(fixtureSubject).ok().isNotEmpty())
        assertNotNull(deps.learning().team(fixtureSubject).ok())
        val published = deps.flashcards().publishedSets(fixtureSubject).ok().first { it.name.startsWith("Android QA") }
        assertTrue(deps.flashcards().cards(published.id, true).ok().isNotEmpty())
    }

    @Test fun examRegistrationConflictConfirmationAndUnregistration(): Unit = runBlocking {
        student()
        val terms = deps.learning().exams().ok().filter { it.name.startsWith("Android QA Ispit") }.sortedBy { it.name }
        assertEquals(2, terms.size)
        terms.filter { it.isRegistered }.forEach { deps.learning().unregisterExam(it.id).ok() }
        try {
            deps.learning().registerExam(terms[0].id).ok()
            val conflict = deps.learning().registerExam(terms[1].id)
            assertTrue(conflict is Outcome.Failure)
            assertEquals("EXAM_TIME_CONFLICT", (conflict as Outcome.Failure).errorCode)
            deps.learning().registerExam(terms[1].id, confirmConflict = true).ok()
            assertEquals(2, deps.learning().exams().ok().count { it.name.startsWith("Android QA Ispit") && it.isRegistered })
        } finally {
            deps.learning().exams().ok().filter { it.name.startsWith("Android QA Ispit") && it.isRegistered }.forEach { deps.learning().unregisterExam(it.id).ok() }
        }
    }

    @Test fun personalFlashcardLifecycle(): Unit = runBlocking {
        student()
        val subject = deps.student().enrolledSubjects().ok().first { it.code.startsWith("DEMO-") }
        val set = deps.flashcards().createSet(subject.id, "Android QA personal ${System.currentTimeMillis()}").ok()
        try {
            deps.flashcards().saveCard(set.id, null, "2 + 2?", "4").ok()
            val card = deps.flashcards().cards(set.id, false).ok().single()
            deps.flashcards().saveCard(set.id, card.id, "3 + 3?", "6").ok()
            assertEquals("6", deps.flashcards().cards(set.id, false).ok().single().answer)
            deps.flashcards().renameSet(set.id, "Android QA renamed").ok()
            assertEquals("Android QA renamed", deps.flashcards().sets().ok().first { it.id == set.id }.name)
            deps.flashcards().deleteCard(set.id, card.id).ok()
            assertTrue(deps.flashcards().cards(set.id, false).ok().isEmpty())
        } finally { deps.flashcards().deleteSet(set.id).ok() }
    }

    @Test fun personalFlashcardsPublicLinkCanBeCreatedReadRevokedAndReplaced(): Unit = runBlocking {
        student()
        val repo = deps.flashcards()
        val subject = deps.student().enrolledSubjects().ok().first { it.code.startsWith("DEMO-") }
        val set = repo.createSet(subject.id, "Android QA share ${System.currentTimeMillis()}").ok()
        val client = okhttp3.OkHttpClient.Builder().addInterceptor(rs.tapizlabs.lms.core.LocalTestNetworkGuard())
            .followRedirects(false).followSslRedirects(false).build()
        fun readPublic(token: String, expected: Int): String {
            val url = BuildConfig.API_BASE_URL.toHttpUrl().newBuilder().addPathSegments("public/flashcard-sets").addPathSegment(token).build()
            return client.newCall(okhttp3.Request.Builder().url(url).build()).execute().use {
                assertEquals(expected, it.code); requireNotNull(it.body).string()
            }
        }
        try {
            repo.saveCard(set.id, null, "Local public question", "Local public answer").ok()
            assertNull(repo.shareLink(set.id).ok())
            val link = repo.createShareLink(set.id).ok()
            assertNull(link.expiresAt)
            assertEquals(link, repo.shareLink(set.id).ok())
            val body = readPublic(link.token, 200)
            assertTrue(body.contains("Local public answer"))
            assertFalse(body.contains("studentId"))
            // Another seeded demo student cannot manage this student's private sharing link.
            deps.auth().logout()
            deps.auth().login("student02@demo.tapiz.local", "DemoLozinka123!").ok()
            assertTrue(repo.shareLink(set.id) is Outcome.Failure)
            assertTrue(repo.revokeShareLink(set.id) is Outcome.Failure)
            deps.auth().logout(); student()
            repo.revokeShareLink(set.id).ok()
            assertNull(repo.shareLink(set.id).ok())
            readPublic(link.token, 404)
            val replacement = repo.createShareLink(set.id).ok()
            assertNotEquals(link.token, replacement.token)
            readPublic(link.token, 404)
            readPublic(replacement.token, 200)
            val expired = repo.createShareLink(set.id, "2020-01-01T00:00:00.000Z").ok()
            assertNotNull(repo.shareLink(set.id).ok()?.expiresAt)
            readPublic(expired.token, 410)
            val renewed = repo.createShareLink(set.id).ok()
            assertNull(renewed.expiresAt)
            readPublic(expired.token, 404)
            readPublic(renewed.token, 200)
        } finally {
            deps.auth().logout(); student()
            repo.revokeShareLink(set.id).ok()
            repo.deleteSet(set.id).ok()
            client.connectionPool.evictAll()
        }
    }

    @Test fun assistantFormStudentSubmissionAndResponseStats(): Unit = runBlocking {
        assistant()
        val subject = deps.subjects().subjects(false).ok().first { it.code.startsWith("DEMO-") }
        val input = FormInput("Android QA form ${System.currentTimeMillis()}", "Local test", subject.id, null, null,
            questions = listOf(QuestionInput(label = "Odgovor", type = "text", required = true, options = emptyList(), position = 0)))
        val id = deps.reads().createForm(input).ok()
        try {
            deps.reads().updateForm(id, input.copy(isActive = true)).ok()
            student()
            val form = deps.forms().formView(id).ok()
            assertNull(deps.forms().myResponse(id).ok())
            val answers = mapOf(form.questions.single().id.toString() to kotlinx.serialization.json.JsonPrimitive("Local answer"))
            deps.forms().submit(id, subject.id, answers).ok()
            assertEquals(answers, deps.forms().myResponse(id).ok()?.answers)
            assistant()
            assertTrue(deps.reads().formResponses(id).ok().responses.isNotEmpty())
            deps.reads().formResponseStats(id).ok()
        } finally { assistant(); deps.reads().deleteForm(id).ok() }
    }

    @Test fun officeHoursCreateBookCancelDelete(): Unit = runBlocking {
        assistant()
        val subject = deps.subjects().subjects(false).ok().first { it.code.startsWith("DEMO-") }
        val start = java.time.OffsetDateTime.now().plusDays(1).withNano(0)
        val slot = deps.officeHours().createSlot(rs.tapizlabs.lms.data.model.SlotFormInput(subject.id, start.toString(), start.plusHours(1).toString(), "Android QA", 2)).ok()
        try {
            student()
            deps.officeHours().book(slot.id, "Android QA").ok()
            assertTrue(deps.officeHours().myBookings().ok().any { it.slotId == slot.id && it.status == "confirmed" })
            deps.officeHours().cancel(slot.id).ok()
            assertFalse(deps.officeHours().myBookings().ok().any { it.slotId == slot.id && it.status == "confirmed" })
        } finally { assistant(); deps.officeHours().deleteSlot(slot.id).ok() }
    }

    @Test fun quizStartDraftSubmitAndResult(): Unit = runBlocking {
        student()
        val subject = deps.learning().exams().ok().first { it.name.startsWith("Android QA") }.subjectId
        val quiz = deps.quizzes().quizzes(subject).ok().first { it.title == "Android QA Kviz" }
        val attempt = deps.quizzes().startAttempt(quiz.id).ok()
        val answers = attempt.questions.associate { q -> q.id to listOf(q.options.first { it.text == "4" }.id) }
        deps.quizzes().saveDraft(attempt.attemptId, answers).ok()
        deps.quizzes().saveLocalDraft(attempt.attemptId, answers)
        assertEquals(answers, deps.quizzes().loadLocalDraft(attempt.attemptId))
        val result = deps.quizzes().submit(attempt.attemptId, answers).ok()
        assertEquals(1.5, result.score, 0.001)
        assertTrue(deps.quizzes().loadLocalDraft(attempt.attemptId).isEmpty())
        assertEquals(result.score, deps.quizzes().result(attempt.attemptId).ok().score, 0.001)
    }

    @Test fun quizHistoryRespectsOwnershipClosingAndDetailedFeedbackPolicy(): Unit = runBlocking {
        student()
        val subject = deps.learning().exams().ok().first { it.name.startsWith("Android QA") }.subjectId
        val quizzes = deps.quizzes().quizzes(subject).ok()
        val closed = quizzes.first { it.title == "Android QA Istorija zatvorena" }
        assertEquals("closed", closed.status)
        val attempts = deps.quizzes().myAttempts(closed.id).ok()
        assertEquals(2, attempts.size)
        assertTrue(attempts.all { it.submittedAt != null && it.maxScore == 1.5 && it.answers.single().points == 1.5 })
        assertEquals(listOf(0.0, 1.5), attempts.map { it.score }.sorted())
        assertTrue(attempts.any { it.answers.single().isCorrect })
        assertTrue(attempts.any { !it.answers.single().isCorrect })
        val deferred = quizzes.first { it.title == "Android QA Odloženi detalji" }
        val hidden = deps.quizzes().myAttempts(deferred.id).ok().single()
        assertEquals(1.5, hidden.score, 0.0)
        assertTrue("The server must withhold detailed answers until closing", hidden.answers.isEmpty())
        assertTrue(deps.quizzes().myAttempts(quizzes.first { it.title == "Android QA Istorija prazna" }.id).ok().isEmpty())
        deps.auth().logout()
        deps.auth().login("student02@demo.tapiz.local", "DemoLozinka123!").ok()
        assertTrue("Another student's history must never be returned", deps.quizzes().myAttempts(closed.id).ok().isEmpty())
    }

    @Test fun assistantScoreWritesAndPartialFailuresRefreshTheSheet(): Unit = runBlocking {
        assistant()
        val subject = deps.subjects().subjects(false).ok().first { it.code.startsWith("DEMO-") }
        val sheetId = deps.reads().scoreSheets(subject.id).ok().first { !it.isLocked }.id
        val sheet = deps.reads().scoreSheet(sheetId).ok()
        val column = sheet.columns.first { it.type == "number" && it.formula.isNullOrBlank() }
        val row = sheet.rows.first()
        val previous = row.computedCells[column.id].orEmpty()
        try {
            deps.reads().setScoreCells(sheetId, row.id, mapOf(column.id to "7.25")).ok()
            assertEquals("7.25", deps.reads().scoreSheet(sheetId).ok().rows.first { it.id == row.id }.computedCells[column.id])
            val partial = deps.reads().setScoreCells(sheetId, row.id, linkedMapOf(column.id to "6.5", Int.MAX_VALUE to "1"))
            assertTrue(partial is Outcome.Failure)
            assertEquals("6.5", deps.reads().scoreSheet(sheetId).ok().rows.first { it.id == row.id }.computedCells[column.id])
        } finally { deps.reads().setScoreCells(sheetId, row.id, mapOf(column.id to previous)).ok() }
    }
    @Test fun postsCreateEditVisibilityPinAndStudentPoll(): Unit = runBlocking {
        assistant()
        val subject = deps.subjects().subjects(false).ok().first { it.code.startsWith("DEMO-") }
        val title = "Android QA temporary ${System.currentTimeMillis()}"
        val content = "<p>Celovit tekst objave: " + "Lokalni demo sadržaj. ".repeat(80) + "</p>"
        val id = deps.posts().save(subject.id, null, title, content, false).ok()
        try {
            assertEquals(content, deps.posts().detail(id).ok().content)
            deps.posts().save(subject.id, id, "$title edited", content, true).ok()
            deps.posts().pin(subject.id, id, true).ok()
            assertNotNull(deps.posts().detail(id).ok().pinnedAt)
            student()
            assertTrue(deps.posts().page(subject.id, 1).ok().posts.any { it.id == id })
            assertEquals(content, deps.posts().detail(id).ok().content)
            val pollPost = deps.posts().page(subject.id, 1).ok().posts.first { it.title == "Android QA Anketa" }
            val poll = requireNotNull(deps.posts().detail(pollPost.id).ok().poll)
            deps.posts().vote(pollPost.id, poll.options.first().id).ok()
            assertEquals(poll.options.first().id, deps.posts().detail(pollPost.id).ok().poll?.myVote)
            assistant()
            deps.posts().publish(subject.id, id, false).ok()
            student()
            assertFalse(deps.posts().page(subject.id, 1).ok().posts.any { it.id == id })
        } finally { assistant(); deps.posts().delete(subject.id, id).ok() }
    }

    @Test fun notificationPreferencesAndSnoozeRoundTrip(): Unit = runBlocking {
        student()
        val initial = deps.notifications().preferences().ok()
        val snooze = deps.notifications().snooze().ok()
        assertTrue(initial.isNotEmpty())
        try {
            val changed = initial.mapIndexed { i, row -> if (i == 0) row.copy(enabled = !row.enabled) else row }
            deps.notifications().savePreferences(changed).ok()
            assertEquals(changed, deps.notifications().preferences().ok())
            deps.notifications().setSnooze(java.time.OffsetDateTime.now().plusHours(1)).ok()
            assertNotNull(deps.notifications().snooze().ok())
            deps.notifications().setSnooze(null).ok()
            assertNull(deps.notifications().snooze().ok())
            deps.notifications().notifications().ok()
        } finally {
            deps.notifications().savePreferences(initial).ok()
            deps.notifications().setSnooze(snooze?.let(java.time.OffsetDateTime::parse)).ok()
        }
        assistant()
        assertTrue(deps.notifications().preferences().ok().isNotEmpty())
    }

    @Test fun academicCalendarBothRolesAndNoTeamNull(): Unit = runBlocking {
        student()
        assertTrue(deps.learning().academicCalendar().ok().any { it.name == "Android QA Nastava" })
        val subjects = deps.student().enrolledSubjects().ok().filter { it.code.startsWith("DEMO-") }
        assertTrue(subjects.any { deps.learning().team(it.id).ok() == null })
        assistant()
        assertTrue(deps.learning().academicCalendar().ok().any { it.name == "Android QA Nastava" })
    }

    @Test fun practicalFileUploadGradeAndDelete(): Unit = runBlocking {
        student()
        val subjects = deps.student().enrolledSubjects().ok().filter { it.code.startsWith("DEMO-") }
        val activity = subjects.flatMap { deps.practical().activities(it.id).ok() }.first { it.title == "Android QA Praktični rad" }
        val full = deps.practical().detail(activity.id).ok()
        assertTrue(full.allowedMimeTypes.contains("application/pdf"))
        val context = ApplicationProvider.getApplicationContext<Context>()
        val file = java.io.File.createTempFile("android-local-qa", ".pdf", context.cacheDir)
        writeDemoPdf(file)
        val before = deps.practical().mySubmission(activity.id).ok()
        val oldIds = before?.files?.map { it.id }.orEmpty()
        var added: rs.tapizlabs.lms.data.model.PracticalFile? = null
        try {
            deps.practical().submit(full, androidx.core.content.FileProvider.getUriForFile(context, "${context.packageName}.fileprovider", file)).ok()
            val mine = requireNotNull(deps.practical().mySubmission(activity.id).ok())
            added = mine.files.first { it.id !in oldIds }
            val localDownload = java.net.URI(deps.practical().download(added.id, true).ok())
            assertTrue(localDownload.host in setOf("localhost", "127.0.0.1"))
            assertArrayEquals(file.readBytes(), downloadedBytes(localDownload.toString()))
            assistant()
            assertTrue(deps.practical().submissions(activity.id).ok().any { it.id == mine.id })
            deps.practical().grade(mine.id, 7.5, "Android QA povratna informacija").ok()
            student()
            assertEquals(7.5, deps.practical().mySubmission(activity.id).ok()?.score)
            assertEquals("Android QA povratna informacija", deps.practical().mySubmission(activity.id).ok()?.comment)
        } finally {
            student(); added?.let { deps.practical().deleteFile(activity.id, it.id).ok() }; file.delete()
        }
    }

    @Test fun rejectedAccessTokenRefreshesAndRetriesWithoutLosingAccount(): Unit = runBlocking {
        student()
        val refresh = requireNotNull(deps.tokens().currentRefreshToken())
        deps.tokens().save("expired.local.qa.token", refresh, "Demo QA", "student")
        val profile = deps.auth().profile().ok()
        assertTrue(profile.email.orEmpty().endsWith("@demo.tapiz.local"))
        assertNotEquals("expired.local.qa.token", deps.tokens().current())
        assertNotEquals(refresh, deps.tokens().currentRefreshToken())
    }

    @Test fun syllabusLinksResolveVisibleMaterialsAndEveryLocalAttachment(): Unit = runBlocking {
        LocalSyllabusFixture(deps).use { fixture ->
            fixture.create()
            deps.auth().logout(); student()
            val week = deps.syllabus().weeks(fixture.subjectId).ok().single { it.id == fixture.weekId }
            assertTrue(week.materialIds.containsAll(listOf(fixture.linked.id, fixture.textOnly.id, fixture.hidden, fixture.deleted)))
            val visible = deps.syllabus().materials(fixture.subjectId, refresh = true).ok()
            assertTrue(visible.any { it.id == fixture.textOnly.id && it.attachments.isEmpty() })
            assertTrue(visible.none { it.id == fixture.hidden || it.id == fixture.deleted })
            assertEquals("Android QA Plan", visible.single { it.id == fixture.linked.id }.folder)
            val files = visible.single { it.id == fixture.linked.id }.attachments
            assertEquals(2, files.size)
            files.forEach { file ->
                val url = deps.materials().download(file.id).ok()
                assertTrue(downloadedBytes(url).decodeToString().startsWith("%PDF"))
            }
        }
    }

    @Test fun assistantMaterialUploadIsVisibleToStudentAndCanBeDeleted(): Unit = runBlocking {
        assistant()
        val subject = deps.subjects().subjects(false).ok().first { it.code.startsWith("DEMO-") }
        val id = deps.materials().save(subject.id, null, "Android QA Materijal ${System.currentTimeMillis()}", "Lokalni opis", "Android QA").ok()
        val file = java.io.File.createTempFile("android-local-material-qa", ".pdf", ApplicationProvider.getApplicationContext<Context>().cacheDir)
        writeDemoPdf(file)
        try {
            deps.materials().upload(subject.id, id, androidx.core.content.FileProvider.getUriForFile(ApplicationProvider.getApplicationContext<Context>(), "${ApplicationProvider.getApplicationContext<Context>().packageName}.fileprovider", file)).ok()
            val attachment = deps.materials().detail(id).ok().attachments.single()
            deps.materials().save(subject.id, id, "Android QA Materijal izmenjen", "Izmenjen opis", "Android QA").ok()
            student()
            assertTrue(deps.materials().page(subject.id, 1).ok().materials.any { it.id == id })
            assertEquals("Izmenjen opis", deps.materials().detail(id).ok().description)
            val url = java.net.URI(deps.materials().download(attachment.id).ok())
            assertTrue(url.host in setOf("127.0.0.1", "localhost"))
            assertArrayEquals(file.readBytes(), downloadedBytes(url.toString()))
            assistant()
            deps.materials().deleteAttachment(subject.id, id, attachment.id).ok()
            assertTrue(deps.materials().detail(id).ok().attachments.isEmpty())
        } finally { assistant(); deps.materials().delete(subject.id, id).ok(); file.delete() }
    }

    @Test fun webQrLoginCanBeConfirmedOnceUsingNewWebHost(): Unit = runBlocking {
        student()
        val http = okhttp3.OkHttpClient.Builder().addInterceptor(rs.tapizlabs.lms.core.LocalTestNetworkGuard()).build()
        val json = kotlinx.serialization.json.Json
        val base = BuildConfig.API_BASE_URL
        val create = okhttp3.Request.Builder().url(base + "auth/qr/generate").post(ByteArray(0).toRequestBody()).build()
        val token = http.newCall(create).execute().use { response ->
            assertTrue(response.isSuccessful)
            json.parseToJsonElement(requireNotNull(response.body).string()).jsonObject.getValue("token").jsonPrimitive.content
        }
        val parsed = rs.tapizlabs.lms.ui.attendance.ScanViewModel.parseLoginToken("https://tapizlms.vercel.app/qr-confirm?token=$token")
        assertEquals(token, parsed)
        deps.auth().qrConfirm(token).ok()
        val poll = okhttp3.Request.Builder().url(base + "auth/qr/poll/$token").build()
        http.newCall(poll).execute().use { response ->
            val body = json.parseToJsonElement(requireNotNull(response.body).string()).jsonObject
            assertEquals("confirmed", body.getValue("status").jsonPrimitive.content)
            assertEquals("student", body.getValue("role").jsonPrimitive.content)
        }
        assertTrue(deps.auth().qrConfirm(token) is Outcome.Failure)
    }

}
