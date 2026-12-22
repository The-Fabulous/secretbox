/* Shared hours format with SecretBox Menus. */

  const startDefault = '07:00', endDefault = '00:00';
  const defaultHours = startDefault + '–' + endDefault;
  const isTime = value => typeof value === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
  const defaultDay = () => ({ mode: 'hours', start: startDefault, end: endDefault });
  function parseDaily(value) {
    if (typeof value !== 'string') return null;
    const pair = value.trim().split(/\s*[–-]\s*/);
    return pair.length === 2 && pair.every(isTime) && pair[0] !== pair[1]
      ? { mode: 'hours', start: pair[0], end: pair[1] } : null;
  }
  function key(network, branch) {
    return 'secretbox:demo-network:v1:' + encodeURIComponent(network) + ':' + encodeURIComponent(branch);
  }
  function stored(branch) {
    if (branch?.network_id) return branch.schedule || null; if (!branch?.id || !branch?.shop) return null;
    try { return JSON.parse(globalThis.localStorage.getItem(key(branch.shop.trim().toLowerCase(), branch.id))); }
    catch { return null; }
  }
  function normalizedDay(value, fallback) {
    if (value?.mode === 'off' || value?.mode === 'all') return { mode: value.mode };
    if (value?.mode === 'hours' && isTime(value.start) && isTime(value.end) && value.start !== value.end) {
      return { mode: 'hours', start: value.start, end: value.end };
    }
    return { ...fallback };
  }
  function display(branch, language = 'en', general = '') {
    const labels = {
      ru: ['по умолчанию', 'выходной', 'круглосуточно', 'локальное демо'],
      kk: ['әдепкі', 'демалыс', 'тәулік бойы', 'жергілікті демо'],
      en: ['default', 'closed', '24 hours', 'local demo'],
    }[language === 'kz' ? 'kk' : language] || ['default', 'closed', '24 hours', 'local demo'];
    const [fallback, off, all, demo] = labels;
    const manual = typeof branch?.hours === 'string' && branch.hours.trim();
    const setting=stored(branch);
    if(setting?.status==='inactive')return ({ru:'Не в строю',kk:'Жұмыс істемейді',en:'Out of service'})[language==='kz'?'kk':language]||'Out of service';
    const local=setting?.days;
    if (!Array.isArray(local) || !local.some(d => d && d.mode !== 'unknown')) {
      return manual || (!branch && general) || defaultHours + ' (' + fallback + ')';
    }
    const week = Array.from({length:7}, (_, i) => {
      const d = normalizedDay(local[i], parseDaily(manual) || defaultDay());
      return d.mode === 'off' ? off : d.mode === 'all' ? all : d.start + '–' + d.end;
    });
    const fmt = new Intl.DateTimeFormat(language === 'kz' ? 'kk' : language, {weekday:'short', timeZone:'UTC'});
    const weekday = i => fmt.format(new Date(Date.UTC(2026, 0, 5 + i)));
    const blocks = [];
    for (let i = 0; i < week.length;) {
      let j = i;
      while (j+1 < week.length && week[j+1] === week[i]) j++;
      blocks.push((i === 0 && j === 6 ? '' : weekday(i) + (i === j ? '' : '–' + weekday(j)) + ' ') + week[i]);
      i = j + 1;
    }
    return blocks.join(' · ') + (branch?.schedule ? '' : ' (' + demo + ')');
  }

export { defaultHours, parseDaily, display };
