"""
Views for the Health Assistance Platform.
Handles page rendering and API endpoints.
"""

import json
import uuid
from datetime import datetime
from django.shortcuts import render, redirect, get_object_or_404
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_http_methods
from django.contrib.auth import login, authenticate, logout
from django.contrib.auth.decorators import login_required
from django.contrib.auth.models import User
from django.contrib import messages
from django.db.models import Q, Sum, Count
from django.utils import timezone

from .models import Patient, Consultation, Invoice, Appointment, ChatMessage
from .nlp_engine import nlp_engine
from .chatbot import chatbot


# ============ Authentication Views ============

def login_view(request):
    if request.user.is_authenticated:
        return redirect('dashboard')

    if request.method == 'POST':
        username = request.POST.get('username')
        password = request.POST.get('password')
        user = authenticate(request, username=username, password=password)
        if user is not None:
            login(request, user)
            return redirect('dashboard')
        else:
            messages.error(request, 'Invalid username or password')

    return render(request, 'core/login.html')


def register_view(request):
    if request.user.is_authenticated:
        return redirect('dashboard')

    if request.method == 'POST':
        username = request.POST.get('username')
        email = request.POST.get('email')
        password = request.POST.get('password')
        password2 = request.POST.get('password2')
        first_name = request.POST.get('first_name', '')
        last_name = request.POST.get('last_name', '')

        if password != password2:
            messages.error(request, 'Passwords do not match')
        elif User.objects.filter(username=username).exists():
            messages.error(request, 'Username already exists')
        else:
            user = User.objects.create_user(
                username=username,
                email=email,
                password=password,
                first_name=first_name,
                last_name=last_name,
            )
            login(request, user)
            return redirect('dashboard')

    return render(request, 'core/register.html')


def logout_view(request):
    logout(request)
    return redirect('login')


# ============ Page Views ============

@login_required
def dashboard_view(request):
    """Main dashboard with overview statistics"""
    total_patients = Patient.objects.count()
    total_consultations = Consultation.objects.count()
    today_consultations = Consultation.objects.filter(date__date=timezone.now().date()).count()
    pending_invoices = Invoice.objects.filter(status='pending').count()
    today_appointments = Appointment.objects.filter(date=timezone.now().date()).count()

    recent_consultations = Consultation.objects.select_related('patient')[:5]
    upcoming_appointments = Appointment.objects.filter(
        date__gte=timezone.now().date(),
        status__in=['scheduled', 'confirmed']
    )[:5]

    # Revenue stats
    total_revenue = Invoice.objects.filter(status='paid').aggregate(
        total=Sum('consultation_fee') + Sum('medication_charges') + Sum('lab_charges') + Sum('procedure_charges')
    )['total'] or 0

    context = {
        'total_patients': total_patients,
        'total_consultations': total_consultations,
        'today_consultations': today_consultations,
        'pending_invoices': pending_invoices,
        'today_appointments': today_appointments,
        'recent_consultations': recent_consultations,
        'upcoming_appointments': upcoming_appointments,
        'total_revenue': total_revenue,
    }
    return render(request, 'core/dashboard.html', context)


@login_required
def patients_view(request):
    """Patient list and management"""
    search = request.GET.get('search', '')
    if search:
        patients = Patient.objects.filter(
            Q(first_name__icontains=search) |
            Q(last_name__icontains=search) |
            Q(patient_id__icontains=search) |
            Q(phone__icontains=search)
        )
    else:
        patients = Patient.objects.all()

    return render(request, 'core/patients.html', {'patients': patients, 'search': search})


@login_required
def patient_detail_view(request, pk):
    """Single patient detail view"""
    patient = get_object_or_404(Patient, pk=pk)
    consultations = patient.consultations.all()
    invoices = patient.invoices.all()
    appointments = patient.appointments.all()

    context = {
        'patient': patient,
        'consultations': consultations,
        'invoices': invoices,
        'appointments': appointments,
    }
    return render(request, 'core/patient_detail.html', context)


@login_required
def consultation_view(request):
    """New consultation / recording page"""
    patients = Patient.objects.all()
    return render(request, 'core/consultation.html', {'patients': patients})


@login_required
def consultation_detail_view(request, pk):
    """View consultation details"""
    consultation = get_object_or_404(Consultation, pk=pk)
    return render(request, 'core/consultation_detail.html', {'consultation': consultation})


@login_required
def billing_view(request):
    """Billing and invoices page"""
    invoices = Invoice.objects.select_related('patient', 'consultation').all()
    return render(request, 'core/billing.html', {'invoices': invoices})


@login_required
def chatbot_view(request):
    """AI Chatbot page"""
    return render(request, 'core/chatbot.html')


@login_required
def appointments_view(request):
    """Appointments page"""
    appointments = Appointment.objects.all()
    return render(request, 'core/appointments.html', {'appointments': appointments})


@login_required
def reports_view(request):
    """Reports page"""
    consultations = Consultation.objects.select_related('patient').all()
    return render(request, 'core/reports.html', {'consultations': consultations})


# ============ API Endpoints ============

@csrf_exempt
@require_http_methods(["POST"])
def api_add_patient(request):
    """API to add a new patient"""
    try:
        data = json.loads(request.body)
        patient = Patient.objects.create(
            first_name=data.get('first_name', ''),
            last_name=data.get('last_name', ''),
            date_of_birth=data.get('date_of_birth'),
            gender=data.get('gender', 'M'),
            blood_group=data.get('blood_group', ''),
            phone=data.get('phone', ''),
            email=data.get('email', ''),
            address=data.get('address', ''),
            emergency_contact=data.get('emergency_contact', ''),
            allergies=data.get('allergies', ''),
            chronic_conditions=data.get('chronic_conditions', ''),
            created_by=request.user if request.user.is_authenticated else None,
        )
        return JsonResponse({
            'status': 'success',
            'patient_id': patient.patient_id,
            'id': patient.id,
            'message': f'Patient {patient.full_name} added successfully'
        })
    except Exception as e:
        return JsonResponse({'status': 'error', 'message': str(e)}, status=400)


@csrf_exempt
@require_http_methods(["POST"])
def api_process_transcript(request):
    """API to process consultation transcript with NLP"""
    try:
        data = json.loads(request.body)
        transcript = data.get('transcript', '')
        patient_id = data.get('patient_id')

        if not transcript:
            return JsonResponse({'status': 'error', 'message': 'No transcript provided'}, status=400)

        # Process with NLP engine
        nlp_result = nlp_engine.process_transcript(transcript)

        # Get patient
        patient = None
        if patient_id:
            try:
                patient = Patient.objects.get(id=patient_id)
            except Patient.DoesNotExist:
                pass

        # Create consultation record
        consultation = Consultation.objects.create(
            patient=patient,
            doctor=request.user if request.user.is_authenticated else None,
            raw_transcript=transcript,
            chief_complaint=nlp_result.get('chief_complaint', ''),
            symptoms=', '.join(nlp_result.get('symptoms', [])),
            diagnosis=', '.join(nlp_result.get('diagnosis', [])),
            medications=', '.join(nlp_result.get('medications', [])),
            allergies_noted=', '.join(nlp_result.get('allergies', [])),
            vitals=json.dumps(nlp_result.get('vitals', {})),
            consultation_summary=nlp_result.get('summary', ''),
            status='completed',
        )

        # Update patient allergies if new ones found
        if patient and nlp_result.get('allergies'):
            existing = set(patient.allergies.split(', ')) if patient.allergies else set()
            new_allergies = existing | set(nlp_result.get('allergies', []))
            patient.allergies = ', '.join(filter(None, new_allergies))
            patient.save(update_fields=['allergies'])

        return JsonResponse({
            'status': 'success',
            'consultation_id': consultation.consultation_id,
            'id': consultation.id,
            'nlp_result': {
                'symptoms': nlp_result.get('symptoms', []),
                'medications': nlp_result.get('medications', []),
                'allergies': nlp_result.get('allergies', []),
                'diagnosis': nlp_result.get('diagnosis', []),
                'vitals': nlp_result.get('vitals', {}),
                'chief_complaint': nlp_result.get('chief_complaint', ''),
                'summary': nlp_result.get('summary', ''),
                'age': nlp_result.get('age'),
            }
        })
    except Exception as e:
        return JsonResponse({'status': 'error', 'message': str(e)}, status=400)


@csrf_exempt
@require_http_methods(["POST"])
def api_save_consultation(request):
    """API to update/save consultation data"""
    try:
        data = json.loads(request.body)
        consultation_id = data.get('consultation_id')

        consultation = Consultation.objects.get(id=consultation_id)
        consultation.chief_complaint = data.get('chief_complaint', consultation.chief_complaint)
        consultation.symptoms = data.get('symptoms', consultation.symptoms)
        consultation.diagnosis = data.get('diagnosis', consultation.diagnosis)
        consultation.medications = data.get('medications', consultation.medications)
        consultation.allergies_noted = data.get('allergies_noted', consultation.allergies_noted)
        consultation.doctor_notes = data.get('doctor_notes', consultation.doctor_notes)
        consultation.consultation_summary = data.get('consultation_summary', consultation.consultation_summary)
        consultation.status = data.get('status', consultation.status)

        if data.get('follow_up_date'):
            consultation.follow_up_date = data.get('follow_up_date')

        consultation.save()

        return JsonResponse({'status': 'success', 'message': 'Consultation updated'})
    except Consultation.DoesNotExist:
        return JsonResponse({'status': 'error', 'message': 'Consultation not found'}, status=404)
    except Exception as e:
        return JsonResponse({'status': 'error', 'message': str(e)}, status=400)


@csrf_exempt
@require_http_methods(["POST"])
def api_create_invoice(request):
    """API to create an invoice for a consultation"""
    try:
        data = json.loads(request.body)
        consultation_id = data.get('consultation_id')

        consultation = Consultation.objects.get(id=consultation_id)

        # Check if invoice already exists
        if hasattr(consultation, 'invoice'):
            return JsonResponse({
                'status': 'error',
                'message': 'Invoice already exists for this consultation'
            }, status=400)

        invoice = Invoice.objects.create(
            consultation=consultation,
            patient=consultation.patient,
            consultation_fee=data.get('consultation_fee', 500.00),
            medication_charges=data.get('medication_charges', 0.00),
            lab_charges=data.get('lab_charges', 0.00),
            procedure_charges=data.get('procedure_charges', 0.00),
            discount=data.get('discount', 0.00),
            tax_rate=data.get('tax_rate', 18.00),
            payment_method=data.get('payment_method', 'cash'),
            notes=data.get('notes', ''),
        )

        return JsonResponse({
            'status': 'success',
            'invoice_id': invoice.invoice_id,
            'id': invoice.id,
            'subtotal': float(invoice.subtotal),
            'tax_amount': float(invoice.tax_amount),
            'total_amount': float(invoice.total_amount),
            'message': 'Invoice created successfully',
        })
    except Consultation.DoesNotExist:
        return JsonResponse({'status': 'error', 'message': 'Consultation not found'}, status=404)
    except Exception as e:
        return JsonResponse({'status': 'error', 'message': str(e)}, status=400)


@csrf_exempt
@require_http_methods(["POST"])
def api_update_invoice(request):
    """API to update invoice status"""
    try:
        data = json.loads(request.body)
        invoice_id = data.get('invoice_id')

        invoice = Invoice.objects.get(id=invoice_id)
        invoice.status = data.get('status', invoice.status)
        invoice.payment_method = data.get('payment_method', invoice.payment_method)

        if data.get('status') == 'paid':
            invoice.payment_date = timezone.now()

        invoice.save()

        return JsonResponse({'status': 'success', 'message': 'Invoice updated'})
    except Invoice.DoesNotExist:
        return JsonResponse({'status': 'error', 'message': 'Invoice not found'}, status=404)
    except Exception as e:
        return JsonResponse({'status': 'error', 'message': str(e)}, status=400)


@csrf_exempt
@require_http_methods(["POST"])
def api_chatbot(request):
    """API endpoint for AI chatbot"""
    try:
        data = json.loads(request.body)
        user_message = data.get('message', '')
        session_id = data.get('session_id', str(uuid.uuid4()))

        if not user_message:
            return JsonResponse({'status': 'error', 'message': 'No message provided'}, status=400)

        # Save user message
        ChatMessage.objects.create(
            session_id=session_id,
            role='user',
            message=user_message,
        )

        # Get bot response
        bot_response = chatbot.get_response(user_message, session_id)

        # Save bot response
        ChatMessage.objects.create(
            session_id=session_id,
            role='bot',
            message=bot_response,
        )

        # If appointment was completed, save to database
        state = chatbot.conversation_state.get(session_id, {})
        appointment_data = state.get('appointment_data', {})
        if all(k in appointment_data for k in ['name', 'phone', 'date', 'time', 'reason']):
            try:
                # Parse date and time for database
                date_str = appointment_data['date']
                time_str = appointment_data['time']

                date_obj = datetime.strptime(date_str, '%d/%m/%Y').date()
                time_obj = datetime.strptime(time_str, '%H:%M').time()

                Appointment.objects.create(
                    patient_name=appointment_data['name'],
                    patient_phone=appointment_data['phone'],
                    date=date_obj,
                    time=time_obj,
                    reason=appointment_data['reason'],
                    doctor=request.user if request.user.is_authenticated else None,
                    status='scheduled',
                )
                # Reset appointment data
                state['appointment_data'] = {}
            except Exception:
                pass

        return JsonResponse({
            'status': 'success',
            'response': bot_response,
            'session_id': session_id,
        })
    except Exception as e:
        return JsonResponse({'status': 'error', 'message': str(e)}, status=400)


@csrf_exempt
@require_http_methods(["POST"])
def api_book_appointment(request):
    """API to book an appointment directly"""
    try:
        data = json.loads(request.body)

        appointment = Appointment.objects.create(
            patient_name=data.get('patient_name', ''),
            patient_phone=data.get('patient_phone', ''),
            date=data.get('date'),
            time=data.get('time'),
            reason=data.get('reason', ''),
            doctor=request.user if request.user.is_authenticated else None,
            status='scheduled',
        )

        if data.get('patient_id'):
            try:
                patient = Patient.objects.get(id=data['patient_id'])
                appointment.patient = patient
                appointment.patient_name = patient.full_name
                appointment.save()
            except Patient.DoesNotExist:
                pass

        return JsonResponse({
            'status': 'success',
            'appointment_id': appointment.appointment_id,
            'message': 'Appointment booked successfully',
        })
    except Exception as e:
        return JsonResponse({'status': 'error', 'message': str(e)}, status=400)


@csrf_exempt
@require_http_methods(["GET"])
def api_get_stats(request):
    """API to get dashboard statistics"""
    try:
        stats = {
            'total_patients': Patient.objects.count(),
            'total_consultations': Consultation.objects.count(),
            'today_consultations': Consultation.objects.filter(date__date=timezone.now().date()).count(),
            'pending_invoices': Invoice.objects.filter(status='pending').count(),
            'today_appointments': Appointment.objects.filter(date=timezone.now().date()).count(),
            'total_appointments': Appointment.objects.count(),
        }
        return JsonResponse({'status': 'success', 'stats': stats})
    except Exception as e:
        return JsonResponse({'status': 'error', 'message': str(e)}, status=400)
