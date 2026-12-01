// Produce the stand-alone exhibition copy from the same files the dashboard serves.
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const pages = path.join(root, 'frontend', 'src', 'pages');
const output = path.join(root, 'outputs', 'KAVACH-3D');
const readAsset = (file, encoding) => fs.readFileSync(path.resolve(pages, file), encoding);
const license = readAsset('../assets/vendor/three/LICENSE', 'utf8');
fs.mkdirSync(output, { recursive: true });
const editions = {
  'rail-simulator.html': 'Kavach Railway Simulator.html',
  'rail-corridor.html': 'Kavach Corridor Dispatch.html'
};
for (const [sourcePage, fileName] of Object.entries(editions)) {
  const scripts = [];
  let html = readAsset(sourcePage, 'utf8');
  html = html.replace(/<script defer src="([^"]+)"><\/script>/g, (_, file) => {
    const source = readAsset(file, 'utf8').replace(/<\/script/gi, '<\\/script');
    scripts.push('<script>\n' + source + '\n</script>');
    return '';
  });
  html = html.replace(/<link rel="stylesheet" href="([^"]+)">/g, (_, file) =>
    '<style>\n' + readAsset(file, 'utf8') + '\n</style>');
  html = html.replace(/href="([^"]+\.glb)"/, (_, file) =>
    'href="data:model/gltf-binary;base64,' + readAsset(file).toString('base64') + '"');
  html = html.replace(/<a class="wordmark"[^>]+>([\s\S]*?)<\/a>/,
    '<span class="wordmark" aria-label="Project Kavach">$1</span>');
  html = html.replace(/<a href="dashboard\.html" class="nav-link">[\s\S]*?<\/a>/, '');
  html = html.replace(/href="(rail-(?:simulator|corridor)\.html)"/g, (_, name) =>
    'href="' + editions[name] + '"');
  html = html.replace('</body>', () => '<!--\nThree.js\n' + license + '\n-->\n' + scripts.join('\n') + '\n</body>');
  const file = path.join(output, fileName);
  fs.writeFileSync(file, html);
  console.log(file);
}
