// Sovarna beta test: simulated people of different ages doing real tasks on different phones.
// Reports task success, crashes, layout overflow, small tap targets and accessibility issues.
const { chromium, devices } = require('playwright');
const path = require('path');
const BASE = process.argv[2] || 'http://localhost:4173/';
const OUT = process.argv[3] || __dirname;
const AXE = require.resolve('axe-core/axe.min.js');

const results = [];
const log = (who, ok, what) => { results.push({ who, ok, what }); console.log(`${ok ? 'PASS' : 'FAIL'}  [${who}] ${what}`); };

async function checks(p, who, label) {
  await p.waitForTimeout(700); // let entrance animations finish
  // Horizontal overflow (text or elements spilling off screen)
  const over = await p.evaluate(() => {
    const w = document.documentElement.clientWidth;
    const bad = [];
    document.querySelectorAll('main *').forEach((el) => {
      const r = el.getBoundingClientRect();
      if (r.width > 0 && r.right > w + 1 && !el.closest('.overflow-x-auto') && !el.closest('.maplibregl-map') && !el.closest('canvas') && !el.classList.contains('prism-streak')) {
        const t = (el.innerText || el.getAttribute('aria-label') || el.tagName).slice(0, 30).replace(/\n/g, ' ');
        bad.push(t);
      }
    });
    return [...new Set(bad)].slice(0, 4);
  });
  log(who, over.length === 0, `${label}: nothing spills off the screen${over.length ? '  -> ' + over.join(' | ') : ''}`);
  // Tap targets under 40px
  const small = await p.evaluate(() => {
    const out = [];
    document.querySelectorAll('main button, main a, nav a, nav button').forEach((el) => {
      const r = el.getBoundingClientRect();
      if (r.width === 0 || el.closest('p') || el.closest('.maplibregl-ctrl-attrib')) return; // inline text links are fine
      if (r.height < 40 && r.width < 40) out.push((el.getAttribute('aria-label') || el.innerText || el.tagName).slice(0, 24).replace(/\n/g, ' '));
    });
    return out.slice(0, 5);
  });
  log(who, small.length === 0, `${label}: tap targets big enough${small.length ? '  -> ' + small.join(' | ') : ''}`);
  // Accessibility scan (after animations settle)
  await p.waitForTimeout(900);
  await p.addScriptTag({ path: AXE });
  const ax = await p.evaluate(async () => {
    const r = await window.axe.run(document.querySelector('#app-root') || document, { runOnly: ['wcag2a', 'wcag2aa'], resultTypes: ['violations'] });
    return r.violations.map((v) => `${v.id}(${v.nodes.length}: ${v.nodes.slice(0,2).map((n) => (n.target[0]||'').toString().slice(-45) + (n.any[0] && n.any[0].data && n.any[0].data.fgColor ? ' ' + n.any[0].data.fgColor + '/' + n.any[0].data.bgColor : '')).join(' ; ')})`);
  });
  log(who, ax.length === 0, `${label}: accessibility scan${ax.length ? '  -> ' + ax.join(', ') : ''}`);
}

async function person(b, who, device, fn, opts = {}) {
  const ctx = await b.newContext({ ...devices[device], deviceScaleFactor: 1 });
  const p = await ctx.newPage();
  const errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error' && !/GL Driver|tile\.openstreetmap|fontshare/.test(m.text())) errors.push(m.text().slice(0, 120)); });
  if (opts.largeText) await p.addInitScript(() => { document.addEventListener('DOMContentLoaded', () => { document.documentElement.style.fontSize = '20px'; }); });
  try { await fn(p); } catch (e) { log(who, false, 'Task crashed: ' + e.message.split('\n')[0]); await p.screenshot({ path: `${OUT}/fail-${who.split(',')[0]}.png` }).catch(() => {}); }
  log(who, errors.length === 0, `No errors in the app${errors.length ? '  -> ' + errors.slice(0, 2).join(' | ') : ''}`);
  await ctx.close();
}

const go = async (p, hash) => { await p.goto(BASE + '#' + hash); await p.waitForTimeout(1200); };
const see = async (p, text, t = 6000) => p.getByText(text, { exact: false }).first().waitFor({ timeout: t });

(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });

  // 1. Priya, 19, student, small iPhone SE, impatient: skips everything
  await person(b, 'Priya, 19', 'iPhone SE', async (p) => {
    await go(p, '/welcome');
    await checks(p, 'Priya, 19', 'Welcome on a small phone');
    await p.getByRole('button', { name: 'Get started' }).click();
    await p.getByRole('button', { name: 'Skip, fill it in for me' }).click();
    await see(p, 'here’s your plan'); log('Priya, 19', true, 'Skipping all questions still gives a plan');
    await p.getByRole('button', { name: 'Start step 1' }).click();
    await p.getByRole('button', { name: 'Not now' }).click();
    await see(p, 'of your journey done'); log('Priya, 19', true, 'Lands on Home with a random profile');
    await checks(p, 'Priya, 19', 'Home on a small phone');
    await p.getByRole('link', { name: 'Learn' }).click();
    await p.getByLabel('Search the glossary').fill('lease');
    await p.getByText('Leasehold').first().click();
    await see(p, 'set number of years'); log('Priya, 19', true, 'Finds what leasehold means in two taps');
    await checks(p, 'Priya, 19', 'Glossary sheet');
    await p.getByRole('button', { name: 'Close' }).click(); await p.waitForTimeout(400);
    await p.getByText('The real cost of buying').click();
    for (let k = 0; k < 4; k++) await p.getByRole('button', { name: 'Next' }).click();
    await see(p, 'upfront cash calculator'); log('Priya, 19', true, 'Reads a full lesson to the end');
    await checks(p, 'Priya, 19', 'Lesson');
    await p.getByRole('button', { name: 'Done' }).click();
  });

  // 2. Jordan, 26, nurse, Android: full onboarding, finishes stage 1, checks Stamp Duty
  await person(b, 'Jordan, 26', 'Pixel 7', async (p) => {
    await go(p, '/start');
    await p.getByLabel('First name').fill('Jordan');
    await p.getByRole('button', { name: 'Continue', exact: true }).click();
    await p.getByText('Yes, my first').click();
    await p.getByText('Harborne').first().click();
    await p.getByLabel('Budget').fill('300000');
    await see(p, '£300,000');
    log('Jordan, 26', true, 'Budget slider shows £300,000');
    await checks(p, 'Jordan, 26', 'Budget question');
    await p.getByRole('button', { name: 'Continue', exact: true }).click();
    await p.getByText('In 6 to 12 months').click();
    await see(p, 'Jordan, here’s your plan');
    await p.waitForTimeout(1800);
    const sd = await p.locator('dl').innerText();
    log('Jordan, 26', /Stamp Duty\s*£0/.test(sd), 'Plan shows £0 Stamp Duty for a £300k first home');
    // after the plan, the subscription options appear first, like most apps
    await checks(p, 'Jordan, 26', 'Plan reveal');
    await p.getByRole('button', { name: 'Start step 1' }).click();
    await p.getByRole('button', { name: 'Not now' }).click();
    await p.getByText('Add up your savings').click(); await p.waitForTimeout(700); // Up next opens the stage
    log('Jordan, 26', p.url().includes('/journey/budget'), 'Up next on Home opens the right stage');
    for (const t of ['Add up your savings', 'Check your credit report for free', 'Work out your upfront cash', 'Set your price range']) await p.getByText(t).click();
    await see(p, 'Foundations laid', 4000); log('Jordan, 26', true, 'Finishing stage 1 shows the house celebration');
    await p.getByRole('button', { name: 'Start stage 2' }).click();
    await see(p, 'The short version'); log('Jordan, 26', true, 'Celebration leads to stage 2');
    await go(p, '/money?tab=stamp');
    await p.getByLabel('Your budget').fill('320000');
    await p.waitForTimeout(900);
    const hero = await p.locator('main').innerText();
    log('Jordan, 26', hero.includes('£1,000'), 'Stamp Duty on £320k first home is £1,000');
    await checks(p, 'Jordan, 26', 'Stamp Duty calculator');
  });

  // 3. Amira, 33, iPhone: asks a question, finds and contacts a solicitor, saves them
  await person(b, 'Amira, 33', 'iPhone 13', async (p) => {
    await go(p, '/demo'); await p.getByRole('button', { name: /Jump in as Gurpreet/ }).click();
    await see(p, 'of your journey done');
    await go(p, '/ask');
    await p.getByLabel('Your question').fill('how much deposit do I need');
    await p.getByRole('button', { name: 'Send' }).click();
    await see(p, '5% deposit', 8000); log('Amira, 33', true, 'Ask Sovarna answers a typed question');
    await checks(p, 'Amira, 33', 'Ask Sovarna');
    await go(p, '/pros');
    await p.getByRole('button', { name: 'Solicitors', exact: true }).first().click();
    await p.getByRole('button', { name: 'Show the full list' }).click();
    await p.getByText('Sandhu Whitlock Solicitors').click();
    await see(p, 'Checked on the official list'); log('Amira, 33', true, 'Opens a solicitor profile with register check');
    await checks(p, 'Amira, 33', 'Solicitor profile');
    await p.getByRole('button', { name: 'Request your free intro' }).click();
    await see(p, 'Intro sent'); log('Amira, 33', true, 'Requests an intro');
    await p.getByRole('button', { name: 'Save', exact: true }).click();
    await go(p, '/me');
    await see(p, 'Sandhu Whitlock'); log('Amira, 33', true, 'Saved solicitor appears in her profile');
  });

  // 4. Dave, 47, owned before: Stamp Duty must use normal rates
  await person(b, 'Dave, 47', 'Pixel 7', async (p) => {
    await go(p, '/start');
    await p.getByLabel('First name').fill('Dave');
    await p.getByRole('button', { name: 'Continue', exact: true }).click();
    await p.getByText('I’ve owned before').click();
    await p.getByText('Bournville').first().click();
    await p.getByRole('button', { name: 'Continue', exact: true }).click();
    await p.getByText('Just exploring').click();
    await see(p, 'Dave, here’s your plan'); await p.waitForTimeout(1800);
    const sd = await p.locator('dl').innerText();
    log('Dave, 47', /Stamp Duty\s*£1,500/.test(sd), `Plan uses normal Stamp Duty for £200k (expect £1,500): ${sd.split('\n').slice(2, 4).join(' ')}`);
    await p.getByRole('button', { name: 'Start step 1' }).click();
    await p.getByRole('button', { name: 'Not now' }).click();
    await go(p, '/money?tab=stamp');
    const sw = await p.getByRole('radio', { name: 'Owned before' }).getAttribute('aria-checked');
    log('Dave, 47', sw === 'true', 'Stamp Duty calculator knows he has owned before');
  });

  // 5. Joan, 64, helping her son, large text setting
  await person(b, 'Joan, 64', 'iPhone 13', async (p) => {
    await go(p, '/demo'); await p.getByRole('button', { name: /Jump in as Gurpreet/ }).click();
    await see(p, 'of your journey done');
    await checks(p, 'Joan, 64', 'Home with large text');
    await go(p, '/journey/solicitor');
    await checks(p, 'Joan, 64', 'Stage with large text');
    await p.getByText('searches', { exact: true }).first().click();
    await see(p, 'planning, flooding'); log('Joan, 64', true, 'Taps a dotted word and reads its meaning');
    await go(p, '/money');
    await checks(p, 'Joan, 64', 'Money with large text');
    await go(p, '/premium');
    await checks(p, 'Joan, 64', 'Premium with large text');
  }, { largeText: true });

  // 6. Ken, 58, wants to sell
  await person(b, 'Ken, 58', 'iPhone 13', async (p) => {
    await go(p, '/welcome');
    await p.getByRole('button', { name: 'I’m selling a home' }).click();
    await p.getByRole('button', { name: 'Tell me when it’s ready' }).click();
    await see(p, 'You’re on the list'); log('Ken, 58', true, 'Joins the seller waitlist');
    await checks(p, 'Ken, 58', 'Selling');
  });

  // 8. Sam, 29, follows the journey: every task should lead somewhere useful and back
  await person(b, 'Sam, 29', 'iPhone 13', async (p) => {
    await go(p, '/demo'); await p.getByRole('button', { name: /Jump in as Gurpreet/ }).click();
    await see(p, 'of your journey done');
    const line = await p.locator('main').innerText();
    log('Sam, 29', /2 steps left to add the walls\./.test(line), 'Home says how many steps are left and what they unlock');
    await go(p, '/journey/survey');
    await p.getByRole('button', { name: 'Find a surveyor' }).click();
    await see(p, 'Surveyors');
    log('Sam, 29', p.url().includes('type=surveyor'), 'Task button opens the map filtered to surveyors');
    await p.getByRole('button', { name: 'Back to stage 6' }).click();
    await see(p, 'The short version'); log('Sam, 29', p.url().includes('/journey/survey'), 'Back to stage 6 returns to the right stage');
    await checks(p, 'Sam, 29', 'Stage with task buttons');
    await p.getByRole('button', { name: 'Which level' }).click();
    await see(p, 'suits most homes', 8000); log('Sam, 29', true, 'Task button asks Sovarna the right question automatically');
    await go(p, '/journey/budget');
    await p.getByText('Work out your upfront cash').click(); // untick it, the action reappears
    await p.getByRole('button', { name: 'Calculator' }).click();
    await see(p, 'Cash you need on the day'); log('Sam, 29', true, 'Task button opens the upfront cash calculator');
    await p.getByRole('tab', { name: 'Stamp Duty' }).click();
    await p.getByRole('button', { name: 'Back to stage 1' }).click();
    await see(p, 'Know your budget'); log('Sam, 29', p.url().includes('/journey/budget'), 'Return link survives switching calculator tabs');
    await go(p, '/journey/offer');
    await p.getByRole('button', { name: 'Lesson' }).click(); await p.waitForTimeout(800);
    log('Sam, 29', p.url().includes('/premium'), 'A Premium lesson on the free plan shows Premium, not a dead end');
  });

  // 9. Lee, 35, opens odd links and uses Back a lot
  await person(b, 'Lee, 35', 'iPhone 13', async (p) => {
    await go(p, '/demo'); await p.getByRole('button', { name: /Jump in as Gurpreet/ }).click();
    await see(p, 'of your journey done');
    await go(p, '/pros?type=xyz');
    const txt = await p.locator('#app-root').innerText();
    log('Lee, 35', txt.includes('professionals'), 'A broken map link still shows all professionals, no blank screen');
    await go(p, '/money?tab=bad');
    log('Lee, 35', (await p.getByRole('tab', { selected: true }).count()) === 1, 'A broken calculator link still opens a calculator');
    await go(p, '/journey/survey');
    await p.getByRole('button', { name: 'Which level' }).click();
    await p.getByRole('button', { name: 'Back to stage 6' }).click();
    log('Lee, 35', p.url().includes('/journey/survey'), 'Ask Sovarna opened from a task has Back to stage 6');
    // Fresh tab straight onto a page, then the in-app back button
    const p2 = await p.context().newPage();
    await p2.goto(BASE + '#/me'); await p2.waitForTimeout(1200);
    await p2.locator('header').getByRole('button', { name: 'Back', exact: true }).first().click(); await p2.waitForTimeout(600);
    log('Lee, 35', p2.url().includes('#/home'), 'Back on a page opened from a link stays inside the app');
    await p2.goto(BASE + '#/premium'); await p2.waitForTimeout(1200);
    await p2.getByRole('button', { name: 'Close' }).click(); await p2.waitForTimeout(600);
    log('Lee, 35', p2.url().includes('#/home'), 'Closing Premium opened from a link stays inside the app');
    await p2.close();
  });

  // 10. Maya, 23, checks the subscription and its features
  await person(b, 'Maya, 23', 'iPhone 13', async (p) => {
    await go(p, '/start');
    await p.getByRole('button', { name: 'Skip, fill it in for me' }).click();
    await p.getByRole('button', { name: 'Start step 1' }).click();
    await see(p, 'Buy with confidence'); log('Maya, 23', p.url().includes('/premium'), 'Plans appear straight after sign up');
    await checks(p, 'Maya, 23', 'Plans');
    await p.getByRole('button', { name: /Compare homes side by side/ }).click();
    await see(p, 'Your shortlist'); log('Maya, 23', true, 'Preview shows the compare homes feature');
    await checks(p, 'Maya, 23', 'Compare homes');
    await go(p, '/documents');
    await see(p, 'Keep every document in one place'); log('Maya, 23', true, 'Documents are locked on Free with a clear way to upgrade');
    await go(p, '/premium');
    await p.getByRole('radio', { name: /Concierge/ }).click();
    await p.getByRole('button', { name: 'Start 14-day free trial' }).click(); await p.waitForTimeout(700);
    await go(p, '/report');
    await see(p, 'Valentine Road'); log('Maya, 23', (await p.getByText('See plans').count()) === 0, 'Concierge unlocks the survey summary');
    await checks(p, 'Maya, 23', 'Survey summary');
    await go(p, '/documents');
    await see(p, 'Your documents'); log('Maya, 23', true, 'Concierge unlocks the document folder');
  });

  // 11. Ruth, 31, books a handyman for moving day and finds it in her calendar
  await person(b, 'Ruth, 31', 'iPhone 13', async (p) => {
    await go(p, '/demo'); await p.getByRole('button', { name: /Jump in as Gurpreet/ }).click();
    await see(p, 'of your journey done');
    await go(p, '/pros?type=trades');
    await see(p, 'Handymen'); await p.waitForSelector('.maplibregl-map', { timeout: 10000 });
    log('Ruth, 31', true, 'The 3D map opens on handymen and trades');
    await checks(p, 'Ruth, 31', 'Trades map');
    await p.getByRole('button', { name: 'Show the full list' }).click();
    await p.getByText('Fixwell', { exact: false }).first().click();
    await p.getByRole('radiogroup', { name: 'Day' }).getByRole('radio').nth(1).click();
    await p.getByRole('radiogroup', { name: 'Time' }).locator('button:not([disabled])').first().click();
    await p.getByRole('button', { name: /^Book / }).click();
    await see(p, 'Add to my phone'); log('Ruth, 31', true, 'Books a home visit in three taps');
    await go(p, '/calendar');
    await see(p, 'Fixwell'); log('Ruth, 31', true, 'The booking appears in her calendar');
    await checks(p, 'Ruth, 31', 'Calendar');
    await go(p, '/me');
    await p.getByRole('button', { name: 'Edit' }).first().click();
    await see(p, 'Every screen updates to match');
    await checks(p, 'Ruth, 31', 'Edit details');
  });

  // 7. A judge on a 1366x768 laptop, keyboard only
  {
    const who = 'Judge, laptop';
    const ctx = await b.newContext({ viewport: { width: 1366, height: 768 } });
    const p = await ctx.newPage(); const errors = [];
    p.on('pageerror', (e) => errors.push(e.message));
    await p.goto(BASE + '#/demo'); await p.waitForTimeout(1500);
    log(who, (await p.getByText('How would you like to see it?').count()) > 0, 'The QR link asks how you want to see it, nothing rushes');
    await p.getByRole('button', { name: /Jump in as Gurpreet/ }).click(); await p.waitForTimeout(1200);
    log(who, p.url().includes('/home'), 'Jump in lands on Home');
    const phone = await p.evaluate(() => { const r = document.querySelector('.phone-shell').getBoundingClientRect(); return { top: Math.round(r.top), bottom: Math.round(r.bottom), h: innerHeight } });
    log(who, phone.top >= 0 && phone.bottom <= phone.h, `Whole phone visible on a 768px screen (${phone.top} to ${phone.bottom})`);
    await p.keyboard.press('Tab'); await p.keyboard.press('Tab');
    const focus = await p.evaluate(() => { const el = document.activeElement; return el ? getComputedStyle(el).outlineStyle : 'none' });
    log(who, focus !== 'none', 'Keyboard focus is visible');
    await p.getByRole('button', { name: /Make an offer/ }).click(); await p.waitForTimeout(800);
    log(who, p.url().includes('/journey/offer'), 'Clicking a stage on the side panel opens it on the phone');
    await p.getByRole('button', { name: 'Start over' }).click(); await p.waitForTimeout(1500);
    log(who, p.url().includes('/demo'), 'Start over on the side panel goes back to the choice screen');
    await p.getByRole('button', { name: /Watch the tour/ }).click();
    await p.getByRole('region', { name: 'Guided tour' }).waitFor({ timeout: 5000 });
    log(who, true, 'Watch the tour shows captions with pause and skip');
    await p.getByRole('button', { name: 'Pause' }).click(); await p.waitForTimeout(500);
    log(who, (await p.getByRole('button', { name: 'Play' }).count()) === 1, 'The tour can be paused');
    await p.getByRole('button', { name: 'End tour' }).click(); await p.waitForTimeout(600);
    log(who, (await p.getByRole('region', { name: 'Guided tour' }).count()) === 0, 'The tour can be closed at any time');
    log(who, errors.length === 0, `No errors${errors.length ? ' -> ' + errors[0] : ''}`);
    await p.screenshot({ path: `${OUT}/judge.png` });
    await ctx.close();
  }

  await b.close();
  const fails = results.filter((r) => !r.ok);
  console.log(`\n${results.length - fails.length} passed, ${fails.length} failed`);
})();
