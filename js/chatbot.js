/**
 * AI Chatbot — Appointment Scheduling & Symptom Diagnosis
 * JavaScript port of the Python chatbot with rule-based NLP.
 */

const HealthChatbot = {
    // Internal HTML escaper for user-supplied data embedded in bot responses
    _escapeHtml(text) {
        if (text === null || text === undefined) return '';
        const d = document.createElement('div');
        d.textContent = String(text);
        return d.innerHTML.replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    },

    SYMPTOM_CONDITIONS: {
        'fever': ['Common Cold', 'Influenza', 'Viral Fever', 'Dengue', 'Malaria', 'COVID-19', 'Typhoid'],
        'headache': ['Migraine', 'Tension Headache', 'Sinusitis', 'Hypertension', 'Eye Strain'],
        'cough': ['Common Cold', 'Bronchitis', 'Pneumonia', 'Asthma', 'Tuberculosis', 'COVID-19'],
        'chest pain': ['Angina', 'GERD', 'Muscle Strain', 'Anxiety', 'Costochondritis'],
        'stomach pain': ['Gastritis', 'Food Poisoning', 'Appendicitis', 'IBS', 'Ulcer'],
        'abdominal pain': ['Gastritis', 'Food Poisoning', 'Appendicitis', 'IBS', 'Ulcer'],
        'joint pain': ['Arthritis', 'Gout', 'Viral Fever', 'Lupus', 'Injury'],
        'back pain': ['Muscle Strain', 'Herniated Disc', 'Kidney Stones', 'Poor Posture', 'Sciatica'],
        'sore throat': ['Pharyngitis', 'Tonsillitis', 'Common Cold', 'Strep Throat', 'COVID-19'],
        'diarrhea': ['Food Poisoning', 'Gastroenteritis', 'IBS', 'Cholera'],
        'vomiting': ['Food Poisoning', 'Gastroenteritis', 'Migraine', 'Motion Sickness'],
        'nausea': ['Food Poisoning', 'GERD', 'Migraine', 'Pregnancy', 'Motion Sickness'],
        'dizziness': ['Vertigo', 'Low Blood Pressure', 'Anemia', 'Dehydration', 'Inner Ear Disorder'],
        'fatigue': ['Anemia', 'Thyroid Disorder', 'Diabetes', 'Depression', 'Sleep Disorder'],
        'rash': ['Allergic Reaction', 'Eczema', 'Psoriasis', 'Fungal Infection', 'Measles'],
        'shortness of breath': ['Asthma', 'COPD', 'Pneumonia', 'Heart Failure', 'Anxiety'],
        'breathlessness': ['Asthma', 'COPD', 'Pneumonia', 'Heart Failure', 'Anxiety'],
        'weight loss': ['Diabetes', 'Hyperthyroidism', 'Cancer', 'Tuberculosis', 'Depression'],
        'insomnia': ['Anxiety', 'Depression', 'Sleep Apnea', 'Stress', 'Caffeine Sensitivity'],
        'frequent urination': ['Diabetes', 'UTI', 'Prostate Issues', 'Overactive Bladder'],
        'swelling': ['Edema', 'Allergic Reaction', 'Kidney Disease', 'Heart Failure', 'Injury'],
    },

    HEALTH_TIPS: {
        'diet': '🥗 <strong>Healthy Diet Tips:</strong><br><br>• Eat plenty of fruits and vegetables<br>• Choose whole grains over refined<br>• Limit sugar and salt intake<br>• Stay hydrated — drink 8-10 glasses of water daily<br>• Include lean proteins (fish, chicken, legumes)<br>• Avoid processed and fried foods',
        'exercise': '🏃 <strong>Exercise Recommendations:</strong><br><br>• 150 minutes of moderate exercise per week<br>• Include both cardio and strength training<br>• Start with walking 30 minutes daily<br>• Stretch before and after workouts<br>• Listen to your body and rest when needed',
        'sleep': '😴 <strong>Better Sleep Tips:</strong><br><br>• Maintain a consistent sleep schedule<br>• Aim for 7-9 hours of sleep<br>• Avoid screens 1 hour before bed<br>• Keep your room cool and dark<br>• Limit caffeine after 2 PM',
        'stress': '🧘 <strong>Stress Management:</strong><br><br>• Practice deep breathing exercises<br>• Try meditation or yoga<br>• Take regular breaks during work<br>• Maintain social connections<br>• Seek professional help if needed',
        'water': '💧 <strong>Hydration Guidelines:</strong><br><br>• Drink at least 2-3 liters daily<br>• More if you\'re active or in hot weather<br>• Water, herbal teas, and fresh juices are good<br>• Monitor urine color — pale yellow is ideal',
    },

    FAREWELLS: [
        'Take care! 😊 Remember, always consult a qualified doctor for proper diagnosis. Stay healthy! 💚',
        'Goodbye! 🙏 Wishing you good health. Don\'t hesitate to reach out if you need help! 💙',
        'Bye! 🌟 Remember to stay hydrated and take care of yourself. See you soon! 💊',
    ],

    conversationState: {},

    getResponse(userMessage, sessionId = 'default') {
        const message = userMessage.trim().toLowerCase();

        if (!this.conversationState[sessionId]) {
            this.conversationState[sessionId] = { mode: null, appointmentData: {}, symptomsCollected: [] };
        }
        const state = this.conversationState[sessionId];

        // Greetings
        if (['hello', 'hi', 'hey', 'help', 'start', 'menu'].some(g => message.includes(g))) {
            state.mode = null;
            return 'Hello! 👋 I\'m <strong>MedAssist AI</strong>, your health assistant. I can help you with:<br><br>' +
                '🗓️ <strong>Book an appointment</strong> — Just say "book appointment"<br>' +
                '🔍 <strong>Check symptoms</strong> — Describe your symptoms for preliminary guidance<br>' +
                '❓ <strong>Health queries</strong> — Ask about diet, exercise, sleep, or stress<br><br>' +
                'How can I help you today?';
        }

        // Farewell
        if (['bye', 'goodbye', 'thanks', 'thank you', 'exit', 'quit'].some(b => message.includes(b))) {
            state.mode = null;
            return this.FAREWELLS[Math.floor(Math.random() * this.FAREWELLS.length)];
        }

        // Appointment trigger
        if (['appointment', 'book', 'schedule'].some(w => message.includes(w))) {
            state.mode = 'appointment';
            state.appointmentData = {};
            return '📅 <strong>Great! Let\'s book an appointment.</strong><br><br>Please start with the <strong>patient\'s name</strong>:';
        }

        // Appointment flow
        if (state.mode === 'appointment') {
            return this._handleAppointmentFlow(message, state);
        }

        // Symptom trigger
        if (['symptom', 'feeling', 'diagnos', 'sick', 'unwell', 'pain', 'ache', 'problem'].some(w => message.includes(w))) {
            state.mode = 'diagnosis';
            state.symptomsCollected = [];
            return this._diagnosisStart(message, state);
        }

        // Diagnosis flow
        if (state.mode === 'diagnosis') {
            return this._handleDiagnosisFlow(message, state);
        }

        // Health tips
        for (const [topic, tip] of Object.entries(this.HEALTH_TIPS)) {
            if (message.includes(topic)) {
                return tip + '<br><br>Want to know more? Type <strong>"help"</strong> for options.';
            }
        }

        // Default
        return 'I\'m here to help with health-related queries! 🩺<br><br>' +
            '🗓️ <strong>Book appointment</strong> — Say "book appointment"<br>' +
            '🔍 <strong>Check symptoms</strong> — Describe your symptoms<br>' +
            '💡 <strong>Health tips</strong> — Ask about diet, exercise, sleep, or stress<br><br>' +
            'How can I assist you?';
    },

    _handleAppointmentFlow(message, state) {
        const data = state.appointmentData;

        if (!data.name) {
            data.name = message.replace(/\b\w/g, c => c.toUpperCase());
            return `Thanks, <strong>${this._escapeHtml(data.name)}</strong>! 📞 Please provide your <strong>phone number</strong>:`;
        }

        if (!data.phone) {
            const phoneMatch = message.match(/[\d\s\-+]{7,15}/);
            if (phoneMatch) {
                data.phone = phoneMatch[0].trim();
                return '📅 What <strong>date</strong> would you like to schedule? (e.g., tomorrow, next Monday, or DD/MM/YYYY):';
            }
            return 'Please provide a valid phone number (e.g., 9876543210):';
        }

        if (!data.date) {
            const parsed = this._parseDate(message);
            if (parsed) {
                data.date = parsed;
                return '⏰ What <strong>time</strong> would you prefer? Available slots:<br><br>' +
                    '🕐 9:00 AM &nbsp; | &nbsp; 🕐 10:00 AM &nbsp; | &nbsp; 🕐 11:00 AM<br>' +
                    '🕐 2:00 PM &nbsp; | &nbsp; 🕐 3:00 PM &nbsp; | &nbsp; 🕐 4:00 PM<br><br>' +
                    'Please type your preferred time:';
            }
            return 'I couldn\'t understand the date. Please provide as DD/MM/YYYY (e.g., 20/04/2026):';
        }

        if (!data.time) {
            const parsed = this._parseTime(message);
            if (parsed) {
                data.time = parsed;
                return '💬 <strong>Reason for visit</strong> (briefly describe your concern):';
            }
            return 'Please provide a valid time (e.g., 10:00 AM, 2:30 PM, or 14:00):';
        }

        if (!data.reason) {
            data.reason = message;
            state.mode = null;

            // Save appointment
            AppointmentsDB.create({
                patientName: data.name,
                patientPhone: data.phone,
                date: this._convertDateToISO(data.date),
                time: data.time,
                reason: data.reason,
                status: 'scheduled'
            }).catch(console.error);

            return '✅ <strong>Appointment Booked Successfully!</strong><br><br>' +
                '📋 <strong>Appointment Summary:</strong><br>' +
                '━━━━━━━━━━━━━━━━━━━━━━<br>' +
                `👤 <strong>Patient:</strong> ${this._escapeHtml(data.name)}<br>` +
                `📞 <strong>Phone:</strong> ${this._escapeHtml(data.phone)}<br>` +
                `📅 <strong>Date:</strong> ${this._escapeHtml(data.date)}<br>` +
                `⏰ <strong>Time:</strong> ${this._escapeHtml(data.time)}<br>` +
                `💬 <strong>Reason:</strong> ${this._escapeHtml(data.reason)}<br>` +
                '━━━━━━━━━━━━━━━━━━━━━━<br><br>' +
                '📌 <em>Please arrive 15 minutes early with your ID and any previous medical records.</em><br><br>' +
                'Need anything else? Type <strong>"help"</strong> to see options.';
        }

        return '📅 <strong>Let\'s book an appointment.</strong><br>Please start with the <strong>patient\'s name</strong>:';
    },

    _diagnosisStart(message, state) {
        const found = this._findSymptoms(message);
        if (found.length) {
            state.symptomsCollected = found;
            const conditions = this._getPossibleConditions(found);
            let resp = this._formatDiagnosisResponse(found, conditions);
            resp += '<br><br>🔍 Do you have any <strong>other symptoms</strong>? (type them or say "no")';
            return resp;
        }
        return '🩺 <strong>Symptom Checker</strong><br><br>' +
            'Please describe your symptoms in detail. For example:<br>' +
            '• <em>"I have a fever and headache since 2 days"</em><br>' +
            '• <em>"I\'m feeling dizzy and nauseous"</em><br>' +
            '• <em>"I have chest pain and shortness of breath"</em><br><br>' +
            '⚠️ <em>This is for informational purposes only and not a substitute for professional medical advice.</em>';
    },

    _handleDiagnosisFlow(message, state) {
        if (['no', 'none', 'that is all', "that's all", 'nothing else', 'done'].includes(message)) {
            state.mode = null;
            if (state.symptomsCollected.length) {
                return '👍 Based on your symptoms, I recommend scheduling a consultation with a doctor for proper diagnosis.<br><br>' +
                    'Would you like to <strong>book an appointment</strong>? Just say "book appointment"! 🗓️';
            }
            return 'Alright! Let me know if you need anything else. Type <strong>"help"</strong> to see options. 😊';
        }

        const found = this._findSymptoms(message);
        if (found.length) {
            state.symptomsCollected = [...new Set([...state.symptomsCollected, ...found])];
            const conditions = this._getPossibleConditions(state.symptomsCollected);
            let resp = this._formatDiagnosisResponse(state.symptomsCollected, conditions);
            resp += '<br><br>🔍 Any <strong>more symptoms</strong>? (type them or say "no" to finish)';
            return resp;
        }
        return 'I couldn\'t identify specific symptoms from your message. Could you describe them more clearly? For example:<br>' +
            '• <em>headache, fever, cough, stomach pain, dizziness</em><br><br>' +
            'Or type <strong>"no"</strong> if you\'re done describing symptoms.';
    },

    _findSymptoms(text) {
        const found = [];
        const lower = text.toLowerCase();
        for (const symptom of Object.keys(this.SYMPTOM_CONDITIONS)) {
            if (lower.includes(symptom)) found.push(symptom);
        }
        for (const symptom of NLPEngine.SYMPTOMS_DB) {
            if (lower.includes(symptom) && !found.includes(symptom)) found.push(symptom);
        }
        return found;
    },

    _getPossibleConditions(symptoms) {
        const scores = {};
        for (const symptom of symptoms) {
            if (this.SYMPTOM_CONDITIONS[symptom]) {
                for (const condition of this.SYMPTOM_CONDITIONS[symptom]) {
                    scores[condition] = (scores[condition] || 0) + 1;
                }
            }
        }
        return Object.entries(scores).sort((a, b) => b[1] - a[1]).slice(0, 5);
    },

    _formatDiagnosisResponse(symptoms, conditions) {
        const symptomStr = symptoms.map(s => s.replace(/\b\w/g, c => c.toUpperCase())).join(', ');
        let resp = `🩺 <strong>Symptom Analysis</strong><br><br><strong>Symptoms identified:</strong> ${symptomStr}<br><br>`;

        if (conditions.length) {
            resp += '<strong>Possible conditions</strong> (ranked by likelihood):<br><br>';
            conditions.forEach(([condition, score], i) => {
                const confidence = Math.min(score * 25, 90);
                const filled = Math.floor(confidence / 10);
                const empty = 10 - filled;
                const bar = '█'.repeat(filled) + '░'.repeat(empty);
                resp += `${i + 1}. <strong>${condition}</strong> — ${bar} ${confidence}%<br>`;
            });
            resp += '<br>⚠️ <strong>Disclaimer:</strong> This is an AI-based preliminary assessment and NOT a medical diagnosis. Please consult a qualified healthcare professional for accurate diagnosis and treatment.';
        } else {
            resp += 'I couldn\'t determine specific conditions from these symptoms. Please consult a healthcare professional for proper evaluation.';
        }
        return resp;
    },

    _parseDate(text) {
        const lower = text.toLowerCase().trim();
        const today = new Date();

        if (lower.includes('today')) return this._formatDate(today);
        if (lower.includes('tomorrow')) { const d = new Date(today); d.setDate(d.getDate() + 1); return this._formatDate(d); }
        if (lower.includes('day after')) { const d = new Date(today); d.setDate(d.getDate() + 2); return this._formatDate(d); }

        // FIX: JS getDay() returns 0=Sunday, 1=Monday, ... 6=Saturday
        const days = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
        for (let i = 0; i < days.length; i++) {
            if (lower.includes(days[i])) {
                const current = today.getDay(); // 0=Sun, 1=Mon, ... 6=Sat
                const target = i;
                let ahead = target - current;
                if (ahead <= 0) ahead += 7;
                const d = new Date(today);
                d.setDate(d.getDate() + ahead);
                return this._formatDate(d);
            }
        }

        const dateMatch = lower.match(/(\d{1,2})[/\-](\d{1,2})[/\-](\d{2,4})/);
        if (dateMatch) {
            let [, day, month, year] = dateMatch;
            if (year.length === 2) year = '20' + year;
            return `${day.padStart(2, '0')}/${month.padStart(2, '0')}/${year}`;
        }
        return null;
    },

    _formatDate(d) {
        return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
    },

    _convertDateToISO(ddmmyyyy) {
        const parts = ddmmyyyy.split('/');
        return `${parts[2]}-${parts[1]}-${parts[0]}`;
    },

    _parseTime(text) {
        const match = text.match(/(\d{1,2})[:\.]?(\d{2})?\s*(am|pm)?/i);
        if (match) {
            let hour = parseInt(match[1]);
            const minute = parseInt(match[2] || 0);
            const period = match[3];
            if (period) {
                if (period.toLowerCase() === 'pm' && hour !== 12) hour += 12;
                if (period.toLowerCase() === 'am' && hour === 12) hour = 0;
            }
            return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
        }
        return null;
    }
};
