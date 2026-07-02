package rs.tapizlabs.lms.admin.data.repository

import dagger.Binds
import dagger.Module
import dagger.hilt.InstallIn
import dagger.hilt.components.SingletonComponent
import dagger.multibindings.IntoSet
import dagger.multibindings.Multibinds

/**
 * Collects every [ClearableCache] repository into a `Set<ClearableCache>` so a
 * future SessionManager can clear them all on logout without a hand-maintained
 * list. `@Multibinds` declares the (possibly-empty) set so it can still be
 * injected even with zero bindings. Add `@Binds @IntoSet` entries here as
 * cached repositories are introduced.
 */
@Module
@InstallIn(SingletonComponent::class)
interface CacheModule {
    @Multibinds
    fun clearableCaches(): Set<ClearableCache>

    @Binds
    @IntoSet
    fun bindBillingRepository(repo: BillingRepository): ClearableCache
}
