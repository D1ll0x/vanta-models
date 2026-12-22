// Shared runtime for "draw" models: mood() turns a state into the eased numbers S that draw(ctx, S) reads.
// Same contract as Backdrop's vanta-models.js: ctx centered at 0,0, model ~200 units; S = { t, listen, think,
// talk, work, amp, roll, c:[r,g,b], mem:{} }.
const { abs, sin, exp } = Math;
export function mood() {
  const S = { t: 0, listen: 0, think: 0, talk: 0, work: 0, amp: 0, roll: 0, c: [255, 255, 255], mem: {} };
  return (dt, state, level) => {
    S.t += dt;
    const k = 1 - exp(-dt / 0.22), go = (n, on) => { S[n] += ((on ? 1 : 0) - S[n]) * k; };
    go('listen', state === 'listening'); go('talk', state === 'talking'); go('think', state === 'thinking' || state === 'working');
    const want = state === 'talking' ? level ?? 0.5 * abs(sin(S.t * 5)) + 0.4 * abs(sin(S.t * 8.3)) : state === 'listening' ? 0.12 + 0.12 * sin(S.t * 6) : 0;
    S.amp += (want - S.amp) * (1 - exp(-dt / 0.07));
    return S;
  };
}
