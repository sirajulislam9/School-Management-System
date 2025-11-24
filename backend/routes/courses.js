const express = require('express');
const { auth, requireRole } = require('../middleware/auth');
const Course = require('../models/Course');
const Enrollment = require('../models/Enrollment');
const User = require('../models/User');
const Subject = require('../models/Subject');
const Class = require('../models/Class');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const router = express.Router();

// Create uploads directory if it doesn't exist
const uploadsDir = path.join(__dirname, '../uploads');
const coursesDir = path.join(uploadsDir, 'courses');
const thumbnailsDir = path.join(coursesDir, 'thumbnails');
const videosDir = path.join(coursesDir, 'videos');
const resourcesDir = path.join(coursesDir, 'resources');

[uploadsDir, coursesDir, thumbnailsDir, videosDir, resourcesDir].forEach(dir => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
});

// Configure multer for different file types
const createStorage = (destination) => multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, destination);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'course-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const thumbnailUpload = multer({
  storage: createStorage(thumbnailsDir),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
  fileFilter: (req, file, cb) => {
    const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed for thumbnails'), false);
    }
  }
});

const videoUpload = multer({
  storage: createStorage(videosDir),
  limits: { fileSize: 100 * 1024 * 1024 }, // 100MB
  fileFilter: (req, file, cb) => {
    const allowedTypes = ['video/mp4', 'video/avi', 'video/mov', 'video/wmv'];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Only video files are allowed'), false);
    }
  }
});

const resourceUpload = multer({
  storage: createStorage(resourcesDir),
  limits: { fileSize: 50 * 1024 * 1024 }, // 50MB
  fileFilter: (req, file, cb) => {
    const allowedTypes = [
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'image/jpeg', 'image/png', 'image/svg+xml', 'image/gif',
      'video/mp4', 'audio/mpeg', 'audio/wav'
    ];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('File type not allowed'), false);
    }
  }
});

// Get all courses (public for students, filtered for teachers)
router.get('/', auth, async (req, res) => {
  try {
    const { subject, teacher, published, enrolled } = req.query;
    let query = {};

    if (req.user.role === 'Teacher') {
      // Teachers only see their own courses
      query.teacher = req.user.id;
    } else if (req.user.role === 'Student') {
      // Students see published courses
      query.isPublished = true;
      if (subject) query.subject = subject;
      if (teacher) query.teacher = teacher;
    }

    if (published !== undefined) {
      query.isPublished = published === 'true';
    }

    const courses = await Course.find(query)
      .populate('subject', 'name type')
      .populate('teacher', 'name')
      .populate('class', 'name level section')
      .sort({ createdAt: -1 });

    // If student requested enrolled courses, filter by enrollment
    if (req.user.role === 'Student' && enrolled === 'true') {
      const enrollments = await Enrollment.find({ student: req.user.id }).select('course');
      const enrolledCourseIds = enrollments.map(e => e.course.toString());
      const enrolledCourses = courses.filter(course => enrolledCourseIds.includes(course._id.toString()));
      return res.json(enrolledCourses);
    }

    res.json(courses);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get single course
router.get('/:id', auth, async (req, res) => {
  try {
    const course = await Course.findById(req.params.id)
      .populate('subject', 'name type')
      .populate('teacher', 'name')
      .populate('class', 'name level section');

    if (!course) {
      return res.status(404).json({ error: 'Course not found' });
    }

    // Check permissions
    if (req.user.role === 'Teacher' && course.teacher.toString() !== req.user.id) {
      return res.status(403).json({ error: 'Not authorized' });
    }

    if (req.user.role === 'Student' && !course.isPublished) {
      return res.status(403).json({ error: 'Course not available' });
    }

    res.json(course);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Create course (Teacher only)
router.post('/', auth, requireRole('Teacher'), thumbnailUpload.fields([
  { name: 'thumbnail', maxCount: 1 },
  { name: 'videoFiles', maxCount: 10 },
  { name: 'resourceFiles', maxCount: 20 }
]), async (req, res) => {
  try {
    const {
      title,
      description,
      subject,
      class: classId,
      price,
      videos,
      resources,
      quizzes,
      certificateTemplate,
      tags,
      difficulty,
      estimatedDuration,
      prerequisites
    } = req.body;

    // Validate that teacher teaches this subject
    const subjectDoc = await Subject.findById(subject);

    if (!subjectDoc) {
      return res.status(400).json({ error: 'Subject not found. Please select a valid subject.' });
    }

    // Check if the teacher is assigned to this subject
    // First check the subject.teachers array
    let isTeacherAssigned = subjectDoc.teachers.some(teacherId =>
      teacherId.toString() === req.user.id.toString()
    );

    // If not found in subject.teachers, also check Class.teacherAssignments
    if (!isTeacherAssigned) {
      const Class = require('../models/Class');
      const classDoc = await Class.findById(classId);
      if (classDoc) {
        isTeacherAssigned = classDoc.teacherAssignments?.some(ta =>
          String(ta.teacher) === String(req.user.id) && String(ta.subject) === String(subject)
        );
      }
    }

    if (!isTeacherAssigned) {
      return res.status(400).json({
        error: 'You can only create courses for subjects you teach. Please contact administrator to assign subjects.',
        details: `Subject: ${subjectDoc.name}, Teacher: ${req.user.id}`
      });
    }

    // Handle thumbnail
    let thumbnail = null;
    if (req.files.thumbnail && req.files.thumbnail[0]) {
      const thumbFile = req.files.thumbnail[0];
      thumbnail = {
        filename: thumbFile.filename,
        originalName: thumbFile.originalname,
        mimetype: thumbFile.mimetype,
        size: thumbFile.size,
        path: thumbFile.path
      };
    }

    // Parse JSON fields
    const parsedVideos = videos ? JSON.parse(videos) : [];
    const parsedResources = resources ? JSON.parse(resources) : [];
    const parsedQuizzes = quizzes ? JSON.parse(quizzes) : [];
    const parsedCertificateTemplate = certificateTemplate ? JSON.parse(certificateTemplate) : {};
    const parsedTags = tags ? JSON.parse(tags) : [];
    const parsedPrerequisites = prerequisites ? JSON.parse(prerequisites) : [];

    // Process videos - handle both file uploads and URLs
    const processedVideos = parsedVideos.map((video, index) => {
      const processedVideo = {
        title: video.title,
        description: video.description,
        sourceType: video.sourceType || 'file',
        duration: video.duration,
        order: video.order || index + 1
      };

      if (video.sourceType === 'url') {
        // For URL videos, just store the URL
        processedVideo.url = video.url;
      } else {
        // For file videos, find the corresponding uploaded file
        const videoFileIndices = req.body.videoFileIndices ? JSON.parse(req.body.videoFileIndices) : [];
        const fileIndex = videoFileIndices.indexOf(index.toString());
        if (fileIndex !== -1 && req.files.videoFiles && req.files.videoFiles[fileIndex]) {
          const videoFile = req.files.videoFiles[fileIndex];
          processedVideo.videoFile = {
            filename: videoFile.filename,
            originalName: videoFile.originalname,
            mimetype: videoFile.mimetype,
            size: videoFile.size,
            path: videoFile.path
          };
        }
      }

      return processedVideo;
    });

    // Process resources - handle file uploads
    const processedResources = parsedResources.map((resource, index) => {
      const processedResource = {
        title: resource.title,
        description: resource.description,
        order: resource.order || index + 1
      };

      // Find the corresponding uploaded file
      const resourceFileIndices = req.body.resourceFileIndices ? JSON.parse(req.body.resourceFileIndices) : [];
      const fileIndex = resourceFileIndices.indexOf(index.toString());
      if (fileIndex !== -1 && req.files.resourceFiles && req.files.resourceFiles[fileIndex]) {
        const resourceFile = req.files.resourceFiles[fileIndex];
        processedResource.file = {
          filename: resourceFile.filename,
          originalName: resourceFile.originalname,
          mimetype: resourceFile.mimetype,
          size: resourceFile.size,
          path: resourceFile.path
        };
        processedResource.type = getFileType(resourceFile.mimetype);
      }

      return processedResource;
    });

    const course = new Course({
      title,
      description,
      subject,
      teacher: req.user.id,
      class: classId,
      price: parseFloat(price),
      thumbnail,
      videos: processedVideos,
      resources: processedResources,
      quizzes: parsedQuizzes,
      certificateTemplate: parsedCertificateTemplate,
      tags: parsedTags,
      difficulty,
      estimatedDuration: parseInt(estimatedDuration),
      prerequisites: parsedPrerequisites,
      isPublished: true, // Auto-publish courses when created
      publishedAt: new Date()
    });

    await course.save();
    await course.populate('subject', 'name type');
    await course.populate('teacher', 'name');
    await course.populate('class', 'name level section');

    res.status(201).json(course);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Toggle course publish status (Teacher only, own courses)
router.put('/:id/publish', auth, requireRole('Teacher'), async (req, res) => {
  try {
    const course = await Course.findById(req.params.id);
    if (!course) {
      return res.status(404).json({ error: 'Course not found' });
    }

    if (course.teacher.toString() !== req.user.id) {
      return res.status(403).json({ error: 'Not authorized' });
    }

    const { isPublished } = req.body;

    course.isPublished = isPublished;
    if (course.isPublished && !course.publishedAt) {
      course.publishedAt = new Date();
    }

    await course.save();
    await course.populate('subject', 'name type');
    await course.populate('teacher', 'name');
    await course.populate('class', 'name level section');

    res.json(course);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Update course (Teacher only, own courses)
router.put('/:id', auth, requireRole('Teacher'), thumbnailUpload.fields([
  { name: 'thumbnail', maxCount: 1 },
  { name: 'videoFiles', maxCount: 10 },
  { name: 'resourceFiles', maxCount: 20 }
]), async (req, res) => {
  try {
    const course = await Course.findById(req.params.id);
    if (!course) {
      return res.status(404).json({ error: 'Course not found' });
    }

    if (course.teacher.toString() !== req.user.id) {
      return res.status(403).json({ error: 'Not authorized' });
    }

    const {
      title,
      description,
      price,
      videos,
      resources,
      quizzes,
      certificateTemplate,
      isPublished,
      tags,
      difficulty,
      estimatedDuration,
      prerequisites
    } = req.body;

    // Handle thumbnail
    if (req.files.thumbnail && req.files.thumbnail[0]) {
      // Delete old thumbnail
      if (course.thumbnail && course.thumbnail.filename) {
        const oldPath = path.join(thumbnailsDir, course.thumbnail.filename);
        if (fs.existsSync(oldPath)) {
          fs.unlinkSync(oldPath);
        }
      }

      const thumbFile = req.files.thumbnail[0];
      course.thumbnail = {
        filename: thumbFile.filename,
        originalName: thumbFile.originalname,
        mimetype: thumbFile.mimetype,
        size: thumbFile.size,
        path: thumbFile.path
      };
    }

    // Update fields
    if (title) course.title = title;
    if (description) course.description = description;
    if (price) course.price = parseFloat(price);

    // Process videos if provided
    if (videos) {
      const parsedVideos = JSON.parse(videos);
      const processedVideos = parsedVideos.map((video, index) => {
        const processedVideo = {
          title: video.title,
          description: video.description,
          sourceType: video.sourceType || 'file',
          duration: video.duration,
          order: video.order || index + 1
        };

        if (video.sourceType === 'url') {
          // For URL videos, just store the URL
          processedVideo.url = video.url;
        } else {
          // For file videos, find the corresponding uploaded file
          const videoFileIndices = req.body.videoFileIndices ? JSON.parse(req.body.videoFileIndices) : [];
          const fileIndex = videoFileIndices.indexOf(index.toString());
          if (fileIndex !== -1 && req.files.videoFiles && req.files.videoFiles[fileIndex]) {
            const videoFile = req.files.videoFiles[fileIndex];
            processedVideo.videoFile = {
              filename: videoFile.filename,
              originalName: videoFile.originalname,
              mimetype: videoFile.mimetype,
              size: videoFile.size,
              path: videoFile.path
            };
          }
        }

        return processedVideo;
      });
      course.videos = processedVideos;
    }

    // Process resources if provided
    if (resources) {
      const parsedResources = JSON.parse(resources);
      const processedResources = parsedResources.map((resource, index) => {
        const processedResource = {
          title: resource.title,
          description: resource.description,
          order: resource.order || index + 1
        };

        // Find the corresponding uploaded file
        const resourceFileIndices = req.body.resourceFileIndices ? JSON.parse(req.body.resourceFileIndices) : [];
        const fileIndex = resourceFileIndices.indexOf(index.toString());
        if (fileIndex !== -1 && req.files.resourceFiles && req.files.resourceFiles[fileIndex]) {
          const resourceFile = req.files.resourceFiles[fileIndex];
          processedResource.file = {
            filename: resourceFile.filename,
            originalName: resourceFile.originalname,
            mimetype: resourceFile.mimetype,
            size: resourceFile.size,
            path: resourceFile.path
          };
          processedResource.type = getFileType(resourceFile.mimetype);
        }

        return processedResource;
      });
      course.resources = processedResources;
    }

    if (quizzes) course.quizzes = JSON.parse(quizzes);
    if (certificateTemplate) course.certificateTemplate = JSON.parse(certificateTemplate);
    if (tags) course.tags = JSON.parse(tags);
    if (difficulty) course.difficulty = difficulty;
    if (estimatedDuration) course.estimatedDuration = parseInt(estimatedDuration);
    if (prerequisites) course.prerequisites = JSON.parse(prerequisites);

    if (isPublished !== undefined) {
      course.isPublished = isPublished === 'true';
      if (course.isPublished && !course.publishedAt) {
        course.publishedAt = new Date();
      }
    }

    await course.save();
    await course.populate('subject', 'name type');
    await course.populate('teacher', 'name');
    await course.populate('class', 'name level section');

    res.json(course);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Delete course (Teacher only, own courses)
router.delete('/:id', auth, requireRole('Teacher'), async (req, res) => {
  try {
    const course = await Course.findById(req.params.id);
    if (!course) {
      return res.status(404).json({ error: 'Course not found' });
    }

    if (course.teacher.toString() !== req.user.id) {
      return res.status(403).json({ error: 'Not authorized' });
    }

    // Check if course has enrollments
    const enrollments = await Enrollment.find({ course: req.params.id });
    if (enrollments.length > 0) {
      return res.status(400).json({ error: 'Cannot delete course with active enrollments' });
    }

    // Delete associated files
    if (course.thumbnail && course.thumbnail.filename) {
      const thumbnailPath = path.join(thumbnailsDir, course.thumbnail.filename);
      if (fs.existsSync(thumbnailPath)) {
        fs.unlinkSync(thumbnailPath);
      }
    }

    // Delete video files (only for file-based videos, not URLs)
    course.videos.forEach(video => {
      if (video.sourceType !== 'url' && video.videoFile && video.videoFile.filename) {
        const videoPath = path.join(videosDir, video.videoFile.filename);
        if (fs.existsSync(videoPath)) {
          fs.unlinkSync(videoPath);
        }
      }
    });

    // Delete resource files
    course.resources.forEach(resource => {
      if (resource.file && resource.file.filename) {
        const resourcePath = path.join(resourcesDir, resource.file.filename);
        if (fs.existsSync(resourcePath)) {
          fs.unlinkSync(resourcePath);
        }
      }
    });

    await Course.findByIdAndDelete(req.params.id);
    res.json({ message: 'Course deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Add video to course
router.post('/:id/videos', auth, requireRole('Teacher'), videoUpload.single('video'), async (req, res) => {
  try {
    const course = await Course.findById(req.params.id);
    if (!course || course.teacher.toString() !== req.user.id) {
      return res.status(403).json({ error: 'Not authorized' });
    }

    const { title, description, duration, order } = req.body;

    if (!req.file) {
      return res.status(400).json({ error: 'Video file required' });
    }

    const video = {
      title,
      description,
      videoFile: {
        filename: req.file.filename,
        originalName: req.file.originalname,
        mimetype: req.file.mimetype,
        size: req.file.size,
        path: req.file.path
      },
      duration: parseInt(duration),
      order: parseInt(order) || course.videos.length + 1
    };

    course.videos.push(video);
    await course.save();

    res.status(201).json(video);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Add resource to course
router.post('/:id/resources', auth, requireRole('Teacher'), resourceUpload.single('resource'), async (req, res) => {
  try {
    const course = await Course.findById(req.params.id);
    if (!course || course.teacher.toString() !== req.user.id) {
      return res.status(403).json({ error: 'Not authorized' });
    }

    const { title, description, order } = req.body;

    if (!req.file) {
      return res.status(400).json({ error: 'Resource file required' });
    }

    const resource = {
      title,
      description,
      file: {
        filename: req.file.filename,
        originalName: req.file.originalname,
        mimetype: req.file.mimetype,
        size: req.file.size,
        path: req.file.path
      },
      type: getFileType(req.file.mimetype),
      order: parseInt(order) || course.resources.length + 1
    };

    course.resources.push(resource);
    await course.save();

    res.status(201).json(resource);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Enroll in course (Student only)
router.post('/:id/enroll', auth, requireRole('Student'), async (req, res) => {
  try {
    const course = await Course.findById(req.params.id);
    if (!course || !course.isPublished) {
      return res.status(404).json({ error: 'Course not found or not available' });
    }

    // Check if already enrolled
    const existingEnrollment = await Enrollment.findOne({
      student: req.user.id,
      course: req.params.id
    });

    if (existingEnrollment) {
      return res.status(400).json({ error: 'Already enrolled in this course' });
    }

    // Simulate payment (in real app, integrate with payment gateway)
    const enrollment = new Enrollment({
      student: req.user.id,
      course: req.params.id,
      amountPaid: course.price,
      currency: course.currency,
      paymentMethod: 'online',
      transactionId: 'TXN_' + Date.now()
    });

    await enrollment.save();

    // Update course enrollment count
    course.totalEnrollments += 1;
    await course.save();

    // Send notification to teacher
    const Notification = require('../models/Notification');
    await Notification.create({
      recipient: course.teacher,
      title: 'New Course Enrollment',
      message: `A student has enrolled in your course "${course.title}"`,
      type: 'enrollment'
    });

    await enrollment.populate('course', 'title price');
    res.status(201).json(enrollment);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Get course content (enrolled students only)
router.get('/:id/content', auth, requireRole('Student'), async (req, res) => {
  try {
    const enrollment = await Enrollment.findOne({
      student: req.user.id,
      course: req.params.id
    });

    if (!enrollment) {
      return res.status(403).json({ error: 'Not enrolled in this course' });
    }

    const course = await Course.findById(req.params.id);
    if (!course) {
      return res.status(404).json({ error: 'Course not found' });
    }

    res.json({
      course,
      enrollment,
      progress: enrollment.progress
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Update progress (enrolled students only)
router.put('/:id/progress', auth, requireRole('Student'), async (req, res) => {
  try {
    const { completedVideos, completedResources, quizAttempts } = req.body;

    const enrollment = await Enrollment.findOne({
      student: req.user.id,
      course: req.params.id
    });

    if (!enrollment) {
      return res.status(403).json({ error: 'Not enrolled in this course' });
    }

    if (completedVideos) enrollment.progress.completedVideos = completedVideos;
    if (completedResources) enrollment.progress.completedResources = completedResources;
    if (quizAttempts) enrollment.progress.quizAttempts = quizAttempts;

    // Calculate overall progress
    const course = await Course.findById(req.params.id);
    const totalItems = course.videos.length + course.resources.length + course.quizzes.length;
    const completedItems = enrollment.progress.completedVideos.length +
                          enrollment.progress.completedResources.length +
                          enrollment.progress.quizAttempts.filter(q => q.passed).length;

    enrollment.progress.overallProgress = totalItems > 0 ? (completedItems / totalItems) * 100 : 0;

    // Check if course is completed
    if (enrollment.progress.overallProgress >= 100 && !enrollment.isCompleted) {
      enrollment.isCompleted = true;
      enrollment.completedDate = new Date();

      // Issue certificate
      enrollment.certificate.issued = true;
      enrollment.certificate.issuedDate = new Date();
      enrollment.certificate.certificateId = 'CERT-' + Date.now();
    }

    await enrollment.save();
    res.json(enrollment);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Rate course (enrolled students only)
router.post('/:id/rate', auth, requireRole('Student'), async (req, res) => {
  try {
    const { stars, review } = req.body;

    const enrollment = await Enrollment.findOne({
      student: req.user.id,
      course: req.params.id
    });

    if (!enrollment) {
      return res.status(403).json({ error: 'Not enrolled in this course' });
    }

    enrollment.rating.given = true;
    enrollment.rating.stars = parseInt(stars);
    enrollment.rating.review = review;
    enrollment.rating.reviewDate = new Date();

    await enrollment.save();

    // Update course rating
    const course = await Course.findById(req.params.id);
    const allRatings = await Enrollment.find({ course: req.params.id, 'rating.given': true }).select('rating.stars');

    const totalRating = allRatings.reduce((sum, e) => sum + e.rating.stars, 0);
    course.rating.average = totalRating / allRatings.length;
    course.rating.count = allRatings.length;
    await course.save();

    res.json(enrollment.rating);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Download certificate
router.get('/:id/certificate', auth, requireRole('Student'), async (req, res) => {
  try {
    const enrollment = await Enrollment.findOne({
      student: req.user.id,
      course: req.params.id
    }).populate('course').populate('student', 'name');

    if (!enrollment || !enrollment.certificate.issued) {
      return res.status(404).json({ error: 'Certificate not available' });
    }

    // Generate certificate (simplified - in real app, use PDF library)
    const certificate = {
      certificateId: enrollment.certificate.certificateId,
      studentName: req.user.name,
      courseTitle: enrollment.course.title,
      teacherName: enrollment.course.teacher.name,
      subject: enrollment.course.subject.name,
      completionDate: enrollment.certificate.issuedDate,
      grade: 'Completed'
    };

    res.json(certificate);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Helper function to determine file type
function getFileType(mimetype) {
  if (mimetype === 'application/pdf') return 'pdf';
  if (mimetype.includes('document')) return 'doc';
  if (mimetype.startsWith('image/')) return mimetype.split('/')[1];
  if (mimetype.startsWith('video/')) return 'video';
  if (mimetype.startsWith('audio/')) return 'audio';
  return 'other';
}

module.exports = router;