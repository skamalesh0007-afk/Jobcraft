export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const { jobUrl, candidateName, candidateSkills, yearsExp } = req.body;
  if (!jobUrl) return res.status(400).json({ error: 'Job URL is required' });
  const ANAKIN_KEY = process.env.ANAKIN_API_KEY;

  try {
    // STEP 1: Submit scrape job
    const submitRes = await fetch('https://api.anakin.io/v1/url-scraper', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-API-Key': ANAKIN_KEY },
      body: JSON.stringify({ url: jobUrl, useBrowser: true, country: 'in' }),
    });
    const submitData = await submitRes.json();
    if (!submitRes.ok) return res.status(500).json({ error: `Anakin error: ${submitData?.message || submitData?.error}` });
    const jobId = submitData.jobId || submitData.id || submitData._id;
    if (!jobId) return res.status(500).json({ error: 'No job ID from Anakin: ' + JSON.stringify(submitData).slice(0,150) });

    // STEP 2: Poll for result
    let rawText = '';
    let jobTitle = '';
    let company = '';
    for (let i = 0; i < 20; i++) {
      await new Promise(r => setTimeout(r, 2000));
      const pollRes = await fetch(`https://api.anakin.io/v1/url-scraper/${jobId}`, {
        headers: { 'X-API-Key': ANAKIN_KEY },
      });
      const pollData = await pollRes.json();
      if (pollData.status === 'completed') {
        rawText = pollData.markdown || pollData.cleanedHtml || pollData.text || pollData.html || '';
        jobTitle = pollData.metadata?.title || pollData.title || '';
        company  = pollData.metadata?.og_site_name || pollData.metadata?.siteName || '';
        break;
      }
      if (pollData.status === 'failed') return res.status(500).json({ error: 'Scraping failed: ' + (pollData.error || 'Unknown') });
    }
    if (!rawText || rawText.length < 50) return res.status(400).json({ error: 'Could not extract content. Try a different job URL.' });

    // STEP 3: Clean scraped text — remove URLs, image markdown, symbols
    const jobText = rawText
      .replace(/!\[.*?\]\(https?:\/\/[^\)]+\)/g, '')
      .replace(/\[([^\]]*)\]\(https?:\/\/[^\)]+\)/g, '$1')
      .replace(/https?:\/\/\S+/g, '')
      .replace(/\*\*/g, '')
      .replace(/#{1,6} /g, '')
      .replace(/\n{3,}/g, '\n\n')
      .replace(/Logo\]/g, '')
      .trim();

    // STEP 4: Generate all content
    const parsed = generateJobContent(jobText, jobTitle, company, candidateName, candidateSkills, yearsExp);
    return res.status(200).json({ success: true, jobUrl, ...parsed });

  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: err.message || 'Internal server error' });
  }
}

function generateJobContent(jobText, rawTitle, rawCompany, name, skills, exp) {
  const text = jobText.toLowerCase();

  // Extract job title
  const titleMatch = jobText.match(/([A-Z][a-zA-Z\s]+(?:Developer|Engineer|Manager|Analyst|Designer|Architect|Lead|Consultant|Specialist|Executive|Officer)[^\n]{0,40})/);
  const jobTitle = (rawTitle || (titleMatch ? titleMatch[1].trim() : 'Software Professional')).replace(/[|–\-].*$/, '').trim().slice(0, 80);

  // Extract company
  const compMatch = jobText.match(/(?:company|organisation|employer)[:\s]+([^\n]{3,50})/i)
    || jobText.match(/at\s+([A-Z][a-zA-Z\s&]+(?:Pvt|Ltd|Inc|Corp|Technologies|Solutions|Systems|Services)[^\n]{0,20})/i);
  const company = (rawCompany || (compMatch ? compMatch[1].trim() : 'the company')).replace(/https?:.*/, '').trim().slice(0, 60);

  // Extract responsibilities (clean section)
  const respSection = jobText.match(/(?:responsibilities|duties|what you.ll do)[:\s]+([\s\S]{80,400})/i);
  const respSnippet = respSection
    ? respSection[1].replace(/\n/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 160)
    : jobText.replace(/\n/g, ' ').trim().slice(100, 260);

  const candidateName = name || 'I';
  const candidateSkills = skills || 'relevant technical skills';
  const yearsOfExp = exp || 'several';

  // ── Cover Letter (clean, no URLs) ──────────────────────────────────────
  const coverLetter =
`Dear Hiring Manager,

I am writing to express my strong interest in the ${jobTitle} position at ${company}. With ${yearsOfExp} years of hands-on experience and expertise in ${candidateSkills}, I am confident that my background aligns perfectly with your requirements and that I can make an immediate contribution to your team.

Throughout my career, I have developed deep expertise in the areas most relevant to this role — ${respSnippet.slice(0, 140).trim()}. I thrive in collaborative, results-driven environments and have consistently delivered high-quality outcomes on complex projects.

I am genuinely excited about the opportunity to join ${company} and contribute to your mission. I would welcome the chance to discuss how my experience in ${candidateSkills} can help your team achieve its goals. Thank you for your time and consideration — I look forward to hearing from you.

Warm regards,
${candidateName}`;

  // ── Smart interview questions based on tech stack ──────────────────────
  const isJava    = text.includes('java');
  const isReact   = text.includes('react');
  const isPython  = text.includes('python');
  const isSQL     = text.includes('sql') || text.includes('database');
  const isCloud   = text.includes('aws') || text.includes('azure') || text.includes('cloud');
  const isSenior  = text.includes('senior') || text.includes('lead') || parseInt(exp) >= 5;
  const isSpring  = text.includes('spring');

  const q1 = isJava
    ? { question: 'Explain the difference between abstract classes and interfaces in Java.', answer: 'Abstract classes can have state and concrete methods; interfaces define pure contracts. Use abstract classes for shared base behavior, interfaces for multiple type inheritance. In Java 8+, interfaces support default methods.' }
    : isReact
    ? { question: 'How do you manage state in large React applications?', answer: 'Use local useState for UI-only state, Context API for medium-scale sharing, and Redux/Zustand for complex global state. Always co-locate state as close to where it is needed as possible to avoid unnecessary re-renders.' }
    : isPython
    ? { question: 'What is the difference between a list and a generator in Python?', answer: 'Lists store all items in memory at once. Generators are lazy — they yield one item at a time, making them memory-efficient for large datasets. Always prefer generators for large streams of data.' }
    : { question: 'How do you ensure code quality in your projects?', answer: 'Through code reviews, unit and integration tests, linters, SOLID principles, and CI/CD pipelines that enforce quality gates automatically before merging.' };

  const q2 = isSpring
    ? { question: 'How does dependency injection work in Spring Boot?', answer: 'Spring Boot uses IoC (Inversion of Control). You annotate classes with @Component, @Service, @Repository and inject them using @Autowired or constructor injection. Constructor injection is preferred for testability and immutability.' }
    : isSQL
    ? { question: 'How do you optimize a slow SQL query?', answer: 'Check execution plans to find bottlenecks. Add indexes on frequently queried columns. Avoid SELECT *, reduce unnecessary JOINs, use query caching, and consider denormalization for read-heavy workloads.' }
    : { question: 'Describe your approach to debugging a production issue.', answer: 'Reproduce the issue, check logs and monitoring dashboards, isolate the root cause systematically, apply a fix, test thoroughly, deploy with a rollback plan, and write a post-mortem for critical issues.' };

  const q3 = isCloud
    ? { question: 'What cloud services have you used and how?', answer: 'Describe specific services — e.g., AWS EC2 for compute, S3 for storage, Lambda for serverless. Focus on real problems you solved: scaling, cost optimization, or reliability improvements.' }
    : { question: 'How do you handle version control and team collaboration on code?', answer: 'Use Git with feature branches, pull requests for code review, protected main/master branch, and semantic versioning. Commit messages should be descriptive. Use CI/CD to automate testing on every PR.' };

  const q4 = isSenior
    ? { question: 'How do you handle disagreements within your team on technical decisions?', answer: 'Listen to all perspectives first, focus on data and project goals rather than opinions, facilitate open discussion, and find consensus. Document the decision and rationale clearly. If unresolved, escalate with a clear recommendation.' }
    : { question: 'Tell me about a time you learned a new technology quickly.', answer: 'Give a specific example — what you needed to learn, your approach (official docs, building a small project, community resources), timeline, and how you applied it successfully in production.' };

  const interviewQuestions = [
    { question: `Tell me about yourself and why you want this ${jobTitle} role.`, answer: `Start with your current role, highlight ${yearsOfExp} years of experience in ${candidateSkills}, mention 2 key achievements, then connect your goals to ${company}. Keep it under 2 minutes.` },
    q1,
    { question: 'Describe the most complex project you have worked on.', answer: 'Use STAR: Situation (context), Task (your responsibility), Action (what you specifically did), Result (measurable outcome). Emphasize your individual contribution and technical challenges you overcame.' },
    q2,
    { question: 'How do you prioritize tasks when you have multiple deadlines?', answer: 'Assess urgency vs importance. Communicate early with stakeholders if timelines are at risk. Break large tasks into milestones, use project tools to track, and focus on high-impact items first.' },
    q3,
    q4,
    { question: `Where do you see yourself in 3 years? How does ${company} fit into that?`, answer: `Show you have researched ${company}. Express genuine interest in growing within the company. Mention skills you want to develop that align with this role. Be ambitious but realistic.` },
  ];

  // ── Key Skills from job text ────────────────────────────────────────────
  const allSkills = ['Java','React','Python','Node.js','SQL','AWS','Azure','Docker',
    'Kubernetes','Spring Boot','TypeScript','JavaScript','REST APIs','Microservices',
    'Git','Agile','MongoDB','PostgreSQL','Redis','CI/CD','Linux','GraphQL'];
  const detectedSkills = allSkills.filter(s => text.includes(s.toLowerCase()));
  const keySkills = skills
    ? skills.split(/[,\n]/).map(s => s.trim()).filter(Boolean).slice(0, 5)
    : detectedSkills.length >= 3
    ? detectedSkills.slice(0, 5)
    : ['Problem Solving', 'Team Collaboration', 'Technical Proficiency', 'Communication', 'Adaptability'];

  // ── Culture Fit ─────────────────────────────────────────────────────────
  const isStartup   = text.includes('startup') || text.includes('fast-paced') || text.includes('agile');
  const isCorporate = text.includes('enterprise') || text.includes('global') || text.includes('multinational');
  const cultureFit = isStartup
    ? `${company} has a fast-paced, entrepreneurial culture that values ownership and quick iteration. Expect a collaborative environment where your ideas directly impact the product. Showing initiative and comfort with ambiguity will be key.`
    : isCorporate
    ? `${company} follows a structured, process-driven culture typical of established enterprises. There is emphasis on quality, compliance, and cross-team collaboration at scale. Reliability and clear communication are highly valued here.`
    : `${company} values skilled professionals who can collaborate effectively and deliver results. The job description emphasizes both technical depth and teamwork. A balance of strong technical skills and clear communication will make you stand out.`;

  // ── Salary Range ────────────────────────────────────────────────────────
  const salaryMatch = jobText.match(/(?:\d+)\s*(?:–|-|to)\s*(?:\d+)\s*(?:lpa|lakhs?|l\.p\.a|per annum)/i)
    || jobText.match(/₹\s*[\d,]+\s*(?:–|-)\s*[\d,]+/i);
  const salaryRange = salaryMatch
    ? salaryMatch[0].trim()
    : parseInt(exp) >= 7 ? '₹18–30 LPA (estimated for senior role)'
    : parseInt(exp) >= 3 ? '₹8–18 LPA (estimated for mid-level role)'
    : '₹3–8 LPA (estimated for fresher/junior role)';

  return { jobTitle, company, coverLetter, interviewQuestions, keySkills, cultureFit, salaryRange };
}
