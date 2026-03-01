import Parser from 'rss-parser';
import { config } from './config';

export interface NewsItem {
  title: string;
  link: string;
  content: string;
  pubDate: Date;
  source: string;
}

const parser = new Parser({
  timeout: 10000,
  headers: {
    'User-Agent': 'AI-News-Agent/1.0',
  },
});

async function fetchFeed(url: string): Promise<NewsItem[]> {
  try {
    const feed = await parser.parseURL(url);
    const sourceName = feed.title || url;
    
    return (feed.items || []).map((item) => ({
      title: item.title || 'Untitled',
      link: item.link || '',
      content: item.contentSnippet || item.content || item.summary || '',
      pubDate: item.pubDate ? new Date(item.pubDate) : new Date(),
      source: sourceName,
    }));
  } catch (error) {
    console.error(`Failed to fetch feed ${url}:`, error);
    return [];
  }
}

function deduplicateByUrl(items: NewsItem[]): NewsItem[] {
  const seen = new Set<string>();
  return items.filter((item) => {
    if (seen.has(item.link)) {
      return false;
    }
    seen.add(item.link);
    return true;
  });
}

function sortByDate(items: NewsItem[]): NewsItem[] {
  return items.sort((a, b) => b.pubDate.getTime() - a.pubDate.getTime());
}

export async function fetchAllFeeds(): Promise<NewsItem[]> {
  console.log(`Fetching ${config.feeds.length} RSS feeds...`);
  
  // Fetch all feeds concurrently
  const results = await Promise.all(config.feeds.map(fetchFeed));
  
  // Flatten results
  const allItems = results.flat();
  console.log(`Fetched ${allItems.length} total articles`);
  
  // Deduplicate and sort
  const uniqueItems = deduplicateByUrl(allItems);
  const sortedItems = sortByDate(uniqueItems);
  
  console.log(`${sortedItems.length} unique articles after deduplication`);
  
  return sortedItems;
}
