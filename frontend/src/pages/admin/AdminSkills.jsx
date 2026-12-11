import { useCallback, useEffect, useState } from 'react';
import {
  Tags,
  Plus,
  Edit3,
  Trash2,
  Search,
  Save,
  X,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import adminService from '../../services/adminService';
import PageHeader from '../../components/common/PageHeader';
import EmptyState from '../../components/common/EmptyState';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import LoadingSpinner from '../../components/common/LoadingSpinner';

const CATEGORIES = [
  'Programming Languages',
  'Frontend',
  'Backend',
  'Database',
  'Cloud & DevOps',
  'Core CS & AI',
  'Tools & Testing',
  'Other',
];

function AdminSkills() {
  const [skills, setSkills] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [categoryFilter, setCategoryFilter] = useState('');
  const [query, setQuery] = useState('');

  const [newSkill, setNewSkill] = useState({
    name: '',
    category: 'Programming Languages',
    aliases: '',
  });
  const [creating, setCreating] = useState(false);

  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState({ name: '', category: '', aliases: '' });
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadSkills = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = {};
      if (categoryFilter) params.category = categoryFilter;
      if (query.trim()) params.q = query.trim();
      const res = await adminService.getSkills(params);
      setSkills(res.data?.skills || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load skills dictionary.');
    } finally {
      setLoading(false);
    }
  }, [categoryFilter, query]);

  useEffect(() => {
    loadSkills();
  }, [categoryFilter]);

  const handleAddSkill = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    if (!newSkill.name.trim()) return;

    setCreating(true);
    try {
      const res = await adminService.createSkill({
        name: newSkill.name.trim(),
        category: newSkill.category,
        aliases: newSkill.aliases
          .split(',')
          .map((a) => a.trim())
          .filter(Boolean),
      });
      if (res.data?.skill) {
        setSkills((prev) => [res.data.skill, ...prev]);
      }
      setNewSkill({ name: '', category: 'Programming Languages', aliases: '' });
      setSuccess(`Added "${res.data?.skill?.name}" to skills dictionary.`);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to add skill.');
    } finally {
      setCreating(false);
    }
  };

  const startEdit = (skill) => {
    setEditingId(skill._id);
    setEditForm({
      name: skill.name,
      category: skill.category || 'Other',
      aliases: (skill.aliases || []).join(', '),
    });
  };

  const handleSaveEdit = async (id) => {
    setError('');
    setSuccess('');
    try {
      const res = await adminService.updateSkill(id, {
        name: editForm.name.trim(),
        category: editForm.category,
        aliases: editForm.aliases
          .split(',')
          .map((a) => a.trim())
          .filter(Boolean),
      });
      if (res.data?.skill) {
        setSkills((prev) => prev.map((s) => (s._id === id ? res.data.skill : s)));
      }
      setEditingId(null);
      setSuccess('Skill updated successfully.');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update skill.');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setError('');
    setSuccess('');
    try {
      await adminService.deleteSkill(deleteTarget._id);
      setSkills((prev) => prev.filter((s) => s._id !== deleteTarget._id));
      setSuccess(`Removed "${deleteTarget.name}" from skills dictionary.`);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete skill.');
    } finally {
      setDeleting(false);
      setDeleteTarget(null);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Skills Dictionary"
        description="Manage canonical technical skills and aliases used by resume parsing and job matching."
      />

      {/* Add New Skill */}
      <form
        onSubmit={handleAddSkill}
        className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-3"
      >
        <h2 className="text-sm font-bold text-slate-900">Add Canonical Skill</h2>
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <input
            required
            value={newSkill.name}
            onChange={(e) => setNewSkill((p) => ({ ...p, name: e.target.value }))}
            placeholder="Skill name (e.g. FastAPI)"
            className="rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
          />
          <select
            value={newSkill.category}
            onChange={(e) => setNewSkill((p) => ({ ...p, category: e.target.value }))}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
          >
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <input
            value={newSkill.aliases}
            onChange={(e) => setNewSkill((p) => ({ ...p, aliases: e.target.value }))}
            placeholder="Aliases (comma-separated, e.g. fast api)"
            className="rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
          />
          <button
            type="submit"
            disabled={creating}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{creating ? 'Adding...' : 'Add Skill'}</span>
          </button>
        </div>
      </form>

      {/* Filter Bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          loadSkills();
        }}
        className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs flex flex-col sm:flex-row gap-3"
      >
        <div className="flex-1 flex items-center gap-2 rounded-xl border border-slate-300 px-3 py-2">
          <Search className="w-4 h-4 text-slate-400 shrink-0" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search skills or aliases..."
            className="w-full text-sm focus:outline-none"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
        >
          <option value="">All Categories</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <button
          type="submit"
          className="rounded-xl bg-slate-900 px-5 py-2 text-sm font-semibold text-white hover:bg-slate-800 cursor-pointer"
        >
          Search
        </button>
      </form>

      {error && (
        <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-700">
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-sm text-emerald-700">
          <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{success}</span>
        </div>
      )}

      {loading ? (
        <LoadingSpinner label="Loading skills dictionary..." />
      ) : skills.length === 0 ? (
        <EmptyState
          icon={Tags}
          title="No Matching Skills"
          description="Try clearing your search or category filter."
        />
      ) : (
        <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3.5">Canonical Name</th>
                <th className="px-5 py-3.5">Category</th>
                <th className="px-5 py-3.5">Aliases</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {skills.map((skill) => {
                const isEditing = editingId === skill._id;
                return (
                  <tr key={skill._id} className="hover:bg-slate-50/60">
                    <td className="px-5 py-3 font-semibold text-slate-900">
                      {isEditing ? (
                        <input
                          value={editForm.name}
                          onChange={(e) => setEditForm((p) => ({ ...p, name: e.target.value }))}
                          className="rounded-lg border border-slate-300 px-2.5 py-1 text-xs"
                        />
                      ) : (
                        skill.name
                      )}
                    </td>
                    <td className="px-5 py-3 text-xs text-slate-600">
                      {isEditing ? (
                        <select
                          value={editForm.category}
                          onChange={(e) => setEditForm((p) => ({ ...p, category: e.target.value }))}
                          className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs"
                        >
                          {CATEGORIES.map((c) => (
                            <option key={c} value={c}>
                              {c}
                            </option>
                          ))}
                        </select>
                      ) : (
                        skill.category
                      )}
                    </td>
                    <td className="px-5 py-3 text-xs text-slate-500">
                      {isEditing ? (
                        <input
                          value={editForm.aliases}
                          onChange={(e) => setEditForm((p) => ({ ...p, aliases: e.target.value }))}
                          className="w-full rounded-lg border border-slate-300 px-2.5 py-1 text-xs"
                        />
                      ) : (skill.aliases || []).length > 0 ? (
                        skill.aliases.join(', ')
                      ) : (
                        <span className="text-slate-400">None</span>
                      )}
                    </td>
                    <td className="px-5 py-3 text-right">
                      {isEditing ? (
                        <div className="inline-flex gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleSaveEdit(skill._id)}
                            className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-2.5 py-1 text-xs font-semibold text-white cursor-pointer"
                          >
                            <Save className="w-3.5 h-3.5" />
                            <span>Save</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-600 cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <div className="inline-flex gap-2">
                          <button
                            type="button"
                            onClick={() => startEdit(skill)}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(skill)}
                            className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Skill Entry?"
        message={`Remove "${deleteTarget?.name}" from the canonical skill dictionary?`}
        confirmText="Delete Skill"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}

export default AdminSkills;
