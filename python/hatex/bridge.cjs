// One HaTeX call for Python: a JSON request on stdin, a JSON answer on stdout.
// { hatex, method, latex, name, file, options } → { result, problems } or { error }
const { readFileSync, writeFileSync } = require('node:fs');
const { join } = require('node:path');

(async () => {
  const { hatex, method, latex, name, file, options } = JSON.parse(readFileSync(0, 'utf8'));
  if (!process.getBuiltinModule) throw new Error(`Node.js 20.16 or later is needed, this is ${process.version}`);
  const katexDir = join(__dirname, 'katex');
  const problems = [];
  const settings = {
    katexCss: join(katexDir, 'katex.min.css'),
    ...options,
    katex: require(join(katexDir, 'katex.min.js')),
    onError: (what, error) => problems.push(`${what}: ${error.message}`),
  };
  if (method === 'toHTML') {
    const lib = require(hatex);
    lib.use({ katex: settings.katex });
    return { result: lib.toHTML(latex, settings), problems };
  }
  if (file) { // the whole paper is in one file
    const paper = await require(hatex).open(file, settings);
    if (method === 'about') return { result: { main: paper.main, meta: paper.meta(), files: await paper.files() }, problems };
    return { result: await paper[method](latex || undefined), problems };
  }
  // A text that came from paper.read keeps its file name.
  if (name) settings.read = (path) => (path === name ? latex : null);
  return { result: await require(hatex).create(settings)[method](name || latex), problems };
})().catch(error => ({ error: error.message }))
  .then(answer => writeFileSync(1, JSON.stringify(answer)));
