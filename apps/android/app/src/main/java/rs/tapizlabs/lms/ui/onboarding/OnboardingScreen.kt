package rs.tapizlabs.lms.ui.onboarding

import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.slideInHorizontally
import androidx.compose.animation.slideOutHorizontally
import androidx.compose.animation.togetherWith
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
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.systemBarsPadding
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.pager.HorizontalPager
import androidx.compose.foundation.pager.rememberPagerState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.ArrowForward
import androidx.compose.material.icons.automirrored.outlined.KeyboardArrowLeft
import androidx.compose.material.icons.outlined.SkipNext
import androidx.compose.material.icons.automirrored.outlined.TrendingUp
import androidx.compose.material.icons.outlined.Check
import androidx.compose.material.icons.outlined.Gavel
import androidx.compose.material.icons.outlined.Language
import androidx.compose.material.icons.outlined.QrCodeScanner
import androidx.compose.material.icons.outlined.Security
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import kotlinx.coroutines.launch
import rs.tapizlabs.lms.ui.components.GlassButton
import rs.tapizlabs.lms.ui.components.GlassCard
import rs.tapizlabs.lms.ui.components.GlassGhostButton
import rs.tapizlabs.lms.ui.components.GradientBackground
import rs.tapizlabs.lms.ui.components.clickableNoRipple
import rs.tapizlabs.lms.ui.i18n.AppLanguage
import rs.tapizlabs.lms.ui.i18n.LanguageViewModel
import rs.tapizlabs.lms.ui.i18n.stringsFor
import rs.tapizlabs.lms.ui.theme.AppColors
import rs.tapizlabs.lms.ui.theme.Motion

private data class OnboardingPage(
    val icon: ImageVector,
    val title: String,
    val description: String,
)

private fun pagesFor(language: AppLanguage) = if (language == AppLanguage.EN) listOf(
    OnboardingPage(
        icon = Icons.Outlined.QrCodeScanner,
        title = "Welcome to Tapiz LMS",
        description = "QR attendance, materials, grades and quizzes, all in one place, for students and assistants.",
    ),
    OnboardingPage(
        icon = Icons.AutoMirrored.Outlined.TrendingUp,
        title = "Track progress live",
        description = "Analytics, notifications and an overview of classes and tasks keep you up to date, whatever your role.",
    ),
    OnboardingPage(
        icon = Icons.Outlined.Security,
        title = "Secure and personal",
        description = "Secure sign-in with two-factor protection, theme and language of your choice, you're ready to start.",
    ),
) else listOf(
    OnboardingPage(
        icon = Icons.Outlined.QrCodeScanner,
        title = "Dobrodošao u Tapiz LMS",
        description = "Evidencija prisustva preko QR koda, materijali, ocene i kvizovi, sve na jednom mestu, za studente i asistente.",
    ),
    OnboardingPage(
        icon = Icons.AutoMirrored.Outlined.TrendingUp,
        title = "Prati napredak uživo",
        description = "Analitika, obaveštenja i pregled nastave i zadataka drže te u toku, bez obzira na tvoju ulogu.",
    ),
    OnboardingPage(
        icon = Icons.Outlined.Security,
        title = "Bezbedno i personalizovano",
        description = "Bezbedna prijava sa dvofaktorskom zaštitom, tema i jezik po tvom izboru, spreman si da počneš.",
    ),
)

private enum class OnboardingStep { Language, Terms, Pages }

/**
 * First-launch flow shared conceptually by all Tapiz Android apps:
 * 1) language choice (SR/EN, persisted immediately so the whole UI reacts),
 * 2) terms of service — must be accepted to continue,
 * 3) the feature intro pager.
 */
@Composable
fun OnboardingScreen(
    onFinished: () -> Unit,
    vm: OnboardingViewModel = hiltViewModel(),
    languageVm: LanguageViewModel = hiltViewModel(),
) {
    var step by rememberSaveable { mutableStateOf(OnboardingStep.Language) }
    val language by languageVm.language.collectAsStateWithLifecycle()

    GradientBackground {
        AnimatedContent(
            targetState = step,
            transitionSpec = {
                val forward = targetState.ordinal >= initialState.ordinal
                val dir = if (forward) 1 else -1
                (slideInHorizontally(Motion.enterTween(Motion.Normal)) { it / 3 * dir } + fadeIn(Motion.enterTween(Motion.Normal)))
                    .togetherWith(slideOutHorizontally(Motion.exitTween(Motion.Fast)) { -it / 3 * dir } + fadeOut(Motion.exitTween(Motion.Fast)))
            },
            label = "onboarding_step",
        ) { current ->
            when (current) {
                OnboardingStep.Language -> LanguageStep(
                    selected = language,
                    onSelect = languageVm::setLanguage,
                    onNext = { step = OnboardingStep.Terms },
                )
                OnboardingStep.Terms -> TermsStep(
                    language = language,
                    onBack = { step = OnboardingStep.Language },
                    onAccept = { step = OnboardingStep.Pages },
                )
                OnboardingStep.Pages -> PagesStep(
                    language = language,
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
    selected: AppLanguage,
    onSelect: (AppLanguage) -> Unit,
    onNext: () -> Unit,
) {
    // The language step must render in the language being chosen (not the
    // currently-active app language), so it resolves its own dictionary rather
    // than reading LocalStrings.current (which reflects the app-wide setting).
    val strings = stringsFor(selected)
    Column(
        modifier = Modifier
            .fillMaxSize()
            .systemBarsPadding()
            .padding(horizontal = 24.dp, vertical = 16.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
    ) {
        Column(
            modifier = Modifier.weight(1f).widthIn(max = 460.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.Center,
        ) {
            StepIconChip(Icons.Outlined.Language)
            Spacer(Modifier.height(28.dp))
            Text(
                strings.onboardingChooseLanguageTitle,
                style = MaterialTheme.typography.headlineSmall,
                fontWeight = FontWeight.Bold,
                color = AppColors.textPrimary,
                textAlign = TextAlign.Center,
            )
            Spacer(Modifier.height(12.dp))
            Text(
                strings.onboardingLanguageDescription,
                style = MaterialTheme.typography.bodyMedium,
                color = AppColors.textSecondary,
                textAlign = TextAlign.Center,
            )
            Spacer(Modifier.height(28.dp))
            LanguageOptionRow(strings.languageSerbian, selected == AppLanguage.SR) { onSelect(AppLanguage.SR) }
            Spacer(Modifier.height(10.dp))
            LanguageOptionRow(strings.languageEnglish, selected == AppLanguage.EN) { onSelect(AppLanguage.EN) }
        }
        GlassButton(
            text = strings.actionContinue,
            icon = Icons.AutoMirrored.Outlined.ArrowForward,
            onClick = onNext,
            modifier = Modifier.fillMaxWidth().widthIn(max = 460.dp),
        )
    }
}

@Composable
private fun LanguageOptionRow(label: String, selected: Boolean, onClick: () -> Unit) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(12.dp))
            .border(
                width = if (selected) 2.dp else 1.dp,
                color = if (selected) AppColors.textPrimary else AppColors.stroke,
                shape = RoundedCornerShape(12.dp),
            )
            .background(if (selected) AppColors.selectedSoft else AppColors.cardSubtle)
            .clickableNoRipple(onClick)
            .padding(horizontal = 18.dp, vertical = 16.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Text(
            label,
            style = MaterialTheme.typography.titleMedium,
            color = if (selected) AppColors.textPrimary else AppColors.textPrimary,
            fontWeight = if (selected) FontWeight.SemiBold else FontWeight.Normal,
            modifier = Modifier.weight(1f),
        )
        if (selected) {
            Icon(Icons.Outlined.Check, contentDescription = null, tint = AppColors.textPrimary, modifier = Modifier.size(20.dp))
        }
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
    val en = language == AppLanguage.EN
    val terms = if (en) EnTerms else SrTerms
    val strings = stringsFor(language)
    Column(
        modifier = Modifier
            .fillMaxSize()
            .systemBarsPadding()
            .padding(horizontal = 24.dp, vertical = 16.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
    ) {
        Spacer(Modifier.height(8.dp))
        StepIconChip(Icons.Outlined.Gavel, size = 56.dp, iconSize = 26.dp)
        Spacer(Modifier.height(14.dp))
        Text(
            terms.title,
            style = MaterialTheme.typography.headlineSmall,
            fontWeight = FontWeight.Bold,
            color = AppColors.textPrimary,
            textAlign = TextAlign.Center,
        )
        Spacer(Modifier.height(4.dp))
        Text(
            terms.lastUpdated,
            style = MaterialTheme.typography.labelSmall,
            color = AppColors.textMuted,
        )
        Spacer(Modifier.height(14.dp))
        GlassCard(modifier = Modifier.weight(1f).fillMaxWidth().widthIn(max = 560.dp)) {
            LazyColumn(verticalArrangement = Arrangement.spacedBy(14.dp)) {
                item {
                    Text(terms.intro, style = MaterialTheme.typography.bodyMedium, color = AppColors.textSecondary)
                }
                items(terms.sections.size) { i ->
                    val section = terms.sections[i]
                    Column {
                        Text(
                            section.title,
                            style = MaterialTheme.typography.titleSmall,
                            fontWeight = FontWeight.SemiBold,
                            color = AppColors.textPrimary,
                        )
                        Spacer(Modifier.height(4.dp))
                        Text(section.text, style = MaterialTheme.typography.bodySmall, color = AppColors.textSecondary)
                    }
                }
            }
        }
        Spacer(Modifier.height(14.dp))
        Row(
            modifier = Modifier.fillMaxWidth().widthIn(max = 560.dp),
            horizontalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            GlassGhostButton(
                text = strings.actionBack,
                icon = Icons.AutoMirrored.Outlined.KeyboardArrowLeft,
                onClick = onBack,
                modifier = Modifier.weight(1f),
            )
            GlassButton(
                text = strings.actionIAccept,
                icon = Icons.Outlined.Check,
                onClick = onAccept,
                modifier = Modifier.weight(1f),
            )
        }
    }
}

// ---------------------------------------------------------------------------
// Step 3 — feature intro pager (the original onboarding)
// ---------------------------------------------------------------------------

@Composable
private fun PagesStep(
    language: AppLanguage,
    onFinished: () -> Unit,
) {
    val pages = pagesFor(language)
    val strings = stringsFor(language)
    val pagerState = rememberPagerState(pageCount = { pages.size })
    val scope = rememberCoroutineScope()
    val isLastPage = pagerState.currentPage == pages.lastIndex

    Column(
        modifier = Modifier
            .fillMaxSize()
            .systemBarsPadding()
            .padding(horizontal = 24.dp, vertical = 16.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
    ) {
        HorizontalPager(
            state = pagerState,
            modifier = Modifier.weight(1f).fillMaxWidth(),
        ) { pageIndex ->
            OnboardingPageContent(pages[pageIndex])
        }

        Row(
            horizontalArrangement = Arrangement.spacedBy(8.dp),
            verticalAlignment = Alignment.CenterVertically,
            modifier = Modifier.padding(vertical = 16.dp),
        ) {
            pages.indices.forEach { index ->
                val active = index == pagerState.currentPage
                Box(
                    modifier = Modifier
                        .size(if (active) 22.dp else 7.dp, 7.dp)
                        .clip(RoundedCornerShape(999.dp))
                        .background(if (active) AppColors.textPrimary else AppColors.stroke),
                )
            }
        }

        Row(
            modifier = Modifier.fillMaxWidth().widthIn(max = 460.dp),
            horizontalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            if (!isLastPage) {
                GlassGhostButton(
                    text = strings.actionSkip,
                    icon = Icons.Outlined.SkipNext,
                    onClick = onFinished,
                    modifier = Modifier.weight(1f),
                )
                GlassButton(
                    text = strings.actionNext,
                    icon = Icons.AutoMirrored.Outlined.ArrowForward,
                    onClick = {
                        scope.launch {
                            pagerState.animateScrollToPage(
                                pagerState.currentPage + 1,
                                animationSpec = Motion.enterTween(Motion.Normal),
                            )
                        }
                    },
                    modifier = Modifier.weight(1f),
                )
            } else {
                GlassButton(
                    text = strings.actionGetStarted,
                    icon = Icons.Outlined.Security,
                    onClick = onFinished,
                    modifier = Modifier.fillMaxWidth(),
                )
            }
        }
    }
}

@Composable
private fun StepIconChip(
    icon: ImageVector,
    size: androidx.compose.ui.unit.Dp = 84.dp,
    iconSize: androidx.compose.ui.unit.Dp = 40.dp,
) {
    Box(
        modifier = Modifier
            .size(size)
            .clip(RoundedCornerShape(12.dp))
            .background(AppColors.selectedSoft),
        contentAlignment = Alignment.Center,
    ) {
        Icon(icon, contentDescription = null, tint = AppColors.textPrimary, modifier = Modifier.size(iconSize))
    }
}

@Composable
private fun OnboardingPageContent(page: OnboardingPage) {
    Column(
        modifier = Modifier.fillMaxSize().widthIn(max = 460.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.Center,
    ) {
        StepIconChip(page.icon)
        Spacer(Modifier.height(28.dp))
        Text(
            page.title,
            style = MaterialTheme.typography.headlineSmall,
            fontWeight = FontWeight.Bold,
            color = AppColors.textPrimary,
            textAlign = TextAlign.Center,
        )
        Spacer(Modifier.height(12.dp))
        Text(
            page.description,
            style = MaterialTheme.typography.bodyMedium,
            color = AppColors.textSecondary,
            textAlign = TextAlign.Center,
        )
    }
}
