import os
import json
import random
from datetime import datetime
from django.shortcuts import get_object_or_404
from django.contrib.auth.models import User
from django.contrib.auth import authenticate
from django.utils import timezone
from django.db.models import Count, Q
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status, permissions
from rest_framework.authtoken.models import Token

from .models import (
    StudentProfile, CompanyDrive, Application, Ticket, 
    Notification, AIKnowledge, WeeklyReport
)
from .serializers import (
    UserSerializer, StudentProfileSerializer, CompanyDriveSerializer, 
    ApplicationSerializer, TicketSerializer, NotificationSerializer, 
    WeeklyReportSerializer
)

# Configure Gemini API
import google.generativeai as genai
from dotenv import load_dotenv

load_dotenv()
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")
if GEMINI_API_KEY:
    genai.configure(api_key=GEMINI_API_KEY)

# Helper: Calculate placement readiness score
def calculate_readiness(profile):
    score = 0
    # 1. CGPA (Max 30 points: CGPA of 10.0 = 30 points)
    cgpa_score = min(30, (profile.cgpa / 10.0) * 30)
    score += cgpa_score

    # 2. Technical Skills (Max 30 points: 5+ skills = 30 points)
    skills = [s.strip() for s in profile.technical_skills.split(",") if s.strip()]
    skills_score = min(30, len(skills) * 6)
    score += skills_score

    # 3. Aptitude Score (Max 15 points: 100% = 15 points)
    aptitude_score = (profile.aptitude_score / 100.0) * 15
    score += aptitude_score

    # 4. Mock Interview Score (Max 15 points: 100% = 15 points)
    interview_score = (profile.mock_interview_score / 100.0) * 15
    score += interview_score

    # 5. Resume (Max 10 points: if uploaded resume text has content = 10 points)
    resume_score = 10 if len(profile.resume_text.strip()) > 50 else 0
    score += resume_score

    return int(score)


class LoginView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        username = request.data.get('username')
        password = request.data.get('password')
        user = authenticate(username=username, password=password)
        
        if not user:
            return Response({'error': 'Invalid credentials'}, status=status.HTTP_400_BAD_REQUEST)
        
        token, _ = Token.objects.get_or_create(user=user)
        role = 'officer' if (user.is_superuser or user.is_staff) else 'student'
        
        response_data = {
            'token': token.key,
            'role': role,
            'user': UserSerializer(user).data
        }

        if role == 'student':
            profile, _ = StudentProfile.objects.get_or_create(user=user, defaults={'branch': 'Computer Science'})
            response_data['student_profile'] = StudentProfileSerializer(profile).data
            response_data['is_first_login'] = profile.is_first_login

        return Response(response_data)


class ChangePasswordView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        user = request.user
        new_password = request.data.get('new_password')
        if not new_password or len(new_password) < 6:
            return Response({'error': 'Password must be at least 6 characters.'}, status=status.HTTP_400_BAD_REQUEST)
        
        user.set_password(new_password)
        user.save()

        # Update StudentProfile first login flag if student
        if hasattr(user, 'student_profile'):
            profile = user.student_profile
            profile.is_first_login = False
            profile.save()

        return Response({'message': 'Password updated successfully.'})


class CreateStudentView(APIView):
    permission_classes = [permissions.IsAdminUser]

    def post(self, request):
        username = request.data.get('username')
        email = request.data.get('email')
        password = request.data.get('password')
        branch = request.data.get('branch', 'Computer Science')
        cgpa = float(request.data.get('cgpa', 0.0))
        skills = request.data.get('skills', '')

        if not username or not password:
            return Response({'error': 'Username and password are required.'}, status=status.HTTP_400_BAD_REQUEST)

        if User.objects.filter(username=username).exists():
            return Response({'error': 'Username already exists.'}, status=status.HTTP_400_BAD_REQUEST)

        user = User.objects.create_user(username=username, email=email, password=password)
        profile = StudentProfile.objects.create(
            user=user, 
            branch=branch, 
            cgpa=cgpa, 
            technical_skills=skills,
            is_first_login=True
        )
        profile.readiness_score = calculate_readiness(profile)
        profile.save()

        # Seed notification
        Notification.objects.create(
            user=user,
            category='System',
            message="Welcome to PlacementPilot AI! Please change your password on first login."
        )

        # Seed initial weekly report
        WeeklyReport.objects.create(
            student=profile,
            readiness_score=profile.readiness_score,
            tests_completed=0,
            questions_asked=0,
            mock_interview_score=0
        )

        return Response({
            'message': 'Student account created successfully',
            'username': username,
            'password': password
        })


class ResetStudentPasswordView(APIView):
    permission_classes = [permissions.IsAdminUser]

    def post(self, request):
        student_id = request.data.get('student_id')
        new_password = request.data.get('new_password')
        
        student = get_object_or_404(StudentProfile, id=student_id)
        user = student.user
        
        if not new_password or len(new_password) < 6:
            return Response({'error': 'Password must be at least 6 characters.'}, status=status.HTTP_400_BAD_REQUEST)
        
        user.set_password(new_password)
        user.save()
        
        student.is_first_login = True
        student.save()

        return Response({'message': f"Password for {user.username} has been reset."})


# Student Profile details & Update
class StudentProfileView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        if not hasattr(request.user, 'student_profile'):
            return Response({'error': 'User is not a student'}, status=status.HTTP_400_BAD_REQUEST)
        profile = request.user.student_profile
        return Response(StudentProfileSerializer(profile).data)

    def put(self, request):
        if not hasattr(request.user, 'student_profile'):
            return Response({'error': 'User is not a student'}, status=status.HTTP_400_BAD_REQUEST)
        profile = request.user.student_profile
        
        profile.cgpa = float(request.data.get('cgpa', profile.cgpa))
        profile.branch = request.data.get('branch', profile.branch)
        profile.technical_skills = request.data.get('technical_skills', profile.technical_skills)
        profile.target_role = request.data.get('target_role', profile.target_role)
        
        # Calculate new readiness score
        profile.readiness_score = calculate_readiness(profile)
        profile.save()

        # Update weekly report if not exists for today or update it
        today = datetime.now().date()
        report, _ = WeeklyReport.objects.get_or_create(student=profile, date=today)
        report.readiness_score = profile.readiness_score
        report.save()

        return Response(StudentProfileSerializer(profile).data)


# Student Dashboard Summary
class StudentDashboardView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        if not hasattr(request.user, 'student_profile'):
            return Response({'error': 'User is not a student'}, status=status.HTTP_400_BAD_REQUEST)
        
        profile = request.user.student_profile
        
        # Upcoming Drives (not expired, active)
        drives = CompanyDrive.objects.filter(active=True, registration_deadline__gte=timezone.now()).order_by('registration_deadline')[:5]
        drives_serialized = CompanyDriveSerializer(drives, many=True).data

        # Applied drives
        applications = Application.objects.filter(student=profile)
        apps_serialized = ApplicationSerializer(applications, many=True).data

        # Escalated tickets
        tickets = Ticket.objects.filter(student=profile).order_by('-created_at')[:5]
        tickets_serialized = TicketSerializer(tickets, many=True).data

        # Notifications
        notifications = Notification.objects.filter(user=request.user, is_read=False).order_by('-created_at')[:10]
        notifications_serialized = NotificationSerializer(notifications, many=True).data

        # Weekly reports (history trends)
        reports = WeeklyReport.objects.filter(student=profile).order_by('date')[:8]
        reports_serialized = WeeklyReportSerializer(reports, many=True).data

        return Response({
            'profile': StudentProfileSerializer(profile).data,
            'upcoming_drives': drives_serialized,
            'applications': apps_serialized,
            'tickets': tickets_serialized,
            'notifications': notifications_serialized,
            'weekly_reports': reports_serialized
        })


# Company Drive List/Detail & Creation
class CompanyDriveListCreateView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        drives = CompanyDrive.objects.filter(active=True).order_by('-created_at')
        return Response(CompanyDriveSerializer(drives, many=True).data)

    def post(self, request):
        if not (request.user.is_superuser or request.user.is_staff):
            return Response({'error': 'Only officers can create drives'}, status=status.HTTP_403_FORBIDDEN)
        
        serializer = CompanyDriveSerializer(data=request.data)
        if serializer.is_valid():
            drive = serializer.save()
            
            # Notify all matching students
            students = StudentProfile.objects.all()
            for student in students:
                # Basic check: CGPA and branch match
                branches = [b.strip().lower() for b in drive.eligible_branches.split(",") if b.strip()]
                is_eligible_branch = (not branches) or (student.branch.lower() in branches)
                is_eligible_cgpa = student.cgpa >= drive.min_cgpa

                if is_eligible_branch and is_eligible_cgpa:
                    Notification.objects.create(
                        user=student.user,
                        category='Drive',
                        message=f"New Drive: {drive.company_name} is visiting! Min CGPA: {drive.min_cgpa}. Apply before {drive.registration_deadline.strftime('%d-%b %I:%M %p')}"
                    )
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class CompanyDriveDetailView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get_object(self, pk):
        return get_object_or_404(CompanyDrive, pk=pk)

    def get(self, request, pk):
        drive = self.get_object(pk)
        return Response(CompanyDriveSerializer(drive).data)

    def put(self, request, pk):
        if not (request.user.is_superuser or request.user.is_staff):
            return Response({'error': 'Only officers can edit drives'}, status=status.HTTP_403_FORBIDDEN)
        drive = self.get_object(pk)
        serializer = CompanyDriveSerializer(drive, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    def delete(self, request, pk):
        if not (request.user.is_superuser or request.user.is_staff):
            return Response({'error': 'Only officers can disable drives'}, status=status.HTTP_43_FORBIDDEN)
        drive = self.get_object(pk)
        drive.active = False
        drive.save()
        return Response({'message': 'Drive deactivated successfully.'})


# Job applications
class ApplicationListCreateView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        if request.user.is_superuser or request.user.is_staff:
            applications = Application.objects.all().order_by('-applied_at')
        else:
            profile = request.user.student_profile
            applications = Application.objects.filter(student=profile).order_by('-applied_at')
        return Response(ApplicationSerializer(applications, many=True).data)

    def post(self, request):
        if not hasattr(request.user, 'student_profile'):
            return Response({'error': 'Only students can apply'}, status=status.HTTP_400_BAD_REQUEST)
        
        profile = request.user.student_profile
        drive_id = request.data.get('drive')
        drive = get_object_or_404(CompanyDrive, id=drive_id)

        # Eligibility check
        branches = [b.strip().lower() for b in drive.eligible_branches.split(",") if b.strip()]
        is_eligible_branch = (not branches) or (profile.branch.lower() in branches)
        is_eligible_cgpa = profile.cgpa >= drive.min_cgpa

        if not (is_eligible_branch and is_eligible_cgpa):
            return Response({'error': 'You do not meet the eligibility criteria for this drive.'}, status=status.HTTP_400_BAD_REQUEST)

        # Check deadline
        if timezone.now() > drive.registration_deadline:
            return Response({'error': 'Registration deadline has passed.'}, status=status.HTTP_400_BAD_REQUEST)

        application, created = Application.objects.get_or_create(student=profile, drive=drive)
        if not created:
            return Response({'error': 'You have already applied for this company.'}, status=status.HTTP_400_BAD_REQUEST)

        # Update weekly report metrics
        today = datetime.now().date()
        report, _ = WeeklyReport.objects.get_or_create(student=profile, date=today)
        report.tests_completed += 1 # apply drive count/test
        report.save()

        return Response(ApplicationSerializer(application).data, status=status.HTTP_201_CREATED)


class ApplicationDetailView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def put(self, request, pk):
        if not (request.user.is_superuser or request.user.is_staff):
            return Response({'error': 'Only officers can update application statuses'}, status=status.HTTP_403_FORBIDDEN)
        
        application = get_object_or_404(Application, pk=pk)
        old_status = application.status
        new_status = request.data.get('status')
        
        if new_status not in [choice[0] for choice in Application.STATUS_CHOICES]:
            return Response({'error': 'Invalid status choice'}, status=status.HTTP_400_BAD_REQUEST)

        application.status = new_status
        application.save()

        if old_status != new_status:
            Notification.objects.create(
                user=application.student.user,
                category='Drive',
                message=f"Application status for {application.drive.company_name} updated to: {new_status}."
            )

        return Response(ApplicationSerializer(application).data)


# Notification Center
class NotificationListView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        notifications = Notification.objects.filter(user=request.user).order_by('-created_at')
        return Response(NotificationSerializer(notifications, many=True).data)

    def post(self, request):
        # Mark all as read
        Notification.objects.filter(user=request.user, is_read=False).update(is_read=True)
        return Response({'message': 'All notifications marked as read.'})


# Smart Ticket Escalation
class TicketListCreateView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        if request.user.is_superuser or request.user.is_staff:
            tickets = Ticket.objects.all().order_by('-created_at')
        else:
            profile = request.user.student_profile
            tickets = Ticket.objects.filter(student=profile).order_by('-created_at')
        return Response(TicketSerializer(tickets, many=True).data)

    def post(self, request):
        if not hasattr(request.user, 'student_profile'):
            return Response({'error': 'Only students can create tickets'}, status=status.HTTP_400_BAD_REQUEST)
        
        profile = request.user.student_profile
        question = request.data.get('question')
        
        if not question:
            return Response({'error': 'Question field is required.'}, status=status.HTTP_400_BAD_REQUEST)

        ticket = Ticket.objects.create(student=profile, question=question, status='Pending')
        
        # Update weekly report metrics
        today = datetime.now().date()
        report, _ = WeeklyReport.objects.get_or_create(student=profile, date=today)
        report.questions_asked += 1
        report.save()

        return Response(TicketSerializer(ticket).data, status=status.HTTP_201_CREATED)


class TicketAnswerView(APIView):
    permission_classes = [permissions.IsAdminUser]

    def put(self, request, pk):
        ticket = get_object_or_404(Ticket, pk=pk)
        answer = request.data.get('answer')
        
        if not answer:
            return Response({'error': 'Answer is required.'}, status=status.HTTP_400_BAD_REQUEST)

        ticket.answer = answer
        ticket.status = 'Answered'
        ticket.answered_at = timezone.now()
        ticket.save()

        # Update AI Knowledge base
        AIKnowledge.objects.get_or_create(
            question=ticket.question,
            defaults={'answer': answer}
        )

        # Notify student
        Notification.objects.create(
            user=ticket.student.user,
            category='System',
            message=f"Your ticket #{ticket.id} about '{ticket.question[:30]}...' has been answered."
        )

        return Response(TicketSerializer(ticket).data)


# AI Placement Assistant Chatbot
class AIChatView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        question = request.data.get('question', '').strip()
        if not question:
            return Response({'error': 'Question is required.'}, status=status.HTTP_400_BAD_REQUEST)

        # 1. Search Local Knowledge base
        kb_matches = AIKnowledge.objects.all()
        # Simplistic word overlap check
        matched_kb = None
        best_overlap = 0
        q_words = set(question.lower().split())
        for kb in kb_matches:
            kb_words = set(kb.question.lower().split())
            overlap = len(q_words.intersection(kb_words))
            if overlap > best_overlap and overlap >= min(3, len(kb_words)):
                best_overlap = overlap
                matched_kb = kb

        if matched_kb:
            return Response({
                'answer': matched_kb.answer,
                'source': 'Knowledge Base',
                'escalated': False
            })

        # 2. Query Gemini API (if available)
        if GEMINI_API_KEY:
            try:
                model = genai.GenerativeModel("gemini-2.5-flash")
                prompt = (
                    f"You are PlacementPilot AI, an intelligent college placement assistant. "
                    f"Answer this student's query clearly and concisely. "
                    f"If the query is college-specific (e.g. asking about specific deadlines, eligibility details, "
                    f"or processes for a specific company visiting *our* campus) and the query cannot be resolved "
                    f"by general knowledge, output 'UNRESOLVED: <explain why>'. Otherwise, answer professionally.\n\n"
                    f"Question: {question}"
                )
                response = model.generate_content(prompt)
                ans_text = response.text.strip()

                if ans_text.startswith("UNRESOLVED:"):
                    # Auto escalate
                    if hasattr(request.user, 'student_profile'):
                        profile = request.user.student_profile
                        ticket = Ticket.objects.create(student=profile, question=question, status='Pending')
                        
                        # Notify
                        Notification.objects.create(
                            user=request.user,
                            category='System',
                            message=f"I couldn't resolve details for: '{question[:30]}...'. Created Ticket #{ticket.id}."
                        )

                        return Response({
                            'answer': "I'm not fully sure about that college-specific detail. I have automatically escalated this to the Placement Officer. A ticket has been created and you'll be notified immediately when they respond!",
                            'source': 'AI Escalated',
                            'escalated': True,
                            'ticket_id': ticket.id
                        })
                
                return Response({
                    'answer': ans_text,
                    'source': 'Gemini AI',
                    'escalated': False
                })
            except Exception as e:
                # Fallback to standard mock or escalate
                pass

        # 3. Fallback / Mock Offline answers
        lower_q = question.lower()
        mock_answer = None

        if "accenture" in lower_q:
            mock_answer = "Accenture interviews consist of: 1) Cognitive & Technical Assessment (Aptitude + Pseudocode + Networking + MS Office), 2) Coding Round (2 problems), 3) Communication Assessment (Speech/Listening), 4) Technical + HR Interview. Focus on basic coding, OOPs, DBMS, and soft skills."
        elif "tcs" in lower_q:
            mock_answer = "TCS generally recruits through TCS NQT. Rounds: 1) Foundation Section (Aptitude, Verbal, Logical), 2) Advanced Section (Coding + Advanced Quantitative), 3) Technical, Managerial, and HR Interviews. Min eligibility is 60% (6.0 CGPA) throughout 10th, 12th, and UG."
        elif "resume tips" in lower_q:
            mock_answer = "Resume tips: Keep it to 1 page, use a standard layout (e.g. LaTeX/ATS friendly), quantify your achievements (e.g., 'Optimized query speeds by 40%'), list core technical skills first, and proofread for grammatical errors."
        elif "aptitude preparation" in lower_q:
            mock_answer = "Aptitude topics to focus on: Quantitative (Time & Work, Profit & Loss, Percentages), Logical Reasoning (Seating arrangements, Blood relations, Syllogisms), and Verbal ability. Focus on daily practice on platforms like GeeksforGeeks or IndiaBIX."

        if mock_answer:
            return Response({
                'answer': mock_answer,
                'source': 'Predefined FAQ',
                'escalated': False
            })

        # Auto escalate general questions we don't know
        if hasattr(request.user, 'student_profile'):
            profile = request.user.student_profile
            ticket = Ticket.objects.create(student=profile, question=question, status='Pending')
            Notification.objects.create(
                user=request.user,
                category='System',
                message=f"Query escalated to coordinator: '{question[:30]}...' (Ticket #{ticket.id})"
            )
            return Response({
                'answer': "That question requires specific campus coordinator input. I have logged Ticket #" + str(ticket.id) + " for the Placement Officer. They will provide details shortly!",
                'source': 'AI Auto-Escalated',
                'escalated': True,
                'ticket_id': ticket.id
            })

        return Response({
            'answer': "I'm sorry, I don't know the answer to that. As you are not logged in as a student, I couldn't auto-escalate it. Please contact the coordinator.",
            'source': 'AI Offline',
            'escalated': False
        })


# AI Resume Analyzer
class AIResumeAnalyzerView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        if not hasattr(request.user, 'student_profile'):
            return Response({'error': 'Only students can analyze resumes'}, status=status.HTTP_400_BAD_REQUEST)
        
        profile = request.user.student_profile
        resume_text = request.data.get('resume_text', '').strip()

        if not resume_text:
            return Response({'error': 'Resume text is required.'}, status=status.HTTP_400_BAD_REQUEST)

        # Save to student profile
        profile.resume_text = resume_text
        profile.readiness_score = calculate_readiness(profile)
        profile.save()

        # Call Gemini if available
        if GEMINI_API_KEY:
            try:
                model = genai.GenerativeModel("gemini-2.5-flash")
                prompt = (
                    f"You are an expert ATS Resume Analyzer. Analyze the following resume text. "
                    f"Evaluate details and return a raw JSON object with keys: "
                    f"'ats_score' (integer 0-100), 'grammar_score' (integer 0-100), "
                    f"'identified_skills' (list of strings), 'project_quality_score' (integer 0-100), "
                    f"'suggestions' (list of improvement recommendations).\n\n"
                    f"Resume Text:\n{resume_text}"
                )
                response = model.generate_content(prompt)
                
                # Extract JSON string from response
                ans = response.text.strip()
                if "```json" in ans:
                    ans = ans.split("```json")[1].split("```")[0].strip()
                elif "```" in ans:
                    ans = ans.split("```")[1].split("```")[0].strip()
                
                analysis_data = json.loads(ans)
                return Response(analysis_data)
            except Exception as e:
                # Fallback to offline analysis if API fails
                pass

        # Offline / Mock Analysis
        # Count words, check keywords
        words = resume_text.lower()
        skills = []
        possible_skills = ["java", "python", "javascript", "react", "node", "sql", "html", "css", "mongodb", "git", "django"]
        for s in possible_skills:
            if s in words:
                skills.append(s.title())

        # Simple score logic
        grammar = 90 if len(resume_text) > 200 else 60
        ats = min(95, 40 + len(skills) * 8)
        project_score = 80 if "project" in words or "application" in words else 50
        
        suggestions = []
        if len(skills) < 4:
            suggestions.append("Add more technical skills such as modern frameworks (React, Node) and databases (SQL).")
        if "project" not in words:
            suggestions.append("Include at least 2 detailed technical projects with technologies used and quantified results.")
        if "http" not in words and "github" not in words:
            suggestions.append("Provide active links to your GitHub profile and deployed projects.")
        if len(resume_text) < 300:
            suggestions.append("Expand on project descriptions using the STAR methodology (Situation, Task, Action, Result).")
        if not suggestions:
            suggestions.append("Resume looks strong. Ensure formatting is single-column to optimize for ATS scanners.")

        analysis_data = {
            'ats_score': ats,
            'grammar_score': grammar,
            'identified_skills': skills if skills else ["General Skills"],
            'project_quality_score': project_score,
            'suggestions': suggestions
        }

        return Response(analysis_data)


# AI Interview Simulator
class AIInterviewSimulatorView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        action = request.data.get('action') # 'start' or 'submit'
        
        if action == 'start':
            itype = request.data.get('type', 'Technical') # HR, Technical, Managerial
            role = request.data.get('role', 'Software Engineer')
            
            if GEMINI_API_KEY:
                try:
                    model = genai.GenerativeModel("gemini-2.5-flash")
                    prompt = (
                        f"Generate exactly 5 interview questions for a student applying for a {role} position. "
                        f"The interview type is: {itype}. "
                        f"Provide the questions as a JSON array of strings. Do not write any other explanation text."
                    )
                    response = model.generate_content(prompt)
                    ans = response.text.strip()
                    if "```json" in ans:
                        ans = ans.split("```json")[1].split("```")[0].strip()
                    elif "```" in ans:
                        ans = ans.split("```")[1].split("```")[0].strip()
                    
                    questions = json.loads(ans)
                    return Response({'questions': questions})
                except Exception as e:
                    pass

            # Mock Questions
            mock_questions = {
                'Technical': [
                    "Explain the difference between process and thread. When would you use which?",
                    "What is normalization in databases? Explain 3NF with an example.",
                    "How does garbage collection work in languages like Java or Python?",
                    "Explain what is REST API and what are the standard HTTP methods.",
                    "How would you optimize a database query that is running very slowly?"
                ],
                'HR': [
                    "Tell me about yourself and your background.",
                    "Why do you want to join our organization specifically?",
                    "Describe a situation where you had a conflict in a group project and how you resolved it.",
                    "What are your greatest strengths and weaknesses?",
                    "Where do you see yourself in five years?"
                ],
                'Managerial': [
                    "Tell me about a challenging technical project you worked on and your leadership role in it.",
                    "If you are given a project with a very tight deadline and incomplete specifications, how would you proceed?",
                    "How do you keep yourself updated with modern technologies and tools?",
                    "Describe a time you failed in a project. What did you learn?",
                    "How do you prioritize tasks when you are assigned multiple items concurrently?"
                ]
            }
            questions = mock_questions.get(itype, mock_questions['Technical'])
            return Response({'questions': questions})

        elif action == 'submit':
            question = request.data.get('question')
            answer = request.data.get('answer', '').strip()
            itype = request.data.get('type', 'Technical')
            role = request.data.get('role', 'Software Engineer')

            if not question or not answer:
                return Response({'error': 'Question and answer are required.'}, status=status.HTTP_400_BAD_REQUEST)

            if GEMINI_API_KEY:
                try:
                    model = genai.GenerativeModel("gemini-2.5-flash")
                    prompt = (
                        f"Evaluate this mock interview response. Role: {role}, Type: {itype}.\n"
                        f"Question: {question}\n"
                        f"Student Answer: {answer}\n\n"
                        f"Return a raw JSON object with keys: "
                        f"'confidence_score' (0-100), 'communication_score' (0-100), "
                        f"'technical_score' (0-100), 'feedback' (brief comment), "
                        f"'suggestions' (improvement bullet points)."
                    )
                    response = model.generate_content(prompt)
                    ans = response.text.strip()
                    if "```json" in ans:
                        ans = ans.split("```json")[1].split("```")[0].strip()
                    elif "```" in ans:
                        ans = ans.split("```")[1].split("```")[0].strip()
                    
                    evaluation = json.loads(ans)
                    
                    # Log to student profile
                    if hasattr(request.user, 'student_profile'):
                        profile = request.user.student_profile
                        # Average score
                        avg = int((evaluation['confidence_score'] + evaluation['communication_score'] + evaluation['technical_score']) / 3)
                        profile.mock_interview_score = avg
                        profile.readiness_score = calculate_readiness(profile)
                        profile.save()

                        # Update today's weekly report
                        today = datetime.now().date()
                        report, _ = WeeklyReport.objects.get_or_create(student=profile, date=today)
                        report.mock_interview_score = avg
                        report.readiness_score = profile.readiness_score
                        report.save()

                    return Response(evaluation)
                except Exception as e:
                    pass

            # Mock Evaluation
            word_count = len(answer.split())
            technical = 80 if word_count > 30 else 50
            communication = 85 if word_count > 20 else 60
            confidence = 80 if word_count > 25 else 55

            feedback = "The answer covers the key points, but could be structured better using examples."
            suggestions = [
                "Structure your answer using the STAR format (Situation, Task, Action, Result).",
                "Mention specific technologies and direct experiences to sound more confident.",
                "Elaborate more. A response of 30-50 words is ideal for quick explanations."
            ]

            evaluation = {
                'confidence_score': confidence,
                'communication_score': communication,
                'technical_score': technical,
                'feedback': feedback,
                'suggestions': suggestions
            }

            if hasattr(request.user, 'student_profile'):
                profile = request.user.student_profile
                avg = int((confidence + communication + technical) / 3)
                profile.mock_interview_score = avg
                profile.readiness_score = calculate_readiness(profile)
                profile.save()

                today = datetime.now().date()
                report, _ = WeeklyReport.objects.get_or_create(student=profile, date=today)
                report.mock_interview_score = avg
                report.readiness_score = profile.readiness_score
                report.save()

            return Response(evaluation)

        return Response({'error': 'Invalid action'}, status=status.HTTP_400_BAD_REQUEST)


# Recommendations Engine & Skill Gap Analyzer
class AIRecommendationView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        if not hasattr(request.user, 'student_profile'):
            return Response({'error': 'Only students get recommendations'}, status=status.HTTP_400_BAD_REQUEST)

        profile = request.user.student_profile
        drives = CompanyDrive.objects.filter(active=True)
        recommendations = []

        student_skills = [s.strip().lower() for s in profile.technical_skills.split(",") if s.strip()]

        for drive in drives:
            # Match scoring
            # 1. CGPA (30 points)
            if profile.cgpa >= drive.min_cgpa:
                cgpa_score = 30
            else:
                cgpa_score = (profile.cgpa / drive.min_cgpa) * 30 if drive.min_cgpa > 0 else 30

            # 2. Branch eligibility (20 points)
            branches = [b.strip().lower() for b in drive.eligible_branches.split(",") if b.strip()]
            branch_score = 20 if (not branches or profile.branch.lower() in branches) else 0

            # 3. Skills match (50 points)
            req_skills = [s.strip().lower() for s in drive.required_skills.split(",") if s.strip()]
            if not req_skills:
                skills_score = 50
            else:
                matched_skills = set(student_skills).intersection(set(req_skills))
                skills_score = (len(matched_skills) / len(req_skills)) * 50

            match_pct = int(cgpa_score + branch_score + skills_score)
            
            recommendations.append({
                'drive_id': drive.id,
                'company_name': drive.company_name,
                'salary_package': drive.salary_package,
                'min_cgpa': drive.min_cgpa,
                'required_skills': drive.required_skills,
                'match_percentage': min(100, match_pct),
                'is_eligible': (profile.cgpa >= drive.min_cgpa) and (not branches or profile.branch.lower() in branches)
            })

        # Sort recommendations by match percentage
        recommendations = sorted(recommendations, key=lambda x: x['match_percentage'], reverse=True)

        # Skill Gap Analysis
        target_role = profile.target_role
        role_skills_map = {
            'Software Engineer': ['java', 'python', 'sql', 'data structures', 'algorithms', 'git'],
            'Full Stack Developer': ['javascript', 'react', 'node.js', 'express', 'sql', 'mongodb', 'git', 'rest apis'],
            'Data Analyst': ['python', 'sql', 'excel', 'tableau', 'statistics', 'pandas'],
            'AI Engineer': ['python', 'machine learning', 'deep learning', 'pytorch', 'tensorflow', 'sql']
        }

        role_skills = role_skills_map.get(target_role, role_skills_map['Software Engineer'])
        missing_skills = []
        for rs in role_skills:
            if rs not in student_skills:
                missing_skills.append(rs.title())

        # Recommendations
        learning_recs = []
        for ms in missing_skills:
            lower_ms = ms.lower()
            if 'react' in lower_ms:
                learning_recs.append("Complete 'React - The Complete Guide' course and build 2 single-page apps.")
            elif 'node' in lower_ms or 'express' in lower_ms:
                learning_recs.append("Read Node.js documentation and learn REST API creation with Express.")
            elif 'sql' in lower_ms:
                learning_recs.append("Practice writing JOINs and aggregates on LeetCode Database section.")
            elif 'python' in lower_ms:
                learning_recs.append("Learn Python syntax and practice OOPs coding questions.")
            elif 'structures' in lower_ms or 'algorithms' in lower_ms:
                learning_recs.append("Practice 5 Array and String questions daily on LeetCode/GeeksforGeeks.")
            else:
                learning_recs.append(f"Explore tutorial resources on {ms} to understand its core patterns.")

        # Seed learning notifications dynamically for daily recommendations
        if missing_skills and random.random() < 0.3:
            random_skill = random.choice(missing_skills)
            Notification.objects.get_or_create(
                user=request.user,
                category='Learning',
                message=f"Learning suggestion: Revise and practice {random_skill} concepts today!"
            )

        # Add motivational notification on request
        motivations = [
            "Consistency beats talent. Keep it up!",
            "Solve one coding problem today. It counts!",
            "Every mock interview improves your confidence.",
            "Small progress every day leads to massive placement results."
        ]
        if random.random() < 0.2:
            Notification.objects.create(
                user=request.user,
                category='Motivation',
                message=random.choice(motivations)
            )

        return Response({
            'recommendations': recommendations,
            'skill_gap': {
                'goal': target_role,
                'current_skills': [s.title() for s in student_skills],
                'missing_skills': missing_skills,
                'learning_recommendations': learning_recs if learning_recs else ["You have all the required skills for this target role!"]
            }
        })


# Officer Analytics View
class OfficerAnalyticsView(APIView):
    permission_classes = [permissions.IsAdminUser]

    def get(self, request):
        students_count = StudentProfile.objects.count()
        drives_count = CompanyDrive.objects.filter(active=True).count()
        
        # Placement Statistics
        placed_students = Application.objects.filter(status='Selected').values('student').distinct().count()
        placed_ratio = int((placed_students / students_count * 100)) if students_count > 0 else 0

        # Department wise selections
        dept_stats = {}
        selected_apps = Application.objects.filter(status='Selected')
        for app in selected_apps:
            branch = app.student.branch
            dept_stats[branch] = dept_stats.get(branch, 0) + 1

        # Company wise selections
        company_stats = {}
        for app in selected_apps:
            company = app.drive.company_name
            company_stats[company] = company_stats.get(company, 0) + 1

        # Pending tickets
        pending_tickets = Ticket.objects.filter(status='Pending').count()

        # Student readiness averages
        avg_readiness = StudentProfile.objects.all().aggregate(avg=models.Avg('readiness_score'))['avg'] or 0

        # Detailed students list for Admin management
        students = StudentProfile.objects.all()
        students_serialized = StudentProfileSerializer(students, many=True).data

        return Response({
            'total_students': students_count,
            'placed_students': placed_students,
            'placed_ratio': placed_ratio,
            'active_drives': drives_count,
            'pending_tickets': pending_tickets,
            'average_readiness': int(avg_readiness),
            'department_statistics': dept_stats,
            'company_statistics': company_stats,
            'students_list': students_serialized
        })
