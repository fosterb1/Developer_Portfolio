const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const guide = fs.readFileSync(path.join(__dirname, '..', 'client', 'src', 'components', 'PortfolioGuide.jsx'), 'utf8');
const styles = fs.readFileSync(path.join(__dirname, '..', 'client', 'src', 'components', 'PortfolioGuide.css'), 'utf8');

test('first visit displays an open greeting but does not begin walking', () => {
  assert.match(guide, /\[active, setActive\] = useState\(true\)/);
  assert.match(guide, /\[started, setStarted\] = useState\(false\)/);
  assert.match(guide, /if \(!active \|\| !started\) return undefined/);
  assert.match(guide, /Akwaaba!/);
  assert.match(guide, /Show me around/);
});

test('visitors can decline, dismiss and reopen the greeting', () => {
  assert.match(guide, /Not now/);
  assert.match(guide, /setActive\(false\)/);
  assert.match(guide, /setStarted\(false\)/);
  assert.match(guide, /setActive\(true\)/);
});

test('welcome remains visible and reduced-motion is respected', () => {
  assert.match(styles, /\.portfolio-guide-stage\.is-waiting/);
  assert.match(styles, /@media\(max-width:719px\)/);
  assert.match(styles, /prefers-reduced-motion:reduce/);
});
