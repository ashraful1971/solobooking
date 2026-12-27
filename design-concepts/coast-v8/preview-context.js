// Links share only a concept scenario and design. No client data appears in URLs.
function visitorURL(page = 'booking', style = '') {
  const url = new URL(page + '.html', location.href);
  if (demo) url.searchParams.set('demo', demo);
  if (runId) url.searchParams.set('run', runId);
  if (style) url.searchParams.set('style', style);
  return url.href;
}
const options = new URLSearchParams(location.search);
// Review examples have independent, tab-local records. Never read an older concept's keys.
const demo = ['start', 'ready', 'empty', 'blocked', 'blank', 'sample', 'quiet', 'active'].includes(
  options.get('demo'),
)
  ? options.get('demo')
  : '';
const runId = /^[a-z0-9]{1,18}$/.test(options.get('run') || '') ? options.get('run') : '';
const storePrefix = 'coast-v8' + (demo ? '-' + demo + (runId ? '-' + runId : '') : '');
const previewState = options.get('state');
const previewDialog = options.get('open');
const startingEmpty = ['start', 'blank', 'ready', 'empty', 'blocked'].includes(demo);
