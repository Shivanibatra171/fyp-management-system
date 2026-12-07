const path = require('path');
const fs = require('fs');
const {
  Proposal,
  Project,
  PreviousFYP,
  Document,
  Feedback,
  Marks,
  ProgressUpdate,
  User,
  SimilarityResult,
} = require('../models');
const { checkProposalSimilarity } = require('../services/aiService');
const { buildDomainCondition } = require('../utils/domainFilter');

// @desc    Submit FYP Proposal
// @route   POST /api/student/proposals
// @access  Student only
const submitProposal = async (req, res, next) => {
  try {
    const { title, abstract, domain, technologies, groupMembers, supervisor } = req.body;

    if (!title || !abstract || !domain) {
      return res.status(400).json({
        success: false,
        message: 'Please provide proposal title, abstract, and domain.',
      });
    }

    // Check if student already has an active pending or approved proposal
    const existingActive = await Proposal.findOne({
      submittedBy: req.user._id,
      status: { $in: ['pending', 'approved'] },
    });

    if (existingActive) {
      return res.status(400).json({
        success: false,
        message: `You already have an active proposal '${existingActive.title}' with status '${existingActive.status}'.`,
      });
    }

    // Parse technologies
    let techArray = [];
    if (Array.isArray(technologies)) {
      techArray = technologies;
    } else if (typeof technologies === 'string') {
      techArray = technologies
        .split(/[,;|]/)
        .map((t) => t.trim())
        .filter((t) => t.length > 0);
    }

    // Parse group members cleanly
    let membersArray = [];
    if (Array.isArray(groupMembers)) {
      membersArray = groupMembers
        .map((m) => {
          if (typeof m === 'string') return { name: m.trim(), studentId: '', email: '' };
          return {
            name: (m.name || '').trim(),
            studentId: (m.studentId || '').trim(),
            email: (m.email || '').trim(),
          };
        })
        .filter((m) => m.name.length > 0);
    } else if (typeof groupMembers === 'string') {
      const trimmed = groupMembers.trim();
      if (trimmed.startsWith('[')) {
        try {
          const parsed = JSON.parse(trimmed);
          if (Array.isArray(parsed)) {
            membersArray = parsed
              .map((m) => {
                if (typeof m === 'string') return { name: m.trim(), studentId: '', email: '' };
                return {
                  name: (m.name || '').trim(),
                  studentId: (m.studentId || '').trim(),
                  email: (m.email || '').trim(),
                };
              })
              .filter((m) => m.name.length > 0);
          }
        } catch (e) {
          membersArray = [];
        }
      }
      if (membersArray.length === 0 && trimmed.length > 0) {
        membersArray = trimmed
          .split(/[,;|]/)
          .map((m) => ({ name: m.trim(), studentId: '', email: '' }))
          .filter((m) => m.name.length > 0);
      }
    }

    // Determine supervisor: passed in body OR student's assigned supervisor
    let targetSupervisor = supervisor || req.user.assignedSupervisor || null;

    if (targetSupervisor) {
      const supUser = await User.findOne({ _id: targetSupervisor, role: 'supervisor' });
      if (!supUser) {
        targetSupervisor = null;
      }
    }

    // Run AI similarity check against historical FYP projects
    const aiResult = await checkProposalSimilarity(title, abstract);

    const proposal = await Proposal.create({
      title: title.trim(),
      abstract: abstract.trim(),
      domain: domain.trim(),
      technologies: techArray,
      submittedBy: req.user._id,
      groupMembers: membersArray,
      supervisor: targetSupervisor,
      status: 'pending',
      similarityScore: aiResult.max_similarity || 0,
      similarityWarning: aiResult.has_warning || false,
    });

    // Save detailed AI similarity report
    const similarityResultDoc = await SimilarityResult.create({
      proposal: proposal._id,
      maxSimilarity: aiResult.max_similarity || 0,
      hasWarning: aiResult.has_warning || false,
      warningMessage: aiResult.warning_message || '',
      topMatches: (aiResult.top_matches || []).map((m) => ({
        previousFypId: m.id,
        title: m.title,
        year: m.year,
        domain: m.domain,
        similarityPercentage: m.similarity_percentage,
      })),
    });

    proposal.similarityResult = similarityResultDoc._id;
    await proposal.save();

    const populatedProposal = await Proposal.findById(proposal._id)
      .select('-similarityScore -similarityWarning -similarityResult')
      .populate('submittedBy', 'name email studentId department')
      .populate('supervisor', 'name email designation department');

    res.status(201).json({
      success: true,
      message: 'Proposal submitted successfully and sent to your supervisor for originality review.',
      proposal: populatedProposal,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    View own proposal, project status, and assigned supervisor
// @route   GET /api/student/my-project
// @access  Student only
const getMyProjectStatus = async (req, res, next) => {
  try {
    const studentId = req.user._id;

    // 1. Fetch user profile, proposals, and student project in parallel (eliminates sequential DB round-trips)
    const [currentUser, proposals, projectByStudent] = await Promise.all([
      User.findById(studentId)
        .select('name email studentId department assignedSupervisor')
        .populate('assignedSupervisor', 'name email designation department phone')
        .lean(),
      Proposal.find({
        $or: [{ submittedBy: studentId }, { 'groupMembers.user': studentId }],
      })
        .select('-similarityScore -similarityWarning -similarityResult')
        .populate('supervisor', 'name email designation department phone')
        .populate('submittedBy', 'name email studentId department')
        .sort({ createdAt: -1 })
        .lean(),
      Project.findOne({ students: studentId })
        .populate('students', 'name email studentId department batch')
        .populate('supervisor', 'name email designation department phone')
        .lean(),
    ]);

    const activeProposal = proposals[0] || null;

    // 2. Resolve active project (prefer student match, fallback to proposal match if needed)
    let project = projectByStudent || null;
    if (!project && activeProposal) {
      project = await Project.findOne({ proposal: activeProposal._id })
        .populate('students', 'name email studentId department batch')
        .populate('supervisor', 'name email designation department phone')
        .lean();
    }

    let documents = [];
    let feedback = [];
    let marks = [];
    let progressUpdates = [];

    if (activeProposal || project) {
      const projectId = project ? project._id : null;
      const proposalId = activeProposal ? activeProposal._id : null;

      const docOr = [{ uploadedBy: studentId }];
      if (projectId) docOr.push({ project: projectId });
      if (proposalId) docOr.push({ proposal: proposalId });

      const feedbackOr = [];
      if (proposalId) feedbackOr.push({ proposal: proposalId });
      if (projectId) feedbackOr.push({ project: projectId });

      const [docsRes, feedbackRes, marksRes, progressRes] = await Promise.all([
        Document.find({ $or: docOr }).sort({ createdAt: -1 }).lean(),
        feedbackOr.length > 0
          ? Feedback.find({ $or: feedbackOr })
              .populate('author', 'name email designation role')
              .sort({ createdAt: -1 })
              .lean()
          : Promise.resolve([]),
        projectId
          ? Marks.find({ project: projectId })
              .populate('gradedBy', 'name email designation')
              .sort({ createdAt: 1 })
              .lean()
          : Promise.resolve([]),
        projectId
          ? ProgressUpdate.find({ project: projectId })
              .populate('student', 'name email studentId')
              .sort({ weekNumber: -1 })
              .lean()
          : Promise.resolve([]),
      ]);

      documents = docsRes;
      feedback = feedbackRes;
      marks = marksRes;
      progressUpdates = progressRes;
    }

    res.status(200).json({
      success: true,
      studentProfile: currentUser
        ? {
            id: currentUser._id,
            name: currentUser.name,
            email: currentUser.email,
            studentId: currentUser.studentId,
            department: currentUser.department,
            assignedSupervisor: currentUser.assignedSupervisor,
          }
        : null,
      proposal: activeProposal,
      allProposals: proposals,
      project,
      documents,
      feedback,
      marks,
      progressUpdates,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Search and filter previous FYPs
// @route   GET /api/student/previous-fyps
// @access  Student (or Authenticated)
const searchPreviousFyps = async (req, res, next) => {
  try {
    const { search, keyword, year, technology, domain, page = 1, limit = 10 } = req.query;

    const query = {};
    const andConditions = [];

    const searchTerm = search || keyword;
    if (searchTerm) {
      const searchRegex = new RegExp(searchTerm.trim(), 'i');
      andConditions.push({
        $or: [
          { title: searchRegex },
          { abstract: searchRegex },
          { supervisorName: searchRegex },
          { studentNames: searchRegex },
          { technologies: searchRegex },
          { domain: searchRegex },
          { categories: searchRegex },
        ],
      });
    }

    if (year) {
      query.year = parseInt(year, 10);
    }

    const domainCond = buildDomainCondition(domain, true);
    if (domainCond) {
      andConditions.push(domainCond);
    }

    if (technology) {
      query.technologies = { $elemMatch: { $regex: technology.trim(), $options: 'i' } };
    }

    if (andConditions.length > 0) {
      query.$and = andConditions;
    }

    const pageNum = parseInt(page, 10) || 1;
    const limitNum = parseInt(limit, 10) || 10;
    const skip = (pageNum - 1) * limitNum;

    const [records, total] = await Promise.all([
      PreviousFYP.find(query)
        .sort({ year: -1, createdAt: -1 })
        .skip(skip)
        .limit(limitNum)
        .lean(),
      PreviousFYP.countDocuments(query),
    ]);

    res.status(200).json({
      success: true,
      count: records.length,
      total,
      totalPages: Math.ceil(total / limitNum),
      currentPage: pageNum,
      records,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Upload Project Document (PDF/DOCX only, max 10MB)
// @route   POST /api/student/documents
// @access  Student only
const uploadDocumentFile = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a file to upload (PDF or DOCX format, max 10MB).',
      });
    }

    const { title, milestoneKey = 'proposal_doc', projectId, proposalId } = req.body;

    let targetProjectId = projectId || null;
    let targetProposalId = proposalId || null;

    // Auto-resolve project or proposal if not passed explicitly
    if (!targetProjectId && !targetProposalId) {
      const activeProj = await Project.findOne({ students: req.user._id, status: 'in-progress' });
      if (activeProj) {
        targetProjectId = activeProj._id;
        targetProposalId = activeProj.proposal;
      } else {
        const activeProp = await Proposal.findOne({
          submittedBy: req.user._id,
          status: { $in: ['pending', 'approved'] },
        });
        if (activeProp) {
          targetProposalId = activeProp._id;
        }
      }
    }

    const newDocument = await Document.create({
      project: targetProjectId,
      proposal: targetProposalId,
      title: title ? title.trim() : req.file.originalname,
      milestoneKey,
      originalFileName: req.file.originalname,
      fileName: req.file.filename,
      filePath: req.file.path,
      fileSize: req.file.size,
      mimeType: req.file.mimetype,
      uploadedBy: req.user._id,
      status: 'pending',
    });

    res.status(201).json({
      success: true,
      message: 'Document uploaded successfully.',
      document: newDocument,
    });
  } catch (error) {
    // Clean up file from disk if creation fails
    if (req.file && req.file.path && fs.existsSync(req.file.path)) {
      try {
        fs.unlinkSync(req.file.path);
      } catch (unlinkErr) {}
    }
    next(error);
  }
};

// @desc    List own uploaded documents
// @route   GET /api/student/documents
// @access  Student only
const getMyDocuments = async (req, res, next) => {
  try {
    const documents = await Document.find({ uploadedBy: req.user._id })
      .populate('project', 'title status currentMilestone')
      .populate('proposal', 'title status')
      .sort({ createdAt: -1 })
      .lean();

    res.status(200).json({
      success: true,
      count: documents.length,
      documents,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Download project document securely
// @route   GET /api/student/documents/:id/download
// @access  Authenticated
const downloadDocument = async (req, res, next) => {
  try {
    const document = await Document.findById(req.params.id);
    if (!document) {
      return res.status(404).json({
        success: false,
        message: 'Document record not found.',
      });
    }

    if (!fs.existsSync(document.filePath)) {
      return res.status(404).json({
        success: false,
        message: 'Document file not found on disk server.',
      });
    }

    res.download(document.filePath, document.originalFileName);
  } catch (error) {
    next(error);
  }
};

// @desc    Submit weekly progress update
// @route   POST /api/student/progress-updates
// @access  Student only
const submitStudentProgress = async (req, res, next) => {
  try {
    const { title, description, weekNumber, tasksCompleted, nextWeekPlan, blockers, projectId } =
      req.body;

    if (!title || !description || !weekNumber) {
      return res.status(400).json({
        success: false,
        message: 'Please provide title, description, and weekNumber.',
      });
    }

    let targetProjectId = projectId;
    if (!targetProjectId) {
      let activeProject = await Project.findOne({
        students: req.user._id,
      });

      if (!activeProject) {
        // If student has an approved proposal, create/spawn the Project record
        const approvedProposal = await Proposal.findOne({
          submittedBy: req.user._id,
          status: 'approved',
        });
        if (approvedProposal) {
          activeProject = await Project.create({
            proposal: approvedProposal._id,
            title: approvedProposal.title,
            abstract: approvedProposal.abstract,
            domain: approvedProposal.domain,
            technologies: approvedProposal.technologies,
            students: [req.user._id],
            supervisor: approvedProposal.supervisor,
            status: 'in-progress',
            currentMilestone: 'srs',
          });
        }
      }

      if (!activeProject) {
        return res.status(400).json({
          success: false,
          message: 'No active project found for this student to submit progress updates for.',
        });
      }
      targetProjectId = activeProject._id;
    }

    const update = await ProgressUpdate.create({
      project: targetProjectId,
      student: req.user._id,
      title: title.trim(),
      description: description.trim(),
      weekNumber: parseInt(weekNumber, 10),
      tasksCompleted: Array.isArray(tasksCompleted)
        ? tasksCompleted
        : (tasksCompleted || '').split(/[,;|]/).map((t) => t.trim()).filter(Boolean),
      nextWeekPlan: Array.isArray(nextWeekPlan)
        ? nextWeekPlan
        : (nextWeekPlan || '').split(/[,;|]/).map((t) => t.trim()).filter(Boolean),
      blockers: blockers || '',
      status: 'submitted',
    });

    res.status(201).json({
      success: true,
      message: 'Weekly progress update submitted successfully.',
      progressUpdate: update,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Pre-check AI similarity for proposal without saving
// @route   POST /api/student/proposals/check-similarity
// @access  Student only
const checkSimilarityPreSubmit = async (req, res, next) => {
  try {
    const { title, abstract } = req.body;
    if (!title || !abstract) {
      return res.status(400).json({
        success: false,
        message: 'Please provide both proposal title and abstract to check similarity.',
      });
    }

    const aiResult = await checkProposalSimilarity(title, abstract);

    return res.status(200).json({
      success: true,
      data: {
        maxSimilarity: aiResult.max_similarity || 0,
        hasWarning: aiResult.has_warning || false,
        warningMessage: aiResult.warning_message || '',
        engine: aiResult.engine || 'embedded-tfidf-semantic-nlp-v2',
        topMatches: (aiResult.top_matches || []).map((m) => ({
          id: m.id,
          title: m.title,
          abstract: m.abstract,
          year: m.year,
          domain: m.domain,
          categories: m.categories || [],
          technologies: m.technologies || [],
          supervisorName: m.supervisorName || 'Faculty Supervisor',
          matchedKeywords: m.matched_keywords || [],
          matchedTerms: m.matched_terms || [],
          similarityPercentage: m.similarity_percentage,
        })),
        totalCompared: aiResult.total_compared || 0,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get AI Similarity Detection Dashboard overview & corpus analytics for student
// @route   GET /api/student/ai-similarity/overview
// @access  Student only
const getAiSimilarityOverview = async (req, res, next) => {
  try {
    const [allPastFyps, activeProposal, activeProject] = await Promise.all([
      PreviousFYP.find({}).select('title domain categories year technologies supervisorName abstract').lean(),
      Proposal.findOne({ submittedBy: req.user._id })
        .sort({ createdAt: -1 })
        .populate('similarityResult')
        .lean(),
      Project.findOne({ students: req.user._id }).sort({ createdAt: -1 }).lean(),
    ]);

    // Domain counts across corpus
    const domainCountsMap = {};
    for (const item of allPastFyps) {
      const dom = item.domain || 'Other';
      domainCountsMap[dom] = (domainCountsMap[dom] || 0) + 1;
    }

    const domainBreakdown = Object.entries(domainCountsMap)
      .map(([domain, count]) => ({ domain, count }))
      .sort((a, b) => b.count - a.count);

    // Run live similarity against student's current project/proposal if present
    let currentAnalysis = null;
    const targetTitle = activeProject?.title || activeProposal?.title;
    const targetAbstract = activeProject?.abstract || activeProposal?.abstract;

    if (targetTitle && targetAbstract) {
      const aiResult = await checkProposalSimilarity(targetTitle, targetAbstract, allPastFyps);
      currentAnalysis = {
        title: targetTitle,
        domain: activeProject?.domain || activeProposal?.domain || 'Computer Science',
        maxSimilarity: aiResult.max_similarity || 0,
        hasWarning: aiResult.has_warning || false,
        warningMessage: aiResult.warning_message || '',
        topMatches: (aiResult.top_matches || []).map((m) => ({
          id: m.id,
          title: m.title,
          abstract: m.abstract,
          year: m.year,
          domain: m.domain,
          categories: m.categories || [],
          technologies: m.technologies || [],
          supervisorName: m.supervisorName || 'Faculty Supervisor',
          matchedKeywords: m.matched_keywords || [],
          similarityPercentage: m.similarity_percentage,
        })),
        totalCompared: aiResult.total_compared || allPastFyps.length,
      };
    }

    return res.status(200).json({
      success: true,
      corpusTotal: allPastFyps.length,
      domainBreakdown,
      recentProjects: allPastFyps.slice(0, 6),
      currentAnalysis,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get list of available supervisors for proposal dropdown
// @route   GET /api/student/supervisors
// @access  Student only
const getSupervisorsList = async (req, res, next) => {
  try {
    const supervisors = await User.find({ role: 'supervisor', isActive: true })
      .select('name email designation department phone')
      .sort({ name: 1 })
      .lean();

    return res.status(200).json({
      success: true,
      count: supervisors.length,
      supervisors,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  submitProposal,
  checkSimilarityPreSubmit,
  getAiSimilarityOverview,
  getSupervisorsList,
  getMyProjectStatus,
  searchPreviousFyps,
  uploadDocumentFile,
  getMyDocuments,
  downloadDocument,
  submitStudentProgress,
};
