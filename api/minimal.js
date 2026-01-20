
const express = require('express');
const serverless = require('serverless-http');

const app = express();

app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    message: 'Minimal server is running!',
    time: new Date().toISOString()
  });
});

app.get('/', (req, res) => {
  res.send('Hello from SCF!');
});

exports.main_handler = serverless(app);
