package rs.tapizlabs.lms.contract

import com.jakewharton.retrofit2.converter.kotlinx.serialization.asConverterFactory
import kotlinx.coroutines.test.runTest
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.mockwebserver.MockResponse
import okhttp3.mockwebserver.MockWebServer
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Before
import org.junit.Test
import retrofit2.Retrofit
import rs.tapizlms.sdk.generated.apis.AttendanceApi
import rs.tapizlms.sdk.generated.apis.SubjectsApi

class AndroidRestContractMockWebServerTest {
    private lateinit var server: MockWebServer
    private lateinit var subjects: SubjectsApi
    private lateinit var attendance: AttendanceApi
    private lateinit var agenda: rs.tapizlms.sdk.generated.apis.AgendaApi

    @Before
    fun setUp() {
        server = MockWebServer().also { it.start() }
        val json = rs.tapizlabs.lms.core.di.NetworkModule.provideJson()
        val retrofit = Retrofit.Builder()
            .baseUrl(server.url("api/"))
            .addConverterFactory(rs.tapizlabs.lms.data.remote.ApiQueryConverters)
            .addConverterFactory(json.asConverterFactory("application/json".toMediaType()))
            .build()
        subjects = retrofit.create(SubjectsApi::class.java)
        attendance = retrofit.create(AttendanceApi::class.java)
        agenda = retrofit.create(rs.tapizlms.sdk.generated.apis.AgendaApi::class.java)
    }

    @After
    fun tearDown() = server.shutdown()

    @Test
    fun `subjects my route keeps current response shape`() = runTest {
        server.enqueue(MockResponse().setResponseCode(200).setBody(subjectJson))

        val response = subjects.subjectGetMy()
        val request = server.takeRequest()

        assertEquals("/api/subjects/my", request.path)
        assertEquals(1, response.body()!!.single().id)
        assertEquals("MAT", response.body()!!.single().code)
        assertEquals(2, response.body()!!.single().weeklyHours["lecture"])
    }

    @Test
    fun `structured error envelope remains available to callers`() = runTest {
        server.enqueue(
            MockResponse()
                .setResponseCode(409)
                .setHeader("Content-Type", "application/json")
                .setBody("""{"code":"SUBJECT_CONFLICT","message":"conflict"}"""),
        )

        val response = subjects.subjectGetMy()

        assertEquals(409, response.code())
        assertEquals("SUBJECT_CONFLICT", response.errorBody()!!.string().let { Regex("\\\"code\\\":\\\"([^\\\"]+)").find(it)!!.groupValues[1] })
    }

    @Test
    fun `live attendance roster reads the chosen session and pending student projection`() = runTest {
        server.enqueue(MockResponse().setResponseCode(200).setBody("""[{"student":{"id":9,"firstName":"Ana","lastName":"Test","indexNumber":61,"enrollmentYear":2026,"smer":"PR"},"recordedAt":"2026-10-18T12:00:00Z"}]"""))
        val response = attendance.attendanceSessionRoster(42)
        assertEquals("/api/attendance/session-roster/42", server.takeRequest().path)
        assertEquals(9, response.body()!!.single().student.id)
        assertEquals(61, response.body()!!.single().student.indexNumber)
    }

    @Test
    fun `agenda generated client preserves nullable fields and typed targets`() = runTest {
        server.enqueue(MockResponse().setResponseCode(200).setBody("""{"start":"2026-10-18T00:00:00Z","end":"2026-10-25T00:00:00Z","items":[{"id":"form:7","kind":"form","title":"Anketa","subjectId":4,"subjectName":"Predmet / 2026","startsAt":"2026-10-19T10:00:00Z","endsAt":null,"status":"open","location":null,"target":{"type":"form","entityId":7,"subjectId":4}}]}"""))
        val response = agenda.agendaMy(java.time.OffsetDateTime.parse("2026-10-18T00:00:00+02:00"), java.time.OffsetDateTime.parse("2026-10-25T00:00:00+02:00"))
        val request = server.takeRequest()
        assertEquals("/api/agenda/my", request.requestUrl!!.encodedPath)
        assertEquals("2026-10-18T00:00:00+02:00", request.requestUrl!!.queryParameter("start"))
        assertEquals(7, response.body()!!.items.single().target.entityId)
        assertEquals(null, response.body()!!.items.single().endsAt)
    }

    @Test
    fun `student profile accepts the API numeric group and decimal bodies stay numeric`() = runTest {
        server.enqueue(MockResponse().setResponseCode(200).setBody("""{"email":"fixture@example.test","firstName":"Ana","lastName":"Test","grupa":1,"createdAt":"2026-10-18T00:00:00Z"}"""))
        val json = rs.tapizlabs.lms.core.di.NetworkModule.provideJson()
        val api = Retrofit.Builder().baseUrl(server.url("api/")).addConverterFactory(json.asConverterFactory("application/json".toMediaType())).build().create(rs.tapizlms.sdk.generated.apis.AuthApi::class.java)
        assertEquals(java.math.BigDecimal.ONE, api.authGetStudentProfile().body()!!.grupa)
        assertEquals("123.45", json.encodeToString(rs.tapizlabs.lms.data.remote.ApiDecimalSerializer, java.math.BigDecimal("123.45")))
        assertEquals("\"2026-10-18T00:00:00+02:00\"", json.encodeToString(rs.tapizlabs.lms.data.remote.ApiDateTimeSerializer, java.time.OffsetDateTime.parse("2026-10-18T00:00+02:00")))
    }

    private companion object {
        val subjectJson = """
            [{
              "id": 1, "name": "Matematika", "code": "MAT", "academicYear": "2025/26",
              "sortOrder": 1, "absenceThreshold": 3, "sessionTypeLimits": {},
              "weeklyHours": {"lecture": 2}, "studyProgramId": 42, "minAttendancePct": null,
              "qrRotateIntervalSec": null, "isActive": true, "allowSelfEnrollment": false,
              "smer": "", "createdAt": "2026-01-01T00:00:00.000Z", "enrollCode": null,
              "assistant": null
            }]
        """.trimIndent()
    }
}
