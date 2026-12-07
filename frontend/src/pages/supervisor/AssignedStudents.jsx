import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { getCachedData, swrGet } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import {
  Users,
  Mail,
  Phone,
  Hash,
  Building,
  Loader2,
  FolderKanban,
  Award,
  ArrowRight,
  UserCheck,
} from 'lucide-react';

const AssignedStudents = () => {
  const { toast } = useToast();
  const initialCached = getCachedData('/supervisor/students');
  const [students, setStudents] = useState(() => initialCached?.students || []);
  const [loading, setLoading] = useState(!initialCached);

  useEffect(() => {
    let active = true;
    swrGet('/supervisor/students', {
      onData: (resData) => {
        if (!active || !resData?.success) return;
        setStudents(resData.students || []);
        setLoading(false);
      },
      onError: () => {
        toast.error('Failed to fetch assigned students.');
        if (active) setLoading(false);
      },
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      
      {/* Header */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0B3F32] flex items-center gap-3">
          <Users className="w-7 h-7 text-[#176B55]" />
          Assigned Students
        </h1>
        <p className="text-[#64748b] text-sm mt-1">
          Students currently allocated to you for Final Year Project supervision and evaluation.
        </p>
      </div>

      {loading ? (
        <div className="py-24 flex flex-col items-center justify-center space-y-3">
          <Loader2 className="w-8 h-8 animate-spin text-[#176B55]" />
          <p className="text-xs font-semibold text-[#64748b]">Loading student roster...</p>
        </div>
      ) : students.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {students.map((student) => {
            const hasProject = Boolean(student.projectInfo);
            const projectTitle = student.projectInfo?.title || 'Proposal Under Review';
            const milestone = student.projectInfo?.currentMilestone || 'proposal';

            return (
              <div
                key={student._id}
                className="bg-white border border-[#e2e8f0] rounded-3xl p-6 shadow-sm hover:shadow-md transition flex flex-col justify-between space-y-4"
              >
                <div className="space-y-3">
                  <div className="flex items-center gap-3.5">
                    <div className="w-12 h-12 rounded-2xl bg-[#e6f4f0] border border-[#b8ded4] flex items-center justify-center text-[#115443] font-black text-lg">
                      {student.name?.charAt(0) || 'S'}
                    </div>
                    <div>
                      <h3 className="font-bold text-[#0B3F32] text-base">{student.name}</h3>
                      <div className="text-xs text-[#64748b]">
                        {student.department || 'Computer Science'} • Batch {student.batch || '2023'}
                      </div>
                    </div>
                  </div>

                  {/* Project Info Pill */}
                  <div className="p-3.5 rounded-2xl bg-[#f8fafc] border border-[#e2e8f0] space-y-1">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-[#64748b]">
                      Active Project
                    </div>
                    <div className="text-xs font-bold text-[#0B3F32] line-clamp-1">
                      {projectTitle}
                    </div>
                    <div className="text-[10px] text-[#64748b] font-semibold uppercase">
                      Milestone: {milestone.replace('_', ' ')}
                    </div>
                  </div>

                  {/* Contact Info */}
                  <div className="space-y-1 text-xs text-[#334155] pt-1">
                    <div className="flex items-center gap-2">
                      <Hash className="w-3.5 h-3.5 text-[#64748b] shrink-0" />
                      <span>ID: <strong>{student.studentId || 'N/A'}</strong></span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Mail className="w-3.5 h-3.5 text-[#64748b] shrink-0" />
                      <span className="truncate">{student.email}</span>
                    </div>
                    {student.phone && (
                      <div className="flex items-center gap-2">
                        <Phone className="w-3.5 h-3.5 text-[#64748b] shrink-0" />
                        <span>{student.phone}</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Card Actions */}
                <div className="pt-3 border-t border-[#e2e8f0] flex items-center justify-between gap-2">
                  <Link
                    to="/supervisor/progress"
                    className="text-xs font-bold text-[#176B55] hover:text-[#115443] transition"
                  >
                    View Weekly Logs
                  </Link>

                  <Link
                    to="/supervisor/grading"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#f8fafc] hover:bg-[#e6f4f0] border border-[#e2e8f0] text-xs font-bold text-[#0B3F32] transition"
                  >
                    <Award className="w-3.5 h-3.5 text-[#176B55]" />
                    <span>Grade</span>
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="text-center py-20 bg-white border border-[#e2e8f0] rounded-3xl p-6 shadow-sm space-y-3">
          <Users className="w-12 h-12 text-[#64748b]/50 mx-auto" />
          <h3 className="font-extrabold text-[#0B3F32] text-lg">No Assigned Students</h3>
          <p className="text-xs text-[#64748b] max-w-sm mx-auto">
            The FYP Coordinator has not allocated students to your supervision roster yet.
          </p>
        </div>
      )}
    </div>
  );
};

export default AssignedStudents;
