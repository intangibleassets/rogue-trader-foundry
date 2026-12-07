const gulp = require('gulp');
const prefix = require('gulp-autoprefixer');
const yaml = require("js-yaml");
const clean = require("gulp-clean");
const sass = require('gulp-sass')(require('sass'));
const fs = require("fs");
const path = require("path");
const zip = require("gulp-zip");

const util = require('util');
if (!util.isDate) {
  util.isDate = (d) => Object.prototype.toString.call(d) === '[object Date]';
}

const SYSTEM = JSON.parse(fs.readFileSync("src/system.json"));
const SYSTEM_SCSS = ["src/scss/**/*.scss"];
const STATIC_FILES = [
  "src/icons/**/*",
  "src/fonts/**/*",
  "src/module/**/*",
  "src/templates/**/*",
  "src/images/**/*",
  "src/*.json",
];
const PACK_SRC = "src/packs";
const BUILD_DIR = process.env.RT_BUILD_DIR || "build/rogue-trader";


function compilePacks(done) {
  const folders = fs.readdirSync(PACK_SRC).filter((file) => fs.statSync(path.join(PACK_SRC, file)).isDirectory());
  const outDir = path.resolve(__dirname, BUILD_DIR, "packs");
  fs.mkdirSync(outDir, { recursive: true });
  for (const folder of folders) {
    const docs = [];
    for (const file of fs.readdirSync(path.join(PACK_SRC, folder)).filter((f) => f.endsWith(".yml"))) {
      for (const doc of yaml.loadAll(fs.readFileSync(path.join(PACK_SRC, folder, file), "utf8"))) {
        if (!doc) continue;
        if (doc.prototypeToken) doc.prototypeToken.depth ??= 1;
        docs.push(doc);
      }
    }
    fs.writeFileSync(path.join(outDir, `${folder}.db`), docs.map((d) => JSON.stringify(d)).join(String.fromCharCode(10)) + (docs.length ? String.fromCharCode(10) : ""));
  }
  done();
}


function handleError(err) {
  console.log(err.toString());
  this.emit('end');
}

function compileScss() {
  let options = {
    outputStyle: 'expanded'
  };
  return gulp.src(SYSTEM_SCSS)
    .pipe(
      sass(options)
        .on('error', handleError)
    )
    .pipe(prefix({
      cascade: false
    }))
    .pipe(gulp.dest(BUILD_DIR + "/css"))
}
const css = gulp.series(compileScss);


function copyFiles() {
  const done = (stream) => new Promise((resolve, reject) => require("stream").finished(stream, (err) => (err ? reject(err) : resolve())));
  return Promise.all([
    done(gulp.src("LICENSE.txt").pipe(gulp.dest(BUILD_DIR))),
    done(gulp.src(STATIC_FILES, {base: "src",}).pipe(gulp.dest(BUILD_DIR))),
  ]);
}

function copyCode() {
  return gulp.src(["src/icons/**/*", "src/fonts/**/*", "src/module/**/*", "src/templates/**/*", "src/images/**/*"], { base: "src" }).pipe(gulp.dest(BUILD_DIR));
}


function assertPacksNotInUse() {
  const packsDir = path.join(BUILD_DIR, "packs");
  if (!fs.existsSync(packsDir)) return;
  for (const entry of fs.readdirSync(packsDir)) {
    const lock = path.join(packsDir, entry, "LOCK");
    if (!fs.existsSync(lock)) continue;
    try {
      fs.renameSync(lock, `${lock}.check`);
      fs.renameSync(`${lock}.check`, lock);
    } catch (err) {
      throw new Error(`The ${entry} compendium is open in a running Foundry world. Return to setup before building.`);
    }
  }
}

function cleanBuild() {
  assertPacksNotInUse();
  return gulp.src(`${BUILD_DIR}`, { allowEmpty: true }, { read: false }).pipe(clean({force: true}));
}

function watchUpdates() {
  return gulp.watch(STATIC_FILES, gulp.series(cleanBuild, compileScss, compilePacks, copyFiles));
}

function watchCopy() {
  return gulp.watch(STATIC_FILES, gulp.series(copyFiles));
}

function createArchive() {
  return gulp.src(`${BUILD_DIR}/**`)
      .pipe(zip(`rogue-trader-${SYSTEM.version}.zip`))
      .pipe(gulp.dest('./archive'));
}


exports.clean = gulp.series(cleanBuild);
exports.scss = gulp.series(compileScss);
exports.hot = gulp.series(compileScss, copyCode);
exports.packs = gulp.series(compilePacks);
exports.copy = gulp.series(copyFiles, watchCopy);
exports.build = gulp.series(cleanBuild, compileScss, copyFiles, compilePacks, createArchive);
exports.default = gulp.series(cleanBuild, compileScss, copyFiles, compilePacks, watchUpdates);
