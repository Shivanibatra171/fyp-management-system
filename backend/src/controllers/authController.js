const { User } = require('../models');

// Helper to format auth response with token
const sendTokenResponse = (user, statusCode, res, message = 'Success') => {
  const token = user.getSignedJwtToken();

  // User payload without sensitive data
  const userPayload = {
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    department: user.department,
    studentId: user.studentId,
    employeeId: user.employeeId,
    designation: user.designation,
    phone: user.phone,
    isActive: user.isActive,
    createdAt: user.createdAt,
  };

  res.status(statusCode).json({
    success: true,
    message,
    token,
    user: userPayload,
  });
};

// @desc    Register new user (Student, Supervisor, Admin)
// @route   POST /api/auth/register
// @access  Public
const register = async (req, res, next) => {
  try {
    const { name, email, password, studentId, department, batch, phone, role } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide name, email, and password.',
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 6 characters long.',
      });
    }

    // Check if email already registered
    const existingEmail = await User.findOne({ email: email.toLowerCase() });
    if (existingEmail) {
      return res.status(400).json({
        success: false,
        message: 'An account with this email address already exists.',
      });
    }

    // Check if studentId already registered (if provided)
    if (studentId) {
      const existingId = await User.findOne({ studentId });
      if (existingId) {
        return res.status(400).json({
          success: false,
          message: 'An account with this Student ID / Roll Number already exists.',
        });
      }
    }

    const assignedRole = ['student', 'supervisor', 'admin'].includes(role) ? role : 'student';

    const user = await User.create({
      name,
      email: email.toLowerCase(),
      password,
      role: assignedRole,
      studentId: assignedRole === 'student' ? (studentId || `STU-${Math.floor(1000 + Math.random() * 9000)}`) : undefined,
      employeeId: assignedRole === 'supervisor' ? `FAC-${Math.floor(100 + Math.random() * 900)}` : undefined,
      department: department || 'Computer Science',
      batch: batch || '',
      phone: phone || '',
    });

    const roleName = assignedRole.charAt(0).toUpperCase() + assignedRole.slice(1);
    sendTokenResponse(user, 201, res, `${roleName} account registered successfully.`);
  } catch (error) {
    next(error);
  }
};

// @desc    Google OAuth / Single Sign-On
// @route   POST /api/auth/google
// @access  Public
const googleAuth = async (req, res, next) => {
  try {
    const { email, name, role = 'student' } = req.body;

    if (!email) {
      return res.status(400).json({
        success: false,
        message: 'Google account email is required.',
      });
    }

    // Find existing user by email
    let user = await User.findOne({ email: email.toLowerCase() });

    if (!user) {
      // First-time Google user - automatically create account with selected role
      const assignedRole = ['student', 'supervisor', 'admin'].includes(role) ? role : 'student';
      const defaultPassword = 'Password@123'; // Universal demo/fallback password

      user = await User.create({
        name: name || email.split('@')[0].replace(/[._]/g, ' '),
        email: email.toLowerCase(),
        password: defaultPassword,
        role: assignedRole,
        department: 'Computer Science',
        studentId: assignedRole === 'student' ? `STU-${Math.floor(1000 + Math.random() * 9000)}` : undefined,
        employeeId: assignedRole === 'supervisor' ? `FAC-${Math.floor(100 + Math.random() * 900)}` : undefined,
        isActive: true,
      });
    }

    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: 'Your account has been deactivated. Please contact the administrator.',
      });
    }

    sendTokenResponse(user, 200, res, 'Google sign-in successful.');
  } catch (error) {
    next(error);
  }
};

// @desc    Login user (Student, Supervisor, Admin)
// @route   POST /api/auth/login
// @access  Public
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide both email and password.',
      });
    }

    // Check for user and include password for verification
    const user = await User.findOne({ email: email.toLowerCase() }).select('+password');

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    // Verify password match
    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: 'Your account has been deactivated. Please contact the administrator.',
      });
    }

    sendTokenResponse(user, 200, res, 'Login successful.');
  } catch (error) {
    next(error);
  }
};

// @desc    Get currently logged-in user profile
// @route   GET /api/auth/me
// @access  Private
const getMe = async (req, res, next) => {
  try {
    // protect middleware already fetched and attached req.user
    res.status(200).json({
      success: true,
      user: req.user,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  register,
  login,
  googleAuth,
  getMe,
};
