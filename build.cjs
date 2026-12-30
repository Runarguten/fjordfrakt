const fs = require('node:fs');
const read = (p) => fs.readFileSync(p, 'utf8');
let page = read('index.html')
  .replace(/\?v=\d+/g, '')
  .replace(
    '<link rel="stylesheet" href="style.css">',
    () => '<style>' + read('style.css') + '</style>',
  );
for (const n of ['rules.js', 'app.js'])
  page = page.replace(
    '<script src="' + n + '"></script>',
    () => '<script>' + read(n) + '</script>',
  );
fs.writeFileSync(process.argv[2] || 'Fjordfrakt.html', page);
