package rs.tapizlabs.lms.data.repository

import dagger.Binds
import dagger.Module
import dagger.Provides
import dagger.hilt.InstallIn
import dagger.hilt.components.SingletonComponent
import retrofit2.HttpException
import retrofit2.Response
import rs.tapizlabs.lms.core.Outcome
import rs.tapizlabs.lms.core.apiCall
import rs.tapizlabs.lms.data.model.*
import rs.tapizlms.sdk.generated.apis.AuthApi
import java.util.UUID
import javax.inject.Inject
import javax.inject.Singleton

fun interface SessionCleaner { suspend fun clear() }

interface AccountAccess {
    suspend fun sessions(): Outcome<List<DeviceSession>>
    suspend fun history(): Outcome<List<SignInEvent>>
    suspend fun revoke(session: DeviceSession): Outcome<Unit>
    suspend fun revokeOthers(): Outcome<Unit>
}

/** Security activity always reads live state; no disk or cross-screen response cache. */
@Singleton
class AccountAccessRepository @Inject constructor(
    private val api: AuthApi, private val localSession: SessionCleaner,
) : AccountAccess {
    private fun <T> Response<T>.required(): T {
        if (!isSuccessful) throw HttpException(this)
        return requireNotNull(body())
    }
    override suspend fun sessions(): Outcome<List<DeviceSession>> = apiCall {
        api.authListActiveSessions().required().map { it.toDeviceSession() }
    }
    override suspend fun history(): Outcome<List<SignInEvent>> = apiCall {
        api.authSignInHistory().required().map { it.toSignInEvent() }
    }
    override suspend fun revoke(session: DeviceSession): Outcome<Unit> = apiCall {
        api.authRevokeActiveSession(UUID.fromString(session.id)).required(); Unit
    }.onSuccess { if (session.isCurrent) localSession.clear() }
    override suspend fun revokeOthers(): Outcome<Unit> = apiCall {
        api.authRevokeOtherActiveSessions().required(); Unit
    }
}

@Module
@InstallIn(SingletonComponent::class)
interface AccountAccessModule {
    @Binds fun accountAccess(repo: AccountAccessRepository): AccountAccess
    companion object {
        @Provides fun sessionCleaner(auth: AuthRepository): SessionCleaner = SessionCleaner { auth.logout() }
    }
}
