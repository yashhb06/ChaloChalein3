import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Homepage from './pages/Homepage';
import AuthPage from './pages/AuthPage';
import Chatbot from './pages/Chatbot';
import TravelPlanner from './components/TravelPlanner';
import ViewItinerary from './pages/ViewItinerary';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import { AuthProvider } from './context/AuthContext';
import './index.css';

function App() {
  return (
    <AuthProvider>
      <Router>
        <div className="flex flex-col min-h-screen">
          <Navbar />
          <main className="flex-grow">
            <Routes>
              <Route path="/" element={<Homepage />} />
              <Route path="/homepage" element={<Homepage />} />
              <Route path="/auth" element={<AuthPage />} />
              <Route path="/chatbot" element={<Chatbot />} />
              <Route path="/travel-planner" element={<TravelPlanner />} />
              <Route path="/trip/:tripId" element={<ViewItinerary />} />
              <Route path="*" element={<Homepage />} />
            </Routes>
          </main>
          <Footer />
        </div>
      </Router>
    </AuthProvider>
  );
}

export default App;
