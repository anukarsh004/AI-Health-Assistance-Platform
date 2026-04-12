-- ============================================
-- MedAssist AI — Supabase Schema (Safe Version)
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
    first_name TEXT NOT NULL,
    last_name TEXT NOT NULL,
    date_of_birth DATE,
    gender TEXT,
    blood_group TEXT,
    phone TEXT,
    email TEXT,
    address TEXT,
    allergies TEXT DEFAULT '',
    chronic_conditions TEXT DEFAULT '',
    emergency_contact TEXT DEFAULT '',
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
    status TEXT DEFAULT 'in_progress',
    raw_transcript TEXT DEFAULT '',
    chief_complaint TEXT DEFAULT '',
    symptoms TEXT DEFAULT '',
    diagnosis TEXT DEFAULT '',
    medications TEXT DEFAULT '',
    allergies_noted TEXT DEFAULT '',
    vitals JSONB DEFAULT '{}',
    consultation_summary TEXT DEFAULT '',
    doctor_notes TEXT DEFAULT '',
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
    consultation_fee DECIMAL(10,2) DEFAULT 500,
    medication_charges DECIMAL(10,2) DEFAULT 0,
    lab_charges DECIMAL(10,2) DEFAULT 0,
    procedure_charges DECIMAL(10,2) DEFAULT 0,
    discount DECIMAL(10,2) DEFAULT 0,
    tax_rate DECIMAL(5,2) DEFAULT 18,
    status TEXT DEFAULT 'pending',
    payment_method TEXT DEFAULT 'cash',
    payment_date TIMESTAMPTZ,
    notes TEXT DEFAULT '',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. Appointments
CREATE TABLE appointments (
    id BIGSERIAL PRIMARY KEY,
    appointment_id TEXT UNIQUE NOT NULL,
    patient_id BIGINT REFERENCES patients(id) ON DELETE SET NULL,
    patient_name TEXT DEFAULT '',
    patient_phone TEXT DEFAULT '',
    doctor_id UUID REFERENCES auth.users(id),
    date DATE NOT NULL,
    time TIME NOT NULL,
    reason TEXT DEFAULT '',
    status TEXT DEFAULT 'scheduled',
    notes TEXT DEFAULT '',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6. Chat Messages
CREATE TABLE chat_messages (
    id BIGSERIAL PRIMARY KEY,
    session_id TEXT NOT NULL,
    role TEXT NOT NULL,
    message TEXT NOT NULL,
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

-- RLS Policies
CREATE POLICY "Users can manage own profile" ON profiles FOR ALL USING (auth.uid() = id) WITH CHECK (auth.uid() = id);
CREATE POLICY "Authenticated full access" ON patients FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Authenticated full access" ON consultations FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Authenticated full access" ON invoices FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Authenticated full access" ON appointments FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Authenticated full access" ON chat_messages FOR ALL TO authenticated USING (true) WITH CHECK (true);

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
