
const serverless = require('serverless-http');
const app = require('./dist/app.js').default;

exports.main_handler = serverless(app);
