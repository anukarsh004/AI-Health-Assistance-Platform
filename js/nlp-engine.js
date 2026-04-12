/**
 * NLP Engine — Medical Text Processing in JavaScript
 * Extracts symptoms, medications, allergies, diagnoses, and vitals
 * from consultation transcripts using pattern matching.
 */

const NLPEngine = {
    // Common symptoms database
    SYMPTOMS_DB: [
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
    ],

    // Common medications
    MEDICATIONS_DB: [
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
    ],

    // Common allergies
    ALLERGIES_DB: [
        'penicillin', 'sulfa', 'aspirin', 'ibuprofen', 'codeine',
        'peanuts', 'tree nuts', 'shellfish', 'eggs', 'milk', 'soy',
        'wheat', 'gluten', 'latex', 'dust', 'pollen', 'mold',
        'pet dander', 'bee stings', 'insect bites', 'nickel',
    ],

    // Common diagnoses
    DIAGNOSES_DB: [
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
    ],

    // English stopwords (subset)
    STOP_WORDS: new Set(['the','a','an','is','are','was','were','be','been','being','have','has','had','do','does','did','will','would','could','should','may','might','can','shall','to','of','in','for','on','with','at','by','from','as','into','through','during','before','after','above','below','between','out','off','over','under','again','further','then','once','here','there','when','where','why','how','all','both','each','few','more','most','other','some','such','no','nor','not','only','own','same','so','than','too','very','just','but','and','or','if','while','about','up','down','this','that','these','those','i','me','my','we','our','you','your','he','him','his','she','her','it','its','they','them','their','what','which','who','whom']),

    /**
     * Process a medical consultation transcript
     */
    processTranscript(transcript) {
        if (!transcript || !transcript.trim()) {
            return { symptoms: [], medications: [], allergies: [], diagnosis: [], vitals: {}, chiefComplaint: '', summary: '', age: null };
        }
        const textLower = transcript.toLowerCase();
        const sentences = this._splitSentences(transcript);

        return {
            symptoms: this._extractSymptoms(textLower),
            medications: this._extractMedications(textLower),
            allergies: this._extractAllergies(textLower),
            diagnosis: this._extractDiagnoses(textLower),
            vitals: this._extractVitals(transcript),
            chiefComplaint: this._extractChiefComplaint(sentences, textLower),
            summary: this._generateSummary(transcript, sentences),
            age: this._extractAge(transcript),
        };
    },

    _splitSentences(text) {
        return text.match(/[^.!?]+[.!?]*/g)?.map(s => s.trim()).filter(Boolean) || [text];
    },

    _toTitle(str) {
        return str.replace(/\b\w/g, c => c.toUpperCase());
    },

    _extractSymptoms(text) {
        const found = new Set();
        for (const symptom of this.SYMPTOMS_DB) {
            if (text.includes(symptom)) found.add(this._toTitle(symptom));
        }
        // Pattern matching
        const patterns = [
            /(?:complain(?:s|ing)?|suffer(?:s|ing)?|experienc(?:e|es|ing)|has|have|having|feeling)\s+(?:of\s+)?(.+?)(?:\.|,|and|since|for|from)/g,
            /(?:pain|ache|discomfort)\s+(?:in|on|at|around)\s+(?:the\s+)?(\w+)/g,
        ];
        for (const pattern of patterns) {
            let match;
            while ((match = pattern.exec(text)) !== null) {
                const cleaned = match[1].trim();
                if (cleaned && cleaned.length > 2 && cleaned.split(' ').length <= 4) {
                    const titled = this._toTitle(cleaned);
                    if (![...found].some(f => f.toLowerCase() === cleaned)) {
                        found.add(titled);
                    }
                }
            }
        }
        return [...found].slice(0, 10);
    },

    _extractMedications(text) {
        const found = new Set();
        for (const med of this.MEDICATIONS_DB) {
            if (text.includes(med)) found.add(this._toTitle(med));
        }
        const patterns = [
            /(?:prescrib(?:e|ed|ing)|tak(?:e|ing|en)|medicat(?:e|ion)|recommend)\s+(\w+(?:\s+\w+)?)/g,
            /(\w+)\s+(?:tablet|capsule|syrup|injection|mg|ml|dose)/g,
        ];
        for (const pattern of patterns) {
            let match;
            while ((match = pattern.exec(text)) !== null) {
                const cleaned = match[1].trim();
                const titled = this._toTitle(cleaned);
                if (cleaned.length > 2 && !this.STOP_WORDS.has(cleaned.toLowerCase())) {
                    found.add(titled);
                }
            }
        }
        return [...found].slice(0, 8);
    },

    _extractAllergies(text) {
        const found = new Set();
        for (const allergy of this.ALLERGIES_DB) {
            if (text.includes(allergy)) found.add(this._toTitle(allergy));
        }
        const patterns = [
            /allerg(?:y|ic|ies)\s+(?:to\s+)?(.+?)(?:\.|,|and|$)/g,
            /(?:cannot|can't|unable)\s+(?:take|tolerate|have)\s+(.+?)(?:\.|,|$)/g,
        ];
        for (const pattern of patterns) {
            let match;
            while ((match = pattern.exec(text)) !== null) {
                const cleaned = match[1].trim();
                const titled = this._toTitle(cleaned);
                if (cleaned.length > 2 && cleaned.split(' ').length <= 3) {
                    found.add(titled);
                }
            }
        }
        return [...found];
    },

    _extractDiagnoses(text) {
        const found = new Set();
        for (const diag of this.DIAGNOSES_DB) {
            if (text.includes(diag)) found.add(this._toTitle(diag));
        }
        const patterns = [
            /diagnos(?:e|ed|is)\s+(?:with\s+|is\s+|as\s+)?(.+?)(?:\.|,|$)/g,
            /(?:condition|disease|disorder|syndrome|infection)\s+(?:is|called|named)\s+(.+?)(?:\.|,|$)/g,
        ];
        for (const pattern of patterns) {
            let match;
            while ((match = pattern.exec(text)) !== null) {
                const cleaned = match[1].trim();
                const titled = this._toTitle(cleaned);
                if (cleaned.length > 2 && cleaned.split(' ').length <= 4) {
                    found.add(titled);
                }
            }
        }
        return [...found].slice(0, 5);
    },

    _extractVitals(text) {
        const vitals = {};
        // Blood Pressure
        const bpMatch = text.match(/(?:bp|blood\s*pressure)[\s:]*([\d]{2,3})\s*[/\\]\s*([\d]{2,3})/i);
        if (bpMatch) vitals.blood_pressure = `${bpMatch[1]}/${bpMatch[2]} mmHg`;

        // Temperature
        const tempMatch = text.match(/(?:temp(?:erature)?|fever)[\s:]*([\d]{2,3}(?:\.[\d])?)[\s]*(?:°?\s*[fFcC]|fahrenheit|celsius|degree)/i)
            || text.match(/([\d]{2,3}(?:\.[\d])?)[\s]*(?:°\s*[fFcC]|fahrenheit|celsius)/i);
        if (tempMatch) vitals.temperature = `${tempMatch[1]}°F`;

        // Heart Rate
        const hrMatch = text.match(/(?:heart\s*rate|pulse|hr)[\s:]*([\d]{2,3})\s*(?:bpm|beats|per\s*min)?/i);
        if (hrMatch) vitals.heart_rate = `${hrMatch[1]} bpm`;

        // Oxygen Saturation
        const spo2Match = text.match(/(?:spo2|sp\s*o2|oxygen|o2\s*sat(?:uration)?)[\s:]*([\d]{2,3})\s*%?/i);
        if (spo2Match) vitals.oxygen_saturation = `${spo2Match[1]}%`;

        // Weight
        const weightMatch = text.match(/(?:weight|wt)[\s:]*([\d]{2,3}(?:\.[\d])?)[\s]*(?:kg|kgs|kilogram)/i);
        if (weightMatch) vitals.weight = `${weightMatch[1]} kg`;

        return vitals;
    },

    _extractAge(text) {
        const patterns = [
            /(?:age|aged|years?\s*old)[\s:]*([\d]{1,3})/i,
            /([\d]{1,3})\s*(?:year|yr)s?\s*old/i,
            /patient\s+(?:is\s+)?([\d]{1,3})/i,
        ];
        for (const pattern of patterns) {
            const match = text.match(pattern);
            if (match) {
                const age = parseInt(match[1]);
                if (age > 0 && age < 150) return age;
            }
        }
        return null;
    },

    _extractChiefComplaint(sentences, text) {
        const keywords = ['complain', 'problem', 'issue', 'concern', 'came for', 'visit for', 'reason', 'chief complaint', 'presenting', 'comes with', 'suffering from', 'experiencing'];
        for (const sentence of sentences.slice(0, 5)) {
            const lower = sentence.toLowerCase();
            for (const kw of keywords) {
                if (lower.includes(kw)) return sentence.trim();
            }
        }
        for (const sentence of sentences.slice(0, 3)) {
            if (sentence.split(' ').length > 3) return sentence.trim();
        }
        return '';
    },

    _generateSummary(transcript, sentences) {
        if (!transcript.trim()) return '';
        const textLower = transcript.toLowerCase();
        const symptoms = this._extractSymptoms(textLower);
        const medications = this._extractMedications(textLower);
        const diagnoses = this._extractDiagnoses(textLower);
        const vitals = this._extractVitals(transcript);
        const age = this._extractAge(transcript);

        const parts = [];
        if (age) parts.push(`Patient, ${age} years old`);
        if (symptoms.length) parts.push(`presented with ${symptoms.slice(0, 5).join(', ').toLowerCase()}`);
        if (Object.keys(vitals).length) {
            const vs = Object.entries(vitals).map(([k, v]) => `${k.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())}: ${v}`);
            parts.push(`Vitals recorded: ${vs.join('; ')}`);
        }
        if (diagnoses.length) parts.push(`Diagnosed with ${diagnoses.slice(0, 3).join(', ')}`);
        if (medications.length) parts.push(`Prescribed: ${medications.slice(0, 5).join(', ')}`);
        return parts.length ? parts.join('. ') + '.' : sentences.slice(0, 3).join(' ');
    }
};
