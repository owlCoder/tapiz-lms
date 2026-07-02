package rs.tapizlabs.lms.admin.ui.billing

import androidx.compose.ui.platform.LocalContext
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.navigation.NavGraphBuilder
import androidx.navigation.NavHostController
import androidx.navigation.compose.composable
import androidx.navigation.compose.navigation
import androidx.navigation.navArgument
import androidx.navigation.NavType
import dagger.hilt.android.EntryPointAccessors
import dagger.hilt.EntryPoint
import dagger.hilt.InstallIn
import dagger.hilt.components.SingletonComponent
import rs.tapizlabs.lms.admin.data.remote.PdfDownloader

private const val LIST_ROUTE = "billing/list"
private const val DETAIL_ROUTE = "billing/detail/{invoiceId}"
private const val CREATE_ROUTE = "billing/create"
private const val EDIT_ROUTE = "billing/edit/{invoiceId}"

@EntryPoint
@InstallIn(SingletonComponent::class)
private interface PdfDownloaderEntryPoint {
    fun pdfDownloader(): PdfDownloader
}

@Composable
private fun rememberPdfDownloader(): PdfDownloader {
    val context = LocalContext.current
    return remember(context) {
        EntryPointAccessors.fromApplication(context.applicationContext, PdfDownloaderEntryPoint::class.java).pdfDownloader()
    }
}

/** Nested nav graph for the "Fakture" bottom tab: list → detail / create / edit. */
fun NavGraphBuilder.BillingNavGraph(navController: NavHostController, route: String) {
    navigation(startDestination = LIST_ROUTE, route = route) {
        composable(LIST_ROUTE) {
            BillingListScreen(
                onOpenInvoice = { id -> navController.navigate("billing/detail/$id") },
                onCreateDraft = { navController.navigate(CREATE_ROUTE) },
            )
        }
        composable(
            DETAIL_ROUTE,
            arguments = listOf(navArgument("invoiceId") { type = NavType.IntType }),
        ) {
            BillingDetailScreen(
                onBack = { navController.popBackStack() },
                onEditDraft = { id -> navController.navigate("billing/edit/$id") },
                pdfDownloader = rememberPdfDownloader(),
            )
        }
        composable(CREATE_ROUTE) {
            BillingFormScreen(
                onBack = { navController.popBackStack() },
                onSaved = { navController.popBackStack() },
            )
        }
        composable(
            EDIT_ROUTE,
            arguments = listOf(navArgument("invoiceId") { type = NavType.IntType }),
        ) {
            BillingFormScreen(
                onBack = { navController.popBackStack() },
                onSaved = { navController.popBackStack() },
            )
        }
    }
}
