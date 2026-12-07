import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import api, { getCachedData, swrGet } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import {
  Users,
  Briefcase,
  FileText,
  FolderKanban,
  Database,
  ArrowRight,
  ShieldCheck,
  BarChart3,
  UserCheck,
  TrendingUp,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Play,
  Pause,
  RotateCcw,
  Plus,
  FileSpreadsheet,
  Calendar,
  Sparkles,
  ChevronRight,
  Check,
  X,
  ExternalLink,
  Cpu,
  Layers,
  Search,
} from 'lucide-react';

const AdminDashboard = () => {
  const { user } = useAuth();
  const { toast } = useToast();

  const mapAdminStats = (s) => ({
    studentsCount: s?.users?.students ?? 0,
    supervisorsCount: s?.users?.supervisors ?? 0,
    proposalsCount: s?.proposals?.total ?? 0,
    pendingProposals: s?.proposals?.pending ?? 0,
    approvedProposals: s?.proposals?.approved ?? 0,
    rejectedProposals: s?.proposals?.rejected ?? 0,
    projectsCount: s?.projects?.total ?? 0,
    activeProjects: s?.projects?.active ?? 0,
    completedProjects: s?.projects?.completed ?? 0,
    previousFypsCount: s?.previousFyps?.total ?? 0,
  });

  const cachedStats = getCachedData('/admin/stats');
  const cachedProps = getCachedData('/admin/proposals', { limit: 6 });

  const [loading, setLoading] = useState(!cachedStats && !cachedProps);
  const [activeTab, setActiveTab] = useState('overview'); // 'overview' | 'kanban' | 'calendar' | 'analytics'
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  // Time Tracker state matching Video Widget
  const [seconds, setSeconds] = useState(5048); // 01:24:08
  const [isTimerRunning, setIsTimerRunning] = useState(true);

  // New Project Modal form state
  const [newProject, setNewProject] = useState({
    title: '',
    domain: 'Artificial Intelligence',
    year: '2026',
    supervisorName: 'Dr. Khursheed',
    studentNames: '',
    abstract: '',
  });

  const [stats, setStats] = useState(() =>
    cachedStats?.success
      ? mapAdminStats(cachedStats.stats)
      : {
          studentsCount: 0,
          supervisorsCount: 0,
          proposalsCount: 0,
          pendingProposals: 0,
          approvedProposals: 0,
          rejectedProposals: 0,
          projectsCount: 0,
          activeProjects: 0,
          completedProjects: 0,
          previousFypsCount: 0,
        }
  );

  const [recentProposals, setRecentProposals] = useState(() => cachedProps?.proposals || []);

  // Timer interval
  useEffect(() => {
    let interval = null;
    if (isTimerRunning) {
      interval = setInterval(() => {
        setSeconds((prev) => prev + 1);
      }, 1000);
    } else {
      clearInterval(interval);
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
    let active = true;
    Promise.allSettled([
      swrGet('/admin/stats', {
        onData: (resData) => {
          if (active && resData?.success) {
            setStats(mapAdminStats(resData.stats));
          }
        },
      }),
      swrGet('/admin/proposals', {
        params: { limit: 6 },
        onData: (resData) => {
          if (active && resData?.success) {
            setRecentProposals(resData.proposals || []);
          }
        },
      }),
    ])
      .catch(() => {
        toast.error('Failed to load admin analytics.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const handleAddProjectSubmit = async (e) => {
    e.preventDefault();
    if (!newProject.title.trim()) {
      toast.error('Please enter a project title.');
      return;
    }
    try {
      await api.post('/admin/previous-fyps', {
        title: newProject.title.trim(),
        domain: newProject.domain,
        year: parseInt(newProject.year, 10),
        supervisorName: newProject.supervisorName,
        studentNames: newProject.studentNames.split(',').map((s) => s.trim()).filter(Boolean),
        abstract: newProject.abstract || `Comprehensive Final Year Project in ${newProject.domain}.`,
        technologies: ['React', 'Python', 'FastAPI'],
      });
      toast.success('New Project record created successfully!');
      setIsAddModalOpen(false);
      setStats((prev) => ({
        ...prev,
        previousFypsCount: prev.previousFypsCount + 1,
      }));
      setNewProject({
        title: '',
        domain: 'Artificial Intelligence',
        year: '2026',
        supervisorName: 'Dr. Khursheed',
        studentNames: '',
        abstract: '',
      });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not create project.');
    }
  };

  // Domain breakdown for Project Analytics Pill Chart
  const domainAnalytics = [
    { label: 'CV', full: 'Computer Vision', count: 28, height: 'h-28', color: 'bg-[#0d3b2e]' },
    { label: 'AI', full: 'Artificial Intelligence', count: 20, height: 'h-24', color: 'bg-[#0d3b2e]' },
    { label: 'Web', full: 'Web & Cloud', count: 15, height: 'h-20', color: 'bg-emerald-600' },
    { label: 'IoT', full: 'IoT & Embedded', count: 12, height: 'h-16', color: 'bg-emerald-500' },
    { label: 'Sec', full: 'Cybersecurity', count: 6, height: 'h-11', color: 'bg-emerald-400' },
    { label: 'BC', full: 'Blockchain', count: 5, height: 'h-10', color: 'bg-emerald-300' },
    { label: 'Bio', full: 'Bioinformatics', count: 3, height: 'h-8', color: 'bg-emerald-200' },
  ];

  // Faculty Supervisor workload cards
  const facultyMembers = [
    { name: 'Dr. Khursheed', dept: 'CSE', assigned: 4, max: 6, status: 'Active', color: 'bg-emerald-700' },
    { name: 'Dr. Tariq', dept: 'Software Eng', assigned: 3, max: 6, status: 'Active', color: 'bg-emerald-600' },
    { name: 'Dr. Sana', dept: 'Comp Science', assigned: 2, max: 6, status: 'Available', color: 'bg-emerald-500' },
    { name: 'Dr. Asif', dept: 'CSE', assigned: 1, max: 6, status: 'Available', color: 'bg-teal-600' },
  ];

  // Kanban Tasks / Deliverables (matching Video Frame 00:08)
  const kanbanColumns = [
    {
      title: 'To Do',
      count: 3,
      items: [
        { id: 1, title: 'Literature Review & Feasibility Report', dept: 'AI & Data Science', tag: 'High', due: 'Oct 30', lead: 'Ali Ahmed' },
        { id: 2, title: 'SRS & Architecture Submission', dept: 'Software Eng', tag: 'Medium', due: 'Nov 05', lead: 'Sarah Khan' },
      ],
    },
    {
      title: 'In Progress',
      count: 4,
      items: [
        { id: 3, title: 'Dataset Collection & Lab Annotation', dept: 'Computer Vision', tag: 'High', due: 'Nov 12', lead: 'Bilal Raza' },
        { id: 4, title: 'Backend REST API & Auth Module', dept: 'Cloud Computing', tag: 'Medium', due: 'Nov 15', lead: 'Zainab Noor' },
      ],
    },
    {
      title: 'In Review',
      count: 2,
      items: [
        { id: 5, title: 'Midterm Prototype Demonstration', dept: 'IoT & Embedded', tag: 'High', due: 'Nov 20', lead: 'Hamza Tariq' },
      ],
    },
    {
      title: 'Done',
      count: 5,
      items: [
        { id: 6, title: 'Final Year Proposal Committee Approval', dept: 'CSE Dept', tag: 'Completed', due: 'Oct 15', lead: 'Department' },
        { id: 7, title: 'Supervisor Allocation & Registration', dept: 'All Programs', tag: 'Completed', due: 'Oct 10', lead: 'Admin Office' },
      ],
    },
  ];

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12 font-sans">
      
      {/* Top Header Bar matching Video Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-3xl border border-gray-200 shadow-xs">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-gray-900 tracking-tight flex items-center gap-2.5">
            <span>Dashboard</span>
            <span className="text-xs font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-emerald-50 text-[#0d3b2e] border border-emerald-200">
              Semester Fall 2026
            </span>
          </h1>
          <p className="text-gray-500 text-xs sm:text-sm mt-1">
            Welcome back, here's your FYP workspace and university project overview.
          </p>
        </div>

        {/* Action Buttons matching Video Frame 00:01 */}
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={() => setIsAddModalOpen(true)}
            className="px-4 py-2.5 rounded-xl bg-[#0d3b2e] hover:bg-[#08281d] text-white font-bold text-xs flex items-center gap-2 transition shadow-md shadow-emerald-950/20 active:scale-[0.99] cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Project</span>
          </button>

          <Link
            to="/admin/previous-fyps"
            className="px-4 py-2.5 rounded-xl bg-white hover:bg-gray-50 text-gray-700 border border-gray-200 font-bold text-xs flex items-center gap-2 transition shadow-xs cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-700" />
            <span>Import CSV</span>
          </Link>
        </div>
      </div>

      {/* View Switcher Tabs matching Video Progression (Overview, Kanban Tasks, Calendar, Analytics) */}
      <div className="flex items-center gap-2 border-b border-gray-200 pb-2 overflow-x-auto">
        {[
          { id: 'overview', label: 'Overview Dashboard', icon: BarChart3 },
          { id: 'kanban', label: 'Milestone Kanban', icon: FolderKanban },
          { id: 'calendar', label: 'Review Calendar', icon: Calendar },
          { id: 'analytics', label: 'Throughput & Analytics', icon: TrendingUp },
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

      {activeTab === 'overview' && (
        <div className="space-y-6 animate-in fade-in">
          
          {/* Top 4 Stat Metric Cards (First Card is highlighted in Deep Forest Green matching Video) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            
            {/* Card 1: Total Projects (Featured in Deep Forest Green) */}
            <div className="rounded-2xl p-5 bg-[#0d3b2e] text-white shadow-md shadow-emerald-950/20 relative overflow-hidden flex flex-col justify-between min-h-[135px]">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-emerald-100/90 tracking-wide">
                  Total Projects
                </span>
                <span className="w-7 h-7 rounded-lg bg-white/10 flex items-center justify-center text-white">
                  <FolderKanban className="w-4 h-4" />
                </span>
              </div>
              <div className="my-2">
                <div className="text-3xl sm:text-4xl font-black text-white tracking-tight">
                  {stats.previousFypsCount || 84}
                </div>
              </div>
              <div className="text-[11px] font-medium text-emerald-300 flex items-center gap-1">
                <span>+2 new added this semester</span>
              </div>
            </div>

            {/* Card 2: Closed Projects / Completed FYPs */}
            <div className="rounded-2xl p-5 bg-white border border-gray-200 shadow-xs flex flex-col justify-between min-h-[135px] hover:border-emerald-300 transition">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-gray-500 tracking-wide">
                  Closed / Completed FYPs
                </span>
                <span className="w-7 h-7 rounded-lg bg-gray-50 text-gray-600 flex items-center justify-center">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                </span>
              </div>
              <div className="my-2">
                <div className="text-3xl sm:text-4xl font-black text-gray-900 tracking-tight">
                  10
                </div>
              </div>
              <div className="text-[11px] font-medium text-gray-500">
                100% evaluated & archived
              </div>
            </div>

            {/* Card 3: Running Projects */}
            <div className="rounded-2xl p-5 bg-white border border-gray-200 shadow-xs flex flex-col justify-between min-h-[135px] hover:border-emerald-300 transition">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-gray-500 tracking-wide">
                  Running Projects
                </span>
                <span className="w-7 h-7 rounded-lg bg-gray-50 text-gray-600 flex items-center justify-center">
                  <TrendingUp className="w-4 h-4 text-emerald-700" />
                </span>
              </div>
              <div className="my-2">
                <div className="text-3xl sm:text-4xl font-black text-gray-900 tracking-tight">
                  12
                </div>
              </div>
              <div className="text-[11px] font-medium text-gray-500">
                Active in design & implementation
              </div>
            </div>

            {/* Card 4: Pending Proposals */}
            <div className="rounded-2xl p-5 bg-white border border-gray-200 shadow-xs flex flex-col justify-between min-h-[135px] hover:border-emerald-300 transition">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-gray-500 tracking-wide">
                  Pending Proposals
                </span>
                <span className="w-7 h-7 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center">
                  <Clock className="w-4 h-4" />
                </span>
              </div>
              <div className="my-2">
                <div className="text-3xl sm:text-4xl font-black text-gray-900 tracking-tight">
                  {stats.pendingProposals || 3}
                </div>
              </div>
              <div className="text-[11px] font-medium text-amber-700 font-semibold">
                Requires committee decision
              </div>
            </div>

          </div>

          {/* Row 2: Project Analytics + Reminders + Project Activity List */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            
            {/* Col 1 (Col-span 5): Project Analytics Pill Bar Chart matching Video */}
            <div className="lg:col-span-5 bg-white border border-gray-200 rounded-3xl p-6 shadow-xs flex flex-col justify-between">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="font-extrabold text-base text-gray-900">Project Analytics</h3>
                  <p className="text-xs text-gray-500 mt-0.5">Distribution across research domains</p>
                </div>
                <span className="text-[11px] font-bold text-[#0d3b2e] bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
                  84 Total Records
                </span>
              </div>

              {/* Vertical Pill Rounded Bars matching Video Aesthetics */}
              <div className="h-44 flex items-end justify-between gap-3 px-2 pt-4 pb-2 border-b border-gray-100">
                {domainAnalytics.map((item) => (
                  <div key={item.label} className="flex-1 flex flex-col items-center gap-2 group relative">
                    {/* Hover tooltip */}
                    <div className="opacity-0 group-hover:opacity-100 transition-opacity absolute -top-8 px-2 py-1 bg-gray-900 text-white text-[10px] rounded-md whitespace-nowrap z-20 pointer-events-none shadow-md">
                      {item.full}: {item.count}
                    </div>
                    {/* Rounded Pill Bar */}
                    <div className="w-full max-w-[28px] h-32 flex items-end justify-center bg-gray-100 rounded-full p-0.5">
                      <div
                        className={`w-full rounded-full ${item.color} transition-all duration-700`}
                        style={{ height: `${Math.round((item.count / 28) * 100)}%` }}
                      />
                    </div>
                    <span className="text-[11px] font-bold text-gray-600 mt-1">{item.label}</span>
                  </div>
                ))}
              </div>

              <div className="pt-3 flex items-center justify-between text-xs text-gray-500">
                <span>Top: Computer Vision (28)</span>
                <span>AI & Deep Learning (20)</span>
              </div>
            </div>

            {/* Col 2 (Col-span 3): Reminders Card matching Video */}
            <div className="lg:col-span-3 bg-white border border-gray-200 rounded-3xl p-6 shadow-xs flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-gray-400 mb-3">
                  <Clock className="w-4 h-4 text-emerald-600" />
                  <span>Reminders</span>
                </div>
                <h4 className="font-extrabold text-base text-gray-900 leading-snug">
                  Check-in with Department FYP Committee
                </h4>
                <p className="text-xs text-gray-500 mt-2 leading-relaxed">
                  Review mid-semester student evaluations, proposal allocations, and verify similarity percentages.
                </p>
                <div className="mt-4 p-3 rounded-2xl bg-gray-50 border border-gray-200 text-xs">
                  <div className="font-bold text-gray-800">Today • 03:00 PM PKT</div>
                  <div className="text-[11px] text-gray-500">Room 204 • Faculty Board Room</div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => toast.info('Committee notification dispatched to faculty members.')}
                className="w-full mt-4 py-2.5 px-4 rounded-xl bg-[#0d3b2e] hover:bg-[#08281d] text-white font-bold text-xs flex items-center justify-center gap-2 shadow-sm transition active:scale-[0.99] cursor-pointer"
              >
                <span>Start Review Meeting</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Col 3 (Col-span 4): Project Recent Deliverables Activity List */}
            <div className="lg:col-span-4 bg-white border border-gray-200 rounded-3xl p-6 shadow-xs flex flex-col justify-between">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-extrabold text-base text-gray-900">Project Activity</h3>
                <Link to="/admin/projects" className="text-xs font-bold text-[#0d3b2e] hover:underline">
                  View All &rarr;
                </Link>
              </div>

              <div className="space-y-2.5">
                {[
                  { title: 'Smart Campus Attendance', status: 'On Track', color: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
                  { title: 'Brain MRI Tumor Segmentation', status: 'In Review', color: 'bg-amber-50 text-amber-800 border-amber-200' },
                  { title: 'Wearable Arrhythmia Monitor', status: 'Approved', color: 'bg-emerald-50 text-[#0d3b2e] border-emerald-200' },
                  { title: 'Cloud Microservices Observability', status: 'Milestone 2', color: 'bg-blue-50 text-blue-800 border-blue-200' },
                ].map((item, idx) => (
                  <div
                    key={idx}
                    className="p-2.5 rounded-xl border border-gray-100 hover:border-gray-200 bg-gray-50/50 flex items-center justify-between transition"
                  >
                    <div className="truncate pr-2">
                      <div className="text-xs font-bold text-gray-900 truncate">{item.title}</div>
                      <div className="text-[10px] text-gray-400">Computer System Eng.</div>
                    </div>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border shrink-0 ${item.color}`}>
                      {item.status}
                    </span>
                  </div>
                ))}
              </div>

              <div className="pt-2 text-[11px] text-gray-400 text-center">
                All projects verified through AI similarity gate
              </div>
            </div>

          </div>

          {/* Row 3: Team Collaboration + Semester Progress Circular Gauge + Time Tracker Widget */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            
            {/* Col 1 (Col-span 5): Faculty Supervisors Team Card */}
            <div className="lg:col-span-5 bg-white border border-gray-200 rounded-3xl p-6 shadow-xs flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <h3 className="font-extrabold text-base text-gray-900">Faculty Supervisors</h3>
                    <p className="text-xs text-gray-500">Supervision load and student allocations</p>
                  </div>
                  <Link
                    to="/admin/allocation"
                    className="text-xs font-bold text-[#0d3b2e] hover:underline"
                  >
                    Allocate &rarr;
                  </Link>
                </div>

                <div className="space-y-2 mt-4">
                  {facultyMembers.map((fac) => (
                    <div
                      key={fac.name}
                      className="p-3 rounded-2xl border border-gray-100 hover:border-gray-200 flex items-center justify-between transition"
                    >
                      <div className="flex items-center gap-3">
                        <div className={`w-8 h-8 rounded-full ${fac.color} text-white font-bold text-xs flex items-center justify-center`}>
                          {fac.name.charAt(3) || 'D'}
                        </div>
                        <div>
                          <div className="text-xs font-bold text-gray-900">{fac.name}</div>
                          <div className="text-[10px] text-gray-500">{fac.dept}</div>
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <div className="text-right">
                          <div className="text-xs font-bold text-gray-900">
                            {fac.assigned} / {fac.max}
                          </div>
                          <div className="text-[10px] text-gray-400">Projects</div>
                        </div>
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          fac.status === 'Active' ? 'bg-emerald-50 text-emerald-800' : 'bg-gray-100 text-gray-700'
                        }`}>
                          {fac.status}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-3 text-[11px] text-gray-400 text-center">
                Maximum quota: 6 projects per supervisor
              </div>
            </div>

            {/* Col 2 (Col-span 3): Circular Progress Gauge matching Video (42%) */}
            <div className="lg:col-span-3 bg-white border border-gray-200 rounded-3xl p-6 shadow-xs flex flex-col items-center justify-between text-center">
              <div>
                <h3 className="font-extrabold text-base text-gray-900">Project Progress</h3>
                <p className="text-xs text-gray-500 mt-0.5">Overall semester delivery milestone</p>
              </div>

              {/* Big Circular Progress SVG Gauge */}
              <div className="relative my-4 flex items-center justify-center">
                <svg className="w-36 h-36 transform -rotate-90" viewBox="0 0 100 100">
                  <circle
                    cx="50"
                    cy="50"
                    r="40"
                    stroke="#e2e8f0"
                    strokeWidth="10"
                    fill="transparent"
                  />
                  <circle
                    cx="50"
                    cy="50"
                    r="40"
                    stroke="#0d3b2e"
                    strokeWidth="10"
                    strokeDasharray={2 * Math.PI * 40}
                    strokeDashoffset={2 * Math.PI * 40 * (1 - 0.42)}
                    strokeLinecap="round"
                    fill="transparent"
                    className="transition-all duration-1000 ease-out"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-3xl font-black text-gray-900 tracking-tight">42%</span>
                  <span className="text-[10px] font-bold uppercase text-emerald-700">On Track</span>
                </div>
              </div>

              <p className="text-xs text-gray-500">
                Phase: <strong>Midterm Evaluations</strong> underway across all 3 departments.
              </p>
            </div>

            {/* Col 3 (Col-span 4): Time Tracker / AI Engine Widget matching Video Frame 00:05 */}
            <div className="lg:col-span-4 rounded-3xl p-6 bg-gradient-to-br from-[#0d3b2e] via-[#093226] to-[#041d15] text-white shadow-lg shadow-emerald-950/20 border border-emerald-800/40 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between text-xs font-semibold text-emerald-200 mb-2">
                  <span className="tracking-wide">Time Tracker</span>
                  <span className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] font-bold">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    AI Active
                  </span>
                </div>

                {/* Big Digital Timer Display matching Video */}
                <div className="my-4 text-center">
                  <div className="font-mono text-4xl sm:text-5xl font-black tracking-wider text-white drop-shadow-sm">
                    {formatTimer(seconds)}
                  </div>
                  <div className="text-[11px] text-emerald-200/80 mt-1">
                    System Evaluation Session Time
                  </div>
                </div>
              </div>

              {/* Play / Pause / Reset Controls matching Video */}
              <div className="flex items-center justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsTimerRunning(!isTimerRunning)}
                  className="w-12 h-12 rounded-full bg-white text-gray-900 hover:bg-gray-100 flex items-center justify-center shadow-md transition active:scale-95 cursor-pointer"
                  title={isTimerRunning ? 'Pause Session' : 'Resume Session'}
                >
                  {isTimerRunning ? (
                    <Pause className="w-5 h-5 fill-current" />
                  ) : (
                    <Play className="w-5 h-5 fill-current ml-0.5" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setSeconds(0);
                    setIsTimerRunning(false);
                  }}
                  className="w-12 h-12 rounded-full bg-red-600 text-white hover:bg-red-700 flex items-center justify-center shadow-md transition active:scale-95 cursor-pointer"
                  title="Reset Timer"
                >
                  <RotateCcw className="w-5 h-5" />
                </button>
              </div>

              <div className="pt-4 text-center text-[10px] text-emerald-300/70 border-t border-emerald-800/40 mt-3">
                Model: <strong>all-MiniLM-L6-v2</strong> • Similarity Screening Engine
              </div>
            </div>

          </div>

        </div>
      )}

      {/* Tab 2: Milestone Kanban Board (matching Video Frame 00:08) */}
      {activeTab === 'kanban' && (
        <div className="bg-white rounded-3xl p-6 border border-gray-200 shadow-xs space-y-4 animate-in fade-in">
          <div className="flex items-center justify-between pb-3 border-b border-gray-100">
            <div>
              <h2 className="text-lg font-black text-gray-900">Project Milestone Kanban Board</h2>
              <p className="text-xs text-gray-500">Track final year project deliverables across academic phases</p>
            </div>
            <button
              onClick={() => setIsAddModalOpen(true)}
              className="px-3 py-1.5 rounded-xl bg-[#0d3b2e] text-white text-xs font-bold flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New Task</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 pt-2">
            {kanbanColumns.map((col) => (
              <div key={col.title} className="bg-gray-50/70 rounded-2xl p-4 border border-gray-200 flex flex-col justify-between min-h-[380px]">
                <div>
                  <div className="flex items-center justify-between mb-3 pb-2 border-b border-gray-200">
                    <span className="font-extrabold text-xs uppercase tracking-wider text-gray-700">{col.title}</span>
                    <span className="w-5 h-5 rounded-full bg-white text-gray-700 text-xs font-bold flex items-center justify-center border border-gray-200">
                      {col.count}
                    </span>
                  </div>

                  <div className="space-y-3">
                    {col.items.map((task) => (
                      <div
                        key={task.id}
                        className="bg-white rounded-xl p-3.5 border border-gray-200 shadow-xs hover:border-[#0d3b2e] transition cursor-grab group"
                      >
                        <div className="flex items-center justify-between mb-1.5">
                          <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                            task.tag === 'High' ? 'bg-red-50 text-red-700 border border-red-200' :
                            task.tag === 'Medium' ? 'bg-amber-50 text-amber-700 border border-amber-200' :
                            'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          }`}>
                            {task.tag}
                          </span>
                          <span className="text-[10px] text-gray-400 font-mono">Due: {task.due}</span>
                        </div>
                        <h4 className="text-xs font-bold text-gray-900 group-hover:text-[#0d3b2e] leading-snug">
                          {task.title}
                        </h4>
                        <div className="mt-2.5 pt-2 border-t border-gray-100 flex items-center justify-between text-[10px] text-gray-500">
                          <span>{task.dept}</span>
                          <strong className="text-gray-700">{task.lead}</strong>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="pt-3">
                  <button
                    onClick={() => setIsAddModalOpen(true)}
                    className="w-full py-2 rounded-xl border border-dashed border-gray-300 hover:border-[#0d3b2e] hover:bg-white text-[11px] font-semibold text-gray-600 transition flex items-center justify-center gap-1"
                  >
                    <Plus className="w-3 h-3" /> Add Item
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab 3: Calendar View (matching Video Frame 00:15) */}
      {activeTab === 'calendar' && (
        <div className="bg-white rounded-3xl p-6 border border-gray-200 shadow-xs space-y-4 animate-in fade-in">
          <div className="flex items-center justify-between pb-3 border-b border-gray-100">
            <div>
              <h2 className="text-lg font-black text-gray-900">FYP Academic Calendar</h2>
              <p className="text-xs text-gray-500">Scheduled presentations, proposal hearings, and thesis deadlines</p>
            </div>
            <span className="px-3 py-1 rounded-xl bg-emerald-50 text-[#0d3b2e] font-bold text-xs border border-emerald-200">
              Fall 2026 Schedule
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
            {[
              { date: 'Nov 25, 2026', time: '10:00 AM', event: 'Midterm Defense Phase 1', loc: 'CS Lab 4', type: 'Defense' },
              { date: 'Dec 02, 2026', time: '02:00 PM', event: 'Proposal Hearing for Batch 2023', loc: 'Auditorium', type: 'Hearing' },
              { date: 'Dec 15, 2026', time: '11:59 PM', event: 'Code Repository & Report Submission', loc: 'CampusCore Portal', type: 'Deadline' },
              { date: 'Dec 22, 2026', time: '09:00 AM', event: 'Final External Jury Evaluation', loc: 'Conference Hall', type: 'Evaluation' },
            ].map((ev, idx) => (
              <div key={idx} className="p-4 rounded-2xl border border-gray-200 bg-gray-50/60 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-black text-[#0d3b2e]">{ev.date}</span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-white border border-gray-200 text-gray-700">
                      {ev.type}
                    </span>
                  </div>
                  <h4 className="font-extrabold text-sm text-gray-900">{ev.event}</h4>
                  <div className="text-xs text-gray-500 mt-1">{ev.time} • {ev.loc}</div>
                </div>
                <button
                  type="button"
                  onClick={() => toast.success(`Reminder set for ${ev.event}`)}
                  className="mt-4 w-full py-2 rounded-xl bg-white hover:bg-emerald-50 border border-gray-200 hover:border-emerald-300 text-xs font-bold text-[#0d3b2e] transition"
                >
                  Set Calendar Alert
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab 4: Analytics View (matching Video Frame 00:19) */}
      {activeTab === 'analytics' && (
        <div className="bg-white rounded-3xl p-6 border border-gray-200 shadow-xs space-y-6 animate-in fade-in">
          <div>
            <h2 className="text-lg font-black text-gray-900">Throughput & System Metrics</h2>
            <p className="text-xs text-gray-500">Historical performance, proposal approval rates, and similarity indices</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div className="p-4 rounded-2xl bg-gray-50 border border-gray-200">
              <div className="text-xs text-gray-500">Tasks Completed</div>
              <div className="text-2xl font-black text-gray-900 mt-1">646</div>
              <div className="text-[10px] text-emerald-700 font-bold mt-1">↑ 12% vs last year</div>
            </div>
            <div className="p-4 rounded-2xl bg-gray-50 border border-gray-200">
              <div className="text-xs text-gray-500">Research Hours</div>
              <div className="text-2xl font-black text-gray-900 mt-1">3,532</div>
              <div className="text-[10px] text-emerald-700 font-bold mt-1">Active lab time</div>
            </div>
            <div className="p-4 rounded-2xl bg-gray-50 border border-gray-200">
              <div className="text-xs text-gray-500">On-Time Delivery</div>
              <div className="text-2xl font-black text-gray-900 mt-1">89%</div>
              <div className="text-[10px] text-emerald-700 font-bold mt-1">High compliance</div>
            </div>
            <div className="p-4 rounded-2xl bg-gray-50 border border-gray-200">
              <div className="text-xs text-gray-500">Avg Similarity Index</div>
              <div className="text-2xl font-black text-gray-900 mt-1">11.4%</div>
              <div className="text-[10px] text-emerald-700 font-bold mt-1">Well within 20% limit</div>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Add Project (matching Video Frame 00:02) */}
      {isAddModalOpen && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-lg w-full border border-gray-200 shadow-2xl space-y-4 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <div>
                <h3 className="font-extrabold text-gray-900 text-lg">Add New Project</h3>
                <p className="text-xs text-gray-500">Create a new final year project record</p>
              </div>
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="w-8 h-8 rounded-full hover:bg-gray-100 flex items-center justify-center text-gray-400 hover:text-gray-700 transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddProjectSubmit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Project Title *</label>
                <input
                  type="text"
                  value={newProject.title}
                  onChange={(e) => setNewProject({ ...newProject, title: e.target.value })}
                  placeholder="e.g. Autonomous Robotic Navigation using LiDAR"
                  required
                  className="w-full bg-gray-50 border border-gray-200 focus:border-[#0d3b2e] rounded-xl px-3.5 py-2 text-xs text-gray-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Domain *</label>
                  <select
                    value={newProject.domain}
                    onChange={(e) => setNewProject({ ...newProject, domain: e.target.value })}
                    className="w-full bg-gray-50 border border-gray-200 focus:border-[#0d3b2e] rounded-xl px-3 py-2 text-xs text-gray-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                  >
                    <option value="Artificial Intelligence">Artificial Intelligence</option>
                    <option value="Computer Vision">Computer Vision</option>
                    <option value="Web & Cloud Computing">Web & Cloud Computing</option>
                    <option value="IoT & Embedded Systems">IoT & Embedded Systems</option>
                    <option value="Cybersecurity & Networks">Cybersecurity & Networks</option>
                    <option value="Blockchain & FinTech">Blockchain & FinTech</option>
                    <option value="Bioinformatics & Healthcare">Bioinformatics & Healthcare</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Academic Year</label>
                  <input
                    type="number"
                    value={newProject.year}
                    onChange={(e) => setNewProject({ ...newProject, year: e.target.value })}
                    className="w-full bg-gray-50 border border-gray-200 focus:border-[#0d3b2e] rounded-xl px-3 py-2 text-xs text-gray-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Faculty Supervisor</label>
                <input
                  type="text"
                  value={newProject.supervisorName}
                  onChange={(e) => setNewProject({ ...newProject, supervisorName: e.target.value })}
                  placeholder="Dr. Khursheed"
                  className="w-full bg-gray-50 border border-gray-200 focus:border-[#0d3b2e] rounded-xl px-3.5 py-2 text-xs text-gray-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Student Names (comma separated)</label>
                <input
                  type="text"
                  value={newProject.studentNames}
                  onChange={(e) => setNewProject({ ...newProject, studentNames: e.target.value })}
                  placeholder="Ali Ahmed, Sarah Khan"
                  className="w-full bg-gray-50 border border-gray-200 focus:border-[#0d3b2e] rounded-xl px-3.5 py-2 text-xs text-gray-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-gray-200 bg-white text-gray-700 text-xs font-bold hover:bg-gray-50 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#0d3b2e] hover:bg-[#08281d] text-white text-xs font-bold transition shadow-md shadow-emerald-950/20 cursor-pointer"
                >
                  Create Project
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};

export default AdminDashboard;
