require('dotenv').config();
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const User = require('./models/User');
const Idea = require('./models/Idea');

const app = express();
app.use(express.json());
app.use(cors());
app.use(express.static('public'));

// ---- Подключение к MongoDB ----
mongoose.connect(process.env.MONGODB_URI)
  .then(() => console.log('✅ MongoDB connected'))
  .catch(err => console.error('❌ MongoDB connection error:', err));

// ---- Инициализация root-пользователей (если их нет) ----
const DEFAULT_USERS = [
  { email: 'swillultimate@internet.ru', password: 'swill123', role: 'root' },
  { email: 'gataulinyury@mail.ru', password: 'gataulin456', role: 'root' },
  { email: 'GatVit@mail.ru', password: 'gatvit789', role: 'root' }
];

async function initUsers() {
  for (const userData of DEFAULT_USERS) {
    const exists = await User.findOne({ email: userData.email });
    if (!exists) {
      await User.create(userData);
      console.log(`✅ Created user: ${userData.email}`);
    }
  }
}
initUsers();

// ===== API =====

// ---- 1. Логин ----
app.post('/api/login', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: 'Email и пароль обязательны' });
  }
  const user = await User.findOne({ email, password });
  if (!user) {
    return res.status(401).json({ error: 'Неверный email или пароль' });
  }
  if (user.blocked) {
    return res.status(403).json({ error: 'Пользователь заблокирован' });
  }
  res.json({ email: user.email, role: user.role });
});

// ---- 2. Получение списка пользователей (только root) ----
app.get('/api/users', async (req, res) => {
  const { email } = req.query;
  const currentUser = await User.findOne({ email });
  if (!currentUser || currentUser.role !== 'root') {
    return res.status(403).json({ error: 'Доступ запрещён' });
  }
  const users = await User.find({}, '-_id email role blocked');
  res.json(users);
});

// ---- 3. Создание пользователя (только root) ----
app.post('/api/users', async (req, res) => {
  const { email, password, role, ownerEmail } = req.body;
  const owner = await User.findOne({ email: ownerEmail });
  if (!owner || owner.role !== 'root') {
    return res.status(403).json({ error: 'Доступ запрещён' });
  }
  if (!email || !password) {
    return res.status(400).json({ error: 'Email и пароль обязательны' });
  }
  const exists = await User.findOne({ email });
  if (exists) {
    return res.status(400).json({ error: 'Пользователь уже существует' });
  }
  await User.create({ email, password, role: role || 'Пользователь' });
  res.json({ success: true });
});

// ---- 4. Удаление пользователя (только root, нельзя удалить себя) ----
app.delete('/api/users', async (req, res) => {
  const { email, ownerEmail } = req.body;
  const owner = await User.findOne({ email: ownerEmail });
  if (!owner || owner.role !== 'root') {
    return res.status(403).json({ error: 'Доступ запрещён' });
  }
  if (email === ownerEmail) {
    return res.status(400).json({ error: 'Нельзя удалить самого себя' });
  }
  const result = await User.deleteOne({ email });
  if (result.deletedCount === 0) {
    return res.status(404).json({ error: 'Пользователь не найден' });
  }
  res.json({ success: true });
});

// ---- 5. Отправка идеи (доступно всем) ----
app.post('/api/ideas', async (req, res) => {
  const { name, idea } = req.body;
  if (!idea || idea.trim() === '') {
    return res.status(400).json({ error: 'Идея не может быть пустой' });
  }
  await Idea.create({
    name: name || 'Аноним',
    idea: idea.trim()
  });
  res.json({ success: true });
});

// ---- 6. Получение всех идей (только root) ----
app.get('/api/ideas', async (req, res) => {
  const { email } = req.query;
  const user = await User.findOne({ email });
  if (!user || user.role !== 'root') {
    return res.status(403).json({ error: 'Доступ запрещён' });
  }
  const ideas = await Idea.find({}, '-_id name idea submittedAt').sort({ submittedAt: -1 });
  res.json(ideas);
});

// ---- Запуск ----
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`🚀 Сервер запущен на http://localhost:${PORT}`);
});