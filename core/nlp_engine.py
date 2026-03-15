"""
NLP Engine for Medical Text Processing
Uses NLTK for Natural Language Processing to extract medical entities
from consultation transcripts.
"""

import re
import nltk
from nltk.tokenize import word_tokenize, sent_tokenize
from nltk.corpus import stopwords
from nltk.tag import pos_tag


class MedicalNLPEngine:
    """
    NLP engine for processing medical consultation transcripts.
    Extracts symptoms, medications, allergies, diagnoses, and vitals.
    """

    # Common symptoms dictionary
    SYMPTOMS_DB = [
        'fever', 'headache', 'cough', 'cold', 'sore throat', 'body ache',
        'fatigue', 'nausea', 'vomiting', 'diarrhea', 'constipation',
        'chest pain', 'shortness of breath', 'dizziness', 'weakness',
        'abdominal pain', 'back pain', 'joint pain', 'muscle pain',
        'runny nose', 'sneezing', 'wheezing', 'rash', 'itching',
        'swelling', 'numbness', 'tingling', 'blurred vision', 'weight loss',
        'weight gain', 'loss of appetite', 'insomnia', 'anxiety',
        'depression', 'palpitations', 'cramping', 'bloating',
        'burning sensation', 'difficulty swallowing', 'ear pain',
        'eye pain', 'frequent urination', 'blood in urine', 'blood in stool',
        'night sweats', 'chills', 'dehydration', 'dry mouth', 'excessive thirst',
        'high blood pressure', 'low blood pressure', 'irregular heartbeat',
        'stomach pain', 'migraine', 'vertigo', 'breathlessness',
    ]

    # Common medications
    MEDICATIONS_DB = [
        'paracetamol', 'ibuprofen', 'aspirin', 'amoxicillin', 'azithromycin',
        'metformin', 'atorvastatin', 'omeprazole', 'pantoprazole',
        'amlodipine', 'losartan', 'lisinopril', 'metoprolol',
        'cetirizine', 'montelukast', 'salbutamol', 'prednisone',
        'doxycycline', 'ciprofloxacin', 'levofloxacin', 'ceftriaxone',
        'insulin', 'levothyroxine', 'sertraline', 'fluoxetine',
        'diazepam', 'lorazepam', 'tramadol', 'codeine', 'morphine',
        'acetaminophen', 'naproxen', 'ranitidine', 'domperidone',
        'ondansetron', 'multivitamin', 'vitamin d', 'vitamin c',
        'calcium', 'iron', 'folic acid', 'b12', 'zinc',
        'crocin', 'dolo', 'combiflam', 'betadine', 'ors',
    ]

    # Common allergies
    ALLERGIES_DB = [
        'penicillin', 'sulfa', 'aspirin', 'ibuprofen', 'codeine',
        'peanuts', 'tree nuts', 'shellfish', 'eggs', 'milk', 'soy',
        'wheat', 'gluten', 'latex', 'dust', 'pollen', 'mold',
        'pet dander', 'bee stings', 'insect bites', 'nickel',
    ]

    # Common diagnoses
    DIAGNOSES_DB = [
        'common cold', 'influenza', 'flu', 'covid', 'pneumonia',
        'bronchitis', 'asthma', 'copd', 'tuberculosis',
        'diabetes', 'type 1 diabetes', 'type 2 diabetes',
        'hypertension', 'high blood pressure', 'hypotension',
        'heart disease', 'coronary artery disease', 'arrhythmia',
        'anemia', 'thyroid disorder', 'hypothyroidism', 'hyperthyroidism',
        'gastritis', 'gerd', 'acid reflux', 'ulcer', 'ibs',
        'urinary tract infection', 'uti', 'kidney stones',
        'arthritis', 'osteoporosis', 'fracture', 'sprain',
        'migraine', 'epilepsy', 'parkinson', 'alzheimer',
        'depression', 'anxiety disorder', 'insomnia',
        'skin infection', 'eczema', 'psoriasis', 'acne',
        'conjunctivitis', 'sinusitis', 'tonsillitis', 'pharyngitis',
        'dengue', 'malaria', 'typhoid', 'hepatitis',
        'viral fever', 'bacterial infection', 'fungal infection',
    ]

    def __init__(self):
        self.stop_words = set(stopwords.words('english'))

    def process_transcript(self, transcript):
        """
        Main method to process a medical consultation transcript.
        Returns extracted medical entities.
        """
        if not transcript or not transcript.strip():
            return {
                'symptoms': [],
                'medications': [],
                'allergies': [],
                'diagnosis': [],
                'vitals': {},
                'chief_complaint': '',
                'summary': '',
                'age': None,
            }

        text_lower = transcript.lower()
        tokens = word_tokenize(text_lower)
        sentences = sent_tokenize(transcript)

        result = {
            'symptoms': self._extract_symptoms(text_lower),
            'medications': self._extract_medications(text_lower),
            'allergies': self._extract_allergies(text_lower),
            'diagnosis': self._extract_diagnoses(text_lower),
            'vitals': self._extract_vitals(transcript),
            'chief_complaint': self._extract_chief_complaint(sentences, text_lower),
            'summary': self._generate_summary(transcript, sentences),
            'age': self._extract_age(transcript),
        }

        return result

    def _extract_symptoms(self, text):
        """Extract symptoms from text using pattern matching"""
        found = []
        for symptom in self.SYMPTOMS_DB:
            # Look for the symptom as a whole phrase
            if symptom in text:
                found.append(symptom.title())

        # Also look for symptom-related keyword patterns
        symptom_patterns = [
            r'(?:complain(?:s|ing)?|suffer(?:s|ing)?|experienc(?:e|es|ing)|has|have|having|feeling)\s+(?:of\s+)?(.+?)(?:\.|,|and|since|for|from)',
            r'(?:pain|ache|discomfort)\s+(?:in|on|at|around)\s+(?:the\s+)?(\w+)',
        ]

        for pattern in symptom_patterns:
            matches = re.findall(pattern, text)
            for match in matches:
                cleaned = match.strip()
                if cleaned and len(cleaned) > 2 and cleaned not in [s.lower() for s in found]:
                    # Only add if it looks medical
                    words = cleaned.split()
                    if len(words) <= 4:
                        found.append(cleaned.title())

        return list(set(found))[:10]  # Limit to 10 most relevant

    def _extract_medications(self, text):
        """Extract medication names from text"""
        found = []
        for med in self.MEDICATIONS_DB:
            if med in text:
                found.append(med.title())

        # Pattern: "prescribed X", "take X", "medication X"
        med_patterns = [
            r'(?:prescrib(?:e|ed|ing)|tak(?:e|ing|en)|medicat(?:e|ion)|recommend)\s+(\w+(?:\s+\w+)?)',
            r'(\w+)\s+(?:tablet|capsule|syrup|injection|mg|ml|dose)',
        ]

        for pattern in med_patterns:
            matches = re.findall(pattern, text)
            for match in matches:
                cleaned = match.strip().title()
                if cleaned and len(cleaned) > 2 and cleaned.lower() not in self.stop_words:
                    if cleaned not in found:
                        found.append(cleaned)

        return list(set(found))[:8]

    def _extract_allergies(self, text):
        """Extract allergy information"""
        found = []

        # Check known allergies
        for allergy in self.ALLERGIES_DB:
            if allergy in text:
                found.append(allergy.title())

        # Pattern matching for allergy mentions
        allergy_patterns = [
            r'allerg(?:y|ic|ies)\s+(?:to\s+)?(.+?)(?:\.|,|and|$)',
            r'(?:cannot|can\'t|unable)\s+(?:take|tolerate|have)\s+(.+?)(?:\.|,|$)',
        ]

        for pattern in allergy_patterns:
            matches = re.findall(pattern, text)
            for match in matches:
                cleaned = match.strip().title()
                if cleaned and len(cleaned) > 2:
                    words = cleaned.split()
                    if len(words) <= 3 and cleaned not in found:
                        found.append(cleaned)

        return list(set(found))

    def _extract_diagnoses(self, text):
        """Extract diagnosis information"""
        found = []
        for diagnosis in self.DIAGNOSES_DB:
            if diagnosis in text:
                found.append(diagnosis.title())

        # Pattern: "diagnosed with X", "diagnosis is X"
        diag_patterns = [
            r'diagnos(?:e|ed|is)\s+(?:with\s+|is\s+|as\s+)?(.+?)(?:\.|,|$)',
            r'(?:condition|disease|disorder|syndrome|infection)\s+(?:is|called|named)\s+(.+?)(?:\.|,|$)',
        ]

        for pattern in diag_patterns:
            matches = re.findall(pattern, text)
            for match in matches:
                cleaned = match.strip().title()
                if cleaned and len(cleaned) > 2:
                    words = cleaned.split()
                    if len(words) <= 4 and cleaned not in found:
                        found.append(cleaned)

        return list(set(found))[:5]

    def _extract_vitals(self, text):
        """Extract vital signs from text"""
        vitals = {}

        # Blood pressure: various formats
        bp_pattern = r'(?:bp|blood\s*pressure)[\s:]*(\d{2,3})\s*[/\\]\s*(\d{2,3})'
        bp_match = re.search(bp_pattern, text, re.IGNORECASE)
        if bp_match:
            vitals['blood_pressure'] = f"{bp_match.group(1)}/{bp_match.group(2)} mmHg"

        # Temperature
        temp_patterns = [
            r'(?:temp(?:erature)?|fever)[\s:]*(\d{2,3}(?:\.\d)?)\s*(?:°?\s*[fFcC]|fahrenheit|celsius|degree)',
            r'(\d{2,3}(?:\.\d)?)\s*(?:°\s*[fFcC]|fahrenheit|celsius)',
        ]
        for pattern in temp_patterns:
            temp_match = re.search(pattern, text, re.IGNORECASE)
            if temp_match:
                vitals['temperature'] = f"{temp_match.group(1)}°F"
                break

        # Heart rate / pulse
        hr_pattern = r'(?:heart\s*rate|pulse|hr)[\s:]*(\d{2,3})\s*(?:bpm|beats|per\s*min)?'
        hr_match = re.search(hr_pattern, text, re.IGNORECASE)
        if hr_match:
            vitals['heart_rate'] = f"{hr_match.group(1)} bpm"

        # Oxygen saturation
        spo2_pattern = r'(?:spo2|sp\s*o2|oxygen|o2\s*sat(?:uration)?)[\s:]*(\d{2,3})\s*%?'
        spo2_match = re.search(spo2_pattern, text, re.IGNORECASE)
        if spo2_match:
            vitals['oxygen_saturation'] = f"{spo2_match.group(1)}%"

        # Weight
        weight_pattern = r'(?:weight|wt)[\s:]*(\d{2,3}(?:\.\d)?)\s*(?:kg|kgs|kilogram)'
        weight_match = re.search(weight_pattern, text, re.IGNORECASE)
        if weight_match:
            vitals['weight'] = f"{weight_match.group(1)} kg"

        # Respiratory rate
        rr_pattern = r'(?:respiratory\s*rate|rr|breathing\s*rate)[\s:]*(\d{1,2})\s*(?:per\s*min|breaths)?'
        rr_match = re.search(rr_pattern, text, re.IGNORECASE)
        if rr_match:
            vitals['respiratory_rate'] = f"{rr_match.group(1)} breaths/min"

        return vitals

    def _extract_age(self, text):
        """Extract patient age from text"""
        age_patterns = [
            r'(?:age|aged|years?\s*old)[\s:]*(\d{1,3})',
            r'(\d{1,3})\s*(?:year|yr)s?\s*old',
            r'patient\s+(?:is\s+)?(\d{1,3})',
        ]
        for pattern in age_patterns:
            match = re.search(pattern, text, re.IGNORECASE)
            if match:
                age = int(match.group(1))
                if 0 < age < 150:
                    return age
        return None

    def _extract_chief_complaint(self, sentences, text):
        """Extract the main complaint or reason for visit"""
        complaint_keywords = [
            'complain', 'problem', 'issue', 'concern', 'came for',
            'visit for', 'reason', 'chief complaint', 'presenting',
            'comes with', 'suffering from', 'experiencing',
        ]

        for sentence in sentences[:5]:  # Check first 5 sentences
            lower_sent = sentence.lower()
            for keyword in complaint_keywords:
                if keyword in lower_sent:
                    return sentence.strip()

        # If no explicit complaint found, use first meaningful sentence
        for sentence in sentences[:3]:
            if len(sentence.split()) > 3:
                return sentence.strip()

        return ''

    def _generate_summary(self, transcript, sentences):
        """Generate a consultation summary"""
        if not transcript.strip():
            return ''

        text_lower = transcript.lower()
        symptoms = self._extract_symptoms(text_lower)
        medications = self._extract_medications(text_lower)
        diagnoses = self._extract_diagnoses(text_lower)
        vitals = self._extract_vitals(transcript)
        age = self._extract_age(transcript)

        summary_parts = []

        # Patient info
        if age:
            summary_parts.append(f"Patient, {age} years old")

        # Symptoms
        if symptoms:
            summary_parts.append(f"presented with {', '.join(symptoms[:5]).lower()}")

        # Vitals
        if vitals:
            vital_strs = [f"{k.replace('_', ' ').title()}: {v}" for k, v in vitals.items()]
            summary_parts.append(f"Vitals recorded: {'; '.join(vital_strs)}")

        # Diagnosis
        if diagnoses:
            summary_parts.append(f"Diagnosed with {', '.join(diagnoses[:3])}")

        # Medications
        if medications:
            summary_parts.append(f"Prescribed: {', '.join(medications[:5])}")

        if summary_parts:
            return '. '.join(summary_parts) + '.'
        else:
            # Fallback: use first few sentences
            return ' '.join(sentences[:3])


# Singleton instance
nlp_engine = MedicalNLPEngine()
