const recordModel = require('../models/recordModel');

function listRecords(filters) {
  return recordModel.listRecords(filters);
}

function getRecord(id) {
  const record = recordModel.findById(id);
  if (!record) {
    const err = new Error('Record not found');
    err.status = 404;
    throw err;
  }
  return record;
}

function createRecord(data, userId) {
  return recordModel.createRecord({ ...data, created_by: userId });
}

function updateRecord(id, fields) {
  const record = recordModel.findById(id);
  if (!record) {
    const err = new Error('Record not found');
    err.status = 404;
    throw err;
  }
  return recordModel.updateRecord(id, fields);
}

function deleteRecord(id) {
  const record = recordModel.findById(id);
  if (!record) {
    const err = new Error('Record not found');
    err.status = 404;
    throw err;
  }
  recordModel.softDeleteRecord(id);
}

module.exports = { listRecords, getRecord, createRecord, updateRecord, deleteRecord };
