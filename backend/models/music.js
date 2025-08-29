const mongoose = require('mongoose');

// Ensure mongoose is connected before defining models
if (mongoose.connection.readyState === 0) {
  mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost/creativehub', {
    useNewUrlParser: true,
    useUnifiedTopology: true
  });
}

const musicSchema = new mongoose.Schema({
  title:     { type: String, required: true },
  artist:    { type: String, required: true },
  filename:  { type: String, required: true },  // Path to audio file
  genre:     { type: String },
  uploadedBy:{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }, // Optional for user-added music
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Music', musicSchema);