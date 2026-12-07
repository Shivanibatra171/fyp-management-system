import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import api, { getCachedData, swrGet } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import {
  FileText,
  Cpu,
  AlertTriangle,
  CheckCircle2,
  ArrowRight,
  Loader2,
  Search,
  UserCheck,
  Info,
  ShieldAlert,
  Layers,
  History,
} from 'lucide-react';

const ProposalSubmission = () => {
  const { toast } = useToast();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    title: '',
    abstract: '',
    domain: 'Artificial Intelligence',
    technologies: '',
    groupMembers: '',
    supervisor: '',
  });

  const initialProjectCache = getCachedData('/student/my-project');
  const initialSupervisorsCache = getCachedData('/student/supervisors');

  const [supervisors, setSupervisors] = useState(() => initialSupervisorsCache?.supervisors || []);
  const [existingProposal, setExistingProposal] = useState(() => initialProjectCache?.proposal || null);
  const [checkingExisting, setCheckingExisting] = useState(!initialProjectCache);

  // Submit state
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  // 1. Check if student already has an active proposal & fetch supervisor list only when needed
  useEffect(() => {
    let active = true;
    swrGet('/student/my-project', {
      onData: (resData) => {
        if (!active || !resData?.success) return;
        const prop = resData.proposal || null;
        setExistingProposal(prop);
        setCheckingExisting(false);
        if (!prop) {
          swrGet('/student/supervisors', {
            ttlMs: 60000,
            onData: (supData) => {
              if (active && supData?.supervisors) {
                setSupervisors(supData.supervisors);
              }
            },
          });
        }
      },
      onError: (err) => {
        console.warn('Initialization error:', err.message);
        if (active) setCheckingExisting(false);
      },
    }).finally(() => {
      if (active) setCheckingExisting(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setError('');
  };

  // Final Submit
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!formData.title.trim() || !formData.abstract.trim()) {
      setError('Please provide both proposal title and detailed abstract.');
      toast.error('Title and abstract are required.');
      return;
    }

    try {
      setSubmitting(true);
      const res = await api.post('/student/proposals', {
        title: formData.title.trim(),
        abstract: formData.abstract.trim(),
        domain: formData.domain.trim(),
        technologies: formData.technologies
          .split(/[,;|]/)
          .map((t) => t.trim())
          .filter((t) => t.length > 0),
        groupMembers: formData.groupMembers
          ? formData.groupMembers
              .split(/[,;|]/)
              .map((m) => ({ name: m.trim(), studentId: '', email: '' }))
              .filter((m) => m.name.length > 0)
          : [],
        supervisor: formData.supervisor || undefined,
      });

      if (res.data?.success) {
        toast.success(res.data.message || 'Proposal submitted successfully!');
        setExistingProposal(res.data.proposal);
      }
    } catch (err) {
      const msg = err.response?.data?.message || err.message || 'Failed to submit proposal.';
      setError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  if (checkingExisting) {
    return (
      <div className="flex flex-col items-center justify-center py-24 space-y-4 text-center">
        <Loader2 className="w-10 h-10 animate-spin text-[#176B55]" />
        <p className="text-sm font-semibold text-[#64748b]">Verifying proposal status...</p>
      </div>
    );
  }

  // If student already has an active or submitted proposal
  if (existingProposal && ['pending', 'approved'].includes(existingProposal.status)) {
    return (
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="bg-white border border-[#e2e8f0] rounded-3xl p-8 sm:p-10 shadow-sm space-y-6">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-amber-50 rounded-2xl border border-amber-200">
              <CheckCircle2 className="w-8 h-8 text-amber-700" />
            </div>
            <div>
              <h1 className="text-2xl font-extrabold text-[#0B3F32]">
                Proposal Already Active
              </h1>
              <p className="text-sm text-[#64748b] mt-0.5">
                You have already submitted an FYP proposal that is currently{' '}
                <span className="font-bold uppercase text-[#115443]">
                  {existingProposal.status}
                </span>.
              </p>
            </div>
          </div>

          <div className="p-6 bg-[#e6f4f0] rounded-2xl border border-[#b8ded4] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-[#64748b]">
                Active Proposal Title
              </span>
              <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase ${
                existingProposal.status === 'approved'
                  ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                  : 'bg-amber-100 text-amber-800 border border-amber-300'
              }`}>
                Status: {existingProposal.status}
              </span>
            </div>
            <h2 className="text-xl font-bold text-[#0B3F32]">
              {existingProposal.title}
            </h2>
            <p className="text-sm text-[#334155] leading-relaxed">
              {existingProposal.abstract}
            </p>
            <div className="pt-2 flex flex-wrap gap-4 text-xs font-medium text-[#64748b]">
              <div><strong className="text-[#0B3F32]">Domain:</strong> {existingProposal.domain}</div>
              <div><strong className="text-[#0B3F32]">Supervisor:</strong> {existingProposal.supervisor?.name || 'Dr. Khursheed'}</div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 pt-2">
            <Link
              to="/student/project-status"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#0B3F32] text-[#e6f4f0] font-semibold text-sm hover:bg-[#093328] shadow-md transition"
            >
              <span>View Full Project Status</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/student/documents"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-white border border-[#e2e8f0] text-[#334155] font-semibold text-sm hover:bg-[#e6f4f0] transition"
            >
              <span>Upload Milestone Deliverables</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      
      {/* Header */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0B3F32] flex items-center gap-3">
          <FileText className="w-7 h-7 text-[#176B55]" />
          Submit FYP Proposal
        </h1>
        <p className="text-[#64748b] text-sm mt-1">
          Draft your Final Year Project proposal and submit it to your assigned supervisor for review and topic originality evaluation.
        </p>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 shrink-0 text-rose-600 mt-0.5" />
          <div>
            <div className="font-bold">Error Notification</div>
            <div className="mt-0.5">{error}</div>
          </div>
        </div>
      )}

      {/* Main Submission Form */}
      <form onSubmit={handleSubmit} className="bg-white border border-[#e2e8f0] rounded-3xl p-6 sm:p-8 shadow-sm space-y-6">
        
        {/* Title */}
        <div>
          <label className="block text-xs font-bold text-[#64748b] uppercase tracking-wider mb-2">
            Project Proposal Title <span className="text-rose-500">*</span>
          </label>
          <input
            type="text"
            name="title"
            value={formData.title}
            onChange={handleChange}
            placeholder="e.g., Autonomous Drone Delivery Navigation with Deep Reinforcement Learning"
            className="w-full px-4 py-3 rounded-xl border border-[#e2e8f0] bg-[#f8fafc] text-[#0B3F32] text-sm focus:outline-none focus:ring-2 focus:ring-[#176B55] focus:bg-white transition"
            required
          />
        </div>

        {/* Domain & Supervisor */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <label className="block text-xs font-bold text-[#64748b] uppercase tracking-wider mb-2">
              Domain / Specialization <span className="text-rose-500">*</span>
            </label>
            <select
              name="domain"
              value={formData.domain}
              onChange={handleChange}
              className="w-full px-4 py-3 rounded-xl border border-[#e2e8f0] bg-[#f8fafc] text-[#0B3F32] text-sm focus:outline-none focus:ring-2 focus:ring-[#176B55] focus:bg-white transition"
            >
              <option value="Artificial Intelligence">Artificial Intelligence & Deep Learning</option>
              <option value="Web & Cloud Computing">Web & Cloud Computing</option>
              <option value="Cybersecurity">Cybersecurity & Network Defense</option>
              <option value="Internet of Things (IoT)">Internet of Things (IoT)</option>
              <option value="Mobile Application">Mobile Application Engineering</option>
              <option value="Blockchain & FinTech">Blockchain & FinTech</option>
              <option value="Computer Vision">Computer Vision & Medical Imaging</option>
              <option value="Bioinformatics">Bioinformatics & Computational Biology</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#64748b] uppercase tracking-wider mb-2">
              Select Desired Supervisor
            </label>
            <select
              name="supervisor"
              value={formData.supervisor}
              onChange={handleChange}
              className="w-full px-4 py-3 rounded-xl border border-[#e2e8f0] bg-[#f8fafc] text-[#0B3F32] text-sm focus:outline-none focus:ring-2 focus:ring-[#176B55] focus:bg-white transition"
            >
              <option value="">-- Faculty Supervisor (Auto / Assigned) --</option>
              {supervisors.map((s) => (
                <option key={s._id} value={s._id}>
                  {s.name} ({s.designation || 'Faculty'} - {s.department || 'CS'})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Abstract */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="block text-xs font-bold text-[#64748b] uppercase tracking-wider">
              Project Abstract / Summary <span className="text-rose-500">*</span>
            </label>
            <span className="text-xs text-[#64748b]">
              Minimum 50 words recommended
            </span>
          </div>
          <textarea
            name="abstract"
            rows="5"
            value={formData.abstract}
            onChange={handleChange}
            placeholder="Describe the problem statement, objectives, proposed methodology, technical architecture, and expected outcomes..."
            className="w-full px-4 py-3 rounded-xl border border-[#e2e8f0] bg-[#f8fafc] text-[#0B3F32] text-sm focus:outline-none focus:ring-2 focus:ring-[#176B55] focus:bg-white transition"
            required
          />
        </div>

        {/* Technologies & Group Members */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <label className="block text-xs font-bold text-[#64748b] uppercase tracking-wider mb-2">
              Technologies / Tools (Comma-separated)
            </label>
            <input
              type="text"
              name="technologies"
              value={formData.technologies}
              onChange={handleChange}
              placeholder="e.g., PyTorch, React, Node.js, ROS, OpenCV"
              className="w-full px-4 py-3 rounded-xl border border-[#e2e8f0] bg-[#f8fafc] text-[#0B3F32] text-sm focus:outline-none focus:ring-2 focus:ring-[#176B55] focus:bg-white transition"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[#64748b] uppercase tracking-wider mb-2">
              Team / Group Members (Comma-separated)
            </label>
            <input
              type="text"
              name="groupMembers"
              value={formData.groupMembers}
              onChange={handleChange}
              placeholder="e.g., Ali Ahmed, Bilal Khan"
              className="w-full px-4 py-3 rounded-xl border border-[#e2e8f0] bg-[#f8fafc] text-[#0B3F32] text-sm focus:outline-none focus:ring-2 focus:ring-[#176B55] focus:bg-white transition"
            />
          </div>
        </div>

        {/* Confidential Supervisor Screening Notice */}
        <div className="p-5 rounded-2xl bg-[#0B3F32] text-[#e6f4f0] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-md">
          <div className="space-y-1">
            <div className="flex items-center gap-2 font-bold text-sm text-[#e6f4f0]">
              <UserCheck className="w-4 h-4 text-[#228c70]" />
              <span>Supervisor Originality & Scope Review</span>
            </div>
            <p className="text-xs text-emerald-100/80 max-w-2xl">
              Once submitted, your supervisor will evaluate your proposal originality against department archives and send direct feedback if any topic changes are required.
            </p>
          </div>
        </div>

        {/* Final Submission Button */}
        <div className="pt-4 border-t border-[#e2e8f0] flex items-center justify-end gap-4">
          <button
            type="submit"
            disabled={submitting}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-8 py-3.5 rounded-xl bg-[#0B3F32] hover:bg-[#093328] text-[#e6f4f0] font-bold text-sm shadow-md transition disabled:opacity-50"
          >
            {submitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Submitting Proposal...</span>
              </>
            ) : (
              <>
                <span>Submit Final Proposal to Supervisor</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </div>

      </form>

    </div>
  );
};

export default ProposalSubmission;
