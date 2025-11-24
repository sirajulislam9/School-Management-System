const axios = require('axios');

// Test if the publish endpoint exists
async function testPublishEndpoint() {
  try {
    console.log('Testing publish endpoint...');

    // Try to access the publish endpoint (will fail auth but should not be 404)
    const response = await axios.put('http://localhost:5000/api/courses/test-id/publish', {
      isPublished: true
    }, {
      headers: {
        'Authorization': 'Bearer invalid-token-for-testing'
      }
    });

  } catch (error) {
    if (error.response?.status === 401) {
      console.log('✅ Publish endpoint exists (got 401 auth error as expected)');
    } else if (error.response?.status === 404) {
      console.log('❌ Publish endpoint not found (404 error)');
    } else {
      console.log('ℹ️  Got unexpected response:', error.response?.status, error.response?.statusText);
    }
  }
}

testPublishEndpoint();