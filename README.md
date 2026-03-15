# 🏥 MedAssist AI — AI-Powered Health Assistance Platform

> A comprehensive, AI-driven healthcare platform designed to streamline doctor workflows, automate medical documentation, and enhance patient care using Natural Language Processing (NLP).

[![Version](https://img.shields.io/badge/version-1.0.0-blue.svg)]()
[![Python](https://img.shields.io/badge/Python-3.12-3776AB?logo=python&logoColor=white)]()
[![Django](https://img.shields.io/badge/Django-5.0+-092E20?logo=django&logoColor=white)]()
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

---

## ✨ Key Features

### 🎙️ Voice-to-Text Clinical Transcription
- Record patient consultations directly in the browser via Web Speech API.
- Generates a live transcription of the doctor-patient conversation.

### 🧠 NLP Medical Entity Extraction
- Uses the NLTK library to analyze consultation transcripts.
- Extracts and structures critical data: **Symptoms, Medications, Diagnoses, Allergies, and Vitals**.
- Auto-generates concise clinical summaries.

### 🤖 AI Health Chatbot
- Handles interactive **appointment scheduling**.
- Acts as a preliminary **symptom checker**.
- Provides general health awareness and lifestyle tips.

### 💰 Smart Billing & Invoicing
- Interactive invoice calculator processing consultation fees, medications, lab charges, discounts, and taxes.
- Seamless conversion of procedures into final generated invoices.
- Track payment statuses.

### 👥 Patient & Appointment Management
- Comprehensive patient database tracking demographics, chronic conditions, and allergy profiles.
- Efficient appointment scheduling and monitoring.
- Historical consultation records and medical reports.

---

## 🛠️ Technology Stack

| Layer | Technology |
|---|---|
| **Frontend** | HTML5, CSS3, Vanilla JavaScript (Modern Glassmorphism UI) |
| **Backend** | Python Django, Django REST Framework |
| **NLP Engine** | Python NLTK (Natural Language Toolkit) |
| **Database** | SQLite3 (Built-in) |
| **Authentication** | Django Auth |

---

## 🚀 Getting Started

### Prerequisites
- [Python 3.10+](https://www.python.org/downloads/)
- Git

### Installation

1. **Clone the repository:**
   ```bash
   git clone https://github.com/anukarsh004/AI-Health-Assistance-Platform.git
   cd AI-Health-Assistance-Platform
   ```

2. **Install dependencies:**
   ```bash
   pip install django djangorestframework nltk
   ```

3. **Download required NLTK Data:**
   ```bash
   python -c "import nltk; nltk.download('punkt'); nltk.download('punkt_tab'); nltk.download('stopwords'); nltk.download('averaged_perceptron_tagger'); nltk.download('averaged_perceptron_tagger_eng')"
   ```

4. **Apply database migrations:**
   ```bash
   python manage.py migrate
   ```

5. **Create a superuser (for admin access):**
   ```bash
   python manage.py createsuperuser
   # Follow prompts to set username and password
   ```

6. **Run the development server:**
   ```bash
   python manage.py runserver
   ```

7. **Access the application:**
   Open your browser and navigate to `http://localhost:8000` or `http://127.0.0.1:8000`. Log in using your superuser credentials.

---

## 📁 Project Structure

```text
AI-Health-Assistance-Platform/
├── manage.py                   # Django CLI utility
├── health_platform/            # Main Django project config
├── core/                       # Core Django application app
│   ├── models.py               # Database schema (Patient, Consultation, Invoice, etc.)
│   ├── views.py                # Business logic and UI endpoints
│   ├── urls.py                 # App routing definition
│   ├── nlp_engine.py           # NLP logic using NLTK
│   ├── chatbot.py              # Rule-based / NLP-assisted chatbot core
│   ├── templates/core/         # 12+ Frontend HTML Views
├── static/                     # Static assets
│   ├── css/styles.css          # Premium Dark UI / Glassmorphism specific styling
│   └── js/                     # JS modules (speech API, billing, chatbot logic)
```

---

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request.

---

## 📄 License

This project is licensed under the MIT License. See the `LICENSE` file for more details.
