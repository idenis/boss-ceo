// Test the video generation API
async function test() {
  const prompt = `Create a 90-second video about Cintrico and Cendien. Cendien is a Dallas-based MBE-certified IT services firm specializing in Managed IT, ERP (Infor, Oracle, PeopleSoft, Workday), Cloud Services, Cybersecurity, and IT Staffing for government and public sector. Cintrico is the AI platform division offering 70 studios, 38 AI agents, managed agent services, and enterprise tools. Show key stats: 25+ years experience, 500+ clients served, 38 AI agents, 70 studios, 77 engines. Include services overview, AI capabilities, and end with a call to action to visit cintrico.com`;

  const res = await fetch('https://boss.ceo/api/video/generate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ prompt, duration: 90 }),
  });

  const data = await res.json();
  console.log('Status:', data.status, '| Mode:', data.mode || 'heuristic');
  console.log('Scenes:', data.composition?.scenes?.length);
  console.log('Title:', data.composition?.title);
  console.log('Duration:', data.composition?.totalDuration, 'sec');
  console.log('\nScenes:');
  data.composition?.scenes?.forEach((s: any, i: number) => {
    console.log(`  ${i + 1}. [${s.type}] ${s.content?.heading || s.content?.text || s.content?.quote?.text || ''}`);
    if (s.content?.stats) console.log(`     Stats: ${s.content.stats.map((st: any) => `${st.label}: ${st.value}`).join(', ')}`);
  });
  console.log('\nNarration:');
  console.log(data.composition?.narrationScript?.substring(0, 500));
  console.log('\nStyle:', JSON.stringify(data.composition?.style));
}

test().catch(e => console.error('Error:', e.message));
