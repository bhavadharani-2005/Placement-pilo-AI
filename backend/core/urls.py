from django.urls import path
from .views import (
    LoginView, ChangePasswordView, CreateStudentView, ResetStudentPasswordView,
    StudentProfileView, StudentDashboardView, CompanyDriveListCreateView,
    CompanyDriveDetailView, ApplicationListCreateView, ApplicationDetailView,
    NotificationListView, TicketListCreateView, TicketAnswerView,
    AIChatView, AIResumeAnalyzerView, AIInterviewSimulatorView,
    AIRecommendationView, OfficerAnalyticsView
)

urlpatterns = [
    path('auth/login/', LoginView.as_view(), name='auth_login'),
    path('auth/change-password/', ChangePasswordView.as_view(), name='auth_change_password'),
    path('auth/create-student/', CreateStudentView.as_view(), name='auth_create_student'),
    path('auth/reset-password/', ResetStudentPasswordView.as_view(), name='auth_reset_password'),
    
    path('student/profile/', StudentProfileView.as_view(), name='student_profile'),
    path('student/dashboard/', StudentDashboardView.as_view(), name='student_dashboard'),
    
    path('drives/', CompanyDriveListCreateView.as_view(), name='drives_list_create'),
    path('drives/<int:pk>/', CompanyDriveDetailView.as_view(), name='drive_detail'),
    
    path('applications/', ApplicationListCreateView.as_view(), name='applications_list_create'),
    path('applications/<int:pk>/', ApplicationDetailView.as_view(), name='application_detail'),
    
    path('notifications/', NotificationListView.as_view(), name='notifications'),
    
    path('tickets/', TicketListCreateView.as_view(), name='tickets_list_create'),
    path('tickets/<int:pk>/answer/', TicketAnswerView.as_view(), name='ticket_answer'),
    
    path('ai/chat/', AIChatView.as_view(), name='ai_chat'),
    path('ai/resume-analyzer/', AIResumeAnalyzerView.as_view(), name='ai_resume_analyzer'),
    path('ai/interview-simulator/', AIInterviewSimulatorView.as_view(), name='ai_interview_simulator'),
    path('ai/recommendations/', AIRecommendationView.as_view(), name='ai_recommendations'),
    
    path('admin/analytics/', OfficerAnalyticsView.as_view(), name='admin_analytics'),
]
