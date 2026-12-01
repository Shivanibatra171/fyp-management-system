const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });
const connectDB = require('../config/db');
const { PreviousFYP, Project, Proposal } = require('../models');
const userProvided87Fyps = require('../data/userProvided87Fyps');

function inferActiveProjectDomain(p) {
  const text = `${p.title} ${p.abstract || ''} ${(p.technologies || []).join(' ')}`.toLowerCase();
  if (text.includes('blockchain') || text.includes('ethereum') || text.includes('solidity')) {
    return 'Blockchain';
  }
  if (text.includes('eye-gaze') || text.includes('lidar') || text.includes('slam') || text.includes('vision') || text.includes('foliar disease')) {
    return 'Computer Vision';
  }
  if (text.includes('iot') || text.includes('vibration') || text.includes('microgrid') || text.includes('esp32')) {
    return 'IoT & Embedded Systems';
  }
  if (text.includes('telemedicine') || text.includes('cancer') || text.includes('hospital')) {
    return 'Healthcare';
  }
  if (text.includes('microservices') || text.includes('webrtc') || text.includes('canary')) {
    return 'Web Application';
  }
  if (text.includes('neural') || text.includes('federated learning') || text.includes('edge-ai')) {
    return 'Artificial Intelligence';
  }
  return 'Artificial Intelligence';
}

async function run() {
  await connectDB();

  // 1. Replace PreviousFYP collection with the clean, complete 87 projects corpus
  await PreviousFYP.deleteMany({});
  const inserted = await PreviousFYP.insertMany(
    userProvided87Fyps.map((item) => ({
      title: item.title,
      abstract: item.abstract,
      domain: item.domain,
      categories: item.categories,
      year: item.year || 2024,
      supervisorName: item.supervisorName || 'Dr. Khursheed Ahmed',
      studentNames: item.studentNames || ['FYP Group'],
      technologies: item.technologies || [],
      grade: item.grade || 'A',
    }))
  );
  console.log(`Synced ${inserted.length} PreviousFYP projects into MongoDB.`);

  // 2. Update active Project & Proposal domains from department strings to research domains
  const projects = await Project.find({});
  for (const proj of projects) {
    const mappedDomain = inferActiveProjectDomain(proj);
    await Project.updateOne({ _id: proj._id }, { $set: { domain: mappedDomain } });
    if (proj.proposal) {
      await Proposal.updateOne({ _id: proj.proposal }, { $set: { domain: mappedDomain } });
    }
    console.log(`Updated active project "${proj.title}" -> domain: "${mappedDomain}"`);
  }

  // Also check any proposals without projects
  const proposals = await Proposal.find({});
  for (const prop of proposals) {
    if (
      prop.domain === 'Computer System Engineering' ||
      prop.domain === 'Computer Science' ||
      prop.domain === 'Software Engineering'
    ) {
      const mappedDomain = inferActiveProjectDomain(prop);
      await Proposal.updateOne({ _id: prop._id }, { $set: { domain: mappedDomain } });
    }
  }

  console.log('Database sync completed successfully!');
  process.exit(0);
}

run().catch((err) => {
  console.error('Sync failed:', err);
  process.exit(1);
});
