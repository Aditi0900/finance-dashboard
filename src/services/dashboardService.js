const recordModel = require('../models/recordModel');

function getSummary() {
  return recordModel.getSummary();
}

function getCategoryTotals() {
  return recordModel.getCategoryTotals();
}

function getRecentActivity(limit) {
  const n = Math.min(parseInt(limit) || 10, 50); // cap at 50
  return recordModel.getRecentActivity(n);
}

function getMonthlyTrends() {
  return recordModel.getMonthlyTrends();
}

function getWeeklyTrends() {
  return recordModel.getWeeklyTrends();
}

module.exports = {
  getSummary,
  getCategoryTotals,
  getRecentActivity,
  getMonthlyTrends,
  getWeeklyTrends,
};
