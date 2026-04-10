export interface IntelPost {
  id: string;
  url: string;
  title: string;
  snippet: string;
  author: string;
  authorTitle?: string;
  company?: string;
  date?: string;
  type: 'post' | 'article' | 'pulse' | 'company';
  engagement?: { likes?: number; comments?: number; shares?: number };
  sentiment?: 'positive' | 'neutral' | 'negative';
  saved?: boolean;
}

export interface IntelAnalysis {
  summary: string;
  sentiment: { positive: number; neutral: number; negative: number };
  themes: { name: string; count: number }[];
  topVoices: { name: string; mentions: number; role?: string }[];
  trendingAngles: string[];
  contentGaps: string[];
  engagementStrategy: string[];
  bestTimes?: string[];
}

export interface CompetitorIntel {
  company: string;
  postCount: number;
  topPosts: IntelPost[];
  themes: string[];
  sentiment: 'positive' | 'neutral' | 'negative';
  engagementAvg: number;
}

export interface LeadDiscovery {
  name: string;
  role?: string;
  company?: string;
  relevanceScore: number;
  linkedinUrl?: string;
  context: string;
}

export interface SavedSearch {
  topic: string;
  lastSearched: string;
  resultCount: number;
  previousResultCount?: number; // for change tracking
  results: IntelPost[];
  searchHistory?: { date: string; count: number }[]; // track over time
}

export interface TrendingTopic {
  topic: string;
  category: string;
  score: number; // 0-100 trending score
  sampleTitle?: string;
  postCount: number;
}

export interface TopicSuggestion {
  topic: string;
  reason: string;
  type: 'related' | 'contrarian' | 'emerging' | 'dark_horse';
}
