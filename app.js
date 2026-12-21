'use strict';
const el = id => document.getElementById(id);
const isChinese = document.documentElement.lang === 'zh-CN';
const params = new URLSearchParams(location.search);
let activeGroup = params.get('group') || 'all';
let catalog;
el('search').value = params.get('q') || '';
const messages = {"all": ["All groups", "全部小组"], "group": ["Group ", "小组 "], "published": ["published projects", "个已发布项目"], "none": ["No matching projects.", "没有找到匹配的项目。"], "searchHelp": ["Try a project title, group name, or a different keyword. Some groups are still collecting their links.", "请尝试项目名称、小组名称或其他关键词；部分小组的链接还在补充中。"], "clear": ["Clear search and show all groups", "清除搜索，显示全部小组"], "first": ["The next idea belongs here.", "这里，等待你的下一个创意。"], "firstGroup": ["{group} is ready for its first project.", "{group} 的第一个项目，等你来发布。"], "emptyAll": ["No projects have been published for {session} yet. When the teaching team reviews your listing, your work will appear here with links to its source and submission version.", "{session}暂时还没有已发布的项目。展示信息经教师或助教审核后，作品及其源码和提交版本链接会出现在这里。"], "emptyGroup": ["No projects have been published for {session} in this group yet. After instructor or TA review, project listings will appear here.", "这个小组在{session}暂时还没有已发布的项目。展示信息经教师或助教审核后，就会出现在这里。"], "join": ["Be part of the collection", "发布你的作品"], "source": ["Source code", "源代码"], "demo": ["Try the demo", "体验演示"], "version": ["Submitted version", "提交版本"], "unavailable": [" unavailable", "暂不可用"], "gallery": ["Project gallery — {session}", "项目展厅 — {session}"], "sessionDescription": ["Projects by the {session} class · {first}–{last}.", "{session}班的小组项目 · {first}–{last}。"], "team": ["{session} class team on GitHub", "GitHub {session}班团队"], "portfolioEmpty": ["The {session} portfolio directory is open for submissions. Publish your personal website, then send a listing for instructor or TA review.", "{session}个人作品主页正在征集中。发布个人网站后，提交主页信息，由教师或助教审核。"], "portfolio": ["Visit portfolio", "访问个人主页"], "collectionError": ["Collection unavailable", "作品列表暂不可用"], "loadError": ["The collection could not load.", "暂时无法加载作品列表。"], "loadHelp": ["Check your connection and try again. You can also browse the project listings in the website repository on GitHub.", "请检查网络后重试，也可以前往 GitHub 网站仓库查看项目记录。"], "retry": ["Try again", "重试"], "browse": ["Browse listing records", "查看项目记录"], "portfolioError": ["Portfolio listings could not load. Try again using the button above.", "暂时无法加载个人主页列表，请点击上方按钮重试。"]};
function t(key, values = {}) {
  let value = messages[key][isChinese ? 1 : 0];
  for (const [name, replacement] of Object.entries(values)) value = value.replaceAll('{' + name + '}', replacement);
  return value;
}
function sessionLabel() {
  if (!isChinese) return catalog.session.label;
  const match = /^(spring|summer|fall|winter)-(\d{4})$/.exec(catalog.session.id);
  return match ? match[2] + '年' + ({ spring:'春季', summer:'夏季', fall:'秋季', winter:'冬季' })[match[1]] : catalog.session.label;
}
function updateLanguageLinks() {
  for (const anchor of document.querySelectorAll('[data-language]')) {
    const target = new URL(anchor.dataset.language === 'zh' ? 'zh.html' : './', location.href);
    target.search = location.search; target.hash = location.hash; anchor.href = target.href;
  }
}
updateLanguageLinks();


function node(tag, text, className) {
  const item = document.createElement(tag);
  if (text !== undefined) item.textContent = text;
  if (className) item.className = className;
  return item;
}
function link(label, url) {
  const a = node('a', label);
  // Defense in depth: catalog text is always textContent, and URLs are restricted.
  try { const parsed = new URL(url); if (parsed.protocol !== 'https:') throw new Error(); a.href = parsed.href; }
  catch { return node('span', label + t('unavailable')); }
  return a;
}
function empty(title, description, action, href) {
  const box = node('div', undefined, 'empty');
  box.append(node('h3', title));
  const body = node('div');
  body.append(node('p', description));
  const a = node('a', action); a.href = href; body.append(a); box.append(body);
  return box;
}
function directoryRecords() {
  return (catalog.group_directory || []).filter(g => g.session === catalog.session.id).flatMap(g =>
    g.projects.map(p => ({...p, group:g.group, group_name:g.name, session:g.session, directory:true})));
}
function renderShowcase(list, query) {
  const language = isChinese ? 'zh' : 'en';
  const groups = (catalog.group_directory || []).filter(group => group.showcase);
  groups.sort((a, b) => a.showcase.number - b.showcase.number);
  for (const group of groups) {
    const project = group.showcase;
    if (!project || group.session !== catalog.session.id || (activeGroup !== 'all' && activeGroup !== group.group)) continue;
    if (![group.group, group.name, project.title, project.title_zh, project.summary, project.summary_zh].join(' ').toLowerCase().includes(query)) continue;
    const title = language === 'zh' ? project.title_zh : project.title;
    const summary = language === 'zh' ? project.summary_zh : project.summary;
    const article = node('article', undefined, 'project showcase-card');
    const number = String(project.number).padStart(2, '0');
    const posterPath = 'assets/showcase/' + number + '.webp';
    const poster = node('img', undefined, 'showcase-poster');
    poster.src = posterPath;
    poster.alt = isChinese ? title + ' 项目海报' : title + ' project poster';
    poster.loading = 'lazy';
    poster.decoding = 'async';
    article.append(poster, node('span', number, 'group'));
    const main = node('div');
    main.append(node('div', group.name, 'tags'), node('h4', title));
    const details = node('details');
    details.append(node('summary', isChinese ? '点击查看详情' : 'Click for details'), node('p', summary));
    const submitted = catalog.projects.find(p => p.session === group.session && p.group === group.group &&
      [p.title, p.title_zh].some(name => name && [project.title, project.title_zh].includes(name)) &&
      isGitHubPages(p.demo));
    const website = isGitHubPages(project.website) ? project.website : submitted?.demo;
    if (website) details.append(link(isChinese ? '访问项目网站' : 'Open project website', website));
    else details.append(node('p', isChinese ? '项目网站待小组提交。' : 'Awaiting the team’s project website.'));
    const posterLink = node('a', isChinese ? '打开项目海报' : 'Open project poster');
    posterLink.href = posterPath;
    details.append(posterLink);
    main.append(details);
    article.append(main);
    list.append(article);
  }
}
function isGitHubPages(url) {
  try {
    const page = new URL(url);
    return page.protocol === 'https:' && page.hostname.endsWith('.github.io');
  } catch {
    return false;
  }
}
function groupFilters() {
  const directory = new Map((catalog.group_directory || [])
    .filter(entry => entry.session === catalog.session.id)
    .map(entry => [entry.group, entry]));
  return catalog.groups.map(group => {
    const entry = directory.get(group);
    const number = entry?.showcase?.number;
    const title = isChinese ? entry?.showcase?.title_zh : entry?.showcase?.title;
    return {group, number, label: number ? String(number).padStart(2, '0') : group, name: title || entry?.name};
  }).sort((a, b) => (a.number ?? Infinity) - (b.number ?? Infinity));
}
function publicGroupLabel(group) {
  return groupFilters().find(item => item.group === group)?.label || group;
}
function resolveGroup(value) {
  return groupFilters().find(item => item.label === value || item.group === value)?.group || 'all';
}
function renderProjects(syncURL = true) {
  const query = el('search').value.trim().toLowerCase();
  const hasShowcase = (catalog.group_directory || []).some(group => group.session === catalog.session.id && group.showcase);
  const records = (hasShowcase ? [] : [...catalog.projects, ...directoryRecords()]).filter(p => p.session === catalog.session.id && (activeGroup === 'all' || p.group === activeGroup) && [p.title, p.title_zh || '', p.summary, p.summary_zh || '', p.group, p.group_name || '', ...(p.tags || [])].join(' ').toLowerCase().includes(query));
  for (const button of el('group-filters').children) button.setAttribute('aria-pressed', String(button.dataset.group === activeGroup));
  el('collection-title').textContent = activeGroup === 'all' ? t('all') : t('group') + publicGroupLabel(activeGroup);
  const linked = records.filter(p => p.repository).length;
  const pending = records.filter(p => !p.repository).length;
  el('result-count').textContent = isChinese ? `${linked} 个项目有仓库链接 · ${pending} 项待补充` : `${linked} projects with repository links · ${pending} awaiting links`;
  const list = el('project-list'); list.replaceChildren();
  list.classList.toggle('showcase-grid', hasShowcase);
  renderShowcase(list, query);
  if (hasShowcase) {
    const count = list.children.length;
    el('result-count').textContent = isChinese ? `${count} 个展示项目` : `${count} showcase project${count === 1 ? '' : 's'}`;
  }
  if (!records.length && !list.children.length) {
    if (query) {
      const box = empty(t('none'), t('searchHelp'), t('clear'), '#projects');
      box.querySelector('a').addEventListener('click', event => { event.preventDefault(); activeGroup = 'all'; el('search').value = ''; renderProjects(); el('search').focus(); });
      list.append(box);
    } else list.append(empty(activeGroup === 'all' ? t('first') : t('firstGroup', {group:publicGroupLabel(activeGroup)}), t(activeGroup === 'all' ? 'emptyAll' : 'emptyGroup', {session:sessionLabel()}), t('join'), '#publish'));
  }
  for (const p of records) {
    const article = node('article', undefined, 'project');
    const groupLabel = node('span', publicGroupLabel(p.group), 'group'); groupLabel.title = p.group_name || p.group; article.append(groupLabel);
    const main = node('div'); main.append(node('h4', isChinese && p.title_zh ? p.title_zh : p.title));
    if (p.group_name) main.append(node('div', p.group_name, 'tags'));
    if (p.stage) main.append(node('div', ({course:['Earlier course project','前期课程项目'], prototype:['Project prototype','项目原型'], planned:['Project direction · links pending','项目方向 · 链接待补充']})[p.stage][isChinese ? 1 : 0], 'tags'));
    if (p.tags?.length) main.append(node('div', p.tags.join(' · '), 'tags'));
    const links = node('div', undefined, 'project-links');
    if (p.repository) links.append(link(t('source'), p.repository));
    else links.append(node('span', isChinese ? '仓库链接待补充' : 'Repository link pending'));
    if (p.demo) links.append(link(isChinese ? '访问项目网站' : 'Project website', p.demo));
    else if (p.directory) links.append(node('span', isChinese ? '暂无已确认的网站链接' : 'Website link not yet confirmed'));
    if (p.submission) links.append(link(t('version'), p.submission)); main.append(links);
    article.append(main, node('p', isChinese && p.summary_zh ? p.summary_zh : p.summary)); list.append(article);
  }
  if (syncURL) {
    const url = new URL(location.href);
    activeGroup === 'all' ? url.searchParams.delete('group') : url.searchParams.set('group', publicGroupLabel(activeGroup));
    query ? url.searchParams.set('q', el('search').value.trim()) : url.searchParams.delete('q');
    history.replaceState(null, '', url);
  }
  updateLanguageLinks();
}
async function load() {
  try {
    const response = await fetch('data/catalog.json?v=showcase-20261221', { cache: 'no-cache' });
    if (!response.ok) throw new Error('Catalog request failed');
    catalog = await response.json();
    // Keep this edition available at its own URL when the current class changes.
    const showHighlights = catalog.session.id === 'fall-2026';
    el('highlights').hidden = !showHighlights;
    el('showcase-hero').hidden = !showHighlights;
    document.querySelector('nav a[href="#highlights"]').hidden = !showHighlights;
    if (!catalog.session?.id || !catalog.session?.label || !Array.isArray(catalog.groups) || !Array.isArray(catalog.projects) || !Array.isArray(catalog.students)) throw new Error('Catalog invalid');
    el('gallery-title').textContent = t('gallery', {session:sessionLabel()});
    const filters = groupFilters();
    el('session-description').textContent = t('sessionDescription', {session:sessionLabel(), first:filters[0]?.label, last:filters.at(-1)?.label});
    el('session-team').replaceWith(Object.assign(link(t('team', {session:sessionLabel()}), catalog.session.team_url), { id: 'session-team' }));
    activeGroup = resolveGroup(activeGroup);
    el('group-filters').replaceChildren();
    for (const {group, label, name} of [{group: 'all', label: t('all')}, ...filters]) {
      const b = node('button', label); b.type = 'button'; b.dataset.group = group;
      if (name) b.setAttribute('aria-label', label + ' · ' + name);
      b.addEventListener('click', () => { activeGroup = group; renderProjects(); }); el('group-filters').append(b);
    }
    el('search').disabled = false;
    renderProjects();
    const students = el('student-list'); students.replaceChildren();
    const sessionStudents = catalog.students.filter(s => s.session === catalog.session.id);
    if (!sessionStudents.length) students.append(node('p', t('portfolioEmpty', {session:sessionLabel()}), 'portfolio-empty'));
    for (const s of sessionStudents) {
      const article = node('article', undefined, 'student'); article.append(node('h3', s.name));
      const links = node('div', undefined, 'student-links'); links.append(link(t('portfolio'), s.website), link('GitHub', s.github)); article.append(links); students.append(article);
    }
  } catch {
    el('result-count').textContent = t('collectionError');
    const error = node('div', undefined, 'error');
    error.append(node('h3', t('loadError')), node('p', t('loadHelp')));
    const retry = node('button', t('retry')); retry.type = 'button'; retry.addEventListener('click', load); error.append(retry, link(t('browse'), 'https://github.com/GBU-GEC019F/gbu-gec019f.github.io/tree/main/data'));
    el('project-list').replaceChildren(error);
    el('student-list').replaceChildren(node('p', t('portfolioError'), 'portfolio-empty'));
  }
}
el('search').addEventListener('input', () => { if (catalog) renderProjects(); });
window.addEventListener('popstate', () => {
  if (!catalog) return;
  const p = new URLSearchParams(location.search); activeGroup = resolveGroup(p.get('group')); el('search').value = p.get('q') || ''; renderProjects(false);
});
function playShowcaseOpening() {
  const hero = el('showcase-hero');
  const opening = hero.querySelector('video');
  const navigation = performance.getEntriesByType('navigation')[0];
  if (hero.hidden || location.hash || window.scrollY || navigation?.type === 'back_forward' ||
      matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const listeners = new AbortController();
  const stop = () => {
    listeners.abort();
    opening.pause();
    opening.hidden = true;
  };
  const options = {once: true, signal: listeners.signal};
  window.addEventListener('scroll', stop, options);
  document.addEventListener('click', stop, options);
  opening.addEventListener('ended', stop, options);
  opening.addEventListener('error', stop, options);
  opening.src = 'assets/showcase/opening.webm';
  opening.play().then(() => {
    if (!listeners.signal.aborted) opening.hidden = false;
  }).catch(stop);
}
window.addEventListener('load', playShowcaseOpening, {once: true});
load();
