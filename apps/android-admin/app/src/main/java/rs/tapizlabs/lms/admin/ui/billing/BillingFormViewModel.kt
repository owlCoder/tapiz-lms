package rs.tapizlabs.lms.admin.ui.billing

import androidx.lifecycle.SavedStateHandle
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import rs.tapizlabs.lms.admin.core.Outcome
import rs.tapizlabs.lms.admin.data.repository.BillingRepository
import rs.tapizlms.sdk.generated.models.BillingCreateDraftRequest
import rs.tapizlms.sdk.generated.models.BillingCreateDraftRequestLinesInner
import javax.inject.Inject

/** One editable line item row in the draft form (major RSD units, converted to minor on submit). */
data class DraftLineUi(
    val description: String = "",
    val quantity: String = "1",
    val unitPriceMajor: String = "",
)

data class BillingFormUiState(
    val invoiceId: Int? = null,
    val isLoading: Boolean = false,
    val isSaving: Boolean = false,
    val error: String? = null,
    val saved: Boolean = false,
    // Bound entity — kept simple text inputs since the admin app doesn't yet
    // have an institution picker wired into this form.
    val boundType: BillingCreateDraftRequest.BoundType = BillingCreateDraftRequest.BoundType.faculty,
    val boundId: String = "",
    val plan: BillingCreateDraftRequest.Plan = BillingCreateDraftRequest.Plan.starter,
    val durationDays: String = "",
    val buyerName: String = "",
    val buyerLegalName: String = "",
    val buyerAddress: String = "",
    val buyerCity: String = "",
    val buyerCountry: String = "",
    val buyerPib: String = "",
    val buyerVatId: String = "",
    val buyerRegistrationNo: String = "",
    val buyerEmail: String = "",
    val vatRateBps: String = "2000",
    val lines: List<DraftLineUi> = listOf(DraftLineUi()),
) {
    /** Subtotal across all lines, in minor units — mirrors backend `money.ts` rounding (round-half-up per line). */
    val subtotalMinor: Long
        get() = lines.sumOf { line ->
            val qty = line.quantity.toLongOrNull() ?: 0L
            val unitMinor = parseMajorToMinor(line.unitPriceMajor)
            qty * unitMinor
        }

    val vatMinor: Long
        get() {
            val bps = vatRateBps.toLongOrNull() ?: 0L
            return subtotalMinor * bps / 10000L
        }

    val totalMinor: Long
        get() = subtotalMinor + vatMinor
}

/** Parses a "123,45" or "123.45" RSD major-unit string into minor units (para). */
fun parseMajorToMinor(input: String): Long {
    val normalized = input.trim().replace(",", ".")
    val value = normalized.toDoubleOrNull() ?: return 0L
    return Math.round(value * 100.0)
}

@HiltViewModel
class BillingFormViewModel @Inject constructor(
    private val repository: BillingRepository,
    savedStateHandle: SavedStateHandle,
) : ViewModel() {

    private val editingInvoiceId: Int? = savedStateHandle.get<Int>("invoiceId")?.takeIf { it > 0 }

    private val _uiState = MutableStateFlow(BillingFormUiState(invoiceId = editingInvoiceId))
    val uiState: StateFlow<BillingFormUiState> = _uiState.asStateFlow()

    init {
        editingInvoiceId?.let(::loadExisting)
    }

    private fun loadExisting(id: Int) {
        _uiState.update { it.copy(isLoading = true) }
        viewModelScope.launch {
            when (val outcome = repository.get(id)) {
                is Outcome.Success -> {
                    val invoice = outcome.data
                    _uiState.update {
                        it.copy(
                            isLoading = false,
                            boundType = if (invoice.boundType?.value == "university") {
                                BillingCreateDraftRequest.BoundType.university
                            } else {
                                BillingCreateDraftRequest.BoundType.faculty
                            },
                            boundId = invoice.boundId?.toString() ?: "",
                            plan = when (invoice.plan) {
                                "pro" -> BillingCreateDraftRequest.Plan.pro
                                "institution" -> BillingCreateDraftRequest.Plan.institution
                                else -> BillingCreateDraftRequest.Plan.starter
                            },
                            durationDays = invoice.durationDays?.toString() ?: "",
                            buyerName = invoice.buyerName.orEmpty(),
                            buyerLegalName = invoice.buyerLegalName.orEmpty(),
                            buyerAddress = invoice.buyerAddress.orEmpty(),
                            buyerCity = invoice.buyerCity.orEmpty(),
                            buyerCountry = invoice.buyerCountry.orEmpty(),
                            buyerPib = invoice.buyerPib.orEmpty(),
                            buyerVatId = invoice.buyerVatId.orEmpty(),
                            buyerRegistrationNo = invoice.buyerRegistrationNo.orEmpty(),
                            buyerEmail = invoice.buyerEmail.orEmpty(),
                            vatRateBps = invoice.vatRateBps.toString(),
                            lines = invoice.lines.sortedBy { l -> l.sortOrder }.map { l ->
                                DraftLineUi(
                                    description = l.description,
                                    quantity = l.quantity.toString(),
                                    unitPriceMajor = (l.unitPriceMinor / 100.0).let { v ->
                                        if (v == v.toLong().toDouble()) v.toLong().toString() else v.toString()
                                    },
                                )
                            }.ifEmpty { listOf(DraftLineUi()) },
                        )
                    }
                }
                is Outcome.Failure -> _uiState.update { it.copy(isLoading = false, error = outcome.message) }
            }
        }
    }

    fun onBoundTypeChange(value: BillingCreateDraftRequest.BoundType) = _uiState.update { it.copy(boundType = value) }
    fun onBoundIdChange(value: String) = _uiState.update { it.copy(boundId = value.filter(Char::isDigit)) }
    fun onPlanChange(value: BillingCreateDraftRequest.Plan) = _uiState.update { it.copy(plan = value) }
    fun onDurationDaysChange(value: String) = _uiState.update { it.copy(durationDays = value.filter(Char::isDigit)) }
    fun onBuyerNameChange(value: String) = _uiState.update { it.copy(buyerName = value) }
    fun onBuyerLegalNameChange(value: String) = _uiState.update { it.copy(buyerLegalName = value) }
    fun onBuyerAddressChange(value: String) = _uiState.update { it.copy(buyerAddress = value) }
    fun onBuyerCityChange(value: String) = _uiState.update { it.copy(buyerCity = value) }
    fun onBuyerCountryChange(value: String) = _uiState.update { it.copy(buyerCountry = value) }
    fun onBuyerPibChange(value: String) = _uiState.update { it.copy(buyerPib = value) }
    fun onBuyerVatIdChange(value: String) = _uiState.update { it.copy(buyerVatId = value) }
    fun onBuyerRegistrationNoChange(value: String) = _uiState.update { it.copy(buyerRegistrationNo = value) }
    fun onBuyerEmailChange(value: String) = _uiState.update { it.copy(buyerEmail = value) }
    fun onVatRateBpsChange(value: String) = _uiState.update { it.copy(vatRateBps = value.filter(Char::isDigit)) }

    fun addLine() = _uiState.update { it.copy(lines = it.lines + DraftLineUi()) }
    fun removeLine(index: Int) = _uiState.update { state ->
        state.copy(lines = state.lines.filterIndexed { i, _ -> i != index }.ifEmpty { listOf(DraftLineUi()) })
    }
    fun updateLine(index: Int, line: DraftLineUi) = _uiState.update { state ->
        state.copy(lines = state.lines.mapIndexed { i, l -> if (i == index) line else l })
    }

    fun save() {
        val state = _uiState.value
        val boundId = state.boundId.toIntOrNull()
        if (boundId == null || state.buyerName.isBlank() || state.lines.any { it.description.isBlank() }) {
            _uiState.update { it.copy(error = "Popuni ID institucije, ime kupca i opis svake stavke.") }
            return
        }
        val vatRateBps = state.vatRateBps.toIntOrNull() ?: 2000
        val request = BillingCreateDraftRequest(
            boundType = state.boundType,
            boundId = boundId,
            plan = state.plan,
            lines = state.lines.map { line ->
                BillingCreateDraftRequestLinesInner(
                    description = line.description,
                    quantity = line.quantity.toIntOrNull() ?: 1,
                    unitPriceMinor = parseMajorToMinor(line.unitPriceMajor).toInt(),
                    vatRateBps = vatRateBps,
                )
            },
            durationDays = state.durationDays.toIntOrNull(),
            buyerName = state.buyerName.ifBlank { null },
            buyerLegalName = state.buyerLegalName.ifBlank { null },
            buyerAddress = state.buyerAddress.ifBlank { null },
            buyerCity = state.buyerCity.ifBlank { null },
            buyerCountry = state.buyerCountry.ifBlank { null },
            buyerPib = state.buyerPib.ifBlank { null },
            buyerVatId = state.buyerVatId.ifBlank { null },
            buyerRegistrationNo = state.buyerRegistrationNo.ifBlank { null },
            buyerEmail = state.buyerEmail.ifBlank { null },
        )

        _uiState.update { it.copy(isSaving = true, error = null) }
        viewModelScope.launch {
            val outcome = if (state.invoiceId != null) {
                repository.updateDraft(state.invoiceId, request)
            } else {
                repository.createDraft(request)
            }
            when (outcome) {
                is Outcome.Success -> _uiState.update { it.copy(isSaving = false, saved = true) }
                is Outcome.Failure -> _uiState.update { it.copy(isSaving = false, error = outcome.message) }
            }
        }
    }
}
