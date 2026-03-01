import * as fs from 'fs';
import * as path from 'path';

export interface SmtpConfig {
  host: string;
  port: number;
  secure: boolean;
  user: string;
  pass: string;
}

export interface EmailConfig {
  to: string;
  from: string;
  smtp: SmtpConfig;
}

export interface Config {
  feeds: string[];
  interests: string[];
  schedule: string;
  maxArticles: number;
  email: EmailConfig;
  qwenApiKey: string;
}

const CONFIG_PATH = path.join(__dirname, '..', 'config.json');

export function loadConfig(): Config {
  if (!fs.existsSync(CONFIG_PATH)) {
    throw new Error(`Config file not found at ${CONFIG_PATH}`);
  }
  
  const rawConfig = fs.readFileSync(CONFIG_PATH, 'utf-8');
  const config: Config = JSON.parse(rawConfig);
  
  // Validate required fields
  if (!config.feeds || config.feeds.length === 0) {
    throw new Error('Config must have at least one RSS feed');
  }
  
  if (!config.interests || config.interests.length === 0) {
    throw new Error('Config must have at least one interest topic');
  }
  
  if (!config.qwenApiKey || config.qwenApiKey === 'sk-your-api-key-here') {
    console.warn('Warning: Qwen API key not configured. AI features will not work.');
  }
  
  return config;
}

export const config = loadConfig();
