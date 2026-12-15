'use strict';
const el = id => document.getElementById(id);
const isChinese = document.documentElement.lang === 'zh-CN';
const params = new URLSearchParams(location.search);
let activeGroup = params.get('group') || 'all';
let catalog;
el('search').value = params.get('q') || '';
const messages = {"all": ["All groups", "全部小组"], "group": ["Group ", "小组 "], "published": ["published projects", "个已发布项目"], "none": ["No matching projects.", "没有找到匹配的项目。"], "searchHelp": ["Try a different keyword or group. The collection only includes reviewed, published listings.", "请换个关键词或小组试试。这里只展示已经审核并发布的项目。"], "clear": ["Clear search and show all groups", "清除搜索，显示全部小组"], "first": ["The next idea belongs here.", "这里，等待你的下一个创意。"], "firstGroup": ["{group} is ready for its first project.", "{group} 的第一个项目，等你来发布。"], "emptyAll": ["No projects have been published for {session} yet. When the teaching team reviews your listing, your work will appear here with links to its source and submission version.", "{session}暂时还没有已发布的项目。展示信息经教师或助教审核后，作品及其源码和提交版本链接会出现在这里。"], "emptyGroup": ["No projects have been published for {session} in this group yet. After instructor or TA review, project listings will appear here.", "这个小组在{session}暂时还没有已发布的项目。展示信息经教师或助教审核后，就会出现在这里。"], "join": ["Be part of the collection", "发布你的作品"], "source": ["Source code", "源代码"], "demo": ["Try the demo", "体验演示"], "version": ["Submitted version", "提交版本"], "unavailable": [" unavailable", "暂不可用"], "gallery": ["Project gallery — {session}", "项目展厅 — {session}"], "sessionDescription": ["Projects by the {session} class · {first}–{last}.", "{session}班的小组项目 · {first}–{last}。"], "team": ["{session} class team on GitHub", "GitHub {session}班团队"], "portfolioEmpty": ["The {session} portfolio directory is open for submissions. Publish your personal website, then send a listing for instructor or TA review.", "{session}个人作品主页正在征集中。发布个人网站后，提交主页信息，由教师或助教审核。"], "portfolio": ["Visit portfolio", "访问个人主页"], "collectionError": ["Collection unavailable", "作品列表暂不可用"], "loadError": ["The collection could not load.", "暂时无法加载作品列表。"], "loadHelp": ["Check your connection and try again. You can also browse the project listings in the website repository on GitHub.", "请检查网络后重试，也可以前往 GitHub 网站仓库查看项目记录。"], "retry": ["Try again", "重试"], "browse": ["Browse listing records", "查看项目记录"], "portfolioError": ["Portfolio listings could not load. Try again using the button above.", "暂时无法加载个人主页列表，请点击上方按钮重试。"]};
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
function renderProjects(syncURL = true) {
  const query = el('search').value.trim().toLowerCase();
  const records = catalog.projects.filter(p => p.session === catalog.session.id && (activeGroup === 'all' || p.group === activeGroup) && [p.title, p.title_zh || '', p.summary, p.summary_zh || '', p.group, ...(p.tags || [])].join(' ').toLowerCase().includes(query));
  for (const button of el('group-filters').children) button.setAttribute('aria-pressed', String(button.dataset.group === activeGroup));
  el('collection-title').textContent = activeGroup === 'all' ? t('all') : t('group') + activeGroup;
  el('result-count').textContent = isChinese ? records.length + ' ' + t('published') : records.length + (records.length === 1 ? ' published project' : ' published projects');
  const list = el('project-list'); list.replaceChildren();
  if (!records.length) {
    if (query) {
      const box = empty(t('none'), t('searchHelp'), t('clear'), '#projects');
      box.querySelector('a').addEventListener('click', event => { event.preventDefault(); activeGroup = 'all'; el('search').value = ''; renderProjects(); el('search').focus(); });
      list.append(box);
    } else list.append(empty(activeGroup === 'all' ? t('first') : t('firstGroup', {group:activeGroup}), t(activeGroup === 'all' ? 'emptyAll' : 'emptyGroup', {session:sessionLabel()}), t('join'), '#publish'));
  }
  for (const p of records) {
    const article = node('article', undefined, 'project');
    article.append(node('span', p.group, 'group'));
    const main = node('div'); main.append(node('h4', isChinese && p.title_zh ? p.title_zh : p.title));
    if (p.tags?.length) main.append(node('div', p.tags.join(' · '), 'tags'));
    const links = node('div', undefined, 'project-links');
    links.append(link(t('source'), p.repository));
    if (p.demo) links.append(link(t('demo'), p.demo));
    links.append(link(t('version'), p.submission)); main.append(links);
    article.append(main, node('p', isChinese && p.summary_zh ? p.summary_zh : p.summary)); list.append(article);
  }
  if (syncURL) {
    const url = new URL(location.href);
    activeGroup === 'all' ? url.searchParams.delete('group') : url.searchParams.set('group', activeGroup);
    query ? url.searchParams.set('q', el('search').value.trim()) : url.searchParams.delete('q');
    history.replaceState(null, '', url);
  }
  updateLanguageLinks();
}
async function load() {
  try {
    const response = await fetch('data/catalog.json?v=bilingual-17-v1', { cache: 'no-cache' });
    if (!response.ok) throw new Error('Catalog request failed');
    catalog = await response.json();
    // Keep this edition available at its own URL when the current class changes.
    const showHighlights = catalog.session.id === 'fall-2026';
    el('highlights').hidden = !showHighlights;
    document.querySelector('nav a[href="#highlights"]').hidden = !showHighlights;
    if (!catalog.session?.id || !catalog.session?.label || !Array.isArray(catalog.groups) || !Array.isArray(catalog.projects) || !Array.isArray(catalog.students)) throw new Error('Catalog invalid');
    el('gallery-title').textContent = t('gallery', {session:sessionLabel()});
    el('session-description').textContent = t('sessionDescription', {session:sessionLabel(), first:catalog.groups[0], last:catalog.groups.at(-1)});
    el('session-team').replaceWith(Object.assign(link(t('team', {session:sessionLabel()}), catalog.session.team_url), { id: 'session-team' }));
    if (!catalog.groups.includes(activeGroup)) activeGroup = 'all';
    el('group-filters').replaceChildren();
    for (const group of ['all', ...catalog.groups]) {
      const b = node('button', group === 'all' ? t('all') : group); b.type = 'button'; b.dataset.group = group;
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
  const p = new URLSearchParams(location.search); activeGroup = catalog.groups.includes(p.get('group')) ? p.get('group') : 'all'; el('search').value = p.get('q') || ''; renderProjects(false);
});
load();
