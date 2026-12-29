// Little helpers shared by the verb engines.
export const set = s => new Set(s.split(/\s+/).filter(Boolean));
export const zip = (a, b) => b.map((x, i) => `${a[i]} ${x}`);
export const join = (...p) => p.filter(Boolean).join(' ');
export const cap = s => s ? s.replace(/^([^\p{L}]*)(\p{L})/u, (_, a, b) => a + b.toLocaleUpperCase()) : s;
/** does the learner speak as a woman? Changes "я писал / я писала", "je suis allé / allée". Set once by the app. */
export const me = { f: false };
export const isF = who => who === '3f' || me.f && /^(1s|2s|2f|2u|2t)$/.test(who);
/** "{médico|médica|médicos}" -> the form for the person; seven forms are "my, your, his, her, our, your, their" */
export const agree = (s, who) => !s || !s.includes('{') ? s : s.replace(/\{([^}]*)\}/g, (_, x) => { const a = x.split('|'); if (a.length === 7) return a[{ '1s': 0, '2s': 1, '2u': 1, '2t': 1, '2f': 1, '3m': 2, '3n': 2, '3f': 3, '1p': 4 }[who] ?? (who[0] === '2' ? 5 : 6)]; return a[/^[123].*p$|^.2fp$|^[23]d$|^3[mf]d$/.test(who) ? (a.length > 3 && /^(3fp|2fp|3fd)$/.test(who) ? 3 : 2) : isF(who) ? 1 : 0] ?? a[0]; });
export const tidy = s => s.replace(/\s+/g, ' ').replace(/ ([.,!?])/g, '$1').trim();
