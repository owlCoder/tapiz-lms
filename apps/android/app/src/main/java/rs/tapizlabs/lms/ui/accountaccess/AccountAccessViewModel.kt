package rs.tapizlabs.lms.ui.accountaccess

import androidx.lifecycle.SavedStateHandle
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.Job
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import rs.tapizlabs.lms.core.Outcome
import rs.tapizlabs.lms.data.model.DeviceSession
import rs.tapizlabs.lms.data.model.SignInEvent
import rs.tapizlabs.lms.data.repository.AccountAccess
import rs.tapizlabs.lms.ui.i18n.CurrentStrings
import javax.inject.Inject

data class AccountAccessState(
    val historyTab: Boolean = false, val query: String = "",
    val sessions: List<DeviceSession> = emptyList(), val events: List<SignInEvent> = emptyList(),
    val sessionsLoading: Boolean = false, val historyLoading: Boolean = false,
    val sessionsLoaded: Boolean = false, val historyLoaded: Boolean = false,
    val sessionsError: String? = null, val historyError: String? = null,
    val pending: String? = null, val busy: Boolean = false, val mutationError: String? = null,
    val message: String? = null,
) {
    val loading get() = if (historyTab) historyLoading else sessionsLoading
    val error get() = if (historyTab) historyError else sessionsError
    val target get() = sessions.find { it.id == pending }
    val canRevokeOthers get() = sessions.any { it.isCurrent } && sessions.any { !it.isCurrent }
}

/** Read on entry/resume or explicit refresh; tab visits reuse only this screen's live snapshot. */
@HiltViewModel
class AccountAccessViewModel @Inject constructor(private val repo: AccountAccess, private val saved: SavedStateHandle) : ViewModel() {
    private val _state = MutableStateFlow(AccountAccessState(
        historyTab = saved["history"] ?: false, query = saved["query"] ?: "", pending = saved["pending"],
    ))
    val state = _state.asStateFlow()
    private var sessionJob: Job? = null
    private var historyJob: Job? = null

    fun resume() {
        if (_state.value.busy) return
        _state.update { it.copy(sessionsLoaded = false, historyLoaded = false) }
        refresh()
    }
    fun selectTab(history: Boolean) {
        if (_state.value.busy || history == _state.value.historyTab) return
        saved["history"] = history
        _state.update { it.copy(historyTab = history) }
        val s = _state.value
        if (history && !s.historyLoaded) loadHistory() else if (!history && !s.sessionsLoaded) loadSessions()
    }
    fun query(value: String) { saved["query"] = value; _state.update { it.copy(query = value) } }
    fun refresh() {
        if (_state.value.busy) return
        if (_state.value.historyTab) loadHistory() else loadSessions()
    }
    private fun loadSessions() {
        if (sessionJob?.isActive == true) return
        _state.update { it.copy(sessionsLoading = true, sessionsError = null) }
        sessionJob = viewModelScope.launch {
            when (val r = repo.sessions()) {
                is Outcome.Success -> {
                    _state.update { it.copy(sessions = r.data.sortedByDescending { session -> session.isCurrent }, sessionsLoading = false, sessionsLoaded = true) }
                    val pending = _state.value.pending
                    if (pending == OTHERS && !_state.value.canRevokeOthers || pending != null && pending != OTHERS && r.data.none { it.id == pending }) dismiss()
                }
                is Outcome.Failure -> _state.update { it.copy(sessionsLoading = false, sessionsError = r.message) }
            }
        }
    }
    private fun loadHistory() {
        if (historyJob?.isActive == true) return
        _state.update { it.copy(historyLoading = true, historyError = null) }
        historyJob = viewModelScope.launch {
            when (val r = repo.history()) {
                is Outcome.Success -> _state.update { it.copy(events = r.data, historyLoading = false, historyLoaded = true) }
                is Outcome.Failure -> _state.update { it.copy(historyLoading = false, historyError = r.message) }
            }
        }
    }
    fun ask(session: DeviceSession) {
        val s = _state.value
        if (s.busy || s.sessionsLoading || s.sessionsError != null || s.sessions.none { it.id == session.id }) return
        saved["pending"] = session.id
        _state.update { it.copy(pending = session.id, mutationError = null) }
    }
    fun askOthers() {
        val s = _state.value
        if (s.busy || s.sessionsLoading || s.sessionsError != null || !s.canRevokeOthers) return
        saved["pending"] = OTHERS
        _state.update { it.copy(pending = OTHERS, mutationError = null) }
    }
    fun dismiss() {
        if (_state.value.busy) return
        saved["pending"] = null
        _state.update { it.copy(pending = null, mutationError = null) }
    }
    fun confirm() {
        val s = _state.value
        if (s.busy || s.sessionsLoading || s.sessionsError != null) return
        val target = s.target
        if (s.pending != OTHERS && target == null || s.pending == OTHERS && !s.canRevokeOthers) return
        _state.update { it.copy(busy = true, mutationError = null) }
        viewModelScope.launch {
            val result = if (s.pending == OTHERS) repo.revokeOthers() else repo.revoke(requireNotNull(target))
            when (result) {
                is Outcome.Failure -> _state.update { it.copy(busy = false, mutationError = result.message) }
                is Outcome.Success -> {
                    _state.update { it.copy(busy = false, message = if (target?.isCurrent == true) null else CurrentStrings.value.accountAccess.done) }
                    dismiss()
                    // Success envelopes contain no remaining devices: reconcile once with the API.
                    // Revoking this device already cleared the local session in the repository.
                    if (target?.isCurrent != true) loadSessions()
                }
            }
        }
    }
    fun consumeMessage() { _state.update { it.copy(message = null) } }
    companion object { const val OTHERS = "others" }
}
