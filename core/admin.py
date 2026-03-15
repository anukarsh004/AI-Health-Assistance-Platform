from django.contrib import admin
from .models import Patient, Consultation, Invoice, Appointment, ChatMessage


@admin.register(Patient)
class PatientAdmin(admin.ModelAdmin):
    list_display = ('patient_id', 'first_name', 'last_name', 'phone', 'gender', 'created_at')
    search_fields = ('first_name', 'last_name', 'patient_id', 'phone')
    list_filter = ('gender', 'blood_group')


@admin.register(Consultation)
class ConsultationAdmin(admin.ModelAdmin):
    list_display = ('consultation_id', 'patient', 'doctor', 'status', 'date')
    search_fields = ('consultation_id', 'patient__first_name', 'patient__last_name')
    list_filter = ('status',)


@admin.register(Invoice)
class InvoiceAdmin(admin.ModelAdmin):
    list_display = ('invoice_id', 'patient', 'status', 'payment_method', 'created_at')
    search_fields = ('invoice_id', 'patient__first_name')
    list_filter = ('status', 'payment_method')


@admin.register(Appointment)
class AppointmentAdmin(admin.ModelAdmin):
    list_display = ('appointment_id', 'patient_name', 'date', 'time', 'status')
    search_fields = ('appointment_id', 'patient_name')
    list_filter = ('status', 'date')


@admin.register(ChatMessage)
class ChatMessageAdmin(admin.ModelAdmin):
    list_display = ('session_id', 'role', 'timestamp')
    list_filter = ('role',)
