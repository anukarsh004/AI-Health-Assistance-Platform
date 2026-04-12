/**
 * Database Layer — Supabase (PostgreSQL)
 * Full-stack backend with real cloud database.
 */

function generateId(prefix) {
    const hex = Array.from(crypto.getRandomValues(new Uint8Array(4)))
        .map(b => b.toString(16).padStart(2, '0')).join('').toUpperCase().slice(0, 8);
    return `${prefix}-${hex}`;
}

// ===== Auth =====
const AuthDB = {
    async signUp({ email, password, firstName, lastName }) {
        const { data, error } = await supabaseClient.auth.signUp({
            email, password,
            options: { data: { first_name: firstName, last_name: lastName } }
        });
        if (error) throw error;
        return data;
    },

    async signIn(email, password) {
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
    }
};

// ===== Patients =====
const PatientsDB = {
    async create(data) {
        const user = await AuthDB.getUser();
        const { data: patient, error } = await supabaseClient.from('patients').insert({
            patient_id: generateId('PT'), first_name: data.firstName, last_name: data.lastName,
            date_of_birth: data.dateOfBirth, gender: data.gender, blood_group: data.bloodGroup,
            phone: data.phone, email: data.email || '', address: data.address || '',
            allergies: data.allergies || '', chronic_conditions: data.chronicConditions || '',
            emergency_contact: data.emergencyContact || '', created_by: user?.id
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
        const { data, error } = await supabaseClient.from('patients').select('*').eq('id', Number(id)).single();
        if (error) return null;
        return this._mapRow(data);
    },

    async update(id, data) {
        const updateData = {};
        if (data.firstName !== undefined) updateData.first_name = data.firstName;
        if (data.lastName !== undefined) updateData.last_name = data.lastName;
        if (data.phone !== undefined) updateData.phone = data.phone;
        if (data.allergies !== undefined) updateData.allergies = data.allergies;
        updateData.updated_at = new Date().toISOString();
        const { error } = await supabaseClient.from('patients').update(updateData).eq('id', Number(id));
        if (error) throw error;
    },

    async delete(id) {
        const { error } = await supabaseClient.from('patients').delete().eq('id', Number(id));
        if (error) throw error;
    },

    async search(query) {
        const q = query.toLowerCase();
        const all = await this.getAll();
        return all.filter(p => p.firstName.toLowerCase().includes(q) || p.lastName.toLowerCase().includes(q) || p.patientId.toLowerCase().includes(q) || (p.phone && p.phone.includes(q)));
    },

    async count() {
        const { count, error } = await supabaseClient.from('patients').select('*', { count: 'exact', head: true });
        return count || 0;
    },

    _mapRow(r) {
        return { id: r.id, patientId: r.patient_id, firstName: r.first_name, lastName: r.last_name, dateOfBirth: r.date_of_birth, gender: r.gender, bloodGroup: r.blood_group, phone: r.phone, email: r.email, address: r.address, allergies: r.allergies, chronicConditions: r.chronic_conditions, createdAt: r.created_at };
    }
};

// ===== Consultations =====
const ConsultationsDB = {
    async create(data) {
        const user = await AuthDB.getUser();
        const { data: row, error } = await supabaseClient.from('consultations').insert({
            consultation_id: generateId('CON'), patient_id: data.patientId || null, doctor_id: user?.id,
            date: data.date || new Date().toISOString(), status: data.status || 'in_progress',
            raw_transcript: data.rawTranscript || '', chief_complaint: data.chiefComplaint || '',
            symptoms: data.symptoms || '', diagnosis: data.diagnosis || '', medications: data.medications || '',
            allergies_noted: data.allergiesNoted || '', vitals: data.vitals || '{}',
            consultation_summary: data.consultationSummary || '', doctor_notes: data.doctorNotes || ''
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
        const { data, error } = await supabaseClient.from('consultations').select('*').eq('id', Number(id)).single();
        if (error) return null;
        return this._mapRow(data);
    },

    async getByPatientId(patientId) {
        const { data, error } = await supabaseClient.from('consultations').select('*').eq('patient_id', Number(patientId)).order('date', { ascending: false });
        if (error) return [];
        return (data || []).map(this._mapRow);
    },

    async update(id, data) {
        const updateData = { updated_at: new Date().toISOString() };
        if (data.status) updateData.status = data.status;
        if (data.doctorNotes) updateData.doctor_notes = data.doctorNotes;
        const { error } = await supabaseClient.from('consultations').update(updateData).eq('id', Number(id));
        if (error) throw error;
    },

    async count() {
        const { count } = await supabaseClient.from('consultations').select('*', { count: 'exact', head: true });
        return count || 0;
    },

    async countToday() {
        const today = new Date().toISOString().slice(0, 10);
        const { count } = await supabaseClient.from('consultations').select('*', { count: 'exact', head: true }).gte('date', today + 'T00:00:00').lte('date', today + 'T23:59:59');
        return count || 0;
    },

    _mapRow(r) {
        return { id: r.id, consultationId: r.consultation_id, patientId: r.patient_id, date: r.date, status: r.status, rawTranscript: r.raw_transcript, chiefComplaint: r.chief_complaint, symptoms: r.symptoms, diagnosis: r.diagnosis, medications: r.medications, allergiesNoted: r.allergies_noted, vitals: r.vitals, consultationSummary: r.consultation_summary, doctorNotes: r.doctor_notes, createdAt: r.created_at };
    }
};

// ===== Invoices =====
const InvoicesDB = {
    async create(data) {
        const { data: row, error } = await supabaseClient.from('invoices').insert({
            invoice_id: generateId('INV'), consultation_id: data.consultationId || null,
            patient_id: data.patientId || null, consultation_fee: data.consultationFee || 500,
            medication_charges: data.medicationCharges || 0, lab_charges: data.labCharges || 0,
            procedure_charges: data.procedureCharges || 0, discount: data.discount || 0,
            tax_rate: data.taxRate || 18, status: data.status || 'pending',
            payment_method: data.paymentMethod || 'cash', notes: data.notes || ''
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
        const { data, error } = await supabaseClient.from('invoices').select('*').eq('id', Number(id)).single();
        if (error) return null;
        return this._mapRow(data);
    },

    async update(id, data) {
        const updateData = {};
        if (data.status) updateData.status = data.status;
        if (data.paymentMethod) updateData.payment_method = data.paymentMethod;
        if (data.paymentDate) updateData.payment_date = data.paymentDate;
        const { error } = await supabaseClient.from('invoices').update(updateData).eq('id', Number(id));
        if (error) throw error;
    },

    async countPending() {
        const { count } = await supabaseClient.from('invoices').select('*', { count: 'exact', head: true }).eq('status', 'pending');
        return count || 0;
    },

    async totalRevenue() {
        const { data } = await supabaseClient.from('invoices').select('consultation_fee, medication_charges, lab_charges, procedure_charges, discount').eq('status', 'paid');
        return (data || []).reduce((s, i) => s + parseFloat(i.consultation_fee || 0) + parseFloat(i.medication_charges || 0) + parseFloat(i.lab_charges || 0) + parseFloat(i.procedure_charges || 0) - parseFloat(i.discount || 0), 0);
    },

    _mapRow(r) {
        return { id: r.id, invoiceId: r.invoice_id, consultationId: r.consultation_id, patientId: r.patient_id, consultationFee: r.consultation_fee, medicationCharges: r.medication_charges, labCharges: r.lab_charges, procedureCharges: r.procedure_charges, discount: r.discount, taxRate: r.tax_rate, status: r.status, paymentMethod: r.payment_method, paymentDate: r.payment_date, createdAt: r.created_at };
    }
};

// ===== Appointments =====
const AppointmentsDB = {
    async create(data) {
        const user = await AuthDB.getUser();
        const { data: row, error } = await supabaseClient.from('appointments').insert({
            appointment_id: generateId('APT'), patient_id: data.patientId || null,
            patient_name: data.patientName || '', patient_phone: data.patientPhone || '',
            doctor_id: user?.id, date: data.date, time: data.time,
            reason: data.reason || '', status: data.status || 'scheduled'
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
        const { data, error } = await supabaseClient.from('appointments').select('*').eq('id', Number(id)).single();
        if (error) return null;
        return this._mapRow(data);
    },

    async update(id, data) {
        const updateData = {};
        if (data.status) updateData.status = data.status;
        const { error } = await supabaseClient.from('appointments').update(updateData).eq('id', Number(id));
        if (error) throw error;
    },

    async getUpcoming() {
        const today = new Date().toISOString().slice(0, 10);
        const { data, error } = await supabaseClient.from('appointments').select('*').gte('date', today).in('status', ['scheduled', 'confirmed']).order('date').limit(10);
        if (error) return [];
        return (data || []).map(this._mapRow);
    },

    async countToday() {
        const today = new Date().toISOString().slice(0, 10);
        const { count } = await supabaseClient.from('appointments').select('*', { count: 'exact', head: true }).eq('date', today);
        return count || 0;
    },

    async count() {
        const { count } = await supabaseClient.from('appointments').select('*', { count: 'exact', head: true });
        return count || 0;
    },

    _mapRow(r) {
        return { id: r.id, appointmentId: r.appointment_id, patientId: r.patient_id, patientName: r.patient_name, patientPhone: r.patient_phone, date: r.date, time: r.time, reason: r.reason, status: r.status, createdAt: r.created_at };
    }
};

// ===== Chat Messages =====
const ChatDB = {
    async save(data) {
        const user = await AuthDB.getUser();
        await supabaseClient.from('chat_messages').insert({
            session_id: data.sessionId, role: data.role, message: data.message, user_id: user?.id
        });
    },

    async getBySession(sessionId) {
        const { data } = await supabaseClient.from('chat_messages').select('*').eq('session_id', sessionId).order('created_at');
        return data || [];
    }
};
