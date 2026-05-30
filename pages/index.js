import Head from 'next/head';
import { useState } from 'react';

function Logo() {
  return (
    <svg width="34" height="34" viewBox="0 0 34 34" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect width="34" height="34" rx="8" fill="#f5c842"/>
      <path d="M11 24L17 10L23 24" stroke="#0a0a0f" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
      <path d="M13.5 20H20.5" stroke="#0a0a0f" strokeWidth="2.2" strokeLinecap="round"/>
    </svg>
  );
}

function CopyButton({ text }) {
  const [copied, setCopied] = useState(false);
  const copy = () => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  return (
    <button className={`copy-btn ${copied ? 'copied' : ''}`} onClick={copy}>
      {copied ? '✓ Copied!' : '⎘ Copy Cover Letter'}
    </button>
  );
}

function LoadingView({ step }) {
  const steps = [
    { id: 1, label: 'Connecting to Anakin Wire' },
    { id: 2, label: 'Scraping job page content' },
    { id: 3, label: 'Extracting requirements & details' },
    { id: 4, label: 'Generating personalized content' },
  ];
  return (
    <div className="loading-section">
      <div className="loading-ring" />
      <div className="loading-title">Analyzing your opportunity...</div>
      <div className="loading-steps">
        {steps.map(s => (
          <div key={s.id} className={`loading-step ${step === s.id ? 'active' : step > s.id ? 'done' : ''}`}>
            {step > s.id
              ? <span className="step-dot" />
              : step === s.id
              ? <span className="spinner-sm" />
              : <span className="step-dot" style={{opacity:0.3}} />}
            {s.label}
          </div>
        ))}
      </div>
      <p style={{ fontSize: 12, color: 'var(--text2)', opacity: 0.5 }}>
        Using Anakin Wire to read the job page...
      </p>
    </div>
  );
}

function Results({ data, onReset }) {
  return (
    <div className="results-section">
      {/* Header */}
      <div className="results-header">
        <div>
          <div className="results-job-badge">✦ Analysis Complete</div>
          <div className="results-job-title">{data.jobTitle}</div>
          {data.company && <div className="results-company">at {data.company}</div>}
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          {data.salaryRange && data.salaryRange !== 'Not specified' && (
            <div className="salary-pill">💰 {data.salaryRange}</div>
          )}
          <button className="btn-reset" onClick={onReset}>← New Analysis</button>
        </div>
      </div>

      <div className="results-grid">
        {/* Left column */}
        <div>
          {/* Cover Letter */}
          <div className="rcard">
            <div className="rcard-label">✦ Cover Letter</div>
            <div className="cover-text">{data.coverLetter}</div>
            <CopyButton text={data.coverLetter} />
          </div>

          {/* Interview Questions */}
          <div className="rcard">
            <div className="rcard-label">✦ Interview Prep — 8 Questions</div>
            {(data.interviewQuestions || []).map((q, i) => (
              <div className="q-item" key={i}>
                <div className="q-num">Question {i + 1}</div>
                <div className="q-question">{q.question}</div>
                <div className="q-answer">{q.answer}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Right column */}
        <div>
          {/* Key Skills */}
          <div className="rcard">
            <div className="rcard-label">✦ Skills to Highlight</div>
            <div className="skills-grid">
              {(data.keySkills || []).map((s, i) => (
                <span className="skill-chip" key={i}>{s}</span>
              ))}
            </div>
          </div>

          {/* Culture Fit */}
          {data.cultureFit && (
            <div className="rcard">
              <div className="rcard-label">✦ Culture & Fit</div>
              <div className="culture-text">{data.cultureFit}</div>
            </div>
          )}

          {/* Quick Tips */}
          <div className="rcard">
            <div className="rcard-label">✦ Quick Tips</div>
            <div className="tips-list">
              {[
                'Customize the cover letter with your specific projects',
                'Research the company on LinkedIn before the interview',
                'Prepare 2–3 smart questions to ask the interviewer',
                'Match the key skills above to your resume bullet points',
                'Practice your answers to the interview questions aloud',
              ].map((tip, i) => (
                <div className="tip-item" key={i}>
                  <span className="tip-icon">✓</span>
                  <span>{tip}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Powered by */}
          <div className="powered-card">
            <div style={{ fontWeight: 600, marginBottom: 6, color: 'var(--text)' }}>Powered by</div>
            <div>🔗 <a href="https://anakin.io/holocron" target="_blank" rel="noreferrer">Anakin Wire</a> — job page scraping</div>
            <div style={{ marginTop: 4 }}>⚡ Smart AI content generation</div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function Home() {
  const [form, setForm] = useState({ jobUrl: '', candidateName: '', candidateSkills: '', yearsExp: '' });
  const [loading, setLoading] = useState(false);
  const [loadingStep, setLoadingStep] = useState(0);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  const change = e => setForm(f => ({ ...f, [e.target.name]: e.target.value }));

  const submit = async () => {
    if (!form.jobUrl.trim()) return;
    setLoading(true); setError(null); setResult(null); setLoadingStep(1);
    const t1 = setTimeout(() => setLoadingStep(2), 3000);
    const t2 = setTimeout(() => setLoadingStep(3), 12000);
    const t3 = setTimeout(() => setLoadingStep(4), 22000);
    try {
      const res = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      clearTimeout(t1); clearTimeout(t2); clearTimeout(t3);
      if (!res.ok || data.error) setError(data.error || 'Something went wrong. Please try again.');
      else setResult(data);
    } catch {
      clearTimeout(t1); clearTimeout(t2); clearTimeout(t3);
      setError('Network error. Check your connection and try again.');
    } finally { setLoading(false); setLoadingStep(0); }
  };

  const reset = () => { setResult(null); setError(null); setForm({ jobUrl: '', candidateName: '', candidateSkills: '', yearsExp: '' }); };

  return (
    <>
      <Head>
        <title>JobCraft — AI-Powered Job Application Assistant</title>
        <meta name="description" content="Paste any job URL and get a tailored cover letter, interview questions, and career insights instantly." />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>

      {/* Navbar */}
      <nav className="navbar">
        <div className="navbar-inner">
          <a className="logo" href="/">
            <Logo />
            <span className="logo-text">Job<span>Craft</span></span>
          </a>
          <span className="nav-badge">Built with Anakin Wire</span>
        </div>
      </nav>

      {/* Hero + Form */}
      {!result && !loading && (
        <section className="hero">
          <div>
            <div className="hero-eyebrow">AI Career Intelligence</div>
            <h1 className="hero-title">
              Land the job<br />you <em>deserve</em>
            </h1>
            <p className="hero-sub">
              Paste any job listing URL. JobCraft uses Anakin Wire to read the posting,
              then instantly generates a personalized cover letter, interview prep,
              and career insights — in under 30 seconds.
            </p>
            <div className="stats-row">
              <div><div className="stat-num">30s</div><div className="stat-label">average analysis</div></div>
              <div><div className="stat-num">8+</div><div className="stat-label">interview questions</div></div>
              <div><div className="stat-num">100%</div><div className="stat-label">tailored output</div></div>
            </div>
          </div>

          <div className="form-card">
            <div className="form-title">✦ Analyze a Job Posting</div>

            <div className="form-group">
              <label className="form-label">Job URL *</label>
              <input className="form-input" type="url" name="jobUrl" value={form.jobUrl}
                onChange={change} placeholder="https://www.naukri.com/job-listings-..." />
            </div>

            <div className="form-group">
              <label className="form-label">Your Full Name</label>
              <input className="form-input" type="text" name="candidateName" value={form.candidateName}
                onChange={change} placeholder="Kamalesh S" />
            </div>

            <div className="form-group">
              <label className="form-label">Your Key Skills</label>
              <textarea className="form-textarea" name="candidateSkills" value={form.candidateSkills}
                onChange={change} placeholder="Java, React, Spring Boot, SQL..." rows={2} />
            </div>

            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Years of Experience</label>
                <input className="form-input" type="text" name="yearsExp" value={form.yearsExp}
                  onChange={change} placeholder="e.g. 3" />
              </div>
              <div style={{ display: 'flex', alignItems: 'flex-end' }}>
                <div style={{ fontSize: 12, color: 'var(--text2)', opacity: 0.7, paddingBottom: '0.5rem' }}>
                  Works with Naukri,<br />Internshala, company sites
                </div>
              </div>
            </div>

            {error && <div className="error-box">⚠️ {error}</div>}

            <button className="btn-analyze" onClick={submit} disabled={loading || !form.jobUrl.trim()}>
              ✦ Analyze This Job
            </button>
            <div className="form-hint">Uses ~2 Anakin credits per analysis</div>
          </div>
        </section>
      )}

      {loading && <LoadingView step={loadingStep} />}
      {result && !loading && <Results data={result} onReset={reset} />}

      <footer className="footer">
        JobCraft — Built for the <a href="https://anakin.io" target="_blank" rel="noreferrer">Anakin Build-a-Thon 2026</a>
        {' '}· Powered by <a href="https://anakin.io/holocron" target="_blank" rel="noreferrer">Anakin Wire</a>
      </footer>
    </>
  );
}
