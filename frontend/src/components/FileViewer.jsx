import React from 'react';
import { X, FileText, User, Calendar, Download, FileType } from 'lucide-react';
import api from '../api';
import toast from 'react-hot-toast';

export default function FileViewer({ file, onClose }) {
  if (!file) return null;

  const formatDate = (dateStr) => {
    return new Date(dateStr).toLocaleDateString('ar-SA', {
      year: 'numeric', month: 'long', day: 'numeric',
      hour: '2-digit', minute: '2-digit'
    });
  };

  const formatSize = (bytes) => {
    if (!bytes) return '-';
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  };

  const handleDownload = async () => {
    try {
      const res = await api.get(`/api/files/${file.id}/download`, { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', file.original_name);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      toast.error('خطأ في تحميل الملف');
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${
              file.file_type === 'pdf' ? 'bg-red-100' : 'bg-blue-100'
            }`}>
              <FileText className={`w-6 h-6 ${
                file.file_type === 'pdf' ? 'text-red-600' : 'text-blue-600'
              }`} />
            </div>
            <div>
              <h2 className="font-bold text-slate-800 text-lg leading-tight">{file.doc_title}</h2>
              <p className="text-sm text-slate-400">{file.original_name}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-slate-100 rounded-xl transition text-slate-500"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="overflow-y-auto flex-1 p-6 space-y-5">
          {/* Meta Info */}
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-slate-50 rounded-xl p-3">
              <div className="flex items-center gap-2 text-slate-500 text-xs mb-1">
                <User className="w-3 h-3" />
                <span>رُفع بواسطة</span>
              </div>
              <p className="font-semibold text-slate-800 text-sm">{file.uploader_name}</p>
            </div>
            <div className="bg-slate-50 rounded-xl p-3">
              <div className="flex items-center gap-2 text-slate-500 text-xs mb-1">
                <Calendar className="w-3 h-3" />
                <span>تاريخ الرفع</span>
              </div>
              <p className="font-semibold text-slate-800 text-sm">{formatDate(file.uploaded_at)}</p>
            </div>
            <div className="bg-slate-50 rounded-xl p-3">
              <div className="flex items-center gap-2 text-slate-500 text-xs mb-1">
                <FileType className="w-3 h-3" />
                <span>نوع الملف</span>
              </div>
              <span className={`text-xs font-bold px-2 py-1 rounded-full ${
                file.file_type === 'pdf'
                  ? 'bg-red-100 text-red-700'
                  : 'bg-blue-100 text-blue-700'
              }`}>
                {file.file_type?.toUpperCase()}
              </span>
            </div>
            <div className="bg-slate-50 rounded-xl p-3">
              <div className="flex items-center gap-2 text-slate-500 text-xs mb-1">
                <FileText className="w-3 h-3" />
                <span>حجم الملف</span>
              </div>
              <p className="font-semibold text-slate-800 text-sm">{formatSize(file.file_size)}</p>
            </div>
          </div>

          {/* Document Title */}
          <div className="border border-slate-200 rounded-xl overflow-hidden">
            <div className="bg-blue-50 px-4 py-2 border-b border-slate-200">
              <h3 className="text-sm font-bold text-blue-800">📌 عنوان الوثيقة</h3>
            </div>
            <div className="p-4">
              <p className="text-slate-800 leading-relaxed">{file.doc_title || '—'}</p>
            </div>
          </div>

          {/* Document Content */}
          {file.doc_content && (
            <div className="border border-slate-200 rounded-xl overflow-hidden">
              <div className="bg-green-50 px-4 py-2 border-b border-slate-200">
                <h3 className="text-sm font-bold text-green-800">📄 مضمون الوثيقة</h3>
              </div>
              <div className="p-4">
                <p className="text-slate-700 leading-relaxed whitespace-pre-wrap text-sm">
                  {file.doc_content}
                </p>
              </div>
            </div>
          )}

          {/* Document Ending */}
          {file.doc_ending && (
            <div className="border border-slate-200 rounded-xl overflow-hidden">
              <div className="bg-purple-50 px-4 py-2 border-b border-slate-200">
                <h3 className="text-sm font-bold text-purple-800">🏁 نهاية الوثيقة / الخلاصة</h3>
              </div>
              <div className="p-4">
                <p className="text-slate-700 leading-relaxed whitespace-pre-wrap text-sm">
                  {file.doc_ending}
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-5 border-t border-slate-100 flex gap-3">
          <button
            onClick={handleDownload}
            className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 rounded-xl transition flex items-center justify-center gap-2"
          >
            <Download className="w-4 h-4" />
            تحميل الملف
          </button>
          <button
            onClick={onClose}
            className="px-6 py-3 border border-slate-200 text-slate-600 font-semibold rounded-xl hover:bg-slate-50 transition"
          >
            إغلاق
          </button>
        </div>
      </div>
    </div>
  );
}
