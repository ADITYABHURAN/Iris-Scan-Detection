/**
 * Compares two eye descriptions made by the frontend (irisProcessing.js).
 */

// Must match EMBEDDING_VERSION in frontend/src/utils/irisProcessing.js.
const EMBEDDING_VERSION = 2;

// Largest average difference that still counts as the same person, as a share of
// the distance between the outer eye corners. Tuned on synthetic faces only.
const MATCH_DISTANCE = 0.008;

// Score shown for a pair sitting exactly on MATCH_DISTANCE.
const THRESHOLD_PERCENT = 80;

const embeddingDistance = (a, b) => {
  if (!a || !b || a.length !== b.length) {
    throw new Error('Vectors must be of equal length');
  }
  return Math.sqrt(a.reduce((sum, v, i) => sum + (v - b[i]) ** 2, 0) / a.length);
};

/** @returns {{isMatch: boolean, similarity: number}} similarity is 0 to 100, for display */
const compareEmbeddings = (a, b) => {
  const distance = embeddingDistance(a, b);
  return {
    isMatch: distance <= MATCH_DISTANCE,
    similarity: Math.max(0, 100 - (100 - THRESHOLD_PERCENT) * (distance / MATCH_DISTANCE)),
  };
};

/**
 * Validate iris embedding format
 * 
 * @param {Array} embedding - Iris embedding to validate
 * @returns {Object} - { valid: boolean, message: string }
 */
const validateEmbedding = (embedding) => {
  if (!embedding) {
    return { valid: false, message: 'Embedding is required' };
  }

  if (!Array.isArray(embedding)) {
    return { valid: false, message: 'Embedding must be an array' };
  }

  if (embedding.length !== 128) {
    return { 
      valid: false, 
      message: `Embedding must be exactly 128 dimensions, got ${embedding.length}` 
    };
  }

  // Check if all values are numbers
  const allNumbers = embedding.every(val => Number.isFinite(val));
  if (!allNumbers) {
    return { valid: false, message: 'All embedding values must be valid numbers' };
  }

  // Check if embedding is not all zeros
  const allZeros = embedding.every(val => val === 0);
  if (allZeros) {
    return { valid: false, message: 'Embedding cannot be all zeros' };
  }

  return { valid: true, message: 'Valid embedding' };
};

module.exports = {
  EMBEDDING_VERSION,
  THRESHOLD_PERCENT,
  compareEmbeddings,
  validateEmbedding,
};
