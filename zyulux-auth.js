// Cognito public client. Keep one copy in each site's static bundle.
(() => {
  const clientId = window.ZYULUX_AUTH_CLIENT_ID;
  if (!/^[a-z0-9]{1,128}$/.test(clientId || '')) return;

  const domain = 'https://zyulux-login.auth.us-west-2.amazoncognito.com';
  const redirect = location.origin + '/';
  const key = 'zyulux-oauth-request';
  const base64url = bytes => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const random = () => base64url(crypto.getRandomValues(new Uint8Array(32)));

  function destination(path) {
    const url = new URL(path || '/', location.origin);
    return url.origin === location.origin ? url : new URL(redirect);
  }
  async function start(signUp = false, remember = true) {
    const state = random(), verifier = random();
    const challenge = base64url(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier)));
    sessionStorage.setItem(key, JSON.stringify({state, verifier, remember, returnTo:location.href, started:Date.now()}));
    const url = new URL(signUp ? '/signup' : '/oauth2/authorize', domain);
    url.search = new URLSearchParams({
      client_id:clientId, response_type:'code', redirect_uri:redirect, scope:'openid email',
      state, code_challenge:challenge, code_challenge_method:'S256'
    });
    location.assign(url.href);
  }
  async function exchange(params) {
    const response = await fetch(domain + '/oauth2/token', {
      method:'POST',
      body:new URLSearchParams({client_id:clientId, ...params}),
      cache:'no-store',
      signal:AbortSignal.timeout(15000)
    });
    if (!response.ok) {
      const failure = new Error('Unable to exchange Cognito token');
      failure.expired = response.status === 400 || response.status === 401;
      throw failure;
    }
    return response.json();
  }
  function callback() {
    const url = new URL(location.href);
    if (url.pathname !== '/' || !['code','error'].some(name => url.searchParams.has(name))) return null;
    const code = url.searchParams.get('code');
    const state = url.searchParams.get('state');
    // Strip OAuth parameters before the site starts any further requests.
    for (const name of ['code','state','error','error_description']) url.searchParams.delete(name);
    history.replaceState(null, '', url.pathname + url.search + url.hash);
    let saved;
    try { saved = JSON.parse(sessionStorage.getItem(key)); sessionStorage.removeItem(key); } catch {}
    const returnTo = destination(saved?.returnTo);
    return {
      returnTo,
      remember:saved?.remember === true,
      async finish() {
        if (!code || !state || state !== saved?.state || Date.now() - saved.started > 15 * 60000) {
          throw new Error('Invalid or expired login request');
        }
        return exchange({grant_type:'authorization_code', code, code_verifier:saved.verifier, redirect_uri:redirect});
      }
    };
  }
  function signOut() {
    const url = new URL('/logout', domain);
    url.search = new URLSearchParams({client_id:clientId, logout_uri:redirect});
    location.assign(url.href);
  }
  window.ZyuluxAuth = {
    start, callback, signOut,
    refresh: refreshToken => exchange({grant_type:'refresh_token', refresh_token:refreshToken})
  };
})();
