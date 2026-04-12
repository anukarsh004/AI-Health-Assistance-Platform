/**
 * Page Renderers for MedAssist AI
 */

function renderLoginPage() {
    return `
    <div class="auth-page">
        <div class="auth-container">
            <div class="auth-card">
                <div class="auth-logo">
                    <div class="logo-icon"><i class="fas fa-heartbeat"></i></div>
                    <h1>MedAssist AI</h1>
                    <p>AI-Powered Health Assistance Platform</p>
                </div>
                <form id="loginForm">
                    <div class="form-group">
                        <label>Email Address</label>
                        <input type="email" class="form-control" id="loginEmail" placeholder="Enter email" required>
                    </div>
                    <div class="form-group">
                        <label>Password</label>
                        <input type="password" class="form-control" id="loginPassword" placeholder="Enter password" required>
                    </div>
                    <button type="submit" class="btn btn-primary btn-block btn-lg">
                        <i class="fas fa-sign-in-alt"></i> Sign In
                    </button>
                </form>
                <div class="auth-link">
                    Don't have an account? <a onclick="navigate('register')">Register here</a>
                </div>

            </div>
        </div>
    </div>`;
}

function renderRegisterPage() {
    return `
    <div class="auth-page">
        <div class="auth-container">
            <div class="auth-card">
                <div class="auth-logo">
                    <div class="logo-icon"><i class="fas fa-heartbeat"></i></div>
                    <h1>Create Account</h1>
                    <p>Join MedAssist AI Platform</p>
                </div>
                <form id="registerForm">
                    <div class="form-row">
                        <div class="form-group"><label>First Name</label><input type="text" class="form-control" id="regFirst" placeholder="First name" required></div>
                        <div class="form-group"><label>Last Name</label><input type="text" class="form-control" id="regLast" placeholder="Last name" required></div>
                    </div>
                    <div class="form-group"><label>Email</label><input type="email" class="form-control" id="regEmail" placeholder="Email address" required></div>
                    <div class="form-group"><label>Password</label><input type="password" class="form-control" id="regPassword" placeholder="Create password" required></div>
                    <div class="form-group"><label>Confirm Password</label><input type="password" class="form-control" id="regPassword2" placeholder="Confirm password" required></div>
                    <button type="submit" class="btn btn-primary btn-block btn-lg"><i class="fas fa-user-plus"></i> Register</button>
                </form>
                <div class="auth-link">Already have an account? <a onclick="navigate('login')">Sign in</a></div>
            </div>
        </div>
    </div>`;
}

function renderSidebar(active) {
    const user = getUser();
    const initial = user ? (user.firstName || user.username || 'D').charAt(0).toUpperCase() : 'D';
    const name = user ? (user.firstName || user.username) : 'Doctor';
    const items = [
        { id: 'dashboard', icon: 'fa-th-large', label: 'Dashboard' },
        { id: 'patients', icon: 'fa-users', label: 'Patients' },
        { id: 'consultation', icon: 'fa-stethoscope', label: 'Consultation' },
        { id: 'billing', icon: 'fa-file-invoice-dollar', label: 'Billing' },
        { id: 'chatbot', icon: 'fa-robot', label: 'AI Chatbot' },
        { id: 'appointments', icon: 'fa-calendar-check', label: 'Appointments' },
        { id: 'reports', icon: 'fa-chart-bar', label: 'Reports' },
    ];
    return `
    <aside class="sidebar" id="sidebar">
        <div class="sidebar-header">
            <div class="logo-icon"><i class="fas fa-heartbeat"></i></div>
            <h2>MedAssist AI</h2>
        </div>
        <nav class="sidebar-nav">
            <div class="nav-label">Main Menu</div>
            ${items.map(i => `<a class="nav-item ${active === i.id ? 'active' : ''}" onclick="navigate('${i.id}')"><i class="fas ${i.icon}"></i> ${i.label}</a>`).join('')}
        </nav>
        <div class="sidebar-footer">
            <div class="sidebar-user">
                <div class="user-avatar">${initial}</div>
                <div class="user-info"><div class="name">${name}</div><div class="role">Doctor</div></div>
            </div>
            <button class="btn btn-logout" onclick="logoutUser()"><i class="fas fa-sign-out-alt"></i> Logout</button>
        </div>
    </aside>`;
}

function wrapPage(active, content) {
    return `
    <button class="mobile-toggle" onclick="document.getElementById('sidebar').classList.toggle('open')"><i class="fas fa-bars"></i></button>
    <div class="app-layout">
        ${renderSidebar(active)}
        <main class="main-content fade-in">${content}</main>
    </div>`;
}

async function renderDashboardPage() {
    const [totalPatients, totalConsultations, todayConsultations, pendingInvoices, todayAppointments, totalRevenue, recentCons, upcomingApts] = await Promise.all([
        PatientsDB.count(), ConsultationsDB.count(), ConsultationsDB.countToday(),
        InvoicesDB.countPending(), AppointmentsDB.countToday(), InvoicesDB.totalRevenue(),
        ConsultationsDB.getAll().then(c => c.slice(0, 5)),
        AppointmentsDB.getUpcoming().then(a => a.slice(0, 5))
    ]);
    return wrapPage('dashboard', `
        <div class="page-header"><div><h1>Dashboard</h1><p>Welcome back! Here's your overview.</p></div></div>
        <div class="stats-grid">
            <div class="stat-card teal"><div class="stat-icon teal"><i class="fas fa-users"></i></div><div class="stat-value">${totalPatients}</div><div class="stat-label">Total Patients</div></div>
            <div class="stat-card purple"><div class="stat-icon purple"><i class="fas fa-stethoscope"></i></div><div class="stat-value">${totalConsultations}</div><div class="stat-label">Consultations</div></div>
            <div class="stat-card blue"><div class="stat-icon blue"><i class="fas fa-calendar-day"></i></div><div class="stat-value">${todayConsultations}</div><div class="stat-label">Today's Visits</div></div>
            <div class="stat-card amber"><div class="stat-icon amber"><i class="fas fa-file-invoice"></i></div><div class="stat-value">${pendingInvoices}</div><div class="stat-label">Pending Invoices</div></div>
            <div class="stat-card green"><div class="stat-icon green"><i class="fas fa-rupee-sign"></i></div><div class="stat-value">₹${totalRevenue.toLocaleString()}</div><div class="stat-label">Total Revenue</div></div>
        </div>
        <div class="grid-2">
            <div class="card"><div class="card-header"><h3 class="card-title">Recent Consultations</h3></div>
                ${recentCons.length ? `<div class="table-container"><table class="data-table"><thead><tr><th>ID</th><th>Patient</th><th>Status</th><th>Date</th></tr></thead><tbody>${(await Promise.all(recentCons.map(async c => {
                    const p = c.patientId ? await PatientsDB.getById(c.patientId) : null;
                    const name = p ? p.firstName + ' ' + p.lastName : 'Unknown';
                    const statusCls = c.status === 'completed' ? 'success' : c.status === 'follow_up' ? 'warning' : 'info';
                    return `<tr style="cursor:pointer" onclick="navigate('consultation/${c.id}')"><td>${c.consultationId}</td><td>${name}</td><td><span class="badge badge-${statusCls}">${c.status}</span></td><td>${new Date(c.date).toLocaleDateString()}</td></tr>`;
                }))).join('')}</tbody></table></div>` : '<div class="empty-state"><i class="fas fa-clipboard-list"></i><p>No consultations yet</p></div>'}
            </div>
            <div class="card"><div class="card-header"><h3 class="card-title">Upcoming Appointments</h3></div>
                ${upcomingApts.length ? `<div class="table-container"><table class="data-table"><thead><tr><th>Patient</th><th>Date</th><th>Time</th><th>Status</th></tr></thead><tbody>${upcomingApts.map(a => {
                    const statusCls = a.status === 'confirmed' ? 'success' : 'info';
                    return `<tr><td>${a.patientName}</td><td>${a.date}</td><td>${a.time}</td><td><span class="badge badge-${statusCls}">${a.status}</span></td></tr>`;
                }).join('')}</tbody></table></div>` : '<div class="empty-state"><i class="fas fa-calendar"></i><p>No upcoming appointments</p></div>'}
            </div>
        </div>
    `);
}

async function renderPatientsPage() {
    const patients = await PatientsDB.getAll();
    return wrapPage('patients', `
        <div class="page-header">
            <div><h1>Patients</h1><p>Manage patient records</p></div>
            <div class="page-header-actions">
                <div class="search-box"><i class="fas fa-search"></i><input type="text" id="patientSearch" placeholder="Search patients..." oninput="searchPatients()"></div>
                <button class="btn btn-primary" onclick="showAddPatientModal()"><i class="fas fa-plus"></i> Add Patient</button>
            </div>
        </div>
        <div class="card">
            <div class="table-container"><table class="data-table"><thead><tr><th>ID</th><th>Name</th><th>Gender</th><th>Phone</th><th>Blood Group</th><th>Actions</th></tr></thead>
            <tbody id="patientsTableBody">${patients.map(p => `<tr>
                <td>${p.patientId}</td><td><strong>${p.firstName} ${p.lastName}</strong></td>
                <td>${p.gender === 'M' ? 'Male' : p.gender === 'F' ? 'Female' : 'Other'}</td>
                <td>${p.phone}</td><td><span class="badge badge-info">${p.bloodGroup || '-'}</span></td>
                <td><button class="btn btn-sm btn-secondary" onclick="navigate('patient/${p.id}')"><i class="fas fa-eye"></i> View</button></td>
            </tr>`).join('')}</tbody></table></div>
            ${!patients.length ? '<div class="empty-state"><i class="fas fa-users"></i><h3>No patients yet</h3><p>Add your first patient to get started</p></div>' : ''}
        </div>
        <div id="modalContainer"></div>
    `);
}

async function renderPatientDetailPage(id) {
    const patient = await PatientsDB.getById(Number(id));
    if (!patient) return wrapPage('patients', '<div class="empty-state"><h3>Patient not found</h3></div>');
    const consultations = await ConsultationsDB.getByPatientId(patient.id);
    const age = patient.dateOfBirth ? Math.floor((Date.now() - new Date(patient.dateOfBirth)) / 31557600000) : '-';
    return wrapPage('patients', `
        <div class="page-header"><div><h1>${patient.firstName} ${patient.lastName}</h1><p>Patient ID: ${patient.patientId}</p></div>
            <button class="btn btn-secondary" onclick="navigate('patients')"><i class="fas fa-arrow-left"></i> Back</button></div>
        <div class="detail-grid">
            <div class="card"><h3 class="card-title" style="margin-bottom:16px">Patient Info</h3>
                <ul class="info-list">
                    <li><span class="label">Age</span><span class="value">${age}</span></li>
                    <li><span class="label">Gender</span><span class="value">${patient.gender === 'M' ? 'Male' : patient.gender === 'F' ? 'Female' : 'Other'}</span></li>
                    <li><span class="label">Blood Group</span><span class="value">${patient.bloodGroup || '-'}</span></li>
                    <li><span class="label">Phone</span><span class="value">${patient.phone}</span></li>
                    <li><span class="label">Email</span><span class="value">${patient.email || '-'}</span></li>
                    <li><span class="label">Allergies</span><span class="value">${patient.allergies || 'None'}</span></li>
                    <li><span class="label">Chronic Conditions</span><span class="value">${patient.chronicConditions || 'None'}</span></li>
                </ul>
            </div>
            <div class="card"><div class="card-header"><h3 class="card-title">Consultation History</h3></div>
                ${consultations.length ? `<div class="table-container"><table class="data-table"><thead><tr><th>ID</th><th>Date</th><th>Diagnosis</th><th>Status</th></tr></thead><tbody>
                ${consultations.map(c => `<tr style="cursor:pointer" onclick="navigate('consultation/${c.id}')"><td>${c.consultationId}</td><td>${new Date(c.date).toLocaleDateString()}</td><td>${c.diagnosis || '-'}</td><td><span class="badge badge-${c.status === 'completed' ? 'success' : 'warning'}">${c.status}</span></td></tr>`).join('')}
                </tbody></table></div>` : '<div class="empty-state"><p>No consultations yet</p></div>'}
            </div>
        </div>
    `);
}

async function renderConsultationPage() {
    const patients = await PatientsDB.getAll();
    return wrapPage('consultation', `
        <div class="page-header"><div><h1>New Consultation</h1><p>Record and analyze patient consultation</p></div></div>
        <div class="grid-2">
            <div class="card">
                <h3 class="card-title" style="margin-bottom:16px">Select Patient</h3>
                <select class="form-control" id="consultPatient">
                    <option value="">-- Select Patient --</option>
                    ${patients.map(p => `<option value="${p.id}">${p.firstName} ${p.lastName} (${p.patientId})</option>`).join('')}
                </select>
                <div class="recording-area" style="margin-top:24px">
                    <button class="record-btn" id="recordBtn" onclick="toggleRecording()"><i class="fas fa-microphone"></i></button>
                    <div class="recording-status" id="recordingStatus">Click to start recording</div>
                </div>
                <h3 class="card-title" style="margin:24px 0 12px">Transcript</h3>
                <textarea class="transcript-area" id="transcriptArea" placeholder="Speak or type the consultation transcript here..."></textarea>
                <button class="btn btn-primary btn-block" style="margin-top:16px" onclick="processTranscript()"><i class="fas fa-brain"></i> Analyze with NLP</button>
            </div>
            <div class="card" id="nlpResultsCard" style="display:none">
                <h3 class="card-title" style="margin-bottom:16px">NLP Analysis Results</h3>
                <div id="nlpResults"></div>
                <button class="btn btn-primary btn-block" style="margin-top:20px" onclick="saveConsultation()"><i class="fas fa-save"></i> Save Consultation</button>
            </div>
        </div>
    `);
}

async function renderConsultationDetailPage(id) {
    const c = await ConsultationsDB.getById(Number(id));
    if (!c) return wrapPage('consultation', '<div class="empty-state"><h3>Consultation not found</h3></div>');
    const patient = c.patientId ? await PatientsDB.getById(c.patientId) : null;
    let vitals = {};
    try { vitals = typeof c.vitals === 'string' ? JSON.parse(c.vitals) : (c.vitals || {}); } catch(e) {}
    return wrapPage('consultation', `
        <div class="page-header"><div><h1>Consultation: ${c.consultationId}</h1><p>Date: ${new Date(c.date).toLocaleString()}</p></div>
            <button class="btn btn-secondary" onclick="navigate('dashboard')"><i class="fas fa-arrow-left"></i> Back</button></div>
        <div class="nlp-results">
            <div class="nlp-section"><h4><i class="fas fa-user"></i> Patient</h4><p>${patient ? patient.firstName + ' ' + patient.lastName : 'Not assigned'}</p></div>
            <div class="nlp-section"><h4><i class="fas fa-notes-medical"></i> Chief Complaint</h4><p>${c.chiefComplaint || '-'}</p></div>
            <div class="nlp-section"><h4><i class="fas fa-thermometer"></i> Symptoms</h4><div>${(c.symptoms || '').split(',').filter(Boolean).map(s => `<span class="nlp-tag">${s.trim()}</span>`).join('') || '-'}</div></div>
            <div class="nlp-section"><h4><i class="fas fa-diagnoses"></i> Diagnosis</h4><div>${(c.diagnosis || '').split(',').filter(Boolean).map(d => `<span class="nlp-tag diagnosis">${d.trim()}</span>`).join('') || '-'}</div></div>
            <div class="nlp-section"><h4><i class="fas fa-pills"></i> Medications</h4><div>${(c.medications || '').split(',').filter(Boolean).map(m => `<span class="nlp-tag medication">${m.trim()}</span>`).join('') || '-'}</div></div>
            <div class="nlp-section"><h4><i class="fas fa-heartbeat"></i> Vitals</h4><ul class="info-list">${Object.entries(vitals).map(([k,v]) => `<li><span class="label">${k.replace(/_/g,' ')}</span><span class="value">${v}</span></li>`).join('') || '<li>No vitals recorded</li>'}</ul></div>
        </div>
        <div class="card" style="margin-top:24px"><h3 class="card-title" style="margin-bottom:12px">Summary</h3><p style="color:var(--text-secondary);line-height:1.8">${c.consultationSummary || 'No summary available'}</p></div>
        <div class="card" style="margin-top:16px"><h3 class="card-title" style="margin-bottom:12px">Raw Transcript</h3><p style="color:var(--text-secondary);line-height:1.8;white-space:pre-wrap">${c.rawTranscript || '-'}</p></div>
    `);
}

async function renderBillingPage() {
    const invoices = await InvoicesDB.getAll();
    const paid = invoices.filter(i => i.status === 'paid');
    const pending = invoices.filter(i => i.status === 'pending');
    const totalRev = paid.reduce((s,i) => s + calcTotal(i), 0);
    const pendingAmt = pending.reduce((s,i) => s + calcTotal(i), 0);
    return wrapPage('billing', `
        <div class="page-header"><div><h1>Billing & Invoices</h1><p>Manage payments and invoices</p></div></div>
        <div class="invoice-summary">
            <div class="invoice-stat"><div class="amount" style="color:var(--success)">₹${totalRev.toLocaleString()}</div><div class="label">Total Revenue</div></div>
            <div class="invoice-stat"><div class="amount" style="color:var(--warning)">₹${pendingAmt.toLocaleString()}</div><div class="label">Pending</div></div>
            <div class="invoice-stat"><div class="amount" style="color:var(--info)">${invoices.length}</div><div class="label">Total Invoices</div></div>
        </div>
        <div class="card"><div class="table-container"><table class="data-table"><thead><tr><th>Invoice ID</th><th>Patient</th><th>Amount</th><th>Status</th><th>Method</th><th>Actions</th></tr></thead>
        <tbody>${(await Promise.all(invoices.map(async i => {
            const p = i.patientId ? await PatientsDB.getById(i.patientId) : null;
            const total = calcTotal(i);
            const cls = i.status === 'paid' ? 'success' : i.status === 'pending' ? 'warning' : 'danger';
            return `<tr><td>${i.invoiceId}</td><td>${p ? p.firstName + ' ' + p.lastName : '-'}</td><td>₹${total.toLocaleString()}</td><td><span class="badge badge-${cls}">${i.status}</span></td><td>${(i.paymentMethod||'cash').toUpperCase()}</td>
            <td>${i.status === 'pending' ? `<button class="btn btn-sm btn-primary" onclick="markInvoicePaid(${i.id})">Mark Paid</button>` : ''}</td></tr>`;
        }))).join('')}</tbody></table></div>
        ${!invoices.length ? '<div class="empty-state"><i class="fas fa-file-invoice"></i><h3>No invoices yet</h3></div>' : ''}
        </div>
    `);
}

function renderChatbotPage() {
    return wrapPage('chatbot', `
        <div class="page-header"><div><h1>AI Health Assistant</h1><p>Chat with MedAssist AI for appointments & symptom checks</p></div></div>
        <div class="chat-container">
            <div class="chat-messages" id="chatMessages">
                <div class="chat-msg bot"><div class="chat-msg-avatar"><i class="fas fa-robot"></i></div>
                <div class="chat-msg-bubble">Hello! 👋 I'm <strong>MedAssist AI</strong>, your health assistant.<br><br>🗓️ <strong>Book an appointment</strong> — Just say "book appointment"<br>🔍 <strong>Check symptoms</strong> — Describe your symptoms<br>❓ <strong>Health queries</strong> — Ask about diet, exercise, sleep<br><br>How can I help you today?</div></div>
            </div>
            <div class="chat-input-area">
                <input type="text" id="chatInput" placeholder="Type your message..." onkeydown="if(event.key==='Enter')sendChatMessage()">
                <button onclick="sendChatMessage()"><i class="fas fa-paper-plane"></i></button>
            </div>
        </div>
    `);
}

async function renderAppointmentsPage() {
    const appointments = await AppointmentsDB.getAll();
    return wrapPage('appointments', `
        <div class="page-header"><div><h1>Appointments</h1><p>Manage patient appointments</p></div>
            <button class="btn btn-primary" onclick="showAddAppointmentModal()"><i class="fas fa-plus"></i> New Appointment</button></div>
        <div class="card"><div class="table-container"><table class="data-table"><thead><tr><th>ID</th><th>Patient</th><th>Date</th><th>Time</th><th>Reason</th><th>Status</th><th>Actions</th></tr></thead>
        <tbody>${appointments.map(a => {
            const cls = a.status === 'completed' ? 'success' : a.status === 'cancelled' ? 'danger' : a.status === 'confirmed' ? 'info' : 'warning';
            return `<tr><td>${a.appointmentId}</td><td>${a.patientName}</td><td>${a.date}</td><td>${a.time}</td><td>${a.reason || '-'}</td><td><span class="badge badge-${cls}">${a.status}</span></td>
            <td>${a.status === 'scheduled' ? `<button class="btn btn-sm btn-primary" onclick="confirmAppointment(${a.id})">Confirm</button> <button class="btn btn-sm btn-danger" onclick="cancelAppointment(${a.id})">Cancel</button>` : a.status === 'confirmed' ? `<button class="btn btn-sm btn-primary" onclick="completeAppointment(${a.id})">Complete</button>` : ''}</td></tr>`;
        }).join('')}</tbody></table></div>
        ${!appointments.length ? '<div class="empty-state"><i class="fas fa-calendar"></i><h3>No appointments</h3></div>' : ''}
        </div><div id="modalContainer"></div>
    `);
}

async function renderReportsPage() {
    const consultations = await ConsultationsDB.getAll();
    return wrapPage('reports', `
        <div class="page-header"><div><h1>Reports</h1><p>View consultation reports</p></div></div>
        <div class="card"><div class="table-container"><table class="data-table"><thead><tr><th>Consultation ID</th><th>Patient</th><th>Date</th><th>Diagnosis</th><th>Status</th><th>Action</th></tr></thead>
        <tbody>${(await Promise.all(consultations.map(async c => {
            const p = c.patientId ? await PatientsDB.getById(c.patientId) : null;
            const cls = c.status === 'completed' ? 'success' : 'warning';
            return `<tr><td>${c.consultationId}</td><td>${p ? p.firstName+' '+p.lastName : '-'}</td><td>${new Date(c.date).toLocaleDateString()}</td><td>${c.diagnosis||'-'}</td><td><span class="badge badge-${cls}">${c.status}</span></td>
            <td><button class="btn btn-sm btn-secondary" onclick="navigate('consultation/${c.id}')"><i class="fas fa-eye"></i> View</button></td></tr>`;
        }))).join('')}</tbody></table></div>
        ${!consultations.length ? '<div class="empty-state"><i class="fas fa-chart-bar"></i><h3>No reports yet</h3></div>' : ''}
        </div>
    `);
}

function calcTotal(inv) {
    const sub = parseFloat(inv.consultationFee||0) + parseFloat(inv.medicationCharges||0) + parseFloat(inv.labCharges||0) + parseFloat(inv.procedureCharges||0);
    const disc = parseFloat(inv.discount||0);
    const tax = (sub - disc) * (parseFloat(inv.taxRate||18) / 100);
    return Math.round(sub - disc + tax);
}
