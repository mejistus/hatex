// One HaTeX call for Python: a JSON request on stdin, a JSON answer on stdout.
// { hatex, method, latex, name, options } → { result, problems } or { error }
const { readFileSync, writeFileSync } = require('node:fs');
const { join } = require('node:path');

(async () => {
  const { hatex, method, latex, name, options } = JSON.parse(readFileSync(0, 'utf8'));
  if (!process.getBuiltinModule) throw new Error(`Node.js 20.16 or later is needed, this is ${process.version}`);
  const katexDir = join(__dirname, 'katex');
  const problems = [];
  const paper = require(hatex).create({
    katexCss: join(katexDir, 'katex.min.css'),
    ...options,
    katex: require(join(katexDir, 'katex.min.js')),
    onError: (what, error) => problems.push(`${what}: ${error.message}`),
    // A text that came from paper.read keeps its file name.
    read: name ? (path) => (path === name ? latex : null) : undefined,
  });
  return { result: await paper[method](name || latex), problems };
})().catch(error => ({ error: error.message }))
  .then(answer => writeFileSync(1, JSON.stringify(answer)));
