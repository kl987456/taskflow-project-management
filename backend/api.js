// Vercel serverless entry point — just exports the Express app.
// Local dev still uses server.js (with testConnection + listen).
require('dotenv').config();
module.exports = require('./src/app');
