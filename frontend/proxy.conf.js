function rewriteCors(proxyRes, req) {
  const origin = req.headers.origin || '*';
  for (const key of Object.keys(proxyRes.headers)) {
    if (key.toLowerCase().startsWith('access-control-')) {
      delete proxyRes.headers[key];
    }
  }
  proxyRes.headers['access-control-allow-origin'] = origin;
  proxyRes.headers['access-control-allow-methods'] = 'GET,POST,OPTIONS';
  proxyRes.headers['access-control-allow-headers'] =
    'Content-Type, Accept, Authorization, X-Requested-With';
  proxyRes.headers['vary'] = 'Origin';
  proxyRes.headers['x-dev-proxy'] = 'lead-analysis';
}

function useQaOrigin(proxyReq) {
  proxyReq.setHeader('origin', 'https://qa.focalcxm.com');
  proxyReq.setHeader('referer', 'https://qa.focalcxm.com/');
}

function route(target, pathRewrite) {
  return {
    target,
    secure: true,
    changeOrigin: true,
    pathRewrite,
    configure(proxy) {
      proxy.on('proxyReq', (proxyReq) => useQaOrigin(proxyReq));
      proxy.on('proxyRes', (proxyRes, req) => rewriteCors(proxyRes, req));
    },
  };
}

module.exports = {
  '/api/analysis': {
    target: 'http://127.0.0.1:4310',
    secure: false,
    changeOrigin: true,
  },
  '/playclay-auth': route('https://api.devfocal.net', {
    '^/playclay-auth': '/dev/baton/auth/playclay/login/v1',
  }),
  '/playclay-leads': route('https://ycf2a8ddeg.execute-api.ap-south-1.amazonaws.com', {
    '^/playclay-leads': '/dev/playclay/leads',
  }),
  '/playclay-activity': route('https://ycf2a8ddeg.execute-api.ap-south-1.amazonaws.com', {
    '^/playclay-activity': '/dev/playclay/activity',
  }),
};
