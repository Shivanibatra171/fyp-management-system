const axios = require('axios');
const { PreviousFYP } = require('../models');

const getAiServiceUrl = () => {
  const base = process.env.AI_SERVICE_URL || 'http://localhost:8000';
  return base.replace(/\/+$/, '');
};

const STOPWORDS = new Set([
  'a', 'an', 'and', 'are', 'as', 'at', 'be', 'by', 'for', 'from', 'has', 'he',
  'in', 'is', 'it', 'its', 'of', 'on', 'that', 'the', 'to', 'was', 'were',
  'will', 'with', 'using', 'based', 'via', 'system', 'project', 'our',
  'this', 'these', 'those', 'such', 'into', 'over', 'after', 'all', 'any',
  'can', 'also', 'more', 'their', 'they', 'when', 'where', 'which', 'through',
  'help', 'helps', 'make', 'makes', 'provide', 'provides', 'designed', 'develops',
  'proposed', 'platform', 'application', 'users', 'user', 'different', 'improve',
  'allows', 'allow', 'main', 'objective', 'aims', 'various', 'support', 'supports'
]);

function tokenize(text) {
  if (!text) return [];
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2 && !STOPWORDS.has(w));
}

function getBigrams(tokens) {
  const bigrams = [];
  for (let i = 0; i < tokens.length - 1; i++) {
    bigrams.push(`${tokens[i]}_${tokens[i + 1]}`);
  }
  return bigrams;
}

/**
 * Enhanced TF-IDF + Bigram + Keyword-Overlap Semantic NLP Engine.
 * Evaluates Title (3x weight), Keywords/Technologies (2x weight), and Abstract (1x weight)
 * across all archived FYP projects.
 */
function computeFallbackSimilarity(queryTitle, queryAbstract, pastProjects, threshold = 70.0) {
  const queryTitleTokens = tokenize(queryTitle);
  const queryAbstractTokens = tokenize(queryAbstract);
  const queryTokens = [
    ...queryTitleTokens,
    ...queryTitleTokens,
    ...queryTitleTokens,
    ...queryAbstractTokens,
    ...getBigrams([...queryTitleTokens, ...queryAbstractTokens]),
  ];
  const queryTokenSet = new Set([...queryTitleTokens, ...queryAbstractTokens]);

  // 1. Build document token bags & document frequency (DF) for TF-IDF
  const docCount = pastProjects.length || 1;
  const df = {};
  const docsTokens = pastProjects.map((proj) => {
    const titleToks = tokenize(proj.title);
    const abstractToks = tokenize(proj.abstract);
    const techToks = tokenize((proj.technologies || []).join(' '));
    const catToks = tokenize(`${proj.domain || ''} ${(proj.categories || []).join(' ')}`);

    const weightedTokens = [
      ...titleToks,
      ...titleToks,
      ...titleToks,
      ...techToks,
      ...techToks,
      ...catToks,
      ...abstractToks,
      ...getBigrams([...titleToks, ...abstractToks]),
    ];

    const uniqueTerms = new Set(weightedTokens);
    for (const term of uniqueTerms) {
      df[term] = (df[term] || 0) + 1;
    }

    return {
      proj,
      weightedTokens,
      rawTokenSet: new Set([...titleToks, ...abstractToks, ...techToks]),
    };
  });

  // Helper to compute IDF weight
  const idf = (term) => {
    const docFreq = df[term] || 0;
    return Math.log((docCount + 1) / (docFreq + 1)) + 1;
  };

  // 2. Build weighted TF-IDF vector for query
  const queryVec = {};
  for (const t of queryTokens) {
    queryVec[t] = (queryVec[t] || 0) + 1;
  }
  for (const t of Object.keys(queryVec)) {
    queryVec[t] = (1 + Math.log(queryVec[t])) * idf(t);
  }
  const queryNorm = Math.sqrt(
    Object.values(queryVec).reduce((sum, val) => sum + val * val, 0)
  );

  // 3. Score every project in the corpus
  const scoredMatches = docsTokens.map(({ proj, weightedTokens, rawTokenSet }) => {
    const projVec = {};
    for (const t of weightedTokens) {
      projVec[t] = (projVec[t] || 0) + 1;
    }
    for (const t of Object.keys(projVec)) {
      projVec[t] = (1 + Math.log(projVec[t])) * idf(t);
    }

    let dotProduct = 0;
    for (const [term, weight] of Object.entries(queryVec)) {
      if (projVec[term]) {
        dotProduct += weight * projVec[term];
      }
    }

    const projNorm = Math.sqrt(
      Object.values(projVec).reduce((sum, val) => sum + val * val, 0)
    );

    let cosine = 0;
    if (queryNorm > 0 && projNorm > 0) {
      cosine = dotProduct / (queryNorm * projNorm);
    }

    // Check matched keywords & overlap
    const matchedTerms = [];
    for (const qt of queryTokenSet) {
      if (rawTokenSet.has(qt) && !matchedTerms.includes(qt)) {
        matchedTerms.push(qt);
      }
    }

    const matchedKeywords = (proj.technologies || []).filter((kw) => {
      const kwToks = tokenize(kw);
      return kwToks.some((kt) => queryTokenSet.has(kt));
    });

    // Calibrated semantic percentage: scale cosine nicely while keeping exact match ~100%
    const keywordBonus = queryTokenSet.size > 0
      ? Math.min(0.18, (matchedKeywords.length / Math.max(3, (proj.technologies || []).length)) * 0.25)
      : 0;
    const rawScore = Math.min(1, cosine * 1.15 + keywordBonus);
    const similarityPercentage = Math.min(100, Math.round(rawScore * 100 * 100) / 100);

    return {
      id: proj._id ? proj._id.toString() : '',
      title: proj.title,
      abstract: proj.abstract,
      year: proj.year,
      domain: proj.domain,
      categories: proj.categories || [],
      technologies: proj.technologies || [],
      supervisorName: proj.supervisorName || 'Faculty Supervisor',
      matched_keywords: matchedKeywords.slice(0, 6),
      matched_terms: matchedTerms.slice(0, 8),
      similarity_score: similarityPercentage,
      similarity_percentage: similarityPercentage,
    };
  });

  scoredMatches.sort((a, b) => b.similarity_percentage - a.similarity_percentage);

  const topMatches = scoredMatches.slice(0, 8);
  const maxSimilarity = topMatches.length > 0 ? topMatches[0].similarity_percentage : 0.0;
  const hasWarning = maxSimilarity >= threshold;

  return {
    max_similarity: maxSimilarity,
    has_warning: hasWarning,
    warning_message: hasWarning
      ? `High semantic similarity (${maxSimilarity}%) detected with previously submitted FYPs (${topMatches[0]?.title}).`
      : maxSimilarity >= 40
      ? `Moderate overlap (${maxSimilarity}%) found with "${topMatches[0]?.title}". Review top matches before submitting.`
      : 'Similarity within acceptable threshold. Topic looks original!',
    top_matches: topMatches,
    total_compared: pastProjects.length,
    engine: 'embedded-tfidf-semantic-nlp-v2',
  };
}

/**
 * Calls FastAPI AI service to compute semantic similarity between proposal and past FYPs,
 * with intelligent automatic embedded semantic fallback if microservice is offline.
 * @param {string} title - Proposal title
 * @param {string} abstract - Proposal abstract
 * @returns {Promise<{ max_similarity: number, has_warning: boolean, warning_message: string, top_matches: Array, total_compared: number }>}
 */
const checkProposalSimilarity = async (title, abstract, preloadedProjects = null) => {
  // 1. Fetch all past FYP records from database unless already preloaded by caller
  const pastProjects =
    Array.isArray(preloadedProjects)
      ? preloadedProjects
      : await PreviousFYP.find({})
          .select('_id title abstract year domain categories technologies supervisorName')
          .lean();

  if (!pastProjects || pastProjects.length === 0) {
    return {
      max_similarity: 0.0,
      has_warning: false,
      warning_message: 'No previous FYP archive records found to compare against.',
      top_matches: [],
      total_compared: 0,
    };
  }

  // 2. If external AI microservice is configured, attempt it with short timeout
  const serviceUrl = process.env.AI_SERVICE_URL;
  if (serviceUrl && serviceUrl.trim().length > 0) {
    try {
      const payload = {
        title: title.trim(),
        abstract: abstract.trim(),
        previous_projects: pastProjects.map((proj) => ({
          id: proj._id.toString(),
          title: proj.title,
          abstract: proj.abstract,
          year: proj.year,
          domain: proj.domain,
          technologies: proj.technologies || [],
        })),
        threshold: 70.0,
      };

      const response = await axios.post(`${getAiServiceUrl()}/check-similarity`, payload, {
        headers: { 'Content-Type': 'application/json' },
        timeout: 4000,
      });

      return response.data;
    } catch (error) {
      console.warn(
        `[AI Service Notice] External microservice not available (${error.message}). Using embedded TF-IDF semantic NLP engine.`
      );
    }
  }

  // 3. Robust Embedded TF-IDF Semantic NLP Engine (runs locally & in cloud with 0ms latency and 0 extra MB)
  return computeFallbackSimilarity(title, abstract, pastProjects, 70.0);
};

module.exports = {
  checkProposalSimilarity,
};
