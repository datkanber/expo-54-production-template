interface NodeFs {
  mkdirSync: (targetPath: string, options?: { recursive?: boolean }) => void;
  mkdtempSync: (prefix: string) => string;
  readFileSync: (targetPath: string, encoding: 'utf8') => string;
  rmSync: (targetPath: string, options?: { recursive?: boolean; force?: boolean }) => void;
  writeFileSync: (targetPath: string, data: string) => void;
}

interface NodeOs {
  tmpdir: () => string;
}

interface NodePath {
  join: (...segments: string[]) => string;
}

interface IdentityInput {
  name: string;
  slug: string;
  owner: string;
  scheme: string;
  iosBundleIdentifier: string;
  androidPackage: string;
  version: string;
}

interface InitProjectModule {
  applyProjectIdentity: (
    rootDir: string,
    rawIdentity: IdentityInput,
    options?: { dryRun?: boolean },
  ) => { dryRun: boolean; identity: IdentityInput; updatedFiles: string[] };
  parseArgs: (argv: string[]) => Record<string, string | boolean>;
  toSlug: (input: string) => string;
  validateIdentity: (identity: IdentityInput) => {
    valid: boolean;
    errors: string[];
    identity: IdentityInput;
  };
}

// eslint-disable-next-line @typescript-eslint/no-require-imports
const fs = require('node:fs') as NodeFs;
// eslint-disable-next-line @typescript-eslint/no-require-imports
const os = require('node:os') as NodeOs;
// eslint-disable-next-line @typescript-eslint/no-require-imports
const path = require('node:path') as NodePath;
// eslint-disable-next-line @typescript-eslint/no-require-imports
const initProject = require('../../scripts/init-project.js') as InitProjectModule;

const validIdentity: IdentityInput = {
  name: 'Acme Mobile',
  slug: 'acme-mobile',
  owner: 'acme-org',
  scheme: 'acmemobile',
  iosBundleIdentifier: 'com.acme.mobile',
  androidPackage: 'com.acme.mobile',
  version: '1.0.0',
};

describe('scripts/init-project.js', () => {
  it('converts arbitrary display names into lowercase hyphenated slugs', () => {
    expect(initProject.toSlug('  Acme Mobile App! ')).toBe('acme-mobile-app');
  });

  it('parses CLI flags and rejects unknown options', () => {
    expect(
      initProject.parseArgs(['--name', 'Acme Mobile', '--slug', 'acme-mobile', '--dry-run']),
    ).toEqual({
      dryRun: true,
      help: false,
      name: 'Acme Mobile',
      slug: 'acme-mobile',
    });

    expect(() => initProject.parseArgs(['--unknown'])).toThrow('Unknown option: --unknown');
  });

  it('rejects template placeholders and malformed native identifiers', () => {
    const result = initProject.validateIdentity({
      name: '[APP_NAME]',
      slug: 'Invalid Slug',
      owner: 'expo-account-name',
      scheme: '9bad',
      iosBundleIdentifier: 'com.company.app',
      androidPackage: 'Com.Invalid.Pkg',
      version: 'v1',
    });

    expect(result.valid).toBe(false);
    expect(result.errors).toHaveLength(7);
  });

  it('supports dry-run without modifying files and writes identity updates when confirmed', () => {
    const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'expo-template-cli-'));

    try {
      fs.mkdirSync(path.join(tempDir, '.maestro'), { recursive: true });
      fs.writeFileSync(
        path.join(tempDir, 'app.identity.json'),
        JSON.stringify({ name: '[APP_NAME]', slug: 'app-slug', version: '1.0.0' }, null, 2),
      );
      fs.writeFileSync(
        path.join(tempDir, 'package.json'),
        JSON.stringify({ name: 'app-slug', version: '1.0.0', private: true }, null, 2),
      );
      fs.writeFileSync(
        path.join(tempDir, '.maestro', 'smoke-test.yaml'),
        'appId: com.company.app\n---\n- launchApp\n',
      );

      const dryRunResult = initProject.applyProjectIdentity(tempDir, validIdentity, {
        dryRun: true,
      });
      expect(dryRunResult.dryRun).toBe(true);
      expect(
        JSON.parse(fs.readFileSync(path.join(tempDir, 'app.identity.json'), 'utf8')),
      ).toMatchObject({ name: '[APP_NAME]' });

      const writeResult = initProject.applyProjectIdentity(tempDir, validIdentity, {
        dryRun: false,
      });
      expect(writeResult.updatedFiles).toEqual([
        'app.identity.json',
        'package.json',
        '.maestro/smoke-test.yaml',
      ]);

      expect(JSON.parse(fs.readFileSync(path.join(tempDir, 'app.identity.json'), 'utf8'))).toEqual(
        validIdentity,
      );
      expect(JSON.parse(fs.readFileSync(path.join(tempDir, 'package.json'), 'utf8'))).toMatchObject(
        {
          name: 'acme-mobile',
          version: '1.0.0',
        },
      );
      expect(fs.readFileSync(path.join(tempDir, '.maestro', 'smoke-test.yaml'), 'utf8')).toContain(
        'appId: com.acme.mobile',
      );
    } finally {
      fs.rmSync(tempDir, { recursive: true, force: true });
    }
  });
});
