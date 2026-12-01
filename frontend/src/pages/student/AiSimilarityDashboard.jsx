import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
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
  FileText,
  ArrowRight,
  Clock,
  Play,
  Pause,
  RotateCcw,
  Database,
  Loader2,
  BookOpen,
  Tag,
} from 'lucide-react';

const AiSimilarityDashboard = () => {
  const { toast } = useToast();

  const [loading, setLoading] = useState(true);
  const [scanning, setScanning] = useState(false);
  const [activeTab, setActiveTab] = useState('overview'); // 'overview' | 'scanner' | 'matches' | 'domains'

  // Live timer widget state matching AdminDashboard
  const [seconds, setSeconds] = useState(1425);
  const [isTimerRunning, setIsTimerRunning] = useState(true);

  // Overview stats from backend
  const [corpusTotal, setCorpusTotal] = useState(87);
  const [domainBreakdown, setDomainBreakdown] = useState([]);
  const [currentAnalysis, setCurrentAnalysis] = useState(null);

  // Live scanner inputs
  const [scanTitle, setScanTitle] = useState('');
  const [scanAbstract, setScanAbstract] = useState('');
  const [selectedMatch, setSelectedMatch] = useState(null);

  useEffect(() => {
    let interval = null;
    if (isTimerRunning) {
      interval = setInterval(() => {
        setSeconds((prev) => prev + 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isTimerRunning]);

  const formatTimer = (totalSeconds) => {
    const hrs = String(Math.floor(totalSeconds / 3600)).padStart(2, '0');
    const mins = String(Math.floor((totalSeconds % 3600) / 60)).padStart(2, '0');
    const secs = String(totalSeconds % 60).padStart(2, '0');
    return `${hrs}:${mins}:${secs}`;
  };

  useEffect(() => {
    const fetchOverview = async () => {
      try {
        setLoading(true);
        const res = await api.get('/student/ai-similarity/overview');
        if (res.data?.success) {
          setCorpusTotal(res.data.corpusTotal || 87);
          setDomainBreakdown(res.data.domainBreakdown || []);
          if (res.data.currentAnalysis) {
            setCurrentAnalysis(res.data.currentAnalysis);
            setScanTitle(res.data.currentAnalysis.title || '');
          }
        }
      } catch (err) {
        console.warn('Could not load AI similarity overview:', err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchOverview();
  }, []);

  const handleRunSimilarityScan = async (e) => {
    if (e) e.preventDefault();

    if (!scanTitle.trim() && !scanAbstract.trim()) {
      toast.warning('Please enter a project title or abstract to scan.');
      return;
    }

    try {
      setScanning(true);
      const res = await api.post('/student/proposals/check-similarity', {
        title: scanTitle.trim() || 'Untitled Proposal Check',
        abstract: scanAbstract.trim() || scanTitle.trim(),
      });

      if (res.data?.success && res.data.data) {
        const result = res.data.data;
        setCurrentAnalysis({
          title: scanTitle.trim() || 'Scanned Proposal Idea',
          maxSimilarity: result.maxSimilarity || 0,
          hasWarning: result.hasWarning || false,
          warningMessage: result.warningMessage || '',
          topMatches: result.topMatches || [],
          totalCompared: result.totalCompared || corpusTotal,
        });

        if (result.hasWarning) {
          toast.warning(`High similarity (${result.maxSimilarity}%) detected with existing FYPs!`);
        } else {
          toast.success(`Scan complete across ${result.totalCompared || corpusTotal} projects!`);
        }
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to run AI similarity check.');
    } finally {
      setScanning(false);
    }
  };

  const maxSim = currentAnalysis?.maxSimilarity ?? 18;
  const uniquenessScore = Math.max(0, Math.round(100 - maxSim));
  const topMatches = currentAnalysis?.topMatches || [];

  // Map domain breakdown to pill chart items
  const shortLabels = {
    'Artificial Intelligence': 'AI',
    'Web Application': 'Web',
    'Mobile Application': 'Mob',
    'FinTech': 'Fin',
    'E-Commerce': 'ECom',
    'Blockchain': 'Block',
    'Healthcare': 'Med',
    'Data Analysis': 'Data',
    'Cybersecurity': 'Sec',
    'Education': 'Edu',
    'Agriculture': 'Agri',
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

  const chartDomains = (domainBreakdown.length > 0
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
              {corpusTotal} Indexed FYPs
            </span>
          </h1>
          <p className="text-gray-500 text-xs sm:text-sm mt-1">
            Real-time semantic NLP duplicate screening across all {corpusTotal} historical department projects & archives.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setActiveTab('scanner')}
            className="px-4 py-2.5 rounded-xl bg-[#0d3b2e] hover:bg-[#08281d] text-white font-bold text-xs flex items-center gap-2 transition shadow-md shadow-emerald-950/20 active:scale-[0.99] cursor-pointer"
          >
            <Cpu className="w-4 h-4" />
            <span>Check New Idea</span>
          </button>

          <Link
            to="/student/previous-fyps"
            className="px-4 py-2.5 rounded-xl bg-white hover:bg-gray-50 text-gray-700 border border-gray-200 font-bold text-xs flex items-center gap-2 transition shadow-xs cursor-pointer"
          >
            <Database className="w-4 h-4 text-[#176B55]" />
            <span>Browse {corpusTotal} Archives</span>
          </Link>
        </div>
      </div>

      {/* View Switcher Tabs matching AdminDashboard */}
      <div className="flex items-center gap-2 border-b border-gray-200 pb-2 overflow-x-auto">
        {[
          { id: 'overview', label: 'Overview Dashboard', icon: BarChart3 },
          { id: 'scanner', label: 'Live Similarity Scanner', icon: Cpu },
          { id: 'matches', label: 'Matched Projects', icon: FolderKanban },
          { id: 'domains', label: 'Corpus Domain Analytics', icon: Database },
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
          
          {/* Row 1: Top 4 Stat Metric Cards (Card 1 Featured in Deep Forest Green #0d3b2e) */}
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
                <span>All department FYPs active in AI index</span>
              </div>
            </div>

            {/* Card 2: Max Similarity Score */}
            <div className="rounded-2xl p-5 bg-white border border-gray-200 shadow-xs flex flex-col justify-between min-h-[135px] hover:border-emerald-300 transition">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-gray-500 tracking-wide">
                  Highest Match Score
                </span>
                <span className="w-7 h-7 rounded-lg bg-emerald-50 text-[#176B55] flex items-center justify-center">
                  <Cpu className="w-4 h-4" />
                </span>
              </div>
              <div className="my-2">
                <div className={`text-3xl sm:text-4xl font-black tracking-tight ${maxSim >= 70 ? 'text-rose-600' : 'text-gray-900'}`}>
                  {maxSim}%
                </div>
              </div>
              <div className="text-[11px] font-medium text-gray-500">
                {maxSim >= 70 ? 'Exceeds 70% similarity limit' : 'Within safe originality margin'}
              </div>
            </div>

            {/* Card 3: Originality / Uniqueness */}
            <div className="rounded-2xl p-5 bg-white border border-gray-200 shadow-xs flex flex-col justify-between min-h-[135px] hover:border-emerald-300 transition">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-gray-500 tracking-wide">
                  Originality Index
                </span>
                <span className="w-7 h-7 rounded-lg bg-emerald-50 text-[#176B55] flex items-center justify-center">
                  <ShieldCheck className="w-4 h-4" />
                </span>
              </div>
              <div className="my-2">
                <div className="text-3xl sm:text-4xl font-black text-[#176B55] tracking-tight">
                  {uniquenessScore}%
                </div>
              </div>
              <div className="text-[11px] font-medium text-gray-500">
                Distinctiveness vs. prior archives
              </div>
            </div>

            {/* Card 4: Threshold Gate */}
            <div className="rounded-2xl p-5 bg-white border border-gray-200 shadow-xs flex flex-col justify-between min-h-[135px] hover:border-emerald-300 transition">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-gray-500 tracking-wide">
                  Similarity Threshold
                </span>
                <span className="w-7 h-7 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center">
                  <AlertTriangle className="w-4 h-4" />
                </span>
              </div>
              <div className="my-2">
                <div className="text-3xl sm:text-4xl font-black text-gray-900 tracking-tight">
                  70%
                </div>
              </div>
              <div className="text-[11px] font-medium text-amber-700 font-semibold">
                Committee auto-review trigger
              </div>
            </div>

          </div>

          {/* Row 2: Project Analytics Pill Bar Chart + Reminder Card + Top Matched Projects List */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            
            {/* Col 1 (Col-span 5): Corpus Domain Analytics Pill Chart matching AdminDashboard */}
            <div className="lg:col-span-5 bg-white border border-gray-200 rounded-3xl p-6 shadow-xs flex flex-col justify-between">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="font-extrabold text-base text-gray-900">Corpus Analytics</h3>
                  <p className="text-xs text-gray-500 mt-0.5">Indexed FYP distribution by domain</p>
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

            {/* Col 2 (Col-span 3): Screening Guidance Card matching AdminDashboard Reminders */}
            <div className="lg:col-span-3 bg-white border border-gray-200 rounded-3xl p-6 shadow-xs flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-gray-400 mb-3">
                  <Sparkles className="w-4 h-4 text-[#176B55]" />
                  <span>Screening Gate</span>
                </div>
                <h4 className="font-extrabold text-base text-gray-900 leading-snug">
                  Pre-Verify Your FYP Title & Abstract
                </h4>
                <p className="text-xs text-gray-500 mt-2 leading-relaxed">
                  Paste your idea below to screen against all {corpusTotal} indexed projects before official proposal submission.
                </p>
                <div className="mt-4 p-3 rounded-2xl bg-gray-50 border border-gray-200 text-xs">
                  <div className="font-bold text-gray-800">TF-IDF Semantic + Keywords</div>
                  <div className="text-[11px] text-gray-500">Flags overlap &ge; 70% for review</div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setActiveTab('scanner')}
                className="w-full mt-4 py-2.5 px-4 rounded-xl bg-[#0d3b2e] hover:bg-[#08281d] text-white font-bold text-xs flex items-center justify-center gap-2 shadow-sm transition active:scale-[0.99] cursor-pointer"
              >
                <span>Open Full Scanner</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Col 3 (Col-span 4): Top Similar Projects List matching AdminDashboard Activity */}
            <div className="lg:col-span-4 bg-white border border-gray-200 rounded-3xl p-6 shadow-xs flex flex-col justify-between">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-extrabold text-base text-gray-900">Top Matched Projects</h3>
                <button
                  onClick={() => setActiveTab('matches')}
                  className="text-xs font-bold text-[#0d3b2e] hover:underline cursor-pointer"
                >
                  View All &rarr;
                </button>
              </div>

              <div className="space-y-2.5">
                {(topMatches.length > 0 ? topMatches.slice(0, 4) : [
                  { title: 'SIBAU-FYP Portal', domain: 'Web Application', similarityPercentage: 28 },
                  { title: 'RapidReach – Smart Emergency Assistant', domain: 'Artificial Intelligence', similarityPercentage: 22 },
                  { title: 'Smart Complaint System with AI', domain: 'Artificial Intelligence', similarityPercentage: 18 },
                  { title: 'IntelliHire', domain: 'Artificial Intelligence', similarityPercentage: 15 },
                ]).map((item, idx) => (
                  <div
                    key={idx}
                    onClick={() => item.abstract && setSelectedMatch(item)}
                    className="p-2.5 rounded-xl border border-gray-100 hover:border-emerald-200 bg-gray-50/50 flex items-center justify-between transition cursor-pointer"
                  >
                    <div className="truncate pr-2">
                      <div className="text-xs font-bold text-gray-900 truncate">{item.title}</div>
                      <div className="text-[10px] text-gray-400">{item.domain}</div>
                    </div>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border shrink-0 ${getSimilarityBadgeStyle(item.similarityPercentage)}`}>
                      {item.similarityPercentage}% Match
                    </span>
                  </div>
                ))}
              </div>

              <div className="pt-2 text-[11px] text-gray-400 text-center">
                Click any project match to inspect abstract & keywords
              </div>
            </div>

          </div>

          {/* Row 3: Quick Live Scanner Form + Circular Uniqueness Gauge + Dark Green Engine Widget */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            
            {/* Col 1 (Col-span 5): Quick AI Similarity Check Input Card */}
            <div className="lg:col-span-5 bg-white border border-gray-200 rounded-3xl p-6 shadow-xs flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <h3 className="font-extrabold text-base text-gray-900">Quick Similarity Check</h3>
                    <p className="text-xs text-gray-500">Test your topic against {corpusTotal} backend FYPs</p>
                  </div>
                  <Cpu className="w-5 h-5 text-[#176B55]" />
                </div>

                <form onSubmit={handleRunSimilarityScan} className="space-y-3 mt-3">
                  <input
                    type="text"
                    value={scanTitle}
                    onChange={(e) => setScanTitle(e.target.value)}
                    placeholder="Enter project title (e.g. AI Virtual Outfit Try-On)..."
                    className="w-full px-3.5 py-2 rounded-xl bg-gray-50 border border-gray-200 text-xs text-gray-900 placeholder:text-gray-400 focus:outline-none focus:border-[#176B55] focus:ring-2 focus:ring-emerald-500/20"
                  />
                  <textarea
                    rows={3}
                    value={scanAbstract}
                    onChange={(e) => setScanAbstract(e.target.value)}
                    placeholder="Paste abstract, problem statement, or keywords..."
                    className="w-full px-3.5 py-2 rounded-xl bg-gray-50 border border-gray-200 text-xs text-gray-900 placeholder:text-gray-400 focus:outline-none focus:border-[#176B55] focus:ring-2 focus:ring-emerald-500/20 resize-none"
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

            {/* Col 2 (Col-span 3): Circular Uniqueness Gauge matching AdminDashboard 42% Gauge */}
            <div className="lg:col-span-3 bg-white border border-gray-200 rounded-3xl p-6 shadow-xs flex flex-col items-center justify-between text-center">
              <div>
                <h3 className="font-extrabold text-base text-gray-900">Topic Uniqueness</h3>
                <p className="text-xs text-gray-500 mt-0.5">Originality score against archive</p>
              </div>

              <div className="relative my-4 flex items-center justify-center">
                <svg className="w-36 h-36 transform -rotate-90" viewBox="0 0 100 100">
                  <circle cx="50" cy="50" r="40" stroke="#e2e8f0" strokeWidth="10" fill="transparent" />
                  <circle
                    cx="50"
                    cy="50"
                    r="40"
                    stroke={maxSim >= 70 ? '#e11d48' : '#0d3b2e'}
                    strokeWidth="10"
                    strokeDasharray={2 * Math.PI * 40}
                    strokeDashoffset={2 * Math.PI * 40 * (1 - uniquenessScore / 100)}
                    strokeLinecap="round"
                    fill="transparent"
                    className="transition-all duration-1000 ease-out"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-3xl font-black text-gray-900 tracking-tight">{uniquenessScore}%</span>
                  <span className={`text-[10px] font-bold uppercase ${maxSim >= 70 ? 'text-rose-600' : 'text-emerald-700'}`}>
                    {maxSim >= 70 ? 'High Overlap' : 'Unique Topic'}
                  </span>
                </div>
              </div>

              <p className="text-xs text-gray-500">
                Max similarity: <strong>{maxSim}%</strong> (Limit: 70%)
              </p>
            </div>

            {/* Col 3 (Col-span 4): Dark Green AI Engine Widget matching AdminDashboard Time Tracker */}
            <div className="lg:col-span-4 rounded-3xl p-6 bg-gradient-to-br from-[#0d3b2e] via-[#093226] to-[#041d15] text-white shadow-lg shadow-emerald-950/20 border border-emerald-800/40 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between text-xs font-semibold text-emerald-200 mb-2">
                  <span className="tracking-wide">AI Engine Monitor</span>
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
                    Scanning {corpusTotal} FYPs • TF-IDF & Keywords Engine
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsTimerRunning(!isTimerRunning)}
                  className="w-12 h-12 rounded-full bg-white text-gray-900 hover:bg-gray-100 flex items-center justify-center shadow-md transition active:scale-95 cursor-pointer"
                  title={isTimerRunning ? 'Pause Monitor' : 'Resume Monitor'}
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
                  title="Reset Timer"
                >
                  <RotateCcw className="w-5 h-5" />
                </button>
              </div>
            </div>

          </div>

        </div>
      )}

      {/* LIVE SIMILARITY SCANNER TAB */}
      {activeTab === 'scanner' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 animate-in fade-in">
          <div className="lg:col-span-5 bg-white border border-gray-200 rounded-3xl p-6 shadow-xs space-y-4">
            <div>
              <h2 className="text-lg font-black text-gray-900 flex items-center gap-2">
                <Cpu className="w-5 h-5 text-[#176B55]" />
                <span>Deep Semantic Proposal Scanner</span>
              </h2>
              <p className="text-xs text-gray-500 mt-1">
                Enter your proposed FYP title and abstract to detect related or duplicate projects from the {corpusTotal} archived FYPs.
              </p>
            </div>

            <form onSubmit={handleRunSimilarityScan} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1.5">Proposed Project Title</label>
                <input
                  type="text"
                  value={scanTitle}
                  onChange={(e) => setScanTitle(e.target.value)}
                  placeholder="e.g. AI-Based Emergency Response Mobile App with GPS"
                  className="w-full px-4 py-2.5 rounded-xl bg-gray-50 border border-gray-200 text-sm text-gray-900 focus:outline-none focus:border-[#176B55]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1.5">Abstract / Idea Description</label>
                <textarea
                  rows={6}
                  value={scanAbstract}
                  onChange={(e) => setScanAbstract(e.target.value)}
                  placeholder="Describe your proposed problem, AI/ML models, hardware/software stack, and key features..."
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
                <h3 className="text-base font-black text-gray-900">AI Detection Results</h3>
                <p className="text-xs text-gray-500">
                  {currentAnalysis?.warningMessage || 'Run a scan to inspect similarity matches and keyword overlaps.'}
                </p>
              </div>
              <span className={`px-3 py-1 rounded-full text-xs font-black border ${getSimilarityBadgeStyle(maxSim)}`}>
                Max: {maxSim}%
              </span>
            </div>

            <div className="space-y-3 max-h-[500px] overflow-y-auto pr-1">
              {topMatches.length > 0 ? (
                topMatches.map((match, idx) => (
                  <div
                    key={match.id || idx}
                    className="p-4 rounded-2xl bg-gray-50 border border-gray-200 hover:border-[#176B55] transition space-y-2"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="font-bold text-sm text-gray-900">{match.title}</div>
                        <div className="text-[11px] text-gray-500 mt-0.5">
                          Domain: <strong className="text-[#0d3b2e]">{match.domain}</strong> • Year: {match.year || 2024}
                        </div>
                      </div>
                      <span className={`px-2.5 py-1 rounded-full text-xs font-black border shrink-0 ${getSimilarityBadgeStyle(match.similarityPercentage)}`}>
                        {match.similarityPercentage}% Similar
                      </span>
                    </div>

                    <div className="w-full h-2 bg-gray-200 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${match.similarityPercentage >= 70 ? 'bg-rose-600' : 'bg-[#176B55]'}`}
                        style={{ width: `${Math.min(100, match.similarityPercentage)}%` }}
                      />
                    </div>

                    {match.abstract && (
                      <p className="text-xs text-gray-600 line-clamp-2 leading-relaxed">
                        {match.abstract}
                      </p>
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
                  Enter a title or abstract on the left and click Scan to view matching projects.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* MATCHED PROJECTS TAB */}
      {activeTab === 'matches' && (
        <div className="bg-white border border-gray-200 rounded-3xl p-6 shadow-xs space-y-4 animate-in fade-in">
          <div className="flex items-center justify-between pb-3 border-b border-gray-100">
            <div>
              <h2 className="text-lg font-black text-gray-900">Detailed Similarity Matches</h2>
              <p className="text-xs text-gray-500">Top matching projects found across the {corpusTotal} indexed archives</p>
            </div>
            <button
              onClick={() => setActiveTab('scanner')}
              className="px-4 py-2 rounded-xl bg-[#0d3b2e] text-white text-xs font-bold cursor-pointer"
            >
              Scan Another Idea
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {topMatches.map((m, idx) => (
              <div key={m.id || idx} className="p-5 rounded-2xl bg-gray-50 border border-gray-200 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-emerald-50 text-[#0d3b2e] border border-emerald-200">
                    {m.domain}
                  </span>
                  <span className={`text-xs font-black px-2.5 py-0.5 rounded-full border ${getSimilarityBadgeStyle(m.similarityPercentage)}`}>
                    {m.similarityPercentage}% Similarity
                  </span>
                </div>
                <h4 className="font-bold text-sm text-gray-900">{m.title}</h4>
                <p className="text-xs text-gray-600 leading-relaxed line-clamp-3">{m.abstract}</p>
                {m.technologies && m.technologies.length > 0 && (
                  <div className="flex flex-wrap gap-1 pt-1">
                    {m.technologies.slice(0, 5).map((t, i) => (
                      <span key={i} className="px-2 py-0.5 rounded bg-white border border-gray-200 text-[10px] font-semibold text-gray-600">
                        {t}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ))}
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

      {/* Match Detail Modal */}
      {selectedMatch && (
        <div className="fixed inset-0 bg-[#0B3F32]/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white border border-gray-200 rounded-3xl p-6 sm:p-8 max-w-2xl w-full shadow-2xl space-y-4 max-h-[85vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-4 border-b border-gray-100 pb-3">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-emerald-50 text-[#0d3b2e] border border-emerald-200">
                  {selectedMatch.domain} • {selectedMatch.year || 2024}
                </span>
                <h3 className="font-black text-gray-900 text-lg mt-2">{selectedMatch.title}</h3>
              </div>
              <span className={`px-3 py-1 rounded-full text-xs font-black border shrink-0 ${getSimilarityBadgeStyle(selectedMatch.similarityPercentage)}`}>
                {selectedMatch.similarityPercentage}% Match
              </span>
            </div>

            <div className="p-4 rounded-2xl bg-gray-50 border border-gray-200 text-xs sm:text-sm text-gray-700 leading-relaxed">
              {selectedMatch.abstract}
            </div>

            {selectedMatch.technologies && selectedMatch.technologies.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {selectedMatch.technologies.map((tech, idx) => (
                  <span key={idx} className="px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-[#0d3b2e] text-xs font-semibold">
                    {tech}
                  </span>
                ))}
              </div>
            )}

            <div className="flex justify-end pt-2">
              <button
                onClick={() => setSelectedMatch(null)}
                className="px-5 py-2 rounded-xl bg-[#0d3b2e] text-white font-bold text-xs cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default AiSimilarityDashboard;
