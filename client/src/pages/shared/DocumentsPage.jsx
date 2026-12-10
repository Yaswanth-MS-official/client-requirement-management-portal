import { useEffect, useState } from 'react';
import { Upload, Download, Eye, Trash2, FolderOpen, FilePlus2 } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Modal } from '../../components/ui/Modal';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { Pagination } from '../../components/ui/Pagination';
import { Breadcrumbs } from '../../components/ui/Breadcrumbs';
import { EmptyState } from '../../components/ui/EmptyState';
import { formatDate, formatFileSize } from '../../utils/formatters';

export const DocumentsPage = () => {
  const { user } = useAuth();
  const [docs, setDocs] = useState([]);
  const [projects, setProjects] = useState([]);
  const [meta, setMeta] = useState(null);
  const [page, setPage] = useState(1);
  const [projectFilter, setProjectFilter] = useState('');

  const [uploadModal, setUploadModal] = useState(false);
  const [previewDoc, setPreviewDoc] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [form, setForm] = useState({ title: '', project: '', category: 'Reference', description: '' });
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);

  const fetchDocs = async () => {
    try {
      const res = await api.get('/documents', { params: { page, limit: 10, project: projectFilter } });
      setDocs(res.data.data || []);
      setMeta(res.data.meta);
    } catch {
      toast.error('Failed to load documents');
    }
  };

  useEffect(() => {
    fetchDocs();
  }, [page, projectFilter]);

  useEffect(() => {
    api.get('/projects?limit=100').then((r) => setProjects(r.data.data || [])).catch(() => { });
  }, []);

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!file || !form.project) return toast.error('Select a project and file');
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('title', form.title || file.name);
      fd.append('project', form.project);
      fd.append('category', form.category);
      fd.append('description', form.description);
      await api.post('/documents', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      toast.success('Document uploaded');
      setUploadModal(false);
      setFile(null);
      setForm({ title: '', project: '', category: 'Reference', description: '' });
      fetchDocs();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  const handleNewVersion = async (docId, newFile) => {
    if (!newFile) return;
    const fd = new FormData();
    fd.append('file', newFile);
    try {
      await api.post(`/documents/${docId}/versions`, fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      toast.success('New version uploaded');
      fetchDocs();
    } catch {
      toast.error('Failed to upload new version');
    }
  };

  const handleDelete = async () => {
    try {
      await api.delete(`/documents/${deleteTarget._id}`);
      toast.success('Document deleted');
      setDeleteTarget(null);
      fetchDocs();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Delete failed');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <Breadcrumbs items={[{ label: 'Documents' }]} />
          <h1 className="mt-1 text-xl sm:text-2xl font-bold">Document Management</h1>
        </div>
        <Button onClick={() => setUploadModal(true)}>
          <Upload className="w-4 h-4" /> Upload Document
        </Button>
      </div>

      <Card>
        <div className="flex flex-col sm:flex-row gap-3 mb-5">
          <select
            value={projectFilter}
            onChange={(e) => {
              setProjectFilter(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
          >
            <option value="">All Projects</option>
            {projects.map((p) => <option key={p._id} value={p._id}>{p.name}</option>)}
          </select>
        </div>

        {docs.length === 0 ? (
          <EmptyState icon={FolderOpen} title="No documents uploaded" description="Upload project specifications, designs, or contracts." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs uppercase text-slate-500">
                  <th className="py-3 pr-4">Document</th>
                  <th className="py-3 px-4">Project</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Size</th>
                  <th className="py-3 px-4">Uploaded By</th>
                  <th className="py-3 pl-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {docs.map((d) => (
                  <tr key={d._id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="py-3 pr-4">
                      <p className="font-medium">{d.title}</p>
                      <p className="text-xs text-slate-500">{d.originalName} • v{d.currentVersion}</p>
                    </td>
                    <td className="py-3 px-4">{d.project?.name || '—'}</td>
                    <td className="py-3 px-4"><Badge>{d.category}</Badge></td>
                    <td className="py-3 px-4 text-xs text-slate-500">{formatFileSize(d.size)}</td>
                    <td className="py-3 px-4 text-xs text-slate-500">
                      {d.uploadedBy?.name} • {formatDate(d.createdAt)}
                    </td>
                    <td className="py-3 pl-4">
                      <div className="flex items-center justify-end gap-1">
                        {(d.mimetype?.startsWith('image/') || d.mimetype === 'application/pdf') && (
                          <button onClick={() => setPreviewDoc(d)} className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800" title="Preview">
                            <Eye className="w-4 h-4" />
                          </button>
                        )}
                        <a href={`/api/documents/${d._id}/download`} target="_blank" rel="noreferrer" className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800" title="Download">
                          <Download className="w-4 h-4" />
                        </a>
                        <label className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer" title="Upload New Version">
                          <FilePlus2 className="w-4 h-4" />
                          <input type="file" className="hidden" onChange={(e) => handleNewVersion(d._id, e.target.files[0])} />
                        </label>
                        {(user?.role === 'admin' || user?.role === 'manager' || d.uploadedBy?._id === user?._id) && (
                          <button onClick={() => setDeleteTarget(d)} className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50" title="Delete">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination meta={meta} onPageChange={setPage} />
      </Card>

      <Modal isOpen={uploadModal} onClose={() => setUploadModal(false)} title="Upload Document">
        <form onSubmit={handleUpload} className="space-y-4">
          <div>
            <label className="block text-xs font-medium mb-1">Project *</label>
            <select required value={form.project} onChange={(e) => setForm({ ...form, project: e.target.value })} className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900">
              <option value="">Select project</option>
              {projects.map((p) => <option key={p._id} value={p._id}>{p.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Document Title *</label>
            <input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent" />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Category</label>
            <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900">
              {['Specification', 'Design', 'Contract', 'Deliverable', 'Reference', 'Other'].map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">File (PDF, Image, Office, ZIP up to 10MB) *</label>
            <input required type="file" onChange={(e) => setFile(e.target.files[0])} className="text-sm" />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setUploadModal(false)}>Cancel</Button>
            <Button type="submit" loading={uploading}>Upload</Button>
          </div>
        </form>
      </Modal>

      <Modal isOpen={Boolean(previewDoc)} onClose={() => setPreviewDoc(null)} title={previewDoc?.title || 'Preview'} size="xl">
        {previewDoc?.mimetype?.startsWith('image/') ? (
          <img src={previewDoc.url} alt={previewDoc.title} className="max-h-[70vh] mx-auto rounded-lg" />
        ) : (
          <iframe src={previewDoc?.url} title={previewDoc?.title} className="w-full h-[70vh] rounded-lg border" />
        )}
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Document"
        message={`Delete "${deleteTarget?.title}"?`}
      />
    </div>
  );
};
