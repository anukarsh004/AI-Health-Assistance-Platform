/**
 * MedAssist AI — Main Application Controller
 * Handles routing, Supabase auth, and all user interactions.
 */

// ===== Session Management =====
let currentUser = null;
let currentProfile = null;

function getUser() { return currentProfile || currentUser; }

async function refreshUser() {
    try {
        const session = await AuthDB.getSession();
        if (session) {
            currentUser = session.user;
            currentProfile = await AuthDB.getProfile();
            return currentProfile;
        }
    } catch (e) {
        console.warn('Session refresh failed:', e.message);
    }
    currentUser = null;
    currentProfile = null;
    return null;
}

// ===== Toast Notifications =====
const MAX_TOASTS = 5;

function showToast(message, type = 'success') {
    let container = document.querySelector('.toast-container');
    if (!container) {
        container = document.createElement('div');
        container.className = 'toast-container';
        document.body.appendChild(container);
    }

    // Limit the number of toasts on screen
    const existing = container.querySelectorAll('.toast');
    if (existing.length >= MAX_TOASTS) {
        existing[0].remove();
    }

    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    const icons = { success: 'fa-check-circle', error: 'fa-exclamation-circle', info: 'fa-info-circle' };
    // Escape message to prevent XSS in toasts
    toast.innerHTML = `<i class="fas ${icons[type] || icons.info}"></i> ${escapeHtml(message)}`;
    container.appendChild(toast);
    setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transform = 'translateX(40px)';
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

// ===== Router =====
function navigate(route) {
    // Sanitize route to prevent injection
    const safeRoute = String(route).replace(/[^a-zA-Z0-9/_-]/g, '');
    window.location.hash = '#/' + safeRoute;
}

async function handleRoute() {
    const hash = window.location.hash.slice(2) || '';
    const app = document.getElementById('app');

    // Check Supabase config
    if (!isSupabaseConfigured()) {
        app.innerHTML = renderSetupPage();
        return;
    }

    const user = await refreshUser();

    if (!user && hash !== 'login' && hash !== 'register') { navigate('login'); return; }
    if (user && (hash === 'login' || hash === 'register' || hash === '')) { navigate('dashboard'); return; }

    // Stop any active recording when navigating away from consultation
    if (hash !== 'consultation' && isRecording) {
        stopRecordingSilently();
    }

    let html = '';
    try {
        if (hash === 'login') html = renderLoginPage();
        else if (hash === 'register') html = renderRegisterPage();
        else if (hash === 'dashboard') html = await renderDashboardPage();
        else if (hash === 'patients') html = await renderPatientsPage();
        else if (hash.startsWith('patient/')) html = await renderPatientDetailPage(hash.split('/')[1]);
        else if (hash === 'consultation') html = await renderConsultationPage();
        else if (hash.startsWith('consultation/')) html = await renderConsultationDetailPage(hash.split('/')[1]);
        else if (hash === 'billing') html = await renderBillingPage();
        else if (hash === 'chatbot') html = renderChatbotPage();
        else if (hash === 'appointments') html = await renderAppointmentsPage();
        else if (hash === 'reports') html = await renderReportsPage();
        else if (hash === 'settings') html = renderSettingsPage();
        else { navigate('dashboard'); return; }
    } catch (e) {
        console.error('Route error:', e);
        // Sanitize error message to prevent leaking internal details
        const safeMessage = sanitizeErrorMessage(e.message);
        html = `<div class="empty-state" style="min-height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center"><i class="fas fa-exclamation-triangle"></i><h3>Something went wrong</h3><p>${escapeHtml(safeMessage)}</p></div>`;
    }
    app.innerHTML = html;
    bindPageEvents(hash);
}

/**
 * Sanitize error messages to avoid leaking internal DB/server details.
 */
function sanitizeErrorMessage(msg) {
    if (!msg) return 'An unexpected error occurred.';
    const lowerMsg = msg.toLowerCase();
    // Hide messages that might reveal internal structure
    if (lowerMsg.includes('relation') || lowerMsg.includes('column') || lowerMsg.includes('violates') ||
        lowerMsg.includes('permission denied') || lowerMsg.includes('syntax error') ||
        lowerMsg.includes('jwt') || lowerMsg.includes('token')) {
        return 'A database error occurred. Please try again or contact support.';
    }
    // Truncate very long error messages
    return msg.length > 200 ? msg.slice(0, 200) + '…' : msg;
}

function renderSetupPage() {
    return `<div class="auth-page"><div class="auth-container"><div class="auth-card">
        <div class="auth-logo"><div class="logo-icon"><i class="fas fa-cog"></i></div><h1>Setup Required</h1><p>Connect your Supabase project</p></div>
        <div style="color:var(--text-secondary);font-size:14px;line-height:1.8">
            <p><strong>1.</strong> Go to <a href="https://supabase.com" target="_blank" rel="noopener noreferrer">supabase.com</a> → Create a free project</p>
            <p><strong>2.</strong> Go to <strong>SQL Editor</strong> → Paste contents of <code>supabase-schema.sql</code> → Run</p>
            <p><strong>3.</strong> Go to <strong>Settings → API</strong> → Copy your <strong>Project URL</strong> and <strong>anon key</strong></p>
            <p><strong>4.</strong> Open <code>js/supabase-config.js</code> and replace the placeholders</p>
            <p><strong>5.</strong> Refresh this page</p>
        </div></div></div></div>`;
}

// ===== Event Bindings =====
function bindPageEvents(hash) {
    if (hash === 'login') {
        document.getElementById('loginForm')?.addEventListener('submit', async (e) => {
            e.preventDefault();
            const btn = e.target.querySelector('button[type="submit"]');
            btn.disabled = true;
            btn.innerHTML = `<i class="fas fa-spinner fa-spin"></i> ${t('auth.signingIn')}`;
            const email = document.getElementById('loginEmail').value.trim();
            const password = document.getElementById('loginPassword').value;

            // Basic validation
            if (!email || !password) {
                showToast('Please fill in all fields', 'error');
                btn.disabled = false;
                btn.innerHTML = `<i class="fas fa-sign-in-alt"></i> ${t('auth.signIn')}`;
                return;
            }

            try {
                await AuthDB.signIn(email, password);
                showToast('Welcome back!');
                navigate('dashboard');
            } catch (err) {
                showToast(err.message, 'error');
                btn.disabled = false;
                btn.innerHTML = `<i class="fas fa-sign-in-alt"></i> ${t('auth.signIn')}`;
            }
        });
    }
    if (hash === 'register') {
        document.getElementById('registerForm')?.addEventListener('submit', async (e) => {
            e.preventDefault();
            const btn = e.target.querySelector('button[type="submit"]');
            btn.disabled = true;
            btn.innerHTML = `<i class="fas fa-spinner fa-spin"></i> ${t('auth.registering')}`;

            const password = document.getElementById('regPassword').value;
            const email = document.getElementById('regEmail').value.trim();
            const firstName = document.getElementById('regFirst').value.trim();
            const lastName = document.getElementById('regLast').value.trim();

            // Validation
            if (!email || !password || !firstName || !lastName) {
                showToast('Please fill in all fields', 'error');
                btn.disabled = false;
                btn.innerHTML = `<i class="fas fa-user-plus"></i> ${t('auth.register')}`;
                return;
            }
            if (password !== document.getElementById('regPassword2').value) {
                showToast('Passwords do not match', 'error');
                btn.disabled = false;
                btn.innerHTML = `<i class="fas fa-user-plus"></i> ${t('auth.register')}`;
                return;
            }
            if (password.length < 6) {
                showToast('Password must be at least 6 characters', 'error');
                btn.disabled = false;
                btn.innerHTML = `<i class="fas fa-user-plus"></i> ${t('auth.register')}`;
                return;
            }
            // Email format validation
            const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!emailPattern.test(email)) {
                showToast('Please enter a valid email address', 'error');
                btn.disabled = false;
                btn.innerHTML = `<i class="fas fa-user-plus"></i> ${t('auth.register')}`;
                return;
            }

            try {
                await AuthDB.signUp({ email, password, firstName, lastName });
                showToast('Account created! Check your email to confirm, then log in.', 'info');
                navigate('login');
            } catch (err) {
                showToast(err.message, 'error');
                btn.disabled = false;
                btn.innerHTML = `<i class="fas fa-user-plus"></i> ${t('auth.register')}`;
            }
        });
    }

    // Close mobile sidebar on navigation
    if (hash !== 'login' && hash !== 'register') {
        const sidebar = document.getElementById('sidebar');
        if (sidebar) sidebar.classList.remove('open');
    }
}

async function logoutUser() {
    try {
        await AuthDB.signOut();
    } catch (e) {
        console.warn('Logout error:', e.message);
    }
    currentUser = null;
    currentProfile = null;
    navigate('login');
    showToast('Logged out successfully', 'info');
}

// ===== Speech-to-Text =====
let recognition = null;
let isRecording = false;
let accumulatedFinalText = '';
let recordingTimer = null;
let recordingSeconds = 0;

function stopRecordingSilently() {
    isRecording = false;
    clearInterval(recordingTimer);
    recordingTimer = null;
    if (recognition) {
        try { recognition.stop(); } catch (e) { /* ignore */ }
        recognition = null;
    }
}

function updateTimer() {
    recordingSeconds++;
    const status = document.getElementById('recordingStatus');
    if (status) {
        const mins = Math.floor(recordingSeconds / 60);
        const secs = recordingSeconds % 60;
        status.textContent = `${t('c.recording')} (${mins}:${secs.toString().padStart(2, '0')})`;
    }
}

function toggleRecording() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
        showToast('Speech recognition not supported in this browser', 'error');
        return;
    }
    const btn = document.getElementById('recordBtn');
    const status = document.getElementById('recordingStatus');
    const textarea = document.getElementById('transcriptArea');
    const waveform = document.getElementById('waveformBars');

    if (!btn || !status || !textarea) return;

    if (isRecording) {
        // Stop recording
        stopRecordingSilently();
        btn.classList.remove('recording');
        btn.innerHTML = '<i class="fas fa-microphone"></i>';
        status.textContent = t('c.stopped');
        status.classList.remove('active');
        if (waveform) waveform.style.display = 'none';
        
        // If textarea is not empty, automatically click process after half a second
        if (textarea.value.trim().length > 0) {
            setTimeout(processTranscript, 500);
        }
    } else {
        // Start recording
        const rec = new SpeechRecognition();
        rec.continuous = true;
        rec.interimResults = true;
        rec.lang = I18N.getLang() === 'hi' ? 'hi-IN' : 'en-IN';

        // The text that was already in the textarea before we started
        const baseText = textarea.value;
        let processedFinals = '';

        rec.onresult = (e) => {
            let currentFinal = '';
            let interim = '';
            
            // Only process results from resultIndex onward to avoid re-reading old finals
            for (let i = e.resultIndex; i < e.results.length; i++) {
                const transcript = e.results[i][0].transcript;
                if (e.results[i].isFinal) {
                    currentFinal += transcript + ' ';
                } else {
                    interim += transcript;
                }
            }

            // Android Duplication Bug Fix: Detect if Speech engine is throwing the entire sentence payload into the new final
            if (currentFinal) {
                const normCurrent = currentFinal.trim().toLowerCase();
                const normProcessed = processedFinals.trim().toLowerCase();
                
                if (normProcessed && normCurrent.startsWith(normProcessed)) {
                    processedFinals = currentFinal; // Overwrite duplicate history
                } else {
                    processedFinals += currentFinal; // Standard desktop append
                }
            }

            // Same bug check for interim results
            let displayInterim = interim;
            if (interim) {
                const normInterim = interim.trim().toLowerCase();
                const normProcessed = processedFinals.trim().toLowerCase();
                
                if (normProcessed && normInterim.startsWith(normProcessed)) {
                    displayInterim = interim.substring(normProcessed.length).trim();
                }
            }

            // Display: base text + properly deduplicated finalized text + sanitized interim
            const mainSep = baseText && (processedFinals || displayInterim) ? ' ' : '';
            const intSep = processedFinals && displayInterim && !processedFinals.endsWith(' ') ? ' ' : '';
            textarea.value = baseText + mainSep + processedFinals + intSep + displayInterim;
            
            // Pulse waveform
            if (waveform) {
                waveform.style.opacity = '1';
                clearTimeout(waveform.timeout);
                waveform.timeout = setTimeout(() => { if (isRecording) waveform.style.opacity = '0.7'; }, 500);
            }
        };

        rec.onerror = (e) => {
            // 'not-allowed' means the user denied microphone permission
            if (e.error === 'not-allowed' || e.error === 'service-not-allowed') {
                showToast('Microphone permission denied. Please allow microphone access.', 'error');
            } else if (e.error === 'no-speech') {
                // no-speech is common; don't stop, just notify briefly
                showToast('No speech detected — try speaking louder', 'info');
                return; // Don't stop recording for no-speech
            } else if (e.error === 'network') {
                showToast('Network error — speech recognition requires internet', 'error');
            } else {
                showToast('Speech error: ' + e.error, 'error');
            }
            stopRecordingSilently();
            btn.classList.remove('recording');
            btn.innerHTML = '<i class="fas fa-microphone"></i>';
            status.textContent = t('c.stopped');
            status.classList.remove('active');
            if (waveform) waveform.style.display = 'none';
        };

        rec.onend = () => {
            // Auto-restart if still supposed to be recording (browser stops after silence)
            if (isRecording && recognition === rec) {
                try { rec.start(); } catch (e) {
                    // Can't restart — stop cleanly
                    stopRecordingSilently();
                    btn.classList.remove('recording');
                    btn.innerHTML = '<i class="fas fa-microphone"></i>';
                    status.textContent = t('c.stopped');
                    status.classList.remove('active');
                    if (waveform) waveform.style.display = 'none';
                }
            }
        };

        try {
            rec.start();
            recognition = rec;
            isRecording = true;
            recordingSeconds = 0;
            recordingTimer = setInterval(updateTimer, 1000);
            updateTimer(); // Show immediately
            
            btn.classList.add('recording');
            btn.innerHTML = '<i class="fas fa-stop"></i>';
            status.classList.add('active');
            if (waveform) {
                waveform.style.display = 'flex';
                waveform.style.opacity = '0.7';
            }
        } catch (e) {
            showToast('Could not start recording: ' + e.message, 'error');
            stopRecordingSilently();
        }
    }
}

// ===== NLP Processing =====
let currentNlpResult = null;

function processTranscript() {
    const transcript = document.getElementById('transcriptArea')?.value.trim();
    if (!transcript) { showToast('Please enter or record a transcript first', 'error'); return; }

    // Show processing indicator
    const analyzeBtn = document.querySelector('#nlpResultsCard')?.previousElementSibling?.querySelector('.btn-primary') || document.querySelector('.btn-primary[onclick*="processTranscript"]');
    if (analyzeBtn) {
        analyzeBtn.disabled = true;
        analyzeBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Analyzing...';
    }

    // Use setTimeout to allow UI to update before processing
    setTimeout(() => {
        currentNlpResult = NLPEngine.processTranscript(transcript);
        const r = currentNlpResult;
        const nlpCard = document.getElementById('nlpResultsCard');
        if (nlpCard) {
            nlpCard.style.display = 'block';
            nlpCard.classList.add('slide-up');
        }

        const nlpResults = document.getElementById('nlpResults');
        if (!nlpResults) return;

        // Build age/duration info if detected
        const metaInfo = [];
        if (r.age) metaInfo.push(`<span class="nlp-tag"><i class="fas fa-user"></i> Age: ${r.age}</span>`);
        if (r.duration) metaInfo.push(`<span class="nlp-tag"><i class="fas fa-clock"></i> ${escapeHtml(r.duration)}</span>`);

        nlpResults.innerHTML = `
            <div class="nlp-results">
                ${metaInfo.length ? `<div class="nlp-section" style="grid-column:1/-1"><h4><i class="fas fa-info-circle"></i> Patient Info</h4><div>${metaInfo.join(' ')}</div></div>` : ''}
                <div class="nlp-section"><h4><i class="fas fa-notes-medical"></i> ${t('c.chiefComplaint')}</h4><p>${escapeHtml(r.chiefComplaint || t('c.noneDetected'))}</p></div>
                <div class="nlp-section"><h4><i class="fas fa-thermometer"></i> ${t('c.symptoms')}</h4><div>${r.symptoms.length ? r.symptoms.map(s=>`<span class="nlp-tag">${escapeHtml(s)}</span>`).join('') : `<span style="color:var(--text-muted)">${t('c.noneDetected')}</span>`}</div></div>
                <div class="nlp-section"><h4><i class="fas fa-diagnoses"></i> ${t('c.diagnosis')}</h4><div>${r.diagnosis.length ? r.diagnosis.map(d=>`<span class="nlp-tag diagnosis">${escapeHtml(d)}</span>`).join('') : `<span style="color:var(--text-muted)">${t('c.noneDetected')}</span>`}</div></div>
                <div class="nlp-section"><h4><i class="fas fa-pills"></i> ${t('c.medications')}</h4><div>${r.medications.length ? r.medications.map(m=>`<span class="nlp-tag medication">${escapeHtml(m)}</span>`).join('') : `<span style="color:var(--text-muted)">${t('c.noneDetected')}</span>`}</div></div>
                <div class="nlp-section"><h4><i class="fas fa-allergies"></i> ${t('c.allergies')}</h4><div>${r.allergies.length ? r.allergies.map(a=>`<span class="nlp-tag allergy">${escapeHtml(a)}</span>`).join('') : `<span style="color:var(--text-muted)">${t('c.noneDetected')}</span>`}</div></div>
                <div class="nlp-section"><h4><i class="fas fa-heartbeat"></i> ${t('c.vitals')}</h4><ul class="info-list">${Object.entries(r.vitals).map(([k,v])=>`<li><span class="label">${escapeHtml(k.replace(/_/g,' ').replace(/\b\w/g, c => c.toUpperCase()))}</span><span class="value">${escapeHtml(String(v))}</span></li>`).join('') || `<li style="color:var(--text-muted)">${t('c.noneDetected')}</li>`}</ul></div>
            </div>
            <div class="card" style="margin-top:16px;background:var(--gradient-subtle)"><h4 style="margin-bottom:8px"><i class="fas fa-file-medical-alt"></i> ${t('c.summary')}</h4><p style="color:var(--text-secondary);line-height:1.8">${escapeHtml(r.summary || t('c.noSummary'))}</p></div>`;

        // Restore button
        if (analyzeBtn) {
            analyzeBtn.disabled = false;
            analyzeBtn.innerHTML = `<i class="fas fa-brain"></i> ${t('c.analyze')}`;
        }
        showToast('NLP analysis complete!');
    }, 50);
}


async function saveConsultation() {
    if (!currentNlpResult) { showToast('Please analyze a transcript first', 'error'); return; }

    const patientSelect = document.getElementById('consultPatient');
    const patientValue = patientSelect ? patientSelect.value : '';
    const transcript = document.getElementById('transcriptArea')?.value || '';
    const r = currentNlpResult;

    // FIX: Properly handle empty patient selection — use null, not 0
    const patientId = patientValue ? Number(patientValue) : null;

    // Validate patientId is a valid number if provided
    if (patientValue && (isNaN(patientId) || patientId <= 0)) {
        showToast('Invalid patient selection', 'error');
        return;
    }

    // Disable save button to prevent double-submit
    const saveBtn = document.querySelector('#nlpResultsCard .btn-primary');
    if (saveBtn) {
        saveBtn.disabled = true;
        saveBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i>';
    }

    try {
        const consultation = await ConsultationsDB.create({
            patientId: patientId,
            rawTranscript: transcript,
            chiefComplaint: r.chiefComplaint,
            symptoms: r.symptoms.join(', '),
            diagnosis: r.diagnosis.join(', '),
            medications: r.medications.join(', '),
            allergiesNoted: r.allergies.join(', '),
            vitals: r.vitals,  // FIX: Pass object directly, Supabase JSONB handles it
            consultationSummary: r.summary,
            status: 'completed'
        });
        await InvoicesDB.create({
            consultationId: consultation.id,
            patientId: patientId,
            consultationFee: 500, medicationCharges: 0, labCharges: 0,
            procedureCharges: 0, discount: 0, taxRate: 18,
            status: 'pending', paymentMethod: 'cash'
        });

        // Clear state after successful save
        currentNlpResult = null;

        showToast('Consultation saved to database!');
        navigate('consultation/' + consultation.id);
    } catch (err) {
        showToast('Error saving consultation: ' + sanitizeErrorMessage(err.message), 'error');
        if (saveBtn) {
            saveBtn.disabled = false;
            saveBtn.innerHTML = `<i class="fas fa-save"></i> ${t('c.save')}`;
        }
    }
}

// ===== Chat =====
const chatSessionId = 'session_' + Date.now();

function sendChatMessage() {
    const input = document.getElementById('chatInput');
    if (!input) return;
    const msg = input.value.trim();
    if (!msg) return;
    input.value = '';
    const container = document.getElementById('chatMessages');
    if (!container) return;

    // User message (escaped)
    container.innerHTML += `<div class="chat-msg user"><div class="chat-msg-avatar"><i class="fas fa-user"></i></div><div class="chat-msg-bubble">${escapeHtml(msg)}</div></div>`;
    container.innerHTML += `<div class="chat-msg bot" id="typingIndicator"><div class="chat-msg-avatar"><i class="fas fa-robot"></i></div><div class="chat-msg-bubble"><div class="typing-indicator"><span></span><span></span><span></span></div></div></div>`;
    container.scrollTop = container.scrollHeight;

    setTimeout(() => {
        const typing = document.getElementById('typingIndicator');
        if (typing) typing.remove();
        // Bot response contains intentional HTML formatting (bold, br, etc.) from the chatbot
        // But we need to ensure user-supplied data within bot responses is escaped
        const response = HealthChatbot.getResponse(msg, chatSessionId);
        container.innerHTML += `<div class="chat-msg bot"><div class="chat-msg-avatar"><i class="fas fa-robot"></i></div><div class="chat-msg-bubble">${response}</div></div>`;
        container.scrollTop = container.scrollHeight;
        ChatDB.save({ sessionId: chatSessionId, role: 'user', message: msg }).catch(() => {});
        ChatDB.save({ sessionId: chatSessionId, role: 'bot', message: response }).catch(() => {});
    }, 600 + Math.random() * 400);
}

/**
 * Escape HTML to prevent XSS attacks.
 */
function escapeHtml(text) {
    if (text === null || text === undefined) return '';
    const d = document.createElement('div');
    d.textContent = String(text);
    return d.innerHTML.replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

// ===== Patient Search =====
async function searchPatients() {
    const searchInput = document.getElementById('patientSearch');
    if (!searchInput) return;
    const q = searchInput.value.trim();
    const patients = q ? await PatientsDB.search(q) : await PatientsDB.getAll();
    const tbody = document.getElementById('patientsTableBody');
    if (!tbody) return;
    tbody.innerHTML = patients.map(p => `<tr>
        <td>${escapeHtml(p.patientId)}</td><td><strong>${escapeHtml(p.firstName)} ${escapeHtml(p.lastName)}</strong></td>
        <td>${genderText(p.gender)}</td>
        <td>${escapeHtml(p.phone)}</td><td><span class="badge badge-info">${escapeHtml(p.bloodGroup || '-')}</span></td>
        <td>
            <div style="display:flex;gap:4px;">
                <button class="btn btn-sm btn-secondary" onclick="navigate('patient/${p.id}')" title="${t('p.view')}"><i class="fas fa-eye"></i></button>
                <button class="btn btn-sm btn-outline" onclick="showEditPatientModal(${p.id})" title="Edit"><i class="fas fa-edit"></i></button>
                <button class="btn btn-sm btn-danger" onclick="deletePatient(${p.id})" title="Delete"><i class="fas fa-trash"></i></button>
            </div>
        </td></tr>`).join('');
}

// ===== Global UI Utilities =====
function confirmAction(message, callback) {
    const container = document.getElementById('modalContainer') || (() => {
        const div = document.createElement('div');
        div.id = 'modalContainer';
        document.body.appendChild(div);
        return div;
    })();
    container.innerHTML = `
    <div class="modal-overlay" onclick="if(event.target===this)this.remove()">
        <div class="modal" style="max-width: 400px;">
            <div class="modal-header"><h3>Confirm Action</h3><button class="modal-close" onclick="this.closest('.modal-overlay').remove()"><i class="fas fa-times"></i></button></div>
            <div class="modal-body"><p>${escapeHtml(message)}</p></div>
            <div class="modal-footer">
                <button class="btn btn-secondary" onclick="this.closest('.modal-overlay').remove()">Cancel</button>
                <button class="btn btn-danger" id="confirmActionBtn"><i class="fas fa-check"></i> Confirm</button>
            </div>
        </div>
    </div>`;
    document.getElementById('confirmActionBtn').onclick = () => {
        container.innerHTML = '';
        callback();
    };
}

async function deletePatient(id) {
    confirmAction('Are you sure you want to delete this patient? This action cannot be undone.', async () => {
        try {
            await PatientsDB.delete(id);
            showToast('Patient deleted successfully');
            const hash = window.location.hash.slice(2) || '';
            if (hash === 'patients' || hash.startsWith('patient/')) {
                navigate('patients');
            } else {
                navigate('dashboard');
            }
        } catch (e) {
            showToast('Error deleting patient: ' + sanitizeErrorMessage(e.message), 'error');
        }
    });
}

// ===== Modals =====
function showAddPatientModal() {
    const container = document.getElementById('modalContainer');
    if (!container) return;
    container.innerHTML = `
    <div class="modal-overlay" onclick="if(event.target===this)this.remove()">
        <div class="modal"><div class="modal-header"><h3>Add New Patient</h3><button class="modal-close" onclick="this.closest('.modal-overlay').remove()"><i class="fas fa-times"></i></button></div>
        <div class="modal-body"><form id="addPatientForm">
            <div class="form-row"><div class="form-group"><label>First Name *</label><input class="form-control" id="pFirstName" required maxlength="100" pattern="[A-Za-z\\s]+" title="Letters and spaces only"></div><div class="form-group"><label>Last Name *</label><input class="form-control" id="pLastName" required maxlength="100" pattern="[A-Za-z\\s]+" title="Letters and spaces only"></div></div>
            <div class="form-row"><div class="form-group"><label>Date of Birth *</label><input type="date" class="form-control" id="pDob" required max="${new Date().toISOString().split('T')[0]}"></div><div class="form-group"><label>Gender *</label><select class="form-control" id="pGender"><option value="M">Male</option><option value="F">Female</option><option value="O">Other</option></select></div></div>
            <div class="form-row"><div class="form-group"><label>Phone *</label><input class="form-control" id="pPhone" required maxlength="15" pattern="[0-9+\\-\\s]{7,15}" title="Valid phone number (7-15 digits)"></div><div class="form-group"><label>Blood Group</label><select class="form-control" id="pBlood"><option value="">--</option><option>A+</option><option>A-</option><option>B+</option><option>B-</option><option>AB+</option><option>AB-</option><option>O+</option><option>O-</option></select></div></div>
            <div class="form-group"><label>Email</label><input type="email" class="form-control" id="pEmail" maxlength="255"></div>
            <div class="form-group"><label>Address</label><textarea class="form-control" id="pAddress" rows="2" maxlength="500"></textarea></div>
            <div class="form-row"><div class="form-group"><label>Allergies</label><input class="form-control" id="pAllergies" placeholder="e.g. Penicillin" maxlength="500"></div><div class="form-group"><label>Chronic Conditions</label><input class="form-control" id="pChronic" placeholder="e.g. Diabetes" maxlength="500"></div></div>
        </form></div>
        <div class="modal-footer"><button class="btn btn-secondary" onclick="this.closest('.modal-overlay').remove()">Cancel</button><button class="btn btn-primary" id="savePatientBtn" onclick="addPatient()"><i class="fas fa-save"></i> Save Patient</button></div></div></div>`;
}

async function addPatient() {
    const firstName = document.getElementById('pFirstName')?.value.trim();
    const lastName = document.getElementById('pLastName')?.value.trim();
    const dob = document.getElementById('pDob')?.value;
    const phone = document.getElementById('pPhone')?.value.trim();

    // Client-side validation
    if (!firstName || !lastName || !dob || !phone) {
        showToast('Please fill in all required fields', 'error');
        return;
    }

    // Validate phone number format
    if (!/^[0-9+\-\s]{7,15}$/.test(phone)) {
        showToast('Please enter a valid phone number', 'error');
        return;
    }

    // Disable button to prevent double-submit
    const btn = document.getElementById('savePatientBtn');
    if (btn) { btn.disabled = true; btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Saving...'; }

    try {
        await PatientsDB.create({
            firstName, lastName,
            dateOfBirth: dob,
            gender: document.getElementById('pGender')?.value || 'O',
            bloodGroup: document.getElementById('pBlood')?.value || '',
            phone,
            email: document.getElementById('pEmail')?.value.trim() || '',
            address: document.getElementById('pAddress')?.value.trim() || '',
            allergies: document.getElementById('pAllergies')?.value.trim() || '',
            chronicConditions: document.getElementById('pChronic')?.value.trim() || ''
        });
        showToast('Patient added!'); navigate('patients');
    } catch (e) {
        showToast(e.message, 'error');
        if (btn) { btn.disabled = false; btn.innerHTML = '<i class="fas fa-save"></i> Save Patient'; }
    }
}

async function showEditPatientModal(id) {
    const patient = await PatientsDB.getById(id);
    if (!patient) return;
    const container = document.getElementById('modalContainer');
    if (!container) return;
    container.innerHTML = `
    <div class="modal-overlay" onclick="if(event.target===this)this.remove()">
        <div class="modal"><div class="modal-header"><h3>Edit Patient</h3><button class="modal-close" onclick="this.closest('.modal-overlay').remove()"><i class="fas fa-times"></i></button></div>
        <div class="modal-body"><form id="editPatientForm">
            <input type="hidden" id="ePatientId" value="${patient.id}">
            <div class="form-row"><div class="form-group"><label>First Name *</label><input class="form-control" id="eFirstName" value="${escapeHtml(patient.firstName)}" required maxlength="100"></div><div class="form-group"><label>Last Name *</label><input class="form-control" id="eLastName" value="${escapeHtml(patient.lastName)}" required maxlength="100"></div></div>
            <div class="form-row"><div class="form-group"><label>Phone *</label><input class="form-control" id="ePhone" value="${escapeHtml(patient.phone)}" required maxlength="15"></div><div class="form-group"><label>Email</label><input type="email" class="form-control" id="eEmail" value="${escapeHtml(patient.email || '')}" maxlength="255"></div></div>
            <div class="form-group"><label>Address</label><textarea class="form-control" id="eAddress" rows="2" maxlength="500">${escapeHtml(patient.address || '')}</textarea></div>
            <div class="form-row"><div class="form-group"><label>Allergies</label><input class="form-control" id="eAllergies" value="${escapeHtml(patient.allergies || '')}" maxlength="500"></div><div class="form-group"><label>Chronic Conditions</label><input class="form-control" id="eChronic" value="${escapeHtml(patient.chronicConditions || '')}" maxlength="500"></div></div>
        </form></div>
        <div class="modal-footer"><button class="btn btn-secondary" onclick="this.closest('.modal-overlay').remove()">Cancel</button><button class="btn btn-primary" id="updatePatientBtn" onclick="updatePatient()"><i class="fas fa-save"></i> Update Patient</button></div></div></div>`;
}

async function updatePatient() {
    const id = document.getElementById('ePatientId')?.value;
    if (!id) return;
    const firstName = document.getElementById('eFirstName')?.value.trim();
    const lastName = document.getElementById('eLastName')?.value.trim();
    const phone = document.getElementById('ePhone')?.value.trim();
    const email = document.getElementById('eEmail')?.value.trim();
    const address = document.getElementById('eAddress')?.value.trim();
    const allergies = document.getElementById('eAllergies')?.value.trim();
    const chronicConditions = document.getElementById('eChronic')?.value.trim();

    if (!firstName || !lastName || !phone) {
        showToast('Please fill in all required fields', 'error');
        return;
    }

    if (!/^[0-9+\-\s]{7,15}$/.test(phone)) {
        showToast('Please enter a valid phone number', 'error');
        return;
    }

    const btn = document.getElementById('updatePatientBtn');
    if (btn) { btn.disabled = true; btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Updating...'; }

    try {
        await PatientsDB.update(id, { firstName, lastName, phone, email, address, allergies, chronicConditions });
        showToast('Patient updated!');
        document.querySelector('.modal-overlay')?.remove();
        const hash = window.location.hash.slice(2) || '';
        if (hash === 'patients') {
            navigate('patients');
        } else {
            handleRoute();
        }
    } catch (e) {
        showToast(e.message, 'error');
        if (btn) { btn.disabled = false; btn.innerHTML = '<i class="fas fa-save"></i> Update Patient'; }
    }
}

function showAddAppointmentModal() {
    const container = document.getElementById('modalContainer');
    if (!container) return;
    container.innerHTML = `
    <div class="modal-overlay" onclick="if(event.target===this)this.remove()">
        <div class="modal"><div class="modal-header"><h3>New Appointment</h3><button class="modal-close" onclick="this.closest('.modal-overlay').remove()"><i class="fas fa-times"></i></button></div>
        <div class="modal-body"><form id="addAptForm">
            <div class="form-group"><label>Patient Name *</label><input class="form-control" id="aptName" required maxlength="200"></div>
            <div class="form-group"><label>Phone *</label><input class="form-control" id="aptPhone" required maxlength="15" pattern="[0-9+\\-\\s]{7,15}" title="Valid phone number"></div>
            <div class="form-row"><div class="form-group"><label>Date *</label><input type="date" class="form-control" id="aptDate" required min="${new Date().toISOString().split('T')[0]}"></div><div class="form-group"><label>Time *</label><input type="time" class="form-control" id="aptTime" required></div></div>
            <div class="form-group"><label>Reason</label><textarea class="form-control" id="aptReason" rows="2" maxlength="500"></textarea></div>
        </form></div>
        <div class="modal-footer"><button class="btn btn-secondary" onclick="this.closest('.modal-overlay').remove()">Cancel</button><button class="btn btn-primary" id="bookAptBtn" onclick="addAppointment()"><i class="fas fa-save"></i> Book</button></div></div></div>`;
}

async function addAppointment() {
    const name = document.getElementById('aptName')?.value.trim();
    const phone = document.getElementById('aptPhone')?.value.trim();
    const date = document.getElementById('aptDate')?.value;
    const time = document.getElementById('aptTime')?.value;

    if (!name || !phone || !date || !time) {
        showToast('Please fill in all required fields', 'error');
        return;
    }

    const btn = document.getElementById('bookAptBtn');
    if (btn) { btn.disabled = true; btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Booking...'; }

    try {
        await AppointmentsDB.create({
            patientName: name, patientPhone: phone,
            date, time,
            reason: document.getElementById('aptReason')?.value.trim() || '',
            status: 'scheduled'
        });
        showToast('Appointment booked!'); navigate('appointments');
    } catch (e) {
        showToast(e.message, 'error');
        if (btn) { btn.disabled = false; btn.innerHTML = '<i class="fas fa-save"></i> Book'; }
    }
}

async function confirmAppointment(id) {
    if (!validateId(id)) return;
    await AppointmentsDB.update(id, { status: 'confirmed' }); showToast('Confirmed'); navigate('appointments');
}
async function cancelAppointment(id) {
    if (!validateId(id)) return;
    await AppointmentsDB.update(id, { status: 'cancelled' }); showToast('Cancelled', 'info'); navigate('appointments');
}
async function completeAppointment(id) {
    if (!validateId(id)) return;
    await AppointmentsDB.update(id, { status: 'completed' }); showToast('Completed'); navigate('appointments');
}
async function markInvoicePaid(id) {
    if (!validateId(id)) return;
    await InvoicesDB.update(id, { status: 'paid', paymentDate: new Date().toISOString() }); showToast('Marked as paid'); navigate('billing');
}

/**
 * Validate that an ID is a positive integer.
 */
function validateId(id) {
    const num = Number(id);
    if (isNaN(num) || num <= 0 || !Number.isInteger(num)) {
        showToast('Invalid ID', 'error');
        return false;
    }
    return true;
}



// ===== PDF Print Functions =====
async function printPrescription(consultationId) {
    try {
        const c = await ConsultationsDB.getById(consultationId);
        if (!c) { showToast('Consultation not found', 'error'); return; }
        const patient = c.patientId ? await PatientsDB.getById(c.patientId) : null;
        const doctor = getUser();
        const settings = SettingsDB.get();
        PDFGenerator.generatePrescription(c, patient, doctor, settings);
    } catch (e) {
        showToast('Error generating prescription', 'error');
        console.error(e);
    }
}

async function printInvoice(invoiceId) {
    try {
        const invoice = await InvoicesDB.getById(invoiceId);
        if (!invoice) { showToast('Invoice not found', 'error'); return; }
        const patient = invoice.patientId ? await PatientsDB.getById(invoice.patientId) : null;
        const doctor = getUser();
        const settings = SettingsDB.get();
        PDFGenerator.generateInvoice(invoice, patient, doctor, settings);
    } catch (e) {
        showToast('Error generating invoice', 'error');
        console.error(e);
    }
}

// ===== Chart Initialization =====
let dashboardChart = null;
let reportTrendChart = null;
let reportDiagnosisChart = null;
let reportStatusChart = null;

function initDashboardChart(consultations, appointments) {
    const canvas = document.getElementById('dashboardChart');
    if (!canvas) return;
    if (dashboardChart) { dashboardChart.destroy(); dashboardChart = null; }

    const labels = [];
    const consData = [];
    const aptData = [];
    for (let i = 6; i >= 0; i--) {
        const d = new Date(); d.setDate(d.getDate() - i);
        const ds = d.toISOString().split('T')[0];
        labels.push(d.toLocaleDateString(undefined, { weekday: 'short' }));
        consData.push(consultations.filter(c => c.date && c.date.startsWith(ds)).length);
        aptData.push(appointments.filter(a => a.date === ds).length);
    }

    dashboardChart = new Chart(canvas, {
        type: 'bar',
        data: {
            labels,
            datasets: [
                { label: t('dash.consultationsLabel'), data: consData, backgroundColor: 'rgba(0, 212, 170, 0.6)', borderColor: '#00d4aa', borderWidth: 1, borderRadius: 6 },
                { label: t('dash.appointmentsLabel'), data: aptData, backgroundColor: 'rgba(124, 58, 237, 0.6)', borderColor: '#7c3aed', borderWidth: 1, borderRadius: 6 }
            ]
        },
        options: {
            responsive: true, maintainAspectRatio: false,
            plugins: { legend: { labels: { color: '#8892a4', font: { family: 'Inter' } } } },
            scales: {
                x: { ticks: { color: '#5a6478' }, grid: { color: 'rgba(255,255,255,0.04)' } },
                y: { beginAtZero: true, ticks: { color: '#5a6478', stepSize: 1 }, grid: { color: 'rgba(255,255,255,0.04)' } }
            }
        }
    });
}

function initReportCharts(consultations, invoices) {
    // 1. Consultation trend — line chart (last 7 days)
    const trendCanvas = document.getElementById('reportTrendChart');
    if (trendCanvas) {
        if (reportTrendChart) { reportTrendChart.destroy(); reportTrendChart = null; }
        const labels = []; const data = [];
        for (let i = 6; i >= 0; i--) {
            const d = new Date(); d.setDate(d.getDate() - i);
            const ds = d.toISOString().split('T')[0];
            labels.push(d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }));
            data.push(consultations.filter(c => c.date && c.date.startsWith(ds)).length);
        }
        reportTrendChart = new Chart(trendCanvas, {
            type: 'line',
            data: {
                labels,
                datasets: [{ label: t('r.totalConsultations'), data, borderColor: '#00d4aa', backgroundColor: 'rgba(0,212,170,0.1)', tension: 0.4, fill: true, pointBackgroundColor: '#00d4aa', pointRadius: 5 }]
            },
            options: {
                responsive: true, maintainAspectRatio: false,
                plugins: { legend: { display: false } },
                scales: {
                    x: { ticks: { color: '#5a6478' }, grid: { color: 'rgba(255,255,255,0.04)' } },
                    y: { beginAtZero: true, ticks: { color: '#5a6478', stepSize: 1 }, grid: { color: 'rgba(255,255,255,0.04)' } }
                }
            }
        });
    }

    // 2. Diagnosis breakdown — doughnut chart
    const diagCanvas = document.getElementById('reportDiagnosisChart');
    if (diagCanvas) {
        if (reportDiagnosisChart) { reportDiagnosisChart.destroy(); reportDiagnosisChart = null; }
        const diagMap = {};
        consultations.forEach(c => {
            (c.diagnosis || '').split(',').filter(Boolean).forEach(d => {
                const trimmed = d.trim();
                if (trimmed) diagMap[trimmed] = (diagMap[trimmed] || 0) + 1;
            });
        });
        const sorted = Object.entries(diagMap).sort((a, b) => b[1] - a[1]).slice(0, 6);
        const colors = ['#00d4aa', '#7c3aed', '#3b82f6', '#f59e0b', '#ef4444', '#10b981'];
        reportDiagnosisChart = new Chart(diagCanvas, {
            type: 'doughnut',
            data: {
                labels: sorted.map(s => s[0]),
                datasets: [{ data: sorted.map(s => s[1]), backgroundColor: colors.slice(0, sorted.length), borderWidth: 0 }]
            },
            options: {
                responsive: true, maintainAspectRatio: false, cutout: '65%',
                plugins: { legend: { position: 'bottom', labels: { color: '#8892a4', font: { family: 'Inter', size: 12 }, padding: 16 } } }
            }
        });
    }

    // 3. Status distribution — polar area chart
    const statusCanvas = document.getElementById('reportStatusChart');
    if (statusCanvas) {
        if (reportStatusChart) { reportStatusChart.destroy(); reportStatusChart = null; }
        const statusMap = {};
        consultations.forEach(c => { statusMap[c.status || 'unknown'] = (statusMap[c.status || 'unknown'] || 0) + 1; });
        const statusColors = { completed: '#10b981', in_progress: '#3b82f6', follow_up: '#f59e0b', cancelled: '#ef4444', unknown: '#5a6478' };
        const entries = Object.entries(statusMap);
        reportStatusChart = new Chart(statusCanvas, {
            type: 'polarArea',
            data: {
                labels: entries.map(e => e[0].replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())),
                datasets: [{ data: entries.map(e => e[1]), backgroundColor: entries.map(e => (statusColors[e[0]] || '#5a6478') + 'aa'), borderWidth: 0 }]
            },
            options: {
                responsive: true, maintainAspectRatio: false,
                plugins: { legend: { position: 'bottom', labels: { color: '#8892a4', font: { family: 'Inter', size: 12 }, padding: 16 } } },
                scales: { r: { ticks: { display: false }, grid: { color: 'rgba(255,255,255,0.06)' } } }
            }
        });
    }
}

async function saveSettings() {
    const btn = document.querySelector('#settingsForm .btn-primary');
    if (btn) { btn.disabled = true; btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Saving...'; }

    try {
        const firstName = document.getElementById('setFirstName')?.value.trim();
        const lastName = document.getElementById('setLastName')?.value.trim();
        
        // Update user profile in Supabase
        if (firstName || lastName) {
            await AuthDB.updateProfile({ first_name: firstName, last_name: lastName });
            if (window.currentUser) {
                window.currentUser.first_name = firstName;
                window.currentUser.last_name = lastName;
            }
        }

        // Save local settings
        const settings = {
            specialization: document.getElementById('setSpecialization')?.value.trim() || '',
            regNumber: document.getElementById('setRegNumber')?.value.trim() || '',
            phone: document.getElementById('setPhone')?.value.trim() || '',
            clinicName: document.getElementById('setClinicName')?.value.trim() || '',
            clinicAddress: document.getElementById('setClinicAddress')?.value.trim() || '',
            clinicPhone: document.getElementById('setClinicPhone')?.value.trim() || '',
            language: document.getElementById('setLanguage')?.value || 'en'
        };
        SettingsDB.save(settings);

        // Apply language change if any
        if (I18N.getLang() !== settings.language) {
            I18N.setLang(settings.language);
            // Re-render occurs on reload
        }

        showToast('Settings saved successfully!');
        setTimeout(() => window.location.reload(), 1000); // Reload to reflect changes globally
    } catch (e) {
        showToast('Failed to save settings: ' + sanitizeErrorMessage(e.message), 'error');
        if (btn) { btn.disabled = false; btn.innerHTML = '<i class="fas fa-save"></i> Save Profile'; }
    }
}

async function exportReportsCSV() {
    try {
        const consultations = await ConsultationsDB.getAll();
        const patients = await PatientsDB.getAll();
        
        const patMap = {};
        patients.forEach(p => patMap[p.id] = p.firstName + ' ' + p.lastName);

        // Helper to safely escape CSV fields
        function csvEscape(val) {
            const str = String(val || '-').replace(/"/g, '""');
            // Always quote fields that may contain commas, newlines, or quotes
            return '"' + str + '"';
        }
        
        let csvContent = "data:text/csv;charset=utf-8,";
        csvContent += "Consultation ID,Patient Name,Date,Status,Chief Complaint,Diagnosis,Medications\n";
        
        consultations.forEach(c => {
            const row = [
                csvEscape(c.consultationId),
                csvEscape(patMap[c.patientId] || 'Unknown'),
                csvEscape(c.date ? new Date(c.date).toLocaleDateString() : '-'),
                csvEscape(c.status),
                csvEscape(c.chiefComplaint),
                csvEscape(c.diagnosis),
                csvEscape(c.medications)
            ].join(',');
            csvContent += row + "\n";
        });
        
        const encodedUri = encodeURI(csvContent);
        const link = document.createElement("a");
        link.setAttribute("href", encodedUri);
        link.setAttribute("download", "consultations_report.csv");
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        showToast('Report exported successfully');
    } catch (e) {
        showToast('Error exporting CSV: ' + sanitizeErrorMessage(e.message), 'error');
    }
}

// ===== Init =====
window.addEventListener('hashchange', handleRoute);
window.addEventListener('DOMContentLoaded', async () => {
    if (!window.location.hash) window.location.hash = '#/login';
    handleRoute();
});
