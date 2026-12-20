import fs from 'fs';
import path from 'path';
import zlib from 'zlib';
import esbuild from 'esbuild';

const PLUGIN_ID = 'socInvestigations';
const ROOT = process.cwd();
const OUT_ROOT = path.join(ROOT, 'build', 'opensearch-dashboards', PLUGIN_ID);
const PUBLIC_OUT_DIR = path.join(OUT_ROOT, 'target', 'public');
const SERVER_OUT_DIR = path.join(OUT_ROOT, 'server');

function osdSharedDepsPlugin() {
  const virtualModules = {
    react: 'module.exports = window.__osdSharedDeps__.React;',
    'react-dom': 'module.exports = window.__osdSharedDeps__.ReactDom;',
    'react-dom/client':
      'var rd = window.__osdSharedDeps__.ReactDom; module.exports = { createRoot: rd.createRoot, hydrateRoot: rd.hydrateRoot };',
    '@elastic/eui': 'module.exports = window.__osdSharedDeps__.ElasticEui;',
    '@osd/i18n': 'module.exports = window.__osdSharedDeps__.OsdI18n;',
    '@osd/i18n/react': 'module.exports = window.__osdSharedDeps__.OsdI18nReact;',
    'react-router-dom':
      'module.exports = window.__osdSharedDeps__.ReactRouterDom;',
    lodash: 'module.exports = window.__osdSharedDeps__.Lodash;',
    moment: 'module.exports = window.__osdSharedDeps__.Moment;',
    rxjs: 'module.exports = window.__osdSharedDeps__.Rxjs;',
    '../../../src/core/public':
      'module.exports = { AppNavLinkStatus: { default: "default", hidden: "hidden", disabled: "disabled" } };',
    '../../src/core/public':
      'module.exports = { AppNavLinkStatus: { default: "default", hidden: "hidden", disabled: "disabled" } };',
  };

  return {
    name: 'osd-shared-deps',
    setup(build) {
      build.onResolve({ filter: /.*/ }, (args) => {
        if (Object.prototype.hasOwnProperty.call(virtualModules, args.path)) {
          return { path: args.path, namespace: 'osd-shared' };
        }
        return undefined;
      });
      build.onLoad({ filter: /.*/, namespace: 'osd-shared' }, (args) => ({
        contents: virtualModules[args.path],
        loader: 'js',
      }));
    },
  };
}

async function main() {
  fs.rmSync(path.join(ROOT, 'build'), { recursive: true, force: true });
  fs.mkdirSync(PUBLIC_OUT_DIR, { recursive: true });
  fs.mkdirSync(SERVER_OUT_DIR, { recursive: true });

  // 1. Browser bundle (target/public/socInvestigations.plugin.js)
  const publicBundlePath = path.join(PUBLIC_OUT_DIR, `${PLUGIN_ID}.plugin.js`);
  await esbuild.build({
    entryPoints: [path.join(ROOT, 'public', 'index.ts')],
    outfile: publicBundlePath,
    bundle: true,
    format: 'iife',
    globalName: '__socInvestigationsExports',
    jsx: 'transform',
    jsxFactory: 'React.createElement',
    jsxFragment: 'React.Fragment',
    platform: 'browser',
    target: 'es2020',
    minify: true,
    plugins: [osdSharedDepsPlugin()],
    footer: {
      js: `window.__osdBundles__.define("plugin/${PLUGIN_ID}/public", function () { return __socInvestigationsExports; });`,
    },
  });

  // Pre-compressed copies expected alongside OSD public bundles
  const rawBundle = fs.readFileSync(publicBundlePath);
  fs.writeFileSync(`${publicBundlePath}.gz`, zlib.gzipSync(rawBundle));
  fs.writeFileSync(`${publicBundlePath}.br`, zlib.brotliCompressSync(rawBundle));

  // 2. Server bundle (server/index.js)
  await esbuild.build({
    entryPoints: [path.join(ROOT, 'server', 'index.ts')],
    outfile: path.join(SERVER_OUT_DIR, 'index.js'),
    bundle: true,
    format: 'cjs',
    platform: 'node',
    target: 'node22',
    external: ['@osd/*'],
  });

  // 3. Manifest & minimal runtime package.json
  fs.copyFileSync(
    path.join(ROOT, 'opensearch_dashboards.json'),
    path.join(OUT_ROOT, 'opensearch_dashboards.json'),
  );
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
  const runtimePkg = {
    name: pkg.name,
    version: pkg.version,
    description: pkg.description,
    license: pkg.license,
    private: true,
  };
  fs.writeFileSync(
    path.join(OUT_ROOT, 'package.json'),
    JSON.stringify(runtimePkg, null, 2) + '\n',
  );

  console.log(
    `Built ${PLUGIN_ID} v${pkg.version}: public bundle ${(rawBundle.length / 1024).toFixed(1)} KB`,
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
