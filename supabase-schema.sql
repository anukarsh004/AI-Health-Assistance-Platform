-- ============================================
-- MedAssist AI — Supabase Schema (Secure Version)
-- Drops and recreates all tables cleanly.
-- Run this in Supabase Dashboard → SQL Editor
-- ============================================

-- Drop existing tables (in reverse dependency order)
DROP TABLE IF EXISTS chat_messages CASCADE;
DROP TABLE IF EXISTS invoices CASCADE;
DROP TABLE IF EXISTS appointments CASCADE;
DROP TABLE IF EXISTS consultations CASCADE;
DROP TABLE IF EXISTS patients CASCADE;
DROP TABLE IF EXISTS profiles CASCADE;

-- Drop existing trigger/function
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
DROP FUNCTION IF EXISTS handle_new_user();

-- 1. Profiles
CREATE TABLE profiles (
    id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
    email TEXT,
    first_name TEXT,
    last_name TEXT,
    role TEXT DEFAULT 'doctor',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Patients
CREATE TABLE patients (
    id BIGSERIAL PRIMARY KEY,
    patient_id TEXT UNIQUE NOT NULL,
    first_name TEXT NOT NULL CHECK (char_length(first_name) <= 100),
    last_name TEXT NOT NULL CHECK (char_length(last_name) <= 100),
    date_of_birth DATE,
    gender TEXT CHECK (gender IN ('M', 'F', 'O')),
    blood_group TEXT CHECK (blood_group IN ('', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-') OR blood_group IS NULL),
    phone TEXT CHECK (char_length(phone) <= 15),
    email TEXT CHECK (char_length(email) <= 255),
    address TEXT DEFAULT '' CHECK (char_length(address) <= 500),
    allergies TEXT DEFAULT '' CHECK (char_length(allergies) <= 500),
    chronic_conditions TEXT DEFAULT '' CHECK (char_length(chronic_conditions) <= 500),
    emergency_contact TEXT DEFAULT '' CHECK (char_length(emergency_contact) <= 200),
    created_by UUID REFERENCES auth.users(id),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Consultations
CREATE TABLE consultations (
    id BIGSERIAL PRIMARY KEY,
    consultation_id TEXT UNIQUE NOT NULL,
    patient_id BIGINT REFERENCES patients(id) ON DELETE SET NULL,
    doctor_id UUID REFERENCES auth.users(id),
    date TIMESTAMPTZ DEFAULT NOW(),
    status TEXT DEFAULT 'in_progress' CHECK (status IN ('in_progress', 'completed', 'follow_up', 'cancelled')),
    raw_transcript TEXT DEFAULT '' CHECK (char_length(raw_transcript) <= 50000),
    chief_complaint TEXT DEFAULT '' CHECK (char_length(chief_complaint) <= 1000),
    symptoms TEXT DEFAULT '' CHECK (char_length(symptoms) <= 2000),
    diagnosis TEXT DEFAULT '' CHECK (char_length(diagnosis) <= 2000),
    medications TEXT DEFAULT '' CHECK (char_length(medications) <= 2000),
    allergies_noted TEXT DEFAULT '' CHECK (char_length(allergies_noted) <= 1000),
    vitals JSONB DEFAULT '{}',
    consultation_summary TEXT DEFAULT '' CHECK (char_length(consultation_summary) <= 5000),
    doctor_notes TEXT DEFAULT '' CHECK (char_length(doctor_notes) <= 5000),
    follow_up_date DATE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Invoices
CREATE TABLE invoices (
    id BIGSERIAL PRIMARY KEY,
    invoice_id TEXT UNIQUE NOT NULL,
    consultation_id BIGINT REFERENCES consultations(id) ON DELETE SET NULL,
    patient_id BIGINT REFERENCES patients(id) ON DELETE SET NULL,
    consultation_fee DECIMAL(10,2) DEFAULT 500 CHECK (consultation_fee >= 0),
    medication_charges DECIMAL(10,2) DEFAULT 0 CHECK (medication_charges >= 0),
    lab_charges DECIMAL(10,2) DEFAULT 0 CHECK (lab_charges >= 0),
    procedure_charges DECIMAL(10,2) DEFAULT 0 CHECK (procedure_charges >= 0),
    discount DECIMAL(10,2) DEFAULT 0 CHECK (discount >= 0),
    tax_rate DECIMAL(5,2) DEFAULT 18 CHECK (tax_rate >= 0 AND tax_rate <= 100),
    status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'paid', 'cancelled', 'refunded')),
    payment_method TEXT DEFAULT 'cash' CHECK (payment_method IN ('cash', 'card', 'upi', 'insurance', 'online')),
    payment_date TIMESTAMPTZ,
    notes TEXT DEFAULT '' CHECK (char_length(notes) <= 1000),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. Appointments
CREATE TABLE appointments (
    id BIGSERIAL PRIMARY KEY,
    appointment_id TEXT UNIQUE NOT NULL,
    patient_id BIGINT REFERENCES patients(id) ON DELETE SET NULL,
    patient_name TEXT DEFAULT '' CHECK (char_length(patient_name) <= 200),
    patient_phone TEXT DEFAULT '' CHECK (char_length(patient_phone) <= 15),
    doctor_id UUID REFERENCES auth.users(id),
    date DATE NOT NULL,
    time TIME NOT NULL,
    reason TEXT DEFAULT '' CHECK (char_length(reason) <= 500),
    status TEXT DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'confirmed', 'completed', 'cancelled')),
    notes TEXT DEFAULT '' CHECK (char_length(notes) <= 1000),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6. Chat Messages
CREATE TABLE chat_messages (
    id BIGSERIAL PRIMARY KEY,
    session_id TEXT NOT NULL CHECK (char_length(session_id) <= 100),
    role TEXT NOT NULL CHECK (role IN ('user', 'bot', 'system')),
    message TEXT NOT NULL CHECK (char_length(message) <= 10000),
    user_id UUID REFERENCES auth.users(id),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- Row Level Security
-- ============================================
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE patients ENABLE ROW LEVEL SECURITY;
ALTER TABLE consultations ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE appointments ENABLE ROW LEVEL SECURITY;
ALTER TABLE chat_messages ENABLE ROW LEVEL SECURITY;

-- ============================================
-- RLS Policies — Scoped to the data owner
-- ============================================

-- Profiles: users can only access their own profile
CREATE POLICY "Users can manage own profile"
    ON profiles FOR ALL USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

-- Patients: only the doctor who created the patient can manage them
CREATE POLICY "Doctors manage own patients"
    ON patients FOR ALL TO authenticated
    USING (created_by = auth.uid())
    WITH CHECK (created_by = auth.uid());

-- Consultations: only the assigned doctor can manage their consultations
CREATE POLICY "Doctors manage own consultations"
    ON consultations FOR ALL TO authenticated
    USING (doctor_id = auth.uid())
    WITH CHECK (doctor_id = auth.uid());

-- Invoices: accessible if linked to own consultation or patient
CREATE POLICY "Doctors manage own invoices"
    ON invoices FOR ALL TO authenticated
    USING (
        patient_id IN (SELECT id FROM patients WHERE created_by = auth.uid())
        OR consultation_id IN (SELECT id FROM consultations WHERE doctor_id = auth.uid())
    )
    WITH CHECK (
        patient_id IN (SELECT id FROM patients WHERE created_by = auth.uid())
        OR consultation_id IN (SELECT id FROM consultations WHERE doctor_id = auth.uid())
    );

-- Appointments: only the assigned doctor can manage their appointments
CREATE POLICY "Doctors manage own appointments"
    ON appointments FOR ALL TO authenticated
    USING (doctor_id = auth.uid())
    WITH CHECK (doctor_id = auth.uid());

-- Chat messages: users can only access their own chat messages
CREATE POLICY "Users manage own chat messages"
    ON chat_messages FOR ALL TO authenticated
    USING (user_id = auth.uid())
    WITH CHECK (user_id = auth.uid());

-- ============================================
-- Indexes for performance
-- ============================================
CREATE INDEX idx_patients_created_by ON patients(created_by);
CREATE INDEX idx_consultations_doctor_id ON consultations(doctor_id);
CREATE INDEX idx_consultations_patient_id ON consultations(patient_id);
CREATE INDEX idx_consultations_date ON consultations(date);
CREATE INDEX idx_invoices_patient_id ON invoices(patient_id);
CREATE INDEX idx_invoices_status ON invoices(status);
CREATE INDEX idx_appointments_doctor_id ON appointments(doctor_id);
CREATE INDEX idx_appointments_date ON appointments(date);
CREATE INDEX idx_appointments_status ON appointments(status);
CREATE INDEX idx_chat_messages_session ON chat_messages(session_id);
CREATE INDEX idx_chat_messages_user ON chat_messages(user_id);

-- ============================================
-- Auto-create profile on signup
-- ============================================
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.profiles (id, email, first_name, last_name)
    VALUES (
        NEW.id,
        NEW.email,
        COALESCE(NEW.raw_user_meta_data->>'first_name', ''),
        COALESCE(NEW.raw_user_meta_data->>'last_name', '')
    );
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION handle_new_user();
