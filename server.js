const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');

const app = express();
app.use(express.json());
app.use(cors());
app.use(express.static(__dirname));

const USERS_FILE = path.join(__dirname, 'users.json');
const MESSAGES_FILE = path.join(__dirname, 'messages.json');

// Helper to read/write JSON files
const readDB = (file) => {
  if (!fs.existsSync(file)) fs.writeFileSync(file, JSON.stringify([]));
  return JSON.parse(fs.readFileSync(file));
};
const writeDB = (file, data) => fs.writeFileSync(file, JSON.stringify(data, null, 2));

// --- Routes ---
app.post('/register', (req, res) => {
  const users = readDB(USERS_FILE);
  const newUser = { ...req.body, _id: Date.now().toString(), friends: [], rating: 5 };
  users.push(newUser);
  writeDB(USERS_FILE, users);
  res.json(newUser);
});

app.post('/login', (req, res) => {
  const users = readDB(USERS_FILE);
  const user = users.find(u => u.email === req.body.email && u.password === req.body.password);
  if (user) res.json(user);
  else res.status(401).json({ error: "Invalid credentials" });
});

app.get('/users', (req, res) => {
  const users = readDB(USERS_FILE);
  res.json(users);
});

app.post('/send-message', (req, res) => {
  const messages = readDB(MESSAGES_FILE);
  const newMsg = { ...req.body, timestamp: new Date() };
  messages.push(newMsg);
  writeDB(MESSAGES_FILE, messages);
  res.json(newMsg);
});

app.post('/add-friend', (req, res) => {
  const { userId, friendId } = req.body;
  const users = readDB(USERS_FILE);
  const userIndex = users.findIndex(u => u._id === userId);
  if (userIndex !== -1 && !users[userIndex].friends.includes(friendId)) {
    users[userIndex].friends.push(friendId);
    writeDB(USERS_FILE, users);
  }
  res.json(users[userIndex]);
});

app.get('/recommendations/:userId', (req, res) => {
  const users = readDB(USERS_FILE);
  const others = users.filter(u => u._id !== req.params.userId);
  const shuffled = others.sort(() => 0.5 - Math.random());
  res.json(shuffled.slice(0, 5));
});

app.get('/messages/:u1/:u2', async (req, res) => {
  const msgs = await Message.find({
    $or: [
      { senderId: req.params.u1, receiverId: req.params.u2 },
      { senderId: req.params.u2, receiverId: req.params.u1 }
    ]
  }).sort({ timestamp: 1 });
  res.json(msgs);
});

if (require.main === module) {
  app.listen(5000, () => console.log('Server running on http://localhost:5000 (JSON DB Mode)'));
}

module.exports = app;