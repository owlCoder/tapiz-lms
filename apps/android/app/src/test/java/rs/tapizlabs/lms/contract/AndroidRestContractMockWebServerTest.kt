package rs.tapizlabs.lms.contract

import com.jakewharton.retrofit2.converter.kotlinx.serialization.asConverterFactory
import kotlinx.coroutines.test.runTest
import kotlinx.serialization.json.Json
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.mockwebserver.MockResponse
import okhttp3.mockwebserver.MockWebServer
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Before
import org.junit.Test
import retrofit2.Retrofit
import rs.tapizlms.sdk.generated.apis.SubjectsApi

class AndroidRestContractMockWebServerTest {
    private lateinit var server: MockWebServer
    private lateinit var subjects: SubjectsApi

    @Before
    fun setUp() {
        server = MockWebServer().also { it.start() }
        val json = Json { ignoreUnknownKeys = true; explicitNulls = false }
        val retrofit = Retrofit.Builder()
            .baseUrl(server.url("api/"))
            .addConverterFactory(json.asConverterFactory("application/json".toMediaType()))
            .build()
        subjects = retrofit.create(SubjectsApi::class.java)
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
