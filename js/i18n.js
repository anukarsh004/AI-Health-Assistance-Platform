/**
 * Internationalization (i18n) — English + Hindi
 */
const I18N = {
    _lang: localStorage.getItem('medassist_lang') || 'en',

    translations: {
        en: {
            'app.name': 'MedAssist AI', 'app.tagline': 'AI-Powered Clinic Management',
            'nav.dashboard': 'Dashboard', 'nav.patients': 'Patients', 'nav.consultation': 'Consultation',
            'nav.billing': 'Billing', 'nav.chatbot': 'AI Chatbot', 'nav.appointments': 'Appointments',
            'nav.reports': 'Reports', 'nav.settings': 'Settings', 'nav.mainMenu': 'Main Menu',
            'nav.logout': 'Logout', 'nav.doctor': 'Doctor',

            'dash.title': 'Dashboard', 'dash.welcome': "Welcome back! Here's your overview.",
            'dash.totalPatients': 'Total Patients', 'dash.consultations': 'Consultations',
            'dash.todayVisits': "Today's Visits", 'dash.pendingInvoices': 'Pending Invoices',
            'dash.totalRevenue': 'Total Revenue', 'dash.recentConsultations': 'Recent Consultations',
            'dash.upcomingAppointments': 'Upcoming Appointments',
            'dash.noConsultations': 'No consultations yet', 'dash.noAppointments': 'No upcoming appointments',

            'p.title': 'Patients', 'p.subtitle': 'Manage patient records',
            'p.search': 'Search patients...', 'p.add': 'Add Patient',
            'p.noPatients': 'No patients yet', 'p.addFirst': 'Add your first patient to get started',
            'p.id': 'ID', 'p.name': 'Name', 'p.gender': 'Gender', 'p.phone': 'Phone',
            'p.bloodGroup': 'Blood Group', 'p.actions': 'Actions', 'p.view': 'View',
            'p.male': 'Male', 'p.female': 'Female', 'p.other': 'Other',
            'p.info': 'Patient Info', 'p.age': 'Age', 'p.email': 'Email',
            'p.allergies': 'Allergies', 'p.chronic': 'Chronic Conditions',
            'p.consultHistory': 'Consultation History', 'p.noCons': 'No consultations yet',
            'p.back': 'Back',

            'modal.addPatient': 'Add New Patient', 'modal.firstName': 'First Name',
            'modal.lastName': 'Last Name', 'modal.dob': 'Date of Birth', 'modal.phone': 'Phone',
            'modal.email': 'Email', 'modal.address': 'Address', 'modal.allergies': 'Allergies',
            'modal.chronic': 'Chronic Conditions', 'modal.save': 'Save Patient', 'modal.cancel': 'Cancel',

            'c.title': 'New Consultation', 'c.subtitle': 'Record and analyze patient consultation',
            'c.selectPatient': '-- Select Patient (Optional) --', 'c.selectLabel': 'Select Patient',
            'c.clickRecord': 'Click to start recording', 'c.recording': '● Recording...',
            'c.stopped': 'Recording stopped', 'c.transcript': 'Transcript',
            'c.placeholder': 'Speak or type the consultation transcript here...',
            'c.analyze': 'Analyze with NLP', 'c.nlpResults': 'NLP Analysis Results',
            'c.save': 'Save Consultation', 'c.chiefComplaint': 'Chief Complaint',
            'c.symptoms': 'Symptoms', 'c.diagnosis': 'Diagnosis', 'c.medications': 'Medications',
            'c.allergies': 'Allergies', 'c.vitals': 'Vitals', 'c.summary': 'Auto-Generated Summary',
            'c.patient': 'Patient', 'c.date': 'Date', 'c.status': 'Status',
            'c.rawTranscript': 'Raw Transcript', 'c.notAssigned': 'Not assigned',
            'c.noneDetected': 'None detected', 'c.noSummary': 'No summary available',
            'c.printRx': 'Print Prescription',

            'b.title': 'Billing & Invoices', 'b.subtitle': 'Manage payments and invoices',
            'b.totalRevenue': 'Total Revenue', 'b.pending': 'Pending', 'b.totalInvoices': 'Total Invoices',
            'b.invoiceId': 'Invoice ID', 'b.patient': 'Patient', 'b.amount': 'Amount',
            'b.status': 'Status', 'b.method': 'Method', 'b.actions': 'Actions',
            'b.markPaid': 'Mark Paid', 'b.noInvoices': 'No invoices yet', 'b.print': 'Print',

            'a.title': 'Appointments', 'a.subtitle': 'Manage patient appointments',
            'a.new': 'New Appointment', 'a.id': 'ID', 'a.patient': 'Patient',
            'a.date': 'Date', 'a.time': 'Time', 'a.reason': 'Reason', 'a.status': 'Status',
            'a.actions': 'Actions', 'a.confirm': 'Confirm', 'a.cancel': 'Cancel',
            'a.complete': 'Complete', 'a.noApts': 'No appointments',
            'a.patientName': 'Patient Name', 'a.phone': 'Phone', 'a.book': 'Book',

            'chat.title': 'AI Health Assistant',
            'chat.subtitle': 'Chat with MedAssist AI for appointments & symptom checks',
            'chat.placeholder': 'Type your message...',

            'r.title': 'Reports', 'r.subtitle': 'View consultation reports',
            'r.consultationId': 'Consultation ID', 'r.patient': 'Patient',
            'r.date': 'Date', 'r.diagnosis': 'Diagnosis', 'r.status': 'Status',
            'r.action': 'Action', 'r.noReports': 'No reports yet',

            's.title': 'Profile & Settings', 's.subtitle': 'Manage your profile and clinic details',
            's.doctorProfile': 'Doctor Profile', 's.firstName': 'First Name', 's.lastName': 'Last Name',
            's.email': 'Email', 's.specialization': 'Specialization', 's.regNumber': 'Registration Number',
            's.phone': 'Phone Number', 's.clinicDetails': 'Clinic Details', 's.clinicName': 'Clinic Name',
            's.clinicAddress': 'Clinic Address', 's.clinicPhone': 'Clinic Phone',
            's.preferences': 'Preferences', 's.language': 'Language', 's.saveProfile': 'Save Profile',
            's.saved': 'Profile saved successfully!',

            'auth.signIn': 'Sign In', 'auth.register': 'Register', 'auth.email': 'Email Address',
            'auth.password': 'Password', 'auth.confirmPassword': 'Confirm Password',
            'auth.firstName': 'First Name', 'auth.lastName': 'Last Name',
            'auth.noAccount': "Don't have an account?", 'auth.registerHere': 'Register here',
            'auth.hasAccount': 'Already have an account?', 'auth.signInHere': 'Sign in',
            'auth.createAccount': 'Create Account', 'auth.joinPlatform': 'Join MedAssist AI Platform',
            'auth.signingIn': 'Signing in...', 'auth.registering': 'Registering...',

            'rx.prescription': 'PRESCRIPTION', 'rx.patient': 'Patient', 'rx.ageGender': 'Age/Gender',
            'rx.date': 'Date', 'rx.patientId': 'Patient ID', 'rx.chiefComplaint': 'Chief Complaint',
            'rx.diagnosis': 'Diagnosis', 'rx.medications': 'Rx (Medications)',
            'rx.vitals': 'Vitals', 'rx.notes': 'Notes', 'rx.signature': "Doctor's Signature",

            'inv.taxInvoice': 'TAX INVOICE', 'inv.invoice': 'Invoice', 'inv.date': 'Date',
            'inv.patient': 'Patient', 'inv.description': 'Description', 'inv.amount': 'Amount',
            'inv.consultFee': 'Consultation Fee', 'inv.medCharges': 'Medication Charges',
            'inv.labCharges': 'Lab Charges', 'inv.procCharges': 'Procedure Charges',
            'inv.subtotal': 'Subtotal', 'inv.discount': 'Discount', 'inv.tax': 'Tax',
            'inv.total': 'TOTAL', 'inv.payment': 'Payment', 'inv.status': 'Status',

            'common.none': 'None',
            'common.noData': 'No data available',

            'r.analytics': 'Analytics Overview',
            'r.consultationTrend': 'Consultation Trend (Last 7 Days)',
            'r.diagnosisBreakdown': 'Top Diagnoses',
            'r.statusDistribution': 'Status Distribution',
            'r.monthlyRevenue': 'Monthly Revenue',
            'r.totalConsultations': 'Total Consultations',
            'r.completionRate': 'Completion Rate',
            'r.avgPerDay': 'Avg Per Day',
            'r.topDiagnosis': 'Top Diagnosis',
            'r.allConsultations': 'All Consultation Records',

            'dash.chartTitle': 'Weekly Activity',
            'dash.consultationsLabel': 'Consultations',
            'dash.appointmentsLabel': 'Appointments',
            'dash.todayAppointments': "Today's Appointments",

            'r.exportCSV': 'Export CSV',
        },

        hi: {
            'app.name': 'MedAssist AI', 'app.tagline': 'AI-संचालित क्लिनिक प्रबंधन',
            'nav.dashboard': 'डैशबोर्ड', 'nav.patients': 'मरीज़', 'nav.consultation': 'परामर्श',
            'nav.billing': 'बिलिंग', 'nav.chatbot': 'AI चैटबॉट', 'nav.appointments': 'अपॉइंटमेंट',
            'nav.reports': 'रिपोर्ट', 'nav.settings': 'सेटिंग्स', 'nav.mainMenu': 'मुख्य मेनू',
            'nav.logout': 'लॉग आउट', 'nav.doctor': 'डॉक्टर',

            'dash.title': 'डैशबोर्ड', 'dash.welcome': 'वापस स्वागत है! यहाँ आपका अवलोकन है।',
            'dash.totalPatients': 'कुल मरीज़', 'dash.consultations': 'परामर्श',
            'dash.todayVisits': 'आज की विज़िट', 'dash.pendingInvoices': 'लंबित बिल',
            'dash.totalRevenue': 'कुल राजस्व', 'dash.recentConsultations': 'हाल के परामर्श',
            'dash.upcomingAppointments': 'आगामी अपॉइंटमेंट',
            'dash.noConsultations': 'अभी तक कोई परामर्श नहीं', 'dash.noAppointments': 'कोई आगामी अपॉइंटमेंट नहीं',

            'p.title': 'मरीज़', 'p.subtitle': 'मरीज़ रिकॉर्ड प्रबंधित करें',
            'p.search': 'मरीज़ खोजें...', 'p.add': 'मरीज़ जोड़ें',
            'p.noPatients': 'अभी तक कोई मरीज़ नहीं', 'p.addFirst': 'शुरू करने के लिए अपना पहला मरीज़ जोड़ें',
            'p.id': 'आईडी', 'p.name': 'नाम', 'p.gender': 'लिंग', 'p.phone': 'फ़ोन',
            'p.bloodGroup': 'रक्त समूह', 'p.actions': 'कार्रवाई', 'p.view': 'देखें',
            'p.male': 'पुरुष', 'p.female': 'महिला', 'p.other': 'अन्य',
            'p.info': 'मरीज़ की जानकारी', 'p.age': 'आयु', 'p.email': 'ईमेल',
            'p.allergies': 'एलर्जी', 'p.chronic': 'पुरानी बीमारियाँ',
            'p.consultHistory': 'परामर्श इतिहास', 'p.noCons': 'अभी तक कोई परामर्श नहीं',
            'p.back': 'वापस',

            'modal.addPatient': 'नया मरीज़ जोड़ें', 'modal.firstName': 'पहला नाम',
            'modal.lastName': 'अंतिम नाम', 'modal.dob': 'जन्म तिथि', 'modal.phone': 'फ़ोन',
            'modal.email': 'ईमेल', 'modal.address': 'पता', 'modal.allergies': 'एलर्जी',
            'modal.chronic': 'पुरानी बीमारियाँ', 'modal.save': 'मरीज़ सहेजें', 'modal.cancel': 'रद्द करें',

            'c.title': 'नया परामर्श', 'c.subtitle': 'मरीज़ परामर्श रिकॉर्ड और विश्लेषण करें',
            'c.selectPatient': '-- मरीज़ चुनें (वैकल्पिक) --', 'c.selectLabel': 'मरीज़ चुनें',
            'c.clickRecord': 'रिकॉर्डिंग शुरू करने के लिए क्लिक करें', 'c.recording': '● रिकॉर्डिंग...',
            'c.stopped': 'रिकॉर्डिंग बंद', 'c.transcript': 'ट्रांसक्रिप्ट',
            'c.placeholder': 'परामर्श ट्रांसक्रिप्ट यहाँ बोलें या टाइप करें...',
            'c.analyze': 'NLP से विश्लेषण करें', 'c.nlpResults': 'NLP विश्लेषण परिणाम',
            'c.save': 'परामर्श सहेजें', 'c.chiefComplaint': 'मुख्य शिकायत',
            'c.symptoms': 'लक्षण', 'c.diagnosis': 'निदान', 'c.medications': 'दवाइयाँ',
            'c.allergies': 'एलर्जी', 'c.vitals': 'वाइटल्स', 'c.summary': 'स्वतः-निर्मित सारांश',
            'c.patient': 'मरीज़', 'c.date': 'तारीख', 'c.status': 'स्थिति',
            'c.rawTranscript': 'मूल ट्रांसक्रिप्ट', 'c.notAssigned': 'नहीं सौंपा गया',
            'c.noneDetected': 'कोई नहीं मिला', 'c.noSummary': 'कोई सारांश उपलब्ध नहीं',
            'c.printRx': 'प्रिस्क्रिप्शन प्रिंट करें',

            'b.title': 'बिलिंग और चालान', 'b.subtitle': 'भुगतान और चालान प्रबंधित करें',
            'b.totalRevenue': 'कुल राजस्व', 'b.pending': 'लंबित', 'b.totalInvoices': 'कुल चालान',
            'b.invoiceId': 'चालान आईडी', 'b.patient': 'मरीज़', 'b.amount': 'राशि',
            'b.status': 'स्थिति', 'b.method': 'विधि', 'b.actions': 'कार्रवाई',
            'b.markPaid': 'भुगतान किया', 'b.noInvoices': 'अभी तक कोई चालान नहीं', 'b.print': 'प्रिंट',

            'a.title': 'अपॉइंटमेंट', 'a.subtitle': 'मरीज़ अपॉइंटमेंट प्रबंधित करें',
            'a.new': 'नई अपॉइंटमेंट', 'a.id': 'आईडी', 'a.patient': 'मरीज़',
            'a.date': 'तारीख', 'a.time': 'समय', 'a.reason': 'कारण', 'a.status': 'स्थिति',
            'a.actions': 'कार्रवाई', 'a.confirm': 'पुष्टि करें', 'a.cancel': 'रद्द करें',
            'a.complete': 'पूर्ण', 'a.noApts': 'कोई अपॉइंटमेंट नहीं',
            'a.patientName': 'मरीज़ का नाम', 'a.phone': 'फ़ोन', 'a.book': 'बुक करें',

            'chat.title': 'AI स्वास्थ्य सहायक',
            'chat.subtitle': 'अपॉइंटमेंट और लक्षण जांच के लिए MedAssist AI से चैट करें',
            'chat.placeholder': 'अपना संदेश लिखें...',

            'r.title': 'रिपोर्ट', 'r.subtitle': 'परामर्श रिपोर्ट देखें',
            'r.consultationId': 'परामर्श आईडी', 'r.patient': 'मरीज़',
            'r.date': 'तारीख', 'r.diagnosis': 'निदान', 'r.status': 'स्थिति',
            'r.action': 'कार्रवाई', 'r.noReports': 'अभी तक कोई रिपोर्ट नहीं',

            's.title': 'प्रोफ़ाइल और सेटिंग्स', 's.subtitle': 'अपनी प्रोफ़ाइल और क्लिनिक विवरण प्रबंधित करें',
            's.doctorProfile': 'डॉक्टर प्रोफ़ाइल', 's.firstName': 'पहला नाम', 's.lastName': 'अंतिम नाम',
            's.email': 'ईमेल', 's.specialization': 'विशेषज्ञता', 's.regNumber': 'पंजीकरण संख्या',
            's.phone': 'फ़ोन नंबर', 's.clinicDetails': 'क्लिनिक विवरण', 's.clinicName': 'क्लिनिक का नाम',
            's.clinicAddress': 'क्लिनिक का पता', 's.clinicPhone': 'क्लिनिक फ़ोन',
            's.preferences': 'प्राथमिकताएँ', 's.language': 'भाषा', 's.saveProfile': 'प्रोफ़ाइल सहेजें',
            's.saved': 'प्रोफ़ाइल सफलतापूर्वक सहेजी गई!',

            'auth.signIn': 'साइन इन', 'auth.register': 'रजिस्टर', 'auth.email': 'ईमेल पता',
            'auth.password': 'पासवर्ड', 'auth.confirmPassword': 'पासवर्ड पुष्टि करें',
            'auth.firstName': 'पहला नाम', 'auth.lastName': 'अंतिम नाम',
            'auth.noAccount': 'खाता नहीं है?', 'auth.registerHere': 'यहाँ रजिस्टर करें',
            'auth.hasAccount': 'पहले से खाता है?', 'auth.signInHere': 'साइन इन करें',
            'auth.createAccount': 'खाता बनाएँ', 'auth.joinPlatform': 'MedAssist AI में शामिल हों',
            'auth.signingIn': 'साइन इन हो रहा है...', 'auth.registering': 'रजिस्टर हो रहा है...',

            'rx.prescription': 'प्रिस्क्रिप्शन', 'rx.patient': 'मरीज़', 'rx.ageGender': 'आयु/लिंग',
            'rx.date': 'तारीख', 'rx.patientId': 'मरीज़ आईडी', 'rx.chiefComplaint': 'मुख्य शिकायत',
            'rx.diagnosis': 'निदान', 'rx.medications': 'दवाइयाँ (Rx)',
            'rx.vitals': 'वाइटल्स', 'rx.notes': 'नोट्स', 'rx.signature': 'डॉक्टर के हस्ताक्षर',

            'inv.taxInvoice': 'कर चालान', 'inv.invoice': 'चालान', 'inv.date': 'तारीख',
            'inv.patient': 'मरीज़', 'inv.description': 'विवरण', 'inv.amount': 'राशि',
            'inv.consultFee': 'परामर्श शुल्क', 'inv.medCharges': 'दवा शुल्क',
            'inv.labCharges': 'लैब शुल्क', 'inv.procCharges': 'प्रक्रिया शुल्क',
            'inv.subtotal': 'उप-कुल', 'inv.discount': 'छूट', 'inv.tax': 'कर',
            'inv.total': 'कुल', 'inv.payment': 'भुगतान', 'inv.status': 'स्थिति',

            'common.none': 'कोई नहीं',
            'common.noData': 'कोई डेटा उपलब्ध नहीं',

            'r.analytics': 'विश्लेषण अवलोकन',
            'r.consultationTrend': 'परामर्श प्रवृत्ति (पिछले 7 दिन)',
            'r.diagnosisBreakdown': 'शीर्ष निदान',
            'r.statusDistribution': 'स्थिति वितरण',
            'r.monthlyRevenue': 'मासिक राजस्व',
            'r.totalConsultations': 'कुल परामर्श',
            'r.completionRate': 'पूर्णता दर',
            'r.avgPerDay': 'प्रति दिन औसत',
            'r.topDiagnosis': 'शीर्ष निदान',
            'r.allConsultations': 'सभी परामर्श रिकॉर्ड',

            'dash.chartTitle': 'साप्ताहिक गतिविधि',
            'dash.consultationsLabel': 'परामर्श',
            'dash.appointmentsLabel': 'अपॉइंटमेंट',
            'dash.todayAppointments': 'आज की अपॉइंटमेंट',

            'r.exportCSV': 'CSV निर्यात करें',
        }
    },

    t(key) { return this.translations[this._lang]?.[key] || this.translations['en']?.[key] || key; },
    getLang() { return this._lang; },
    setLang(lang) { if (this.translations[lang]) { this._lang = lang; localStorage.setItem('medassist_lang', lang); } }
};

/** Shorthand translation function */
function t(key) { return I18N.t(key); }

/** Gender helper */
function genderText(g) { return g === 'M' ? t('p.male') : g === 'F' ? t('p.female') : t('p.other'); }
