/**
 * Factory suggestions — when user types an app/agent/workflow name,
 * suggest relevant types, features, and configurations
 */

export interface FactorySuggestion {
  types: string[];
  features: string[];
  aiLevel: string;
  uiLevel: string;
  description: string;
}

const APP_PATTERNS: Record<string, FactorySuggestion> = {
  // Keywords → suggestions
  dashboard: { types: ['analytics dashboard', 'admin dashboard', 'monitoring dashboard'], features: ['real-time charts', 'data filtering', 'export CSV/PDF', 'date range picker', 'KPI cards', 'user permissions', 'dark mode'], aiLevel: 'basic', uiLevel: 'premium', description: 'Data visualization and monitoring interface' },
  crm: { types: ['sales CRM', 'customer management', 'contact database'], features: ['contact management', 'deal pipeline', 'email integration', 'activity timeline', 'lead scoring', 'reporting', 'import/export', 'tags & segments'], aiLevel: 'heavy', uiLevel: 'premium', description: 'Customer relationship management system' },
  ecommerce: { types: ['online store', 'marketplace', 'product catalog'], features: ['product listings', 'shopping cart', 'checkout flow', 'payment processing', 'inventory management', 'order tracking', 'reviews', 'search & filters'], aiLevel: 'basic', uiLevel: 'premium', description: 'Online commerce platform' },
  blog: { types: ['blog platform', 'content management', 'publishing tool'], features: ['rich text editor', 'markdown support', 'categories & tags', 'SEO meta', 'image upload', 'comments', 'RSS feed', 'draft/publish workflow'], aiLevel: 'basic', uiLevel: 'standard', description: 'Content publishing platform' },
  saas: { types: ['SaaS platform', 'subscription service', 'multi-tenant app'], features: ['user auth', 'subscription billing', 'team management', 'API access', 'usage tracking', 'admin panel', 'onboarding flow', 'webhook integrations'], aiLevel: 'heavy', uiLevel: 'premium', description: 'Software-as-a-service platform' },
  chat: { types: ['messaging app', 'team chat', 'customer support chat'], features: ['real-time messaging', 'channels/rooms', 'file sharing', 'typing indicators', 'read receipts', 'search messages', 'emoji reactions', 'notifications'], aiLevel: 'core', uiLevel: 'premium', description: 'Real-time communication platform' },
  project: { types: ['project management', 'task tracker', 'kanban board'], features: ['kanban board', 'task assignments', 'due dates', 'comments', 'file attachments', 'progress tracking', 'team views', 'calendar view', 'time tracking'], aiLevel: 'basic', uiLevel: 'premium', description: 'Project and task management tool' },
  hr: { types: ['HR platform', 'people management', 'recruiting tool'], features: ['employee directory', 'leave management', 'performance reviews', 'onboarding checklists', 'document management', 'org chart', 'payroll integration'], aiLevel: 'heavy', uiLevel: 'standard', description: 'Human resources management system' },
  invoice: { types: ['invoicing tool', 'billing system', 'accounting app'], features: ['invoice creation', 'recurring invoices', 'payment tracking', 'client management', 'tax calculation', 'expense tracking', 'PDF export', 'payment reminders'], aiLevel: 'basic', uiLevel: 'standard', description: 'Billing and invoicing system' },
  landing: { types: ['landing page', 'marketing site', 'product page'], features: ['hero section', 'feature showcase', 'testimonials', 'pricing table', 'CTA sections', 'contact form', 'analytics', 'A/B testing'], aiLevel: 'none', uiLevel: 'premium', description: 'Marketing landing page' },
  api: { types: ['API service', 'developer platform', 'integration hub'], features: ['REST endpoints', 'API key management', 'rate limiting', 'documentation', 'webhook support', 'usage analytics', 'SDK generation', 'sandbox mode'], aiLevel: 'basic', uiLevel: 'minimal', description: 'API-first developer platform' },
  booking: { types: ['booking system', 'appointment scheduler', 'reservation platform'], features: ['calendar view', 'time slot selection', 'booking confirmation', 'payment processing', 'email reminders', 'cancellation policy', 'multi-provider support'], aiLevel: 'basic', uiLevel: 'standard', description: 'Scheduling and reservation system' },
  social: { types: ['social network', 'community platform', 'forum'], features: ['user profiles', 'posts/feed', 'likes/comments', 'follow system', 'notifications', 'direct messaging', 'content moderation', 'hashtags/topics'], aiLevel: 'heavy', uiLevel: 'premium', description: 'Social networking platform' },
  analytics: { types: ['analytics platform', 'data explorer', 'reporting tool'], features: ['data visualization', 'custom reports', 'real-time metrics', 'data connectors', 'export options', 'scheduled reports', 'alerts/thresholds', 'team sharing'], aiLevel: 'heavy', uiLevel: 'premium', description: 'Data analytics and reporting tool' },
  education: { types: ['learning platform', 'course builder', 'training system'], features: ['course creation', 'video lessons', 'quizzes', 'progress tracking', 'certificates', 'discussion forums', 'assignment submission', 'grading'], aiLevel: 'core', uiLevel: 'standard', description: 'Online education and training platform' },
  inventory: { types: ['inventory management', 'warehouse system', 'stock tracker'], features: ['product catalog', 'stock levels', 'barcode scanning', 'purchase orders', 'supplier management', 'low stock alerts', 'batch tracking', 'reports'], aiLevel: 'basic', uiLevel: 'standard', description: 'Inventory and warehouse management' },
};

const AGENT_PATTERNS: Record<string, { roles: string[]; tools: string[]; personalities: string[] }> = {
  code: { roles: ['code reviewer', 'code generator', 'debugging assistant'], tools: ['code execution', 'file system', 'git operations', 'linting'], personalities: ['thorough', 'precise', 'educational'] },
  data: { roles: ['data analyst', 'data scientist', 'report generator'], tools: ['SQL execution', 'data visualization', 'web search', 'file processing'], personalities: ['analytical', 'detail-oriented', 'clear communicator'] },
  support: { roles: ['customer support agent', 'help desk', 'technical support'], tools: ['knowledge base search', 'ticket management', 'email drafting'], personalities: ['patient', 'empathetic', 'solution-oriented'] },
  sales: { roles: ['sales assistant', 'lead qualifier', 'outreach coordinator'], tools: ['CRM access', 'email drafting', 'calendar scheduling', 'web research'], personalities: ['persuasive', 'professional', 'proactive'] },
  research: { roles: ['research assistant', 'analyst', 'knowledge curator'], tools: ['web search', 'document analysis', 'summarization', 'citation tracking'], personalities: ['curious', 'thorough', 'objective'] },
  writer: { roles: ['content writer', 'copywriter', 'technical writer'], tools: ['web search', 'grammar checking', 'SEO analysis'], personalities: ['creative', 'concise', 'brand-aware'] },
  ops: { roles: ['DevOps engineer', 'infrastructure manager', 'SRE'], tools: ['server monitoring', 'deployment automation', 'log analysis', 'alerting'], personalities: ['systematic', 'cautious', 'reliable'] },
};

const WORKFLOW_PATTERNS: Record<string, { triggers: string[]; steps: string[]; outputs: string[] }> = {
  onboard: { triggers: ['new employee added', 'form submission', 'HR approval'], steps: ['send welcome email', 'create accounts', 'assign training', 'schedule orientation', 'provision equipment'], outputs: ['onboarding checklist', 'account credentials', 'training schedule'] },
  report: { triggers: ['scheduled (daily/weekly)', 'data threshold reached', 'manual trigger'], steps: ['collect data from sources', 'aggregate and clean', 'generate visualizations', 'compile report', 'send to stakeholders'], outputs: ['PDF report', 'email summary', 'dashboard update'] },
  approval: { triggers: ['request submitted', 'budget exceeded', 'policy violation'], steps: ['validate request', 'route to approver', 'send notification', 'wait for decision', 'execute or reject'], outputs: ['approval status', 'audit trail', 'notification'] },
  lead: { triggers: ['new form submission', 'website visitor', 'email reply'], steps: ['capture lead data', 'enrich with research', 'score lead', 'assign to sales rep', 'send follow-up'], outputs: ['CRM entry', 'score report', 'email sequence'] },
  deploy: { triggers: ['git push to main', 'release tag created', 'manual approval'], steps: ['run tests', 'build artifacts', 'deploy to staging', 'run smoke tests', 'promote to production'], outputs: ['deployment status', 'test results', 'changelog'] },
};

export function getAppSuggestions(name: string): FactorySuggestion | null {
  const lower = name.toLowerCase();
  for (const [key, suggestion] of Object.entries(APP_PATTERNS)) {
    if (lower.includes(key)) return suggestion;
  }
  return null;
}

export function getAgentSuggestions(name: string): { roles: string[]; tools: string[]; personalities: string[] } | null {
  const lower = name.toLowerCase();
  for (const [key, suggestion] of Object.entries(AGENT_PATTERNS)) {
    if (lower.includes(key)) return suggestion;
  }
  return null;
}

export function getWorkflowSuggestions(name: string): { triggers: string[]; steps: string[]; outputs: string[] } | null {
  const lower = name.toLowerCase();
  for (const [key, suggestion] of Object.entries(WORKFLOW_PATTERNS)) {
    if (lower.includes(key)) return suggestion;
  }
  return null;
}

// Get all app idea keywords for autocomplete
export function getAppKeywords(): string[] {
  return Object.keys(APP_PATTERNS);
}
