require('dotenv').config();
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const bodyParser = require('body-parser');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

let currentScore = { player1: 0, player2: 0, gameOver: false };

// Middleware
app.use(bodyParser.json());
app.use(express.static(path.join(__dirname, 'public')));

// Auth middleware
function verifyReferee(req, res, next) {
  const token = req.headers['authorization'];
  if (token === `Bearer ${process.env.REFEREE_TOKEN}`) return next();
  return res.status(403).send('Unauthorized');
}

// Login route
app.post('/api/login', (req, res) => {
  const { token } = req.body;
  if (token === process.env.REFEREE_TOKEN) {
    return res.json({ success: true });
  }
  res.status(401).json({ success: false, message: 'Invalid token' });
});

// Score update route
app.post('/api/update-score', verifyReferee, (req, res) => {
  const { player1, player2 } = req.body;
  if (typeof player1 !== 'number' || typeof player2 !== 'number') {
    return res.status(400).send('Invalid score format');
  }

  const gameOver = (player1 >= 11 || player2 >= 11) && Math.abs(player1 - player2) >= 2;
  currentScore = { player1, player2, gameOver };
  io.emit('scoreUpdate', currentScore);
  res.send('Score updated');
});

// WebSocket
io.on('connection', socket => {
  socket.emit('scoreUpdate', currentScore);
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log(`Server running on port ${PORT}`));
