// Production build (GitHub Pages). There is no dev proxy there, so the app calls the APIs directly.
// The PlayClay APIs allow any origin. The AI server keeps the OpenAI key, so it runs on Render
// (free plan: the first request after it has been idle can take up to a minute).
export const environment = {
  loginUrl: 'https://api.devfocal.net/dev/baton/auth/playclay/login/v1',
  leadsUrl: 'https://ycf2a8ddeg.execute-api.ap-south-1.amazonaws.com/dev/playclay/leads',
  activityUrl: 'https://ycf2a8ddeg.execute-api.ap-south-1.amazonaws.com/dev/playclay/activity',
  aiUrl: 'https://fde-project-yb75.onrender.com/api/analysis/ai',
};
