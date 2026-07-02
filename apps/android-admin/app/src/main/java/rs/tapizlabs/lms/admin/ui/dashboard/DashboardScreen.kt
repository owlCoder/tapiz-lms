package rs.tapizlabs.lms.admin.ui.dashboard

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.systemBarsPadding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.TrendingDown
import androidx.compose.material.icons.automirrored.filled.TrendingUp
import androidx.compose.material.icons.filled.AccountBalanceWallet
import androidx.compose.material.icons.filled.BarChart
import androidx.compose.material.icons.filled.DonutLarge
import androidx.compose.material.icons.filled.PieChart
import androidx.compose.material.icons.filled.Receipt
import androidx.compose.material.icons.filled.Remove
import androidx.compose.material.icons.filled.Schedule
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.rotate
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import rs.tapizlabs.lms.admin.core.DateFormat
import rs.tapizlabs.lms.admin.core.formatMinor
import rs.tapizlabs.lms.admin.ui.components.BarChartEntry
import rs.tapizlabs.lms.admin.ui.components.DonutChart
import rs.tapizlabs.lms.admin.ui.components.DonutSlice
import rs.tapizlabs.lms.admin.ui.components.RoundedBarChart
import rs.tapizlabs.lms.admin.ui.components.SkeletonBox
import rs.tapizlabs.lms.admin.ui.components.StatTile
import rs.tapizlabs.lms.admin.ui.components.TransactionRow
import rs.tapizlabs.lms.admin.ui.components.shortMonthLabel
import rs.tapizlabs.lms.admin.ui.profile.ProfileAvatarButton
import rs.tapizlabs.lms.admin.ui.profile.ProfileViewModel
import rs.tapizlabs.lms.admin.ui.theme.AppColors
import rs.tapizlabs.lms.admin.ui.theme.NavBarClearance
import rs.tapizlabs.lms.admin.ui.theme.ScreenHeader
import rs.tapizlabs.lms.admin.ui.theme.Spacing
import rs.tapizlms.sdk.generated.models.BillingAnalytics200Response

/** Financial analytics home screen — the fintech-dashboard centerpiece of the app. */
@Composable
fun DashboardScreen(
    vm: DashboardViewModel = hiltViewModel(),
    profileVm: ProfileViewModel = hiltViewModel(),
    onOpenProfile: () -> Unit = {},
) {
    val state by vm.uiState.collectAsStateWithLifecycle()
    val profileState by profileVm.uiState.collectAsStateWithLifecycle()

    when {
        state.isLoading && state.data == null -> DashboardSkeleton()
        state.error != null && state.data == null -> {
            Column(
                modifier = Modifier.fillMaxSize().padding(Spacing.xxl),
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.Center,
            ) {
                Text(
                    state.error.orEmpty(),
                    style = MaterialTheme.typography.bodyMedium,
                    color = AppColors.textSecondary,
                    textAlign = androidx.compose.ui.text.style.TextAlign.Center,
                )
                Spacer(Modifier.height(Spacing.md))
                Button(
                    onClick = vm::load,
                    shape = RoundedCornerShape(14.dp),
                    colors = ButtonDefaults.buttonColors(
                        containerColor = AppColors.hero,
                        contentColor = AppColors.onHero,
                    ),
                ) {
                    Text("Pokušaj ponovo", fontWeight = FontWeight.Bold)
                }
            }
        }
        else -> state.data?.let {
            DashboardContent(
                it,
                firstName = profileState.firstName,
                lastName = profileState.lastName,
                onOpenProfile = onOpenProfile,
            )
        }
    }
}

/** Placeholder shape mirroring [DashboardContent]'s layout — header, hero card, stat grid, section cards. */
@Composable
private fun DashboardSkeleton() {
    Column(
        modifier = Modifier
            .fillMaxSize()
            .systemBarsPadding()
            .padding(horizontal = Spacing.xxl),
        verticalArrangement = Arrangement.spacedBy(Spacing.xl),
    ) {
        ScreenHeader("Pregled")
        SkeletonBox(modifier = Modifier.fillMaxWidth().height(140.dp), cornerRadius = 24.dp)
        Row(horizontalArrangement = Arrangement.spacedBy(Spacing.md)) {
            SkeletonBox(modifier = Modifier.weight(1f).height(76.dp), cornerRadius = 20.dp)
            SkeletonBox(modifier = Modifier.weight(1f).height(76.dp), cornerRadius = 20.dp)
        }
        Row(horizontalArrangement = Arrangement.spacedBy(Spacing.md)) {
            SkeletonBox(modifier = Modifier.weight(1f).height(76.dp), cornerRadius = 20.dp)
            SkeletonBox(modifier = Modifier.weight(1f).height(76.dp), cornerRadius = 20.dp)
        }
        SkeletonBox(modifier = Modifier.fillMaxWidth().height(220.dp), cornerRadius = 20.dp)
        SkeletonBox(modifier = Modifier.fillMaxWidth().height(180.dp), cornerRadius = 20.dp)
    }
}

@Composable
private fun DashboardContent(
    data: BillingAnalytics200Response,
    firstName: String?,
    lastName: String?,
    onOpenProfile: () -> Unit,
) {
    val currency = data.currency
    val kpis = data.kpis

    Column(
        modifier = Modifier
            .fillMaxSize()
            .systemBarsPadding()
            .verticalScroll(rememberScrollState())
            .padding(horizontal = Spacing.xxl),
        verticalArrangement = Arrangement.spacedBy(Spacing.xl),
    ) {
        ScreenHeader(
            "Pregled",
            trailing = { ProfileAvatarButton(firstName = firstName, lastName = lastName, onClick = onOpenProfile) },
        )

        HeroBalanceCard(kpis.currentMonthPaidMinor, kpis.momGrowthBps, currency)

        Row(horizontalArrangement = Arrangement.spacedBy(Spacing.md)) {
            StatTile("YTD ukupno", formatMinor(kpis.ytdPaidTotalMinor, currency), modifier = Modifier.weight(1f), decorationIcon = Icons.AutoMirrored.Filled.TrendingUp)
            StatTile("Nenaplaćeno", formatMinor(kpis.outstandingTotalMinor, currency), modifier = Modifier.weight(1f), decorationIcon = Icons.Filled.Receipt)
        }
        Row(horizontalArrangement = Arrangement.spacedBy(Spacing.md)) {
            StatTile("Dospelo", formatMinor(kpis.overdueTotalMinor, currency), modifier = Modifier.weight(1f), decorationIcon = Icons.Filled.Schedule)
            StatTile("Sve vreme", formatMinor(kpis.allTimePaidTotalMinor, currency), modifier = Modifier.weight(1f), decorationIcon = Icons.Filled.AccountBalanceWallet)
        }

        if (data.months.isNotEmpty()) {
            SectionCard(title = "Naplata po mesecima", icon = Icons.Filled.BarChart) {
                RoundedBarChart(
                    entries = data.months.map {
                        BarChartEntry(
                            label = shortMonthLabel(it.month),
                            primaryValue = it.paidTotalMinor.toLong(),
                            secondaryValue = it.issuedTotalMinor.toLong(),
                        )
                    },
                )
            }
        }

        if (data.byPlan.isNotEmpty()) {
            SectionCard(title = "Po planu", icon = Icons.Filled.PieChart) {
                val palette = listOf(AppColors.hero, AppColors.accent, AppColors.variant, AppColors.textSecondary)
                DonutChart(
                    slices = data.byPlan.mapIndexed { index, entry ->
                        DonutSlice(
                            label = entry.plan ?: "Nepoznato",
                            value = entry.paidTotalMinor.toLong(),
                            color = palette[index % palette.size],
                        )
                    },
                )
            }
        }

        if (data.byBoundType.isNotEmpty()) {
            SectionCard(title = "Po tipu institucije", icon = Icons.Filled.DonutLarge) {
                val palette = listOf(AppColors.hero, AppColors.accent)
                DonutChart(
                    slices = data.byBoundType.mapIndexed { index, entry ->
                        DonutSlice(
                            label = when (entry.boundType) {
                                rs.tapizlms.sdk.generated.models.BillingAnalytics200ResponseByBoundTypeInner.BoundType.faculty -> "Fakultet"
                                rs.tapizlms.sdk.generated.models.BillingAnalytics200ResponseByBoundTypeInner.BoundType.university -> "Univerzitet"
                                null -> "Nepoznato"
                            },
                            value = entry.paidTotalMinor.toLong(),
                            color = palette[index % palette.size],
                        )
                    },
                )
            }
        }

        SectionTitle("Nedavno naplaćeno", icon = Icons.Filled.Receipt)

        if (data.recentPaid.isEmpty()) {
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(20.dp))
                    .background(AppColors.card)
                    .border(1.dp, AppColors.border, RoundedCornerShape(20.dp))
                    .padding(Spacing.xxl),
                contentAlignment = Alignment.Center,
            ) {
                Text(
                    "Nema još naplaćenih faktura.",
                    style = MaterialTheme.typography.bodyMedium,
                    color = AppColors.textSecondary,
                )
            }
        } else {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(20.dp))
                    .background(AppColors.card)
                    .border(1.dp, AppColors.border, RoundedCornerShape(20.dp))
                    .padding(horizontal = Spacing.lg),
            ) {
                data.recentPaid.forEachIndexed { index, item ->
                    TransactionRow(
                        buyerName = item.buyerName,
                        subtitle = listOfNotNull(
                            item.plan,
                            when (item.boundType) {
                                rs.tapizlms.sdk.generated.models.BillingAnalytics200ResponseRecentPaidInner.BoundType.faculty -> "Fakultet"
                                rs.tapizlms.sdk.generated.models.BillingAnalytics200ResponseRecentPaidInner.BoundType.university -> "Univerzitet"
                                null -> null
                            },
                        ).joinToString(" · ").ifBlank { item.number ?: "Faktura #${item.id}" },
                        amount = formatMinor(item.totalMinor, item.currency),
                        date = DateFormat.date(item.paidAt),
                    )
                    if (index != data.recentPaid.lastIndex) {
                        HorizontalDivider(color = AppColors.border)
                    }
                }
            }
        }

        Spacer(Modifier.height(NavBarClearance))
    }
}

/** Featured neon-lime hero card — this month's inflow with a MoM growth chip. */
@Composable
private fun HeroBalanceCard(currentMonthPaidMinor: Int, momGrowthBps: Int?, currency: String) {
    val hero = AppColors.hero
    Box(
        modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(24.dp))
            .background(hero)
            .background(
                Brush.linearGradient(
                    listOf(Color.Transparent, AppColors.onHero.copy(alpha = 0.08f)),
                ),
            ),
    ) {
        // Oversized decorative doodles bleeding off the top/bottom-right corners —
        // low-alpha, well behind the text, purely for a "premium" textured feel
        // (same treatment as StatTile's decorationIcon, scaled up for the hero card).
        Icon(
            Icons.Filled.AccountBalanceWallet,
            contentDescription = null,
            tint = AppColors.onHero.copy(alpha = 0.12f),
            modifier = Modifier
                .align(Alignment.TopEnd)
                .offset(x = 18.dp, y = (-18).dp)
                .size(96.dp)
                .rotate(14f),
        )
        Icon(
            Icons.AutoMirrored.Filled.TrendingUp,
            contentDescription = null,
            tint = AppColors.onHero.copy(alpha = 0.10f),
            modifier = Modifier
                .align(Alignment.BottomEnd)
                .offset(x = 12.dp, y = 20.dp)
                .size(72.dp)
                .rotate(-8f),
        )
        Column(modifier = Modifier.padding(Spacing.xxl)) {
            Text(
                "Priliv ovog meseca",
                style = MaterialTheme.typography.labelLarge,
                color = AppColors.onHero.copy(alpha = 0.7f),
            )
            Text(
                formatMinor(currentMonthPaidMinor, currency),
                style = MaterialTheme.typography.displayMedium,
                fontWeight = FontWeight.Bold,
                color = AppColors.onHero,
                modifier = Modifier.padding(top = Spacing.xs),
            )
            Spacer(Modifier.height(Spacing.md))
            MomGrowthChip(momGrowthBps)
        }
    }
}

@Composable
private fun MomGrowthChip(momGrowthBps: Int?) {
    val (icon, label) = when {
        momGrowthBps == null -> Icons.Filled.Remove to "—"
        momGrowthBps >= 0 -> Icons.AutoMirrored.Filled.TrendingUp to ("+" + "%.1f".format(momGrowthBps / 100.0) + "%")
        else -> Icons.AutoMirrored.Filled.TrendingDown to ("%.1f".format(momGrowthBps / 100.0) + "%")
    }
    Row(
        verticalAlignment = Alignment.CenterVertically,
        modifier = Modifier
            .clip(RoundedCornerShape(999.dp))
            .background(AppColors.onHero.copy(alpha = 0.12f))
            .padding(horizontal = Spacing.md, vertical = Spacing.xs),
    ) {
        Icon(icon, contentDescription = null, tint = AppColors.onHero, modifier = Modifier.height(16.dp))
        Text(
            label,
            style = MaterialTheme.typography.labelMedium,
            fontWeight = FontWeight.Bold,
            color = AppColors.onHero,
            modifier = Modifier.padding(start = Spacing.xs),
        )
    }
}

@Composable
private fun SectionCard(title: String, icon: ImageVector, content: @Composable () -> Unit) {
    Column(
        modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(20.dp))
            .background(AppColors.card)
            .border(1.dp, AppColors.border, RoundedCornerShape(20.dp))
            .padding(Spacing.lg),
    ) {
        SectionTitle(title, icon)
        Spacer(Modifier.height(Spacing.md))
        Box(modifier = Modifier.heightIn(min = 1.dp)) { content() }
    }
}

/**
 * Section header shared by dashboard cards and the standalone "Nedavno
 * naplaćeno" list: a tinted icon chip + bold title, giving each section
 * clearer visual weight than a bare label (reference: Boards' SectionHeader).
 */
@Composable
private fun SectionTitle(title: String, icon: ImageVector) {
    Row(verticalAlignment = Alignment.CenterVertically) {
        Box(
            modifier = Modifier
                .size(28.dp)
                .clip(RoundedCornerShape(9.dp))
                .background(AppColors.hero.copy(alpha = 0.14f)),
            contentAlignment = Alignment.Center,
        ) {
            Icon(icon, contentDescription = null, tint = AppColors.hero, modifier = Modifier.size(16.dp))
        }
        Text(
            title,
            style = MaterialTheme.typography.labelLarge,
            fontWeight = FontWeight.Bold,
            color = AppColors.textPrimary,
            modifier = Modifier.padding(start = Spacing.sm),
        )
    }
}
