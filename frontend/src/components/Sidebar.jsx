import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { prefetchRoute } from '../utils/prefetch';
import {
  LayoutDashboard,
  FilePlus,
  Search,
  UploadCloud,
  Users,
  Briefcase,
  FileCheck,
  Award,
  UserCheck,
  Database,
  Cpu,
  TrendingUp,
  FolderKanban,
  CheckCircle2,
  X,
} from 'lucide-react';

const Sidebar = ({ isOpen, onClose }) => {
  const { user } = useAuth();

  const getLinks = () => {
    switch (user?.role) {
      case 'student':
        return [
          { to: '/student', label: 'Dashboard Overview', icon: LayoutDashboard, end: true },
          { to: '/student/proposal', label: 'Submit Proposal', icon: FilePlus },
          { to: '/student/project-status', label: 'My Project Status', icon: FolderKanban },
          { to: '/student/previous-fyps', label: 'Search Archives', icon: Search },
          { to: '/student/documents', label: 'Upload Deliverables', icon: UploadCloud },
        ];
      case 'supervisor':
        return [
          { to: '/supervisor', label: 'Overview Dashboard', icon: LayoutDashboard, end: true },
          { to: '/supervisor/students', label: 'Assigned Students', icon: Users },
          { to: '/supervisor/proposals', label: 'Proposal Reviews', icon: FileCheck },
          { to: '/supervisor/ai-similarity', label: 'AI Similarity Detection', icon: Cpu },
          { to: '/supervisor/progress', label: 'Progress Tracking', icon: TrendingUp },
          { to: '/supervisor/grading', label: 'Marks & Evaluation', icon: Award },
        ];
      case 'admin':
        return [
          { to: '/admin', label: 'Dashboard Overview', icon: LayoutDashboard, end: true },
          { to: '/admin/projects', label: 'Manage Projects', icon: FolderKanban },
          { to: '/admin/students', label: 'Student Directory', icon: Users },
          { to: '/admin/supervisors', label: 'Faculty Supervisors', icon: Briefcase },
          { to: '/admin/allocation', label: 'Supervisor Allocations', icon: UserCheck },
          { to: '/admin/previous-fyps', label: 'Past Archives & CSV', icon: Database },
        ];
      default:
        return [];
    }
  };

  const navLinks = getLinks();

  return (
    <>
      {isOpen && (
        <div
          onClick={onClose}
          className="fixed inset-0 bg-black/50 backdrop-blur-xs z-40 lg:hidden"
        />
      )}

      <aside
        className={`fixed lg:sticky top-0 lg:top-16 z-50 lg:z-20 h-full lg:h-[calc(100vh-4rem)] w-64 bg-white border-r border-gray-200 flex flex-col justify-between transition-transform duration-300 ease-in-out shadow-xs ${
          isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="p-4">
          <div className="flex items-center justify-between pb-3 mb-3 border-b border-gray-100 lg:hidden">
            <span className="font-bold text-gray-900">Navigation</span>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-gray-500 hover:text-black hover:bg-gray-100"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="text-[11px] font-bold text-gray-400 uppercase tracking-wider px-3 mb-2.5">
            {user?.role ? `${user.role} workspace` : 'Menu'}
          </div>

          <nav className="space-y-1">
            {navLinks.map((link) => {
              const Icon = link.icon;
              return (
                <NavLink
                  key={link.to}
                  to={link.to}
                  end={link.end}
                  onMouseEnter={() => prefetchRoute(link.to)}
                  onFocus={() => prefetchRoute(link.to)}
                  onTouchStart={() => prefetchRoute(link.to)}
                  onClick={() => onClose && onClose()}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition ${
                      isActive
                        ? 'bg-[#0d3b2e] text-white shadow-sm shadow-emerald-950/20'
                        : 'text-gray-600 hover:text-gray-900 hover:bg-emerald-50/60'
                    }`
                  }
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{link.label}</span>
                </NavLink>
              );
            })}
          </nav>
        </div>

        {/* Bottom Workspace Status Card (AI Similarity Engine strictly visible only to Supervisor & Admin) */}
        <div className="p-4 m-3 rounded-2xl bg-gradient-to-br from-[#0d3b2e] to-[#07241c] text-white shadow-md shadow-emerald-950/20 relative overflow-hidden border border-emerald-800/40">
          {user?.role === 'student' ? (
            <>
              <div className="flex items-center justify-between mb-1.5">
                <div className="flex items-center gap-2 text-xs font-bold text-emerald-300">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Student FYP Portal</span>
                </div>
                <span className="flex h-2 w-2 relative">
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
                </span>
              </div>
              <p className="text-[11px] text-emerald-100/80 leading-relaxed font-normal">
                Submit proposals, track defense milestones, and view supervisor review feedback.
              </p>
            </>
          ) : (
            <>
              <div className="flex items-center justify-between mb-1.5">
                <div className="flex items-center gap-2 text-xs font-bold text-emerald-300">
                  <Cpu className="w-3.5 h-3.5 text-emerald-400" />
                  <span>AI Similarity Detection</span>
                </div>
                <span className="flex h-2 w-2 relative">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
                </span>
              </div>
              <p className="text-[11px] text-emerald-100/80 leading-relaxed font-normal">
                Semantic NLP Engine active. Confidential duplicate screening across 87+ historical FYPs.
              </p>
            </>
          )}
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
