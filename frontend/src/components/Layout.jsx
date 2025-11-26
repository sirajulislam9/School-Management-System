import { useLocation } from 'react-router-dom';
import Header from './Header';
import Footer from './Footer';
import LiveChat from './LiveChat';
import AIStudyAssistant from './AIStudyAssistant';

const Layout = ({ children }) => {
  const location = useLocation();
  const isPortalRoute = location.pathname.startsWith('/teacher') ||
                        location.pathname.startsWith('/student') ||
                        location.pathname.startsWith('/admin') ||
                        location.pathname.startsWith('/parent') ||
                        location.pathname.startsWith('/librarian') ||
                        location.pathname.startsWith('/transport') ||
                        location.pathname === '/login-selection';

  return (
    <div className="min-h-screen flex flex-col">
      {!isPortalRoute && <Header />}
      <main className="flex-grow">
        {children}
      </main>
      {!isPortalRoute && <Footer />}
      {!isPortalRoute && <LiveChat />}
      {!isPortalRoute && <AIStudyAssistant />}
    </div>
  );
};

export default Layout;