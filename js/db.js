/**
 * Database Layer — Supabase (PostgreSQL)
 * Full-stack backend with real cloud database.
 */

function generateId(prefix) {
    const hex = Array.from(crypto.getRandomValues(new Uint8Array(4)))
        .map(b => b.toString(16).padStart(2, '0')).join('').toUpperCase().slice(0, 8);
    return `${prefix}-${hex}`;
}

/**
 * Safely convert a value to a positive integer ID, returns null if invalid.
 */
function safeNumberId(val) {
    if (val === null || val === undefined || val === '') return null;
    const n = Number(val);
    if (isNaN(n) || n <= 0 || !Number.isInteger(n)) return null;
    return n;
}

// ===== Auth =====
const AuthDB = {
    async signUp({ email, password, firstName, lastName }) {
        if (!email || !password) throw new Error('Email and password are required');
        const { data, error } = await supabaseClient.auth.signUp({
            email, password,
            options: { data: { first_name: firstName, last_name: lastName } }
        });
        if (error) throw error;
        return data;
    },

    async signIn(email, password) {
        if (!email || !password) throw new Error('Email and password are required');
        const { data, error } = await supabaseClient.auth.signInWithPassword({ email, password });
        if (error) throw error;
        return data;
    },

    async signOut() {
        const { error } = await supabaseClient.auth.signOut();
        if (error) throw error;
    },

    async getSession() {
        const { data: { session } } = await supabaseClient.auth.getSession();
        return session;
    },

    async getUser() {
        const { data: { user } } = await supabaseClient.auth.getUser();
        return user;
    },

    async getProfile() {
        const user = await this.getUser();
        if (!user) return null;
        const { data } = await supabaseClient.from('profiles').select('*').eq('id', user.id).single();
        return data;
    },

    async updateProfile(updates) {
        const user = await this.getUser();
        if (!user) throw new Error('Not logged in');
        const { error } = await supabaseClient.from('profiles').update(updates).eq('id', user.id);
        if (error) throw error;
        // Optionally update auth user metadata
        await supabaseClient.auth.updateUser({
            data: { first_name: updates.first_name, last_name: updates.last_name }
        });
    }
};

// ===== Patients =====
const PatientsDB = {
    async create(data) {
        // Input validation
        if (!data.firstName || !data.lastName) throw new Error('First name and last name are required');
        if (!data.phone) throw new Error('Phone number is required');
        if (!data.dateOfBirth) throw new Error('Date of birth is required');

        // Sanitize inputs — trim whitespace
        const firstName = String(data.firstName).trim().slice(0, 100);
        const lastName = String(data.lastName).trim().slice(0, 100);
        const phone = String(data.phone).trim().slice(0, 15);

        if (!/^[0-9+\-\s]{7,15}$/.test(phone)) throw new Error('Invalid phone number format');

        const user = await AuthDB.getUser();
        const { data: patient, error } = await supabaseClient.from('patients').insert({
            patient_id: generateId('PT'), first_name: firstName, last_name: lastName,
            date_of_birth: data.dateOfBirth, gender: data.gender || 'O', blood_group: data.bloodGroup || '',
            phone: phone, email: String(data.email || '').trim().slice(0, 255),
            address: String(data.address || '').trim().slice(0, 500),
            allergies: String(data.allergies || '').trim().slice(0, 500),
            chronic_conditions: String(data.chronicConditions || '').trim().slice(0, 500),
            emergency_contact: String(data.emergencyContact || '').trim().slice(0, 200),
            created_by: user?.id
        }).select().single();
        if (error) throw error;
        return this._mapRow(patient);
    },

    async getAll() {
        const { data, error } = await supabaseClient.from('patients').select('*').order('created_at', { ascending: false });
        if (error) throw error;
        return (data || []).map(this._mapRow);
    },

    async getById(id) {
        const numId = safeNumberId(id);
        if (numId === null) return null;
        const { data, error } = await supabaseClient.from('patients').select('*').eq('id', numId).single();
        if (error) return null;
        return this._mapRow(data);
    },

    async update(id, data) {
        const numId = safeNumberId(id);
        if (numId === null) throw new Error('Invalid patient ID');
        const updateData = {};
        if (data.firstName !== undefined) updateData.first_name = String(data.firstName).trim().slice(0, 100);
        if (data.lastName !== undefined) updateData.last_name = String(data.lastName).trim().slice(0, 100);
        if (data.phone !== undefined) updateData.phone = String(data.phone).trim().slice(0, 15);
        if (data.email !== undefined) updateData.email = String(data.email).trim().slice(0, 255);
        if (data.address !== undefined) updateData.address = String(data.address).trim().slice(0, 500);
        if (data.allergies !== undefined) updateData.allergies = String(data.allergies).trim().slice(0, 500);
        if (data.chronicConditions !== undefined) updateData.chronic_conditions = String(data.chronicConditions).trim().slice(0, 500);
        if (data.bloodGroup !== undefined) updateData.blood_group = String(data.bloodGroup).trim();
        if (data.gender !== undefined) updateData.gender = String(data.gender).trim();
        if (data.dateOfBirth !== undefined) updateData.date_of_birth = data.dateOfBirth;
        updateData.updated_at = new Date().toISOString();
        const { error } = await supabaseClient.from('patients').update(updateData).eq('id', numId);
        if (error) throw error;
    },

    async delete(id) {
        const numId = safeNumberId(id);
        if (numId === null) throw new Error('Invalid patient ID');
        const { error } = await supabaseClient.from('patients').delete().eq('id', numId);
        if (error) throw error;
    },

    async search(query) {
        const q = String(query).toLowerCase().trim();
        if (!q) return this.getAll();
        const all = await this.getAll();
        return all.filter(p =>
            (p.firstName && p.firstName.toLowerCase().includes(q)) ||
            (p.lastName && p.lastName.toLowerCase().includes(q)) ||
            (p.patientId && p.patientId.toLowerCase().includes(q)) ||
            (p.phone && p.phone.includes(q))
        );
    },

    async count() {
        const { count, error } = await supabaseClient.from('patients').select('*', { count: 'exact', head: true });
        return count || 0;
    },

    _mapRow(r) {
        return {
            id: r.id, patientId: r.patient_id, firstName: r.first_name, lastName: r.last_name,
            dateOfBirth: r.date_of_birth, gender: r.gender, bloodGroup: r.blood_group,
            phone: r.phone, email: r.email, address: r.address, allergies: r.allergies,
            chronicConditions: r.chronic_conditions, createdAt: r.created_at
        };
    }
};

// ===== Consultations =====
const ConsultationsDB = {
    async create(data) {
        const user = await AuthDB.getUser();
        const patientId = safeNumberId(data.patientId);

        // FIX: vitals should be passed as object for JSONB, not JSON.stringify'd
        let vitals = data.vitals || {};
        if (typeof vitals === 'string') {
            try { vitals = JSON.parse(vitals); } catch(e) { vitals = {}; }
        }

        const { data: row, error } = await supabaseClient.from('consultations').insert({
            consultation_id: generateId('CON'), patient_id: patientId, doctor_id: user?.id,
            date: data.date || new Date().toISOString(), status: data.status || 'in_progress',
            raw_transcript: String(data.rawTranscript || '').slice(0, 50000),
            chief_complaint: String(data.chiefComplaint || '').slice(0, 1000),
            symptoms: String(data.symptoms || '').slice(0, 2000),
            diagnosis: String(data.diagnosis || '').slice(0, 2000),
            medications: String(data.medications || '').slice(0, 2000),
            allergies_noted: String(data.allergiesNoted || '').slice(0, 1000),
            vitals: vitals,
            consultation_summary: String(data.consultationSummary || '').slice(0, 5000),
            doctor_notes: String(data.doctorNotes || '').slice(0, 5000)
        }).select().single();
        if (error) throw error;
        return this._mapRow(row);
    },

    async getAll() {
        const { data, error } = await supabaseClient.from('consultations').select('*').order('date', { ascending: false });
        if (error) throw error;
        return (data || []).map(this._mapRow);
    },

    async getById(id) {
        const numId = safeNumberId(id);
        if (numId === null) return null;
        const { data, error } = await supabaseClient.from('consultations').select('*').eq('id', numId).single();
        if (error) return null;
        return this._mapRow(data);
    },

    async getByPatientId(patientId) {
        const numId = safeNumberId(patientId);
        if (numId === null) return [];
        const { data, error } = await supabaseClient.from('consultations').select('*').eq('patient_id', numId).order('date', { ascending: false });
        if (error) return [];
        return (data || []).map(this._mapRow);
    },

    async update(id, data) {
        const numId = safeNumberId(id);
        if (numId === null) throw new Error('Invalid consultation ID');
        const updateData = { updated_at: new Date().toISOString() };
        if (data.status) updateData.status = String(data.status).slice(0, 50);
        if (data.doctorNotes) updateData.doctor_notes = String(data.doctorNotes).slice(0, 5000);
        const { error } = await supabaseClient.from('consultations').update(updateData).eq('id', numId);
        if (error) throw error;
    },

    async count() {
        const { count } = await supabaseClient.from('consultations').select('*', { count: 'exact', head: true });
        return count || 0;
    },

    async countToday() {
        // FIX: Use local date calculation to avoid timezone mismatch
        const now = new Date();
        const localDateStr = `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`;
        const startOfDay = new Date(localDateStr + 'T00:00:00').toISOString();
        const endOfDay = new Date(localDateStr + 'T23:59:59').toISOString();
        const { count } = await supabaseClient.from('consultations').select('*', { count: 'exact', head: true }).gte('date', startOfDay).lte('date', endOfDay);
        return count || 0;
    },

    _mapRow(r) {
        return {
            id: r.id, consultationId: r.consultation_id, patientId: r.patient_id,
            date: r.date, status: r.status, rawTranscript: r.raw_transcript,
            chiefComplaint: r.chief_complaint, symptoms: r.symptoms, diagnosis: r.diagnosis,
            medications: r.medications, allergiesNoted: r.allergies_noted, vitals: r.vitals,
            consultationSummary: r.consultation_summary, doctorNotes: r.doctor_notes,
            createdAt: r.created_at
        };
    }
};

// ===== Invoices =====
const InvoicesDB = {
    async create(data) {
        const patientId = safeNumberId(data.patientId);
        const consultationId = safeNumberId(data.consultationId);

        const { data: row, error } = await supabaseClient.from('invoices').insert({
            invoice_id: generateId('INV'), consultation_id: consultationId,
            patient_id: patientId, consultation_fee: parseFloat(data.consultationFee) || 500,
            medication_charges: parseFloat(data.medicationCharges) || 0,
            lab_charges: parseFloat(data.labCharges) || 0,
            procedure_charges: parseFloat(data.procedureCharges) || 0,
            discount: parseFloat(data.discount) || 0,
            tax_rate: parseFloat(data.taxRate) || 18,
            status: data.status || 'pending',
            payment_method: String(data.paymentMethod || 'cash').slice(0, 50),
            notes: String(data.notes || '').slice(0, 1000)
        }).select().single();
        if (error) throw error;
        return this._mapRow(row);
    },

    async getAll() {
        const { data, error } = await supabaseClient.from('invoices').select('*').order('created_at', { ascending: false });
        if (error) throw error;
        return (data || []).map(this._mapRow);
    },

    async getById(id) {
        const numId = safeNumberId(id);
        if (numId === null) return null;
        const { data, error } = await supabaseClient.from('invoices').select('*').eq('id', numId).single();
        if (error) return null;
        return this._mapRow(data);
    },

    async update(id, data) {
        const numId = safeNumberId(id);
        if (numId === null) throw new Error('Invalid invoice ID');
        const updateData = {};
        if (data.status) updateData.status = String(data.status).slice(0, 50);
        if (data.paymentMethod) updateData.payment_method = String(data.paymentMethod).slice(0, 50);
        if (data.paymentDate) updateData.payment_date = data.paymentDate;
        const { error } = await supabaseClient.from('invoices').update(updateData).eq('id', numId);
        if (error) throw error;
    },

    async countPending() {
        const { count } = await supabaseClient.from('invoices').select('*', { count: 'exact', head: true }).eq('status', 'pending');
        return count || 0;
    },

    async totalRevenue() {
        const { data } = await supabaseClient.from('invoices').select('consultation_fee, medication_charges, lab_charges, procedure_charges, discount, tax_rate').eq('status', 'paid');
        // FIX: Include tax in revenue calculation to match calcTotal() in pages.js
        return (data || []).reduce((s, i) => {
            const sub = parseFloat(i.consultation_fee || 0) + parseFloat(i.medication_charges || 0) +
                        parseFloat(i.lab_charges || 0) + parseFloat(i.procedure_charges || 0);
            const disc = parseFloat(i.discount || 0);
            const tax = (sub - disc) * (parseFloat(i.tax_rate || 18) / 100);
            return s + Math.round(sub - disc + tax);
        }, 0);
    },

    _mapRow(r) {
        return {
            id: r.id, invoiceId: r.invoice_id, consultationId: r.consultation_id,
            patientId: r.patient_id, consultationFee: r.consultation_fee,
            medicationCharges: r.medication_charges, labCharges: r.lab_charges,
            procedureCharges: r.procedure_charges, discount: r.discount, taxRate: r.tax_rate,
            status: r.status, paymentMethod: r.payment_method, paymentDate: r.payment_date,
            createdAt: r.created_at
        };
    }
};

// ===== Appointments =====
const AppointmentsDB = {
    async create(data) {
        if (!data.date || !data.time) throw new Error('Date and time are required');
        if (!data.patientName) throw new Error('Patient name is required');

        const user = await AuthDB.getUser();
        const patientId = safeNumberId(data.patientId);

        const { data: row, error } = await supabaseClient.from('appointments').insert({
            appointment_id: generateId('APT'), patient_id: patientId,
            patient_name: String(data.patientName || '').trim().slice(0, 200),
            patient_phone: String(data.patientPhone || '').trim().slice(0, 15),
            doctor_id: user?.id, date: data.date, time: data.time,
            reason: String(data.reason || '').trim().slice(0, 500),
            status: data.status || 'scheduled'
        }).select().single();
        if (error) throw error;
        return this._mapRow(row);
    },

    async getAll() {
        const { data, error } = await supabaseClient.from('appointments').select('*').order('date', { ascending: false });
        if (error) throw error;
        return (data || []).map(this._mapRow);
    },

    async getById(id) {
        const numId = safeNumberId(id);
        if (numId === null) return null;
        const { data, error } = await supabaseClient.from('appointments').select('*').eq('id', numId).single();
        if (error) return null;
        return this._mapRow(data);
    },

    async update(id, data) {
        const numId = safeNumberId(id);
        if (numId === null) throw new Error('Invalid appointment ID');
        const updateData = {};
        if (data.status) updateData.status = String(data.status).slice(0, 50);
        const { error } = await supabaseClient.from('appointments').update(updateData).eq('id', numId);
        if (error) throw error;
    },

    async getUpcoming() {
        // FIX: Use local date to avoid timezone issues
        const now = new Date();
        const localDateStr = `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`;
        const { data, error } = await supabaseClient.from('appointments').select('*').gte('date', localDateStr).in('status', ['scheduled', 'confirmed']).order('date').limit(10);
        if (error) return [];
        return (data || []).map(this._mapRow);
    },

    async countToday() {
        // FIX: Use local date
        const now = new Date();
        const localDateStr = `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`;
        const { count } = await supabaseClient.from('appointments').select('*', { count: 'exact', head: true }).eq('date', localDateStr);
        return count || 0;
    },

    async count() {
        const { count } = await supabaseClient.from('appointments').select('*', { count: 'exact', head: true });
        return count || 0;
    },

    _mapRow(r) {
        return {
            id: r.id, appointmentId: r.appointment_id, patientId: r.patient_id,
            patientName: r.patient_name, patientPhone: r.patient_phone,
            date: r.date, time: r.time, reason: r.reason, status: r.status,
            createdAt: r.created_at
        };
    }
};

// ===== Chat Messages =====
const ChatDB = {
    async save(data) {
        if (!data.message || !data.sessionId) return;
        const user = await AuthDB.getUser();
        await supabaseClient.from('chat_messages').insert({
            session_id: String(data.sessionId).slice(0, 100),
            role: String(data.role).slice(0, 20),
            message: String(data.message).slice(0, 10000),
            user_id: user?.id
        });
    },

    async getBySession(sessionId) {
        if (!sessionId) return [];
        const { data } = await supabaseClient.from('chat_messages').select('*').eq('session_id', sessionId).order('created_at');
        return data || [];
    }
};

// ===== Settings (localStorage) =====
const SettingsDB = {
    _defaults: {
        specialization: '', regNumber: '', phone: '',
        clinicName: '', clinicAddress: '', clinicPhone: '', language: 'en'
    },
    get() {
        try {
            const saved = JSON.parse(localStorage.getItem('medassist_settings') || '{}');
            return { ...this._defaults, ...saved };
        } catch { return { ...this._defaults }; }
    },
    save(settings) {
        localStorage.setItem('medassist_settings', JSON.stringify(settings));
    }
};
