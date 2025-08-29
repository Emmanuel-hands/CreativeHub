const Message = require('./models/Message');

app.post('/api/message', verifyToken, async (req, res) => {
  const { receiverId, text } = req.body;

  const message = new Message({
    sender: req.userId,
    receiver: receiverId,
    text
  });

  await message.save();
  res.json({ message: "Message sent" });
});

app.get('/api/chat/:userId', verifyToken, async (req, res) => {
  const myId = req.userId;
  const otherId = req.params.userId;

  const chat = await Message.find({
    $or: [
      { sender: myId, receiver: otherId },
      { sender: otherId, receiver: myId }
    ]
  }).sort({ timestamp: 1 });

  res.json(chat);
});

const User = require('./models/User');
const Video = require('./models/Video'); // Add this line for the Video model
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const multer = require('multer'); // Add this line for multer
const SECRET = "supersecretkey"; // ideally store in .env

// Load .env first
require('dotenv').config();

// Import the app
const app = require('./frontend/app');

// Start the server
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`🚀 CreativeHub backend is running on http://localhost:${PORT}`);
});

app.post('/api/register', async (req, res) => {
  const { username, email, password } = req.body;
  const hashedPassword = await bcrypt.hash(password, 10);

  try {
    const user = new User({ username, email, password: hashedPassword });
    await user.save();
    res.status(201).json({ message: 'User registered successfully' });
  } catch (err) {
    res.status(400).json({ error: 'User already exists or invalid data' });
  }
});

app.post('/api/login', async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email });

  if (!user) return res.status(404).json({ error: 'User not found' });

  const isMatch = await bcrypt.compare(password, user.password);
  if (!isMatch) return res.status(401).json({ error: 'Invalid credentials' });

  const token = jwt.sign({ userId: user._id }, SECRET, { expiresIn: '7d' });
  res.json({ token, username: user.username });
});

function verifyToken(req, res, next) {
  const token = req.headers['authorization'];
  if (!token) return res.status(403).json({ error: 'No token provided' });

  jwt.verify(token, SECRET, (err, decoded) => {
    if (err) return res.status(500).json({ error: 'Failed to authenticate' });
    req.userId = decoded.userId;
    next();
  });
}

// (Removed local disk multer upload and duplicate /api/upload route. Cloudinary upload is used below.)

// Upload avatar
const avatarUpload = multer({ dest: 'avatars/' });

app.post('/api/profile', verifyToken, avatarUpload.single('avatar'), async (req, res) => {
  const { bio } = req.body;
  const avatar = req.file ? req.file.filename : undefined;

  const updateData = {};
  if (bio) updateData.bio = bio;
  if (avatar) updateData.avatar = avatar;

  await User.findByIdAndUpdate(req.userId, updateData);
// (Removed duplicate Video model definition. The model should be defined in ./models/Video and required at the top.)
  likes: { type: Number, default: 0 },
  comments: [{ user: String, text: String }]
});

app.post('/api/videos/:id/like', verifyToken, async (req, res) => {
  await Video.findByIdAndUpdate(req.params.id, { $inc: { likes: 1 } });
  res.json({ message: "Liked" });
});

  await User.findByIdAndUpdate(req.userId, updateData);
  res.json({ message: 'Profile updated successfully!' });
});
  });
  res.json({ message: "Comment added" });
});

require('dotenv').config();
const cloudinary = require('cloudinary').v2;
const { CloudinaryStorage } = require('multer-storage-cloudinary');

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key:    process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET
});

const storage = new CloudinaryStorage({
  cloudinary,
  params: {
const cloudinary = require('cloudinary').v2;
const { CloudinaryStorage } = require('multer-storage-cloudinary');
});
const upload = multer({ storage });

app.post('/api/upload', verifyToken, upload.single('video'), async (req, res) => {
  const { title } = req.body;
  const filepath = req.file.path; // Cloudinary URL

  const video = new Video({ title, filepath });
  await video.save();

  res.json({ message: 'Video uploaded successfully!' });
});

app.post('/api/follow/:id', verifyToken, async (req, res) => {
  const targetUserId = req.params.id;
  const currentUserId = req.userId;

  if (currentUserId === targetUserId) {
    return res.status(400).json({ error: "You can't follow yourself" });
  }

  await User.findByIdAndUpdate(currentUserId, { $addToSet: { following: targetUserId } });
  await User.findByIdAndUpdate(targetUserId, { $addToSet: { followers: currentUserId } });

  res.json({ message: "Followed user" });
});

app.post('/api/unfollow/:id', verifyToken, async (req, res) => {
  const targetUserId = req.params.id;
  const currentUserId = req.userId;

  await User.findByIdAndUpdate(currentUserId, { $pull: { following: targetUserId } });
  await User.findByIdAndUpdate(targetUserId, { $pull: { followers: currentUserId } });

  res.json({ message: "Unfollowed user" });
});

app.get('/api/user/:id', async (req, res) => {
  const user = await User.findById(req.params.id)
    .select('username bio avatar followers following')
    .populate('followers', 'username')
    .populate('following', 'username');
  res.json(user);
});

const http = require('http').createServer(app);
const io = require('socket.io')(http, {
  cors: { origin: '*' }
});

io.on('connection', (socket) => {
  console.log('🟢 New user connected');

  socket.on('sendMessage', (data) => {
    socket.to(data.to).emit('receiveMessage', data);
  });

  socket.on('join', (userId) => {
    socket.join(userId);
  });
});

const Video = mongoose.model('Video', {
  title: String,
  filepath: String,
  views: { type: Number, default: 0 },
  likes: { type: Number, default: 0 },
  hashtags: [String],
  music: String,
  comments: [{ user: String, text: String }]
});

app.get('/api/trending', async (req, res) => {
  const trending = await Video.find().sort({ views: -1, likes: -1 }).limit(20);
  res.json(trending);
});

app.get('/api/hashtag/:tag', async (req, res) => {
  const tag = req.params.tag;
  const videos = await Video.find({ hashtags: tag });
  res.json(videos);
});