const { test, expect } = require('@playwright/test');

// The home page no longer waits on popper, Bootstrap JS or the colour picker
// before it can paint; the colour picker loads when the background-colour
// control is first used, and the editor still works and still focuses.
const PICKER = /bootstrap-colorpicker/;

async function open(page) {
  const requests = [];
  page.on('request', request => requests.push(request.url()));
  const errors = [];
  page.on('pageerror', error => errors.push(String(error)));
  await page.route(/^https?:\/\/(?!127\.0\.0\.1:)/, route => {
    const url = route.request().url();
    if (/jquery\/3\.7\.1\/jquery\.min\.js/.test(url)) {
      return route.fulfill({ contentType: 'application/javascript', body: 'window.jQuery=window.$=function(s){var el=typeof s==="function"?null:(typeof s==="string"?document.querySelectorAll(s):[s]);if(typeof s==="function"){document.readyState==="loading"?document.addEventListener("DOMContentLoaded",s):s();return}var api={hide:function(){return api},css:function(k,v){el.forEach&&el.forEach(function(n){n.style&&(n.style[k==="background-color"?"backgroundColor":k]=v)});return api},on:function(ev,fn){el.forEach&&el.forEach(function(n){n.addEventListener(ev,function(){fn({color:{toString:function(){return n.__colour||""}}})})});return api},colorpicker:function(){window.__pickerInit=(window.__pickerInit||0)+1;return api}};return api};window.jQuery.fn={};' });
    }
    if (PICKER.test(url)) {
      return route.fulfill({ contentType: /\.css/.test(url) ? 'text/css' : 'application/javascript', body: /\.css/.test(url) ? '' : 'window.__pickerScriptLoaded=true; window.jQuery.fn.colorpicker=function(){return this};' });
    }
    return route.abort();
  });
  await page.goto('/', { waitUntil: 'load' });
  return { requests, errors };
}

test('home page does not request popper, Bootstrap JS or the colour picker on load', async ({ page }) => {
  const { requests, errors } = await open(page);
  await page.waitForTimeout(1500);
  expect(requests.filter(url => /popper\.js@|bootstrap@4\.6\.2\/dist\/js\/|bootstrap-colorpicker/.test(url))).toEqual([]);
  expect(errors.filter(message => /tooltip|colorpicker|Popper|bootstrap/i.test(message))).toEqual([]);
  await expect(page.locator('#transliterateTextarea')).toBeVisible();
});

test('opening More loads the colour picker and the colour control still changes the editor background', async ({ page }) => {
  const { requests } = await open(page);
  await page.waitForFunction(() => Boolean(document.querySelector('[data-wu-basic-more-toggle]')), null, { timeout: 15000 });
  await page.locator('[data-wu-basic-more-toggle]').first().click();
  await expect.poll(() => requests.filter(url => PICKER.test(url)).length, { timeout: 5000 }).toBeGreaterThanOrEqual(2);
  await expect.poll(() => page.evaluate(() => window.__pickerInit || 0), { timeout: 5000 }).toBe(1);
  await page.evaluate(() => { const input = document.querySelector('#demo-input'); input.__colour = 'rgb(255, 0, 0)'; input.dispatchEvent(new Event('colorpickerChange')); });
  await expect(page.locator('#transliterateTextarea')).toHaveCSS('background-color', 'rgb(255, 0, 0)');
});
