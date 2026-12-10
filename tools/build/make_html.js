#!/usr/bin/env node
// Runs `dendrynexus make-html` with the source files in a fixed order.
//
// dendrynexus reads every file under source/ at once and adds each one to the
// list as soon as its read finishes, so the order of the scenes in
// out/game.json follows file sizes and disk timing, and changes from one build
// to the next. The engine draws cards and resolves go-to in that order, so a
// seeded playtest (SEED=n) could give different games on two builds of the
// same source. Sorting the files by path before they are compiled makes the
// build, and so every seeded result, reproducible.
//
// usage: node tools/build/make_html.js [make-html options]   (npm run build)
'use strict';
const path = require('path');

const ROOT = path.join(__dirname, '..', '..');
const DENDRY = path.dirname(require.resolve('dendrynexus/package.json', { paths: [ROOT] }));
const utils = require(path.join(DENDRY, 'lib', 'cli', 'utils'));

const fetchContent = utils.fetchContent;
utils.fetchContent = function (diry, callback) {
  fetchContent(diry, function (err, files) {
    if (err) return callback(err);
    // Compare forward-slash paths as plain strings, so the order is the same on every platform and locale.
    const key = (f) => path.relative(diry, f.name).split(path.sep).join('/');
    files.sort((a, b) => (key(a) < key(b) ? -1 : key(a) > key(b) ? 1 : 0));
    callback(null, files);
  });
};

require(path.join(DENDRY, 'lib', 'cli', 'cmd', 'make-html'));
const cmd = utils.Command.commandMap['make-html'];
const { ArgumentParser } = require(require.resolve('argparse', { paths: [DENDRY] }));
const parser = new ArgumentParser({ prog: 'make_html.js' });
cmd.createArgumentParser(parser.addSubparsers({ dest: 'command' }));
const args = parser.parseArgs(['make-html'].concat(process.argv.slice(2)));
// Always compile: an out/game.json from a build without this sort would otherwise be kept as up to date.
args.force = true;
cmd.run(args, function (err) {
  if (err) {
    console.error(err.toString());
    process.exitCode = 1;
  }
});
