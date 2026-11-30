import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { LogOut, Menu, Search, Bell, ShieldCheck, Briefcase, GraduationCap, Sparkles } from 'lucide-react';
import { useLocation } from 'react-router-dom';

const Navbar = ({ onToggleSidebar }) => {
  const { user, logout } = useAuth();
  const location = useLocation();
  const [showLogoutModal, setShowLogoutModal] = useState(false);

  // Determine header title based on current route and role
  const getHeaderTitle = () => {
    if (location.pathname.startsWith('/admin')) {
      return 'Coordinator / Admin Workspace';
    }
    if (location.pathname.startsWith('/supervisor')) {
      return 'Faculty Supervisor Portal';
    }
    return 'Student FYP Workspace';
  };

  const getUserTagline = () => {
    if (!user) return '';
    if (user.role === 'admin') return 'FYP Coordinator';
    if (user.role === 'supervisor') return user.name || 'Faculty Supervisor';
    return `${user.name} • ${user.department || 'Computer System Engineering'}`;
  };

  return (
    <>
      <header className="h-16 bg-white border-b border-gray-200 text-gray-900 flex items-center justify-between px-4 sm:px-8 sticky top-0 z-30 shadow-xs">
        <div className="flex items-center gap-3 sm:gap-6">
          <button
            onClick={onToggleSidebar}
            className="lg:hidden p-2 rounded-xl text-gray-500 hover:text-gray-900 hover:bg-gray-100 transition"
            aria-label="Toggle navigation menu"
          >
            <Menu className="w-5 h-5" />
          </button>

          {/* Brand Logo & Title */}
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#0d3b2e] flex items-center justify-center font-black text-white text-xs shadow-md shadow-emerald-950/20">
              <GraduationCap className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-base tracking-tight text-gray-900">
                  CampusCore
                </span>
                <span className="hidden sm:inline-block px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-50 text-emerald-800 border border-emerald-200">
                  {user?.role || 'Portal'}
                </span>
              </div>
              <div className="text-[11px] text-gray-500 hidden sm:block">
                {getHeaderTitle()}
              </div>
            </div>
          </div>
        </div>

        {/* Center Search Bar matching Video Demo */}
        <div className="hidden md:flex items-center flex-1 max-w-md mx-8">
          <div className="relative w-full">
            <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search in workspace (proposals, archives, supervisors)..."
              className="w-full bg-gray-50/80 hover:bg-gray-100/80 focus:bg-white border border-gray-200 focus:border-[#0d3b2e] rounded-xl pl-10 pr-12 py-2 text-xs text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 transition"
            />
            <kbd className="absolute right-2.5 top-1/2 -translate-y-1/2 px-1.5 py-0.5 rounded-md bg-gray-200/80 text-[10px] text-gray-600 font-mono select-none">
              ⌘K
            </kbd>
          </div>
        </div>

        {/* Right Section: User Profile & Actions */}
        <div className="flex items-center gap-3 sm:gap-4">
          {user && (
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-full bg-[#0d3b2e] text-white font-bold flex items-center justify-center text-xs shadow-sm">
                {user.name?.charAt(0) || 'U'}
              </div>
              <div className="hidden lg:block text-left">
                <div className="font-bold text-xs text-gray-900 leading-tight">
                  {user.name}
                </div>
                <div className="text-[11px] text-gray-500 leading-tight">
                  {getUserTagline()}
                </div>
              </div>
            </div>
          )}

          <div className="h-6 w-px bg-gray-200 hidden sm:block" />

          <button
            onClick={() => setShowLogoutModal(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-gray-600 hover:text-red-700 hover:bg-red-50 border border-gray-200 hover:border-red-200 transition shadow-xs cursor-pointer"
            title="Sign out of account"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Logout</span>
          </button>
        </div>
      </header>

      {/* Logout Confirmation Modal */}
      {showLogoutModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-white rounded-3xl p-6 sm:p-7 max-w-sm w-full border border-gray-200 shadow-2xl text-center space-y-4 animate-in fade-in zoom-in-95">
            <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-[#0d3b2e] flex items-center justify-center mx-auto border border-emerald-200 shadow-inner">
              <LogOut className="w-6 h-6" />
            </div>

            <div>
              <h3 className="font-extrabold text-gray-900 text-lg">Confirm Sign Out</h3>
              <p className="text-xs text-gray-500 mt-1.5 leading-relaxed">
                Are you sure you want to end your current session and sign out of the portal?
              </p>
            </div>

            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowLogoutModal(false)}
                className="flex-1 px-4 py-2.5 rounded-xl border border-gray-200 bg-white text-gray-700 text-xs font-bold hover:bg-gray-50 transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowLogoutModal(false);
                  logout();
                }}
                className="flex-1 px-4 py-2.5 rounded-xl bg-[#0d3b2e] hover:bg-[#08281d] text-white text-xs font-bold transition shadow-md shadow-emerald-950/20 cursor-pointer"
              >
                Sign Out
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default Navbar;
