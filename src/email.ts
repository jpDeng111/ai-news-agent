import nodemailer from 'nodemailer';
import { config } from './config';
import { ProcessedArticle } from './ai';

function formatDate(date: Date): string {
  return date.toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

function generateEmailHTML(articles: ProcessedArticle[]): string {
  const today = formatDate(new Date());
  
  const articleItems = articles
    .map(
      (article) => `
      <div style="margin-bottom: 24px; padding-bottom: 24px; border-bottom: 1px solid #eee;">
        <h2 style="margin: 0 0 8px 0; font-size: 18px;">
          <a href="${article.link}" style="color: #1a73e8; text-decoration: none;">
            ${article.title}
          </a>
        </h2>
        <p style="margin: 0 0 8px 0; color: #666; font-size: 12px;">
          ${article.source} • ${formatDate(article.pubDate)} • Relevance: ${article.relevanceScore}/10
        </p>
        <p style="margin: 0; color: #333; font-size: 14px; line-height: 1.5;">
          ${article.summary}
        </p>
      </div>
    `
    )
    .join('');

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background-color: #f5f5f5;">
  <div style="background-color: white; padding: 32px; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
    <h1 style="margin: 0 0 8px 0; font-size: 24px; color: #333;">
      📰 Your AI News Digest
    </h1>
    <p style="margin: 0 0 24px 0; color: #666; font-size: 14px;">
      ${today} • ${articles.length} articles curated for you
    </p>
    <p style="margin: 0 0 24px 0; color: #888; font-size: 12px;">
      Interests: ${config.interests.join(', ')}
    </p>
    
    ${articleItems}
    
    <p style="margin: 24px 0 0 0; color: #999; font-size: 12px; text-align: center;">
      Powered by AI News Agent • Curated with GPT-4o-mini
    </p>
  </div>
</body>
</html>
  `;
}

function generatePlainText(articles: ProcessedArticle[]): string {
  const today = formatDate(new Date());
  
  const articleItems = articles
    .map(
      (article, i) =>
        `${i + 1}. ${article.title}
   Source: ${article.source} | Relevance: ${article.relevanceScore}/10
   ${article.summary}
   Read more: ${article.link}
`
    )
    .join('\n');

  return `
AI News Digest - ${today}
${articles.length} articles curated for you
Interests: ${config.interests.join(', ')}

${'='.repeat(50)}

${articleItems}

${'='.repeat(50)}
Powered by AI News Agent
  `;
}

export async function sendDigestEmail(articles: ProcessedArticle[]): Promise<boolean> {
  if (articles.length === 0) {
    console.log('No articles to send');
    return false;
  }

  const { email } = config;
  
  // Check if SMTP is configured
  if (!email.smtp.user || !email.smtp.pass) {
    console.log('\n--- EMAIL PREVIEW (SMTP not configured) ---');
    console.log(generatePlainText(articles));
    console.log('--- END PREVIEW ---\n');
    return true;
  }

  const transporter = nodemailer.createTransport({
    host: email.smtp.host,
    port: email.smtp.port,
    secure: email.smtp.secure,
    auth: {
      user: email.smtp.user,
      pass: email.smtp.pass,
    },
  });

  try {
    const info = await transporter.sendMail({
      from: email.from,
      to: email.to,
      subject: `📰 AI News Digest - ${formatDate(new Date())}`,
      text: generatePlainText(articles),
      html: generateEmailHTML(articles),
    });

    console.log(`Email sent successfully! Message ID: ${info.messageId}`);
    return true;
  } catch (error) {
    console.error('Failed to send email:', error);
    return false;
  }
}
