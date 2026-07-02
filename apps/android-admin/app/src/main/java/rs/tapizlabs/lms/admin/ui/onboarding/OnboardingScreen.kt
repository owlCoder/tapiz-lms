package rs.tapizlabs.lms.admin.ui.onboarding

import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.slideInHorizontally
import androidx.compose.animation.slideOutHorizontally
import androidx.compose.animation.togetherWith
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.systemBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.pager.HorizontalPager
import androidx.compose.foundation.pager.rememberPagerState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.automirrored.filled.ArrowForward
import androidx.compose.material.icons.automirrored.filled.OpenInNew
import androidx.compose.material.icons.filled.Check
import androidx.compose.material.icons.filled.Gavel
import androidx.compose.material.icons.filled.Language
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalUriHandler
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import kotlinx.coroutines.launch
import rs.tapizlabs.lms.admin.R
import rs.tapizlabs.lms.admin.core.findActivity
import rs.tapizlabs.lms.admin.data.local.AppLanguage
import rs.tapizlabs.lms.admin.ui.theme.AdminGlowBackground
import rs.tapizlabs.lms.admin.ui.theme.AppColors
import rs.tapizlabs.lms.admin.ui.theme.Spacing
import rs.tapizlabs.lms.admin.ui.theme.TapizAdminWordmark
import rs.tapizlabs.lms.admin.ui.theme.TapizLogo

private const val PRIVACY_POLICY_URL = "https://tapiz.site/privacy-policy"

private data class OnboardingPage(
    val title: String,
    val description: String,
    val chip: String,
    /** Semantically-matching Compose-drawn illustration for this page. */
    val illustration: @Composable () -> Unit,
)

@Composable
private fun onboardingPages(): List<OnboardingPage> = listOf(
    OnboardingPage(
        title = stringResource(R.string.onboarding_page1_title),
        description = stringResource(R.string.onboarding_page1_description),
        chip = stringResource(R.string.onboarding_tag_analytics),
        illustration = { AnalyticsIllustration() },
    ),
    OnboardingPage(
        title = stringResource(R.string.onboarding_page2_title),
        description = stringResource(R.string.onboarding_page2_description),
        chip = stringResource(R.string.onboarding_tag_licenses),
        illustration = { LicenseIllustration() },
    ),
    OnboardingPage(
        title = stringResource(R.string.onboarding_page3_title),
        description = stringResource(R.string.onboarding_page3_description),
        chip = stringResource(R.string.onboarding_tag_control),
        illustration = { ControlIllustration() },
    ),
)

private enum class OnboardingStep { Language, Terms, Pages }

/**
 * First-launch flow: 1) language choice (persisted immediately), 2) terms of
 * service — must be accepted to continue, 3) the feature intro pager. Same
 * shape as the other Tapiz Android apps (Boards/Whiteboard/Student).
 */
@Composable
fun OnboardingScreen(
    onFinished: () -> Unit,
    vm: OnboardingViewModel = hiltViewModel(),
) {
    var step by rememberSaveable { mutableStateOf(OnboardingStep.Language) }
    val language by vm.language.collectAsStateWithLifecycle()
    val context = LocalContext.current

    AdminGlowBackground {
        AnimatedContent(
            targetState = step,
            transitionSpec = {
                val forward = targetState.ordinal >= initialState.ordinal
                val dir = if (forward) 1 else -1
                (slideInHorizontally(tween(220)) { it / 3 * dir } + fadeIn(tween(220)))
                    .togetherWith(slideOutHorizontally(tween(160)) { -it / 3 * dir } + fadeOut(tween(160)))
            },
            label = "onboarding_step",
        ) { current ->
            when (current) {
                OnboardingStep.Language -> LanguageStep(
                    language = language,
                    onSelect = { picked ->
                        vm.setLanguage(picked) { context.findActivity()?.recreate() }
                    },
                    onNext = { step = OnboardingStep.Terms },
                )
                OnboardingStep.Terms -> TermsStep(
                    language = language,
                    onBack = { step = OnboardingStep.Language },
                    onAccept = { step = OnboardingStep.Pages },
                )
                OnboardingStep.Pages -> PagesStep(
                    onFinished = { vm.completeOnboarding(onFinished) },
                )
            }
        }
    }
}

// ---------------------------------------------------------------------------
// Step 1 — language
// ---------------------------------------------------------------------------

@Composable
private fun LanguageStep(
    language: AppLanguage,
    onSelect: (AppLanguage) -> Unit,
    onNext: () -> Unit,
) {
    Column(
        modifier = Modifier
            .fillMaxSize()
            .systemBarsPadding()
            .padding(horizontal = Spacing.xxl, vertical = Spacing.lg),
        horizontalAlignment = Alignment.CenterHorizontally,
    ) {
        Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.fillMaxWidth()) {
            TapizLogo(size = 36.dp)
            Spacer(Modifier.width(Spacing.sm))
            TapizAdminWordmark()
        }
        Column(
            modifier = Modifier.weight(1f).widthIn(max = 460.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.Center,
        ) {
            StepIconChip(Icons.Filled.Language)
            Spacer(Modifier.height(Spacing.xl))
            Text(
                stringResource(R.string.onboarding_language_title),
                style = MaterialTheme.typography.displayMedium,
                color = AppColors.textPrimary,
                textAlign = TextAlign.Center,
            )
            Spacer(Modifier.height(Spacing.md))
            Text(
                stringResource(R.string.onboarding_language_subtitle),
                style = MaterialTheme.typography.bodyMedium,
                color = AppColors.textSecondary,
                textAlign = TextAlign.Center,
            )
            Spacer(Modifier.height(Spacing.xl))
            LanguageOptionRow(
                label = stringResource(R.string.onboarding_lang_sr),
                selected = language == AppLanguage.Serbian,
                onClick = { onSelect(AppLanguage.Serbian) },
            )
            Spacer(Modifier.height(Spacing.sm))
            LanguageOptionRow(
                label = stringResource(R.string.onboarding_lang_en),
                selected = language == AppLanguage.English,
                onClick = { onSelect(AppLanguage.English) },
            )
        }
        Button(
            onClick = onNext,
            shape = RoundedCornerShape(14.dp),
            modifier = Modifier.widthIn(max = 460.dp).fillMaxWidth().height(54.dp),
            colors = ButtonDefaults.buttonColors(
                containerColor = AppColors.hero,
                contentColor = AppColors.onHero,
            ),
        ) {
            Text(stringResource(R.string.onboarding_language_continue), fontWeight = FontWeight.Bold)
            Spacer(Modifier.width(Spacing.sm))
            Icon(Icons.AutoMirrored.Filled.ArrowForward, contentDescription = null, modifier = Modifier.size(18.dp))
        }
    }
}

@Composable
private fun LanguageOptionRow(label: String, selected: Boolean, onClick: () -> Unit) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(16.dp))
            .background(if (selected) AppColors.hero.copy(alpha = 0.14f) else AppColors.cardAlt)
            .border(
                1.dp,
                if (selected) AppColors.hero else AppColors.border,
                RoundedCornerShape(16.dp),
            )
            .clickable(onClick = onClick)
            .padding(horizontal = Spacing.lg, vertical = Spacing.md),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Text(
            label,
            style = MaterialTheme.typography.labelLarge,
            color = if (selected) AppColors.textPrimary else AppColors.textSecondary,
            fontWeight = if (selected) FontWeight.Bold else FontWeight.Normal,
            modifier = Modifier.weight(1f),
        )
        if (selected) {
            Icon(Icons.Filled.Check, contentDescription = null, tint = AppColors.hero, modifier = Modifier.size(20.dp))
        }
    }
}

/** Rounded icon chip used to give a step header some visual weight. */
@Composable
private fun StepIconChip(icon: androidx.compose.ui.graphics.vector.ImageVector) {
    Box(
        modifier = Modifier
            .size(72.dp)
            .clip(RoundedCornerShape(22.dp))
            .background(AppColors.hero.copy(alpha = 0.14f))
            .border(1.dp, AppColors.hero.copy(alpha = 0.3f), RoundedCornerShape(22.dp)),
        contentAlignment = Alignment.Center,
    ) {
        Icon(icon, contentDescription = null, tint = AppColors.hero, modifier = Modifier.size(32.dp))
    }
}

// ---------------------------------------------------------------------------
// Step 2 — terms of service (must accept to continue)
// ---------------------------------------------------------------------------

@Composable
private fun TermsStep(
    language: AppLanguage,
    onBack: () -> Unit,
    onAccept: () -> Unit,
) {
    val terms = if (language == AppLanguage.English) EnTerms else SrTerms
    val uriHandler = LocalUriHandler.current

    Column(
        modifier = Modifier
            .fillMaxSize()
            .systemBarsPadding()
            .padding(horizontal = Spacing.xxl, vertical = Spacing.lg),
        horizontalAlignment = Alignment.CenterHorizontally,
    ) {
        Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.fillMaxWidth()) {
            Icon(Icons.Filled.Gavel, contentDescription = null, tint = AppColors.hero, modifier = Modifier.size(22.dp))
            Spacer(Modifier.width(Spacing.sm))
            Text(
                terms.title,
                style = MaterialTheme.typography.labelLarge,
                fontWeight = FontWeight.Bold,
                color = AppColors.textPrimary,
            )
        }
        Spacer(Modifier.height(Spacing.xs))
        Text(terms.lastUpdated, style = MaterialTheme.typography.labelSmall, color = AppColors.textSecondary)
        Spacer(Modifier.height(Spacing.md))

        Box(
            modifier = Modifier
                .weight(1f)
                .fillMaxWidth()
                .clip(RoundedCornerShape(20.dp))
                .background(AppColors.card)
                .border(1.dp, AppColors.border, RoundedCornerShape(20.dp)),
        ) {
            LazyColumn(
                modifier = Modifier.padding(Spacing.lg),
                verticalArrangement = Arrangement.spacedBy(Spacing.md),
            ) {
                item {
                    Text(terms.intro, style = MaterialTheme.typography.bodyMedium, color = AppColors.textSecondary)
                }
                items(terms.sections.size) { i ->
                    val section = terms.sections[i]
                    Column {
                        Text(
                            section.title,
                            style = MaterialTheme.typography.labelLarge,
                            fontWeight = FontWeight.Bold,
                            color = AppColors.textPrimary,
                        )
                        Spacer(Modifier.height(Spacing.xs))
                        Text(section.text, style = MaterialTheme.typography.bodyMedium, color = AppColors.textSecondary)
                    }
                }
                item {
                    TextButton(
                        onClick = { uriHandler.openUri(PRIVACY_POLICY_URL) },
                        colors = ButtonDefaults.textButtonColors(contentColor = AppColors.hero),
                        contentPadding = androidx.compose.foundation.layout.PaddingValues(0.dp),
                    ) {
                        Text(stringResource(R.string.onboarding_privacy_link), fontWeight = FontWeight.Bold)
                        Spacer(Modifier.width(Spacing.xs))
                        Icon(Icons.AutoMirrored.Filled.OpenInNew, contentDescription = null, modifier = Modifier.size(14.dp))
                    }
                }
            }
        }

        Spacer(Modifier.height(Spacing.md))
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(Spacing.md),
        ) {
            OutlinedButton(
                onClick = onBack,
                shape = RoundedCornerShape(14.dp),
                modifier = Modifier.weight(1f).height(54.dp),
                border = androidx.compose.foundation.BorderStroke(1.dp, AppColors.border),
                colors = ButtonDefaults.outlinedButtonColors(contentColor = AppColors.textPrimary),
            ) {
                Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = null, modifier = Modifier.size(18.dp))
                Spacer(Modifier.width(Spacing.sm))
                Text(stringResource(R.string.onboarding_terms_back), fontWeight = FontWeight.Bold)
            }
            Button(
                onClick = onAccept,
                shape = RoundedCornerShape(14.dp),
                modifier = Modifier.weight(1f).height(54.dp),
                colors = ButtonDefaults.buttonColors(
                    containerColor = AppColors.hero,
                    contentColor = AppColors.onHero,
                ),
            ) {
                Icon(Icons.Filled.Check, contentDescription = null, modifier = Modifier.size(18.dp))
                Spacer(Modifier.width(Spacing.sm))
                Text(stringResource(R.string.onboarding_terms_accept), fontWeight = FontWeight.Bold)
            }
        }
    }
}

// ---------------------------------------------------------------------------
// Step 3 — feature intro pager (the original onboarding)
// ---------------------------------------------------------------------------

@Composable
private fun PagesStep(onFinished: () -> Unit) {
    val pages = onboardingPages()
    val pagerState = rememberPagerState(pageCount = { pages.size })
    val scope = rememberCoroutineScope()
    val isLastPage = pagerState.currentPage == pages.lastIndex

    Column(
        modifier = Modifier
            .fillMaxSize()
            .systemBarsPadding()
            .padding(horizontal = Spacing.xxl, vertical = Spacing.lg),
        horizontalAlignment = Alignment.CenterHorizontally,
    ) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(Spacing.sm),
            ) {
                TapizLogo(size = 36.dp)
                TapizAdminWordmark()
            }
            if (!isLastPage) {
                TextButton(
                    onClick = onFinished,
                    colors = ButtonDefaults.textButtonColors(contentColor = AppColors.textSecondary),
                ) {
                    Text(stringResource(R.string.onboarding_skip))
                }
            }
        }

        HorizontalPager(
            state = pagerState,
            modifier = Modifier.weight(1f).fillMaxWidth(),
        ) { pageIndex ->
            OnboardingPageContent(pages[pageIndex])
        }

        PageDots(count = pages.size, current = pagerState.currentPage)

        Button(
            onClick = {
                if (isLastPage) {
                    onFinished()
                } else {
                    scope.launch { pagerState.animateScrollToPage(pagerState.currentPage + 1) }
                }
            },
            shape = RoundedCornerShape(14.dp),
            modifier = Modifier.widthIn(max = 460.dp).fillMaxWidth().height(54.dp),
            colors = ButtonDefaults.buttonColors(
                containerColor = AppColors.hero,
                contentColor = AppColors.onHero,
            ),
        ) {
            Icon(
                if (isLastPage) Icons.Filled.Check else Icons.AutoMirrored.Filled.ArrowForward,
                contentDescription = null,
                modifier = Modifier.size(18.dp),
            )
            Spacer(Modifier.width(Spacing.sm))
            Text(
                stringResource(if (isLastPage) R.string.onboarding_start else R.string.onboarding_next),
                fontWeight = FontWeight.Bold,
            )
        }
    }
}

@Composable
private fun OnboardingPageContent(page: OnboardingPage) {
    Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
        Column(
            modifier = Modifier.widthIn(max = 460.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            page.illustration()
            Spacer(Modifier.height(Spacing.xxxl))
            Text(
                page.title,
                style = MaterialTheme.typography.displayMedium,
                color = AppColors.textPrimary,
                textAlign = TextAlign.Center,
            )
            Spacer(Modifier.height(Spacing.md))
            Text(
                page.description,
                style = MaterialTheme.typography.bodyMedium,
                color = AppColors.textSecondary,
                textAlign = TextAlign.Center,
                lineHeight = 22.sp,
            )
            Spacer(Modifier.height(Spacing.lg))
            Row(horizontalArrangement = Arrangement.spacedBy(Spacing.lg)) {
                listOf(
                    stringResource(R.string.onboarding_tag_analytics),
                    stringResource(R.string.onboarding_tag_licenses),
                    stringResource(R.string.onboarding_tag_control),
                ).forEach { label ->
                    Text(
                        "→ $label",
                        style = MaterialTheme.typography.labelLarge,
                        color = AppColors.textSecondary,
                    )
                }
            }
        }
    }
}

/** Shared rounded surface every onboarding illustration is drawn onto. */
@Composable
private fun IllustrationSurface(
    sweep: Color,
    content: @Composable () -> Unit,
) {
    Box(
        modifier = Modifier
            .fillMaxWidth()
            .height(220.dp)
            .clip(RoundedCornerShape(24.dp))
            .background(AppColors.cardAlt)
            .background(Brush.linearGradient(listOf(sweep, Color.Transparent)))
            .padding(Spacing.xl),
    ) {
        content()
    }
}

/**
 * Page 1 — Analytics & revenue. A bar chart with a rising trend line drawn over
 * it, an upward arrow head, and a baseline. Lime hero accent.
 */
@Composable
private fun AnalyticsIllustration() {
    val hero = AppColors.hero
    val accent = AppColors.accent
    val grid = AppColors.textPrimary.copy(alpha = 0.10f)
    val bar = AppColors.textPrimary.copy(alpha = 0.14f)

    IllustrationSurface(sweep = hero.copy(alpha = 0.30f)) {
        Canvas(modifier = Modifier.fillMaxSize()) {
            val w = size.width
            val h = size.height
            val baseline = h * 0.86f
            val corner = 6.dp.toPx()

            // Faint horizontal grid lines.
            listOf(0.25f, 0.5f, 0.75f).forEach { f ->
                drawLine(
                    color = grid,
                    start = Offset(0f, baseline * f + h * 0.05f),
                    end = Offset(w, baseline * f + h * 0.05f),
                    strokeWidth = 1.dp.toPx(),
                )
            }

            // Bars of increasing height.
            val heights = listOf(0.30f, 0.48f, 0.40f, 0.66f, 0.82f)
            val slot = w / heights.size
            val barW = slot * 0.42f
            heights.forEachIndexed { i, frac ->
                val barH = baseline * frac
                val left = slot * i + (slot - barW) / 2f
                drawRoundRect(
                    color = if (i == heights.lastIndex) hero else bar,
                    topLeft = Offset(left, baseline - barH),
                    size = Size(barW, barH),
                    cornerRadius = androidx.compose.ui.geometry.CornerRadius(corner, corner),
                )
            }

            // Rising trend line across bar tops.
            val trend = Path().apply {
                heights.forEachIndexed { i, frac ->
                    val x = slot * i + slot / 2f
                    val y = baseline - baseline * frac - 6.dp.toPx()
                    if (i == 0) moveTo(x, y) else lineTo(x, y)
                }
            }
            drawPath(
                path = trend,
                color = accent,
                style = Stroke(width = 3.dp.toPx(), cap = StrokeCap.Round),
            )

            // Upward arrow head at the end of the trend line.
            val endX = slot * heights.lastIndex + slot / 2f
            val endY = baseline - baseline * heights.last() - 6.dp.toPx()
            val a = 9.dp.toPx()
            drawLine(accent, Offset(endX, endY), Offset(endX - a, endY + a), strokeWidth = 3.dp.toPx(), cap = StrokeCap.Round)
            drawLine(accent, Offset(endX, endY), Offset(endX - a, endY - a), strokeWidth = 3.dp.toPx(), cap = StrokeCap.Round)

            // Baseline axis.
            drawLine(
                color = grid,
                start = Offset(0f, baseline),
                end = Offset(w, baseline),
                strokeWidth = 1.5.dp.toPx(),
            )
        }
    }
}

/**
 * Page 2 — Licenses & invoices. A certificate/invoice sheet with text lines, a
 * seal/badge with a checkmark, and a torn/stamped bottom edge. Magenta accent.
 */
@Composable
private fun LicenseIllustration() {
    val accent = AppColors.accent
    val paper = AppColors.card
    val ink = AppColors.textPrimary.copy(alpha = 0.16f)
    val inkStrong = AppColors.textPrimary.copy(alpha = 0.28f)
    val onHero = AppColors.onHero

    IllustrationSurface(sweep = accent.copy(alpha = 0.28f)) {
        Canvas(modifier = Modifier.fillMaxSize()) {
            val w = size.width
            val h = size.height

            // Document sheet.
            val docLeft = w * 0.14f
            val docTop = h * 0.06f
            val docW = w * 0.60f
            val docH = h * 0.88f
            drawRoundRect(
                color = paper,
                topLeft = Offset(docLeft, docTop),
                size = Size(docW, docH),
                cornerRadius = androidx.compose.ui.geometry.CornerRadius(10.dp.toPx(), 10.dp.toPx()),
            )

            // Header line (title).
            val padX = 16.dp.toPx()
            drawRoundRect(
                color = inkStrong,
                topLeft = Offset(docLeft + padX, docTop + 16.dp.toPx()),
                size = Size(docW * 0.55f, 9.dp.toPx()),
                cornerRadius = androidx.compose.ui.geometry.CornerRadius(4.dp.toPx(), 4.dp.toPx()),
            )

            // Body text lines.
            val lineWidths = listOf(0.72f, 0.62f, 0.68f, 0.40f)
            lineWidths.forEachIndexed { i, frac ->
                val y = docTop + 44.dp.toPx() + i * 18.dp.toPx()
                drawRoundRect(
                    color = ink,
                    topLeft = Offset(docLeft + padX, y),
                    size = Size(docW * frac, 6.dp.toPx()),
                    cornerRadius = androidx.compose.ui.geometry.CornerRadius(3.dp.toPx(), 3.dp.toPx()),
                )
            }

            // Seal / badge (magenta disc) overlapping the sheet's lower-right.
            val sealC = Offset(docLeft + docW * 0.86f, docTop + docH * 0.82f)
            val sealR = 30.dp.toPx()
            drawCircle(color = accent, radius = sealR, center = sealC)
            drawCircle(
                color = onHero.copy(alpha = 0.35f),
                radius = sealR,
                center = sealC,
                style = Stroke(width = 2.dp.toPx()),
            )
            // Checkmark inside the seal.
            val ck = Path().apply {
                moveTo(sealC.x - sealR * 0.42f, sealC.y + sealR * 0.02f)
                lineTo(sealC.x - sealR * 0.10f, sealC.y + sealR * 0.34f)
                lineTo(sealC.x + sealR * 0.46f, sealC.y - sealR * 0.36f)
            }
            drawPath(ck, color = onHero, style = Stroke(width = 4.dp.toPx(), cap = StrokeCap.Round))

            // Ribbon tails under the seal.
            listOf(-1f, 1f).forEach { dir ->
                val rp = Path().apply {
                    moveTo(sealC.x + dir * sealR * 0.4f, sealC.y + sealR * 0.7f)
                    lineTo(sealC.x + dir * sealR * 0.75f, sealC.y + sealR * 1.7f)
                    lineTo(sealC.x + dir * sealR * 0.15f, sealC.y + sealR * 1.35f)
                }
                drawPath(rp, color = accent.copy(alpha = 0.85f))
            }
        }
    }
}

/**
 * Page 3 — Platform management / control. A dashboard grid of tiles with toggle
 * switches and a connected network of nodes. Yellow variant accent.
 */
@Composable
private fun ControlIllustration() {
    val variant = AppColors.variant
    val tile = AppColors.card
    val ink = AppColors.textPrimary.copy(alpha = 0.16f)
    val track = AppColors.textPrimary.copy(alpha = 0.14f)
    val onHero = AppColors.onHero

    IllustrationSurface(sweep = variant.copy(alpha = 0.24f)) {
        Canvas(modifier = Modifier.fillMaxSize()) {
            val w = size.width
            val h = size.height
            val gap = 12.dp.toPx()
            val tileW = (w - gap) / 2f
            val tileH = (h - gap) / 2f
            val corner = androidx.compose.ui.geometry.CornerRadius(12.dp.toPx(), 12.dp.toPx())

            fun tileAt(col: Int, row: Int): Offset =
                Offset(col * (tileW + gap), row * (tileH + gap))

            // Four dashboard tiles.
            for (row in 0..1) {
                for (col in 0..1) {
                    drawRoundRect(
                        color = tile,
                        topLeft = tileAt(col, row),
                        size = Size(tileW, tileH),
                        cornerRadius = corner,
                    )
                }
            }

            // Tile (0,0): toggle switch ON (variant).
            run {
                val o = tileAt(0, 0)
                val tw = tileW * 0.5f
                val th = 16.dp.toPx()
                val tx = o.x + tileW * 0.22f
                val ty = o.y + tileH * 0.42f
                drawRoundRect(
                    color = variant,
                    topLeft = Offset(tx, ty),
                    size = Size(tw, th),
                    cornerRadius = androidx.compose.ui.geometry.CornerRadius(th / 2f, th / 2f),
                )
                drawCircle(color = onHero, radius = th * 0.38f, center = Offset(tx + tw - th / 2f, ty + th / 2f))
            }

            // Tile (1,0): toggle switch OFF (track).
            run {
                val o = tileAt(1, 0)
                val tw = tileW * 0.5f
                val th = 16.dp.toPx()
                val tx = o.x + tileW * 0.22f
                val ty = o.y + tileH * 0.42f
                drawRoundRect(
                    color = track,
                    topLeft = Offset(tx, ty),
                    size = Size(tw, th),
                    cornerRadius = androidx.compose.ui.geometry.CornerRadius(th / 2f, th / 2f),
                )
                drawCircle(color = ink, radius = th * 0.38f, center = Offset(tx + th / 2f, ty + th / 2f))
            }

            // Tile (0,1): a slider control.
            run {
                val o = tileAt(0, 1)
                val cy = o.y + tileH / 2f
                val sx = o.x + tileW * 0.18f
                val sw = tileW * 0.64f
                drawLine(track, Offset(sx, cy), Offset(sx + sw, cy), strokeWidth = 4.dp.toPx(), cap = StrokeCap.Round)
                drawLine(variant, Offset(sx, cy), Offset(sx + sw * 0.6f, cy), strokeWidth = 4.dp.toPx(), cap = StrokeCap.Round)
                drawCircle(color = variant, radius = 8.dp.toPx(), center = Offset(sx + sw * 0.6f, cy))
            }

            // Tile (1,1): a small network of connected nodes.
            run {
                val o = tileAt(1, 1)
                val hub = Offset(o.x + tileW * 0.5f, o.y + tileH * 0.5f)
                val spokes = listOf(
                    Offset(o.x + tileW * 0.24f, o.y + tileH * 0.28f),
                    Offset(o.x + tileW * 0.78f, o.y + tileH * 0.30f),
                    Offset(o.x + tileW * 0.28f, o.y + tileH * 0.76f),
                    Offset(o.x + tileW * 0.76f, o.y + tileH * 0.74f),
                )
                spokes.forEach { s ->
                    drawLine(ink, hub, s, strokeWidth = 1.5.dp.toPx())
                    drawCircle(color = ink, radius = 4.dp.toPx(), center = s)
                }
                drawCircle(color = variant, radius = 7.dp.toPx(), center = hub)
            }
        }
    }
}

@Composable
private fun PageDots(count: Int, current: Int) {
    Row(
        horizontalArrangement = Arrangement.spacedBy(Spacing.sm),
        verticalAlignment = Alignment.CenterVertically,
        modifier = Modifier.padding(vertical = Spacing.lg),
    ) {
        repeat(count) { index ->
            val active = index == current
            Box(
                modifier = Modifier
                    .size(if (active) 22.dp else 7.dp, 7.dp)
                    .clip(RoundedCornerShape(999.dp))
                    .background(if (active) AppColors.hero else AppColors.textSecondary.copy(alpha = 0.3f)),
            )
        }
    }
}
