/**
 * Page Renderers for MedAssist AI
 * All dynamic data is escaped via escapeHtml() to prevent XSS.
 * All UI strings use t() for i18n (Hindi/English).
 */

function renderLoginPage() {
    return `
    <div class="auth-page">
        <div class="auth-container">
            <div class="auth-card">
                <div class="auth-logo">
                    <div class="logo-icon"><i class="fas fa-heartbeat"></i></div>
                    <h1>${t('app.name')}</h1>
                    <p>${t('app.tagline')}</p>
                </div>
                <form id="loginForm" autocomplete="on">
                    <div class="form-group">
                        <label for="loginEmail">${t('auth.email')}</label>
                        <input type="email" class="form-control" id="loginEmail" placeholder="${t('auth.email')}" required autocomplete="email">
                    </div>
                    <div class="form-group">
                        <label for="loginPassword">${t('auth.password')}</label>
                        <input type="password" class="form-control" id="loginPassword" placeholder="${t('auth.password')}" required autocomplete="current-password">
                    </div>
                    <button type="submit" class="btn btn-primary btn-block btn-lg">
                        <i class="fas fa-sign-in-alt"></i> ${t('auth.signIn')}
                    </button>
                </form>
                <div class="auth-link">
                    ${t('auth.noAccount')} <a onclick="navigate('register')">${t('auth.registerHere')}</a>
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
                    <h1>${t('auth.createAccount')}</h1>
                    <p>${t('auth.joinPlatform')}</p>
                </div>
                <form id="registerForm" autocomplete="on">
                    <div class="form-row">
                        <div class="form-group"><label for="regFirst">${t('auth.firstName')}</label><input type="text" class="form-control" id="regFirst" placeholder="${t('auth.firstName')}" required autocomplete="given-name" maxlength="100"></div>
                        <div class="form-group"><label for="regLast">${t('auth.lastName')}</label><input type="text" class="form-control" id="regLast" placeholder="${t('auth.lastName')}" required autocomplete="family-name" maxlength="100"></div>
                    </div>
                    <div class="form-group"><label for="regEmail">${t('auth.email')}</label><input type="email" class="form-control" id="regEmail" placeholder="${t('auth.email')}" required autocomplete="email" maxlength="255"></div>
                    <div class="form-group"><label for="regPassword">${t('auth.password')}</label><input type="password" class="form-control" id="regPassword" placeholder="${t('auth.password')} (min 6)" required autocomplete="new-password" minlength="6"></div>
                    <div class="form-group"><label for="regPassword2">${t('auth.confirmPassword')}</label><input type="password" class="form-control" id="regPassword2" placeholder="${t('auth.confirmPassword')}" required autocomplete="new-password" minlength="6"></div>
                    <button type="submit" class="btn btn-primary btn-block btn-lg"><i class="fas fa-user-plus"></i> ${t('auth.register')}</button>
                </form>
                <div class="auth-link">${t('auth.hasAccount')} <a onclick="navigate('login')">${t('auth.signInHere')}</a></div>
            </div>
        </div>
    </div>`;
}

function renderSidebar(active) {
    const user = getUser();
    const initial = user ? (user.firstName || user.username || 'D').charAt(0).toUpperCase() : 'D';
    const name = user ? escapeHtml(user.firstName || user.username || t('nav.doctor')) : t('nav.doctor');
    const items = [
        { id: 'dashboard', icon: 'fa-th-large', label: t('nav.dashboard') },
        { id: 'patients', icon: 'fa-users', label: t('nav.patients') },
        { id: 'consultation', icon: 'fa-stethoscope', label: t('nav.consultation') },
        { id: 'billing', icon: 'fa-file-invoice-dollar', label: t('nav.billing') },
        { id: 'chatbot', icon: 'fa-robot', label: t('nav.chatbot') },
        { id: 'appointments', icon: 'fa-calendar-check', label: t('nav.appointments') },
        { id: 'reports', icon: 'fa-chart-bar', label: t('nav.reports') },
        { id: 'settings', icon: 'fa-cog', label: t('nav.settings') },
    ];
    return `
    <aside class="sidebar" id="sidebar">
        <div class="sidebar-header">
            <div class="logo-icon"><i class="fas fa-heartbeat"></i></div>
            <h2>${t('app.name')}</h2>
        </div>
        <nav class="sidebar-nav">
            <div class="nav-label">${t('nav.mainMenu')}</div>
            ${items.map(i => `<a class="nav-item ${active === i.id ? 'active' : ''}" onclick="navigate('${i.id}')"><i class="fas ${i.icon}"></i> ${i.label}</a>`).join('')}
        </nav>
        <div class="sidebar-footer">
            <div class="sidebar-user">
                <div class="user-avatar">${initial}</div>
                <div class="user-info"><div class="name">${name}</div><div class="role">${t('nav.doctor')}</div></div>
            </div>
            <button class="btn btn-logout" onclick="logoutUser()"><i class="fas fa-sign-out-alt"></i> ${t('nav.logout')}</button>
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
    const [totalPatients, totalConsultations, todayConsultations, pendingInvoices, todayAppointments, totalRevenue, recentCons, upcomingApts, allCons, allApts] = await Promise.all([
        PatientsDB.count(), ConsultationsDB.count(), ConsultationsDB.countToday(),
        InvoicesDB.countPending(), AppointmentsDB.countToday(), InvoicesDB.totalRevenue(),
        ConsultationsDB.getAll().then(c => c.slice(0, 5)),
        AppointmentsDB.getUpcoming().then(a => a.slice(0, 5)),
        ConsultationsDB.getAll(),
        AppointmentsDB.getAll()
    ]);

    // Schedule chart init after DOM update
    setTimeout(() => initDashboardChart(allCons, allApts), 100);

    return wrapPage('dashboard', `
        <div class="page-header"><div><h1>${t('dash.title')}</h1><p>${t('dash.welcome')}</p></div></div>
        <div class="stats-grid">
            <div class="stat-card teal"><div class="stat-icon teal"><i class="fas fa-users"></i></div><div class="stat-value">${totalPatients}</div><div class="stat-label">${t('dash.totalPatients')}</div></div>
            <div class="stat-card purple"><div class="stat-icon purple"><i class="fas fa-stethoscope"></i></div><div class="stat-value">${totalConsultations}</div><div class="stat-label">${t('dash.consultations')}</div></div>
            <div class="stat-card blue"><div class="stat-icon blue"><i class="fas fa-calendar-day"></i></div><div class="stat-value">${todayConsultations}</div><div class="stat-label">${t('dash.todayVisits')}</div></div>
            <div class="stat-card purple"><div class="stat-icon purple"><i class="fas fa-clock"></i></div><div class="stat-value">${todayAppointments}</div><div class="stat-label">${t('dash.todayAppointments')}</div></div>
            <div class="stat-card amber"><div class="stat-icon amber"><i class="fas fa-file-invoice"></i></div><div class="stat-value">${pendingInvoices}</div><div class="stat-label">${t('dash.pendingInvoices')}</div></div>
            <div class="stat-card green"><div class="stat-icon green"><i class="fas fa-rupee-sign"></i></div><div class="stat-value">₹${Number(totalRevenue).toLocaleString()}</div><div class="stat-label">${t('dash.totalRevenue')}</div></div>
        </div>
        <div class="card" style="margin-bottom:24px">
            <div class="card-header"><h3 class="card-title"><i class="fas fa-chart-bar" style="color:var(--accent);margin-right:8px"></i>${t('dash.chartTitle')}</h3></div>
            <div class="chart-container"><canvas id="dashboardChart"></canvas></div>
        </div>
        <div class="grid-2">
            <div class="card"><div class="card-header"><h3 class="card-title">${t('dash.recentConsultations')}</h3></div>
                ${recentCons.length ? `<div class="table-container"><table class="data-table"><thead><tr><th>${t('p.id')}</th><th>${t('c.patient')}</th><th>${t('c.status')}</th><th>${t('c.date')}</th></tr></thead><tbody>${(await Promise.all(recentCons.map(async c => {
                    const p = c.patientId ? await PatientsDB.getById(c.patientId) : null;
                    const name = p ? escapeHtml(p.firstName + ' ' + p.lastName) : 'Unknown';
                    const statusCls = c.status === 'completed' ? 'success' : c.status === 'follow_up' ? 'warning' : 'info';
                    return `<tr style="cursor:pointer" onclick="navigate('consultation/${c.id}')"><td>${escapeHtml(c.consultationId)}</td><td>${name}</td><td><span class="badge badge-${statusCls}">${escapeHtml(c.status)}</span></td><td>${new Date(c.date).toLocaleDateString()}</td></tr>`;
                }))).join('')}</tbody></table></div>` : `<div class="empty-state"><i class="fas fa-clipboard-list"></i><p>${t('dash.noConsultations')}</p></div>`}
            </div>
            <div class="card"><div class="card-header"><h3 class="card-title">${t('dash.upcomingAppointments')}</h3></div>
                ${upcomingApts.length ? `<div class="table-container"><table class="data-table"><thead><tr><th>${t('a.patient')}</th><th>${t('a.date')}</th><th>${t('a.time')}</th><th>${t('a.status')}</th></tr></thead><tbody>${upcomingApts.map(a => {
                    const statusCls = a.status === 'confirmed' ? 'success' : 'info';
                    return `<tr><td>${escapeHtml(a.patientName)}</td><td>${escapeHtml(a.date)}</td><td>${escapeHtml(a.time)}</td><td><span class="badge badge-${statusCls}">${escapeHtml(a.status)}</span></td></tr>`;
                }).join('')}</tbody></table></div>` : `<div class="empty-state"><i class="fas fa-calendar"></i><p>${t('dash.noAppointments')}</p></div>`}
            </div>
        </div>
    `);
}

async function renderPatientsPage() {
    const patients = await PatientsDB.getAll();
    return wrapPage('patients', `
        <div class="page-header">
            <div><h1>${t('p.title')}</h1><p>${t('p.subtitle')}</p></div>
            <div class="page-header-actions">
                <div class="search-box"><i class="fas fa-search"></i><input type="text" id="patientSearch" placeholder="${t('p.search')}" oninput="searchPatients()"></div>
                <button class="btn btn-primary" onclick="showAddPatientModal()"><i class="fas fa-plus"></i> ${t('p.add')}</button>
            </div>
        </div>
        <div class="card">
            <div class="table-container"><table class="data-table"><thead><tr><th>${t('p.id')}</th><th>${t('p.name')}</th><th>${t('p.gender')}</th><th>${t('p.phone')}</th><th>${t('p.bloodGroup')}</th><th>${t('p.actions')}</th></tr></thead>
            <tbody id="patientsTableBody">${patients.map(p => `<tr>
                <td>${escapeHtml(p.patientId)}</td><td><strong>${escapeHtml(p.firstName)} ${escapeHtml(p.lastName)}</strong></td>
                <td>${genderText(p.gender)}</td>
                <td>${escapeHtml(p.phone)}</td><td><span class="badge badge-info">${escapeHtml(p.bloodGroup || '-')}</span></td>
                <td>
                    <div style="display:flex;gap:4px;">
                        <button class="btn btn-sm btn-secondary" onclick="navigate('patient/${p.id}')" title="${t('p.view')}"><i class="fas fa-eye"></i></button>
                        <button class="btn btn-sm btn-outline" onclick="showEditPatientModal(${p.id})" title="Edit"><i class="fas fa-edit"></i></button>
                        <button class="btn btn-sm btn-danger" onclick="deletePatient(${p.id})" title="Delete"><i class="fas fa-trash"></i></button>
                    </div>
                </td>
            </tr>`).join('')}</tbody></table></div>
            ${!patients.length ? `<div class="empty-state"><i class="fas fa-users"></i><h3>${t('p.noPatients')}</h3><p>${t('p.addFirst')}</p></div>` : ''}
        </div>
        <div id="modalContainer"></div>
    `);
}

async function renderPatientDetailPage(id) {
    const numId = Number(id);
    if (isNaN(numId) || numId <= 0) return wrapPage('patients', `<div class="empty-state"><h3>Invalid patient ID</h3></div>`);

    const patient = await PatientsDB.getById(numId);
    if (!patient) return wrapPage('patients', `<div class="empty-state"><h3>Patient not found</h3></div>`);
    const consultations = await ConsultationsDB.getByPatientId(patient.id);
    const age = patient.dateOfBirth ? Math.floor((Date.now() - new Date(patient.dateOfBirth)) / 31557600000) : '-';
    return wrapPage('patients', `
        <div class="page-header"><div><h1>${escapeHtml(patient.firstName)} ${escapeHtml(patient.lastName)}</h1><p>${t('p.id')}: ${escapeHtml(patient.patientId)}</p></div>
            <div style="display:flex;gap:8px;">
                <button class="btn btn-outline" onclick="showEditPatientModal(${patient.id})" title="Edit"><i class="fas fa-edit"></i></button>
                <button class="btn btn-danger" onclick="deletePatient(${patient.id})" title="Delete"><i class="fas fa-trash"></i></button>
                <button class="btn btn-secondary" onclick="navigate('patients')"><i class="fas fa-arrow-left"></i> ${t('p.back')}</button>
            </div>
        </div>
        <div class="detail-grid">
            <div class="card"><h3 class="card-title" style="margin-bottom:16px">${t('p.info')}</h3>
                <ul class="info-list">
                    <li><span class="label">${t('p.age')}</span><span class="value">${age}</span></li>
                    <li><span class="label">${t('p.gender')}</span><span class="value">${genderText(patient.gender)}</span></li>
                    <li><span class="label">${t('p.bloodGroup')}</span><span class="value">${escapeHtml(patient.bloodGroup || '-')}</span></li>
                    <li><span class="label">${t('p.phone')}</span><span class="value">${escapeHtml(patient.phone)}</span></li>
                    <li><span class="label">${t('p.email')}</span><span class="value">${escapeHtml(patient.email || '-')}</span></li>
                    <li><span class="label">${t('p.allergies')}</span><span class="value">${escapeHtml(patient.allergies || t('common.none'))}</span></li>
                    <li><span class="label">${t('p.chronic')}</span><span class="value">${escapeHtml(patient.chronicConditions || t('common.none'))}</span></li>
                </ul>
            </div>
            <div class="card"><div class="card-header"><h3 class="card-title">${t('p.consultHistory')}</h3></div>
                ${consultations.length ? `<div class="table-container"><table class="data-table"><thead><tr><th>${t('p.id')}</th><th>${t('c.date')}</th><th>${t('c.diagnosis')}</th><th>${t('c.status')}</th></tr></thead><tbody>
                ${consultations.map(c => `<tr style="cursor:pointer" onclick="navigate('consultation/${c.id}')"><td>${escapeHtml(c.consultationId)}</td><td>${new Date(c.date).toLocaleDateString()}</td><td>${escapeHtml(c.diagnosis || '-')}</td><td><span class="badge badge-${c.status === 'completed' ? 'success' : 'warning'}">${escapeHtml(c.status)}</span></td></tr>`).join('')}
                </tbody></table></div>` : `<div class="empty-state"><p>${t('p.noCons')}</p></div>`}
            </div>
        </div>
    `);
}

async function renderConsultationPage() {
    const patients = await PatientsDB.getAll();
    const speechSupported = !!(window.SpeechRecognition || window.webkitSpeechRecognition);
    return wrapPage('consultation', `
        <div class="page-header"><div><h1>${t('c.title')}</h1><p>${t('c.subtitle')}</p></div></div>
        <div class="grid-2">
            <div class="card">
                <h3 class="card-title" style="margin-bottom:16px">${t('c.selectLabel')}</h3>
                <select class="form-control" id="consultPatient">
                    <option value="">${t('c.selectPatient')}</option>
                    ${patients.map(p => `<option value="${p.id}">${escapeHtml(p.firstName)} ${escapeHtml(p.lastName)} (${escapeHtml(p.patientId)})</option>`).join('')}
                </select>
                <div class="recording-area" style="margin-top:24px">
                    ${speechSupported ? `
                        <button class="record-btn" id="recordBtn" onclick="toggleRecording()"><i class="fas fa-microphone"></i></button>
                        <div class="waveform-bars" id="waveformBars" style="display:none">
                            <span></span><span></span><span></span><span></span><span></span>
                        </div>
                        <div class="recording-status" id="recordingStatus">${t('c.clickRecord')}</div>
                        <p style="color:var(--text-muted);font-size:12px;margin-top:8px"><i class="fas fa-info-circle"></i> Supports English & Hindi (हिन्दी)</p>
                    ` : `
                        <div style="text-align:center;padding:20px">
                            <i class="fas fa-microphone-slash" style="font-size:40px;color:var(--text-muted);margin-bottom:12px"></i>
                            <p style="color:var(--warning)"><i class="fas fa-exclamation-triangle"></i> Speech recognition not supported in this browser.</p>
                            <p style="color:var(--text-muted);font-size:13px;margin-top:8px">Use Chrome, Edge, or Safari for voice recording. You can still type the transcript below.</p>
                        </div>
                    `}
                </div>
                <h3 class="card-title" style="margin:24px 0 12px">${t('c.transcript')}</h3>
                <textarea class="transcript-area" id="transcriptArea" placeholder="${t('c.placeholder')}"></textarea>
                <button class="btn btn-primary btn-block" style="margin-top:16px" onclick="processTranscript()"><i class="fas fa-brain"></i> ${t('c.analyze')}</button>
            </div>
            <div class="card" id="nlpResultsCard" style="display:none">
                <h3 class="card-title" style="margin-bottom:16px">${t('c.nlpResults')}</h3>
                <div id="nlpResults"></div>
                <button class="btn btn-primary btn-block" style="margin-top:20px" onclick="saveConsultation()"><i class="fas fa-save"></i> ${t('c.save')}</button>
            </div>
        </div>
    `);
}

async function renderConsultationDetailPage(id) {
    const numId = Number(id);
    if (isNaN(numId) || numId <= 0) return wrapPage('consultation', `<div class="empty-state"><h3>Invalid consultation ID</h3></div>`);

    const c = await ConsultationsDB.getById(numId);
    if (!c) return wrapPage('consultation', `<div class="empty-state"><h3>Consultation not found</h3></div>`);
    const patient = c.patientId ? await PatientsDB.getById(c.patientId) : null;
    let vitals = {};
    try { vitals = typeof c.vitals === 'string' ? JSON.parse(c.vitals) : (c.vitals || {}); } catch(e) { /* ignore parse errors */ }
    return wrapPage('consultation', `
        <div class="page-header"><div><h1>${t('nav.consultation')}: ${escapeHtml(c.consultationId)}</h1><p>${t('c.date')}: ${new Date(c.date).toLocaleString()}</p></div>
            <div class="page-header-actions">
                <button class="btn btn-primary" onclick="printPrescription(${c.id})"><i class="fas fa-print"></i> ${t('c.printRx')}</button>
                <button class="btn btn-secondary" onclick="navigate('dashboard')"><i class="fas fa-arrow-left"></i> ${t('p.back')}</button>
            </div>
        </div>
        <div class="nlp-results">
            <div class="nlp-section"><h4><i class="fas fa-user"></i> ${t('c.patient')}</h4><p>${patient ? escapeHtml(patient.firstName + ' ' + patient.lastName) : t('c.notAssigned')}</p></div>
            <div class="nlp-section"><h4><i class="fas fa-notes-medical"></i> ${t('c.chiefComplaint')}</h4><p>${escapeHtml(c.chiefComplaint || '-')}</p></div>
            <div class="nlp-section"><h4><i class="fas fa-thermometer"></i> ${t('c.symptoms')}</h4><div>${(c.symptoms || '').split(',').filter(Boolean).map(s => `<span class="nlp-tag">${escapeHtml(s.trim())}</span>`).join('') || '-'}</div></div>
            <div class="nlp-section"><h4><i class="fas fa-diagnoses"></i> ${t('c.diagnosis')}</h4><div>${(c.diagnosis || '').split(',').filter(Boolean).map(d => `<span class="nlp-tag diagnosis">${escapeHtml(d.trim())}</span>`).join('') || '-'}</div></div>
            <div class="nlp-section"><h4><i class="fas fa-pills"></i> ${t('c.medications')}</h4><div>${(c.medications || '').split(',').filter(Boolean).map(m => `<span class="nlp-tag medication">${escapeHtml(m.trim())}</span>`).join('') || '-'}</div></div>
            <div class="nlp-section"><h4><i class="fas fa-heartbeat"></i> ${t('c.vitals')}</h4><ul class="info-list">${Object.entries(vitals).map(([k,v]) => `<li><span class="label">${escapeHtml(k.replace(/_/g,' '))}</span><span class="value">${escapeHtml(String(v))}</span></li>`).join('') || `<li>${t('c.noneDetected')}</li>`}</ul></div>
        </div>
        <div class="card" style="margin-top:24px"><h3 class="card-title" style="margin-bottom:12px">${t('c.summary')}</h3><p style="color:var(--text-secondary);line-height:1.8">${escapeHtml(c.consultationSummary || t('c.noSummary'))}</p></div>
        <div class="card" style="margin-top:16px"><h3 class="card-title" style="margin-bottom:12px">${t('c.rawTranscript')}</h3><p style="color:var(--text-secondary);line-height:1.8;white-space:pre-wrap">${escapeHtml(c.rawTranscript || '-')}</p></div>
    `);
}

async function renderBillingPage() {
    const invoices = await InvoicesDB.getAll();
    const paid = invoices.filter(i => i.status === 'paid');
    const pending = invoices.filter(i => i.status === 'pending');
    const totalRev = paid.reduce((s,i) => s + calcTotal(i), 0);
    const pendingAmt = pending.reduce((s,i) => s + calcTotal(i), 0);
    return wrapPage('billing', `
        <div class="page-header"><div><h1>${t('b.title')}</h1><p>${t('b.subtitle')}</p></div></div>
        <div class="invoice-summary">
            <div class="invoice-stat"><div class="amount" style="color:var(--success)">₹${totalRev.toLocaleString()}</div><div class="label">${t('b.totalRevenue')}</div></div>
            <div class="invoice-stat"><div class="amount" style="color:var(--warning)">₹${pendingAmt.toLocaleString()}</div><div class="label">${t('b.pending')}</div></div>
            <div class="invoice-stat"><div class="amount" style="color:var(--info)">${invoices.length}</div><div class="label">${t('b.totalInvoices')}</div></div>
        </div>
        <div class="card"><div class="table-container"><table class="data-table"><thead><tr><th>${t('b.invoiceId')}</th><th>${t('b.patient')}</th><th>${t('b.amount')}</th><th>${t('b.status')}</th><th>${t('b.method')}</th><th>${t('b.actions')}</th></tr></thead>
        <tbody>${(await Promise.all(invoices.map(async i => {
            const p = i.patientId ? await PatientsDB.getById(i.patientId) : null;
            const total = calcTotal(i);
            const cls = i.status === 'paid' ? 'success' : i.status === 'pending' ? 'warning' : 'danger';
            return `<tr><td>${escapeHtml(i.invoiceId)}</td><td>${p ? escapeHtml(p.firstName + ' ' + p.lastName) : '-'}</td><td>₹${total.toLocaleString()}</td><td><span class="badge badge-${cls}">${escapeHtml(i.status)}</span></td><td>${escapeHtml((i.paymentMethod||'cash').toUpperCase())}</td>
            <td><button class="btn btn-sm btn-secondary" onclick="printInvoice(${i.id})"><i class="fas fa-print"></i></button> ${i.status === 'pending' ? `<button class="btn btn-sm btn-primary" onclick="markInvoicePaid(${i.id})">${t('b.markPaid')}</button>` : ''}</td></tr>`;
        }))).join('')}</tbody></table></div>
        ${!invoices.length ? `<div class="empty-state"><i class="fas fa-file-invoice"></i><h3>${t('b.noInvoices')}</h3></div>` : ''}
        </div>
    `);
}

function renderChatbotPage() {
    return wrapPage('chatbot', `
        <div class="page-header"><div><h1>${t('chat.title')}</h1><p>${t('chat.subtitle')}</p></div></div>
        <div class="chat-container">
            <div class="chat-messages" id="chatMessages">
                <div class="chat-msg bot"><div class="chat-msg-avatar"><i class="fas fa-robot"></i></div>
                <div class="chat-msg-bubble">Hello! 👋 I'm <strong>MedAssist AI</strong>, your health assistant.<br><br>🗓️ <strong>Book an appointment</strong> — Just say "book appointment"<br>🔍 <strong>Check symptoms</strong> — Describe your symptoms<br>❓ <strong>Health queries</strong> — Ask about diet, exercise, sleep<br><br>How can I help you today?</div></div>
            </div>
            <div class="chat-input-area">
                <input type="text" id="chatInput" placeholder="${t('chat.placeholder')}" onkeydown="if(event.key==='Enter')sendChatMessage()" maxlength="1000" autocomplete="off">
                <button onclick="sendChatMessage()" aria-label="Send message"><i class="fas fa-paper-plane"></i></button>
            </div>
        </div>
    `);
}

async function renderAppointmentsPage() {
    const appointments = await AppointmentsDB.getAll();
    return wrapPage('appointments', `
        <div class="page-header"><div><h1>${t('a.title')}</h1><p>${t('a.subtitle')}</p></div>
            <button class="btn btn-primary" onclick="showAddAppointmentModal()"><i class="fas fa-plus"></i> ${t('a.new')}</button></div>
        <div class="card"><div class="table-container"><table class="data-table"><thead><tr><th>${t('a.id')}</th><th>${t('a.patient')}</th><th>${t('a.date')}</th><th>${t('a.time')}</th><th>${t('a.reason')}</th><th>${t('a.status')}</th><th>${t('a.actions')}</th></tr></thead>
        <tbody>${appointments.map(a => {
            const cls = a.status === 'completed' ? 'success' : a.status === 'cancelled' ? 'danger' : a.status === 'confirmed' ? 'info' : 'warning';
            return `<tr><td>${escapeHtml(a.appointmentId)}</td><td>${escapeHtml(a.patientName)}</td><td>${escapeHtml(a.date)}</td><td>${escapeHtml(a.time)}</td><td>${escapeHtml(a.reason || '-')}</td><td><span class="badge badge-${cls}">${escapeHtml(a.status)}</span></td>
            <td>${a.status === 'scheduled' ? `<button class="btn btn-sm btn-primary" onclick="confirmAppointment(${a.id})">${t('a.confirm')}</button> <button class="btn btn-sm btn-danger" onclick="cancelAppointment(${a.id})">${t('a.cancel')}</button>` : a.status === 'confirmed' ? `<button class="btn btn-sm btn-primary" onclick="completeAppointment(${a.id})">${t('a.complete')}</button>` : ''}</td></tr>`;
        }).join('')}</tbody></table></div>
        ${!appointments.length ? `<div class="empty-state"><i class="fas fa-calendar"></i><h3>${t('a.noApts')}</h3></div>` : ''}
        </div><div id="modalContainer"></div>
    `);
}

async function renderReportsPage() {
    const [consultations, invoices] = await Promise.all([
        ConsultationsDB.getAll(),
        InvoicesDB.getAll()
    ]);

    const totalCons = consultations.length;
    const completedCons = consultations.filter(c => c.status === 'completed').length;
    const completionRate = totalCons > 0 ? Math.round((completedCons / totalCons) * 100) : 0;

    // Avg consultations per day (last 30 days)
    const thirtyDaysAgo = new Date(); thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    const recentCons = consultations.filter(c => new Date(c.date) >= thirtyDaysAgo);
    const avgPerDay = recentCons.length > 0 ? (recentCons.length / 30).toFixed(1) : '0';

    // Top diagnosis
    const diagMap = {};
    consultations.forEach(c => {
        (c.diagnosis || '').split(',').filter(Boolean).forEach(d => {
            const trimmed = d.trim();
            if (trimmed) diagMap[trimmed] = (diagMap[trimmed] || 0) + 1;
        });
    });
    const topDiag = Object.entries(diagMap).sort((a, b) => b[1] - a[1])[0];

    // Schedule chart init after DOM update
    setTimeout(() => initReportCharts(consultations, invoices), 100);

    return wrapPage('reports', `
        <div class="page-header"><div><h1>${t('r.title')}</h1><p>${t('r.subtitle')}</p></div>
            <div class="page-header-actions"><button class="btn btn-outline" onclick="exportReportsCSV()"><i class="fas fa-download"></i> ${t('r.exportCSV')}</button></div>
        </div>

        <!-- Analytics Stat Cards -->
        <div class="stats-grid">
            <div class="stat-card purple"><div class="stat-icon purple"><i class="fas fa-clipboard-list"></i></div><div class="stat-value">${totalCons}</div><div class="stat-label">${t('r.totalConsultations')}</div></div>
            <div class="stat-card green"><div class="stat-icon green"><i class="fas fa-check-circle"></i></div><div class="stat-value">${completionRate}%</div><div class="stat-label">${t('r.completionRate')}</div></div>
            <div class="stat-card blue"><div class="stat-icon blue"><i class="fas fa-chart-line"></i></div><div class="stat-value">${avgPerDay}</div><div class="stat-label">${t('r.avgPerDay')}</div></div>
            <div class="stat-card teal"><div class="stat-icon teal"><i class="fas fa-star"></i></div><div class="stat-value report-top-diag">${escapeHtml(topDiag ? topDiag[0] : '-')}</div><div class="stat-label">${t('r.topDiagnosis')}</div></div>
        </div>

        <!-- Charts Row -->
        <div class="grid-2" style="margin-bottom:24px">
            <div class="card">
                <h3 class="card-title" style="margin-bottom:16px"><i class="fas fa-chart-line" style="color:var(--accent);margin-right:8px"></i>${t('r.consultationTrend')}</h3>
                <div class="chart-container"><canvas id="reportTrendChart"></canvas></div>
            </div>
            <div class="card">
                <h3 class="card-title" style="margin-bottom:16px"><i class="fas fa-chart-pie" style="color:var(--secondary);margin-right:8px"></i>${t('r.diagnosisBreakdown')}</h3>
                <div class="chart-container">${Object.keys(diagMap).length ? '<canvas id="reportDiagnosisChart"></canvas>' : `<div class="empty-state" style="padding:40px 0"><i class="fas fa-chart-pie"></i><p>${t('common.noData')}</p></div>`}</div>
            </div>
        </div>
        <div class="card report-status-chart" style="margin-bottom:24px">
            <h3 class="card-title" style="margin-bottom:16px"><i class="fas fa-chart-bar" style="color:var(--info);margin-right:8px"></i>${t('r.statusDistribution')}</h3>
            <div class="chart-container">${totalCons > 0 ? '<canvas id="reportStatusChart"></canvas>' : `<div class="empty-state" style="padding:40px 0"><i class="fas fa-chart-bar"></i><p>${t('common.noData')}</p></div>`}</div>
        </div>

        <!-- Consultation Records Table -->
        <div class="card">
            <div class="card-header"><h3 class="card-title">${t('r.allConsultations')}</h3></div>
            <div class="table-container"><table class="data-table"><thead><tr><th>${t('r.consultationId')}</th><th>${t('r.patient')}</th><th>${t('r.date')}</th><th>${t('r.diagnosis')}</th><th>${t('r.status')}</th><th>${t('r.action')}</th></tr></thead>
            <tbody>${(await Promise.all(consultations.map(async c => {
                const p = c.patientId ? await PatientsDB.getById(c.patientId) : null;
                const cls = c.status === 'completed' ? 'success' : 'warning';
                return `<tr><td>${escapeHtml(c.consultationId)}</td><td>${p ? escapeHtml(p.firstName+' '+p.lastName) : '-'}</td><td>${new Date(c.date).toLocaleDateString()}</td><td>${escapeHtml(c.diagnosis||'-')}</td><td><span class="badge badge-${cls}">${escapeHtml(c.status)}</span></td>
                <td><button class="btn btn-sm btn-secondary" onclick="navigate('consultation/${c.id}')"><i class="fas fa-eye"></i> ${t('p.view')}</button></td></tr>`;
            }))).join('')}</tbody></table></div>
            ${!consultations.length ? `<div class="empty-state"><i class="fas fa-chart-bar"></i><h3>${t('r.noReports')}</h3></div>` : ''}
        </div>
    `);
}

// ===== Settings Page =====
function renderSettingsPage() {
    const user = getUser();
    const settings = SettingsDB.get();
    return wrapPage('settings', `
        <div class="page-header"><div><h1>${t('s.title')}</h1><p>${t('s.subtitle')}</p></div></div>
        <form id="settingsForm" onsubmit="return false">
            <div class="grid-2">
                <div class="card">
                    <h3 class="card-title" style="margin-bottom:20px"><i class="fas fa-user-md" style="color:var(--primary);margin-right:8px"></i>${t('s.doctorProfile')}</h3>
                    <div class="form-row">
                        <div class="form-group"><label>${t('s.firstName')}</label><input class="form-control" id="setFirstName" value="${escapeHtml(user?.first_name || user?.firstName || '')}" maxlength="100"></div>
                        <div class="form-group"><label>${t('s.lastName')}</label><input class="form-control" id="setLastName" value="${escapeHtml(user?.last_name || user?.lastName || '')}" maxlength="100"></div>
                    </div>
                    <div class="form-group"><label>${t('s.email')}</label><input class="form-control" value="${escapeHtml(user?.email || '')}" disabled style="opacity:0.6"></div>
                    <div class="form-row">
                        <div class="form-group"><label>${t('s.specialization')}</label><input class="form-control" id="setSpecialization" value="${escapeHtml(settings.specialization)}" placeholder="e.g. General Physician" maxlength="100"></div>
                        <div class="form-group"><label>${t('s.regNumber')}</label><input class="form-control" id="setRegNumber" value="${escapeHtml(settings.regNumber)}" placeholder="e.g. MCI-12345" maxlength="50"></div>
                    </div>
                    <div class="form-group"><label>${t('s.phone')}</label><input class="form-control" id="setPhone" value="${escapeHtml(settings.phone)}" placeholder="e.g. 9876543210" maxlength="15"></div>
                </div>
                <div>
                    <div class="card">
                        <h3 class="card-title" style="margin-bottom:20px"><i class="fas fa-hospital" style="color:var(--primary);margin-right:8px"></i>${t('s.clinicDetails')}</h3>
                        <div class="form-group"><label>${t('s.clinicName')}</label><input class="form-control" id="setClinicName" value="${escapeHtml(settings.clinicName)}" placeholder="e.g. City Care Clinic" maxlength="200"></div>
                        <div class="form-group"><label>${t('s.clinicAddress')}</label><textarea class="form-control" id="setClinicAddress" rows="3" placeholder="Full clinic address" maxlength="500">${escapeHtml(settings.clinicAddress)}</textarea></div>
                        <div class="form-group"><label>${t('s.clinicPhone')}</label><input class="form-control" id="setClinicPhone" value="${escapeHtml(settings.clinicPhone)}" placeholder="e.g. 011-2345678" maxlength="20"></div>
                    </div>
                    <div class="card" style="margin-top:20px">
                        <h3 class="card-title" style="margin-bottom:16px"><i class="fas fa-globe" style="color:var(--primary);margin-right:8px"></i>${t('s.preferences')}</h3>
                        <div class="form-group">
                            <label>${t('s.language')}</label>
                            <div class="lang-toggle">
                                <button type="button" class="lang-btn ${I18N.getLang() === 'en' ? 'active' : ''}" onclick="document.getElementById('setLanguage').value='en';this.classList.add('active');this.nextElementSibling.classList.remove('active')">🇬🇧 English</button>
                                <button type="button" class="lang-btn ${I18N.getLang() === 'hi' ? 'active' : ''}" onclick="document.getElementById('setLanguage').value='hi';this.classList.add('active');this.previousElementSibling.classList.remove('active')">🇮🇳 हिन्दी</button>
                            </div>
                            <input type="hidden" id="setLanguage" value="${I18N.getLang()}">
                        </div>
                    </div>
                </div>
            </div>
            <div style="margin-top:24px;text-align:right">
                <button class="btn btn-primary btn-lg" onclick="saveSettings()"><i class="fas fa-save"></i> ${t('s.saveProfile')}</button>
            </div>
        </form>
    `);
}

function calcTotal(inv) {
    const sub = parseFloat(inv.consultationFee||0) + parseFloat(inv.medicationCharges||0) + parseFloat(inv.labCharges||0) + parseFloat(inv.procedureCharges||0);
    const disc = parseFloat(inv.discount||0);
    const tax = (sub - disc) * (parseFloat(inv.taxRate||18) / 100);
    return Math.round(sub - disc + tax);
}
