/**
 * AUTHENTICATION CONTROLLER
 * Location: backend/controllers/authController.js
 * 
 * Handles business logic for:
 * - User registration with iris embedding storage
 * - User authentication by comparing eye descriptions
 */

const User = require('../models/User');
const {
  EMBEDDING_VERSION,
  THRESHOLD_PERCENT,
  compareEmbeddings,
  validateEmbedding
} = require('../utils/vectorMath');

/**
 * Register a new user
 * POST /api/register
 * Body: { username, irisEmbedding }
 */
exports.register = async (req, res) => {
  try {
    const { username, irisEmbedding, embeddingVersion } = req.body;

    // Validation
    if (typeof username !== 'string' || !username.trim() || !irisEmbedding) {
      return res.status(400).json({
        success: false,
        message: 'Username and iris embedding are required'
      });
    }

    if (embeddingVersion !== EMBEDDING_VERSION) {
      return res.status(400).json({
        success: false,
        message: 'This page is out of date. Please refresh and try again.'
      });
    }

    // Validate embedding format
    const embeddingValidation = validateEmbedding(irisEmbedding);
    if (!embeddingValidation.valid) {
      return res.status(400).json({
        success: false,
        message: embeddingValidation.message
      });
    }

    // Check if user already exists
    const existingUser = await User.findByUsername(username);
    if (existingUser && existingUser.embeddingVersion !== EMBEDDING_VERSION) {
      // Accounts from the old format can never match again, so let them enrol anew.
      existingUser.set({ irisEmbedding, embeddingVersion });
      await existingUser.save();
      return res.status(201).json({
        success: true,
        message: 'User registered successfully',
        user: { username: existingUser.username, createdAt: existingUser.createdAt }
      });
    }
    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: 'Username already exists. Please choose a different username.'
      });
    }

    // Create new user
    const newUser = new User({
      username: username.toLowerCase().trim(),
      irisEmbedding,
      embeddingVersion
    });

    await newUser.save();

    console.log(`✅ New user registered: ${username}`);

    return res.status(201).json({
      success: true,
      message: 'User registered successfully',
      user: {
        username: newUser.username,
        createdAt: newUser.createdAt
      }
    });

  } catch (error) {
    if (error.name === 'ValidationError') {
      return res.status(400).json({
        success: false,
        message: Object.values(error.errors)[0].message
      });
    }

    console.error('Registration error:', error);

    if (error.code === 11000) {
      // Duplicate key error
      return res.status(409).json({
        success: false,
        message: 'Username already exists'
      });
    }

    return res.status(500).json({
      success: false,
      message: 'Server error during registration'
    });
  }
};

/**
 * Login user by comparing iris embeddings
 * POST /api/login
 * Body: { username, irisEmbedding }
 */
exports.login = async (req, res) => {
  try {
    const { username, irisEmbedding, embeddingVersion } = req.body;

    // Validation
    if (typeof username !== 'string' || !username.trim() || !irisEmbedding) {
      return res.status(400).json({
        success: false,
        message: 'Username and iris embedding are required'
      });
    }

    if (embeddingVersion !== EMBEDDING_VERSION) {
      return res.status(400).json({
        success: false,
        message: 'This page is out of date. Please refresh and try again.'
      });
    }

    // Validate embedding format
    const embeddingValidation = validateEmbedding(irisEmbedding);
    if (!embeddingValidation.valid) {
      return res.status(400).json({
        success: false,
        message: embeddingValidation.message
      });
    }

    // Find user
    const user = await User.findByUsername(username);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found. Please register first.'
      });
    }

    if (user.embeddingVersion !== EMBEDDING_VERSION) {
      return res.status(409).json({
        success: false,
        message: 'Eye matching was upgraded. Please register this username again.'
      });
    }

    const { isMatch, similarity } = compareEmbeddings(user.irisEmbedding, irisEmbedding);
    const similarityPercentage = similarity.toFixed(2);

    if (isMatch) {
      // Authentication successful
      await user.updateLastLogin();

      return res.status(200).json({
        success: true,
        message: 'Authentication successful',
        similarity: similarityPercentage,
        user: {
          username: user.username,
          lastLogin: user.lastLogin
        }
      });
    } else {
      // Authentication failed
      return res.status(401).json({
        success: false,
        message: 'Authentication failed. Your eyes do not match this account.',
        similarity: similarityPercentage,
        threshold: THRESHOLD_PERCENT.toFixed(2)
      });
    }

  } catch (error) {
    console.error('Login error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error during authentication'
    });
  }
};
