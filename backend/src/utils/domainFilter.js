function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function getDomainRegex(domain) {
  const d = (domain || '').trim();
  const lower = d.toLowerCase();

  if (d === 'Artificial Intelligence' || d === 'AI' || lower.includes('artificial intelligence')) {
    return /Artificial Intelligence|\bAI\b|Machine Learning|Deep Learning|NLP|Natural Language/i;
  }
  if (lower.includes('computer vision') || lower === 'vision') {
    return /Computer Vision|Vision|Image Processing|Image Segmentation|YOLO|OpenCV|Facial Recognition|Object Detection|Pose Estimation/i;
  }
  if (lower.includes('cyber')) {
    return /Cybersecurity|Network Security|Security|Intrusion|Deepfake|Digital Forensics/i;
  }
  if (lower.includes('web') || lower.includes('cloud')) {
    return /Web Application|Web & Cloud|Web Development|Web|Cloud|Portal|Microservices/i;
  }
  if (lower.includes('mobile')) {
    return /Mobile Application|Mobile|Flutter|React Native|Android|iOS/i;
  }
  if (lower.includes('iot') || lower.includes('embedded')) {
    return /IoT|Internet of Things|Embedded|Raspberry Pi|ESP32|Arduino|Sensor|SCADA|Microgrid/i;
  }
  if (lower.includes('bio') || lower.includes('health')) {
    return /Bioinformatics|Healthcare|Medical|MRI|Tumor|Retinal|Dental|Alzheimer|Genetic|Telemedicine/i;
  }
  if (lower.includes('block')) {
    return /Blockchain|Smart Contract|Ethereum|Polygon|Web3/i;
  }
  if (lower.includes('fintech') || lower.includes('finance')) {
    return /FinTech|Finance|Financial|Stock|Trading|Portfolio|Arbitrage|Cryptocurrency/i;
  }
  if (lower.includes('e-commerce') || lower.includes('ecommerce') || lower.includes('commerce')) {
    return /E-Commerce|Marketplace|Shopping|Food Ordering|Livestock/i;
  }
  if (lower.includes('education') || lower.includes('learning')) {
    return /Education|E-Learning|Educational|Tutor|IELTS|Academic|Assessment/i;
  }
  if (lower.includes('data')) {
    return /Data Analysis|Data Analytics|Data Mining|CDR|Analytics/i;
  }
  if (lower.includes('agri')) {
    return /Agriculture|Crop|Plant|Farming|Livestock/i;
  }

  return new RegExp(escapeRegex(d), 'i');
}

function buildDomainCondition(domain, includeCategories = false) {
  if (!domain || !domain.trim()) return null;
  const regex = getDomainRegex(domain);
  const orConditions = [
    { domain: regex },
    { technologies: regex },
    { title: regex },
    { abstract: regex },
  ];
  if (includeCategories) {
    orConditions.push({ categories: regex });
  }
  return { $or: orConditions };
}

module.exports = {
  getDomainRegex,
  buildDomainCondition,
};
