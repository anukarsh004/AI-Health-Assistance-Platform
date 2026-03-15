from django.urls import path
from . import views

urlpatterns = [
    # Page views
    path('', views.dashboard_view, name='dashboard'),
    path('login/', views.login_view, name='login'),
    path('register/', views.register_view, name='register'),
    path('logout/', views.logout_view, name='logout'),
    path('patients/', views.patients_view, name='patients'),
    path('patients/<int:pk>/', views.patient_detail_view, name='patient_detail'),
    path('consultation/', views.consultation_view, name='consultation'),
    path('consultation/<int:pk>/', views.consultation_detail_view, name='consultation_detail'),
    path('billing/', views.billing_view, name='billing'),
    path('chatbot/', views.chatbot_view, name='chatbot'),
    path('appointments/', views.appointments_view, name='appointments'),
    path('reports/', views.reports_view, name='reports'),

    # API endpoints
    path('api/patients/add/', views.api_add_patient, name='api_add_patient'),
    path('api/transcript/process/', views.api_process_transcript, name='api_process_transcript'),
    path('api/consultation/save/', views.api_save_consultation, name='api_save_consultation'),
    path('api/invoice/create/', views.api_create_invoice, name='api_create_invoice'),
    path('api/invoice/update/', views.api_update_invoice, name='api_update_invoice'),
    path('api/chatbot/', views.api_chatbot, name='api_chatbot'),
    path('api/appointment/book/', views.api_book_appointment, name='api_book_appointment'),
    path('api/stats/', views.api_get_stats, name='api_stats'),
]
