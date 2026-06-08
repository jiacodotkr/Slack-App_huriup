const fs = require('fs');
const path = require('path');

const DATA_PATH = path.join(__dirname, '../data/jobs.json');

function loadJobs() {
  try {
    return JSON.parse(fs.readFileSync(DATA_PATH, 'utf8'));
  } catch {
    return {};
  }
}

function saveJob(userId, intervalMinutes) {
  const jobs = loadJobs();
  jobs[userId] = intervalMinutes;
  fs.mkdirSync(path.dirname(DATA_PATH), { recursive: true });
  fs.writeFileSync(DATA_PATH, JSON.stringify(jobs));
}

function removeJob(userId) {
  const jobs = loadJobs();
  delete jobs[userId];
  fs.mkdirSync(path.dirname(DATA_PATH), { recursive: true });
  fs.writeFileSync(DATA_PATH, JSON.stringify(jobs));
}

module.exports = { loadJobs, saveJob, removeJob };
