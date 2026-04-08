/**
 * BOSS App Pipeline — turning open source repos into BOSS marketplace apps
 */

export type PipelineStage = 'discovered' | 'evaluated' | 'approved' | 'forked' | 'rebranded' | 'configured' | 'deployed';

export interface PipelineChecklist {
  stage: PipelineStage;
  label: string;
  items: { key: string; label: string; required: boolean }[];
}

export const PIPELINE_STAGES: { stage: PipelineStage; label: string; icon: string; color: string }[] = [
  { stage: 'discovered', label: 'Discovered', icon: '🔍', color: '#9ca3af' },
  { stage: 'evaluated', label: 'Evaluated', icon: '🔬', color: '#E8C86A' },
  { stage: 'approved', label: 'Approved', icon: '✅', color: '#5DCAA5' },
  { stage: 'forked', label: 'Forked', icon: '🔀', color: '#6B5CE7' },
  { stage: 'rebranded', label: 'Rebranded', icon: '🎨', color: '#C026A6' },
  { stage: 'configured', label: 'Configured', icon: '⚙️', color: '#0F8A8A' },
  { stage: 'deployed', label: 'Deployed', icon: '🚀', color: '#059669' },
];

export const PIPELINE_CHECKLISTS: PipelineChecklist[] = [
  {
    stage: 'discovered',
    label: 'Discovery Checklist',
    items: [
      { key: 'license_check', label: 'License is compatible (MIT, Apache 2.0, BSD)', required: true },
      { key: 'active_maintained', label: 'Actively maintained (updated in last 6 months)', required: true },
      { key: 'stars_minimum', label: 'Has community traction (50+ stars)', required: false },
      { key: 'no_vendor_lock', label: 'No proprietary vendor lock-in', required: true },
    ],
  },
  {
    stage: 'evaluated',
    label: 'Evaluation Checklist',
    items: [
      { key: 'tech_stack_fit', label: 'Tech stack compatible (React/Next.js/Node preferred)', required: true },
      { key: 'code_quality', label: 'Code quality reviewed (clean, typed, tested)', required: true },
      { key: 'security_review', label: 'No known security vulnerabilities', required: true },
      { key: 'boss_value', label: 'Clear value add for BOSS users', required: true },
      { key: 'effort_estimate', label: 'Integration effort estimated', required: false },
      { key: 'no_overlap', label: 'Does not overlap with existing BOSS tool', required: true },
    ],
  },
  {
    stage: 'approved',
    label: 'Approval Checklist',
    items: [
      { key: 'team_approved', label: 'Team sign-off received', required: true },
      { key: 'fork_name_decided', label: 'BOSS fork name decided (boss-apps-{name})', required: true },
      { key: 'target_studio', label: 'Target studio identified', required: false },
      { key: 'priority_set', label: 'Integration priority assigned', required: false },
    ],
  },
  {
    stage: 'forked',
    label: 'Fork Checklist',
    items: [
      { key: 'forked_to_cintrico', label: 'Forked to Cintrico GitHub org', required: true },
      { key: 'branch_created', label: 'boss-integration branch created', required: true },
      { key: 'readme_updated', label: 'README updated with BOSS context', required: false },
      { key: 'ci_setup', label: 'CI/CD pipeline configured', required: false },
    ],
  },
  {
    stage: 'rebranded',
    label: 'Rebrand Checklist',
    items: [
      { key: 'name_changed', label: 'App name changed to BOSS {Name}', required: true },
      { key: 'logo_updated', label: 'Logo/icon updated to BOSS design', required: true },
      { key: 'colors_applied', label: 'BOSS color palette applied', required: true },
      { key: 'fonts_updated', label: 'Fonts changed to DM Sans / Inter', required: false },
      { key: 'attribution', label: 'Original repo attribution in footer/about', required: true },
      { key: 'legal_reviewed', label: 'License compliance verified', required: true },
    ],
  },
  {
    stage: 'configured',
    label: 'Configuration Checklist',
    items: [
      { key: 'supabase_auth', label: 'Supabase Auth integrated', required: true },
      { key: 'boss_proxy', label: 'AI calls routed through boss-proxy', required: false },
      { key: 'storage_wired', label: 'Storage using Supabase/boss_projects', required: false },
      { key: 'dock_added', label: 'Added to BOSS dock navigation', required: true },
      { key: 'homepage_listed', label: 'Listed on boss.ceo homepage', required: true },
      { key: 'settings_link', label: 'Settings page link added', required: false },
    ],
  },
  {
    stage: 'deployed',
    label: 'Deploy Checklist',
    items: [
      { key: 'vercel_deployed', label: 'Deployed to Vercel production', required: true },
      { key: 'domain_configured', label: 'boss.ceo/{path} route configured', required: true },
      { key: 'tested_live', label: 'Tested on live domain', required: true },
      { key: 'marketplace_listed', label: 'Listed in BOSS Marketplace', required: false },
      { key: 'docs_written', label: 'User documentation written', required: false },
      { key: 'announced', label: 'Announced to team/users', required: false },
    ],
  },
];

export function getChecklist(stage: PipelineStage): PipelineChecklist {
  return PIPELINE_CHECKLISTS.find(c => c.stage === stage) || PIPELINE_CHECKLISTS[0];
}

export function getNextStage(current: PipelineStage): PipelineStage | null {
  const idx = PIPELINE_STAGES.findIndex(s => s.stage === current);
  return idx < PIPELINE_STAGES.length - 1 ? PIPELINE_STAGES[idx + 1].stage : null;
}

export function getPrevStage(current: PipelineStage): PipelineStage | null {
  const idx = PIPELINE_STAGES.findIndex(s => s.stage === current);
  return idx > 0 ? PIPELINE_STAGES[idx - 1].stage : null;
}
