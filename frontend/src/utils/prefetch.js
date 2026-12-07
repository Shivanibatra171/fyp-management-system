import { prefetchGet } from '../services/api';

// Dynamic route chunk loaders matching App.jsx lazy() imports
const ROUTE_LOADERS = {
  // Student
  '/student': () => import('../pages/student/StudentDashboard'),
  '/student/proposal': () => import('../pages/student/ProposalSubmission'),
  '/student/project-status': () => import('../pages/student/ProjectStatusPage'),
  '/student/previous-fyps': () => import('../pages/student/PreviousFypsSearch'),
  '/student/documents': () => import('../pages/student/DocumentUpload'),

  // Supervisor
  '/supervisor': () => import('../pages/supervisor/SupervisorDashboard'),
  '/supervisor/students': () => import('../pages/supervisor/AssignedStudents'),
  '/supervisor/proposals': () => import('../pages/supervisor/ProposalReviews'),
  '/supervisor/ai-similarity': () => import('../pages/supervisor/SupervisorAiSimilarityDashboard'),
  '/supervisor/progress': () => import('../pages/supervisor/ProgressTracking'),
  '/supervisor/grading': () => import('../pages/supervisor/MilestoneGrading'),

  // Admin
  '/admin': () => import('../pages/admin/AdminDashboard'),
  '/admin/projects': () => import('../pages/admin/ManageProjects'),
  '/admin/students': () => import('../pages/admin/ManageStudents'),
  '/admin/supervisors': () => import('../pages/admin/ManageSupervisors'),
  '/admin/allocation': () => import('../pages/admin/SupervisorAllocation'),
  '/admin/previous-fyps': () => import('../pages/admin/PreviousFypManagement'),
};

const ROUTE_PREFETCH_APIS = {
  // Student
  '/student': [['/student/my-project'], ['/calendar']],
  '/student/proposal': [['/student/my-project']],
  '/student/project-status': [['/student/my-project']],
  '/student/previous-fyps': [['/student/previous-fyps', { page: 1, limit: 9 }]],
  '/student/documents': [['/student/documents']],

  // Supervisor
  '/supervisor': [['/supervisor/students'], ['/supervisor/proposals'], ['/supervisor/projects'], ['/calendar']],
  '/supervisor/students': [['/supervisor/students']],
  '/supervisor/proposals': [['/supervisor/proposals']],
  '/supervisor/ai-similarity': [['/supervisor/ai-similarity/overview']],
  '/supervisor/progress': [['/supervisor/progress-updates']],
  '/supervisor/grading': [['/supervisor/projects']],

  // Admin
  '/admin': [['/admin/stats'], ['/admin/proposals', { limit: 6 }], ['/calendar']],
  '/admin/projects': [['/admin/projects', { page: 1, limit: 10 }], ['/admin/users', { role: 'supervisor', limit: 50 }]],
  '/admin/students': [['/admin/users', { role: 'student', page: 1, limit: 10 }]],
  '/admin/supervisors': [['/admin/users', { role: 'supervisor', page: 1, limit: 10 }]],
  '/admin/allocation': [['/admin/users', { role: 'supervisor', limit: 50 }], ['/admin/users', { role: 'student', limit: 50 }], ['/admin/proposals', { limit: 50 }]],
  '/admin/previous-fyps': [['/admin/previous-fyps', { page: 1, limit: 10 }]],
};

const preloadedChunks = new Set();

export const preloadChunk = (routePath) => {
  if (preloadedChunks.has(routePath)) return;
  const loader = ROUTE_LOADERS[routePath];
  if (!loader) return;
  preloadedChunks.add(routePath);
  loader().catch(() => {
    preloadedChunks.delete(routePath);
  });
};

export const prefetchRoute = (routePath) => {
  preloadChunk(routePath);
  const apis = ROUTE_PREFETCH_APIS[routePath];
  if (apis) {
    for (const [url, params] of apis) {
      prefetchGet(url, params);
    }
  }
};

export const preloadRoleChunks = (role) => {
  const prefix = role === 'admin' ? '/admin' : role === 'supervisor' ? '/supervisor' : role === 'student' ? '/student' : null;
  if (!prefix) return;
  for (const path of Object.keys(ROUTE_LOADERS)) {
    if (path.startsWith(prefix)) {
      preloadChunk(path);
    }
  }
};

export const prefetchRoleWorkspace = (role) => {
  if (role === 'admin') {
    prefetchRoute('/admin');
  } else if (role === 'supervisor') {
    prefetchRoute('/supervisor');
  } else if (role === 'student') {
    prefetchRoute('/student');
  }
};
