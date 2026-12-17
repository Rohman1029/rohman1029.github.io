// Small client for the Romansya Content Scheduler backend.
(function () {
  const KEY = 'rcs_session';
  const api = {
    get session() { return localStorage.getItem(KEY); },
    set session(v) { v ? localStorage.setItem(KEY, v) : localStorage.removeItem(KEY); },

    async call(path, { method = 'GET', body, headers = {}, raw = false } = {}) {
      const h = { ...headers };
      if (api.session) h.Authorization = 'Bearer ' + api.session;
      if (body !== undefined && !raw) h['Content-Type'] = 'application/json';
      const r = await fetch(window.RCS_API + path, {
        method,
        headers: h,
        body: body === undefined ? undefined : raw ? body : JSON.stringify(body),
      });
      const renewed = r.headers.get('X-Session');
      if (renewed) api.session = renewed;
      const data = await r.json().catch(() => ({}));
      if (!r.ok) {
        if (r.status === 401) api.session = null;
        const err = new Error(data.error || 'Request failed (' + r.status + ')');
        err.status = r.status;
        err.detail = data.detail;
        throw err;
      }
      return data;
    },

    async login() {
      const cfg = await api.call('/api/config');
      const state = crypto.getRandomValues(new Uint32Array(4)).join('-');
      sessionStorage.setItem('rcs_state', state);
      const q = new URLSearchParams({
        client_key: cfg.client_key,
        scope: cfg.scopes,
        response_type: 'code',
        redirect_uri: cfg.redirect_uri,
        state,
      });
      location.href = 'https://www.tiktok.com/v2/auth/authorize/?' + q;
    },

    logout() { api.session = null; },
  };
  window.RCS = api;
})();
