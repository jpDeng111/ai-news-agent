import OpenAI from 'openai';
import { config } from './config';
import { NewsItem } from './rss';

export interface ProcessedArticle {
  title: string;
  link: string;
  source: string;
  pubDate: Date;
  relevanceScore: number;
  summary: string;
}

let client: OpenAI | null = null;

// 使用通义千问 (Qwen) API
const QWEN_BASE_URL = 'https://dashscope.aliyuncs.com/compatible-mode/v1';

function getQwenClient(): OpenAI | null {
  if (!config.qwenApiKey || config.qwenApiKey === 'sk-your-api-key-here') {
    return null;
  }
  
  if (!client) {
    client = new OpenAI({
      apiKey: config.qwenApiKey,
      baseURL: QWEN_BASE_URL,
    });
  }
  
  return client;
}

export async function processArticles(articles: NewsItem[]): Promise<ProcessedArticle[]> {
  const qwen = getQwenClient();
  
  if (!qwen) {
    console.log('Qwen API not configured, returning articles without AI processing...');
    return articles.slice(0, config.maxArticles).map((article) => ({
      title: article.title,
      link: article.link,
      source: article.source,
      pubDate: article.pubDate,
      relevanceScore: 5,
      summary: article.content.slice(0, 200) + '...',
    }));
  }
  
  console.log(`Processing ${articles.length} articles with AI...`);
  
  // Prepare articles for batch processing
  const articlesForAI = articles.slice(0, 30).map((a, i) => ({
    id: i,
    title: a.title,
    content: a.content.slice(0, 500),
  }));
  
  const prompt = `You are a news curator. Given the user's interests and a list of articles, score each article's relevance (0-10) and provide a brief summary.

User interests: ${config.interests.join(', ')}

Articles:
${articlesForAI.map((a) => `[${a.id}] ${a.title}\n${a.content}`).join('\n\n')}

Respond in JSON format:
{
  "articles": [
    { "id": 0, "score": 8, "summary": "Brief 1-2 sentence summary..." },
    ...
  ]
}

Only include articles with score >= 5. Limit to top ${config.maxArticles} most relevant articles.`;

  try {
    const response = await qwen.chat.completions.create({
      model: 'qwen-plus',
      messages: [{ role: 'user', content: prompt }],
      response_format: { type: 'json_object' },
      temperature: 0.3,
    });
    
    const content = response.choices[0]?.message?.content;
    if (!content) {
      throw new Error('Empty response from OpenAI');
    }
    
    const result = JSON.parse(content) as {
      articles: Array<{ id: number; score: number; summary: string }>;
    };
    
    // Map AI results back to original articles
    const processedArticles: ProcessedArticle[] = result.articles
      .filter((r) => r.score >= 5)
      .slice(0, config.maxArticles)
      .map((r) => {
        const original = articles[r.id];
        return {
          title: original.title,
          link: original.link,
          source: original.source,
          pubDate: original.pubDate,
          relevanceScore: r.score,
          summary: r.summary,
        };
      })
      .sort((a, b) => b.relevanceScore - a.relevanceScore);
    
    console.log(`AI selected ${processedArticles.length} relevant articles`);
    return processedArticles;
    
  } catch (error) {
    console.error('AI processing failed:', error);
    // Fallback: return top articles without AI processing
    return articles.slice(0, config.maxArticles).map((article) => ({
      title: article.title,
      link: article.link,
      source: article.source,
      pubDate: article.pubDate,
      relevanceScore: 5,
      summary: article.content.slice(0, 200) + '...',
    }));
  }
}
