import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api, { getCachedData, swrGet } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import {
  Cpu,
  Search,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  ShieldCheck,
  BarChart3,
  FolderKanban,
  ArrowRight,
  Play,
  Pause,
  RotateCcw,
  Database,
  Loader2,
  MessageSquare,
  Send,
  X,
  FileCheck,
  Users,
} from 'lucide-react';

const SupervisorAiSimilarityDashboard = () => {
  const { toast } = useToast();

  const initialCached = getCachedData('/supervisor/ai-similarity/overview');
  const [loading, setLoading] = useState(!initialCached);
  const [scanning, setScanning] = useState(false);
  const [activeTab, setActiveTab] = useState('overview'); // 'overview' | 'proposals' | 'scanner' | 'domains'

  // Live timer widget state matching AdminDashboard
  const [seconds, setSeconds] = useState(1425);
  const [isTimerRunning, setIsTimerRunning] = useState(true);

  // Backend data
  const [corpusTotal, setCorpusTotal] = useState(() => initialCached?.corpusTotal || 87);
  const [domainBreakdown, setDomainBreakdown] = useState(() => initialCached?.domainBreakdown || []);
  const [proposals, setProposals] = useState(() => initialCached?.proposals || []);

  // On-demand scanner state
  const [scanTitle, setScanTitle] = useState('');
  const [scanAbstract, setScanAbstract] = useState('');
  const [scanResult, setScanResult] = useState(null);

  // Feedback modal state
  const [feedbackProposal, setFeedbackProposal] = useState(null);
  const [feedbackText, setFeedbackText] = useState('');
  const [feedbackStatus, setFeedbackStatus] = useState('changes_requested');
  const [sendingFeedback, setSendingFeedback] = useState(false);

  useEffect(() => {
    let interval = null;
    if (isTimerRunning) {
      interval = setInterval(() => setSeconds((prev) => prev + 1), 1000);
    }
    return () => clearInterval(interval);
  }, [isTimerRunning]);

  const formatTimer = (totalSeconds) => {
    const hrs = String(Math.floor(totalSeconds / 3600)).padStart(2, '0');
    const mins = String(Math.floor((totalSeconds % 3600) / 60)).padStart(2, '0');
    const secs = String(totalSeconds % 60).padStart(2, '0');
    return `${hrs}:${mins}:${secs}`;
  };

  const fetchOverview = async (force = false) => {
    await swrGet('/supervisor/ai-similarity/overview', {
      force,
      ttlMs: 30000,
      onData: (resData) => {
        if (resData?.success) {
          setCorpusTotal(resData.corpusTotal || 87);
          setDomainBreakdown(resData.domainBreakdown || []);
          setProposals(resData.proposals || []);
        }
        setLoading(false);
      },
      onError: (err) => {
        console.warn('Could not load supervisor AI similarity overview:', err?.message);
        toast.error('Failed to load AI similarity screening data.');
        setLoading(false);
      },
    });
  };

  useEffect(() => {
    fetchOverview(false);
  }, []);

  const handleRunSimilarityScan = async (e) => {
    if (e) e.preventDefault();
    if (!scanTitle.trim() && !scanAbstract.trim()) {
      toast.warning('Please enter a project title or abstract to scan.');
      return;
    }

    try {
      setScanning(true);
      const res = await api.post('/supervisor/check-similarity', {
        title: scanTitle.trim() || 'Proposal Screening Check',
        abstract: scanAbstract.trim() || scanTitle.trim(),
      });

      if (res.data?.success && res.data.data) {
        setScanResult(res.data.data);
        if (res.data.data.hasWarning) {
          toast.warning(`High overlap (${res.data.data.maxSimilarity}%) detected! Consider requesting revisions.`);
        } else {
          toast.success(`Scan complete across ${res.data.data.totalCompared || corpusTotal} projects.`);
        }
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to run similarity scan.');
    } finally {
      setScanning(false);
    }
  };

  const handleInspectProposalInScanner = (prop) => {
    setScanTitle(prop.title);
    setScanAbstract(prop.abstract);
    setScanResult({
      maxSimilarity: prop.similarityScore || 0,
      hasWarning: prop.similarityWarning || prop.similarityScore >= 70,
      warningMessage:
        prop.similarityScore >= 70
          ? `High semantic similarity (${prop.similarityScore}%) detected with existing FYPs.`
          : 'Review matched projects below and send feedback to the student.',
      topMatches: prop.topMatches || [],
      totalCompared: corpusTotal,
    });
    setActiveTab('scanner');
  };

  const openFeedbackModal = (prop) => {
    const topMatch = prop.topMatches?.[0];
    const sim = Math.round((prop.similarityScore || 0) * 10) / 10;
    let defaultMsg = '';
    if (sim >= 70) {
      defaultMsg = `Your proposed project has high similarity (${sim}%) with an existing FYP ("${topMatch?.title || 'Archived FYP'}"). Please revise your project scope and add unique technical contributions.`;
      setFeedbackStatus('changes_requested');
    } else if (sim >= 40) {
      defaultMsg = `Your proposal shows moderate overlap (${sim}%) with "${topMatch?.title || 'an existing FYP'}". Please clarify how your methodology and deliverables differ from prior work.`;
      setFeedbackStatus('changes_requested');
    } else {
      defaultMsg = `Topic originality verified (${sim}% similarity). Your proposal is unique and ready for the next milestone.`;
      setFeedbackStatus('pending');
    }

    setFeedbackProposal(prop);
    setFeedbackText(defaultMsg);
  };

  const handleSendFeedback = async (e) => {
    e.preventDefault();
    if (!feedbackProposal || !feedbackText.trim()) {
      toast.warning('Please enter feedback remarks for the student.');
      return;
    }

    try {
      setSendingFeedback(true);
      const res = await api.post('/supervisor/feedback', {
        proposalId: feedbackProposal._id,
        content: feedbackText.trim(),
        milestoneKey: 'proposal',
        feedbackType: 'proposal_feedback',
        status: feedbackStatus,
      });

      if (res.data?.success) {
        toast.success(`Feedback sent directly to ${feedbackProposal.submittedBy?.name || 'Student'}!`);
        setFeedbackProposal(null);
        setFeedbackText('');
        fetchOverview();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to send feedback.');
    } finally {
      setSendingFeedback(false);
    }
  };

  const flaggedCount = proposals.filter((p) => (p.similarityScore || 0) >= 40).length;
  const highRiskCount = proposals.filter((p) => (p.similarityScore || 0) >= 70).length;
  const avgSim =
    proposals.length > 0
      ? Math.round(proposals.reduce((sum, p) => sum + (p.similarityScore || 0), 0) / proposals.length)
      : 28;
  const uniquenessRate = Math.max(0, 100 - avgSim);

  const shortLabels = {
    'Artificial Intelligence': 'AI',
    'Web Application': 'Web',
    'Mobile Application': 'Mob',
    FinTech: 'Fin',
    'E-Commerce': 'ECom',
    Blockchain: 'Block',
    Healthcare: 'Med',
    'Data Analysis': 'Data',
    Cybersecurity: 'Sec',
    Education: 'Edu',
    Agriculture: 'Agri',
  };

  const barColors = [
    'bg-[#0d3b2e]',
    'bg-[#176B55]',
    'bg-emerald-600',
    'bg-emerald-500',
    'bg-emerald-400',
    'bg-teal-500',
    'bg-emerald-300',
  ];

  const chartDomains = (
    domainBreakdown.length > 0
      ? domainBreakdown.slice(0, 7)
      : [
          { domain: 'Artificial Intelligence', count: 47 },
          { domain: 'Web Application', count: 12 },
          { domain: 'FinTech', count: 5 },
          { domain: 'Mobile Application', count: 4 },
          { domain: 'E-Commerce', count: 4 },
          { domain: 'Blockchain', count: 4 },
          { domain: 'Healthcare', count: 4 },
        ]
  ).map((d, idx) => ({
    label: shortLabels[d.domain] || d.domain.slice(0, 4),
    full: d.domain,
    count: d.count,
    color: barColors[idx % barColors.length],
  }));

  const maxDomainCount = Math.max(...chartDomains.map((d) => d.count), 1);

  const getSimilarityBadgeStyle = (score) => {
    if (score >= 70) return 'bg-rose-50 text-rose-700 border-rose-200';
    if (score >= 40) return 'bg-amber-50 text-amber-800 border-amber-200';
    return 'bg-emerald-50 text-[#0d3b2e] border-emerald-200';
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12 font-sans">
      
      {/* Top Header Bar matching AdminDashboard */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-3xl border border-gray-200 shadow-xs">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-gray-900 tracking-tight flex items-center gap-2.5">
            <span>AI Similarity Detection</span>
            <span className="text-xs font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-emerald-50 text-[#0d3b2e] border border-emerald-200">
              Confidential Supervisor Gate • {corpusTotal} FYPs
            </span>
          </h1>
          <p className="text-gray-500 text-xs sm:text-sm mt-1">
            Screen student proposals against {corpusTotal} archived projects privately and send revision feedback directly to students.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setActiveTab('proposals')}
            className="px-4 py-2.5 rounded-xl bg-[#0d3b2e] hover:bg-[#08281d] text-white font-bold text-xs flex items-center gap-2 transition shadow-md shadow-emerald-950/20 active:scale-[0.99] cursor-pointer"
          >
            <Users className="w-4 h-4" />
            <span>Screen Student Proposals</span>
          </button>

          <Link
            to="/supervisor/proposals"
            className="px-4 py-2.5 rounded-xl bg-white hover:bg-gray-50 text-gray-700 border border-gray-200 font-bold text-xs flex items-center gap-2 transition shadow-xs cursor-pointer"
          >
            <FileCheck className="w-4 h-4 text-[#176B55]" />
            <span>Proposal Approvals</span>
          </Link>
        </div>
      </div>

      {/* View Switcher Tabs matching AdminDashboard */}
      <div className="flex items-center gap-2 border-b border-gray-200 pb-2 overflow-x-auto">
        {[
          { id: 'overview', label: 'Overview Dashboard', icon: BarChart3 },
          { id: 'proposals', label: 'Student Proposals Screening', icon: FolderKanban },
          { id: 'scanner', label: 'Live Semantic Scanner', icon: Cpu },
          { id: 'domains', label: 'Corpus Analytics', icon: Database },
        ].map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition whitespace-nowrap cursor-pointer ${
                activeTab === tab.id
                  ? 'bg-[#0d3b2e] text-white shadow-sm'
                  : 'bg-white text-gray-600 hover:text-gray-900 border border-gray-200 hover:border-gray-300'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* OVERVIEW DASHBOARD (Exact AdminDashboard Layout) */}
      {activeTab === 'overview' && (
        <div className="space-y-6 animate-in fade-in">
          
          {/* Row 1: Top 4 Stat Metric Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            
            {/* Card 1: Indexed Corpus Records (Featured #0d3b2e) */}
            <div className="rounded-2xl p-5 bg-[#0d3b2e] text-white shadow-md shadow-emerald-950/20 relative overflow-hidden flex flex-col justify-between min-h-[135px]">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-emerald-100/90 tracking-wide">
                  Indexed FYP Corpus
                </span>
                <span className="w-7 h-7 rounded-lg bg-white/10 flex items-center justify-center text-white">
                  <Database className="w-4 h-4" />
                </span>
              </div>
              <div className="my-2">
                <div className="text-3xl sm:text-4xl font-black text-white tracking-tight">
                  {corpusTotal}
                </div>
              </div>
              <div className="text-[11px] font-medium text-emerald-300 flex items-center gap-1">
                <span>Confidential supervisor screening index</span>
              </div>
            </div>

            {/* Card 2: Proposals Screened */}
            <div className="rounded-2xl p-5 bg-white border border-gray-200 shadow-xs flex flex-col justify-between min-h-[135px] hover:border-emerald-300 transition">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-gray-500 tracking-wide">
                  Student Proposals
                </span>
                <span className="w-7 h-7 rounded-lg bg-emerald-50 text-[#176B55] flex items-center justify-center">
                  <FolderKanban className="w-4 h-4" />
                </span>
              </div>
              <div className="my-2">
                <div className="text-3xl sm:text-4xl font-black text-gray-900 tracking-tight">
                  {loading ? '...' : proposals.length}
                </div>
              </div>
              <div className="text-[11px] font-medium text-gray-500">
                Assigned & incoming proposals screened
              </div>
            </div>

            {/* Card 3: Overlap / Flagged Proposals */}
            <div className="rounded-2xl p-5 bg-white border border-gray-200 shadow-xs flex flex-col justify-between min-h-[135px] hover:border-emerald-300 transition">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-gray-500 tracking-wide">
                  Flagged Overlaps (&ge;40%)
                </span>
                <span className="w-7 h-7 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center">
                  <AlertTriangle className="w-4 h-4" />
                </span>
              </div>
              <div className="my-2">
                <div className="text-3xl sm:text-4xl font-black text-gray-900 tracking-tight">
                  {loading ? '...' : flaggedCount}
                </div>
              </div>
              <div className="text-[11px] font-medium text-amber-700 font-semibold">
                {highRiskCount} high-risk (&ge;70%) requiring feedback
              </div>
            </div>

            {/* Card 4: Threshold Limit */}
            <div className="rounded-2xl p-5 bg-white border border-gray-200 shadow-xs flex flex-col justify-between min-h-[135px] hover:border-emerald-300 transition">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-gray-500 tracking-wide">
                  Similarity Threshold
                </span>
                <span className="w-7 h-7 rounded-lg bg-emerald-50 text-[#176B55] flex items-center justify-center">
                  <ShieldCheck className="w-4 h-4" />
                </span>
              </div>
              <div className="my-2">
                <div className="text-3xl sm:text-4xl font-black text-[#176B55] tracking-tight">
                  70%
                </div>
              </div>
              <div className="text-[11px] font-medium text-gray-500">
                Faculty originality cutoff limit
              </div>
            </div>

          </div>

          {/* Row 2: Corpus Pill Bar Chart + Guidance Card + Student Screening Queue */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            
            {/* Col 1 (Col-span 5): Corpus Analytics */}
            <div className="lg:col-span-5 bg-white border border-gray-200 rounded-3xl p-6 shadow-xs flex flex-col justify-between">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="font-extrabold text-base text-gray-900">Corpus Analytics</h3>
                  <p className="text-xs text-gray-500 mt-0.5">Indexed FYP distribution across domains</p>
                </div>
                <span className="text-[11px] font-bold text-[#0d3b2e] bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
                  {corpusTotal} Total Records
                </span>
              </div>

              <div className="h-44 flex items-end justify-between gap-3 px-2 pt-4 pb-2 border-b border-gray-100">
                {chartDomains.map((item) => (
                  <div key={item.full} className="flex-1 flex flex-col items-center gap-2 group relative">
                    <div className="opacity-0 group-hover:opacity-100 transition-opacity absolute -top-8 px-2 py-1 bg-gray-900 text-white text-[10px] rounded-md whitespace-nowrap z-20 pointer-events-none shadow-md">
                      {item.full}: {item.count}
                    </div>
                    <div className="w-full max-w-[28px] h-32 flex items-end justify-center bg-gray-100 rounded-full p-0.5">
                      <div
                        className={`w-full rounded-full ${item.color} transition-all duration-700`}
                        style={{ height: `${Math.max(15, Math.round((item.count / maxDomainCount) * 100))}%` }}
                      />
                    </div>
                    <span className="text-[11px] font-bold text-gray-600 mt-1">{item.label}</span>
                  </div>
                ))}
              </div>

              <div className="pt-3 flex items-center justify-between text-xs text-gray-500">
                <span>Top: {chartDomains[0]?.full} ({chartDomains[0]?.count})</span>
                <span>{chartDomains[1]?.full} ({chartDomains[1]?.count})</span>
              </div>
            </div>

            {/* Col 2 (Col-span 3): Confidential Screening Protocol */}
            <div className="lg:col-span-3 bg-white border border-gray-200 rounded-3xl p-6 shadow-xs flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-gray-400 mb-3">
                  <Sparkles className="w-4 h-4 text-[#176B55]" />
                  <span>Privacy Protocol</span>
                </div>
                <h4 className="font-extrabold text-base text-gray-900 leading-snug">
                  Supervisor-Only Match Inspection
                </h4>
                <p className="text-xs text-gray-500 mt-2 leading-relaxed">
                  Other students&apos; matched titles and abstracts are kept strictly confidential here. Review overlaps and message the student directly.
                </p>
                <div className="mt-4 p-3 rounded-2xl bg-gray-50 border border-gray-200 text-xs">
                  <div className="font-bold text-gray-800">TF-IDF Semantic + Keywords</div>
                  <div className="text-[11px] text-gray-500">Send feedback in 1 click</div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setActiveTab('proposals')}
                className="w-full mt-4 py-2.5 px-4 rounded-xl bg-[#0d3b2e] hover:bg-[#08281d] text-white font-bold text-xs flex items-center justify-center gap-2 shadow-sm transition active:scale-[0.99] cursor-pointer"
              >
                <span>Review Student Matches</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Col 3 (Col-span 4): Student Proposal Screening Activity List */}
            <div className="lg:col-span-4 bg-white border border-gray-200 rounded-3xl p-6 shadow-xs flex flex-col justify-between">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-extrabold text-base text-gray-900">Student Proposals Queue</h3>
                <button
                  onClick={() => setActiveTab('proposals')}
                  className="text-xs font-bold text-[#0d3b2e] hover:underline cursor-pointer"
                >
                  View All &rarr;
                </button>
              </div>

              <div className="space-y-2.5">
                {proposals.length > 0 ? (
                  proposals.slice(0, 4).map((prop) => {
                    const sim = Math.round((prop.similarityScore || 0) * 10) / 10;
                    return (
                      <div
                        key={prop._id}
                        className="p-2.5 rounded-xl border border-gray-100 hover:border-emerald-200 bg-gray-50/50 flex items-center justify-between gap-2 transition"
                      >
                        <div className="truncate pr-2 flex-1">
                          <div className="text-xs font-bold text-gray-900 truncate">{prop.title}</div>
                          <div className="text-[10px] text-gray-500 truncate">
                            {prop.submittedBy?.name || 'Student'} • Top match: {prop.topMatches?.[0]?.title || 'None'}
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${getSimilarityBadgeStyle(sim)}`}>
                            {sim}%
                          </span>
                          <button
                            onClick={() => openFeedbackModal(prop)}
                            className="px-2 py-1 rounded-lg bg-[#0d3b2e] text-white text-[10px] font-bold hover:bg-[#176B55] transition cursor-pointer"
                            title="Send Feedback to Student"
                          >
                            Feedback
                          </button>
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <div className="py-8 text-center text-xs text-gray-500">
                    No pending student proposals to screen.
                  </div>
                )}
              </div>

              <div className="pt-2 text-[11px] text-gray-400 text-center">
                Click Feedback to notify student about project overlap
              </div>
            </div>

          </div>

          {/* Row 3: Quick Scanner Form + Circular Uniqueness Gauge + Dark Green Engine Widget */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            
            {/* Col 1 (Col-span 5): Quick AI Similarity Check Input Card */}
            <div className="lg:col-span-5 bg-white border border-gray-200 rounded-3xl p-6 shadow-xs flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <h3 className="font-extrabold text-base text-gray-900">Quick Proposal Scanner</h3>
                    <p className="text-xs text-gray-500">Check any topic against {corpusTotal} archived FYPs</p>
                  </div>
                  <Cpu className="w-5 h-5 text-[#176B55]" />
                </div>

                <form onSubmit={handleRunSimilarityScan} className="space-y-3 mt-3">
                  <input
                    type="text"
                    value={scanTitle}
                    onChange={(e) => setScanTitle(e.target.value)}
                    placeholder="Enter student proposal title to verify..."
                    className="w-full px-3.5 py-2 rounded-xl bg-gray-50 border border-gray-200 text-xs text-gray-900 placeholder:text-gray-400 focus:outline-none focus:border-[#176B55]"
                  />
                  <textarea
                    rows={3}
                    value={scanAbstract}
                    onChange={(e) => setScanAbstract(e.target.value)}
                    placeholder="Paste abstract or project description..."
                    className="w-full px-3.5 py-2 rounded-xl bg-gray-50 border border-gray-200 text-xs text-gray-900 placeholder:text-gray-400 focus:outline-none focus:border-[#176B55] resize-none"
                  />
                  <button
                    type="submit"
                    disabled={scanning}
                    className="w-full py-2.5 px-4 rounded-xl bg-[#176B55] hover:bg-[#0B3F32] text-white font-bold text-xs flex items-center justify-center gap-2 transition shadow-sm cursor-pointer disabled:opacity-50"
                  >
                    {scanning ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
                    <span>{scanning ? 'Scanning Corpus...' : 'Run AI Similarity Detection'}</span>
                  </button>
                </form>
              </div>
            </div>

            {/* Col 2 (Col-span 3): Circular Uniqueness Gauge */}
            <div className="lg:col-span-3 bg-white border border-gray-200 rounded-3xl p-6 shadow-xs flex flex-col items-center justify-between text-center">
              <div>
                <h3 className="font-extrabold text-base text-gray-900">Roster Originality</h3>
                <p className="text-xs text-gray-500 mt-0.5">Average cohort uniqueness rate</p>
              </div>

              <div className="relative my-4 flex items-center justify-center">
                <svg className="w-36 h-36 transform -rotate-90" viewBox="0 0 100 100">
                  <circle cx="50" cy="50" r="40" stroke="#e2e8f0" strokeWidth="10" fill="transparent" />
                  <circle
                    cx="50"
                    cy="50"
                    r="40"
                    stroke="#0d3b2e"
                    strokeWidth="10"
                    strokeDasharray={2 * Math.PI * 40}
                    strokeDashoffset={2 * Math.PI * 40 * (1 - uniquenessRate / 100)}
                    strokeLinecap="round"
                    fill="transparent"
                    className="transition-all duration-1000 ease-out"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-3xl font-black text-gray-900 tracking-tight">{uniquenessRate}%</span>
                  <span className="text-[10px] font-bold uppercase text-emerald-700">Unique Avg</span>
                </div>
              </div>

              <p className="text-xs text-gray-500">
                Average similarity: <strong>{avgSim}%</strong> (Limit: 70%)
              </p>
            </div>

            {/* Col 3 (Col-span 4): Dark Green AI Engine Widget matching AdminDashboard */}
            <div className="lg:col-span-4 rounded-3xl p-6 bg-gradient-to-br from-[#0d3b2e] via-[#093226] to-[#041d15] text-white shadow-lg shadow-emerald-950/20 border border-emerald-800/40 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between text-xs font-semibold text-emerald-200 mb-2">
                  <span className="tracking-wide">AI Screening Session</span>
                  <span className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] font-bold">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    NLP Active
                  </span>
                </div>

                <div className="my-4 text-center">
                  <div className="font-mono text-4xl sm:text-5xl font-black tracking-wider text-white drop-shadow-sm">
                    {formatTimer(seconds)}
                  </div>
                  <div className="text-[11px] text-emerald-200/80 mt-1">
                    Comparing against {corpusTotal} archived FYPs
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsTimerRunning(!isTimerRunning)}
                  className="w-12 h-12 rounded-full bg-white text-gray-900 hover:bg-gray-100 flex items-center justify-center shadow-md transition active:scale-95 cursor-pointer"
                >
                  {isTimerRunning ? <Pause className="w-5 h-5 fill-current" /> : <Play className="w-5 h-5 fill-current ml-0.5" />}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setSeconds(0);
                    setIsTimerRunning(false);
                  }}
                  className="w-12 h-12 rounded-full bg-rose-600 hover:bg-rose-700 text-white flex items-center justify-center shadow-md transition active:scale-95 cursor-pointer"
                >
                  <RotateCcw className="w-5 h-5" />
                </button>
              </div>
            </div>

          </div>

        </div>
      )}

      {/* STUDENT PROPOSALS SCREENING TAB */}
      {activeTab === 'proposals' && (
        <div className="space-y-4 animate-in fade-in">
          <div className="bg-white border border-gray-200 rounded-3xl p-6 shadow-xs flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-black text-gray-900">Student Proposals Originality Screening</h2>
              <p className="text-xs text-gray-500">
                Inspect each student&apos;s top matched projects from the {corpusTotal}-project corpus and send direct feedback.
              </p>
            </div>
            <span className="text-xs font-bold px-3 py-1 rounded-full bg-emerald-50 text-[#0d3b2e] border border-emerald-200">
              {proposals.length} Proposals Screened
            </span>
          </div>

          <div className="grid grid-cols-1 gap-4">
            {proposals.map((prop) => {
              const sim = Math.round((prop.similarityScore || 0) * 10) / 10;
              return (
                <div key={prop._id} className="bg-white border border-gray-200 rounded-3xl p-6 shadow-xs space-y-4">
                  <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 border-b border-gray-100 pb-4">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-emerald-50 text-[#0d3b2e] border border-emerald-200">
                          {prop.submittedBy?.name || 'Student'} ({prop.submittedBy?.studentId || 'ID'})
                        </span>
                        <span className="text-[11px] font-bold uppercase text-gray-500">
                          {prop.domain} • Status: {prop.status}
                        </span>
                      </div>
                      <h3 className="text-lg font-black text-gray-900 mt-1">{prop.title}</h3>
                      <p className="text-xs text-gray-600 leading-relaxed line-clamp-2">{prop.abstract}</p>
                    </div>

                    <div className="flex flex-col sm:flex-row md:flex-col items-start sm:items-center md:items-end gap-2 shrink-0">
                      <span className={`px-3 py-1 rounded-full text-xs font-black border ${getSimilarityBadgeStyle(sim)}`}>
                        {sim}% Similarity
                      </span>
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleInspectProposalInScanner(prop)}
                          className="px-3 py-1.5 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-800 font-bold text-xs transition cursor-pointer"
                        >
                          Deep Scan
                        </button>
                        <button
                          onClick={() => openFeedbackModal(prop)}
                          className="px-3.5 py-1.5 rounded-xl bg-[#0d3b2e] hover:bg-[#176B55] text-white font-bold text-xs flex items-center gap-1.5 transition cursor-pointer"
                        >
                          <MessageSquare className="w-3.5 h-3.5" />
                          <span>Send Feedback</span>
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Confidential Matched Projects Table (Supervisor Only) */}
                  {prop.topMatches && prop.topMatches.length > 0 && (
                    <div className="space-y-2">
                      <div className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">
                        Top Matched Projects in Backend Corpus (Visible to Supervisor Only):
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                        {prop.topMatches.slice(0, 3).map((m, idx) => (
                          <div key={idx} className="p-3 rounded-xl bg-gray-50 border border-gray-200 flex items-center justify-between gap-2">
                            <div className="truncate">
                              <div className="text-xs font-bold text-gray-900 truncate" title={m.title}>{m.title}</div>
                              <div className="text-[10px] text-gray-500">{m.domain} • {m.year || 2024}</div>
                            </div>
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-black border shrink-0 ${getSimilarityBadgeStyle(m.similarityPercentage)}`}>
                              {m.similarityPercentage}%
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {prop.supervisorRemarks && (
                    <div className="p-3 rounded-xl bg-emerald-50/60 border border-emerald-200 text-xs text-[#0d3b2e]">
                      <strong>Latest Sent Feedback:</strong> {prop.supervisorRemarks}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* LIVE SEMANTIC SCANNER TAB */}
      {activeTab === 'scanner' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 animate-in fade-in">
          <div className="lg:col-span-5 bg-white border border-gray-200 rounded-3xl p-6 shadow-xs space-y-4">
            <div>
              <h2 className="text-lg font-black text-gray-900 flex items-center gap-2">
                <Cpu className="w-5 h-5 text-[#176B55]" />
                <span>Deep Semantic Proposal Scanner</span>
              </h2>
              <p className="text-xs text-gray-500 mt-1">
                Verify any student title and abstract against all {corpusTotal} projects stored in the backend corpus.
              </p>
            </div>

            <form onSubmit={handleRunSimilarityScan} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1.5">Proposal Title</label>
                <input
                  type="text"
                  value={scanTitle}
                  onChange={(e) => setScanTitle(e.target.value)}
                  placeholder="Enter proposal title..."
                  className="w-full px-4 py-2.5 rounded-xl bg-gray-50 border border-gray-200 text-sm text-gray-900 focus:outline-none focus:border-[#176B55]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1.5">Proposal Abstract</label>
                <textarea
                  rows={6}
                  value={scanAbstract}
                  onChange={(e) => setScanAbstract(e.target.value)}
                  placeholder="Paste proposal abstract..."
                  className="w-full px-4 py-2.5 rounded-xl bg-gray-50 border border-gray-200 text-sm text-gray-900 focus:outline-none focus:border-[#176B55]"
                />
              </div>

              <button
                type="submit"
                disabled={scanning}
                className="w-full py-3 px-4 rounded-xl bg-[#0d3b2e] hover:bg-[#08281d] text-white font-bold text-xs flex items-center justify-center gap-2 shadow-md transition cursor-pointer disabled:opacity-50"
              >
                {scanning ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                <span>{scanning ? 'Analyzing Semantic Similarity...' : `Scan Against All ${corpusTotal} FYPs`}</span>
              </button>
            </form>
          </div>

          <div className="lg:col-span-7 bg-white border border-gray-200 rounded-3xl p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <div>
                <h3 className="text-base font-black text-gray-900">Confidential Match Report</h3>
                <p className="text-xs text-gray-500">
                  {scanResult?.warningMessage || 'Run a scan to inspect exact matches and matched keywords.'}
                </p>
              </div>
              {scanResult && (
                <span className={`px-3 py-1 rounded-full text-xs font-black border ${getSimilarityBadgeStyle(scanResult.maxSimilarity)}`}>
                  Max: {scanResult.maxSimilarity}%
                </span>
              )}
            </div>

            <div className="space-y-3 max-h-[500px] overflow-y-auto pr-1">
              {scanResult?.topMatches && scanResult.topMatches.length > 0 ? (
                scanResult.topMatches.map((match, idx) => (
                  <div key={match.id || idx} className="p-4 rounded-2xl bg-gray-50 border border-gray-200 space-y-2">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="font-bold text-sm text-gray-900">{match.title}</div>
                        <div className="text-[11px] text-gray-500 mt-0.5">
                          Domain: <strong className="text-[#0d3b2e]">{match.domain}</strong> • Year: {match.year || 2024}
                        </div>
                      </div>
                      <span className={`px-2.5 py-1 rounded-full text-xs font-black border shrink-0 ${getSimilarityBadgeStyle(match.similarityPercentage)}`}>
                        {match.similarityPercentage}% Match
                      </span>
                    </div>

                    <div className="w-full h-2 bg-gray-200 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${match.similarityPercentage >= 70 ? 'bg-rose-600' : 'bg-[#176B55]'}`}
                        style={{ width: `${Math.min(100, match.similarityPercentage)}%` }}
                      />
                    </div>

                    {match.abstract && (
                      <p className="text-xs text-gray-600 line-clamp-2 leading-relaxed">{match.abstract}</p>
                    )}

                    {match.matchedKeywords && match.matchedKeywords.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5 pt-1">
                        <span className="text-[10px] font-bold text-gray-500 uppercase">Matched Keywords:</span>
                        {match.matchedKeywords.map((kw, kIdx) => (
                          <span key={kIdx} className="px-2 py-0.5 rounded-md bg-emerald-50 border border-emerald-200 text-[#0d3b2e] text-[10px] font-bold">
                            {kw}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                ))
              ) : (
                <div className="py-12 text-center text-xs text-gray-500">
                  Enter a title & abstract or click &quot;Deep Scan&quot; on any student proposal to inspect matched projects.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* CORPUS DOMAIN ANALYTICS TAB */}
      {activeTab === 'domains' && (
        <div className="bg-white border border-gray-200 rounded-3xl p-6 shadow-xs space-y-4 animate-in fade-in">
          <div>
            <h2 className="text-lg font-black text-gray-900">All Indexed FYP Domains ({corpusTotal} Projects)</h2>
            <p className="text-xs text-gray-500">Breakdown of primary research categories stored in the backend similarity index</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pt-2">
            {domainBreakdown.map((item) => (
              <div key={item.domain} className="p-4 rounded-2xl bg-gray-50 border border-gray-200 flex items-center justify-between">
                <div>
                  <div className="font-bold text-sm text-gray-900">{item.domain}</div>
                  <div className="text-xs text-gray-500 mt-0.5">Active in AI similarity index</div>
                </div>
                <span className="px-3 py-1 rounded-xl bg-[#0d3b2e] text-white font-black text-sm">
                  {item.count}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SEND SIMILARITY FEEDBACK MODAL */}
      {feedbackProposal && (
        <div className="fixed inset-0 bg-[#0B3F32]/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white border border-gray-200 rounded-3xl p-6 sm:p-8 max-w-xl w-full shadow-2xl space-y-5 animate-in fade-in zoom-in-95">
            <div className="flex items-start justify-between border-b border-gray-100 pb-4">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#176B55]">
                  Notify Student • Similarity Screening Feedback
                </span>
                <h3 className="font-black text-gray-900 text-lg mt-0.5">{feedbackProposal.title}</h3>
                <p className="text-xs text-gray-500 mt-0.5">
                  Student: <strong>{feedbackProposal.submittedBy?.name}</strong> • Detected Match:{' '}
                  <strong>{Math.round((feedbackProposal.similarityScore || 0) * 10) / 10}%</strong>
                </p>
              </div>
              <button
                onClick={() => setFeedbackProposal(null)}
                className="p-1.5 rounded-xl text-gray-400 hover:text-black hover:bg-gray-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSendFeedback} className="space-y-4">
              <div>
                <span className="block text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-1.5">
                  Quick Feedback Templates:
                </span>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setFeedbackText(`Your proposed project closely matches an existing FYP ("${feedbackProposal.topMatches?.[0]?.title || 'Archive Project'}"). Please revise your problem statement and add unique objectives.`);
                      setFeedbackStatus('changes_requested');
                    }}
                    className="px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-800 border border-rose-200 text-[11px] font-semibold cursor-pointer"
                  >
                    Project Match Warning
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setFeedbackText('Moderate topic overlap found. Please clarify how your system architecture improves upon existing solutions.');
                      setFeedbackStatus('changes_requested');
                    }}
                    className="px-2.5 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-[11px] font-semibold cursor-pointer"
                  >
                    Clarify Unique Scope
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setFeedbackText('Topic originality verified against university archives. Proceed with SRS and architecture planning.');
                      setFeedbackStatus('approved');
                    }}
                    className="px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-[#0d3b2e] border border-emerald-200 text-[11px] font-semibold cursor-pointer"
                  >
                    Originality Approved
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1.5">
                  Feedback Message for Student (Displayed on Student Dashboard)
                </label>
                <textarea
                  rows={4}
                  required
                  value={feedbackText}
                  onChange={(e) => setFeedbackText(e.target.value)}
                  placeholder="Write clear guidance for the student..."
                  className="w-full px-4 py-2.5 rounded-xl bg-gray-50 border border-gray-200 text-sm text-gray-900 focus:outline-none focus:border-[#176B55]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1.5">
                  Update Proposal Decision Status
                </label>
                <select
                  value={feedbackStatus}
                  onChange={(e) => setFeedbackStatus(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-gray-50 border border-gray-200 text-xs font-semibold text-gray-900 focus:outline-none focus:border-[#176B55]"
                >
                  <option value="changes_requested">Request Revisions (Changes Requested)</option>
                  <option value="pending">Keep Under Review (Pending)</option>
                  <option value="approved">Approve Proposal</option>
                  <option value="rejected">Reject Proposal</option>
                </select>
              </div>

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setFeedbackProposal(null)}
                  className="px-4 py-2 rounded-xl border border-gray-200 text-xs font-bold text-gray-700 hover:bg-gray-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={sendingFeedback}
                  className="px-5 py-2 rounded-xl bg-[#0d3b2e] hover:bg-[#176B55] text-white text-xs font-bold flex items-center gap-1.5 shadow-sm cursor-pointer disabled:opacity-50"
                >
                  {sendingFeedback ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                  <span>Send Feedback to Student</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};

export default SupervisorAiSimilarityDashboard;
