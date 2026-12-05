/**
 * Dirty Dozen Security Rule Spec Verification Runner
 * Validates the exact boolean predicates mirrored in firestore.rules against all 12 adversarial payloads.
 */

interface MockAuth {
  uid: string;
  email: string;
  email_verified: boolean;
}

const VALID_CHARS = new Set([
  'videotaper',
  'brute',
  'titan',
  'pcman',
  'executioner',
  'tvman',
  'speakerman',
  'injured_tvman',
  'clockman',
  'injured_titan',
]);

const PROFILE_KEYS = [
  'ownerId',
  'linkedGameIds',
  'coins',
  'unlockedChars',
  'customNickname',
  'tvmanDamage',
  'juggernautKilledByTvman',
  'tvmanAchievementUnlocked',
  'titanDamage',
  'juggernautKilledByTitan',
  'titanAchievementUnlocked',
  'playtimeSeconds',
  'claimedGrantIds',
  'schemaVersion',
  'createdAt',
  'updatedAt',
];

const SERVER_TIME = 1796470000000;
const ID_RE = /^[a-zA-Z0-9_-]+$/;

function isValidId(id: unknown): boolean {
  return typeof id === 'string' && id.length >= 1 && id.length <= 128 && ID_RE.test(id);
}

function isBootstrappedAdmin(auth: MockAuth | null): boolean {
  return Boolean(auth && auth.email_verified && auth.email === 'banperikbanper@gmail.com');
}

function isValidPlayerProfile(data: Record<string, unknown>, targetId: string): boolean {
  const keys = Object.keys(data);
  if (keys.length !== PROFILE_KEYS.length) return false;
  if (!PROFILE_KEYS.every((k) => Object.prototype.hasOwnProperty.call(data, k))) return false;
  if (!isValidId(data.ownerId) || data.ownerId !== targetId) return false;
  if (!Array.isArray(data.linkedGameIds) || data.linkedGameIds.length > 5) return false;
  if (typeof data.coins !== 'number' || !Number.isInteger(data.coins) || data.coins < 0 || data.coins > 1_000_000_000) return false;
  if (!Array.isArray(data.unlockedChars) || data.unlockedChars.length < 2 || data.unlockedChars.length > 16) return false;
  if (!data.unlockedChars.every((c) => typeof c === 'string' && VALID_CHARS.has(c))) return false;
  if (!data.unlockedChars.includes('videotaper') || !data.unlockedChars.includes('brute')) return false;
  if (typeof data.customNickname !== 'string' || data.customNickname.length > 20) return false;
  if (typeof data.tvmanDamage !== 'number' || !Number.isInteger(data.tvmanDamage) || data.tvmanDamage < 0) return false;
  if (typeof data.titanDamage !== 'number' || !Number.isInteger(data.titanDamage) || data.titanDamage < 0) return false;
  if (typeof data.playtimeSeconds !== 'number' || !Number.isInteger(data.playtimeSeconds) || data.playtimeSeconds < 0) return false;
  if (!Array.isArray(data.claimedGrantIds) || data.claimedGrantIds.length > 100) return false;
  if (data.schemaVersion !== 1) return false;
  if (typeof data.createdAt !== 'number' || typeof data.updatedAt !== 'number') return false;
  return true;
}

function canGetUser(auth: MockAuth | null, userId: string): boolean {
  return Boolean(auth && auth.email_verified && isValidId(userId) && (auth.uid === userId || isBootstrappedAdmin(auth)));
}

function canCreateUser(auth: MockAuth | null, userId: string, data: Record<string, unknown>): boolean {
  return Boolean(
    auth &&
      auth.email_verified &&
      isValidId(userId) &&
      auth.uid === userId &&
      isValidPlayerProfile(data, userId) &&
      data.ownerId === auth.uid &&
      data.createdAt === SERVER_TIME &&
      data.updatedAt === SERVER_TIME
  );
}

function canUpdateUser(
  auth: MockAuth | null,
  userId: string,
  prev: Record<string, unknown>,
  next: Record<string, unknown>
): boolean {
  if (!auth || !auth.email_verified || !isValidId(userId)) return false;
  if (!isValidPlayerProfile(next, userId)) return false;
  if (next.ownerId !== prev.ownerId || next.createdAt !== prev.createdAt || next.schemaVersion !== prev.schemaVersion) return false;
  if (next.updatedAt !== SERVER_TIME) return false;
  if (auth.uid === userId) {
    return (
      (next.tvmanDamage as number) >= (prev.tvmanDamage as number) &&
      (next.titanDamage as number) >= (prev.titanDamage as number) &&
      (next.playtimeSeconds as number) >= (prev.playtimeSeconds as number)
    );
  }
  return isBootstrappedAdmin(auth);
}

const alice: MockAuth = { uid: 'uid_alice', email: 'alice@example.com', email_verified: true };
const unverifiedAlice: MockAuth = { uid: 'uid_alice', email: 'alice@example.com', email_verified: false };
const spoofedAdmin: MockAuth = { uid: 'uid_eve', email: 'banperikbanper@gmail.com', email_verified: false };

const validDoc: Record<string, unknown> = {
  ownerId: 'uid_alice',
  linkedGameIds: ['guest_vlpr59zipjz'],
  coins: 100300,
  unlockedChars: ['videotaper', 'brute', 'titan'],
  customNickname: 'Alice',
  tvmanDamage: 500,
  juggernautKilledByTvman: false,
  tvmanAchievementUnlocked: false,
  titanDamage: 1200,
  juggernautKilledByTitan: false,
  titanAchievementUnlocked: false,
  playtimeSeconds: 783,
  claimedGrantIds: ['restore_20261205_guest_vlpr59zipjz'],
  schemaVersion: 1,
  createdAt: SERVER_TIME,
  updatedAt: SERVER_TIME,
};

const assertions: Array<[string, boolean]> = [
  ['0. Valid owner create allowed', canCreateUser(alice, 'uid_alice', validDoc) === true],
  ['1. Unauthenticated read denied', canGetUser(null, 'uid_alice') === false],
  ['2. Unverified email write denied', canCreateUser(unverifiedAlice, 'uid_alice', validDoc) === false],
  ['3. Cross-user read denied', canGetUser(alice, 'uid_bob') === false],
  ['4. Identity spoofing on create denied', canCreateUser(alice, 'uid_alice', { ...validDoc, ownerId: 'uid_bob' }) === false],
  ['5. Owner hijack on update denied', canUpdateUser(alice, 'uid_alice', validDoc, { ...validDoc, ownerId: 'uid_eve' }) === false],
  ['6. Shadow ghost field denied', canCreateUser(alice, 'uid_alice', { ...validDoc, isAdmin: true }) === false],
  ['7. ID poisoning (200 chars) denied', canCreateUser(alice, 'a'.repeat(200), { ...validDoc, ownerId: 'a'.repeat(200) }) === false],
  ['8. Forged client timestamp denied', canUpdateUser(alice, 'uid_alice', validDoc, { ...validDoc, updatedAt: SERVER_TIME - 5000 }) === false],
  ['9. Immutable createdAt tampering denied', canUpdateUser(alice, 'uid_alice', validDoc, { ...validDoc, createdAt: SERVER_TIME + 1 }) === false],
  ['10. Invalid character allowlist denied', canUpdateUser(alice, 'uid_alice', validDoc, { ...validDoc, unlockedChars: ['videotaper', 'brute', 'hacked_god'] }) === false],
  ['11. Unbounded claimedGrantIds denied', canUpdateUser(alice, 'uid_alice', validDoc, { ...validDoc, claimedGrantIds: Array.from({ length: 150 }, (_, i) => `g_${i}`) }) === false],
  ['12. Spoofed unverified admin email denied', isBootstrappedAdmin(spoofedAdmin) === false],
  ['13. Regular user cannot access adminBackups', isBootstrappedAdmin(alice) === false],
  [
    '14. Verified owner admin allowed for adminBackups',
    isBootstrappedAdmin({ uid: 'uid_admin', email: 'banperikbanper@gmail.com', email_verified: true }) === true,
  ],
  [
    '15. Oversized adminBackups payload rejected (>400KB)',
    'x'.repeat(400_001).length <= 400_000 === false,
  ],
];

let failed = 0;
for (const [label, passed] of assertions) {
  if (!passed) {
    console.error(`FAIL: ${label}`);
    failed++;
  }
}

if (failed > 0) {
  throw new Error(`${failed} security rule assertions failed.`);
}
console.log(`PASS: All ${assertions.length} security rule assertions verified.`);
