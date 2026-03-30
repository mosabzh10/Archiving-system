import React, { useState, useRef } from 'react';
import api from '../api';
import toast from 'react-hot-toast';
import {
  Search, X, FileText, User, Calendar,
  Download, Eye, ChevronLeft, ChevronRight, Loader2
} from 'lucide-react';

export default function SearchBar({ onViewFile }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const inputRef = useRef(null);
  const limit = 10;

  const handleSearch = async (searchPage = 1) => {
    if (!query.trim()) {
      toast.error('يرجى إدخال نص للبحث');
      return;
    }
    setLoading(true);
    setSearched(true);
    try {
      const res = await api.get(`/api/search?q=${encodeURIComponent(query)}&page=${searchPage}&limit=${limit}`);
      setResults(res.data.results);
      setTotal(res.data.total);
      setPage(searchPage);
    } catch (err) {
      toast.error(err.response?.data?.message || 'خطأ في البحث');
      setResults([]);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') handleSearch(1);
  };

  const clearSearch = () => {
    setQuery('');
    setResults([]);
    setSearched(false);
    setTotal(0);
    inputRef.current?.focus();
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
      year: 'numeric', month: 'short', day: 'numeric'
    });
  };

  const totalPages = Math.ceil(total / limit);

  // Render HTML snippet safely
  const renderSnippet = (html) => {
    if (!html) return null;
    return <span dangerouslySetInnerHTML={{ __html: html }} />;
  };

  return (
    <div className="space-y-6">
      {/* Search Input */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 bg-indigo-100 rounded-xl flex items-center justify-center">
            <Search className="w-5 h-5 text-indigo-600" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-800">البحث في الأرشيف</h2>
            <p className="text-sm text-slate-500">البحث يتم داخل محتوى الوثائق</p>
          </div>
        </div>

        <div className="flex gap-3">
          <div className="relative flex-1">
            <Search className="absolute right-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={e => setQuery(e.target.value)}
              onKeyDown={handleKeyDown}
              className="w-full pr-12 pl-12 py-3.5 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-slate-50 text-slate-800 transition"
              placeholder="ابحث في محتوى الوثائق..."
            />
            {query && (
              <button
                onClick={clearSearch}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
          <button
            onClick={() => handleSearch(1)}
            disabled={loading || !query.trim()}
            className="px-6 py-3.5 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white font-semibold rounded-xl transition flex items-center gap-2 shadow-md"
          >
            {loading ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <Search className="w-5 h-5" />
            )}
            بحث
          </button>
        </div>

        {/* Search Tips */}
        <div className="mt-3 flex flex-wrap gap-2">
          <span className="text-xs text-slate-400">💡 نصائح البحث:</span>
          <span className="text-xs bg-slate-100 text-slate-500 px-2 py-1 rounded-lg">ابحث بكلمات من المضمون</span>
          <span className="text-xs bg-slate-100 text-slate-500 px-2 py-1 rounded-lg">ابحث بجزء من العنوان</span>
          <span className="text-xs bg-slate-100 text-slate-500 px-2 py-1 rounded-lg">ابحث بكلمات من الخلاصة</span>
        </div>
      </div>

      {/* Results */}
      {searched && (
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200">
          <div className="p-5 border-b border-slate-100">
            {loading ? (
              <p className="text-slate-500 text-sm">جاري البحث...</p>
            ) : (
              <p className="text-slate-700 font-medium text-sm">
                {total > 0 ? (
                  <>وجدنا <span className="text-indigo-600 font-bold">{total}</span> نتيجة لـ "<span className="text-slate-800">{query}</span>"</>
                ) : (
                  <>لا توجد نتائج لـ "<span className="text-slate-800">{query}</span>"</>
                )}
              </p>
            )}
          </div>

          {loading ? (
            <div className="p-12 text-center">
              <Loader2 className="w-10 h-10 text-indigo-500 animate-spin mx-auto mb-3" />
              <p className="text-slate-500">جاري البحث في الأرشيف...</p>
            </div>
          ) : results.length === 0 ? (
            <div className="p-16 text-center">
              <Search className="w-16 h-16 text-slate-200 mx-auto mb-4" />
              <p className="text-slate-500 font-medium">لا توجد نتائج مطابقة</p>
              <p className="text-slate-400 text-sm mt-1">جرب كلمات بحث مختلفة</p>
            </div>
          ) : (
            <>
              <div className="divide-y divide-slate-100">
                {results.map((file) => (
                  <div key={file.id} className="p-5 hover:bg-slate-50 transition group">
                    <div className="flex items-start gap-4">
                      {/* Icon */}
                      <div className={`w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0 ${
                        file.file_type === 'pdf' ? 'bg-red-100' : 'bg-blue-100'
                      }`}>
                        <FileText className={`w-5 h-5 ${
                          file.file_type === 'pdf' ? 'text-red-600' : 'text-blue-600'
                        }`} />
                      </div>

                      {/* Content */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="font-semibold text-slate-800 text-sm">
                            {file.title_snippet
                              ? renderSnippet(file.title_snippet)
                              : file.doc_title}
                          </h3>
                          <span className={`text-xs font-bold px-2 py-0.5 rounded-full flex-shrink-0 ${
                            file.file_type === 'pdf'
                              ? 'bg-red-100 text-red-700'
                              : 'bg-blue-100 text-blue-700'
                          }`}>
                            {file.file_type?.toUpperCase()}
                          </span>
                        </div>

                        {/* Snippet */}
                        {(file.content_snippet || file.text_snippet) && (
                          <div className="mt-2 text-xs text-slate-600 bg-yellow-50 border border-yellow-200 rounded-lg px-3 py-2 leading-relaxed">
                            {renderSnippet(file.content_snippet || file.text_snippet)}
                          </div>
                        )}

                        {file.ending_snippet && (
                          <div className="mt-1 text-xs text-slate-500 leading-relaxed">
                            <span className="font-medium text-slate-600">الخلاصة: </span>
                            {renderSnippet(file.ending_snippet)}
                          </div>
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
                        </div>
                      </div>

                      {/* Actions */}
                      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition flex-shrink-0">
                        <button
                          onClick={() => onViewFile && onViewFile(file)}
                          className="p-2 hover:bg-blue-100 rounded-lg transition text-slate-500 hover:text-blue-600"
                          title="عرض"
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
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex items-center justify-between p-4 border-t border-slate-100">
                  <button
                    onClick={() => handleSearch(page - 1)}
                    disabled={page === 1}
                    className="flex items-center gap-1 px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-lg disabled:opacity-40 transition"
                  >
                    <ChevronRight className="w-4 h-4" />
                    السابق
                  </button>
                  <span className="text-sm text-slate-500">
                    صفحة {page} من {totalPages}
                  </span>
                  <button
                    onClick={() => handleSearch(page + 1)}
                    disabled={page === totalPages}
                    className="flex items-center gap-1 px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-lg disabled:opacity-40 transition"
                  >
                    التالي
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
