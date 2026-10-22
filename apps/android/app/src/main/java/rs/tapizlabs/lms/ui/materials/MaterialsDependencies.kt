package rs.tapizlabs.lms.ui.materials

import dagger.Binds
import dagger.Module
import dagger.Provides
import dagger.hilt.InstallIn
import dagger.hilt.components.SingletonComponent
import kotlinx.coroutines.flow.first
import rs.tapizlabs.lms.core.AttachmentDownloader
import rs.tapizlabs.lms.data.repository.AuthRepository
import rs.tapizlabs.lms.data.repository.MaterialAccess
import rs.tapizlabs.lms.data.repository.MaterialRepository

interface MaterialsEnvironment {
    suspend fun isManager(): Boolean
    fun openUrl(url: String): Boolean
}

@Module
@InstallIn(SingletonComponent::class)
interface MaterialsModule {
    @Binds fun materialAccess(repo: MaterialRepository): MaterialAccess
    companion object {
        @Provides fun environment(auth: AuthRepository, downloader: AttachmentDownloader): MaterialsEnvironment = object : MaterialsEnvironment {
            override suspend fun isManager() = auth.role.first() == "assistant"
            override fun openUrl(url: String) = downloader.openUrl(url)
        }
    }
}
