import React, { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import api from '../api';
import toast from 'react-hot-toast';
import { Upload, FileText, X, CheckCircle, AlertCircle, CloudUpload } from 'lucide-react';

export default function FileUpload({ onUploadSuccess }) {
  const [file, setFile] = useState(null);
  const [form, setForm] = useState({ doc_title: '', doc_content: '', doc_ending: '' });
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState(0);

  const onDrop = useCallback((acceptedFiles, rejectedFiles) => {
    if (rejectedFiles.length > 0) {
      toast.error('نوع الملف غير مدعوم. يُسمح فقط بـ PDF و Word (.docx)');
      return;
    }
    if (acceptedFiles.length > 0) {
      setFile(acceptedFiles[0]);
    }
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'application/pdf': ['.pdf'],
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
      'application/msword': ['.doc'],
    },
    maxFiles: 1,
    maxSize: 50 * 1024 * 1024,
  });

  const formatSize = (bytes) => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  };

  const getFileIcon = (name) => {
    const ext = name?.split('.').pop()?.toLowerCase();
    if (ext === 'pdf') return '📄';
    if (ext === 'docx' || ext === 'doc') return '📝';
    return '📁';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!file) {
      toast.error('يرجى اختيار ملف');
      return;
    }
    if (!form.doc_title.trim()) {
      toast.error('عنوان الوثيقة مطلوب');
      return;
    }

    setLoading(true);
    setProgress(0);

    const formData = new FormData();
    formData.append('file', file);
    formData.append('doc_title', form.doc_title);
    formData.append('doc_content', form.doc_content);
    formData.append('doc_ending', form.doc_ending);

    try {
      const res = await api.post('/api/files/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        onUploadProgress: (e) => {
          const pct = Math.round((e.loaded * 100) / e.total);
          setProgress(pct);
        },
      });

      toast.success('تم رفع الملف وأرشفته بنجاح! ✅');
      setFile(null);
      setForm({ doc_title: '', doc_content: '', doc_ending: '' });
      setProgress(0);
      if (onUploadSuccess) onUploadSuccess(res.data.file);
    } catch (err) {
      toast.error(err.response?.data?.message || 'خطأ في رفع الملف');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
      <div className="flex items-center gap-3 mb-6">
        <div className="w-10 h-10 bg-blue-100 rounded-xl flex items-center justify-center">
          <CloudUpload className="w-5 h-5 text-blue-600" />
        </div>
        <div>
          <h2 className="text-lg font-bold text-slate-800">رفع ملف جديد</h2>
          <p className="text-sm text-slate-500">PDF أو Word (.docx)</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Dropzone */}
        <div
          {...getRootProps()}
          className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition ${
            isDragActive
              ? 'border-blue-500 bg-blue-50'
              : file
              ? 'border-green-400 bg-green-50'
              : 'border-slate-300 hover:border-blue-400 hover:bg-slate-50'
          }`}
        >
          <input {...getInputProps()} />
          {file ? (
            <div className="flex items-center justify-center gap-3">
              <span className="text-3xl">{getFileIcon(file.name)}</span>
              <div className="text-right">
                <p className="font-semibold text-slate-800 text-sm">{file.name}</p>
                <p className="text-xs text-slate-500">{formatSize(file.size)}</p>
              </div>
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); setFile(null); }}
                className="mr-auto p-1 hover:bg-red-100 rounded-lg transition"
              >
                <X className="w-4 h-4 text-red-500" />
              </button>
            </div>
          ) : (
            <div>
              <Upload className="w-10 h-10 text-slate-400 mx-auto mb-3" />
              <p className="text-slate-600 font-medium">
                {isDragActive ? 'أفلت الملف هنا...' : 'اسحب وأفلت الملف هنا'}
              </p>
              <p className="text-slate-400 text-sm mt-1">أو انقر للاختيار</p>
              <p className="text-xs text-slate-400 mt-2">PDF, DOC, DOCX — حتى 50MB</p>
            </div>
          )}
        </div>

        {/* Progress Bar */}
        {loading && (
          <div className="space-y-1">
            <div className="flex justify-between text-xs text-slate-500">
              <span>جاري الرفع...</span>
              <span>{progress}%</span>
            </div>
            <div className="w-full bg-slate-200 rounded-full h-2">
              <div
                className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        )}

        {/* Document Title */}
        <div>
          <label className="block text-sm font-semibold text-slate-700 mb-2">
            عنوان الوثيقة <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            value={form.doc_title}
            onChange={e => setForm({ ...form, doc_title: e.target.value })}
            className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 bg-slate-50 transition"
            placeholder="أدخل عنوان الوثيقة..."
          />
        </div>

        {/* Document Content */}
        <div>
          <label className="block text-sm font-semibold text-slate-700 mb-2">
            مضمون الوثيقة
          </label>
          <textarea
            value={form.doc_content}
            onChange={e => setForm({ ...form, doc_content: e.target.value })}
            rows={4}
            className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 bg-slate-50 transition resize-none"
            placeholder="أدخل ملخص أو مضمون الوثيقة..."
          />
        </div>

        {/* Document Ending */}
        <div>
          <label className="block text-sm font-semibold text-slate-700 mb-2">
            نهاية الوثيقة / الخلاصة
          </label>
          <textarea
            value={form.doc_ending}
            onChange={e => setForm({ ...form, doc_ending: e.target.value })}
            rows={3}
            className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 bg-slate-50 transition resize-none"
            placeholder="أدخل خلاصة أو نهاية الوثيقة..."
          />
        </div>

        <button
          type="submit"
          disabled={loading || !file}
          className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white font-semibold py-3 rounded-xl transition flex items-center justify-center gap-2 shadow-md"
        >
          {loading ? (
            <>
              <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
              جاري الرفع...
            </>
          ) : (
            <>
              <Upload className="w-5 h-5" />
              رفع وأرشفة الملف
            </>
          )}
        </button>
      </form>
    </div>
  );
}
