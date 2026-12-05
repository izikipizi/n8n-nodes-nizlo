const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const { cpSync, mkdirSync, mkdtempSync, readFileSync, symlinkSync } = require('node:fs');
const { createRequire } = require('node:module');
const { tmpdir } = require('node:os');
const { join } = require('node:path');

async function main() {
  const packageDirectory = process.argv[2];
  const expectedN8nVersion = process.argv[3];
  assert(packageDirectory && expectedN8nVersion, 'Expected a packed node directory and runtime version');

  const runtime = '/usr/local/lib/node_modules/n8n';
  const runtimeManifest = JSON.parse(readFileSync(join(runtime, 'package.json'), 'utf8'));
  assert.equal(runtimeManifest.version, expectedN8nVersion);
  const requireFromRuntime = createRequire(join(runtime, 'package.json'));
  const { PackageDirectoryLoader } = requireFromRuntime('n8n-core');

  const directory = join(mkdtempSync(join(tmpdir(), 'nizlo-node-')), 'package');
  cpSync(packageDirectory, directory, { recursive: true });
  mkdirSync(join(directory, 'node_modules'));
  symlinkSync(
    join(runtime, 'node_modules', 'n8n-workflow'),
    join(directory, 'node_modules', 'n8n-workflow'),
    'dir',
  );

  const loader = new PackageDirectoryLoader(directory);
  await loader.loadAll();
  assert.equal(loader.packageName, 'n8n-nodes-nizlo');
  assert.deepEqual(Object.keys(loader.known.nodes), ['nizlo']);
  assert.deepEqual(Object.keys(loader.known.credentials), ['nizloApi']);
  assert.equal(loader.types.nodes.find(({ name }) => name === 'nizlo')?.version, 1);

  const examples = ['active-critical-alerts.json', 'offline-windows-endpoints.json'];
  for (const example of examples) {
    const workflow = JSON.parse(readFileSync(join(directory, 'examples', example), 'utf8'));
    const [node] = workflow.nodes.filter(({ type }) => type === 'n8n-nodes-nizlo.nizlo');
    assert(node, example);
    assert.equal(node.typeVersion, 1);
    assert.equal(workflow.active, false);
    assert.equal(node.credentials, undefined);
  }

  const cliVersion = execFileSync('n8n', ['--version'], { encoding: 'utf8' }).trim();
  assert.equal(cliVersion, expectedN8nVersion);
  console.log(JSON.stringify({
    n8nVersion: cliVersion,
    node: 'n8n-nodes-nizlo.nizlo',
    credential: 'nizloApi',
    inactiveExamples: examples.length,
  }));
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
