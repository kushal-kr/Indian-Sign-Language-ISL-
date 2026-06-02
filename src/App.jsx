import { useState, useCallback } from 'react';
import './index.css';
import Navbar from './components/Navbar';
import HomePage from './pages/HomePage';
import LiveTranslatorPage from './pages/LiveTranslatorPage';
import LearningCenterPage from './pages/LearningCenterPage';
import SignDictionaryPage from './pages/SignDictionaryPage';
import DashboardPage from './pages/DashboardPage';
import { storage } from './data';

export default function App() {
  const [currentPage, setCurrentPage] = useState('home');
  const [pageKey, setPageKey] = useState(0); // force re-mount on navigate for animation

  const navigate = useCallback((page) => {
    setCurrentPage(page);
    setPageKey(k => k + 1);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  // Global detection handler — updates session data in storage
  const handleDetection = useCallback((letter, confidence) => {
    // Update total count
    const total = (storage.get('isl_total_detections') || 0) + 1;
    storage.set('isl_total_detections', total);

    // Update letter accuracy (guard against stale/malformed stored data)
    const rawAcc = storage.get('isl_letter_accuracy');
    const acc = (rawAcc && typeof rawAcc === 'object' && !Array.isArray(rawAcc)) ? rawAcc : {};
    if (!acc[letter] || typeof acc[letter] !== 'object') {
      acc[letter] = { sum: confidence, count: 1 };
    } else {
      acc[letter].sum += confidence; acc[letter].count += 1;
    }
    // normalize to percentage
    const accPct = {};
    Object.entries(acc).forEach(([k, v]) => {
      if (typeof v === 'object') accPct[k] = Math.round(v.sum / v.count);
      else accPct[k] = v;
    });
    storage.set('isl_letter_accuracy', accPct);
  }, []);

  const pages = {
    home: <HomePage navigate={navigate} />,
    translator: <LiveTranslatorPage onDetection={handleDetection} />,
    learning: <LearningCenterPage onDetection={handleDetection} />,
    dictionary: <SignDictionaryPage navigate={navigate} />,
    dashboard: <DashboardPage navigate={navigate} />,
  };

  return (
    <div className="min-h-screen bg-gray-950">
      <Navbar currentPage={currentPage} navigate={navigate} />
      <main key={pageKey} className="page-transition">
        {pages[currentPage] || pages.home}
      </main>
    </div>
  );
}
