const mongoose = require('mongoose');

const IdeaSchema = new mongoose.Schema({
  name: { type: String, default: 'Аноним' },
  idea: { type: String, required: true },
  submittedAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Idea', IdeaSchema);