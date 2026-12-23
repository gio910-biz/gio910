// Vercel Serverless Function — /api/github (RCOS v8.5.2 Full-Access Ready, CommonJS)
// Modes:
// - Authenticated Full Access (when process.env.GITHUB_TOKEN / GH_TOKEN is set):
//     GET  -> verified repo metadata + optional full telemetry (?detail=1)
//     POST -> RBAC-guarded write actions (create_issue, dispatch_workflow, create_comment)
//             requiring X-Master-Key (GIO910_MASTER_KEY / RCOS_CRON_SECRET) or Pemilik/Manajemen session
// - Public Read-Only Fallback (when no token is configured):
//     GET  -> verified public repo metadata (zero credentials)
//     POST -> rejected cleanly (503 token not configured)

const DEFAULT_OWNER = process.env.GITHUB_OWNER || 'Slam691410';
const DEFAULT_REPO = process.env.GITHUB_REPO || 'gio910';
const ALLOWED_OWNERS = new Set([DEFAULT_OWNER]);
const ALLOWED_REPOS = new Set(['gio910', 'Kantor-AI', 'eko-gio-910-gerai', 'Resto', 'g', 'gio-910-gerai-io.in']);
const ALLOWED_ORIGINS = new Set([
  '',
  'https://www.',
  'https://gio910-jv38.vercel.app',
  'https://gio910.vercel.app',
  'https://gio910gerai.vercel.app',
  'https://gio910-biz.vercel.app',
  'https://gio910.biz.id',
  'https://slam691410.github.io',
]);

function setHeaders(req, res) {
  const origin = (req.headers && req.headers.origin) || '';
  if (origin && ALLOWED_ORIGINS.has(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
  }
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-GIO910-GitHub-Gateway', 'v2.0-full-access-ready');
}

function ghHeaders(token) {
  const h = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'gio910-connector-v2',
  };
  if (token) h.Authorization = `Bearer ${token}`;
  return h;
}

async function verifyWriteAccess(req) {
  const headers = req.headers || {};
  const masterKey = String(headers['x-master-key'] || '').trim();
  const expectedKeys = [process.env.GIO910_MASTER_KEY, process.env.RCOS_CRON_SECRET].filter(Boolean);
  if (masterKey && expectedKeys.includes(masterKey)) {
    return { authorized: true, actor: 'master-key' };
  }

  const authHdr = String(headers.authorization || '');
  const sessToken = String(
    headers['x-session-token'] ||
    headers['x-gio-session'] ||
    (authHdr.startsWith('Bearer ') ? authHdr.slice(7) : '')
  ).trim();

  if (sessToken) {
    const sbUrl = process.env.KAI_SUPABASE_URL || 'https://bhgaryezfehvfrhzlgaa.supabase.co';
    try {
      const r = await fetch(`${sbUrl}/functions/v1/gio910-auth/me`, {
        headers: { 'X-Session-Token': sessToken },
      });
      if (r.ok) {
        const me = await r.json();
        const role = String(me && me.user && me.user.role || '').toLowerCase();
        if (me && me.authenticated && ['pemilik', 'owner', 'admin', 'manajemen'].includes(role)) {
          return { authorized: true, actor: `${me.user.email} (${me.user.role})` };
        }
      }
    } catch { /* deny on error */ }
  }
  return { authorized: false, actor: null };
}

module.exports = async function handler(req, res) {
  setHeaders(req, res);

  if (req.method === 'OPTIONS') {
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Master-Key, X-Session-Token, X-Gio-Session');
    return res.status(204).json({ ok: true });
  }

  const token = String(process.env.GITHUB_TOKEN || process.env.GH_TOKEN || '').trim();
  const hasToken = Boolean(token);
  const mode = hasToken ? 'authenticated-full-access' : 'public-read-only';

  const query = req.query || {};
  const rawBody = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
  const owner = String(query.owner || rawBody.owner || DEFAULT_OWNER).trim();
  const repo = String(query.repo || rawBody.repo || DEFAULT_REPO).trim();
  const expectedFullName = `${owner}/${repo}`;

  if (!ALLOWED_OWNERS.has(owner) || !ALLOWED_REPOS.has(repo)) {
    return res.status(400).json({ ok: false, error: 'Repository tidak termasuk dalam allowlist Holding GIO910.' });
  }

  if (req.method === 'GET') {
    try {
      const upstream = await fetch(`https://api.github.com/repos/${owner}/${repo}`, {
        headers: ghHeaders(token),
      });
      if (!upstream.ok) {
        return res.status(502).json({
          ok: false,
          mode,
          upstreamStatus: upstream.status,
          error: `GitHub API returned HTTP ${upstream.status}`,
        });
      }
      const data = await upstream.json();
      if (!data || data.full_name !== expectedFullName) {
        return res.status(502).json({
          ok: false,
          mode,
          error: 'Repository mismatch from GitHub upstream response.',
        });
      }

      const payload = {
        ok: true,
        connector: 'github',
        mode,
        writeReady: hasToken,
        repository: data.full_name,
        defaultBranch: data.default_branch || 'main',
        private: Boolean(data.private),
        openIssues: data.open_issues_count ?? 0,
        pushedAt: data.pushed_at || null,
        htmlUrl: data.html_url || `https://github.com/${expectedFullName}`,
        checkedAt: new Date().toISOString(),
      };

      if (String(query.detail || '') === '1') {
        const [commitsRes, pullsRes, runsRes] = await Promise.all([
          fetch(`https://api.github.com/repos/${owner}/${repo}/commits?per_page=5`, { headers: ghHeaders(token) }).then((r) => (r.ok ? r.json() : [])).catch(() => []),
          fetch(`https://api.github.com/repos/${owner}/${repo}/pulls?state=open&per_page=10`, { headers: ghHeaders(token) }).then((r) => (r.ok ? r.json() : [])).catch(() => []),
          fetch(`https://api.github.com/repos/${owner}/${repo}/actions/runs?per_page=5`, { headers: ghHeaders(token) }).then((r) => (r.ok ? r.json() : {})).catch(() => ({})),
        ]);
        payload.recentCommits = Array.isArray(commitsRes)
          ? commitsRes.map((c) => ({ sha: String(c.sha || '').slice(0, 7), message: String(c.commit?.message || '').split('\n')[0], date: c.commit?.author?.date || '' }))
          : [];
        payload.openPulls = Array.isArray(pullsRes)
          ? pullsRes.map((p) => ({ number: p.number, title: p.title, head: p.head?.ref, base: p.base?.ref, url: p.html_url }))
          : [];
        payload.workflowRuns = Array.isArray(runsRes && runsRes.workflow_runs)
          ? runsRes.workflow_runs.map((w) => ({ id: w.id, name: w.name, status: w.status, conclusion: w.conclusion, branch: w.head_branch }))
          : [];
      }

      return res.status(200).json(payload);
    } catch (err) {
      return res.status(502).json({
        ok: false,
        mode,
        error: err && err.message ? err.message : 'Upstream GitHub unreachable',
      });
    }
  }

  if (req.method === 'POST') {
    if (!hasToken) {
      res.setHeader('Allow', 'GET');
      return res.status(405).json({
        ok: false,
        mode,
        error: 'Mode public-read-only aktif. Pasang GITHUB_TOKEN di Vercel Env untuk mengaktifkan aksi tulis GitHub.',
      });
    }

    const auth = await verifyWriteAccess(req);
    if (!auth.authorized) {
      return res.status(403).json({
        ok: false,
        mode,
        error: 'Akses tulis GitHub memerlukan X-Master-Key valid atau sesi aktif Pemilik/Manajemen.',
      });
    }

    const action = String(rawBody.action || '').trim().toLowerCase();
    try {
      if (action === 'create_issue') {
        const title = String(rawBody.title || '').trim();
        if (!title) return res.status(400).json({ ok: false, error: 'Field title wajib diisi.' });
        const up = await fetch(`https://api.github.com/repos/${owner}/${repo}/issues`, {
          method: 'POST',
          headers: { ...ghHeaders(token), 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title,
            body: `${String(rawBody.body || '').trim()}\n\n---\n_Created via GIO910 RCOS GitHub Gateway by ${auth.actor}_`,
            labels: Array.isArray(rawBody.labels) ? rawBody.labels.slice(0, 8) : [],
          }),
        });
        const out = await up.json().catch(() => null);
        return res.status(up.ok ? 201 : up.status).json({ ok: up.ok, action, actor: auth.actor, result: out });
      }

      if (action === 'dispatch_workflow') {
        const workflowId = String(rawBody.workflow_id || 'verify-builds.yml').trim();
        const ref = String(rawBody.ref || 'main').trim();
        const up = await fetch(`https://api.github.com/repos/${owner}/${repo}/actions/workflows/${encodeURIComponent(workflowId)}/dispatches`, {
          method: 'POST',
          headers: { ...ghHeaders(token), 'Content-Type': 'application/json' },
          body: JSON.stringify({ ref, inputs: rawBody.inputs && typeof rawBody.inputs === 'object' ? rawBody.inputs : {} }),
        });
        return res.status(up.ok ? 202 : up.status).json({ ok: up.ok, action, workflowId, ref, actor: auth.actor });
      }

      if (action === 'create_comment') {
        const issueNumber = Number(rawBody.issue_number || 0);
        const comment = String(rawBody.body || '').trim();
        if (!issueNumber || !comment) return res.status(400).json({ ok: false, error: 'issue_number dan body wajib diisi.' });
        const up = await fetch(`https://api.github.com/repos/${owner}/${repo}/issues/${issueNumber}/comments`, {
          method: 'POST',
          headers: { ...ghHeaders(token), 'Content-Type': 'application/json' },
          body: JSON.stringify({ body: `${comment}\n\n— _GIO910 RCOS (${auth.actor})_` }),
        });
        const out = await up.json().catch(() => null);
        return res.status(up.ok ? 201 : up.status).json({ ok: up.ok, action, actor: auth.actor, result: out });
      }

      return res.status(400).json({ ok: false, error: `Action tidak dikenal: ${action}` });
    } catch (err) {
      return res.status(502).json({ ok: false, action, error: err && err.message ? err.message : 'GitHub write failed' });
    }
  }

  res.setHeader('Allow', hasToken ? 'GET, POST' : 'GET');
  return res.status(405).json({ ok: false, error: 'Method not allowed' });
};
