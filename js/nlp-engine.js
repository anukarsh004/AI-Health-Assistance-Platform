/**
 * NLP Engine — Medical Text Processing in JavaScript
 * Extracts symptoms, medications, allergies, diagnoses, and vitals
 * from consultation transcripts using pattern matching.
 * Supports English + Hindi (Devanagari) medical terms.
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

    // Hindi symptom mappings → English equivalents
    HINDI_SYMPTOMS: {
        'बुखार': 'fever', 'बुख़ार': 'fever', 'ज्वर': 'fever', 'ताप': 'fever',
        'सिरदर्द': 'headache', 'सिर दर्द': 'headache', 'सर दर्द': 'headache',
        'खांसी': 'cough', 'खाँसी': 'cough',
        'जुकाम': 'cold', 'सर्दी': 'cold', 'ज़ुकाम': 'cold',
        'गले में दर्द': 'sore throat', 'गला दर्द': 'sore throat', 'गला खराब': 'sore throat',
        'बदन दर्द': 'body ache', 'शरीर दर्द': 'body ache', 'शरीर में दर्द': 'body ache',
        'थकान': 'fatigue', 'कमज़ोरी': 'weakness', 'कमजोरी': 'weakness',
        'जी मिचलाना': 'nausea', 'मितली': 'nausea', 'मिचली': 'nausea',
        'उल्टी': 'vomiting', 'उलटी': 'vomiting',
        'दस्त': 'diarrhea', 'पतले दस्त': 'diarrhea', 'लूज मोशन': 'diarrhea',
        'कब्ज़': 'constipation', 'कब्ज': 'constipation',
        'सीने में दर्द': 'chest pain', 'छाती में दर्द': 'chest pain', 'छाती दर्द': 'chest pain',
        'सांस लेने में तकलीफ': 'shortness of breath', 'सांस फूलना': 'breathlessness',
        'चक्कर': 'dizziness', 'चक्कर आना': 'dizziness',
        'पेट दर्द': 'stomach pain', 'पेट में दर्द': 'abdominal pain',
        'कमर दर्द': 'back pain', 'पीठ दर्द': 'back pain',
        'जोड़ों में दर्द': 'joint pain', 'जोड़ दर्द': 'joint pain',
        'नाक बहना': 'runny nose', 'छींक': 'sneezing', 'छींकें': 'sneezing',
        'खुजली': 'itching', 'सूजन': 'swelling',
        'नींद नहीं': 'insomnia', 'अनिद्रा': 'insomnia', 'नींद न आना': 'insomnia',
        'भूख नहीं': 'loss of appetite', 'भूख कम': 'loss of appetite',
        'वजन कम': 'weight loss', 'वजन बढ़ना': 'weight gain',
        'धड़कन': 'palpitations', 'धड़कन तेज': 'palpitations',
        'जलन': 'burning sensation', 'पेशाब में जलन': 'burning sensation',
        'बार बार पेशाब': 'frequent urination',
        'आंख दर्द': 'eye pain', 'कान दर्द': 'ear pain',
        'पसीना': 'night sweats', 'ठंड लगना': 'chills',
        'प्यास': 'excessive thirst', 'मुंह सूखना': 'dry mouth',
        'दाने': 'rash', 'चकत्ते': 'rash',
    },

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

    // Hindi medication mappings
    HINDI_MEDICATIONS: {
        'पैरासिटामोल': 'paracetamol', 'क्रोसिन': 'crocin', 'डोलो': 'dolo',
        'कॉम्बिफ्लेम': 'combiflam', 'ओआरएस': 'ors',
    },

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

    // Hindi diagnosis mappings
    HINDI_DIAGNOSES: {
        'मधुमेह': 'diabetes', 'शुगर': 'diabetes',
        'उच्च रक्तचाप': 'hypertension', 'हाई बीपी': 'hypertension', 'बीपी': 'hypertension',
        'दमा': 'asthma', 'अस्थमा': 'asthma',
        'टीबी': 'tuberculosis', 'तपेदिक': 'tuberculosis',
        'खून की कमी': 'anemia', 'एनीमिया': 'anemia',
        'थायराइड': 'thyroid disorder', 'थायरॉयड': 'thyroid disorder',
        'डेंगू': 'dengue', 'मलेरिया': 'malaria', 'टायफाइड': 'typhoid',
        'वायरल बुखार': 'viral fever',
        'गठिया': 'arthritis', 'माइग्रेन': 'migraine',
    },

    // English stopwords (subset)
    STOP_WORDS: new Set(['the','a','an','is','are','was','were','be','been','being','have','has','had','do','does','did','will','would','could','should','may','might','can','shall','to','of','in','for','on','with','at','by','from','as','into','through','during','before','after','above','below','between','out','off','over','under','again','further','then','once','here','there','when','where','why','how','all','both','each','few','more','most','other','some','such','no','nor','not','only','own','same','so','than','too','very','just','but','and','or','if','while','about','up','down','this','that','these','those','i','me','my','we','our','you','your','he','him','his','she','her','it','its','they','them','their','what','which','who','whom','patient','complains','experiencing','since','days','day','week','weeks','month','months','ago','also','doctor','said','told','feeling','feels','feel','felt','report','reports','also','says','get','gets','got','getting','come','comes','came','take','takes','took','taking','give','gives','gave','started']),

    /**
     * Process a medical consultation transcript
     */
    processTranscript(transcript) {
        if (!transcript || !transcript.trim()) {
            return { symptoms: [], medications: [], allergies: [], diagnosis: [], vitals: {}, chiefComplaint: '', summary: '', age: null, duration: '' };
        }

        // Process Hindi text: translate known Hindi medical terms to English equivalents
        let processedText = transcript;
        const hindiMapped = this._translateHindiTerms(transcript);
        if (hindiMapped !== transcript) {
            processedText = transcript + ' ' + hindiMapped;
        }

        const textLower = processedText.toLowerCase();
        const sentences = this._splitSentences(transcript);

        return {
            symptoms: this._extractSymptoms(textLower),
            medications: this._extractMedications(textLower),
            allergies: this._extractAllergies(textLower),
            diagnosis: this._extractDiagnoses(textLower),
            vitals: this._extractVitals(processedText),
            chiefComplaint: this._extractChiefComplaint(sentences, textLower),
            summary: this._generateSummary(processedText, sentences),
            age: this._extractAge(processedText),
            duration: this._extractDuration(processedText),
        };
    },

    /**
     * Translate Hindi medical terms to English for NLP processing
     */
    _translateHindiTerms(text) {
        let translated = text;
        const allMappings = { ...this.HINDI_SYMPTOMS, ...this.HINDI_MEDICATIONS, ...this.HINDI_DIAGNOSES };
        for (const [hindi, english] of Object.entries(allMappings)) {
            if (text.includes(hindi)) {
                translated += ' ' + english;
            }
        }
        return translated;
    },

    _splitSentences(text) {
        return text.match(/[^.!?]+[.!?]*/g)?.map(s => s.trim()).filter(Boolean) || [text];
    },

    _toTitle(str) {
        return str.replace(/\b\w/g, c => c.toUpperCase());
    },

    _extractSymptoms(text) {
        const found = new Set();

        // Direct matches from symptom database
        for (const symptom of this.SYMPTOMS_DB) {
            // Use word boundary check to avoid partial matches
            const regex = new RegExp('\\b' + symptom.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b', 'i');
            if (regex.test(text)) found.add(this._toTitle(symptom));
        }

        // Pattern matching — FIX: create new RegExp each time to reset lastIndex
        const patternDefs = [
            /(?:complain(?:s|ing)?|suffer(?:s|ing)?|experienc(?:e|es|ing)|has|have|having|feeling)\s+(?:of\s+)?(.+?)(?:\.|,|and|since|for|from)/gi,
            /(?:pain|ache|discomfort)\s+(?:in|on|at|around)\s+(?:the\s+)?(\w+)/gi,
        ];

        for (const pattern of patternDefs) {
            // Reset lastIndex before each exec loop
            pattern.lastIndex = 0;
            let match;
            while ((match = pattern.exec(text)) !== null) {
                const cleaned = match[1].trim().toLowerCase();
                if (cleaned && cleaned.length > 2 && cleaned.length < 50 && cleaned.split(' ').length <= 4) {
                    // Filter out stopwords and noise
                    const words = cleaned.split(/\s+/);
                    const meaningful = words.filter(w => !this.STOP_WORDS.has(w) && w.length > 2);
                    if (meaningful.length > 0) {
                        const titled = this._toTitle(meaningful.join(' '));
                        if (![...found].some(f => f.toLowerCase() === meaningful.join(' '))) {
                            found.add(titled);
                        }
                    }
                }
            }
        }
        return [...found].slice(0, 10);
    },

    _extractMedications(text) {
        const found = new Set();
        for (const med of this.MEDICATIONS_DB) {
            const regex = new RegExp('\\b' + med.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b', 'i');
            if (regex.test(text)) found.add(this._toTitle(med));
        }

        const patternDefs = [
            /(?:prescrib(?:e|ed|ing)|tak(?:e|ing|en)|medicat(?:e|ion)|recommend(?:ed)?|tab(?:let)?|cap(?:sule)?)\s+(\w+(?:\s+\w+)?)/gi,
            /(\w+)\s+(?:tablet|capsule|syrup|injection|mg|ml|dose)/gi,
        ];

        for (const pattern of patternDefs) {
            pattern.lastIndex = 0;
            let match;
            while ((match = pattern.exec(text)) !== null) {
                const cleaned = match[1].trim().toLowerCase();
                const titled = this._toTitle(cleaned);
                if (cleaned.length > 2 && !this.STOP_WORDS.has(cleaned) && !/^\d+$/.test(cleaned)) {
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

        const patternDefs = [
            /allerg(?:y|ic|ies)\s+(?:to\s+)?(.+?)(?:\.|,|and|$)/gi,
            /(?:cannot|can't|unable)\s+(?:take|tolerate|have)\s+(.+?)(?:\.|,|$)/gi,
        ];

        for (const pattern of patternDefs) {
            pattern.lastIndex = 0;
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
            const regex = new RegExp('\\b' + diag.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b', 'i');
            if (regex.test(text)) found.add(this._toTitle(diag));
        }

        const patternDefs = [
            /diagnos(?:e|ed|is)\s+(?:with\s+|is\s+|as\s+)?(.+?)(?:\.|,|$)/gi,
            /(?:condition|disease|disorder|syndrome|infection)\s+(?:is|called|named)\s+(.+?)(?:\.|,|$)/gi,
        ];

        for (const pattern of patternDefs) {
            pattern.lastIndex = 0;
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
        const bpMatch = text.match(/(?:bp|blood\s*pressure)[\s:]*(\d{2,3})\s*[/\\]\s*(\d{2,3})/i);
        if (bpMatch) vitals.blood_pressure = `${bpMatch[1]}/${bpMatch[2]} mmHg`;

        // Temperature
        const tempMatch = text.match(/(?:temp(?:erature)?|fever)[\s:]*(\d{2,3}(?:\.\d)?)[\s]*(?:°?\s*[fFcC]|fahrenheit|celsius|degree)/i)
            || text.match(/(\d{2,3}(?:\.\d)?)[\s]*(?:°\s*[fFcC]|fahrenheit|celsius)/i);
        if (tempMatch) {
            const val = parseFloat(tempMatch[1]);
            // Auto-detect F vs C (if > 50, likely Fahrenheit)
            const unit = val > 50 ? 'F' : 'C';
            vitals.temperature = `${tempMatch[1]}°${unit}`;
        }

        // Heart Rate
        const hrMatch = text.match(/(?:heart\s*rate|pulse|hr)[\s:]*(\d{2,3})\s*(?:bpm|beats|per\s*min)?/i);
        if (hrMatch) vitals.heart_rate = `${hrMatch[1]} bpm`;

        // Oxygen Saturation
        const spo2Match = text.match(/(?:spo2|sp\s*o2|oxygen|o2\s*sat(?:uration)?)[\s:]*(\d{2,3})\s*%?/i);
        if (spo2Match) vitals.oxygen_saturation = `${spo2Match[1]}%`;

        // Weight
        const weightMatch = text.match(/(?:weight|wt)[\s:]*(\d{2,3}(?:\.\d)?)[\s]*(?:kg|kgs|kilogram)/i);
        if (weightMatch) vitals.weight = `${weightMatch[1]} kg`;

        // Respiratory Rate
        const rrMatch = text.match(/(?:respiratory\s*rate|rr|resp\s*rate)[\s:]*(\d{1,2})\s*(?:breaths|per\s*min|\/min)?/i);
        if (rrMatch) vitals.respiratory_rate = `${rrMatch[1]} /min`;

        return vitals;
    },

    _extractAge(text) {
        const patterns = [
            /(?:age|aged|years?\s*old)[\s:]*(\d{1,3})/i,
            /(\d{1,3})\s*(?:year|yr)s?\s*old/i,
            /patient\s+(?:is\s+)?(\d{1,3})/i,
            /(\d{1,3})\s*(?:साल|वर्ष)/i,  // Hindi: saal / varsh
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

    /**
     * Extract duration of illness (e.g., "since 3 days", "for 2 weeks")
     */
    _extractDuration(text) {
        const patterns = [
            /(?:since|for|past|last)\s+(\d+\s*(?:day|week|month|year|hour)s?)/gi,
            /(\d+\s*(?:day|week|month|year|hour)s?)\s+(?:ago|back)/gi,
            /(\d+\s*(?:दिन|हफ्ते?|महीने?|साल))/gi,  // Hindi durations
        ];
        for (const pattern of patterns) {
            const match = text.match(pattern);
            if (match) return match[0].trim();
        }
        return '';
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
        const duration = this._extractDuration(transcript);

        const parts = [];
        if (age) parts.push(`Patient, ${age} years old`);
        if (symptoms.length) {
            const symptomStr = symptoms.slice(0, 5).join(', ').toLowerCase();
            parts.push(`presented with ${symptomStr}` + (duration ? ` (${duration})` : ''));
        }
        if (Object.keys(vitals).length) {
            const vs = Object.entries(vitals).map(([k, v]) => `${k.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())}: ${v}`);
            parts.push(`Vitals recorded: ${vs.join('; ')}`);
        }
        if (diagnoses.length) parts.push(`Diagnosed with ${diagnoses.slice(0, 3).join(', ')}`);
        if (medications.length) parts.push(`Prescribed: ${medications.slice(0, 5).join(', ')}`);
        return parts.length ? parts.join('. ') + '.' : sentences.slice(0, 3).join(' ');
    }
};
