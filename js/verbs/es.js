// Spanish verbs: the rules first, then the verbs that leave them.
import { set, zip, cap, join, tidy } from './common.js';

const IE = set('abnegar adestrar aliquebrar perniquebrar beldar decentar dentar desdentar endentar derrenegar desarrendar desasentar desaterrar desencerrar desherbar herbar melar desmelar enmelar despedrar despernar desventar dezmar encubertar enhestar enlenzar herventar jimenzar reaventar recentar reherrar resegar resquebrar retentar sarmentar sementar sobresembrar sorregar trasfregar trasverter transcender contramanifestar acertar alentar apretar arrendar asentar atravesar calentar cegar cerrar comenzar concertar confesar desalentar desconcertar desenterrar despertar desterrar desplegar empezar encerrar enmendar enterrar fregar gobernar helar incensar manifestar merendar negar nevar pensar plegar quebrar recalentar recomendar regar remendar renegar repensar replegar reventar segar sembrar sentar serrar subarrendar temblar tentar tropezar denegar desmembrar emparentar ensangrentar errar deshelar soterrar '
  + 'ascender atender defender descender desatender encender entender extender perder tender trascender verter heder sobreentender malentender contender distender desentender condescender hender reverter '
  + 'acrecentar apacentar aserrar aventar cerner cimentar desacertar desapretar desasosegar desempedrar desgobernar desherrar desinvernar desosegar empedrar encomendar entrecerrar entesar escarmentar estregar hacendar herrar mentar recomenzar refregar remembrar requebrar restregar resembrar retemblar salpimentar sobrecalentar sobrentender sosegar subentender subtender superentender trasegar reapretar cernir concernir discernir hendir');
const UE = set('abuñolar clocar aclocar enclocar acollar afollar alongar amover apercollar arrevolver azolar atorcer destorcer estorcer descocer consonar discordar desacordar descordar encordar desencordar desamoblar desengrosar desmoler desolar desoldar asoldar destrocar desvolver dolar empajolar encovar desencovar enrodar entortar entrevolver ensolver improbar mancornar percollar premostrar recolar redescontar rehollar rencontrar resolgar retronar revolar sobresolar socolar solver tonar trascolar trasoñar acordar acostar almorzar apostar aprobar avergonzar colar colgar comprobar concordar consolar contar costar degollar demostrar desaprobar descolgar descontar desconsolar despoblar encontrar esforzar forzar mostrar poblar probar recordar reforzar renovar repoblar reprobar rodar rogar soldar soltar sonar soñar tostar trocar tronar volar volcar jugar desosar engrosar recontar revolcar resonar retostar desahorrar acornar recostar sobrevolar disonar asonar demorder '
  + 'cocer conmover doler llover moler morder mover oler promover remover resolver soler torcer volver devolver envolver revolver disolver absolver retorcer desenvolver demoler condoler desoler recocer escocer '
  + 'amolar atronar circunvolar degollar denostar descollar descornar desollar emporcar ensoñar follar holgar hollar moblar amoblar premorder reencontrar regoldar remoler remorder resollar solar subsolar trastrocar trasvolar demostrar');
const IEI = set('desadvertir desconsentir reherir rehervir advertir arrepentir consentir convertir desmentir digerir divertir herir hervir inferir interferir invertir mentir preferir referir requerir sentir sugerir transferir asentir conferir diferir disentir adherir presentir pervertir subvertir controvertir ingerir malherir proferir injerir zaherir resentir deferir revertir reconvertir inserir trasferir');
const I = set('astreñir costreñir circunceñir receñir deservir envestir sobrevestir reseguir recolegir competir concebir conseguir corregir derretir desmedir despedir elegir embestir gemir impedir investir medir pedir perseguir proseguir regir rendir reñir repetir seguir servir vestir teñir ceñir constreñir expedir colegir henchir desvestir revestir reelegir subseguir estreñir travestir desteñir comedir reexpedir preconcebir heñir desceñir reteñir remedir preelegir acomedir rehenchir');
// i and u that carry the stress: envío, actúo, prohíbo
const ACC = set('triar ahilar ahuchar traillar atraillar desatraillar amohinar arriar desataviar desaviar desliar desraizar enhastiar enlejiar enriar entrecriar espurriar gloriar jipiar pipiar teleguiar vigiar zurriar cuchichiar parahusar raspahilar sainar desainar aliar ampliar ansiar ataviar autografiar averiar biografiar chirriar confiar contrariar criar desafiar desconfiar descarriar desvariar desviar enfriar enviar escalofriar espiar esquiar expiar extasiar extraviar fiar fotografiar fotocopiar_ guiar gloriar_ hastiar inventariar liar malcriar mecanografiar piar porfiar reenviar resfriar rociar telegrafiar vaciar variar recriar cariar radiografiar arriar_ paliar_ ciar estriar expatriar_ historiar_ repatriar_ taquigrafiar vidriar_ '
  + 'aislar aullar maullar prohibir cohibir rehusar ahumar aunar reunir rehilar desahumar sahumar ahijar prohijar enraizar europeizar arcaizar hebraizar judaizar aupar embaucar_ baular desahijar ahincar ahitar rehundir airar desairar aviar amnistiar cuantiar adiar vigiar_ descafeinar embaular desembaular sobrehilar ahusar expatriar repatriar litografiar');
const NOACC = set('adecuar evacuar licuar colicuar anticuar');

const w = s => s.split(' ');
// whole verbs with forms of their own; `go` = I-form (the subjunctive follows it), `fu` = future stem, `pr` = strong past stem
const X = {
  ser: { pres: w('soy eres es somos sois son'), impf: w('era eras era éramos erais eran'), pret: w('fui fuiste fue fuimos fuisteis fueron'), subj: w('sea seas sea seamos seáis sean'), imp: 'sé' },
  ir: { pres: w('voy vas va vamos vais van'), impf: w('iba ibas iba íbamos ibais iban'), pret: w('fui fuiste fue fuimos fuisteis fueron'), subj: w('vaya vayas vaya vayamos vayáis vayan'), imp: 've', ger: 'yendo' },
  estar: { pres: w('estoy estás está estamos estáis están'), pr: 'estuv', subj: w('esté estés esté estemos estéis estén') },
  haber: { pres: w('he has ha hemos habéis han'), pr: 'hub', subj: w('haya hayas haya hayamos hayáis hayan'), fu: 'habr' },
  dar: { pres: w('doy das da damos dais dan'), pret: w('di diste dio dimos disteis dieron'), subj: w('dé des dé demos deis den') },
  ver: { pres: w('veo ves ve vemos veis ven'), pret: w('vi viste vio vimos visteis vieron'), impf: w('veía veías veía veíamos veíais veían'), subj: w('vea veas vea veamos veáis vean'), part: 'visto' },
  saber: { go: 'sé', subj: w('sepa sepas sepa sepamos sepáis sepan'), pr: 'sup', fu: 'sabr' },
  caber: { go: 'quepo', pr: 'cup', fu: 'cabr' },
  hacer: { go: 'hago', pr: 'hic', fu: 'har', imp: 'haz', part: 'hecho' },
  facer: { go: 'fago', pr: 'fic', fu: 'far', imp: 'faz', part: 'fecho' },
  poner: { go: 'pongo', pr: 'pus', fu: 'pondr', imp: 'pon', part: 'puesto' },
  tener: { go: 'tengo', pr: 'tuv', fu: 'tendr', imp: 'ten', ch: 'ie' },
  venir: { go: 'vengo', pr: 'vin', fu: 'vendr', imp: 'ven', ch: 'ie', ger: 'viniendo' },
  decir: { go: 'digo', pr: 'dij', fu: 'dir', imp: 'di', ch: 'i', part: 'dicho', ger: 'diciendo' },
  querer: { ch: 'ie', pr: 'quis', fu: 'querr' },
  poder: { ch: 'ue', pr: 'pud', fu: 'podr', ger: 'pudiendo' },
  salir: { go: 'salgo', fu: 'saldr', imp: 'sal' },
  valer: { go: 'valgo', fu: 'valdr' },
  traer: { go: 'traigo', pr: 'traj' }, caer: { go: 'caigo' }, asir: { go: 'asgo' }, desasir: { go: 'desasgo' }, raer: { go: 'raigo' }, desabrir: { part: 'desabrido' },
  oír: { pres: w('oigo oyes oye oímos oís oyen'), pret: w('oí oíste oyó oímos oísteis oyeron'), subj: w('oiga oigas oiga oigamos oigáis oigan'), ger: 'oyendo', part: 'oído', fu: 'oir' },
  andar: { pr: 'anduv' }, oler: { pres: w('huelo hueles huele olemos oléis huelen'), subj: w('huela huelas huela olamos oláis huelan') },
  errar: { pres: w('yerro yerras yerra erramos erráis yerran'), subj: w('yerre yerres yerre erremos erréis yerren') },
  dormir: { ch: 'ue', u: 1 }, morir: { ch: 'ue', u: 1, part: 'muerto' }, adquirir: { ch: 'ie', from: 'i' }, inquirir: { ch: 'ie', from: 'i' }, jugar: { ch: 'ue', from: 'u' },
  erguir: { pres: w('yergo yergues yergue erguimos erguís yerguen'), subj: w('yerga yergas yerga yergamos yergáis yergan'), ch: 'i' }, pudrir: { part: 'podrido' },
  argüir: { pres: w('arguyo arguyes arguye argüimos argüís arguyen'), subj: w('arguya arguyas arguya arguyamos arguyáis arguyan'), pret: w('argüí argüiste arguyó argüimos argüisteis arguyeron'), ger: 'arguyendo' },
  delinquir: { go: 'delinco' }, yacer: { go: 'yazco' }, roer: { go: 'roo' }, placer: { go: 'plazco' },
};
const PART = { abrir: 'abierto', cubrir: 'cubierto', escribir: 'escrito', romper: 'roto', volver: 'vuelto', solver: 'suelto', imprimir: 'impreso', proveer: 'provisto', scribir: 'scrito' };

const PRON = ['me', 'te', 'se', 'nos', 'os', 'se'];
const plain = s => s.normalize('NFD').replace(/\u0301/g, '').normalize('NFC');
const ONE = /^[^aeiouáéíóúü]*(?:[gq]u)?(?:i[áéó]|u[áéí])(?:i?s)?$/;             // guio, crie, liais, hui: one syllable in writing, so no accent

/** reír, sonreír, freír: all verbs in -eír follow the same line. */
function eir(inf) {
  const p = inf.slice(0, -3), one = !/[aeiou]/.test(p), f = l => w(l).map(x => p + x);
  return { pres: f('ío íes íe eímos eís íen'), pret: f(`eí eíste ${one ? 'io' : 'ió'} eímos eísteis ieron`), subj: f(`ía ías ía iamos ${one ? 'iais' : 'iáis'} ían`), ger: p + 'iendo', part: /fr$/.test(p) ? p.slice(0, -2) + 'frito' : p + 'eído', fu: p + 'eir' };
}
/** Which irregular verb this one is built on: contener → con + tener. */
function base(inf) {
  if (X[inf]) return ['', inf];
  for (const b of ['hacer', 'facer', 'poner', 'tener', 'venir', 'decir', 'traer', 'caer', 'salir', 'valer', 'querer', 'oír']) if (inf.endsWith(b)) return [inf.slice(0, -b.length), b];
  if (/^(pre|entre|re|ante|tras)ver$/.test(inf)) return [inf.slice(0, -3), 'ver'];
  if (inf === 'desandar') return ['des', 'andar'];
  return null;
}
// keeps the sound of the stem's last consonant before the new ending
function glue(stem, end, cl) {
  const soft = /^[eéií]/.test(end);
  if (cl === 'a' && soft) stem = stem.replace(/gu$/, 'gü').replace(/c$/, 'qu').replace(/([^gq]|^)g$/, '$1gu').replace(/z$/, 'c');
  if (cl !== 'a' && !soft) stem = /[^aeious]c$/.test(stem) || /^(re|es|des)?(mec|cuec|coc)$/.test(stem) ? stem.replace(/c$/, 'z') : stem.replace(/([aeiou])s?c$/, '$1zc').replace(/g$/, 'j').replace(/gu$/, 'g').replace(/qu$/, 'c');
  return stem + end;
}
const E = {
  a: { pres: w('o as a amos áis an'), impf: w('aba abas aba ábamos abais aban'), pret: w('é aste ó amos asteis aron'), subj: w('e es e emos éis en') },
  e: { pres: w('o es e emos éis en'), impf: w('ía ías ía íamos íais ían'), pret: w('í iste ió imos isteis ieron'), subj: w('a as a amos áis an') },
  i: { pres: w('o es e imos ís en'), impf: w('ía ías ía íamos íais ían'), pret: w('í iste ió imos isteis ieron'), subj: w('a as a amos áis an') },
};
const FUT = w('é ás á emos éis án'), CON = w('ía ías ía íamos íais ían'), STRONG = w('e iste o imos isteis ieron');

function simple(inf) {
  const m = inf.match(/^(.*?)([aeií])r$/); if (!m) return null;
  const cl = m[2] === 'í' ? 'i' : m[2], stem = m[1], e = E[cl], b = base(inf), x = b ? X[b[1]] : /eír$/.test(inf) ? eir(inf) : {}, p = b ? b[0] : '';
  let ch = x.ch || (IE.has(inf) ? 'ie' : UE.has(inf) ? 'ue' : IEI.has(inf) ? 'ie' : I.has(inf) ? 'i' : '');
  const from = x.from || (ch === 'ue' ? 'o' : 'e');
  const swap = (s, to) => { const k = s.lastIndexOf(from); return k < 0 ? s : s.slice(0, k) + (to === 'ue' && s[k - 1] === 'g' ? 'üe' : k === 0 && to === 'ie' ? 'ye' : k === 0 && to === 'ue' ? 'hue' : to) + s.slice(k + 1); };
  const strong = ch ? swap(stem, ch) : stem;                                  // stressed stem
  const weak = cl === 'i' && (IEI.has(inf) || I.has(inf) || x.u || inf === 'erguir' || ['venir', 'decir'].includes(b?.[1])) ? swap(stem, x.u ? 'u' : 'i') : stem;       // sintió, durmió
  const acc = ACC.has(inf) || /grafiar$/.test(inf) || /[^gc]uar$/.test(inf) && !NOACC.has(inf);
  const mark = s => { const k = s.search(/[iu][^aeiou]*$/); return k < 0 ? s : s.slice(0, k) + (s[k] === 'i' ? 'í' : 'ú') + s.slice(k + 1); };
  const st = acc ? mark(strong) : strong, uir = /[^gq]uir$/.test(inf) || /^uir$/.test(inf), T = {};
  const own = (k, arr) => arr.map(f => p + f);
  // present
  if (x.pres) T.pres = own('pres', x.pres);
  else T.pres = e.pres.map((en, i) => i === 3 || i === 4 ? stem + (cl === 'i' && /[aeo]$/.test(stem) && en === 'imos' ? 'ímos' : en) : uir ? stem + 'y' + en : glue(st, en, cl));
  if (x.go) T.pres[0] = p + x.go;
  if (b?.[1] === 'ver' && p) T.pres = w('eo és é emos éis én').map(f => p + 'v' + f);
  if (inf === 'rehuir') T.pres = w('rehúyo rehúyes rehúye rehuimos rehuís rehúyen');
  // subjunctive
  if (x.subj) T.subj = own('subj', x.subj);
  else if (x.go && x.go.endsWith('o')) T.subj = e.subj.map(en => p + x.go.slice(0, -1) + en);
  else T.subj = e.subj.map((en, i) => uir ? stem + 'y' + en : i === 3 || i === 4 ? glue(weak, en, cl) : glue(st, en, cl));
  if (inf === 'rehuir') T.subj = w('rehúya rehúyas rehúya rehuyamos rehuyáis rehúyan');
  // imperfect, past, future
  T.impf = x.impf ? own('impf', x.impf) : e.impf.map(en => stem + en);
  if (x.pret) { T.pret = own('pret', x.pret); if (p && b[1] === 'ver') { T.pret[0] = p + 'ví'; T.pret[2] = p + 'vió'; } }        // preví, previó
  else if (x.pr || /ducir$/.test(inf)) {
    const s = x.pr ? p + x.pr : inf.replace(/cir$/, 'j');
    T.pret = STRONG.map((en, i) => (i === 2 && /hic$|fic$/.test(s) ? s.replace(/c$/, 'z') : s) + (/j$/.test(s) && i === 5 ? 'eron' : en));
    if (/^re$/.test(p) && b[1] === 'hacer') { T.pret[0] = 'rehíce'; T.pret[2] = 'rehízo'; }
  } else T.pret = e.pret.map((en, i) => {
    if (cl === 'a') return glue(stem, en, cl);
    const third = i === 2 || i === 5, hiatus = /[aeo]$/.test(stem);
    if (uir) return stem + (third ? en.replace('i', 'y') : en);
    if (hiatus) return stem + (third ? en.replace('i', 'y') : en.replace(/^i/, 'í'));
    if (/(ñ|ll)$/.test(stem) && third) return weak + en.slice(1);
    return (third ? weak : stem) + en;
  });
  T.fut = FUT.map(en => (x.fu ? p + x.fu : plain(inf) === inf ? inf : plain(inf)) + en);
  T.cond = CON.map(en => (x.fu ? p + x.fu : plain(inf)) + en);
  if (/^(ben|mal|pre)decir$/.test(inf)) { T.fut = FUT.map(en => inf + en); T.cond = CON.map(en => inf + en); }
  // past subjunctive comes from the "they" form of the past
  const s3 = T.pret[5].replace(/ron$/, ''), nos = s3.slice(0, -1) + (s3.endsWith('a') ? 'á' : 'é');
  T.subi = ['ra', 'ras', 'ra', 'ramos', 'rais', 'ran'].map((en, i) => (i === 3 ? nos : s3) + en);
  T.subse = ['se', 'ses', 'se', 'semos', 'seis', 'sen'].map((en, i) => (i === 3 ? nos : s3) + en);
  for (const k of ['pres', 'pret', 'subj']) T[k] = T[k].map(f => ONE.test(f) ? plain(f) : f);
  // participle and gerund
  const pk = Object.keys(PART).find(k => inf.endsWith(k) && !(k === 'romper' && inf === 'corromper') && !(k === 'solver' && !/(re|di|ab)solver$/.test(inf)));
  T.part = x.part ? p + x.part : pk ? inf.slice(0, -pk.length) + PART[pk] : b?.[1] === 'ver' ? p + 'visto' : stem + (cl === 'a' ? 'ado' : /[aeo]$/.test(stem) ? 'ído' : 'ido');
  if (['bendecir', 'maldecir'].includes(inf)) T.part = stem + 'ido';
  T.ger = x.ger ? p + x.ger : cl === 'a' ? stem + 'ando' : /[aeo]$/.test(stem) || uir ? stem + 'yendo' : /(ñ|ll)$/.test(stem) ? weak + 'endo' : weak + 'iendo';
  // commands: tú, usted, nosotros, vosotros, ustedes
  let tu = x.imp ? p + x.imp : T.pres[2];
  if (p && x.imp && b[1] === 'decir') tu = T.pres[2];
  else if (p && x.imp && /[aeiou]n$/.test(tu)) tu = tu.replace(/([aeo])n$/, (_, v) => ({ a: 'á', e: 'é', o: 'ó' })[v] + 'n');
  T.imp = [tu, T.subj[2], T.subj[3], inf.replace(/r$/, 'd'), T.subj[5]];
  T.irr = !!(b || x.pres || ch || acc || x.go || pk || /[aeo]$/.test(stem) || uir || /([aeou]cer|[aeou]cir)$/.test(inf));
  T.why = b || x.pres ? 'own' : ch ? { ie: 'e-ie', ue: 'o-ue', i: 'e-i' }[ch] : uir ? 'y' : /[aeou]c[ei]r$/.test(inf) ? 'zc' : acc ? 'accent' : /(car|gar|zar|guar|ger|gir|guir|cer|cir)$/.test(inf) ? 'spelling' : pk ? 'participle' : '';
  return T;
}

// levanta + te → levántate: the stress stays where it was
export function attach(form, pron) {
  if (pron === 'nos' && /mos$/.test(form)) form = form.slice(0, -1);
  if (pron === 'os' && /d$/.test(form) && form !== 'id') { form = form.slice(0, -1); if (/i$/.test(form)) form = form.slice(0, -1) + 'í'; return form + pron; }
  if (/[áéíóú][ns]?$/.test(form) && pron.length < 4) return plain(form) + pron;
  if (/[áéíóú]/.test(form)) return form + pron;
  const syl = [...form.matchAll(/(?:[iu](?=[aeo]))?[aeo](?:[iuy](?![aeiou]))?|[iu]+/g)].filter(m => !(/^[u]/.test(m[0]) && /[gq]$/.test(form.slice(0, m.index)) && /^u[ei]?$/.test(m[0]) && m[0].length === 1 && /[ei]/.test(form[m.index + 1] || '')));
  if (syl.length < 2 && !(syl.length === 1 && pron.length > 3)) return form + pron;
  const n = /[aeiouns]$/.test(form) ? syl[syl.length - 2] : syl[syl.length - 1]; if (/[^aeiouns]$/.test(form)) return form + pron;
  const k = n.index + n[0].search(/[aeo]/) + (/[aeo]/.test(n[0]) ? 0 : n[0].length);
  return form.slice(0, k) + ({ a: 'á', e: 'é', i: 'í', o: 'ó', u: 'ú' })[form[k]] + form.slice(k + 1) + pron;
}

const cache = {};
/** All simple and compound tenses of one verb. */
export function conj(text) {
  const inf = norm(text); if (!inf) return null;
  if (cache[inf]) return cache[inf];
  const refl = /[aeií]rse$/.test(inf), b = refl ? inf.slice(0, -2) : inf, s = simple(b); if (!s) return null;
  const r = a => refl ? zip(PRON, a) : a, hab = simple('haber'), est = simple('estar'), go = simple('ir');
  const comp = t => r(hab[t].map(h => `${h} ${s.part}`));
  const T = {
    pres: r(s.pres), prog: refl ? est.pres.map((f, i) => `${PRON[i]} ${f} ${s.ger}`) : est.pres.map(f => `${f} ${s.ger}`),
    perf: comp('pres'), pret: r(s.pret), impf: r(s.impf), late: est.pres.map((f, i) => `${refl ? PRON[i] + ' ' : ''}${hab.pres[i]} estado ${s.ger}`), pprog: r(est.impf.map(f => `${f} ${s.ger}`)), plup: comp('impf'),
    near: go.pres.map((f, i) => `${f} a ${refl ? b + PRON[i] : b}`), fut: r(s.fut), futp: comp('fut'), cond: r(s.cond), condp: comp('cond'),
    subj: r(s.subj), subp: comp('subj'), subi: r(s.subi), subpp: r(hab.subi.map(h => `${h} ${s.part}`)),
    imp: inf === 'irse' ? w('vete váyase vámonos idos váyanse') : refl ? [attach(s.imp[0], 'te'), attach(s.imp[1], 'se'), attach(s.imp[2], 'nos'), attach(s.imp[3], 'os'), attach(s.imp[4], 'se')] : s.imp,
    impn: refl ? [`no te ${s.subj[1]}`, `no se ${s.subj[2]}`, `no nos ${s.subj[3]}`, `no os ${s.subj[4]}`, `no se ${s.subj[5]}`] : [1, 2, 3, 4, 5].map(i => `no ${s.subj[i]}`),
  };
  const ger = refl ? attach(s.ger, 'se') : s.ger;
  return cache[inf] = { inf, base: b, refl, t: T, parts: [inf, ger, s.part], raw: s, irr: s.irr, why: s.why };
}
/** Accepts "Comer", "to eat" is handled by the search; returns null when this cannot be an infinitive. */
export function norm(text) {
  const s = text.trim().toLowerCase().replace(/\s+/g, ' ');
  return /^[a-záéíóúüñ]+[aeií]r(se)?$/.test(s) && s.length > 2 || s === 'ir' || s === 'irse' ? s : null;
}

export const rows = ['1s', '2s', '3m', '1p', '2p', '3p'];
export const labels = ['yo', 'tú', 'él / ella / usted', 'nosotros', 'vosotros', 'ellos / ustedes'];
export const impRows = ['2s', '2f', '1p', '2p', '3p'], impLabels = ['tú', 'usted', 'nosotros', 'vosotros', 'ustedes'];
// id, name, what it says (slot, see say), group, first level
export const tenses = [
  ['pres', 'Presente', 'pres', 'ind', 'A1'], ['prog', 'Estar + gerundio', 'cont', 'ind', 'A2'], ['perf', 'Pretérito perfecto', 'perf', 'ind', 'A2'], ['pret', 'Pretérito indefinido', 'past', 'ind', 'A2'],
  ['impf', 'Pretérito imperfecto', 'impf', 'ind', 'A2'], ['late', 'He estado + gerundio', 'late', 'ind', 'B1'], ['pprog', 'Estaba + gerundio', 'pcont', 'ind', 'B1'], ['plup', 'Pluscuamperfecto', 'plup', 'ind', 'B1'], ['near', 'Ir a + infinitivo', 'near', 'ind', 'A1'], ['fut', 'Futuro', 'fut', 'ind', 'B1'],
  ['futp', 'Futuro perfecto', 'futp', 'ind', 'B2'], ['cond', 'Condicional', 'cond', 'cond', 'B1'], ['condp', 'Condicional perfecto', 'condp', 'cond', 'B2'],
  ['subj', 'Subjuntivo presente', 'subj', 'subj', 'B1'], ['subp', 'Subjuntivo perfecto', 'subp', 'subj', 'B2'], ['subi', 'Subjuntivo imperfecto', 'subl', 'subj', 'B2'], ['subpp', 'Subjuntivo pluscuamperfecto', 'subpp', 'subj', 'C1'],
  ['imp', 'Imperativo', 'imp', 'imp', 'A2'], ['impn', 'Imperativo negativo', 'imp', 'imp', 'B1'], ['pass', 'Pasiva', 'pass', 'pass', 'B2'],
];

const SUB = { '3m': 'él', '3f': 'ella', '2u': 'usted' }, DAT = { '1s': 'me', '2s': 'te', '2u': 'le', '3m': 'le', '3f': 'le', '1p': 'nos', '2p': 'os', '3p': 'les' };
export const passive = ['presente', 'pasado', 'futuro'];
/** "me gusta": the thing is the subject, the person stands in front */
export const mine = (v, c, id, who) => `${DAT[who]} ${c.t[id][2]}`;
const IDX = { '1s': 0, '2s': 1, '2f': 1, '2u': 2, '3m': 2, '3f': 2, '1p': 3, '2p': 4, '3p': 5 };
/** One sentence. v = {v: verb, c: rest of the sentence, dat: "me gusta" verb, it: weather verb}; mode a = yes, n = no, q = question. */
export function say(v, slot, who, mode = 'a', own = '') {
  const c = conj(v.v); if (!c) return '';
  const i = v.it || who === '3n' ? 2 : IDX[who], neg = mode === 'n', q = mode === 'q', obj = v.c || '';
  const col = { story: 'pret', late: 'late', pres: 'pres', cont: 'prog', past: 'pret', impf: 'impf', pcont: 'pprog', perf: 'perf', plup: 'plup', fut: 'fut', near: 'near', futp: 'futp', cond: 'cond', condp: 'condp' };
  const wrap = s => tidy(q ? `¿${cap(s)}?` : `${cap(s)}.`);
  const dat = ['me', 'te', 'le', 'nos', 'os', 'les'][i];
  const S = v.su || (v.it || v.dat ? '' : SUB[who] || '');
  const f = t => v.dat ? `${dat} ${c.t[t][2]}` : v.le ? `${v.le} ${c.t[t][i]}` : c.t[t][i];
  // the -ndo form, with the pronoun hanging on it: levantándome, gustándome
  const P1 = () => { const g = c.parts[1], w = v.dat ? dat : v.le ? v.le : c.refl ? ['me', 'te', 'se', 'nos', 'os', 'se'][i] : ''; return !w ? g : /(se|me)$/.test(g) && c.refl ? g.slice(0, -2) + w : g.replace(/([ai]|ie|e)ndo$/, x => x.replace(/([ae])(?=ndo)/, y => ({ a: 'á', e: 'é' })[y])) + w; };
  const core = (t, extra = '') => join(S, neg ? 'no' : '', f(t), extra, obj);
  const st = v.st, me = who === '1s' || who === '1p' ? 'les' : 'me';
  if (st && own === 'loose' && ['late', 'plupc', 'futc'].includes(slot)) { const x = core({ late: 'pres', plupc: 'impf', futc: 'fut' }[slot]), at = { late: 'últimamente', plupc: 'antes de que sonara el teléfono', futc: 'mañana a esta hora' }[slot]; return wrap(q ? join(x, at) : at + (slot === 'plupc' ? ', ' : ' ') + x); }
  if (st && own !== 'loose' && (['late', 'plupc', 'futc', 'ever'].includes(slot) || /^(prog|pprog|late)$/.test(own))) return '';
  if (slot === 'cont') return wrap(st ? join(core('pres'), 'ahora') : join(core('prog'), 'ahora mismo'));
  if (slot === 'ever') return wrap(neg ? join(S, 'nunca', f('perf'), obj) : join(core('perf'), q ? 'alguna vez' : 'antes'));
  if (slot === 'plupc') return wrap(q ? join(S, conj('estar').t.plup[i], P1(), obj, 'antes de que sonara el teléfono') : 'antes de que sonara el teléfono, ' + join(S, neg ? 'no' : '', conj('estar').t.plup[i], P1(), obj));
  if (slot === 'futc') { const x = join(S, neg ? 'no' : '', conj('estar').t.fut[i], P1(), obj); return wrap(q ? join(x, 'mañana a esta hora') : join('mañana a esta hora', x)); }
  if (col[slot]) {
    const t = col[slot], time = { past: 'ayer', fut: 'mañana', story: 'aquel día', impf: 'antes', late: 'últimamente', cond: 'en ese caso', condp: 'en ese caso' }[slot] || '';
    if (slot === 'perf' || slot === 'plup') return wrap(join(S, neg ? 'todavía no' : 'ya', f(t), obj));
    if (slot === 'futp') return wrap(join('para entonces', S, neg ? 'todavía no' : 'ya', f(t), obj));
    if (slot === 'pcont') return wrap(join(core(st ? 'impf' : t), 'cuando sonó el teléfono'));
    return wrap(q ? join(core(t), time) : join(time, core(t)));
  }
  if (slot === 'subj') return wrap(join('es importante que', S, neg ? 'no' : '', f('subj'), obj));
  if (slot === 'subp') return wrap(join('es bueno que', S, neg ? 'no' : '', f('subp'), obj));
  if (slot === 'subi') return wrap(join('sería bueno que', S, neg ? 'no' : '', f('subi'), obj));
  if (slot === 'subpp') return wrap(join('habría sido mejor que', S, neg ? 'no' : '', f('subpp'), obj));
  if (slot === 'rep') return wrap(join('dicen que', S, neg ? 'no' : '', f('pres'), obj));
  if (slot === 'subl') return wrap(join('era importante que', S, neg ? 'no' : '', f('subi'), obj));
  if (slot === 'when') return wrap(join(q ? me + ' avisas cuando' : me === 'me' ? 'avísame cuando' : 'avísales cuando', S, neg ? 'no' : '', f('subj'), obj));
  if (slot === 'pinf') return wrap(join('es mejor que', S, neg ? 'no' : '', f('subj'), obj));
  if (slot === 'imp') { if (v.dat || v.it || v.su) return '';
    const k = { '2s': 0, '2f': 1, '2u': 1, '1p': 2, '2p': 3, '3p': 4 }[who] ?? 0;
    if (q) return tidy(`¿${['Puedes', 'Puede', 'Podemos', 'Podéis', 'Pueden'][k]} ${c.refl ? c.base + ['te', 'se', 'nos', 'os', 'se'][k] : c.base + (v.le || '')} ${obj}, por favor?`);
    return tidy(`¡${cap(join(neg ? (v.le ? c.t.impn[k].replace(/^no /, `no ${v.le} `) : c.t.impn[k]) : v.le ? attach(c.t.imp[k], v.le) : c.t.imp[k], obj))}!`);
  }
  if (/^pass/.test(slot)) {
    if (!v.p) return '';
    const fem = v.p.includes('f'), n = v.p.includes('p') ? 5 : 2, s = simple('ser'), part = c.raw.part.replace(/o$/, fem ? 'a' : 'o') + (n > 2 ? 's' : '');
    const f = { pass: s.pres, passp: s.pret, passf: s.fut }[slot][n]; return own === 'form' ? join(f, part) : wrap(join(v.s || obj, neg ? 'no' : '', f, part, v.fx, { passp: 'ayer', passf: 'mañana' }[slot]));
  }
  return '';
}
