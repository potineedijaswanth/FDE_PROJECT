// Production build (GitHub Pages). There is no dev proxy there, so the app calls the APIs directly.
// The PlayClay APIs allow any origin. The AI server keeps the OpenAI key, so it cannot run on
// GitHub Pages: start backend/ai_server.py on the same computer as the browser to get AI summaries.
export const environment = {
  loginUrl: 'https://api.devfocal.net/dev/baton/auth/playclay/login/v1',
  leadsUrl: 'https://ycf2a8ddeg.execute-api.ap-south-1.amazonaws.com/dev/playclay/leads',
  activityUrl: 'https://ycf2a8ddeg.execute-api.ap-south-1.amazonaws.com/dev/playclay/activity',
  aiUrl: 'http://127.0.0.1:4310/api/analysis/ai',
};
