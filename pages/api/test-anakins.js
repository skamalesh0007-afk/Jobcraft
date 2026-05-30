export default async function handler(req, res) {
  const testUrl = 'https://www.naukri.com/job-listings-java-developer-with-react-js-exp-tekskills-chennai-7-to-12-years-290526919377';

  // Step 1: Submit
  const submitRes = await fetch('https://api.anakin.io/v1/url-scraper', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-API-Key': process.env.ANAKIN_API_KEY,
    },
    body: JSON.stringify({ url: testUrl, useBrowser: true, country: 'in' }),
  });

  const submitData = await submitRes.json();
  const jobId = submitData.jobId || submitData.id;

  if (!jobId) return res.json({ step: 'submit_failed', submitData });

  // Step 2: Poll once after 3s
  await new Promise(r => setTimeout(r, 3000));
  const pollRes = await fetch(`https://api.anakin.io/v1/url-scraper/${jobId}`, {
    headers: { 'X-API-Key': process.env.ANAKIN_API_KEY },
  });
  const pollData = await pollRes.json();

  return res.json({
    step: 'poll_result',
    jobId,
    status: pollData.status,
    markdownLength: (pollData.markdown || '').length,
    markdownPreview: (pollData.markdown || '').slice(0, 400),
    error: pollData.error || null,
  });
}
