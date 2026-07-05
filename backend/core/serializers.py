from rest_framework import serializers
from django.contrib.auth.models import User
from .models import StudentProfile, CompanyDrive, Application, Ticket, Notification, AIKnowledge, WeeklyReport

class UserSerializer(serializers.ModelSerializer):
    role = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = ['id', 'username', 'email', 'first_name', 'last_name', 'role']

    def get_role(self, obj):
        if obj.is_superuser or obj.is_staff:
            return 'officer'
        return 'student'


class StudentProfileSerializer(serializers.ModelSerializer):
    user = UserSerializer(read_only=True)
    username = serializers.CharField(source='user.username', read_only=True)
    email = serializers.CharField(source='user.email', read_only=True)

    class Meta:
        model = StudentProfile
        fields = [
            'id', 'user', 'username', 'email', 'cgpa', 'branch', 
            'technical_skills', 'aptitude_score', 'mock_interview_score', 
            'resume_text', 'is_first_login', 'target_role', 'readiness_score'
        ]


class CompanyDriveSerializer(serializers.ModelSerializer):
    class Meta:
        model = CompanyDrive
        fields = '__all__'


class ApplicationSerializer(serializers.ModelSerializer):
    drive_details = CompanyDriveSerializer(source='drive', read_only=True)
    student_name = serializers.CharField(source='student.user.username', read_only=True)
    student_branch = serializers.CharField(source='student.branch', read_only=True)
    student_cgpa = serializers.FloatField(source='student.cgpa', read_only=True)

    class Meta:
        model = Application
        fields = [
            'id', 'student', 'student_name', 'student_branch', 'student_cgpa',
            'drive', 'drive_details', 'status', 'applied_at'
        ]


class TicketSerializer(serializers.ModelSerializer):
    student_name = serializers.CharField(source='student.user.username', read_only=True)

    class Meta:
        model = Ticket
        fields = ['id', 'student', 'student_name', 'question', 'answer', 'status', 'created_at', 'answered_at']


class NotificationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Notification
        fields = ['id', 'user', 'category', 'message', 'is_read', 'created_at']


class AIKnowledgeSerializer(serializers.ModelSerializer):
    class Meta:
        model = AIKnowledge
        fields = '__all__'


class WeeklyReportSerializer(serializers.ModelSerializer):
    class Meta:
        model = WeeklyReport
        fields = '__all__'
