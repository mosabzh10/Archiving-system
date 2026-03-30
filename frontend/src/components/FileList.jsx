import React, { useState, useEffect } from 'react';
import api from '../api';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import {
  FileText, Download, Trash2, Eye, Calendar, User,
  FileType, ChevronLeft, ChevronRight, RefreshCw
} from 'lucide-react';

export default function FileList({ refreshTrigger, onViewFile }) {
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [deleting, setDeleting] = useState(null);
  const { user } = useAuth();
  const limit = 10;

  const fetchFiles = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/api/files?page=${page}&limit=${limit}`);
      setFiles(res.data.files);
      setTotal(res.data.total);
    } catch (err) {
      toast.error('خطأ في جلب الملفات');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFiles();
  }, [page, refreshTrigger]);

  const handleDelete = async (fileId, fileName) => {
    if (!confirm(`هل أنت متأكد من حذف "${fileName}"؟`)) return;
    setDeleting(fileId);
    try {
      await api.delete(`/api/files/${fileId}`);
      toast.success('تم حذف الملف بنجاح');
      fetchFiles();
    } catch (err) {
      toast.error(err.response?.data?.message || 'خطأ في حذف الملف');
    } finally {
      setDeleting(null);
    }
  };

  const handleDownload = async (fileId, fileName) => {
    try {
      const res = await api.get(`/api/files/${fileId}/download`, { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', fileName);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      toast.error('خطأ في تحميل الملف');
    }
  };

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

  const totalPages = Math.ceil(total / limit);

  if (loading) return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-12 text-center">
      <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
      <p className="text-slate-500">جاري تحميل الملفات...</p>
    </div>
  );

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-200">
      {/* Header */}
      <div className="flex items-center justify-between p-6 border-b border-slate-100">
        <div>
          <h2 className="text-lg font-bold text-slate-800">الأرشيف</h2>
          <p className="text-sm text-slate-500">{total} ملف مؤرشف</p>
        </div>
        <button
          onClick={fetchFiles}
          className="p-2 hover:bg-slate-100 rounded-xl transition text-slate-500"
          title="تحديث"
        >
          <RefreshCw className="w-4 h-4" />
        </button>
      </div>

      {files.length === 0 ? (
        <div className="p-16 text-center">
          <FileText className="w-16 h-16 text-slate-200 mx-auto mb-4" />
          <p className="text-slate-500 font-medium">لا توجد ملفات مؤرشفة بعد</p>
          <p className="text-slate-400 text-sm mt-1">ابدأ برفع أول ملف</p>
        </div>
      ) : (
        <>
          {/* Files List */}
          <div className="divide-y divide-slate-100">
            {files.map((file) => (
              <div key={file.id} className="p-5 hover:bg-slate-50 transition group">
                <div className="flex items-start gap-4">
                  {/* File Icon */}
                  <div className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 ${
                    file.file_type === 'pdf' ? 'bg-red-100' : 'bg-blue-100'
                  }`}>
                    <FileText className={`w-6 h-6 ${
                      file.file_type === 'pdf' ? 'text-red-600' : 'text-blue-600'
                    }`} />
                  </div>

                  {/* File Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="font-semibold text-slate-800 text-sm leading-tight">
                          {file.doc_title}
                        </h3>
                        <p className="text-xs text-slate-400 mt-0.5">{file.original_name}</p>
                      </div>
                      <span className={`text-xs font-bold px-2 py-1 rounded-full flex-shrink-0 ${
                        file.file_type === 'pdf'
                          ? 'bg-red-100 text-red-700'
                          : 'bg-blue-100 text-blue-700'
                      }`}>
                        {file.file_type?.toUpperCase()}
                      </span>
                    </div>

                    {file.doc_content && (
                      <p className="text-xs text-slate-500 mt-2 line-clamp-2 leading-relaxed">
                        {file.doc_content}
                      </p>
                    )}

                    <div className="flex items-center gap-4 mt-3 text-xs text-slate-400">
                      <span className="flex items-center gap-1">
                        <User className="w-3 h-3" />
                        {file.uploader_name}
                      </span>
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        {formatDate(file.uploaded_at)}
                      </span>
                      <span className="flex items-center gap-1">
                        <FileType className="w-3 h-3" />
                        {formatSize(file.file_size)}
                      </span>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition flex-shrink-0">
                    <button
                      onClick={() => onViewFile && onViewFile(file)}
                      className="p-2 hover:bg-blue-100 rounded-lg transition text-slate-500 hover:text-blue-600"
                      title="عرض التفاصيل"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDownload(file.id, file.original_name)}
                      className="p-2 hover:bg-green-100 rounded-lg transition text-slate-500 hover:text-green-600"
                      title="تحميل"
                    >
                      <Download className="w-4 h-4" />
                    </button>
                    {file.user_id === user?.id && (
                      <button
                        onClick={() => handleDelete(file.id, file.doc_title)}
                        disabled={deleting === file.id}
                        className="p-2 hover:bg-red-100 rounded-lg transition text-slate-500 hover:text-red-600 disabled:opacity-50"
                        title="حذف"
                      >
                        {deleting === file.id ? (
                          <div className="w-4 h-4 border-2 border-red-500 border-t-transparent rounded-full animate-spin" />
                        ) : (
                          <Trash2 className="w-4 h-4" />
                        )}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between p-4 border-t border-slate-100">
              <button
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={page === 1}
                className="flex items-center gap-1 px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-lg disabled:opacity-40 disabled:cursor-not-allowed transition"
              >
                <ChevronRight className="w-4 h-4" />
                السابق
              </button>
              <span className="text-sm text-slate-500">
                صفحة {page} من {totalPages}
              </span>
              <button
                onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                className="flex items-center gap-1 px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-lg disabled:opacity-40 disabled:cursor-not-allowed transition"
              >
                التالي
                <ChevronLeft className="w-4 h-4" />
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
