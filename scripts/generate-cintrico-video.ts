import { createClient } from '@supabase/supabase-js';

const SB_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY!;

async function generateVideo() {
  console.log('Generating Cintrico & Cendien video via AI...\n');

  const prompt = `Create a professional 90-second animated video showcasing Cintrico and Cendien.

Cendien is a Dallas-based Certified Minority Business Enterprise (MBE) specializing in IT services and staffing for government and public sector.

Core services:
- Managed IT and Co-Managed IT Services
- ERP Support: Infor/Lawson, Oracle, PeopleSoft, Workday
- Cloud Migration and Azure Services
- Cybersecurity: CJIS, HIPAA, NIST, PCI compliance
- IT Staff Augmentation

Cintrico is the AI technology division powering the future:
- 70 AI Studios for every business function
- 38 Specialized AI Agents (Ori, Nova, Scout, Pixel, and more)
- Managed Agent Services for enterprise clients
- Council Router for intelligent multi-model AI routing
- 77 Intelligence Engines

Key stats: 25+ years IT excellence, 500+ government clients, 8 target states (TX, CA, FL, GA, IL, NC, OH, VA), 99.9% uptime SLA.

End with: Visit cintrico.com to transform your business with AI.`;

  const aiRes = await fetch(SB_URL + '/functions/v1/boss-proxy', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + SERVICE_KEY },
    body: JSON.stringify({
      provider: 'anthropic',
      app: 'video',
      model: 'claude-sonnet-4-20250514',
      max_tokens: 4000,
      system: `You are BOSS Video, an AI video scene generator by Cintrico. Generate a VideoComposition JSON for an animated business video. Return ONLY valid JSON with no markdown or explanation.

The JSON must have this structure:
{
  "title": "string",
  "totalDuration": 90,
  "narrationScript": "Full narration text read during the video",
  "style": { "primaryColor": "#0F8A8A", "secondaryColor": "#6B5CE7", "fontFamily": "DM Sans", "theme": "dark" },
  "scenes": [
    {
      "id": "scene-1",
      "type": "title|stat-card|chart|text-reveal|comparison|quote|cta",
      "duration": 12,
      "content": {
        "heading": "Main text",
        "subheading": "Supporting text",
        "stats": [{"label": "Label", "value": "25+", "icon": "trophy"}],
        "chartData": [{"label": "Category", "value": 85}],
        "bulletPoints": ["Point 1", "Point 2"],
        "quote": {"text": "Quote text", "author": "Author"},
        "background": "#0F8A8A"
      },
      "animation": "fadeIn|slideUp|typewriter|countUp|barGrow|scaleIn"
    }
  ]
}

Create 8-10 scenes. Make the narration script compelling and professional. Use the brand colors #0F8A8A (teal) and #6B5CE7 (purple).`,
      messages: [{ role: 'user', content: prompt }],
    }),
  });

  if (!aiRes.ok) {
    console.error('AI API error:', aiRes.status, await aiRes.text());
    return;
  }

  const aiData = await aiRes.json();
  let text = '';
  if (aiData.content) {
    for (const block of aiData.content) {
      if (block.type === 'text') text += block.text;
    }
  }

  const jsonMatch = text.match(/\{[\s\S]*\}/);
  if (!jsonMatch) {
    console.error('No JSON in response:', text.substring(0, 500));
    return;
  }

  const composition = JSON.parse(jsonMatch[0]);
  console.log('=== VIDEO GENERATED ===');
  console.log('Title:', composition.title);
  console.log('Duration:', composition.totalDuration, 'sec');
  console.log('Scenes:', composition.scenes?.length);
  composition.scenes?.forEach((s: any, i: number) => {
    console.log(`  ${i + 1}. [${s.type}] ${(s.content?.heading || s.content?.text || s.content?.quote?.text || '').substring(0, 70)}`);
  });
  console.log('\nNarration preview:');
  console.log(composition.narrationScript?.substring(0, 500));

  // Save to Supabase as a public video project
  const sb = createClient(SB_URL, SERVICE_KEY);
  const { data, error } = await sb.from('boss_projects').insert({
    name: composition.title || 'Cintrico & Cendien Services',
    type: 'video',
    data: { composition },
    is_public: true,
  }).select().single();

  if (error) {
    console.log('\nSave error:', error.message);
    // Save as JSON file instead
    const fs = await import('fs');
    fs.writeFileSync('scripts/cintrico-video-output.json', JSON.stringify(composition, null, 2));
    console.log('Saved to scripts/cintrico-video-output.json');
  } else {
    console.log('\nSaved to Supabase! ID:', data?.id);
    console.log('View at: boss.ceo/video (My Videos tab)');
  }
}

generateVideo().catch(e => console.error('Fatal:', e.message));
