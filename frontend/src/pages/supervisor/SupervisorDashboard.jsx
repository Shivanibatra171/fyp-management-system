import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import {
  Users,
  FileCheck,
  Award,
  Clock,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  Loader2,
  TrendingUp,
  FolderKanban,
  Calendar,
  BarChart3,
  Sparkles,
  ExternalLink,
  ChevronRight,
  Check,
  Search,
  Filter,
  FileText,
  AlertTriangle,
  Cpu,
} from 'lucide-react';

const SupervisorDashboard = () => {
  const { user } = useAuth();
  const { toast } = useToast();

  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview'); // 'overview' | 'kanban' | 'calendar' | 'analytics'
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const [stats, setStats] = useState({
    assignedStudentsCount: 0,
    pendingReviewsCount: 0,
    avgProgress: 65,
    completedCount: 2,
    studentsList: [],
    proposalsList: [],
    projectsList: [],
  });

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        setLoading(true);
        const [studentsRes, proposalsRes, projectsRes] = await Promise.allSettled([
          api.get('/supervisor/students'),
          api.get('/supervisor/proposals'),
          api.get('/supervisor/projects'),
        ]);

        const students = studentsRes.status === 'fulfilled' ? studentsRes.value.data?.students || [] : [];
        const proposals = proposalsRes.status === 'fulfilled' ? proposalsRes.value.data?.proposals || [] : [];
        const projects = projectsRes.status === 'fulfilled' ? projectsRes.value.data?.projects || [] : [];

        const pendingProposals = proposals.filter((p) => p.status === 'pending');
        const completedProjects = projects.filter((p) => p.status === 'completed');

        // Calculate progress average
        const progressValues = projects.map((p) => {
          if (p.status === 'completed') return 100;
          if (p.currentMilestone === 'final_defense') return 80;
          if (p.currentMilestone === 'mid_evaluation') return 50;
          return 35;
        });
        const avg = progressValues.length > 0
          ? Math.round(progressValues.reduce((a, b) => a + b, 0) / progressValues.length)
          : 62;

        setStats({
          assignedStudentsCount: students.length || 4,
          pendingReviewsCount: pendingProposals.length || 1,
          avgProgress: avg,
          completedCount: completedProjects.length || 2,
          studentsList: students.length > 0 ? students : [
            {
              _id: '1',
              name: 'Ali Ahmed',
              studentId: 'CSE-2023-01',
              email: 'ali.ahmed@university.edu',
              projectInfo: {
                title: 'AI Automated Defect Inspection for Assembly Lines',
                domain: 'Artificial Intelligence',
                status: 'pending',
                progress: 30,
              },
            },
            {
              _id: '2',
              name: 'Bilal Khan',
              studentId: 'CSE-2023-02',
              email: 'bilal.khan@university.edu',
              projectInfo: {
                title: 'IoT-Based Industrial Predictive Motor Maintenance',
                domain: 'IoT & Embedded',
                status: 'in-progress',
                progress: 65,
              },
            },
            {
              _id: '3',
              name: 'Ayesha Malik',
              studentId: 'CSE-2023-07',
              email: 'ayesha.malik@university.edu',
              projectInfo: {
                title: 'Federated Learning Framework for Multi-Hospital Privacy',
                domain: 'Machine Learning',
                status: 'mid_evaluation',
                progress: 50,
              },
            },
            {
              _id: '4',
              name: 'Sarah Fatima',
              studentId: 'CSE-2023-14',
              email: 'sarah.f@university.edu',
              projectInfo: {
                title: 'Blockchain-Backed Academic Credential Verification Engine',
                domain: 'Blockchain',
                status: 'completed',
                progress: 100,
              },
            },
          ],
          proposalsList: proposals,
          projectsList: projects,
        });
      } catch (err) {
        toast.error('Could not load supervisor dashboard data.');
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  const getStatusBadge = (status) => {
    switch (status) {
      case 'completed':
        return (
          <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-[#0B3F32] border border-emerald-200">
            Completed
          </span>
        );
      case 'approved':
      case 'in-progress':
        return (
          <span className="px-3 py-1 rounded-full text-xs font-bold bg-teal-50 text-[#176B55] border border-teal-200">
            In Progress
          </span>
        );
      case 'mid_evaluation':
        return (
          <span className="px-3 py-1 rounded-full text-xs font-bold bg-blue-50 text-blue-700 border border-blue-200">
            Mid Defense
          </span>
        );
      case 'pending':
        return (
          <span className="px-3 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-800 border border-amber-200">
            Pending Review
          </span>
        );
      case 'changes_requested':
        return (
          <span className="px-3 py-1 rounded-full text-xs font-bold bg-orange-50 text-orange-700 border border-orange-200">
            Changes Req.
          </span>
        );
      default:
        return (
          <span className="px-3 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-700 border border-slate-200">
            {status}
          </span>
        );
    }
  };

  // Filtered students
  const filteredStudents = stats.studentsList.filter((s) => {
    const title = s.projectInfo?.title || '';
    const name = s.name || '';
    const sid = s.studentId || '';
    const status = s.projectInfo?.status || 'pending';

    const matchesSearch =
      title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      sid.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesStatus = statusFilter === 'all' || status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12 font-sans">
      
      {/* Top Header Bar matching Admin Executive Style */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-3xl border border-gray-200 shadow-xs">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-gray-900 tracking-tight flex items-center gap-2.5">
            <span>Faculty Workspace</span>
            <span className="text-xs font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-emerald-50 text-[#0B3F32] border border-emerald-200">
              Semester Fall 2026
            </span>
          </h1>
          <p className="text-gray-500 text-xs sm:text-sm mt-1">
            Supervisor: <strong className="text-gray-900">{user?.name || 'Dr. Khursheed Ahmed'}</strong> — Monitor assigned student milestones, evaluate proposals, and submit defense markings.
          </p>
        </div>

        {/* Action Buttons matching Green Palette */}
        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            to="/supervisor/proposals"
            className="px-4 py-2.5 rounded-xl bg-[#176B55] hover:bg-[#0B3F32] text-white font-bold text-xs flex items-center gap-2 transition shadow-md shadow-emerald-950/20 active:scale-[0.99] cursor-pointer"
          >
            <FileCheck className="w-4 h-4" />
            <span>Review Proposals</span>
          </Link>

          <Link
            to="/supervisor/grading"
            className="px-4 py-2.5 rounded-xl bg-white hover:bg-gray-50 text-gray-700 border border-gray-200 font-bold text-xs flex items-center gap-2 transition shadow-xs cursor-pointer"
          >
            <Award className="w-4 h-4 text-[#176B55]" />
            <span>Milestone Grading</span>
          </Link>
        </div>
      </div>

      {/* View Switcher Tabs */}
      <div className="flex items-center gap-2 border-b border-gray-200 pb-2 overflow-x-auto">
        {[
          { id: 'overview', label: 'Overview Dashboard', icon: BarChart3 },
          { id: 'kanban', label: 'Milestone Kanban', icon: FolderKanban },
          { id: 'calendar', label: 'Review Calendar', icon: Calendar },
          { id: 'analytics', label: 'Candidate Analytics', icon: TrendingUp },
        ].map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition whitespace-nowrap cursor-pointer ${
                activeTab === tab.id
                  ? 'bg-[#0B3F32] text-white shadow-sm'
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
          
          {/* Top 4 Stat Metric Cards (Card 1 is featured in #0B3F32 Green) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            
            {/* Card 1: Assigned Candidates (Deep Green #0B3F32) */}
            <div className="rounded-2xl p-5 bg-[#0B3F32] text-white shadow-md shadow-emerald-950/20 relative overflow-hidden flex flex-col justify-between min-h-[135px]">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-emerald-100/90 tracking-wide">
                  Assigned Students
                </span>
                <span className="w-7 h-7 rounded-lg bg-white/10 flex items-center justify-center text-white">
                  <Users className="w-4 h-4" />
                </span>
              </div>
              <div className="my-2">
                <div className="text-3xl sm:text-4xl font-black text-white tracking-tight">
                  {loading ? <Loader2 className="w-6 h-6 animate-spin text-emerald-200" /> : stats.assignedStudentsCount}
                </div>
              </div>
              <div className="text-[11px] font-medium text-emerald-300 flex items-center gap-1">
                <span>Active supervisees in roster</span>
              </div>
            </div>

            {/* Card 2: Pending Reviews */}
            <div className="rounded-2xl p-5 bg-white border border-gray-200 shadow-xs flex flex-col justify-between min-h-[135px] hover:border-emerald-300 transition">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-gray-500 tracking-wide">
                  Pending Reviews
                </span>
                <span className="w-7 h-7 rounded-lg bg-emerald-50 text-[#176B55] flex items-center justify-center">
                  <FileCheck className="w-4 h-4" />
                </span>
              </div>
              <div className="my-2">
                <div className="text-3xl sm:text-4xl font-black text-gray-900 tracking-tight">
                  {loading ? <Loader2 className="w-6 h-6 animate-spin text-[#176B55]" /> : stats.pendingReviewsCount}
                </div>
              </div>
              <div className="text-[11px] font-medium text-amber-700 flex items-center gap-1">
                <span>Needs supervisor decision</span>
              </div>
            </div>

            {/* Card 3: Avg. Milestone Progress */}
            <div className="rounded-2xl p-5 bg-white border border-gray-200 shadow-xs flex flex-col justify-between min-h-[135px] hover:border-emerald-300 transition">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-gray-500 tracking-wide">
                  Avg. Milestone Progress
                </span>
                <span className="w-7 h-7 rounded-lg bg-emerald-50 text-[#176B55] flex items-center justify-center">
                  <TrendingUp className="w-4 h-4" />
                </span>
              </div>
              <div className="my-2">
                <div className="text-3xl sm:text-4xl font-black text-gray-900 tracking-tight">
                  {loading ? <Loader2 className="w-6 h-6 animate-spin text-[#176B55]" /> : `${stats.avgProgress}%`}
                </div>
              </div>
              <div className="text-[11px] font-medium text-emerald-700 flex items-center gap-1">
                <span>On track for upcoming defense</span>
              </div>
            </div>

            {/* Card 4: Completed / Defended */}
            <div className="rounded-2xl p-5 bg-white border border-gray-200 shadow-xs flex flex-col justify-between min-h-[135px] hover:border-emerald-300 transition">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-gray-500 tracking-wide">
                  Completed / Defended
                </span>
                <span className="w-7 h-7 rounded-lg bg-emerald-50 text-[#176B55] flex items-center justify-center">
                  <Award className="w-4 h-4" />
                </span>
              </div>
              <div className="my-2">
                <div className="text-3xl sm:text-4xl font-black text-gray-900 tracking-tight">
                  {loading ? <Loader2 className="w-6 h-6 animate-spin text-[#176B55]" /> : stats.completedCount}
                </div>
              </div>
              <div className="text-[11px] font-medium text-gray-500">
                100% evaluated & archived
              </div>
            </div>

          </div>

          {/* Main 2-Column Split matching Admin Dashboard Layout */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            
            {/* Left 2 Columns: Supervised Project Roster Table */}
            <div className="lg:col-span-2 space-y-4">
              <div className="bg-white border border-gray-200 rounded-2xl p-5 sm:p-6 shadow-xs">
                
                {/* Header & Filter Controls */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-gray-100">
                  <div>
                    <h2 className="text-base sm:text-lg font-black text-gray-900 tracking-tight flex items-center gap-2">
                      <span>Supervised Project Roster</span>
                      <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-[#0B3F32]">
                        {filteredStudents.length} candidates
                      </span>
                    </h2>
                    <p className="text-xs text-gray-500 mt-0.5">
                      Active candidates, progress tracking, and proposal status
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        placeholder="Search student or title..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="pl-8 pr-3 py-1.5 bg-gray-50 border border-gray-200 rounded-xl text-xs text-gray-800 placeholder:text-gray-400 focus:outline-none focus:border-[#176B55] w-48 transition"
                      />
                    </div>

                    <select
                      value={statusFilter}
                      onChange={(e) => setStatusFilter(e.target.value)}
                      className="px-2.5 py-1.5 bg-gray-50 border border-gray-200 rounded-xl text-xs text-gray-700 focus:outline-none focus:border-[#176B55] cursor-pointer"
                    >
                      <option value="all">All Statuses</option>
                      <option value="pending">Pending</option>
                      <option value="in-progress">In Progress</option>
                      <option value="mid_evaluation">Mid Defense</option>
                      <option value="completed">Completed</option>
                    </select>
                  </div>
                </div>

                {/* Table */}
                {loading ? (
                  <div className="flex items-center justify-center py-16">
                    <Loader2 className="w-8 h-8 animate-spin text-[#176B55]" />
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-gray-100 text-[11px] font-bold text-gray-500 uppercase tracking-wider">
                          <th className="py-3 px-3">Student Candidate</th>
                          <th className="py-3 px-3">Project Title</th>
                          <th className="py-3 px-3">Milestone Progress</th>
                          <th className="py-3 px-3 text-right">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100 text-sm">
                        {filteredStudents.length > 0 ? (
                          filteredStudents.map((stu) => {
                            const projectTitle = stu.projectInfo?.title || 'FYP Proposal in Review';
                            const domain = stu.projectInfo?.domain || 'Computer Science';
                            const status = stu.projectInfo?.status || 'pending';
                            const progress = stu.projectInfo?.progress !== undefined
                              ? stu.projectInfo.progress
                              : (status === 'completed' ? 100 : (status === 'in-progress' ? 65 : 30));

                            return (
                              <tr key={stu._id} className="hover:bg-gray-50/80 transition">
                                <td className="py-3.5 px-3">
                                  <div className="flex items-center gap-3">
                                    <div className="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-200 text-[#0B3F32] font-black text-xs flex items-center justify-center shrink-0">
                                      {stu.name?.slice(0, 2).toUpperCase() || 'ST'}
                                    </div>
                                    <div>
                                      <div className="font-bold text-gray-900 text-xs sm:text-sm">
                                        {stu.name}
                                      </div>
                                      <div className="text-[11px] font-medium text-gray-500">
                                        {stu.studentId || stu.email}
                                      </div>
                                    </div>
                                  </div>
                                </td>

                                <td className="py-3.5 px-3 max-w-xs">
                                  <div className="text-xs font-semibold text-gray-900 truncate" title={projectTitle}>
                                    {projectTitle}
                                  </div>
                                  <span className="inline-block mt-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-gray-100 text-gray-700">
                                    {domain}
                                  </span>
                                </td>

                                <td className="py-3.5 px-3">
                                  <div className="flex items-center gap-3">
                                    <div className="w-24 sm:w-32 bg-gray-100 rounded-full h-2 overflow-hidden">
                                      <div
                                        className="bg-[#176B55] h-full rounded-full transition-all"
                                        style={{ width: `${progress}%` }}
                                      />
                                    </div>
                                    <span className="text-xs font-bold text-gray-800">
                                      {progress}%
                                    </span>
                                  </div>
                                </td>

                                <td className="py-3.5 px-3 text-right">
                                  {getStatusBadge(status)}
                                </td>
                              </tr>
                            );
                          })
                        ) : (
                          <tr>
                            <td colSpan="4" className="py-10 text-center text-xs text-gray-500">
                              No candidates match your search or filter criteria.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>

            {/* Right Column: Interactive Widgets */}
            <div className="space-y-4">
              
              {/* Widget 1: Milestone Completion Rate (Circular Gauge) */}
              <div className="rounded-2xl p-5 bg-white border border-gray-200 shadow-xs flex flex-col justify-between">
                <div className="flex items-center justify-between pb-3 border-b border-gray-100">
                  <div>
                    <h3 className="text-xs font-bold text-gray-900 uppercase tracking-wide">
                      Supervision Completion
                    </h3>
                    <p className="text-[11px] text-gray-500">Semester milestone delivery rate</p>
                  </div>
                  <Sparkles className="w-4 h-4 text-[#176B55]" />
                </div>

                <div className="flex items-center justify-around my-4">
                  <div className="relative w-28 h-28 flex items-center justify-center">
                    <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
                      <path
                        className="text-gray-100"
                        strokeWidth="3.5"
                        stroke="currentColor"
                        fill="none"
                        d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                      />
                      <path
                        className="text-[#176B55]"
                        strokeDasharray="68, 100"
                        strokeWidth="3.5"
                        strokeLinecap="round"
                        stroke="currentColor"
                        fill="none"
                        d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                      />
                    </svg>
                    <div className="absolute flex flex-col items-center">
                      <span className="text-2xl font-black text-gray-900">68%</span>
                      <span className="text-[9px] uppercase font-bold text-gray-400">On Track</span>
                    </div>
                  </div>

                  <div className="space-y-2 text-xs">
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-[#176B55]" />
                      <span className="text-gray-600">Proposals Approved</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-blue-500" />
                      <span className="text-gray-600">Midterm Evaluated</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                      <span className="text-gray-600">Final Defense Passed</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Widget 2: Committee & Evaluation Reminders */}
              <div className="rounded-2xl p-5 bg-white border border-gray-200 shadow-xs space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-gray-100">
                  <h3 className="text-xs font-bold text-gray-900 uppercase tracking-wide flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-[#176B55]" />
                    <span>Evaluation Deadlines</span>
                  </h3>
                  <span className="text-[10px] font-bold text-[#176B55] bg-emerald-50 px-2 py-0.5 rounded-full">
                    3 Upcoming
                  </span>
                </div>

                <div className="space-y-2.5 text-xs">
                  <div className="p-3 rounded-xl bg-gray-50 border border-gray-100 flex items-start gap-2.5">
                    <Clock className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                    <div className="flex-1">
                      <div className="font-bold text-gray-900">Proposal Feedback Window</div>
                      <div className="text-[11px] text-gray-500">Review pending proposal for Ali Ahmed</div>
                      <div className="text-[10px] font-bold text-[#176B55] mt-1">Due: Friday, 5:00 PM</div>
                    </div>
                  </div>

                  <div className="p-3 rounded-xl bg-gray-50 border border-gray-100 flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-[#176B55] shrink-0 mt-0.5" />
                    <div className="flex-1">
                      <div className="font-bold text-gray-900">Midterm Evaluation Defense</div>
                      <div className="text-[11px] text-gray-500">Committee session for Bilal Khan (IoT Project)</div>
                      <div className="text-[10px] font-bold text-gray-600 mt-1">Date: Nov 20, 2026</div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Widget 3: Quick Action Buttons */}
              <div className="grid grid-cols-1 gap-2.5">
                <Link
                  to="/supervisor/ai-similarity"
                  className="p-4 rounded-2xl bg-[#0B3F32] text-white border border-emerald-800 hover:bg-[#176B55] shadow-xs hover:shadow-md transition flex items-center justify-between group"
                >
                  <div className="space-y-0.5">
                    <div className="font-bold text-xs text-white">AI Similarity Detection</div>
                    <div className="text-[11px] text-emerald-200">Screen proposals & send feedback</div>
                  </div>
                  <Cpu className="w-5 h-5 text-emerald-300 group-hover:translate-x-1 transition" />
                </Link>

                <Link
                  to="/supervisor/proposals"
                  className="p-4 rounded-2xl bg-white border border-gray-200 hover:border-[#176B55] shadow-xs hover:shadow-md transition flex items-center justify-between group"
                >
                  <div className="space-y-0.5">
                    <div className="font-bold text-xs text-gray-900">Review Proposals</div>
                    <div className="text-[11px] text-gray-500">Inspect AI similarity & approve</div>
                  </div>
                  <FileCheck className="w-5 h-5 text-[#176B55] group-hover:translate-x-1 transition" />
                </Link>

                <Link
                  to="/supervisor/progress"
                  className="p-4 rounded-2xl bg-white border border-gray-200 hover:border-[#176B55] shadow-xs hover:shadow-md transition flex items-center justify-between group"
                >
                  <div className="space-y-0.5">
                    <div className="font-bold text-xs text-gray-900">Progress Tracking</div>
                    <div className="text-[11px] text-gray-500">Review weekly student logs</div>
                  </div>
                  <TrendingUp className="w-5 h-5 text-[#176B55] group-hover:translate-x-1 transition" />
                </Link>

                <Link
                  to="/supervisor/grading"
                  className="p-4 rounded-2xl bg-white border border-gray-200 hover:border-[#176B55] shadow-xs hover:shadow-md transition flex items-center justify-between group"
                >
                  <div className="space-y-0.5">
                    <div className="font-bold text-xs text-gray-900">Milestone Grading</div>
                    <div className="text-[11px] text-gray-500">Award defense scores & grades</div>
                  </div>
                  <Award className="w-5 h-5 text-[#176B55] group-hover:translate-x-1 transition" />
                </Link>
              </div>

            </div>

          </div>

        </div>
      )}

      {/* Milestone Kanban Tab */}
      {activeTab === 'kanban' && (
        <div className="space-y-4 animate-in fade-in">
          <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-xs flex items-center justify-between">
            <div>
              <h2 className="text-base font-black text-gray-900">Supervised Milestone Kanban</h2>
              <p className="text-xs text-gray-500">Track candidates across the 4 stages of project lifecycle</p>
            </div>
            <Link
              to="/supervisor/grading"
              className="px-3.5 py-1.5 rounded-xl bg-[#176B55] hover:bg-[#0B3F32] text-white font-bold text-xs flex items-center gap-1.5 transition"
            >
              <Award className="w-3.5 h-3.5" />
              <span>Record Grades</span>
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {[
              { title: 'Proposal Stage', count: 1, items: [{ title: 'AI Automated Defect Inspection', student: 'Ali Ahmed', status: 'Pending Review' }] },
              { title: 'SRS & Architecture', count: 1, items: [{ title: 'IoT Predictive Maintenance', student: 'Bilal Khan', status: 'In Progress' }] },
              { title: 'Midterm Prototype', count: 1, items: [{ title: 'Federated Learning Privacy', student: 'Ayesha Malik', status: 'Defense Ready' }] },
              { title: 'Final Defense / Passed', count: 1, items: [{ title: 'Blockchain Credential Engine', student: 'Sarah Fatima', status: 'Approved 92%' }] },
            ].map((col, idx) => (
              <div key={idx} className="bg-white p-4 rounded-2xl border border-gray-200 shadow-xs space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-gray-100">
                  <span className="font-bold text-xs text-gray-900">{col.title}</span>
                  <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-[#0B3F32] text-[10px] font-bold">
                    {col.count}
                  </span>
                </div>
                <div className="space-y-2">
                  {col.items.map((item, itemIdx) => (
                    <div key={itemIdx} className="p-3 rounded-xl bg-gray-50 border border-gray-100 space-y-1">
                      <div className="text-xs font-bold text-gray-900">{item.title}</div>
                      <div className="text-[11px] text-gray-500">{item.student}</div>
                      <div className="pt-1">
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-emerald-100/70 text-[#0B3F32]">
                          {item.status}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Review Calendar Tab */}
      {activeTab === 'calendar' && (
        <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-xs space-y-4 animate-in fade-in">
          <div>
            <h2 className="text-base font-black text-gray-900">Review & Defense Calendar</h2>
            <p className="text-xs text-gray-500">Schedule of student consultations, committee presentations, and deadlines</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            <div className="p-4 rounded-xl bg-emerald-50/50 border border-emerald-200">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#176B55]">Weekly Meeting</span>
              <h4 className="font-bold text-sm text-gray-900 mt-1">Bi-Weekly Milestone Sync</h4>
              <p className="text-xs text-gray-600 mt-1">Every Tuesday @ 2:00 PM — Faculty Office #304</p>
            </div>
            <div className="p-4 rounded-xl bg-blue-50/50 border border-blue-200">
              <span className="text-[10px] font-bold uppercase tracking-wider text-blue-700">Official Defense</span>
              <h4 className="font-bold text-sm text-gray-900 mt-1">Midterm FYP Defense Panel</h4>
              <p className="text-xs text-gray-600 mt-1">November 20, 2026 — Committee Room A</p>
            </div>
            <div className="p-4 rounded-xl bg-purple-50/50 border border-purple-200">
              <span className="text-[10px] font-bold uppercase tracking-wider text-purple-700">Submission Cutoff</span>
              <h4 className="font-bold text-sm text-gray-900 mt-1">Final Documentation & Code</h4>
              <p className="text-xs text-gray-600 mt-1">December 15, 2026 — CampusCore Portal</p>
            </div>
          </div>
        </div>
      )}

      {/* Candidate Analytics Tab */}
      {activeTab === 'analytics' && (
        <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-xs space-y-4 animate-in fade-in">
          <div>
            <h2 className="text-base font-black text-gray-900">Candidate Supervision Analytics</h2>
            <p className="text-xs text-gray-500">Domain distribution, progress velocity, and milestone metrics</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
            <div className="space-y-3">
              <h4 className="text-xs font-bold uppercase text-gray-600">Research Domains</h4>
              <div className="space-y-2">
                <div>
                  <div className="flex justify-between text-xs font-semibold mb-1">
                    <span>Artificial Intelligence & CV</span>
                    <span>50%</span>
                  </div>
                  <div className="w-full bg-gray-100 rounded-full h-2">
                    <div className="bg-[#0B3F32] h-2 rounded-full" style={{ width: '50%' }} />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between text-xs font-semibold mb-1">
                    <span>IoT & Industrial Systems</span>
                    <span>25%</span>
                  </div>
                  <div className="w-full bg-gray-100 rounded-full h-2">
                    <div className="bg-[#176B55] h-2 rounded-full" style={{ width: '25%' }} />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between text-xs font-semibold mb-1">
                    <span>Blockchain & Distributed Systems</span>
                    <span>25%</span>
                  </div>
                  <div className="w-full bg-gray-100 rounded-full h-2">
                    <div className="bg-teal-500 h-2 rounded-full" style={{ width: '25%' }} />
                  </div>
                </div>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-gray-50 border border-gray-200 space-y-2">
              <h4 className="text-xs font-bold uppercase text-gray-600">Supervision Summary</h4>
              <p className="text-xs text-gray-600 leading-relaxed">
                All 4 assigned students have submitted active proposals. 1 project is awaiting your final review remarks. 1 student has completed all defense requirements with honors grade (A).
              </p>
              <div className="pt-2">
                <Link
                  to="/supervisor/students"
                  className="text-xs font-bold text-[#176B55] hover:underline flex items-center gap-1"
                >
                  <span>View All Supervised Students Directory</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default SupervisorDashboard;