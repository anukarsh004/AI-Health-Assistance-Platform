"""
AI Chatbot for Appointment Scheduling and Symptom-based Diagnosis Assistance.
Uses NLTK and rule-based NLP for medical conversations.
"""

import re
import random
from datetime import datetime, timedelta
from .nlp_engine import nlp_engine


class HealthChatbot:
    """
    AI chatbot that handles:
    1. Appointment scheduling
    2. Symptom-based preliminary diagnosis suggestions
    3. General health queries
    """

    # Symptom-to-possible-conditions mapping for diagnosis assistance
    SYMPTOM_CONDITIONS = {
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
    }

    GREETINGS = [
        "Hello! 👋 I'm MedAssist AI, your health assistant. I can help you with:\n\n"
        "🗓️ **Book an appointment** — Just say 'book appointment'\n"
        "🔍 **Check symptoms** — Describe your symptoms for preliminary guidance\n"
        "❓ **Health queries** — Ask me any health-related question\n\n"
        "How can I help you today?",
    ]

    FAREWELL = [
        "Take care! 😊 Remember, always consult a qualified doctor for proper diagnosis. Stay healthy! 💚",
        "Goodbye! 🙏 Wishing you good health. Don't hesitate to reach out if you need help! 💙",
        "Bye! 🌟 Remember to stay hydrated and take care of yourself. See you soon! 💊",
    ]

    def __init__(self):
        self.conversation_state = {}

    def get_response(self, user_message, session_id='default'):
        """
        Process user message and return appropriate response.
        """
        message = user_message.strip().lower()

        # Initialize session state
        if session_id not in self.conversation_state:
            self.conversation_state[session_id] = {
                'mode': None,
                'appointment_data': {},
                'symptoms_collected': [],
            }

        state = self.conversation_state[session_id]

        # Check for greeting
        if any(greet in message for greet in ['hello', 'hi', 'hey', 'help', 'start', 'menu']):
            state['mode'] = None
            return self.GREETINGS[0]

        # Check for farewell
        if any(bye in message for bye in ['bye', 'goodbye', 'thanks', 'thank you', 'exit', 'quit']):
            state['mode'] = None
            return random.choice(self.FAREWELL)

        # Handle appointment booking flow
        if 'appointment' in message or 'book' in message or 'schedule' in message:
            state['mode'] = 'appointment'
            state['appointment_data'] = {}
            return self._appointment_start()

        if state['mode'] == 'appointment':
            return self._handle_appointment_flow(message, state)

        # Handle symptom checking
        if any(word in message for word in ['symptom', 'feeling', 'diagnos', 'sick', 'unwell', 'pain', 'ache', 'problem']):
            state['mode'] = 'diagnosis'
            state['symptoms_collected'] = []
            return self._diagnosis_start(message, state)

        if state['mode'] == 'diagnosis':
            return self._handle_diagnosis_flow(message, state)

        # General health queries
        return self._handle_general_query(message)

    def _appointment_start(self):
        return (
            "📅 **Great! Let's book an appointment.**\n\n"
            "Please provide the following details:\n\n"
            "1️⃣ **Patient Name**\n\n"
            "Please start with your name:"
        )

    def _handle_appointment_flow(self, message, state):
        data = state['appointment_data']

        if 'name' not in data:
            data['name'] = message.title()
            return f"Thanks, **{data['name']}**! 📞 Please provide your **phone number**:"

        if 'phone' not in data:
            phone_match = re.search(r'[\d\s\-\+]{7,15}', message)
            if phone_match:
                data['phone'] = phone_match.group().strip()
                return f"📅 What **date** would you like to schedule? (e.g., tomorrow, next Monday, or DD/MM/YYYY):"
            else:
                return "Please provide a valid phone number (e.g., 9876543210):"

        if 'date' not in data:
            parsed_date = self._parse_date(message)
            if parsed_date:
                data['date'] = parsed_date
                return f"⏰ What **time** would you prefer? Available slots:\n\n" \
                       f"🕐 9:00 AM | 🕐 10:00 AM | 🕐 11:00 AM\n" \
                       f"🕐 2:00 PM | 🕐 3:00 PM | 🕐 4:00 PM\n\n" \
                       f"Please type your preferred time:"
            else:
                return "I couldn't understand the date. Please provide it as DD/MM/YYYY (e.g., 20/03/2026):"

        if 'time' not in data:
            parsed_time = self._parse_time(message)
            if parsed_time:
                data['time'] = parsed_time
                return f"💬 **Reason for visit** (briefly describe your concern):"
            else:
                return "Please provide a valid time (e.g., 10:00 AM, 2:30 PM, or 14:00):"

        if 'reason' not in data:
            data['reason'] = message
            state['mode'] = None

            return (
                f"✅ **Appointment Booked Successfully!**\n\n"
                f"📋 **Appointment Summary:**\n"
                f"━━━━━━━━━━━━━━━━━━━━━━\n"
                f"👤 **Patient:** {data['name']}\n"
                f"📞 **Phone:** {data['phone']}\n"
                f"📅 **Date:** {data['date']}\n"
                f"⏰ **Time:** {data['time']}\n"
                f"💬 **Reason:** {data['reason']}\n"
                f"━━━━━━━━━━━━━━━━━━━━━━\n\n"
                f"📌 *Please arrive 15 minutes early with your ID and any previous medical records.*\n\n"
                f"Need anything else? Type **'help'** to see options."
            )

        return self._appointment_start()

    def _diagnosis_start(self, message, state):
        # Try to extract symptoms from the initial message
        found_symptoms = self._find_symptoms_in_text(message)

        if found_symptoms:
            state['symptoms_collected'] = found_symptoms
            conditions = self._get_possible_conditions(found_symptoms)
            response = self._format_diagnosis_response(found_symptoms, conditions)
            response += "\n\n🔍 Do you have any **other symptoms**? (type them or say 'no')"
            return response
        else:
            return (
                "🩺 **Symptom Checker**\n\n"
                "Please describe your symptoms in detail. For example:\n"
                "- *'I have a fever and headache since 2 days'*\n"
                "- *'I'm feeling dizzy and nauseous'*\n"
                "- *'I have chest pain and shortness of breath'*\n\n"
                "⚠️ *This is for informational purposes only and not a substitute for professional medical advice.*"
            )

    def _handle_diagnosis_flow(self, message, state):
        if message in ['no', 'none', 'that is all', "that's all", 'nothing else', 'done']:
            state['mode'] = None
            if state['symptoms_collected']:
                return (
                    "👍 Based on your symptoms, I recommend scheduling a consultation with a doctor "
                    "for proper diagnosis.\n\n"
                    "Would you like to **book an appointment**? Just say 'book appointment'! 🗓️"
                )
            return "Alright! Let me know if you need anything else. Type **'help'** to see options. 😊"

        found_symptoms = self._find_symptoms_in_text(message)

        if found_symptoms:
            # Add to collected symptoms
            state['symptoms_collected'].extend(found_symptoms)
            state['symptoms_collected'] = list(set(state['symptoms_collected']))

            conditions = self._get_possible_conditions(state['symptoms_collected'])
            response = self._format_diagnosis_response(state['symptoms_collected'], conditions)
            response += "\n\n🔍 Any **more symptoms**? (type them or say 'no' to finish)"
            return response
        else:
            return (
                "I couldn't identify specific symptoms from your message. "
                "Could you describe them more clearly? For example:\n"
                "- *headache, fever, cough, stomach pain, dizziness*\n\n"
                "Or type **'no'** if you're done describing symptoms."
            )

    def _find_symptoms_in_text(self, text):
        """Find symptoms mentioned in text"""
        found = []
        text_lower = text.lower()

        for symptom in self.SYMPTOM_CONDITIONS:
            if symptom in text_lower:
                found.append(symptom)

        # Also check NLP engine's symptoms DB
        for symptom in nlp_engine.SYMPTOMS_DB:
            if symptom in text_lower and symptom not in found:
                found.append(symptom)

        return found

    def _get_possible_conditions(self, symptoms):
        """Get possible conditions based on symptoms"""
        condition_scores = {}

        for symptom in symptoms:
            if symptom in self.SYMPTOM_CONDITIONS:
                for condition in self.SYMPTOM_CONDITIONS[symptom]:
                    condition_scores[condition] = condition_scores.get(condition, 0) + 1

        # Sort by score (number of matching symptoms)
        sorted_conditions = sorted(condition_scores.items(), key=lambda x: x[1], reverse=True)
        return sorted_conditions[:5]

    def _format_diagnosis_response(self, symptoms, conditions):
        """Format the diagnosis response"""
        symptom_str = ', '.join([s.title() for s in symptoms])

        response = f"🩺 **Symptom Analysis**\n\n"
        response += f"**Symptoms identified:** {symptom_str}\n\n"

        if conditions:
            response += f"**Possible conditions** (ranked by likelihood):\n\n"
            for i, (condition, score) in enumerate(conditions, 1):
                confidence = min(score * 25, 90)
                bar = '█' * (confidence // 10) + '░' * (10 - confidence // 10)
                response += f"{i}. **{condition}** — {bar} {confidence}%\n"

            response += (
                "\n⚠️ **Disclaimer:** This is an AI-based preliminary assessment and "
                "NOT a medical diagnosis. Please consult a qualified healthcare professional "
                "for accurate diagnosis and treatment."
            )
        else:
            response += (
                "I couldn't determine specific conditions from these symptoms. "
                "Please consult a healthcare professional for proper evaluation."
            )

        return response

    def _handle_general_query(self, message):
        """Handle general health queries"""
        # Common health topics
        health_tips = {
            'diet': "🥗 **Healthy Diet Tips:**\n\n"
                    "• Eat plenty of fruits and vegetables\n"
                    "• Choose whole grains over refined\n"
                    "• Limit sugar and salt intake\n"
                    "• Stay hydrated — drink 8-10 glasses of water daily\n"
                    "• Include lean proteins (fish, chicken, legumes)\n"
                    "• Avoid processed and fried foods",

            'exercise': "🏃 **Exercise Recommendations:**\n\n"
                       "• 150 minutes of moderate exercise per week\n"
                       "• Include both cardio and strength training\n"
                       "• Start with walking 30 minutes daily\n"
                       "• Stretch before and after workouts\n"
                       "• Listen to your body and rest when needed",

            'sleep': "😴 **Better Sleep Tips:**\n\n"
                    "• Maintain a consistent sleep schedule\n"
                    "• Aim for 7-9 hours of sleep\n"
                    "• Avoid screens 1 hour before bed\n"
                    "• Keep your room cool and dark\n"
                    "• Limit caffeine after 2 PM",

            'stress': "🧘 **Stress Management:**\n\n"
                     "• Practice deep breathing exercises\n"
                     "• Try meditation or yoga\n"
                     "• Take regular breaks during work\n"
                     "• Maintain social connections\n"
                     "• Seek professional help if needed",

            'water': "💧 **Hydration Guidelines:**\n\n"
                    "• Drink at least 2-3 liters daily\n"
                    "• More if you're active or in hot weather\n"
                    "• Water, herbal teas, and fresh juices are good\n"
                    "• Monitor urine color — pale yellow is ideal",
        }

        for topic, response in health_tips.items():
            if topic in message:
                return response + "\n\nWant to know more? Type **'help'** for options."

        # Default response
        return (
            "I'm here to help with health-related queries! 🩺\n\n"
            "Here's what I can do:\n\n"
            "🗓️ **Book appointment** — Say 'book appointment'\n"
            "🔍 **Check symptoms** — Describe your symptoms\n"
            "💡 **Health tips** — Ask about diet, exercise, sleep, or stress\n\n"
            "How can I assist you?"
        )

    def _parse_date(self, text):
        """Parse date from user input"""
        text = text.lower().strip()

        # Handle relative dates
        today = datetime.now()
        if 'today' in text:
            return today.strftime('%d/%m/%Y')
        if 'tomorrow' in text:
            return (today + timedelta(days=1)).strftime('%d/%m/%Y')
        if 'day after' in text:
            return (today + timedelta(days=2)).strftime('%d/%m/%Y')

        # Handle "next Monday", "next Tuesday", etc.
        days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday']
        for i, day in enumerate(days):
            if day in text:
                current_day = today.weekday()
                days_ahead = i - current_day
                if days_ahead <= 0:
                    days_ahead += 7
                target = today + timedelta(days=days_ahead)
                return target.strftime('%d/%m/%Y')

        # Handle DD/MM/YYYY or DD-MM-YYYY
        date_match = re.search(r'(\d{1,2})[/\-](\d{1,2})[/\-](\d{2,4})', text)
        if date_match:
            day, month, year = date_match.groups()
            if len(year) == 2:
                year = '20' + year
            return f"{int(day):02d}/{int(month):02d}/{year}"

        return None

    def _parse_time(self, text):
        """Parse time from user input"""
        text = text.lower().strip()

        # Handle "10:00 AM" format
        time_match = re.search(r'(\d{1,2})[:\.]?(\d{2})?\s*(am|pm)?', text, re.IGNORECASE)
        if time_match:
            hour = int(time_match.group(1))
            minute = int(time_match.group(2) or 0)
            period = time_match.group(3)

            if period:
                if period.lower() == 'pm' and hour != 12:
                    hour += 12
                elif period.lower() == 'am' and hour == 12:
                    hour = 0
                return f"{hour:02d}:{minute:02d}"
            else:
                if hour <= 12:
                    return f"{hour:02d}:{minute:02d}"

        return None


# Singleton instance
chatbot = HealthChatbot()
