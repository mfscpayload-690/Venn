import process from 'node:process';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const SAMPLE_CVES = [
  {
    cveId: 'CVE-2024-6387',
    description:
      'Signal handler race condition in OpenSSH server (sshd) allowing unauthenticated remote code execution as root on glibc-based Linux systems.',
    cvssScore: 8.1,
    cvssVector: 'CVSS:3.1/AV:N/AC:H/PR:N/UI:N/S:U/C:H/I:H/A:H',
    publishedDate: new Date('2024-07-01T00:00:00Z'),
    isKnownExploited: true,
    exploitMaturity: 'ACTIVE_EXPLOITATION',
    pocUrl: 'https://github.com/7asecure/CVE-2024-6387-PoC',
    summaryEn: 'OpenSSH (RegreSSHion) unauthenticated RCE vulnerability in OpenSSH server.',
    remediationGuidance: 'Upgrade openssh-server to version 9.8p1 or apply vendor backported patch.',
    affectedProducts: JSON.stringify([
      { vendor: 'openssh', product: 'openssh', version: '9.7p1', type: 'a' },
      { vendor: 'ubuntu', product: 'linux', version: '24.04', type: 'o' },
    ]),
    references: JSON.stringify([
      { url: 'https://www.qualys.com/2024/07/01/cve-2024-6387/regresshion.txt', type: 'exploit' },
      { url: 'https://ubuntu.com/security/CVE-2024-6387', type: 'vendor_fix' },
    ]),
  },
  {
    cveId: 'CVE-2024-3094',
    description:
      'Malicious code backdoor discovered in XZ Utils versions 5.6.0 and 5.6.1 affecting liblzma in SSH authentication.',
    cvssScore: 10.0,
    cvssVector: 'CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:C/C:H/I:H/A:H',
    publishedDate: new Date('2024-03-29T00:00:00Z'),
    isKnownExploited: true,
    exploitMaturity: 'ACTIVE_EXPLOITATION',
    pocUrl: 'https://github.com/xz-backdoor/analysis',
    summaryEn: 'Critical supply chain backdoor in XZ Utils / liblzma enabling unauthorized SSH bypass.',
    remediationGuidance: 'Downgrade xz-utils to 5.4.x immediately or rebuild system packages.',
    affectedProducts: JSON.stringify([
      { vendor: 'tukaani', product: 'xz', version: '5.6.0', type: 'a' },
      { vendor: 'tukaani', product: 'xz', version: '5.6.1', type: 'a' },
    ]),
    references: JSON.stringify([
      {
        url: 'https://www.cisa.gov/news-events/alerts/2024/03/29/reported-supply-chain-compromise-affecting-xz-utils',
        type: 'vendor_fix',
      },
    ]),
  },
  {
    cveId: 'CVE-2024-1234',
    description:
      'PostgreSQL buffer overflow in query execution engine when parsing complex JSONB query operators.',
    cvssScore: 8.8,
    cvssVector: 'CVSS:3.1/AV:N/AC:L/PR:L/UI:N/S:U/C:H/I:H/A:H',
    publishedDate: new Date('2024-06-15T00:00:00Z'),
    isKnownExploited: false,
    exploitMaturity: 'POC_AVAILABLE',
    pocUrl: 'https://github.com/example/cve-2024-1234-poc',
    summaryEn:
      'PostgreSQL JSONB query operator vulnerability leading to potential denial of service or arbitrary code execution.',
    remediationGuidance: 'Upgrade PostgreSQL to 14.12, 15.7, or 16.3.',
    affectedProducts: JSON.stringify([
      { vendor: 'postgresql', product: 'postgresql', version: '14.2', type: 'a' },
      { vendor: 'postgresql', product: 'postgresql', version: '14.10', type: 'a' },
    ]),
    references: JSON.stringify([
      { url: 'https://www.postgresql.org/about/news/security-update-2024-06/', type: 'vendor_fix' },
    ]),
  },
  {
    cveId: 'CVE-2024-21626',
    description:
      'runc process.cwd container breakout vulnerability allowing attackers to leak file descriptors and access host filesystem.',
    cvssScore: 8.6,
    cvssVector: 'CVSS:3.1/AV:L/AC:L/PR:N/UI:N/S:C/C:H/I:H/A:H',
    publishedDate: new Date('2024-01-31T00:00:00Z'),
    isKnownExploited: true,
    exploitMaturity: 'FUNCTIONAL',
    pocUrl: 'https://github.com/opencontainers/runc/security/advisories/GHSA-xr7r-f8xq-f88w',
    summaryEn: 'Container breakout in runc / Docker runtime leading to host file system compromise.',
    remediationGuidance: 'Update runc to 1.1.12 or Docker Engine to 25.0.2.',
    affectedProducts: JSON.stringify([
      { vendor: 'docker', product: 'docker', version: '24.0.7', type: 'a' },
      { vendor: 'opencontainers', product: 'runc', version: '1.1.11', type: 'a' },
    ]),
    references: JSON.stringify([
      { url: 'https://github.com/opencontainers/runc/releases/tag/v1.1.12', type: 'vendor_fix' },
    ]),
  },
  {
    cveId: 'CVE-2024-9999',
    description:
      'Nginx HTTP/3 QUIC stream handling denial of service vulnerability leading to worker process crash.',
    cvssScore: 7.5,
    cvssVector: 'CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:N/I:N/A:H',
    publishedDate: new Date('2024-05-10T00:00:00Z'),
    isKnownExploited: false,
    exploitMaturity: 'POC_AVAILABLE',
    pocUrl: null,
    summaryEn: 'Nginx HTTP/3 stream handling buffer exhaustion crash.',
    remediationGuidance: 'Upgrade Nginx to 1.26.1 or disable http3 module.',
    affectedProducts: JSON.stringify([{ vendor: 'nginx', product: 'nginx', version: '1.24.0', type: 'a' }]),
    references: JSON.stringify([
      { url: 'https://nginx.org/en/security_advisories.html', type: 'vendor_fix' },
    ]),
  },
];

async function main() {
  console.log('[SEED] Seeding database...');

  // 1. Create default dev user
  const devUser = await prisma.user.upsert({
    where: { email: 'dev@example.com' },
    update: {},
    create: {
      email: 'dev@example.com',
      name: 'Venn Dev User',
      githubId: 'dev-user-001',
      githubLogin: 'venndev',
      githubAvatar: 'https://avatars.githubusercontent.com/u/9919?v=4',
      tier: 'pro',
    },
  });

  console.log(`[SEED] Created dev user: ${devUser.email} (${devUser.id})`);

  // 2. Create sample watchlists
  const prodWatchlist = await prisma.watchlist.upsert({
    where: {
      userId_name: {
        userId: devUser.id,
        name: 'Production Core Stack',
      },
    },
    update: {},
    create: {
      userId: devUser.id,
      name: 'Production Core Stack',
      description: 'Production infrastructure servers running PostgreSQL, OpenSSH, and Nginx.',
      minCvssScore: 7.0,
      alertOnKevOnly: false,
      products: JSON.stringify([
        { vendor: 'postgresql', product: 'postgresql', versions: ['14.*'], type: 'database' },
        { vendor: 'openssh', product: 'openssh', versions: ['9.*'], type: 'app' },
        { vendor: 'nginx', product: 'nginx', versions: ['1.24.*'], type: 'webserver' },
        { vendor: 'docker', product: 'docker', versions: ['24.*'], type: 'container' },
      ]),
    },
  });

  console.log(`[SEED] Created watchlist: ${prodWatchlist.name}`);

  // 3. Seed CVEs
  for (const vuln of SAMPLE_CVES) {
    await prisma.vulnerability.upsert({
      where: { cveId: vuln.cveId },
      update: { ...vuln },
      create: { ...vuln, feedSourceId: 'seed' },
    });
  }

  console.log(`[SEED] Seeded ${SAMPLE_CVES.length} sample vulnerabilities`);

  // 4. Update Feed Metadata
  await prisma.feedMetadata.upsert({
    where: { feedSource: 'seed' },
    update: { lastSyncTime: new Date(), lastSyncStatus: 'success', entriesAdded: SAMPLE_CVES.length },
    create: {
      feedSource: 'seed',
      lastSyncTime: new Date(),
      lastSyncStatus: 'success',
      entriesAdded: SAMPLE_CVES.length,
    },
  });

  console.log('[SEED] Database seeding complete! 🎉');
}

main()
  .catch((e) => {
    console.error('[SEED] Error seeding database:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
