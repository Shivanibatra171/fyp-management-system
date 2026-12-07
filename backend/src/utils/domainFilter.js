function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function getDomainRegex(domain) {
  const d = (domain || '').trim();
  const lower = d.toLowerCase();

  if (d === 'Artificial Intelligence' || lower === 'ai' || lower === 'ai/ml' || lower.includes('artificial intelligence')) {
    return /^(Artificial Intelligence|AI(\s*\/\s*ML)?|Machine Learning|Deep Learning)$/i;
  }
  if (lower.includes('computer vision') || lower === 'vision') {
    return /^(Computer Vision|Vision)$/i;
  }
  if (lower.includes('cyber')) {
    return /^(Cybersecurity|Cyber Security|Network Security)$/i;
  }
  if (lower.includes('web') || lower.includes('cloud')) {
    return /^(Web Application|Web & Cloud|Web Development|Web)$/i;
  }
  if (lower.includes('mobile')) {
    return /^(Mobile Application|Mobile App|Mobile)$/i;
  }
  if (lower.includes('iot') || lower.includes('embedded')) {
    return /^(IoT(\s*&\s*Embedded(\s*Systems)?)?|Internet of Things)$/i;
  }
  if (lower.includes('bio') || lower.includes('health')) {
    return /^(Healthcare|Bioinformatics|Health(\s*&\s*Bioinformatics)?)$/i;
  }
  if (lower.includes('block')) {
    return /^(Blockchain|Web3)$/i;
  }
  if (lower.includes('fintech') || lower.includes('finance')) {
    return /^(FinTech|Finance)$/i;
  }
  if (lower.includes('e-commerce') || lower.includes('ecommerce') || lower.includes('commerce')) {
    return /^E-?Commerce$/i;
  }
  if (lower.includes('education') || lower.includes('learning')) {
    return /^(Education|E-Learning)$/i;
  }
  if (lower.includes('data')) {
    return /^(Data Analysis|Data Analytics|Data Science)$/i;
  }
  if (lower.includes('agri')) {
    return /^(Agriculture|AgriTech)$/i;
  }

  return new RegExp(`^${escapeRegex(d)}$`, 'i');
}

function buildDomainCondition(domain) {
  if (!domain || !domain.trim()) return null;
  const regex = getDomainRegex(domain);
  return { domain: regex };
}

module.exports = {
  getDomainRegex,
  buildDomainCondition,
};
