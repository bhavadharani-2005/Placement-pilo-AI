from django.contrib.auth.models import User
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase
from core.models import StudentProfile, CompanyDrive

class AuthenticationTests(APITestCase):

    def setUp(self):
        # Create student user
        self.student_user = User.objects.create_user(
            username="teststudent", 
            email="student@test.com", 
            password="password123"
        )
        self.student_profile = StudentProfile.objects.create(
            user=self.student_user,
            cgpa=8.0,
            branch="Computer Science"
        )
        
        # Create admin user
        self.admin_user = User.objects.create_superuser(
            username="testadmin", 
            email="admin@test.com", 
            password="adminpassword"
        )

    def test_login_student(self):
        url = reverse('auth_login')
        data = {'username': 'teststudent', 'password': 'password123'}
        response = self.client.post(url, data, format='json')
        
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn('token', response.data)
        self.assertEqual(response.data['role'], 'student')
        self.assertEqual(response.data['is_first_login'], True)

    def test_login_invalid_credentials(self):
        url = reverse('auth_login')
        data = {'username': 'teststudent', 'password': 'wrongpassword'}
        response = self.client.post(url, data, format='json')
        
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertNotIn('token', response.data)

    def test_student_dashboard_requires_auth(self):
        url = reverse('student_dashboard')
        response = self.client.get(url)
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_student_dashboard_authenticated(self):
        # Obtain token
        login_url = reverse('auth_login')
        login_data = {'username': 'teststudent', 'password': 'password123'}
        login_res = self.client.post(login_url, login_data, format='json')
        token = login_res.data['token']

        # Add credentials to client
        self.client.credentials(HTTP_AUTHORIZATION='Token ' + token)
        
        url = reverse('student_dashboard')
        response = self.client.get(url)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn('profile', response.data)
        self.assertIn('upcoming_drives', response.data)
        self.assertIn('applications', response.data)
