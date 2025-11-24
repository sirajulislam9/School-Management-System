const axios = require('axios');

async function testCourseCreation() {
  try {
    console.log('Testing course creation...');
    
    // First, let's get a valid token and user info
    const loginResponse = await axios.post('http://localhost:5000/api/auth/login', {
      email: 'sarah.johnson@school.edu',
      password: 'password123'
    });
    
    const token = loginResponse.data.token;
    const user = loginResponse.data.user;
    
    console.log('Logged in as:', user.name, user.role);
    
    // Get available subjects and classes
    const subjectsResponse = await axios.get('http://localhost:5000/api/subjects', {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    
    const classesResponse = await axios.get('http://localhost:5000/api/classes', {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    
    console.log('Available subjects:', subjectsResponse.data);
    console.log('Available classes:', classesResponse.data);
    
    if (subjectsResponse.data.length === 0 || classesResponse.data.length === 0) {
      console.log('No subjects or classes available. This might be the issue.');
      return;
    }
    
    const subject = subjectsResponse.data[0];
    const classData = classesResponse.data[0];
    
    // Create a test course
    const courseData = {
      title: 'Test Course',
      description: 'This is a test course',
      subject: subject._id,
      class: classData._id,
      price: 100,
      difficulty: 'beginner',
      estimatedDuration: 10,
      tags: ['test'],
      prerequisites: []
    };
    
    console.log('Attempting to create course with data:', courseData);
    
    const response = await axios.post('http://localhost:5000/api/courses', courseData, {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });
    
    console.log('Course created successfully:', response.data);
    
  } catch (error) {
    console.error('Error details:');
    console.error('Status:', error.response?.status);
    console.error('Data:', error.response?.data);
    console.error('Message:', error.message);
  }
}

testCourseCreation();