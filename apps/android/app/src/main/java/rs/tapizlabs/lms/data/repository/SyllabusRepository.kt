package rs.tapizlabs.lms.data.repository

import dagger.Binds
import dagger.Module
import dagger.hilt.InstallIn
import dagger.hilt.components.SingletonComponent
import rs.tapizlabs.lms.core.AttachmentDownloader
import rs.tapizlabs.lms.core.Outcome
import rs.tapizlabs.lms.data.model.*
import rs.tapizlabs.lms.ui.i18n.CurrentStrings
import javax.inject.Inject

interface SyllabusAccess {
    suspend fun subjects(): Outcome<List<Subject>>
    suspend fun weeks(subjectId: Int): Outcome<List<SyllabusWeek>>
    suspend fun materials(subjectId: Int, refresh: Boolean): Outcome<List<Material>>
    suspend fun openAttachment(id: Int): Outcome<Unit>
}

/** Reuses the subject materials cache; no per-week/detail reads or cached signed URLs. */
class SyllabusRepository @Inject constructor(
    private val learning: LearningRepository, private val student: StudentRepository,
    private val materials: MaterialRepository, private val downloader: AttachmentDownloader,
) : SyllabusAccess {
    override suspend fun subjects() = student.enrolledSubjects()
    override suspend fun weeks(subjectId: Int) = learning.syllabus(subjectId)
    override suspend fun materials(subjectId: Int, refresh: Boolean): Outcome<List<Material>> {
        if (refresh) student.invalidateMaterials(subjectId)
        return student.materials(subjectId)
    }
    override suspend fun openAttachment(id: Int): Outcome<Unit> = when (val result = materials.download(id)) {
        is Outcome.Failure -> result
        is Outcome.Success -> if (downloader.openUrl(result.data)) Outcome.Success(Unit)
            else Outcome.Failure(CurrentStrings.value.errorNoAppToOpenSaved)
    }
}

@Module
@InstallIn(SingletonComponent::class)
interface SyllabusModule {
    @Binds fun syllabusAccess(repo: SyllabusRepository): SyllabusAccess
}
