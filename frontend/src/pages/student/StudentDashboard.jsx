import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { getCachedData, swrGet } from '../../services/api';
import AcademicCalendar from '../../components/AcademicCalendar';
import {
  FileText,
  Clock,
  CheckCircle2,
  UploadCloud,
  Search,
  User,
  ArrowRight,
  MessageSquare,
  TrendingUp,
  FolderKanban,
  Calendar,
  BarChart3,
  ShieldCheck,
  Loader2,
} from 'lucide-react';

const StudentDashboard = () => {
  const { user } = useAuth();
  const initialCached = getCachedData('/student/my-project');
  const [loading, setLoading] = useState(!initialCached);
  const [activeTab, setActiveTab] = useState('overview'); // 'overview' | 'roadmap' | 'consultations'
  const [data, setData] = useState(() => ({
    proposal: initialCached?.proposal || null,
    project: initialCached?.project || null,
    assignedSupervisor: initialCached?.studentProfile?.assignedSupervisor || initialCached?.assignedSupervisor || null,
    feedback: initialCached?.feedback || [],
    progressUpdates: initialCached?.progressUpdates || [],
    documents: initialCached?.documents || [],
  }));

  useEffect(() => {
    let active = true;
    swrGet('/student/my-project', {
      onData: (resData) => {
        if (!active || !resData?.success) return;
        setData({
          proposal: resData.proposal || null,
          project: resData.project || null,
          assignedSupervisor: resData.studentProfile?.assignedSupervisor || resData.assignedSupervisor || null,
          feedback: resData.feedback || [],
          progressUpdates: resData.progressUpdates || [],
          documents: resData.documents || [],
        });
        setLoading(false);
      },
      onError: (err) => {
        console.warn('Could not fetch student workspace:', err.message);
        if (active) setLoading(false);
      },
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const hasProposal = Boolean(data.proposal);
  const hasProject = Boolean(data.project);

  const supervisorName =
    data.project?.supervisor?.name ||
    data.proposal?.supervisor?.name ||
    data.assignedSupervisor?.name ||
    'Not Assigned';

  const proposalStatus = hasProposal
    ? data.proposal.status.replace('_', ' ').toUpperCase()
    : 'NOT SUBMITTED';

  const projectTitle = data.project?.title || data.proposal?.title || null;
  const projectDomain = data.project?.domain || data.proposal?.domain || null;

  // Dynamic milestone percentages — strictly 0% for brand-new accounts with no proposal/project
  const step1Pct = !hasProposal
    ? 0
    : data.proposal.status === 'approved'
    ? 100
    : data.proposal.status === 'rejected'
    ? 0
    : 50;

  const milestoneKey = data.project?.currentMilestone || '';
  const projStatus = data.project?.status || '';

  const step2Pct = !hasProject
    ? 0
    : ['mid_evaluation', 'final_thesis', 'completed'].includes(milestoneKey) || projStatus === 'completed'
    ? 100
    : 50;

  const step3Pct = !hasProject
    ? 0
    : ['final_thesis', 'completed'].includes(milestoneKey) || projStatus === 'completed'
    ? 100
    : milestoneKey === 'mid_evaluation' || projStatus === 'mid_evaluation'
    ? 60
    : 0;

  const step4Pct = !hasProject
    ? 0
    : projStatus === 'completed' || milestoneKey === 'completed'
    ? 100
    : milestoneKey === 'final_thesis' || projStatus === 'final_evaluation'
    ? 50
    : 0;

  const progressPercentage = !hasProposal && !hasProject
    ? 0
    : Math.round((step1Pct + step2Pct + step3Pct + step4Pct) / 4);

  const feedbackList = data.feedback && data.feedback.length > 0 ? data.feedback : [];
  const remarksCount = feedbackList.length || (data.proposal?.supervisorRemarks ? 1 : 0);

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
            Candidate: <strong className="text-gray-900">{user?.name || 'Student'}</strong> ({user?.studentId || user?.department || 'Computer Science'}) — Track proposal approval, milestone progress, and supervisor feedback.
          </p>
        </div>

        {/* Action Buttons matching Green Palette */}
        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            to="/student/proposal"
            className="px-4 py-2.5 rounded-xl bg-[#176B55] hover:bg-[#0B3F32] text-white font-bold text-xs flex items-center gap-2 transition shadow-md shadow-emerald-950/20 active:scale-[0.99] cursor-pointer"
          >
            <FileText className="w-4 h-4" />
            <span>{hasProposal ? 'View Proposal' : 'Submit Proposal'}</span>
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
          { id: 'calendar', label: 'Academic Calendar', icon: Calendar },
          { id: 'consultations', label: 'Supervisor Consultations', icon: MessageSquare },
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
                <div className="text-xl sm:text-2xl font-black text-white tracking-tight">
                  {loading ? '...' : proposalStatus}
                </div>
              </div>
              <div className="text-[11px] font-medium text-emerald-300 flex items-center gap-1">
                <span>{hasProposal ? 'Reviewed by Faculty Supervisor' : 'Submit your FYP proposal to begin'}</span>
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
                  {loading ? '...' : `${progressPercentage}%`}
                </div>
              </div>
              <div className="text-[11px] font-medium text-emerald-700 flex items-center gap-1">
                <span>{progressPercentage === 0 ? 'No active milestones started yet' : 'On track for next milestone'}</span>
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
                  {loading ? '...' : supervisorName}
                </div>
              </div>
              <div className="text-[11px] font-medium text-gray-500">
                {supervisorName === 'Not Assigned' ? 'Assigned upon proposal submission' : 'Faculty Advisory & Evaluation'}
              </div>
            </div>

            {/* Card 4: Supervisor Feedback Count */}
            <div className="rounded-2xl p-5 bg-white border border-gray-200 shadow-xs flex flex-col justify-between min-h-[135px] hover:border-emerald-300 transition">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-gray-500 tracking-wide">
                  Supervisor Remarks
                </span>
                <span className="w-7 h-7 rounded-lg bg-emerald-50 text-[#176B55] flex items-center justify-center">
                  <MessageSquare className="w-4 h-4" />
                </span>
              </div>
              <div className="my-2">
                <div className="text-3xl sm:text-4xl font-black text-[#176B55] tracking-tight">
                  {loading ? '...' : remarksCount}
                </div>
              </div>
              <div className="text-[11px] font-medium text-gray-500">
                Official guidance & review notes
              </div>
            </div>

          </div>

          {/* Main 2-Column Split matching Admin Dashboard Layout */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            
            {/* Left 2 Columns: Active Project Card & Supervisor Remarks */}
            <div className="lg:col-span-2 space-y-5">
              
              {loading ? (
                <div className="bg-white border border-gray-200 rounded-2xl p-12 flex items-center justify-center">
                  <Loader2 className="w-8 h-8 animate-spin text-[#176B55]" />
                </div>
              ) : !hasProposal && !hasProject ? (
                /* Empty State for Brand-New Student Account (0% state matching My Project Status) */
                <div className="bg-white border border-gray-200 rounded-2xl p-8 shadow-xs space-y-5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-gray-100 pb-5">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-[#176B55] shrink-0">
                        <FolderKanban className="w-6 h-6" />
                      </div>
                      <div>
                        <h2 className="text-lg font-black text-gray-900">No Active Project Registered Yet</h2>
                        <p className="text-xs text-gray-500 mt-0.5">
                          Submit your FYP proposal to start milestone tracking, supervisor review, and progress logging.
                        </p>
                      </div>
                    </div>

                    <Link
                      to="/student/proposal"
                      className="px-4 py-2.5 rounded-xl bg-[#176B55] hover:bg-[#0B3F32] text-white text-xs font-bold transition flex items-center gap-1.5 shadow-sm shrink-0"
                    >
                      <span>Submit Proposal Now</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>

                  {/* 0% Milestone Stepper */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-gray-700 uppercase tracking-wide">
                        Milestone Roadmap Completion
                      </span>
                      <span className="text-xs font-bold text-gray-500">0% Complete</span>
                    </div>

                    <div className="space-y-3">
                      {[
                        '1. Proposal Submission & Originality Review',
                        '2. SRS Document & System Architecture',
                        '3. Midterm Prototype Demonstration',
                        '4. Final Documentation & Defense',
                      ].map((stepLabel) => (
                        <div key={stepLabel} className="space-y-1">
                          <div className="flex justify-between text-xs">
                            <span className="font-semibold text-gray-500 flex items-center gap-1.5">
                              <Clock className="w-3.5 h-3.5 text-gray-400" />
                              <span>{stepLabel}</span>
                            </span>
                            <span className="font-bold text-gray-400">0%</span>
                          </div>
                          <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
                            <div className="h-full bg-[#176B55] rounded-full w-0" />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                /* Active Project Summary Card when Student has submitted a proposal/project */
                <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-xs space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-gray-100">
                    <div>
                      <span className="text-[11px] font-bold text-[#176B55] uppercase tracking-wider bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                        {hasProject ? 'Active Registered Project' : `Proposal • ${proposalStatus}`}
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
                      {[
                        { label: '1. Proposal Submission & Originality Review', pct: step1Pct },
                        { label: '2. SRS Document & System Architecture', pct: step2Pct },
                        { label: '3. Midterm Prototype Demonstration', pct: step3Pct },
                        { label: '4. Final Documentation & Defense', pct: step4Pct },
                      ].map((step) => (
                        <div key={step.label} className="space-y-1">
                          <div className="flex justify-between text-xs">
                            <span className={`font-semibold flex items-center gap-1.5 ${step.pct > 0 ? 'text-gray-800' : 'text-gray-500'}`}>
                              {step.pct === 100 ? (
                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                              ) : (
                                <Clock className={`w-3.5 h-3.5 ${step.pct > 0 ? 'text-[#176B55]' : 'text-gray-400'}`} />
                              )}
                              <span>{step.label}</span>
                            </span>
                            <span className={`font-bold ${step.pct > 0 ? 'text-[#176B55]' : 'text-gray-400'}`}>
                              {step.pct}%
                            </span>
                          </div>
                          <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-[#176B55] rounded-full transition-all"
                              style={{ width: `${step.pct}%` }}
                            />
                          </div>
                        </div>
                      ))}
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
                      View Proposal
                    </Link>
                    <Link
                      to="/student/documents"
                      className="px-4 py-2 rounded-xl bg-gray-50 hover:bg-gray-100 text-gray-700 border border-gray-200 text-xs font-bold transition"
                    >
                      Upload Deliverables
                    </Link>
                  </div>
                </div>
              )}

              {/* Live Supervisor Feedback & Remarks Card */}
              <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-xs space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-gray-100">
                  <h3 className="font-black text-gray-900 text-base flex items-center gap-2">
                    <MessageSquare className="w-5 h-5 text-[#176B55]" />
                    <span>Supervisor Feedback & Remarks</span>
                  </h3>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-[#0B3F32]">
                    {remarksCount > 0 ? `${remarksCount} Notes` : 'No Notes Yet'}
                  </span>
                </div>

                <div className="space-y-3 text-xs">
                  {feedbackList.length > 0 ? (
                    feedbackList.map((f) => (
                      <div key={f._id} className="p-4 rounded-xl bg-gray-50 border border-gray-200 leading-relaxed space-y-1">
                        <div className="flex items-center justify-between">
                          <strong className="text-gray-900 text-xs font-bold flex items-center gap-1.5">
                            <span className="w-2 h-2 rounded-full bg-[#176B55]" />
                            {f.author?.name || supervisorName}
                          </strong>
                          <span className="text-[10px] text-gray-500">
                            {new Date(f.createdAt).toLocaleDateString()}
                          </span>
                        </div>
                        <p className="text-gray-700 pl-3.5">{f.content}</p>
                      </div>
                    ))
                  ) : data.proposal?.supervisorRemarks ? (
                    <div className="p-4 rounded-xl bg-gray-50 border border-gray-200 leading-relaxed space-y-1">
                      <strong className="text-gray-900 text-xs font-bold flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-[#176B55]" />
                        {supervisorName}
                      </strong>
                      <p className="text-gray-700 pl-3.5">{data.proposal.supervisorRemarks}</p>
                    </div>
                  ) : (
                    <div className="p-4 rounded-xl bg-gray-50 border border-gray-200 text-gray-600 text-center">
                      No feedback posted yet. Once your supervisor reviews your proposal and originality screening, their feedback will appear here.
                    </div>
                  )}
                </div>
              </div>

            </div>

            {/* Right Column: Supervisor Guidance & Deadlines */}
            <div className="space-y-4">
              
              {/* Dark Green Guidance & Review Card */}
              <div className="bg-[#0B3F32] text-white rounded-2xl p-6 shadow-md shadow-emerald-950/20 flex flex-col justify-between space-y-4 relative overflow-hidden">
                <div className="relative z-10 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-bold text-white text-sm sm:text-base flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4 text-emerald-300" />
                      <span>Supervisor Evaluation</span>
                    </h3>
                    <span className="text-[10px] font-bold uppercase tracking-wider bg-white/10 text-emerald-200 px-2 py-0.5 rounded-full border border-white/20">
                      {proposalStatus}
                    </span>
                  </div>

                  <p className="text-xs text-emerald-100/90 leading-relaxed">
                    {hasProposal
                      ? <>Your proposal originality and academic scope are reviewed confidentially by your assigned supervisor (<strong className="text-white">{supervisorName}</strong>).</>
                      : 'Submit your FYP proposal first so your supervisor can evaluate your topic originality and guide your project milestones.'}
                  </p>

                  <div className="p-3.5 rounded-xl bg-emerald-950/50 border border-emerald-700/60 space-y-1.5 text-xs">
                    <div className="font-bold text-emerald-200">Next Required Action</div>
                    <p className="text-emerald-100/90 text-[11px] leading-relaxed">
                      {hasProposal
                        ? 'Check the Supervisor Feedback section regularly for topic modification requests or approval confirmation before uploading deliverables.'
                        : 'Go to Submit Proposal, choose your research domain and preferred supervisor, and submit your abstract.'}
                    </p>
                  </div>
                </div>

                <div className="pt-3 border-t border-emerald-700/60 flex items-center justify-between text-[11px] text-emerald-200 relative z-10">
                  <span>Supervisor: <strong>{supervisorName}</strong></span>
                  <Link
                    to={hasProposal ? '/student/project-status' : '/student/proposal'}
                    className="text-white hover:text-emerald-200 font-bold underline underline-offset-2 flex items-center gap-1"
                  >
                    <span>{hasProposal ? 'Project Details' : 'Submit Proposal'}</span>
                    <ArrowRight className="w-3 h-3" />
                  </Link>
                </div>
              </div>

              {/* Deadlines Widget */}
              <div className="bg-white border border-gray-200 rounded-2xl p-5 shadow-xs space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-gray-100">
                  <h3 className="text-xs font-bold text-gray-900 uppercase tracking-wide flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-[#176B55]" />
                    <span>Department Schedule</span>
                  </h3>
                  <span className="text-[10px] font-bold text-[#176B55] bg-emerald-50 px-2 py-0.5 rounded-full">
                    Fall 2026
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
                    <div className="text-[11px] text-gray-500">Explore public topic archives</div>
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
                status: !hasProposal ? 'Not Started (0%)' : `${step1Pct}% • ${proposalStatus}`,
                desc: 'Problem statement, literature review, proposed methodology, and supervisor review.',
                color: step1Pct > 0 ? 'bg-emerald-50 border-emerald-200 text-[#0B3F32]' : 'bg-gray-50 border-gray-200 text-gray-700',
              },
              {
                title: 'Milestone 2: SRS & System Architecture',
                weight: '25% Grade',
                status: step2Pct > 0 ? `${step2Pct}% • Active` : 'Not Started (0%)',
                desc: 'Detailed requirements specification, system architecture diagrams, database schema, and test cases.',
                color: step2Pct > 0 ? 'bg-emerald-50 border-emerald-200 text-[#0B3F32]' : 'bg-gray-50 border-gray-200 text-gray-700',
              },
              {
                title: 'Milestone 3: Midterm Working Prototype',
                weight: '30% Grade',
                status: step3Pct > 0 ? `${step3Pct}% • Active` : 'Not Started (0%)',
                desc: 'Working proof-of-concept, core feature demonstration, and supervisor evaluation session.',
                color: step3Pct > 0 ? 'bg-blue-50 border-blue-200 text-blue-800' : 'bg-gray-50 border-gray-200 text-gray-700',
              },
              {
                title: 'Milestone 4: Final Thesis & Defense',
                weight: '30% Grade',
                status: step4Pct > 0 ? `${step4Pct}% • Active` : 'Not Started (0%)',
                desc: 'Complete project report, video presentation, external defense panel evaluation, and code repository archive.',
                color: step4Pct === 100 ? 'bg-emerald-50 border-emerald-200 text-[#0B3F32]' : 'bg-gray-50 border-gray-200 text-gray-700',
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

      {/* Academic Calendar Tab */}
      {activeTab === 'calendar' && (
        <AcademicCalendar
          canManage={false}
          title="FYP Academic Calendar"
          subtitle="Official defense schedule, proposal hearings, and submission deadlines"
        />
      )}

      {/* Consultations Tab */}
      {activeTab === 'consultations' && (
        <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-xs space-y-4 animate-in fade-in">
          <div>
            <h2 className="text-base font-black text-gray-900">Supervisor Meeting Log & Weekly Progress</h2>
            <p className="text-xs text-gray-500">Record of advisory sessions and weekly updates with {supervisorName}</p>
          </div>
          <div className="space-y-3 pt-2">
            {data.progressUpdates && data.progressUpdates.length > 0 ? (
              data.progressUpdates.map((upd) => (
                <div key={upd._id} className="p-4 rounded-xl bg-gray-50 border border-gray-200 space-y-1 text-xs">
                  <div className="flex justify-between font-bold text-gray-900">
                    <span>Week {upd.weekNumber} — {upd.title}</span>
                    <span className="text-gray-500">{new Date(upd.createdAt).toLocaleDateString()}</span>
                  </div>
                  <p className="text-gray-600">{upd.description}</p>
                </div>
              ))
            ) : (
              <div className="p-6 rounded-xl bg-gray-50 border border-dashed border-gray-200 text-center text-xs text-gray-500">
                No weekly progress logs or consultation notes recorded yet.
              </div>
            )}
          </div>
        </div>
      )}

    </div>
  );
};

export default StudentDashboard;
