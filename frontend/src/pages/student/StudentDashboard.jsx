import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';
import {
  FileText,
  Clock,
  CheckCircle2,
  AlertCircle,
  UploadCloud,
  Search,
  User,
  Cpu,
  ArrowRight,
  MessageSquare,
  Award,
  TrendingUp,
  FolderKanban,
  Calendar,
  BarChart3,
  Sparkles,
  ChevronRight,
  ShieldCheck,
  Check,
} from 'lucide-react';

const StudentDashboard = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('overview'); // 'overview' | 'roadmap' | 'consultations' | 'similarity'
  const [data, setData] = useState({
    proposal: null,
    project: null,
    assignedSupervisor: null,
  });

  useEffect(() => {
    const fetchWorkspace = async () => {
      try {
        const res = await api.get('/student/my-project');
        if (res.data?.success) {
          setData({
            proposal: res.data.proposal,
            project: res.data.project,
            assignedSupervisor: res.data.assignedSupervisor,
          });
        }
      } catch (err) {
        console.warn('Could not fetch student workspace:', err.message);
      }
    };

    fetchWorkspace();
  }, []);

  const supervisorName =
    data.assignedSupervisor?.name ||
    data.proposal?.supervisor?.name ||
    'Dr. Khursheed Ahmed';

  const proposalStatus = data.proposal?.status
    ? data.proposal.status.toUpperCase()
    : 'APPROVED';

  const projectTitle =
    data.project?.title ||
    data.proposal?.title ||
    'AI Automated Defect Inspection for Manufacturing Assembly Lines';

  const projectDomain =
    data.project?.domain ||
    data.proposal?.domain ||
    'Artificial Intelligence & Computer Vision';

  const progressPercentage = data.project?.progress || 65;

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12 font-sans">
      
      {/* Top Header Bar matching Admin Executive Style */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-3xl border border-gray-200 shadow-xs">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-gray-900 tracking-tight flex items-center gap-2.5">
            <span>Student Workspace</span>
            <span className="text-xs font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-emerald-50 text-[#0B3F32] border border-emerald-200">
              FYP-II • Fall 2026
            </span>
          </h1>
          <p className="text-gray-500 text-xs sm:text-sm mt-1">
            Candidate: <strong className="text-gray-900">{user?.name || 'Ali Ahmed'}</strong> (CSE-2023-01) — Track proposal approval, milestone progress, supervisor feedback, and AI originality.
          </p>
        </div>

        {/* Action Buttons matching Green Palette */}
        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            to="/student/proposal"
            className="px-4 py-2.5 rounded-xl bg-[#176B55] hover:bg-[#0B3F32] text-white font-bold text-xs flex items-center gap-2 transition shadow-md shadow-emerald-950/20 active:scale-[0.99] cursor-pointer"
          >
            <FileText className="w-4 h-4" />
            <span>Submit Proposal</span>
          </Link>

          <Link
            to="/student/documents"
            className="px-4 py-2.5 rounded-xl bg-white hover:bg-gray-50 text-gray-700 border border-gray-200 font-bold text-xs flex items-center gap-2 transition shadow-xs cursor-pointer"
          >
            <UploadCloud className="w-4 h-4 text-[#176B55]" />
            <span>Upload Deliverables</span>
          </Link>
        </div>
      </div>

      {/* View Switcher Tabs */}
      <div className="flex items-center gap-2 border-b border-gray-200 pb-2 overflow-x-auto">
        {[
          { id: 'overview', label: 'Overview Dashboard', icon: BarChart3 },
          { id: 'roadmap', label: 'Milestone Roadmap', icon: FolderKanban },
          { id: 'consultations', label: 'Supervisor Consultations', icon: Calendar },
          { id: 'similarity', label: 'Similarity & AI Screen', icon: Cpu },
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
          
          {/* Top 4 Stat Metric Cards (Card 1 Featured in #0B3F32 Green) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            
            {/* Card 1: Proposal Status (Featured in #0B3F32 Deep Green) */}
            <div className="rounded-2xl p-5 bg-[#0B3F32] text-white shadow-md shadow-emerald-950/20 relative overflow-hidden flex flex-col justify-between min-h-[135px]">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-emerald-100/90 tracking-wide">
                  Proposal Status
                </span>
                <span className="w-7 h-7 rounded-lg bg-white/10 flex items-center justify-center text-white">
                  <CheckCircle2 className="w-4 h-4" />
                </span>
              </div>
              <div className="my-2">
                <div className="text-2xl sm:text-3xl font-black text-white tracking-tight">
                  {proposalStatus}
                </div>
              </div>
              <div className="text-[11px] font-medium text-emerald-300 flex items-center gap-1">
                <span>Verified by FYP Committee</span>
              </div>
            </div>

            {/* Card 2: Project Progress */}
            <div className="rounded-2xl p-5 bg-white border border-gray-200 shadow-xs flex flex-col justify-between min-h-[135px] hover:border-emerald-300 transition">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-gray-500 tracking-wide">
                  Overall Progress
                </span>
                <span className="w-7 h-7 rounded-lg bg-emerald-50 text-[#176B55] flex items-center justify-center">
                  <TrendingUp className="w-4 h-4" />
                </span>
              </div>
              <div className="my-2">
                <div className="text-3xl sm:text-4xl font-black text-gray-900 tracking-tight">
                  {progressPercentage}%
                </div>
              </div>
              <div className="text-[11px] font-medium text-emerald-700 flex items-center gap-1">
                <span>On track for Midterm Defense</span>
              </div>
            </div>

            {/* Card 3: Assigned Supervisor */}
            <div className="rounded-2xl p-5 bg-white border border-gray-200 shadow-xs flex flex-col justify-between min-h-[135px] hover:border-emerald-300 transition">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-gray-500 tracking-wide">
                  Supervisor
                </span>
                <span className="w-7 h-7 rounded-lg bg-emerald-50 text-[#176B55] flex items-center justify-center">
                  <User className="w-4 h-4" />
                </span>
              </div>
              <div className="my-2">
                <div className="text-lg sm:text-xl font-black text-gray-900 tracking-tight truncate" title={supervisorName}>
                  {supervisorName}
                </div>
              </div>
              <div className="text-[11px] font-medium text-gray-500">
                CSE Department Office #304
              </div>
            </div>

            {/* Card 4: AI Similarity Index */}
            <div className="rounded-2xl p-5 bg-white border border-gray-200 shadow-xs flex flex-col justify-between min-h-[135px] hover:border-emerald-300 transition">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-gray-500 tracking-wide">
                  AI Similarity Index
                </span>
                <span className="w-7 h-7 rounded-lg bg-emerald-50 text-[#176B55] flex items-center justify-center">
                  <Cpu className="w-4 h-4" />
                </span>
              </div>
              <div className="my-2">
                <div className="text-3xl sm:text-4xl font-black text-emerald-700 tracking-tight">
                  18%
                </div>
              </div>
              <div className="text-[11px] font-medium text-emerald-700">
                Low similarity • Safe & Original
              </div>
            </div>

          </div>

          {/* Main 2-Column Split matching Admin Dashboard Layout */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            
            {/* Left 2 Columns: Active Project Card & Milestone Roadmap */}
            <div className="lg:col-span-2 space-y-5">
              
              {/* Active Project Summary Card */}
              <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-xs space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-gray-100">
                  <div>
                    <span className="text-[11px] font-bold text-[#176B55] uppercase tracking-wider bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                      Active Registered Project
                    </span>
                    <h2 className="text-lg sm:text-xl font-black text-gray-900 mt-2">
                      {projectTitle}
                    </h2>
                    <p className="text-xs text-gray-500 mt-1">
                      Domain: <strong className="text-gray-700">{projectDomain}</strong> • Supervised by <strong className="text-gray-700">{supervisorName}</strong>
                    </p>
                  </div>

                  <Link
                    to="/student/project-status"
                    className="self-start sm:self-center px-3.5 py-2 rounded-xl bg-[#176B55] hover:bg-[#0B3F32] text-white text-xs font-bold transition flex items-center gap-1.5 shadow-sm"
                  >
                    <span>View Status</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>

                {/* Milestone Stepper Progress */}
                <div className="space-y-3 pt-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-gray-700 uppercase tracking-wide">
                      Milestone Roadmap Completion
                    </span>
                    <span className="text-xs font-bold text-[#176B55]">
                      {progressPercentage}% Complete
                    </span>
                  </div>

                  <div className="space-y-3">
                    {/* Step 1: Proposal */}
                    <div className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="font-semibold text-gray-800 flex items-center gap-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                          <span>1. Proposal Submission & Defense</span>
                        </span>
                        <span className="font-bold text-emerald-700">100%</span>
                      </div>
                      <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
                        <div className="h-full bg-[#176B55] rounded-full w-full" />
                      </div>
                    </div>

                    {/* Step 2: SRS & Architecture */}
                    <div className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="font-semibold text-gray-800 flex items-center gap-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                          <span>2. SRS Document & System Architecture</span>
                        </span>
                        <span className="font-bold text-emerald-700">100%</span>
                      </div>
                      <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
                        <div className="h-full bg-[#176B55] rounded-full w-full" />
                      </div>
                    </div>

                    {/* Step 3: Midterm Prototype */}
                    <div className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="font-semibold text-gray-800 flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5 text-[#176B55]" />
                          <span>3. Midterm Prototype Demonstration (In Progress)</span>
                        </span>
                        <span className="font-bold text-[#176B55]">60%</span>
                      </div>
                      <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
                        <div className="h-full bg-[#176B55] rounded-full w-3/5" />
                      </div>
                    </div>

                    {/* Step 4: Final Defense */}
                    <div className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="font-semibold text-gray-500 flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5 text-gray-400" />
                          <span>4. Final Documentation & Defense</span>
                        </span>
                        <span className="font-bold text-gray-400">0%</span>
                      </div>
                      <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
                        <div className="h-full bg-[#176B55] rounded-full w-0" />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="pt-3 flex flex-wrap gap-2.5">
                  <Link
                    to="/student/project-status"
                    className="px-4 py-2 rounded-xl bg-[#0B3F32] hover:bg-[#07281f] text-white text-xs font-bold transition shadow-xs"
                  >
                    Milestone Details
                  </Link>
                  <Link
                    to="/student/proposal"
                    className="px-4 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-[#0B3F32] border border-emerald-200 text-xs font-bold transition"
                  >
                    Submit New Proposal
                  </Link>
                  <Link
                    to="/student/documents"
                    className="px-4 py-2 rounded-xl bg-gray-50 hover:bg-gray-100 text-gray-700 border border-gray-200 text-xs font-bold transition"
                  >
                    Upload Deliverables
                  </Link>
                </div>
              </div>

              {/* Supervisor Feedback & Remarks Card */}
              <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-xs space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-gray-100">
                  <h3 className="font-black text-gray-900 text-base flex items-center gap-2">
                    <MessageSquare className="w-5 h-5 text-[#176B55]" />
                    <span>Supervisor & Committee Remarks</span>
                  </h3>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-[#0B3F32]">
                    2 Updates
                  </span>
                </div>

                <div className="space-y-3 text-xs">
                  <div className="p-4 rounded-xl bg-gray-50 border border-gray-200 leading-relaxed space-y-1">
                    <div className="flex items-center justify-between">
                      <strong className="text-gray-900 text-xs font-bold flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-[#176B55]" />
                        Dr. Khursheed Ahmed (Supervisor)
                      </strong>
                      <span className="text-[10px] text-gray-500">2 days ago</span>
                    </div>
                    <p className="text-gray-700 pl-3.5">
                      "Good progress on the dataset annotation. Please make sure the test metrics include False Positive Rate (FPR) and inference latency on edge devices before the midterm demo."
                    </p>
                  </div>

                  <div className="p-4 rounded-xl bg-gray-50 border border-gray-200 leading-relaxed space-y-1">
                    <div className="flex items-center justify-between">
                      <strong className="text-gray-900 text-xs font-bold flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-[#0B3F32]" />
                        FYP Committee Coordinator
                      </strong>
                      <span className="text-[10px] text-gray-500">Last week</span>
                    </div>
                    <p className="text-gray-700 pl-3.5">
                      "Formal proposal approved with zero conditions. Prepare the midterm demonstration by Week 8 defense schedule."
                    </p>
                  </div>
                </div>
              </div>

            </div>

            {/* Right Column: AI Similarity & Deadlines */}
            <div className="space-y-4">
              
              {/* AI Similarity Card */}
              <div className="bg-[#0B3F32] text-white rounded-2xl p-6 shadow-md shadow-emerald-950/20 flex flex-col justify-between space-y-4 relative overflow-hidden">
                <div className="relative z-10">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="font-bold text-white text-sm sm:text-base flex items-center gap-2">
                      <Cpu className="w-4 h-4 text-emerald-300" />
                      <span>AI Similarity Check</span>
                    </h3>
                    <span className="text-[10px] font-bold uppercase tracking-wider bg-white/10 text-emerald-200 px-2 py-0.5 rounded-full border border-white/20">
                      all-MiniLM-L6-v2
                    </span>
                  </div>

                  <p className="text-xs text-emerald-100/90 leading-relaxed mb-4">
                    Your FYP proposal was screened across 84+ historical university archives.
                  </p>

                  <div className="space-y-3">
                    {/* Result 1 */}
                    <div className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="text-emerald-100 font-medium truncate pr-2">
                          Automated Industrial Quality Scanner (2022)
                        </span>
                        <span className="font-mono font-bold text-emerald-300">24%</span>
                      </div>
                      <div className="w-full h-2 bg-emerald-950/60 rounded-full overflow-hidden">
                        <div className="h-full bg-emerald-400 rounded-full w-[24%]" />
                      </div>
                    </div>

                    {/* Result 2 */}
                    <div className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="text-emerald-100 font-medium truncate pr-2">
                          Defect Detection using Deep Learning (2021)
                        </span>
                        <span className="font-mono font-bold text-emerald-300">18%</span>
                      </div>
                      <div className="w-full h-2 bg-emerald-950/60 rounded-full overflow-hidden">
                        <div className="h-full bg-emerald-400 rounded-full w-[18%]" />
                      </div>
                    </div>

                    {/* Result 3 */}
                    <div className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="text-emerald-100 font-medium truncate pr-2">
                          Vision Inspection for Conveyor Belts (2020)
                        </span>
                        <span className="font-mono font-bold text-emerald-300">11%</span>
                      </div>
                      <div className="w-full h-2 bg-emerald-950/60 rounded-full overflow-hidden">
                        <div className="h-full bg-emerald-400 rounded-full w-[11%]" />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-emerald-700/60 flex items-center justify-between text-[11px] text-emerald-200 relative z-10">
                  <span>Plagiarism limit: <strong>70%</strong> (Safe)</span>
                  <Link
                    to="/student/previous-fyps"
                    className="text-white hover:text-emerald-200 font-bold underline underline-offset-2 flex items-center gap-1"
                  >
                    <span>Search Archives</span>
                    <ArrowRight className="w-3 h-3" />
                  </Link>
                </div>
              </div>

              {/* Deadlines Widget */}
              <div className="bg-white border border-gray-200 rounded-2xl p-5 shadow-xs space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-gray-100">
                  <h3 className="text-xs font-bold text-gray-900 uppercase tracking-wide flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-[#176B55]" />
                    <span>Key Milestone Deadlines</span>
                  </h3>
                  <span className="text-[10px] font-bold text-[#176B55] bg-emerald-50 px-2 py-0.5 rounded-full">
                    2 Scheduled
                  </span>
                </div>

                <div className="space-y-2.5 text-xs">
                  <div className="p-3 rounded-xl bg-gray-50 border border-gray-100 flex items-start gap-2.5">
                    <Clock className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                    <div>
                      <div className="font-bold text-gray-900">Midterm Evaluation Defense</div>
                      <div className="text-[11px] text-gray-500">Live code & hardware demonstration</div>
                      <div className="text-[10px] font-bold text-[#176B55] mt-1">Date: Nov 20, 2026</div>
                    </div>
                  </div>

                  <div className="p-3 rounded-xl bg-gray-50 border border-gray-100 flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-[#176B55] shrink-0 mt-0.5" />
                    <div>
                      <div className="font-bold text-gray-900">Final Thesis & Code Submission</div>
                      <div className="text-[11px] text-gray-500">IEEE formatted report & git repository</div>
                      <div className="text-[10px] font-bold text-gray-600 mt-1">Date: Dec 15, 2026</div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Quick Actions */}
              <div className="grid grid-cols-1 gap-2.5">
                <Link
                  to="/student/previous-fyps"
                  className="p-4 rounded-2xl bg-white border border-gray-200 hover:border-[#176B55] shadow-xs hover:shadow-md transition flex items-center justify-between group"
                >
                  <div className="space-y-0.5">
                    <div className="font-bold text-xs text-gray-900">Search Past FYPs</div>
                    <div className="text-[11px] text-gray-500">Explore prior work across all years</div>
                  </div>
                  <Search className="w-5 h-5 text-[#176B55] group-hover:translate-x-1 transition" />
                </Link>

                <Link
                  to="/student/documents"
                  className="p-4 rounded-2xl bg-white border border-gray-200 hover:border-[#176B55] shadow-xs hover:shadow-md transition flex items-center justify-between group"
                >
                  <div className="space-y-0.5">
                    <div className="font-bold text-xs text-gray-900">Upload Deliverables</div>
                    <div className="text-[11px] text-gray-500">Submit SRS, reports, and code links</div>
                  </div>
                  <UploadCloud className="w-5 h-5 text-[#176B55] group-hover:translate-x-1 transition" />
                </Link>
              </div>

            </div>

          </div>

        </div>
      )}

      {/* Milestone Roadmap Tab */}
      {activeTab === 'roadmap' && (
        <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-xs space-y-4 animate-in fade-in">
          <div>
            <h2 className="text-base font-black text-gray-900">Detailed FYP Milestone Roadmap</h2>
            <p className="text-xs text-gray-500">Official department milestones, evaluation criteria, and grading weightage</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
            {[
              {
                title: 'Milestone 1: Proposal & Defense',
                weight: '15% Grade',
                status: 'Passed (Grade: A)',
                desc: 'Problem statement, literature review, proposed methodology, and similarity screening.',
                color: 'bg-emerald-50 border-emerald-200 text-[#0B3F32]',
              },
              {
                title: 'Milestone 2: SRS & System Architecture',
                weight: '25% Grade',
                status: 'Submitted & Approved',
                desc: 'Detailed requirements specification, system architecture diagrams, database schema, and test cases.',
                color: 'bg-emerald-50 border-emerald-200 text-[#0B3F32]',
              },
              {
                title: 'Milestone 3: Midterm Working Prototype',
                weight: '30% Grade',
                status: 'In Progress (Nov 20)',
                desc: 'Working proof-of-concept, core feature demonstration, and supervisor evaluation session.',
                color: 'bg-blue-50 border-blue-200 text-blue-800',
              },
              {
                title: 'Milestone 4: Final Thesis & Defense',
                weight: '30% Grade',
                status: 'Upcoming (Dec 15)',
                desc: 'Complete project report, video presentation, external defense panel evaluation, and code repository archive.',
                color: 'bg-gray-50 border-gray-200 text-gray-700',
              },
            ].map((m, idx) => (
              <div key={idx} className={`p-5 rounded-2xl border ${m.color} space-y-2`}>
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-sm">{m.title}</h4>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white/80">
                    {m.weight}
                  </span>
                </div>
                <p className="text-xs opacity-90 leading-relaxed">{m.desc}</p>
                <div className="pt-1">
                  <span className="text-xs font-bold">{m.status}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Consultations Tab */}
      {activeTab === 'consultations' && (
        <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-xs space-y-4 animate-in fade-in">
          <div>
            <h2 className="text-base font-black text-gray-900">Supervisor Meeting Log & Consultations</h2>
            <p className="text-xs text-gray-500">Record of weekly advisory sessions with {supervisorName}</p>
          </div>
          <div className="space-y-3 pt-2">
            <div className="p-4 rounded-xl bg-gray-50 border border-gray-200 space-y-1 text-xs">
              <div className="flex justify-between font-bold text-gray-900">
                <span>Week 6 Consultation — Model Optimization</span>
                <span className="text-gray-500">Nov 12, 2026</span>
              </div>
              <p className="text-gray-600">
                Discussed model pruning and quantization for inference on Jetson Nano. Agreed on using YOLOv8 tiny.
              </p>
            </div>
            <div className="p-4 rounded-xl bg-gray-50 border border-gray-200 space-y-1 text-xs">
              <div className="flex justify-between font-bold text-gray-900">
                <span>Week 4 Consultation — Dataset Validation</span>
                <span className="text-gray-500">Oct 28, 2026</span>
              </div>
              <p className="text-gray-600">
                Reviewed 2,400 annotated images. Supervisor approved train/test split (80/20) and data augmentation pipeline.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Similarity & AI Screen Tab */}
      {activeTab === 'similarity' && (
        <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-xs space-y-4 animate-in fade-in">
          <div>
            <h2 className="text-base font-black text-gray-900">AI Similarity & Plagiarism Report</h2>
            <p className="text-xs text-gray-500">Real-time cosine similarity computed via all-MiniLM-L6-v2 vector embeddings</p>
          </div>
          <div className="p-5 rounded-2xl bg-emerald-50 border border-emerald-200 space-y-2">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-[#176B55]" />
              <h3 className="font-black text-[#0B3F32] text-sm">Originality Clearance: 18% Maximum Similarity</h3>
            </div>
            <p className="text-xs text-emerald-900 leading-relaxed">
              Your FYP proposal satisfies all university originality guidelines. The similarity threshold is set at 70%. No duplicate historical proposals were detected in the Computer Science repository.
            </p>
          </div>
        </div>
      )}

    </div>
  );
};

export default StudentDashboard;