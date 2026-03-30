import React, { useState, useEffect } from 'react';
import { Routes, Route, useNavigate, useLocation } from 'react-router-dom';
import api from '../api';
import Navbar from './Navbar';
import FileUpload from './FileUpload';
import FileList from './FileList';
import SearchBar from './SearchBar';
import FileViewer from './FileViewer';
import { useAuth } from '../context/AuthContext';
import {
  FileArchive, Upload, Search, Files,
  TrendingUp, Users, Clock, ArrowLeft
} from 'lucide-react';

// Stats Card
function StatCard({ icon: Icon, label, value, color }) {
  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-5">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-slate-500 mb-1">{label}</p>
          <p className="text-2xl font-bold text-slate-800">{value}</p>
        </div>
        <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${color}`}>
          <Icon className="w-6 h-6 text-white" />
        </div>
      </div>
    </div>
  );
}

// Home Page
function HomePage({ onViewFile }) {
  const [stats, setStats] = useState({ total: 0, myFiles: 0, recentFiles: [] });
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const { user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    fetchStats();
  }, [refreshTrigger]);

  const fetchStats = async () => {
    try {
      const res = await api.get('/api/files?page=1&limit=5');
      const myFiles = res.data.files.filter(f => f.user_id === user?.id).length;
      setStats({
        total: res.data.total,
        myFiles: res.data.files.filter(f => f.user_id === user?.id).length,
        recentFiles: res.data.files.slice(0, 5)
      });
    } catch (err) {}
  };

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="bg-gradient-to-l from-blue-600 to-indigo-700 rounded-2xl p-6 text-white">
        <h1 className="text-2xl font-bold mb-1">مرحباً، {user?.name} 👋</h1>
        <p className="text-blue-100 text-sm">نظام أرشفة الوثائق - ابحث في محتوى الملفات بسهولة</p>
        <div className="flex gap-3 mt-4">
          <button
            onClick={() => navigate('/upload')}
            className="flex items-center gap-2 bg-white text-blue-700 font-semibold px-4 py-2 rounded-xl text-sm hover:bg-blue-50 transition"
          >
            <Upload className="w-4 h-4" />
            رفع ملف جديد
          </button>
          <button
            onClick={() => navigate('/search')}
            className="flex items-center gap-2 bg-blue-500/30 text-white font-semibold px-4 py-2 rounded-xl text-sm hover:bg-blue-500/50 transition"
          >
            <Search className="w-4 h-4" />
            البحث في الأرشيف
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard icon={Files} label="إجمالي الملفات" value={stats.total} color="bg-blue-500" />
        <StatCard icon={TrendingUp} label="ملفاتي" value={stats.myFiles} color="bg-indigo-500" />
        <StatCard icon={Clock} label="آخر تحديث" value="الآن" color="bg-green-500" />
      </div>

      {/* Recent Files */}
      <FileList
        refreshTrigger={refreshTrigger}
        onViewFile={onViewFile}
      />
    </div>
  );
}

// Upload Page
function UploadPage() {
  const navigate = useNavigate();
  const [uploaded, setUploaded] = useState(false);

  const handleSuccess = (file) => {
    setUploaded(true);
    setTimeout(() => navigate('/'), 2000);
  };

  return (
    <div className="max-w-2xl mx-auto space-y-4">
      <button
        onClick={() => navigate('/')}
        className="flex items-center gap-2 text-slate-500 hover:text-slate-700 text-sm font-medium transition"
      >
        <ArrowLeft className="w-4 h-4" />
        العودة للرئيسية
      </button>

      {uploaded && (
        <div className="bg-green-50 border border-green-200 rounded-xl p-4 flex items-center gap-3">
          <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center">
            <span className="text-green-600 text-lg">✓</span>
          </div>
          <div>
            <p className="font-semibold text-green-800 text-sm">تم رفع الملف بنجاح!</p>
            <p className="text-green-600 text-xs">سيتم توجيهك للرئيسية...</p>
          </div>
        </div>
      )}

      <FileUpload onUploadSuccess={handleSuccess} />
    </div>
  );
}

// Search Page
function SearchPage({ onViewFile }) {
  const navigate = useNavigate();
  return (
    <div className="space-y-4">
      <button
        onClick={() => navigate('/')}
        className="flex items-center gap-2 text-slate-500 hover:text-slate-700 text-sm font-medium transition"
      >
        <ArrowLeft className="w-4 h-4" />
        العودة للرئيسية
      </button>
      <SearchBar onViewFile={onViewFile} />
    </div>
  );
}

// Main Dashboard
export default function Dashboard() {
  const [viewingFile, setViewingFile] = useState(null);

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />
      <main className="max-w-7xl mx-auto px-4 py-6">
        <Routes>
          <Route path="/" element={<HomePage onViewFile={setViewingFile} />} />
          <Route path="/upload" element={<UploadPage />} />
          <Route path="/search" element={<SearchPage onViewFile={setViewingFile} />} />
        </Routes>
      </main>

      {/* File Viewer Modal */}
      {viewingFile && (
        <FileViewer
          file={viewingFile}
          onClose={() => setViewingFile(null)}
        />
      )}
    </div>
  );
}
