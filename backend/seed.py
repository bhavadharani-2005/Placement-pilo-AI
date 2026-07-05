import os
import django
from datetime import datetime, timedelta
from django.utils import timezone

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'placement_pilot.settings')
django.setup()

from django.contrib.auth.models import User
from core.models import StudentProfile, CompanyDrive, Application, Ticket, Notification, AIKnowledge, WeeklyReport

def run_seeder():
    print("Seeding database...")
    
    # 1. Create Placement Officer (Superuser)
    if not User.objects.filter(username="admin").exists():
        admin_user = User.objects.create_superuser("admin", "admin@college.edu", "adminpassword")
        print("Created Placement Officer admin user (password: adminpassword)")
    else:
        admin_user = User.objects.get(username="admin")
        print("Placement Officer admin user already exists.")

    # 2. Create Student Account: student
    if not User.objects.filter(username="student").exists():
        student_user = User.objects.create_user("student", "student@college.edu", "studentpassword")
        profile = StudentProfile.objects.create(
            user=student_user,
            cgpa=8.2,
            branch="Computer Science",
            technical_skills="Java, SQL, Python, Git",
            aptitude_score=78,
            mock_interview_score=80,
            resume_text="""JOHN DOE - CS STUDENT
Email: johndoe@college.edu | Tel: 123-456-7890
EDUCATION:
BS in Computer Science, State University, CGPA: 8.2/10.0
TECHNICAL SKILLS:
Languages: Java, Python, SQL, Javascript
Tools: Git, Visual Studio Code, Docker
PROJECTS:
E-commerce Backend Service: Designed a RESTful API using Java and Spring Boot. Integrated PostgreSQL and optimized query speeds by 30%.
Aptitude Practice Portal: Built a simple Python script for students to practice MCQ questions with tracking stats.""",
            is_first_login=True,
            target_role="Software Engineer",
            readiness_score=72
        )
        print("Created Student 'student' user (password: studentpassword)")
    else:
        profile = StudentProfile.objects.get(user__username="student")

    # 3. Create Student Account: alice
    if not User.objects.filter(username="alice").exists():
        alice_user = User.objects.create_user("alice", "alice@college.edu", "studentpassword")
        profile_alice = StudentProfile.objects.create(
            user=alice_user,
            cgpa=9.1,
            branch="Information Technology",
            technical_skills="JavaScript, React, Node.js, Express, HTML, CSS, SQL, Git",
            aptitude_score=88,
            mock_interview_score=85,
            resume_text="""ALICE SMITH - WEB DEVELOPER
Email: alice@college.edu | Github: github.com/alice
EDUCATION:
B.Tech in Information Technology, State University, CGPA: 9.1/10.0
TECHNICAL SKILLS:
Frontend: ReactJS, Redux, HTML5, CSS3, JavaScript
Backend: Node.js, Express, SQL, MongoDB
PROJECTS:
Portfolio Website: Designed and deployed a portfolio website using ReactJS.
Placement Management System: Developed a full-stack dashboard using React, Express and Node.js for tracking placement statuses.""",
            is_first_login=False,
            target_role="Full Stack Developer",
            readiness_score=89
        )
        print("Created Student 'alice' user (password: studentpassword)")
    else:
        profile_alice = StudentProfile.objects.get(user__username="alice")

    # 4. Create Company Drives
    now = timezone.now()
    drives_data = [
        {
            "company_name": "Zoho",
            "min_cgpa": 7.5,
            "eligible_branches": "Computer Science, Information Technology",
            "required_skills": "Java, SQL",
            "salary_package": 8.5,
            "job_description": "We are seeking Software Developers who are passionate about coding, databases, and algorithms. Core responsibilities include designing backend logic, optimizing query speed, and writing neat clean Java code.",
            "registration_deadline": now + timedelta(days=2),
            "interview_schedule": "Round 1: Written Aptitude & Coding\nRound 2: Technical Interview Face-to-Face\nRound 3: HR Round"
        },
        {
            "company_name": "Infosys",
            "min_cgpa": 6.0,
            "eligible_branches": "Computer Science, Information Technology, Electronics",
            "required_skills": "Python, HTML",
            "salary_package": 4.5,
            "job_description": "Systems Associate position for handling application deployment, systems engineering, and custom scripting in Python. Training will be provided upon onboarding.",
            "registration_deadline": now + timedelta(days=5),
            "interview_schedule": "Round 1: Online Assessment (Aptitude + Verbal)\nRound 2: Technical Interview\nRound 3: HR Interview"
        },
        {
            "company_name": "TCS",
            "min_cgpa": 6.0,
            "eligible_branches": "Computer Science, Information Technology, MCA",
            "required_skills": "C++, SQL, Java",
            "salary_package": 3.6,
            "job_description": "Ninja and Digital placement drive for software engineers, operations managers, and systems administration.",
            "registration_deadline": now + timedelta(days=10),
            "interview_schedule": "Round 1: TCS NQT Exam\nRound 2: Technical Face-to-Face\nRound 3: HR Round"
        },
        {
            "company_name": "Accenture",
            "min_cgpa": 6.5,
            "eligible_branches": "Computer Science, Information Technology, Electronics",
            "required_skills": "Java, JavaScript, Git",
            "salary_package": 6.5,
            "job_description": "Packaged App Development Associate. You will work on designing modules, configuring standard enterprise packages, and collaborating in team environments.",
            "registration_deadline": now + timedelta(days=1),
            "interview_schedule": "Round 1: Cognitive & Technical Assessment\nRound 2: Coding Round\nRound 3: Communication Assessment\nRound 4: Technical & HR Interview"
        }
    ]

    for d in drives_data:
        drive, created = CompanyDrive.objects.get_or_create(
            company_name=d["company_name"],
            defaults={
                "min_cgpa": d["min_cgpa"],
                "eligible_branches": d["eligible_branches"],
                "required_skills": d["required_skills"],
                "salary_package": d["salary_package"],
                "job_description": d["job_description"],
                "registration_deadline": d["registration_deadline"],
                "interview_schedule": d["interview_schedule"],
                "active": True
            }
        )
        if created:
            print(f"Created Placement Drive for {drive.company_name}")

    # 5. Create Applications
    zoho_drive = CompanyDrive.objects.get(company_name="Zoho")
    accenture_drive = CompanyDrive.objects.get(company_name="Accenture")
    
    # Alice applies to Zoho (eligible and matches)
    Application.objects.get_or_create(
        student=profile_alice,
        drive=zoho_drive,
        defaults={"status": "Interview Scheduled"}
    )
    # Alice applies to Accenture
    Application.objects.get_or_create(
        student=profile_alice,
        drive=accenture_drive,
        defaults={"status": "Selected"}
    )
    # John Doe applies to Zoho
    Application.objects.get_or_create(
        student=profile,
        drive=zoho_drive,
        defaults={"status": "Applied"}
    )

    print("Created mock Applications")

    # 6. Create AI Knowledge base FAQs
    faqs = [
        ("Am I eligible for TCS?", "TCS requires a minimum CGPA of 6.0 (or 60%) in graduation, with no active backlogs. All branches like CS, IT, and MCA are eligible. Ensure you register on the NextStep portal."),
        ("What is the package offered by Infosys?", "Infosys offers a salary package of 4.5 LPA for the Systems Associate role, and up to 6.2 - 9.5 LPA for Specialist Programmer roles via HackWithInfy or InfyTQ."),
        ("How should I prepare for Accenture interviews?", "Accenture recruitment has 4 sections: 1. Cognitive (English, critical thinking) & Technical (MS Office, networking, pseudocode); 2. Coding Assessment (2 coding challenges); 3. Communication Round (speaking & listening assessment); 4. Technical/HR Interview where they review your resume and project experience."),
        ("What are the upcoming placement drives?", "You can check the upcoming drives directly on your dashboard. Currently, drives for Zoho (8.5 LPA), Infosys (4.5 LPA), TCS (3.6 LPA), and Accenture (6.5 LPA) are active. Check their deadlines to apply!"),
        ("Which companies match my skills?", "Go to the 'Recommendations' tab on your dashboard. The system analyzes your skills, CGPA, and branch to calculate a matching percentage for each company drive. For example, if you know Java/SQL, Zoho is a strong match!")
    ]

    for question, answer in faqs:
        AIKnowledge.objects.get_or_create(
            question=question,
            defaults={"answer": answer}
        )
    print("Seeded AI Knowledge Base FAQs")

    # 7. Create Mock Tickets
    Ticket.objects.get_or_create(
        student=profile,
        question="Can I apply for Zoho if I have a backlog in semester 3 that is cleared?",
        defaults={
            "status": "Answered",
            "answer": "Yes, Zoho permits students with cleared backlogs. As long as you have no *active* backlogs at the time of recruitment, you are eligible to register.",
            "answered_at": timezone.now() - timedelta(days=2)
        }
    )

    Ticket.objects.get_or_create(
        student=profile,
        question="Do we need to dress in formals for the online cognitive assessment of Accenture?",
        defaults={
            "status": "Pending",
        }
    )
    print("Seeded mock tickets")

    # 8. Create Weekly Reports for Alice & John Doe for history graphing
    for i in range(4):
        date_offset = timezone.now().date() - timedelta(weeks=i)
        
        # Report for John Doe (student)
        WeeklyReport.objects.get_or_create(
            student=profile,
            date=date_offset,
            defaults={
                "readiness_score": 50 + (i * 7),
                "tests_completed": i,
                "questions_asked": i + 1,
                "mock_interview_score": 60 + (i * 6),
                "skill_growth": "Java" if i == 0 else "SQL, Java"
            }
        )

        # Report for Alice
        WeeklyReport.objects.get_or_create(
            student=profile_alice,
            date=date_offset,
            defaults={
                "readiness_score": 75 + (i * 4),
                "tests_completed": i + 1,
                "questions_asked": i,
                "mock_interview_score": 70 + (i * 5),
                "skill_growth": "React, Git" if i == 0 else "React, Node.js, SQL"
            }
        )
    print("Seeded Weekly Reports trends")

    # 9. Create Notifications
    Notification.objects.create(
        user=student_user,
        category="Drive",
        message="Zoho registration deadline is approaching in 2 days. Register now!"
    )
    Notification.objects.create(
        user=student_user,
        category="Learning",
        message="AI Suggestion: Practice Array and String questions to prep for Accenture's coding assessment."
    )
    Notification.objects.create(
        user=student_user,
        category="Motivation",
        message="Consistency beats talent. Complete one coding problem today!"
    )
    print("Seeded notifications")
    print("Database seeding completed successfully!")

if __name__ == "__main__":
    run_seeder()
