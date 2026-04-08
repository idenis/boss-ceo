/**
 * Predefined variable options for template blocks
 * When a block contains {{variable}}, these dropdowns appear
 */

export const VARIABLE_OPTIONS: Record<string, { label: string; options: string[] }> = {
  expertise: {
    label: 'Expertise',
    options: [
      'full-stack development', 'frontend engineering', 'backend architecture',
      'DevOps & infrastructure', 'data engineering', 'machine learning',
      'cybersecurity', 'cloud architecture', 'mobile development',
      'database administration', 'API design', 'system design',
      'product management', 'UX design', 'technical writing',
      'project management', 'business strategy', 'marketing',
      'financial analysis', 'legal compliance', 'HR operations',
    ],
  },
  domain: {
    label: 'Domain',
    options: [
      'SaaS platforms', 'e-commerce', 'fintech', 'healthcare',
      'education', 'real estate', 'logistics', 'media & entertainment',
      'enterprise software', 'developer tools', 'AI/ML systems',
      'cybersecurity', 'IoT', 'blockchain', 'government services',
      'nonprofits', 'manufacturing', 'energy', 'agriculture',
    ],
  },
  deliverable: {
    label: 'Deliverable',
    options: [
      'web application', 'mobile app', 'API service', 'CLI tool',
      'dashboard', 'landing page', 'admin panel', 'e-commerce store',
      'documentation site', 'blog platform', 'SaaS product',
      'internal tool', 'Chrome extension', 'Slack bot',
      'data pipeline', 'automation workflow', 'report generator',
    ],
  },
  purpose: {
    label: 'Purpose',
    options: [
      'increases team productivity', 'automates manual processes',
      'improves customer experience', 'reduces operational costs',
      'enables data-driven decisions', 'streamlines communication',
      'ensures compliance', 'scales the business', 'generates revenue',
      'reduces time-to-market', 'improves security posture',
    ],
  },
  subject: {
    label: 'Subject',
    options: [
      'codebase architecture', 'database performance', 'API design',
      'user experience', 'security vulnerabilities', 'cost optimization',
      'market competition', 'team workflow', 'customer feedback',
      'system reliability', 'scalability bottlenecks',
    ],
  },
  target: {
    label: 'Target',
    options: [
      'authentication system', 'database layer', 'API endpoints',
      'UI components', 'state management', 'error handling',
      'test suite', 'deployment pipeline', 'monitoring setup',
      'documentation', 'codebase structure',
    ],
  },
  quality: {
    label: 'Quality',
    options: [
      'performance', 'readability', 'maintainability', 'security',
      'test coverage', 'type safety', 'error handling', 'accessibility',
      'scalability', 'documentation',
    ],
  },
};
