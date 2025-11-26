import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Layout from './components/Layout';
import Dashboard from './components/Dashboard';
import TeacherPortal from './components/TeacherPortal';
import StudentPortal from './components/StudentPortal';
import ParentPortal from './components/ParentPortal';
import ParentLogin from './components/ParentLogin';
import TeacherLogin from './components/TeacherLogin';
import StudentLogin from './components/StudentLogin';
import Teachers from './components/Teachers';
import AdminPortal from './components/AdminPortal';
import AdminLogin from './components/AdminLogin';
import Login from './components/Login';
import Register from './components/Register';
import ClassesManagement from './components/ClassesManagement';
import NewsDetail from './components/NewsDetail';
import NoticeDetail from './components/NoticeDetail';
import News from './components/News';
import About from './components/About';
import Contact from './components/Contact';
import Donate from './components/Donate';
import LoginSelection from './components/LoginSelection';
import LibrarianLogin from './components/LibrarianLogin';
import LibrarianPortal from './components/LibrarianPortal';
import TransportLogin from './components/TransportLogin';
import TransportPortal from './components/TransportPortal';

function App() {
  return (
    <Router>
      <Layout>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/meet-our-teachers" element={<Teachers />} />
          <Route path="/teacher" element={<TeacherPortal />} />
          <Route path="/teacher/classes" element={<ClassesManagement />} />
          <Route path="/teacher-login" element={<TeacherLogin />} />
          <Route path="/student" element={<StudentPortal />} />
          <Route path="/student-login" element={<StudentLogin />} />
          <Route path="/parent/login" element={<ParentLogin />} />
          <Route path="/parent/dashboard" element={<ParentPortal />} />
          <Route path="/admin" element={<AdminPortal />} />
          <Route path="/admin-login" element={<AdminLogin />} />
          <Route path="/librarian" element={<LibrarianPortal />} />
          <Route path="/librarian-login" element={<LibrarianLogin />} />
          <Route path="/transport" element={<TransportPortal />} />
          <Route path="/transport-login" element={<TransportLogin />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/news" element={<News />} />
          <Route path="/news/:slug" element={<NewsDetail />} />
          <Route path="/notices/:id" element={<NoticeDetail />} />
          <Route path="/about" element={<About />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/donate" element={<Donate />} />
          <Route path="/login-selection" element={<LoginSelection />} />
        </Routes>
      </Layout>
    </Router>
  );
}

export default App;
