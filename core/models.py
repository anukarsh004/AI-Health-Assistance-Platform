from django.db import models
from django.contrib.auth.models import User
from django.utils import timezone
import uuid


class Patient(models.Model):
    """Patient record model"""
    GENDER_CHOICES = [
        ('M', 'Male'),
        ('F', 'Female'),
        ('O', 'Other'),
    ]
    BLOOD_GROUP_CHOICES = [
        ('A+', 'A+'), ('A-', 'A-'),
        ('B+', 'B+'), ('B-', 'B-'),
        ('AB+', 'AB+'), ('AB-', 'AB-'),
        ('O+', 'O+'), ('O-', 'O-'),
    ]

    patient_id = models.CharField(max_length=20, unique=True, editable=False)
    first_name = models.CharField(max_length=100)
    last_name = models.CharField(max_length=100)
    date_of_birth = models.DateField()
    gender = models.CharField(max_length=1, choices=GENDER_CHOICES)
    blood_group = models.CharField(max_length=3, choices=BLOOD_GROUP_CHOICES, blank=True)
    phone = models.CharField(max_length=15)
    email = models.EmailField(blank=True)
    address = models.TextField(blank=True)
    emergency_contact = models.CharField(max_length=15, blank=True)
    allergies = models.TextField(blank=True, help_text="Known allergies")
    chronic_conditions = models.TextField(blank=True, help_text="Pre-existing conditions")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    created_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, related_name='patients')

    def save(self, *args, **kwargs):
        if not self.patient_id:
            self.patient_id = f"PT-{uuid.uuid4().hex[:8].upper()}"
        super().save(*args, **kwargs)

    @property
    def full_name(self):
        return f"{self.first_name} {self.last_name}"

    @property
    def age(self):
        today = timezone.now().date()
        return today.year - self.date_of_birth.year - (
            (today.month, today.day) < (self.date_of_birth.month, self.date_of_birth.day)
        )

    def __str__(self):
        return f"{self.patient_id} - {self.full_name}"

    class Meta:
        ordering = ['-created_at']


class Consultation(models.Model):
    """Medical consultation / visit record"""
    STATUS_CHOICES = [
        ('in_progress', 'In Progress'),
        ('completed', 'Completed'),
        ('follow_up', 'Follow-up Required'),
    ]

    consultation_id = models.CharField(max_length=20, unique=True, editable=False)
    patient = models.ForeignKey(Patient, on_delete=models.CASCADE, related_name='consultations')
    doctor = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, related_name='consultations')
    date = models.DateTimeField(default=timezone.now)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='in_progress')

    # Raw transcript from speech-to-text
    raw_transcript = models.TextField(blank=True, help_text="Raw speech-to-text transcript")

    # NLP-extracted fields
    chief_complaint = models.TextField(blank=True)
    symptoms = models.TextField(blank=True, help_text="Extracted symptoms (comma-separated)")
    diagnosis = models.TextField(blank=True)
    medications = models.TextField(blank=True, help_text="Prescribed medications")
    allergies_noted = models.TextField(blank=True)
    vitals = models.TextField(blank=True, help_text="Patient vitals recorded")

    # Summaries
    consultation_summary = models.TextField(blank=True)
    doctor_notes = models.TextField(blank=True)
    follow_up_date = models.DateField(null=True, blank=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def save(self, *args, **kwargs):
        if not self.consultation_id:
            self.consultation_id = f"CON-{uuid.uuid4().hex[:8].upper()}"
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.consultation_id} - {self.patient.full_name}"

    class Meta:
        ordering = ['-date']


class Invoice(models.Model):
    """Billing invoice model"""
    STATUS_CHOICES = [
        ('pending', 'Pending'),
        ('paid', 'Paid'),
        ('cancelled', 'Cancelled'),
    ]
    PAYMENT_CHOICES = [
        ('cash', 'Cash'),
        ('card', 'Card'),
        ('upi', 'UPI'),
        ('insurance', 'Insurance'),
    ]

    invoice_id = models.CharField(max_length=20, unique=True, editable=False)
    consultation = models.OneToOneField(Consultation, on_delete=models.CASCADE, related_name='invoice')
    patient = models.ForeignKey(Patient, on_delete=models.CASCADE, related_name='invoices')

    consultation_fee = models.DecimalField(max_digits=10, decimal_places=2, default=500.00)
    medication_charges = models.DecimalField(max_digits=10, decimal_places=2, default=0.00)
    lab_charges = models.DecimalField(max_digits=10, decimal_places=2, default=0.00)
    procedure_charges = models.DecimalField(max_digits=10, decimal_places=2, default=0.00)
    discount = models.DecimalField(max_digits=10, decimal_places=2, default=0.00)
    tax_rate = models.DecimalField(max_digits=5, decimal_places=2, default=18.00)

    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='pending')
    payment_method = models.CharField(max_length=20, choices=PAYMENT_CHOICES, default='cash')
    payment_date = models.DateTimeField(null=True, blank=True)
    notes = models.TextField(blank=True)

    created_at = models.DateTimeField(auto_now_add=True)

    def save(self, *args, **kwargs):
        if not self.invoice_id:
            self.invoice_id = f"INV-{uuid.uuid4().hex[:8].upper()}"
        super().save(*args, **kwargs)

    @property
    def subtotal(self):
        return self.consultation_fee + self.medication_charges + self.lab_charges + self.procedure_charges

    @property
    def tax_amount(self):
        return (self.subtotal - self.discount) * (self.tax_rate / 100)

    @property
    def total_amount(self):
        return self.subtotal - self.discount + self.tax_amount

    def __str__(self):
        return f"{self.invoice_id} - ₹{self.total_amount}"

    class Meta:
        ordering = ['-created_at']


class Appointment(models.Model):
    """Appointment scheduling model"""
    STATUS_CHOICES = [
        ('scheduled', 'Scheduled'),
        ('confirmed', 'Confirmed'),
        ('completed', 'Completed'),
        ('cancelled', 'Cancelled'),
    ]

    appointment_id = models.CharField(max_length=20, unique=True, editable=False)
    patient = models.ForeignKey(Patient, on_delete=models.CASCADE, related_name='appointments', null=True, blank=True)
    patient_name = models.CharField(max_length=200, blank=True)
    patient_phone = models.CharField(max_length=15, blank=True)
    doctor = models.ForeignKey(User, on_delete=models.SET_NULL, null=True)
    date = models.DateField()
    time = models.TimeField()
    reason = models.TextField(blank=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='scheduled')
    notes = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def save(self, *args, **kwargs):
        if not self.appointment_id:
            self.appointment_id = f"APT-{uuid.uuid4().hex[:8].upper()}"
        super().save(*args, **kwargs)

    def __str__(self):
        name = self.patient.full_name if self.patient else self.patient_name
        return f"{self.appointment_id} - {name} on {self.date}"

    class Meta:
        ordering = ['date', 'time']


class ChatMessage(models.Model):
    """AI chatbot conversation history"""
    ROLE_CHOICES = [
        ('user', 'User'),
        ('bot', 'Bot'),
    ]

    session_id = models.CharField(max_length=50)
    role = models.CharField(max_length=5, choices=ROLE_CHOICES)
    message = models.TextField()
    timestamp = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['timestamp']

    def __str__(self):
        return f"{self.role}: {self.message[:50]}"
