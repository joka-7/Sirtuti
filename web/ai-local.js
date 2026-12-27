/* Ollama on the same computer: the assistant without sending anything anywhere. The page's Content-Security-Policy
 * allows this one address, so there is none to type in. Models that Ollama itself passes on to its cloud are left
 * out, because choosing the local service has to mean that nothing leaves the computer. */
export const LOCAL_URL = 'http://localhost:11434';

async function call(path, signal, body) {
  const res = await fetch(LOCAL_URL + path, { ...(body ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) } : {}), signal: AbortSignal.any([AbortSignal.timeout(10000), ...(signal ? [signal] : [])]) });
  if (!res.ok) throw new Error(`Ollama error: HTTP ${res.status}`);
  return res.json();
}
/** Whether a model reports an ability. One that reports nothing (an older Ollama) gets the benefit of the doubt. */
export const can = (model, ability) => !Array.isArray(model.capabilities) || model.capabilities.includes(ability);
const remote = (m) => Boolean(m.remote_host) || /[-:]cloud$/.test(m.name);

/** The installed models that can run the assistant (it works through tools), those that also see first. */
export async function localModels(signal) {
  const own = ((await call('/api/tags', signal)).models || []).filter((m) => !remote(m));
  const full = await Promise.all(own.map(async (m) => m.capabilities ? m : { ...await call('/api/show', signal, { model: m.name }).catch(() => ({})), name: m.name }));
  return full.filter((m) => !remote(m) && can(m, 'tools')).sort((a, b) => can(b, 'vision') - can(a, 'vision')).map((m) => m.name);
}
/** Ollama does not check this itself, and a model that cannot see could describe a photo it never saw. */
export async function requireSight(model, signal) {
  if (!can(await call('/api/show', signal, { model }), 'vision')) throw new Error(`${model} cannot read images`);
}
