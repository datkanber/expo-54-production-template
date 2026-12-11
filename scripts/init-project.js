#!/usr/bin/env node
/* global __dirname */
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const readline = require('node:readline/promises');

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const OWNER_PATTERN = /^[a-zA-Z0-9][a-zA-Z0-9_-]*$/;
const SCHEME_PATTERN = /^[a-z][a-z0-9+.-]*$/;
const IOS_BUNDLE_PATTERN = /^[a-zA-Z][a-zA-Z0-9-]*(\.[a-zA-Z][a-zA-Z0-9-]*)+$/;
const ANDROID_PACKAGE_PATTERN = /^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*)+$/;
const SEMVER_PATTERN = /^\d+\.\d+\.\d+$/;

const PLACEHOLDER_VALUES = new Set([
  '[APP_NAME]',
  'app-slug',
  'expo-account-name',
  'app-scheme',
  'com.company.app',
]);

const toSlug = (input) =>
  String(input)
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'my-app';

const parseArgs = (argv) => {
  const options = {
    dryRun: false,
    help: false,
  };

  for (let index = 0; index < argv.length; index += 1) {
    const token = argv[index];

    if (token === '--dry-run') {
      options.dryRun = true;
      continue;
    }

    if (token === '--help' || token === '-h') {
      options.help = true;
      continue;
    }

    const nextValue = argv[index + 1];
    const assign = (key) => {
      if (nextValue === undefined || nextValue.startsWith('--')) {
        throw new Error(`Missing value for ${token}`);
      }
      options[key] = nextValue;
      index += 1;
    };

    switch (token) {
      case '--name':
        assign('name');
        break;
      case '--slug':
        assign('slug');
        break;
      case '--owner':
        assign('owner');
        break;
      case '--scheme':
        assign('scheme');
        break;
      case '--ios-bundle':
        assign('iosBundleIdentifier');
        break;
      case '--android-package':
        assign('androidPackage');
        break;
      case '--version':
        assign('version');
        break;
      default:
        throw new Error(`Unknown option: ${token}`);
    }
  }

  return options;
};

const validateIdentity = (identity) => {
  const errors = [];
  const name = String(identity.name ?? '').trim();
  const slug = String(identity.slug ?? '').trim();
  const owner = String(identity.owner ?? '').trim();
  const scheme = String(identity.scheme ?? '').trim();
  const iosBundleIdentifier = String(identity.iosBundleIdentifier ?? '').trim();
  const androidPackage = String(identity.androidPackage ?? '').trim();
  const version = String(identity.version ?? '').trim();

  if (!name || name.length > 60 || PLACEHOLDER_VALUES.has(name)) {
    errors.push('Application name must be 1-60 characters and cannot remain "[APP_NAME]".');
  }

  if (!SLUG_PATTERN.test(slug) || PLACEHOLDER_VALUES.has(slug)) {
    errors.push(
      'Slug must use lowercase letters, digits, and hyphens (e.g. "acme-mobile") and cannot remain "app-slug".',
    );
  }

  if (!OWNER_PATTERN.test(owner) || PLACEHOLDER_VALUES.has(owner)) {
    errors.push(
      'Expo owner must be a valid account/org name and cannot remain "expo-account-name".',
    );
  }

  if (!SCHEME_PATTERN.test(scheme) || PLACEHOLDER_VALUES.has(scheme)) {
    errors.push(
      'URL scheme must start with a lowercase letter (e.g. "acmemobile") and cannot remain "app-scheme".',
    );
  }

  if (
    !IOS_BUNDLE_PATTERN.test(iosBundleIdentifier) ||
    PLACEHOLDER_VALUES.has(iosBundleIdentifier)
  ) {
    errors.push(
      'iOS bundle identifier must use reverse-DNS notation (e.g. "com.acme.mobile") and cannot remain "com.company.app".',
    );
  }

  if (!ANDROID_PACKAGE_PATTERN.test(androidPackage) || PLACEHOLDER_VALUES.has(androidPackage)) {
    errors.push(
      'Android package must use lowercase reverse-DNS notation (e.g. "com.acme.mobile") and cannot remain "com.company.app".',
    );
  }

  if (!SEMVER_PATTERN.test(version)) {
    errors.push('Version must follow semantic versioning (e.g. "1.0.0").');
  }

  return {
    valid: errors.length === 0,
    errors,
    identity: {
      name,
      slug,
      owner,
      scheme,
      iosBundleIdentifier,
      androidPackage,
      version,
    },
  };
};

const applyProjectIdentity = (rootDir, rawIdentity, { dryRun = false } = {}) => {
  const validation = validateIdentity(rawIdentity);
  if (!validation.valid) {
    throw new Error(`Invalid project identity:\n- ${validation.errors.join('\n- ')}`);
  }

  const { identity } = validation;
  const identityPath = path.join(rootDir, 'app.identity.json');
  const packageJsonPath = path.join(rootDir, 'package.json');
  const maestroPath = path.join(rootDir, '.maestro', 'smoke-test.yaml');

  const nextIdentityContent = `${JSON.stringify(identity, null, 2)}\n`;
  const packageJson = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8'));
  const nextPackageJson = {
    ...packageJson,
    name: identity.slug,
    version: identity.version,
  };
  const nextPackageContent = `${JSON.stringify(nextPackageJson, null, 2)}\n`;

  const updatedFiles = ['app.identity.json', 'package.json'];
  let nextMaestroContent = null;

  if (fs.existsSync(maestroPath)) {
    const currentMaestro = fs.readFileSync(maestroPath, 'utf8');
    nextMaestroContent = currentMaestro.replace(
      /^appId:\s*.+$/m,
      `appId: ${identity.androidPackage}`,
    );
    updatedFiles.push('.maestro/smoke-test.yaml');
  }

  if (!dryRun) {
    fs.writeFileSync(identityPath, nextIdentityContent, 'utf8');
    fs.writeFileSync(packageJsonPath, nextPackageContent, 'utf8');
    if (nextMaestroContent !== null) {
      fs.writeFileSync(maestroPath, nextMaestroContent, 'utf8');
    }
  }

  return {
    dryRun,
    identity,
    updatedFiles,
  };
};

const printHelp = () => {
  console.log(`Usage: npm run setup -- [options]

Initialize app.identity.json, package.json, and .maestro/smoke-test.yaml for a new app.

Options:
  --name <string>              Display name (e.g. "Acme Mobile")
  --slug <string>              Expo & npm slug (e.g. "acme-mobile")
  --owner <string>             Expo account or organization
  --scheme <string>            Deep-link URL scheme (e.g. "acmemobile")
  --ios-bundle <string>        iOS bundle identifier (e.g. "com.acme.mobile")
  --android-package <string>   Android package name (e.g. "com.acme.mobile")
  --version <string>           Semantic version (default: current version)
  --dry-run                    Validate and preview without writing files
  -h, --help                   Show this help message`);
};

const promptForMissingValues = async (initial, defaults) => {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  const ask = async (label, fallback) => {
    const suffix = fallback ? ` [${fallback}]` : '';
    const answer = (await rl.question(`${label}${suffix}: `)).trim();
    return answer || fallback;
  };

  try {
    const name = initial.name ?? (await ask('Application name', ''));
    const suggestedSlug = toSlug(name);
    const slug = initial.slug ?? (await ask('Expo slug', suggestedSlug));
    const owner = initial.owner ?? (await ask('Expo owner / org', ''));
    const suggestedScheme = slug.replace(/-/g, '');
    const scheme = initial.scheme ?? (await ask('URL scheme', suggestedScheme));
    const suggestedBundle = `com.${owner.toLowerCase().replace(/[^a-z0-9]/g, '') || 'example'}.${slug.replace(/-/g, '')}`;
    const iosBundleIdentifier =
      initial.iosBundleIdentifier ?? (await ask('iOS bundle identifier', suggestedBundle));
    const androidPackage =
      initial.androidPackage ??
      (await ask('Android package name', iosBundleIdentifier.toLowerCase()));
    const version = initial.version ?? (await ask('Initial version', defaults.version || '1.0.0'));

    return {
      name,
      slug,
      owner,
      scheme,
      iosBundleIdentifier,
      androidPackage,
      version,
    };
  } finally {
    rl.close();
  }
};

const runCli = async (argv = process.argv.slice(2), rootDir = path.resolve(__dirname, '..')) => {
  const parsed = parseArgs(argv);
  if (parsed.help) {
    printHelp();
    return;
  }

  const identityPath = path.join(rootDir, 'app.identity.json');
  const currentIdentity = JSON.parse(fs.readFileSync(identityPath, 'utf8'));
  const hasAllRequiredFlags =
    Boolean(parsed.name) &&
    Boolean(parsed.slug) &&
    Boolean(parsed.owner) &&
    Boolean(parsed.scheme) &&
    Boolean(parsed.iosBundleIdentifier) &&
    Boolean(parsed.androidPackage);

  const nextIdentity = hasAllRequiredFlags
    ? {
        name: parsed.name,
        slug: parsed.slug,
        owner: parsed.owner,
        scheme: parsed.scheme,
        iosBundleIdentifier: parsed.iosBundleIdentifier,
        androidPackage: parsed.androidPackage,
        version: parsed.version ?? currentIdentity.version ?? '1.0.0',
      }
    : await promptForMissingValues(parsed, currentIdentity);

  const result = applyProjectIdentity(rootDir, nextIdentity, { dryRun: parsed.dryRun });
  const heading = result.dryRun
    ? 'Dry run passed. No files were modified.'
    : 'Project identity updated successfully.';

  console.log(`\n${heading}`);
  console.log(`Files: ${result.updatedFiles.join(', ')}`);
  console.log(JSON.stringify(result.identity, null, 2));
  console.log('\nRemaining manual steps before release:');
  console.log('- Replace icons and splash assets in assets/');
  console.log('- Run `npx expo config --type public` and `npm run validate`');
  console.log('- Link your Expo project with `eas init` when authorized');
  console.log('- Complete docs/PRIVACY_DATA_INVENTORY.md and docs/STORE_METADATA_TEMPLATE.md');
};

if (require.main === module) {
  runCli().catch((error) => {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  });
}

module.exports = {
  applyProjectIdentity,
  parseArgs,
  runCli,
  toSlug,
  validateIdentity,
};
