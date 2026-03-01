import cron from 'node-cron';
import { config } from './config';
import { fetchAllFeeds } from './rss';
import { processArticles } from './ai';
import { sendDigestEmail } from './email';

async function runDigest(): Promise<void> {
  console.log('\n' + '='.repeat(50));
  console.log(`Starting news digest at ${new Date().toISOString()}`);
  console.log('='.repeat(50) + '\n');

  try {
    // Step 1: Fetch RSS feeds
    const articles = await fetchAllFeeds();
    
    if (articles.length === 0) {
      console.log('No articles fetched. Skipping digest.');
      return;
    }

    // Step 2: AI processing (filter + summarize)
    const processedArticles = await processArticles(articles);

    if (processedArticles.length === 0) {
      console.log('No relevant articles found. Skipping digest.');
      return;
    }

    // Step 3: Send email
    await sendDigestEmail(processedArticles);

    console.log('\n' + '='.repeat(50));
    console.log('Digest completed successfully!');
    console.log('='.repeat(50) + '\n');
  } catch (error) {
    console.error('Digest failed:', error);
  }
}

function main(): void {
  const args = process.argv.slice(2);
  const sendNow = args.includes('--now') || args.includes('-n');

  console.log('🤖 AI News Agent Started');
  console.log(`📧 Email to: ${config.email.to}`);
  console.log(`📰 RSS Feeds: ${config.feeds.length}`);
  console.log(`🎯 Interests: ${config.interests.join(', ')}`);
  console.log(`⏰ Schedule: ${config.schedule}`);
  console.log('');

  if (sendNow) {
    console.log('Running immediate digest (--now flag detected)...\n');
    runDigest().then(() => {
      console.log('Done. Exiting.');
      process.exit(0);
    });
    return;
  }

  // Validate cron expression
  if (!cron.validate(config.schedule)) {
    console.error(`Invalid cron expression: ${config.schedule}`);
    process.exit(1);
  }

  // Schedule the task
  cron.schedule(config.schedule, () => {
    runDigest();
  });

  console.log('Scheduler started. Waiting for next scheduled run...');
  console.log('Press Ctrl+C to stop.\n');
  console.log('Tip: Run with --now flag for immediate digest: npm run send-now\n');
}

main();
