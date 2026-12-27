// node test/soak-table.js FILE.json...: means per half hour of what soak.js saved
const fs = require('fs');
for (const f of process.argv.slice(2)) {
  const film = JSON.parse(fs.readFileSync(f, 'utf8'));
  console.log(`\n${f}  (${film.length * 5 - 5} min in ${film[film.length - 1].real} s)\n   min | bottom: mean  sd  top low hills change | box: mean  sd  top hills change | grains`);
  for (let k = 0; k < film.length; k += 6) {
    const part = film.slice(k, k + 6), av = (g) => (part.reduce((a, p) => a + (g(p) || 0), 0) / part.length).toFixed(1).padStart(6);
    console.log(String(part[0].m).padStart(6), '|', ...['mean', 'sd', 'top', 'low', 'hills', 'change'].map((q) => av((p) => p.ground[q])), '|', ...['mean', 'sd', 'top', 'hills', 'change'].map((q) => av((p) => p.drift[q])), '|', av((p) => p.grains));
  }
}
