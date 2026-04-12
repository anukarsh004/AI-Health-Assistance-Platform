/**
 * MedAssist AI — Main Application Controller
 * Handles routing, Supabase auth, and all user interactions.
 */

// ===== Session Management =====
let currentUser = null;
let currentProfile = null;

function getUser() { return currentProfile || currentUser; }

async function refreshUser() {
    const session = await AuthDB.getSession();
    if (session) {
        currentUser = session.user;
        currentProfile = await AuthDB.getProfile();
        return currentProfile;
    }
    currentUser = null;
    currentProfile = null;
    return null;
}

// ===== Toast Notifications =====
function showToast(message, type = 'success') {
    let container = document.querySelector('.toast-container');
    if (!container) { container = document.createElement('div'); container.className = 'toast-container'; document.body.appendChild(container); }
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    const icons = { success: 'fa-check-circle', error: 'fa-exclamation-circle', info: 'fa-info-circle' };
    toast.innerHTML = `<i class="fas ${icons[type] || icons.info}"></i> ${message}`;
    container.appendChild(toast);
    setTimeout(() => { toast.style.opacity = '0'; toast.style.transform = 'translateX(40px)'; setTimeout(() => toast.remove(), 300); }, 3000);
}

// ===== Router =====
function navigate(route) { window.location.hash = '#/' + route; }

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
        else { navigate('dashboard'); return; }
    } catch (e) {
        console.error('Route error:', e);
        html = `<div class="empty-state" style="min-height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center"><i class="fas fa-exclamation-triangle"></i><h3>Something went wrong</h3><p>${e.message}</p></div>`;
    }
    app.innerHTML = html;
    bindPageEvents(hash);
}

function renderSetupPage() {
    return `<div class="auth-page"><div class="auth-container"><div class="auth-card">
        <div class="auth-logo"><div class="logo-icon"><i class="fas fa-cog"></i></div><h1>Setup Required</h1><p>Connect your Supabase project</p></div>
        <div style="color:var(--text-secondary);font-size:14px;line-height:1.8">
            <p><strong>1.</strong> Go to <a href="https://supabase.com" target="_blank">supabase.com</a> → Create a free project</p>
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
            const email = document.getElementById('loginEmail').value.trim();
            const password = document.getElementById('loginPassword').value;
            try {
                await AuthDB.signIn(email, password);
                showToast('Welcome back!');
                navigate('dashboard');
            } catch (err) { showToast(err.message, 'error'); }
        });
    }
    if (hash === 'register') {
        document.getElementById('registerForm')?.addEventListener('submit', async (e) => {
            e.preventDefault();
            const password = document.getElementById('regPassword').value;
            if (password !== document.getElementById('regPassword2').value) { showToast('Passwords do not match', 'error'); return; }
            if (password.length < 6) { showToast('Password must be at least 6 characters', 'error'); return; }
            try {
                await AuthDB.signUp({
                    email: document.getElementById('regEmail').value.trim(),
                    password,
                    firstName: document.getElementById('regFirst').value.trim(),
                    lastName: document.getElementById('regLast').value.trim()
                });
                showToast('Account created! Check your email to confirm, then log in.', 'info');
                navigate('login');
            } catch (err) { showToast(err.message, 'error'); }
        });
    }
}

async function logoutUser() {
    await AuthDB.signOut();
    currentUser = null;
    currentProfile = null;
    navigate('login');
    showToast('Logged out successfully', 'info');
}

// ===== Speech-to-Text =====
let recognition = null;
let isRecording = false;

function toggleRecording() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) { showToast('Speech recognition not supported in this browser', 'error'); return; }
    const btn = document.getElementById('recordBtn');
    const status = document.getElementById('recordingStatus');
    const textarea = document.getElementById('transcriptArea');

    if (isRecording) {
        recognition.stop(); isRecording = false;
        btn.classList.remove('recording'); btn.innerHTML = '<i class="fas fa-microphone"></i>';
        status.textContent = 'Recording stopped'; status.classList.remove('active');
    } else {
        recognition = new SpeechRecognition();
        recognition.continuous = true; recognition.interimResults = true; recognition.lang = 'en-IN';
        recognition.onresult = (e) => {
            let final = '', interim = '';
            for (let i = 0; i < e.results.length; i++) {
                if (e.results[i].isFinal) final += e.results[i][0].transcript + ' ';
                else interim = e.results[i][0].transcript;
            }
            textarea.value = final + interim;
        };
        recognition.onerror = (e) => { showToast('Speech error: ' + e.error, 'error'); toggleRecording(); };
        recognition.onend = () => { if (isRecording) recognition.start(); };
        recognition.start(); isRecording = true;
        btn.classList.add('recording'); btn.innerHTML = '<i class="fas fa-stop"></i>';
        status.textContent = '● Recording...'; status.classList.add('active');
    }
}

// ===== NLP Processing =====
let currentNlpResult = null;

function processTranscript() {
    const transcript = document.getElementById('transcriptArea').value.trim();
    if (!transcript) { showToast('Please enter or record a transcript first', 'error'); return; }

    currentNlpResult = NLPEngine.processTranscript(transcript);
    const r = currentNlpResult;
    document.getElementById('nlpResultsCard').style.display = 'block';
    document.getElementById('nlpResults').innerHTML = `
        <div class="nlp-results">
            <div class="nlp-section"><h4><i class="fas fa-notes-medical"></i> Chief Complaint</h4><p>${r.chiefComplaint || 'Not identified'}</p></div>
            <div class="nlp-section"><h4><i class="fas fa-thermometer"></i> Symptoms</h4><div>${r.symptoms.length ? r.symptoms.map(s=>`<span class="nlp-tag">${s}</span>`).join('') : '<span style="color:var(--text-muted)">None detected</span>'}</div></div>
            <div class="nlp-section"><h4><i class="fas fa-diagnoses"></i> Diagnosis</h4><div>${r.diagnosis.length ? r.diagnosis.map(d=>`<span class="nlp-tag diagnosis">${d}</span>`).join('') : '<span style="color:var(--text-muted)">None detected</span>'}</div></div>
            <div class="nlp-section"><h4><i class="fas fa-pills"></i> Medications</h4><div>${r.medications.length ? r.medications.map(m=>`<span class="nlp-tag medication">${m}</span>`).join('') : '<span style="color:var(--text-muted)">None detected</span>'}</div></div>
            <div class="nlp-section"><h4><i class="fas fa-allergies"></i> Allergies</h4><div>${r.allergies.length ? r.allergies.map(a=>`<span class="nlp-tag allergy">${a}</span>`).join('') : '<span style="color:var(--text-muted)">None detected</span>'}</div></div>
            <div class="nlp-section"><h4><i class="fas fa-heartbeat"></i> Vitals</h4><ul class="info-list">${Object.entries(r.vitals).map(([k,v])=>`<li><span class="label">${k.replace(/_/g,' ')}</span><span class="value">${v}</span></li>`).join('') || '<li style="color:var(--text-muted)">None detected</li>'}</ul></div>
        </div>
        <div class="card" style="margin-top:16px;background:var(--gradient-subtle)"><h4 style="margin-bottom:8px"><i class="fas fa-file-medical-alt"></i> Auto-Generated Summary</h4><p style="color:var(--text-secondary);line-height:1.8">${r.summary || 'No summary generated'}</p></div>`;
    showToast('NLP analysis complete!');
}

async function saveConsultation() {
    if (!currentNlpResult) { showToast('Please analyze a transcript first', 'error'); return; }
    const patientId = document.getElementById('consultPatient').value;
    const transcript = document.getElementById('transcriptArea').value;
    const r = currentNlpResult;
    try {
        const consultation = await ConsultationsDB.create({
            patientId: patientId ? Number(patientId) : null, rawTranscript: transcript,
            chiefComplaint: r.chiefComplaint, symptoms: r.symptoms.join(', '), diagnosis: r.diagnosis.join(', '),
            medications: r.medications.join(', '), allergiesNoted: r.allergies.join(', '),
            vitals: JSON.stringify(r.vitals), consultationSummary: r.summary, status: 'completed'
        });
        await InvoicesDB.create({ consultationId: consultation.id, patientId: patientId ? Number(patientId) : null,
            consultationFee: 500, medicationCharges: 0, labCharges: 0, procedureCharges: 0, discount: 0, taxRate: 18, status: 'pending', paymentMethod: 'cash' });
        showToast('Consultation saved to database!');
        navigate('consultation/' + consultation.id);
    } catch (err) { showToast('Error: ' + err.message, 'error'); }
}

// ===== Chat =====
const chatSessionId = 'session_' + Date.now();

function sendChatMessage() {
    const input = document.getElementById('chatInput');
    const msg = input.value.trim();
    if (!msg) return;
    input.value = '';
    const container = document.getElementById('chatMessages');
    container.innerHTML += `<div class="chat-msg user"><div class="chat-msg-avatar"><i class="fas fa-user"></i></div><div class="chat-msg-bubble">${escapeHtml(msg)}</div></div>`;
    container.innerHTML += `<div class="chat-msg bot" id="typingIndicator"><div class="chat-msg-avatar"><i class="fas fa-robot"></i></div><div class="chat-msg-bubble"><div class="typing-indicator"><span></span><span></span><span></span></div></div></div>`;
    container.scrollTop = container.scrollHeight;

    setTimeout(() => {
        document.getElementById('typingIndicator')?.remove();
        const response = HealthChatbot.getResponse(msg, chatSessionId);
        container.innerHTML += `<div class="chat-msg bot"><div class="chat-msg-avatar"><i class="fas fa-robot"></i></div><div class="chat-msg-bubble">${response}</div></div>`;
        container.scrollTop = container.scrollHeight;
        ChatDB.save({ sessionId: chatSessionId, role: 'user', message: msg }).catch(() => {});
        ChatDB.save({ sessionId: chatSessionId, role: 'bot', message: response }).catch(() => {});
    }, 600 + Math.random() * 400);
}

function escapeHtml(text) { const d = document.createElement('div'); d.textContent = text; return d.innerHTML; }

// ===== Patient Search =====
async function searchPatients() {
    const q = document.getElementById('patientSearch').value.trim();
    const patients = q ? await PatientsDB.search(q) : await PatientsDB.getAll();
    document.getElementById('patientsTableBody').innerHTML = patients.map(p => `<tr>
        <td>${p.patientId}</td><td><strong>${p.firstName} ${p.lastName}</strong></td>
        <td>${p.gender === 'M' ? 'Male' : p.gender === 'F' ? 'Female' : 'Other'}</td>
        <td>${p.phone}</td><td><span class="badge badge-info">${p.bloodGroup || '-'}</span></td>
        <td><button class="btn btn-sm btn-secondary" onclick="navigate('patient/${p.id}')"><i class="fas fa-eye"></i> View</button></td></tr>`).join('');
}

// ===== Modals =====
function showAddPatientModal() {
    document.getElementById('modalContainer').innerHTML = `
    <div class="modal-overlay" onclick="if(event.target===this)this.remove()">
        <div class="modal"><div class="modal-header"><h3>Add New Patient</h3><button class="modal-close" onclick="this.closest('.modal-overlay').remove()"><i class="fas fa-times"></i></button></div>
        <div class="modal-body"><form id="addPatientForm">
            <div class="form-row"><div class="form-group"><label>First Name *</label><input class="form-control" id="pFirstName" required></div><div class="form-group"><label>Last Name *</label><input class="form-control" id="pLastName" required></div></div>
            <div class="form-row"><div class="form-group"><label>Date of Birth *</label><input type="date" class="form-control" id="pDob" required></div><div class="form-group"><label>Gender *</label><select class="form-control" id="pGender"><option value="M">Male</option><option value="F">Female</option><option value="O">Other</option></select></div></div>
            <div class="form-row"><div class="form-group"><label>Phone *</label><input class="form-control" id="pPhone" required></div><div class="form-group"><label>Blood Group</label><select class="form-control" id="pBlood"><option value="">--</option><option>A+</option><option>A-</option><option>B+</option><option>B-</option><option>AB+</option><option>AB-</option><option>O+</option><option>O-</option></select></div></div>
            <div class="form-group"><label>Email</label><input type="email" class="form-control" id="pEmail"></div>
            <div class="form-group"><label>Address</label><textarea class="form-control" id="pAddress" rows="2"></textarea></div>
            <div class="form-row"><div class="form-group"><label>Allergies</label><input class="form-control" id="pAllergies" placeholder="e.g. Penicillin"></div><div class="form-group"><label>Chronic Conditions</label><input class="form-control" id="pChronic" placeholder="e.g. Diabetes"></div></div>
        </form></div>
        <div class="modal-footer"><button class="btn btn-secondary" onclick="this.closest('.modal-overlay').remove()">Cancel</button><button class="btn btn-primary" onclick="addPatient()"><i class="fas fa-save"></i> Save Patient</button></div></div></div>`;
}

async function addPatient() {
    try {
        await PatientsDB.create({
            firstName: document.getElementById('pFirstName').value, lastName: document.getElementById('pLastName').value,
            dateOfBirth: document.getElementById('pDob').value, gender: document.getElementById('pGender').value,
            bloodGroup: document.getElementById('pBlood').value, phone: document.getElementById('pPhone').value,
            email: document.getElementById('pEmail').value, address: document.getElementById('pAddress').value,
            allergies: document.getElementById('pAllergies').value, chronicConditions: document.getElementById('pChronic').value
        });
        showToast('Patient added!'); navigate('patients');
    } catch (e) { showToast(e.message, 'error'); }
}

function showAddAppointmentModal() {
    document.getElementById('modalContainer').innerHTML = `
    <div class="modal-overlay" onclick="if(event.target===this)this.remove()">
        <div class="modal"><div class="modal-header"><h3>New Appointment</h3><button class="modal-close" onclick="this.closest('.modal-overlay').remove()"><i class="fas fa-times"></i></button></div>
        <div class="modal-body"><form id="addAptForm">
            <div class="form-group"><label>Patient Name *</label><input class="form-control" id="aptName" required></div>
            <div class="form-group"><label>Phone *</label><input class="form-control" id="aptPhone" required></div>
            <div class="form-row"><div class="form-group"><label>Date *</label><input type="date" class="form-control" id="aptDate" required></div><div class="form-group"><label>Time *</label><input type="time" class="form-control" id="aptTime" required></div></div>
            <div class="form-group"><label>Reason</label><textarea class="form-control" id="aptReason" rows="2"></textarea></div>
        </form></div>
        <div class="modal-footer"><button class="btn btn-secondary" onclick="this.closest('.modal-overlay').remove()">Cancel</button><button class="btn btn-primary" onclick="addAppointment()"><i class="fas fa-save"></i> Book</button></div></div></div>`;
}

async function addAppointment() {
    try {
        await AppointmentsDB.create({ patientName: document.getElementById('aptName').value, patientPhone: document.getElementById('aptPhone').value,
            date: document.getElementById('aptDate').value, time: document.getElementById('aptTime').value,
            reason: document.getElementById('aptReason').value, status: 'scheduled' });
        showToast('Appointment booked!'); navigate('appointments');
    } catch (e) { showToast(e.message, 'error'); }
}

async function confirmAppointment(id) { await AppointmentsDB.update(id, { status: 'confirmed' }); showToast('Confirmed'); navigate('appointments'); }
async function cancelAppointment(id) { await AppointmentsDB.update(id, { status: 'cancelled' }); showToast('Cancelled', 'info'); navigate('appointments'); }
async function completeAppointment(id) { await AppointmentsDB.update(id, { status: 'completed' }); showToast('Completed'); navigate('appointments'); }
async function markInvoicePaid(id) { await InvoicesDB.update(id, { status: 'paid', paymentDate: new Date().toISOString() }); showToast('Marked as paid'); navigate('billing'); }

// ===== Init =====
window.addEventListener('hashchange', handleRoute);
window.addEventListener('DOMContentLoaded', async () => {
    if (!window.location.hash) window.location.hash = '#/login';
    handleRoute();
});
