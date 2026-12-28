/* The only door to the server. It knows how to sign in, how to call a function of the database and how to say what went wrong; nothing else in the app talks to the network.
   The library is fetched when somebody really needs it: a visitor who only looks at the night never downloads it. */
window.Cloud = (() => {
  const { url, key } = CONFIG.supabase, SESSION = 'marcvali12.auth';
  const configured = () => /^https?:\/\//.test(url) && !!key && !/^YOUR_/.test(key);
  /* only a hint for the first moment of a visit; whether a session is real is decided by the server */
  const remembered = () => { try { return !!localStorage.getItem(SESSION); } catch { return false; } };

  /* kind: net (no answer), session (sign in again), denied (no access), busy (too many tries), code (wrong or old), bad (the server does not accept this) */
  class Failure extends Error { constructor(kind, detail = '') { super(kind + (detail && ': ' + detail)); this.kind = kind; } }

  let ready = null, left = () => {};
  function client() {
    return ready ||= new Promise((done, fail) => {
      if (!configured()) { fail(new Failure('setup')); return; }
      const script = document.createElement('script');
      script.src = 'js/vendor/supabase.js'; script.dataset.later = '1';
      script.onload = () => {
        const made = supabase.createClient(url, key, { auth: { storageKey: SESSION, persistSession: true, autoRefreshToken: true, detectSessionInUrl: false } });
        made.auth.onAuthStateChange(event => { if (event === 'SIGNED_OUT') setTimeout(() => left()); });   // also when it happened in another tab
        done(made);
      };
      script.onerror = () => { script.remove(); fail(new Failure('net')); };
      document.head.append(script);
    }).catch(error => { ready = null; throw error; });
  }

  function explain(error, status) {
    if (error instanceof Failure) return error;
    const code = String(error?.code || ''), http = status || error?.status || 0;
    if (error?.name === 'AbortError' || error?.name === 'AuthRetryableFetchError' || !http && !code || http >= 500) return new Failure('net', error?.message);
    if (/^(refresh_token|session_|bad_jwt|user_not_found)/.test(code) || /^PGRST30/.test(code) || http === 401 || error?.name === 'AuthSessionMissingError') return new Failure('session', code);
    if (code === '42501') return new Failure('denied');
    if (code === 'otp_expired' || code === 'invalid_credentials') return new Failure('code');
    if (http === 429 || /rate_limit/.test(code)) return new Failure('busy');
    if (/email_address_invalid|validation_failed/.test(code)) return new Failure('email');
    return new Failure('bad', code + ' ' + (error?.message || ''));
  }
  const limited = (work, ms = 15000) => { let timer; return Promise.race([work, new Promise((_, fail) => { timer = setTimeout(() => fail(new Failure('net', 'no answer')), ms); })]).finally(() => clearTimeout(timer)); };

  /* a function of the database */
  async function rpc(name, args = {}, ms = 15000) {
    const stop = new AbortController(), timer = setTimeout(() => stop.abort(), ms);
    try {
      const { data, error, status } = await limited((await client()).rpc(name, args).abortSignal(stop.signal), ms + 500);
      if (error) throw explain(error, status);
      return data;
    } catch (error) { throw explain(error); } finally { clearTimeout(timer); }
  }
  const auth = async work => { try { const { data, error } = await limited(work((await client()).auth), 25000); if (error) throw error; return data; } catch (error) { throw explain(error); } };

  return {
    configured, remembered, rpc, Failure,
    /* the person of this session, or null; a session that has run out is renewed on the way */
    who: async () => { if (!remembered()) return null; const { session } = await auth(a => a.getSession()); return session ? { id: session.user.id, email: session.user.email } : null; },
    sendCode: email => auth(a => a.signInWithOtp({ email, options: { shouldCreateUser: true, data: { language: document.documentElement.lang } } })),
    verify: async (email, token) => { const { user } = await auth(a => a.verifyOtp({ email, token, type: 'email' })); return { id: user.id, email: user.email }; },
    /* on this device; the other phones of the same person stay signed in */
    async signOut() { try { await auth(a => a.signOut({ scope: 'local' })); } catch { /* without internet the session is thrown away here all the same */ } try { localStorage.removeItem(SESSION); } catch { /* nothing to remove */ } },
    onLeft(then) { left = then; }
  };
})();
