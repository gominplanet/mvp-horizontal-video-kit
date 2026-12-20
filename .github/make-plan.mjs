// Writes the test review's plan the way Claude would: cut the false start, two cards, one B-roll shot on its words, one thumbnail.
import fs from 'node:fs';
import path from 'node:path';
const P = process.argv[2], W = JSON.parse(fs.readFileSync(path.join(P, 'footage', '.index', 'my-review', 'words.json'), 'utf8')).words, f = path.join(P, 'edits', 'lunch-box-b0test1234', 'plan.json'), plan = JSON.parse(fs.readFileSync(f, 'utf8'));
const at = (word, n = 1) => { const x = W.filter((w) => w.text.toLowerCase().replace(/[^a-z]/g, '') === word)[n - 1]; if (!x) throw new Error(`"${word}" (${n}) was not heard`); return x; };
const weeks = at('now'), really = [at('really', 1), at('really', 2)], second = W[W.indexOf(really[1]) - 1];
plan.keep = [{from: plan.keep[0].from, to: weeks.end}, {from: second.start, to: plan.keep[0].to, why: 'said again'}];
plan.cards = [{text: 'Steel spoon included', at: at('steel').start, for: 3}, {text: 'Three compartments', at: at('three').start, for: 3}];
plan.broll = [{file: 'broll/SPOON.mp4', in: 1, at: at('small').start - 0.4, for: 2, shows: 'the spoon', words: 'small steel spoon'}];
plan.facts = [{card: 'all', source: 'made up for this test'}];
fs.writeFileSync(f, JSON.stringify(plan, null, 2));
fs.writeFileSync(path.join(path.dirname(f), 'thumbs.json'), JSON.stringify({thumbs: [{at: 5, items: [{kind: 'title', x: 56, y: 80, w: 720, lines: [{t: 'BEST LUNCH'}, {t: 'BOX?!', w: 420, c: 'yellow'}]}]}]}));
