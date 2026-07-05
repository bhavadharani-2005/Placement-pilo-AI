from django.db import models
from django.contrib.auth.models import User

class StudentProfile(models.Model):
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='student_profile')
    cgpa = models.FloatField(default=0.0)
    branch = models.CharField(max_length=100)
    technical_skills = models.TextField(default="", help_text="Comma-separated skills")
    aptitude_score = models.IntegerField(default=0, help_text="Aptitude preparation score out of 100")
    mock_interview_score = models.IntegerField(default=0, help_text="Mock interview score out of 100")
    resume_text = models.TextField(default="", blank=True)
    is_first_login = models.BooleanField(default=True)
    target_role = models.CharField(max_length=100, default="Software Engineer")
    readiness_score = models.IntegerField(default=0)

    def __str__(self):
        return f"{self.user.username} - {self.branch}"


class CompanyDrive(models.Model):
    company_name = models.CharField(max_length=200)
    min_cgpa = models.FloatField(default=0.0)
    eligible_branches = models.TextField(default="", help_text="Comma-separated branches")
    required_skills = models.TextField(default="", help_text="Comma-separated required skills")
    salary_package = models.FloatField(default=0.0, help_text="Salary package in LPA")
    job_description = models.TextField(default="")
    registration_deadline = models.DateTimeField()
    interview_schedule = models.TextField(default="", help_text="Interview rounds schedule details")
    active = models.BooleanField(default=True, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.company_name} ({self.salary_package} LPA)"


class Application(models.Model):
    STATUS_CHOICES = [
        ('Applied', 'Applied'),
        ('Shortlisted', 'Shortlisted'),
        ('Interview Scheduled', 'Interview Scheduled'),
        ('Selected', 'Selected'),
        ('Rejected', 'Rejected')
    ]
    student = models.ForeignKey(StudentProfile, on_delete=models.CASCADE, related_name='applications')
    drive = models.ForeignKey(CompanyDrive, on_delete=models.CASCADE, related_name='applications')
    status = models.CharField(max_length=50, choices=STATUS_CHOICES, default='Applied', db_index=True)
    applied_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ('student', 'drive')

    def __str__(self):
        return f"{self.student.user.username} -> {self.drive.company_name} ({self.status})"


class Ticket(models.Model):
    STATUS_CHOICES = [
        ('Pending', 'Pending'),
        ('In Progress', 'In Progress'),
        ('Answered', 'Answered'),
        ('Closed', 'Closed')
    ]
    student = models.ForeignKey(StudentProfile, on_delete=models.CASCADE, related_name='tickets')
    question = models.TextField()
    answer = models.TextField(blank=True, null=True)
    status = models.CharField(max_length=50, choices=STATUS_CHOICES, default='Pending', db_index=True)
    created_at = models.DateTimeField(auto_now_add=True)
    answered_at = models.DateTimeField(blank=True, null=True)

    def __str__(self):
        return f"Ticket #{self.id} by {self.student.user.username} ({self.status})"


class Notification(models.Model):
    CATEGORY_CHOICES = [
        ('Drive', 'Drive'),
        ('Learning', 'Learning'),
        ('Motivation', 'Motivation'),
        ('System', 'System')
    ]
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='notifications')
    category = models.CharField(max_length=50, choices=CATEGORY_CHOICES, db_index=True)
    message = models.TextField()
    is_read = models.BooleanField(default=False, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"[{self.category}] {self.user.username}: {self.message[:30]}"


class AIKnowledge(models.Model):
    question = models.TextField(unique=True)
    answer = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"AIQA: {self.question[:40]}..."


class WeeklyReport(models.Model):
    student = models.ForeignKey(StudentProfile, on_delete=models.CASCADE, related_name='weekly_reports')
    readiness_score = models.IntegerField(default=0)
    tests_completed = models.IntegerField(default=0)
    questions_asked = models.IntegerField(default=0)
    mock_interview_score = models.IntegerField(default=0)
    skill_growth = models.TextField(default="", help_text="Comma-separated new skills or certifications")
    date = models.DateField(auto_now_add=True)

    def __str__(self):
        return f"Weekly Report for {self.student.user.username} on {self.date}"
