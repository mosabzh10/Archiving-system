# TODO - نشر صحيح (Render + Vercel)

- [ ] تحديث `backend/server.js` لدعم CORS عبر متغير `CORS_ORIGIN` مع fallback للتطوير المحلي
- [ ] إنشاء `backend/render.yaml` لإعداد نشر الـ backend على Render
- [x] إنشاء `frontend/src/api.js` (axios instance) مع `VITE_API_BASE_URL` وحقن التوكن تلقائيًا
- [x] تعديل `frontend/src/context/AuthContext.jsx` لاستخدام `api` بدل `axios`
- [x] تعديل `frontend/src/components/FileUpload.jsx` لاستخدام `api`
- [x] تعديل `frontend/src/components/FileList.jsx` لاستخدام `api`
- [x] تعديل `frontend/src/components/FileViewer.jsx` لاستخدام `api`
- [x] تعديل `frontend/src/components/Dashboard.jsx` لاستخدام `api`
- [x] تعديل `frontend/src/components/SearchBar.jsx` لاستخدام `api`
- [ ] إضافة `frontend/.env.example` مع `VITE_API_BASE_URL`
- [ ] تشغيل اختبار build للواجهة: `cd frontend && npm run build`
- [ ] تحديث TODO بالحالة النهائية
