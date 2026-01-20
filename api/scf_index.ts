import serverless from 'serverless-http';
import app from './app.js';

export const main_handler = serverless(app);
