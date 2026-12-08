import type { Grade, PublicUser } from '../types.ts';

export interface SeedUserRecord extends PublicUser {
  passwordHash: string;
}

const DEFAULT_SEED_STUDENTS: SeedUserRecord[] = [
  {
    id: 'stu-seed-giabao',
    username: 'Giabao',
    fullName: 'Đinh Văn Gia Bảo',
    role: 'student',
    grade: 1 as Grade,
    className: '1B',
    passwordHash:
      'f9dd91b53d70c8e6cf9cd474590283a6:5755b4d80817b2f02f559767a31132dfaf2ed3a3af4fcf57fcde8c6821f6b441',
    stars: 0,
    badges: [],
    createdAt: '2026-12-08T00:00:00.000Z',
  },
  {
    id: 'stu-seed-tomcua',
    username: 'tomcua',
    fullName: 'Nguyễn Đăng Khoa',
    role: 'student',
    grade: 2 as Grade,
    className: '1C',
    passwordHash:
      'e5cc6ab8eef6d5ca8e6e49e1e824522c:86ef536eafa232c2d8be5379deb540f8111d60457ebb2833669cfc9d4846218f',
    stars: 0,
    badges: [],
    createdAt: '2026-12-08T00:00:00.000Z',
  },
  {
    id: 'stu-seed-minhhoang',
    username: 'Minhhoang',
    fullName: 'Nguyễn Minh Hoàng',
    role: 'student',
    grade: 2 as Grade,
    className: '2A',
    passwordHash:
      'd43eb13c3b81b6779a294829b444040f:b175b06a76651368172482d65d00c9fb844455354f6c507b128bdf6a39e280bf',
    stars: 0,
    badges: [],
    createdAt: '2026-12-08T00:00:00.000Z',
  },
  {
    id: 'stu-seed-tuanphong',
    username: 'tuanphong',
    fullName: 'Trần Đức Tuấn Phong',
    role: 'student',
    grade: 1 as Grade,
    className: '1B',
    passwordHash:
      '7d0827fcb69e9ba23859ef038a5acc9a:be0eb3495ceb605cf27c39ec5c7e435b5a8f4c07f804bae4bc6300fc221b8da9',
    stars: 0,
    badges: [],
    createdAt: '2026-12-08T00:00:00.000Z',
  },
  {
    id: 'stu-seed-tanphat',
    username: 'tanphat',
    fullName: 'Lê Văn Tấn Phát',
    role: 'student',
    grade: 1 as Grade,
    className: '1B',
    passwordHash:
      'f92c80b21a48c139b63d8201c43c69ee:12c02b2e18dc5dea5821296f4ba31c0276cac887e192cd33b2f1fd08e5f5c63c',
    stars: 0,
    badges: [],
    createdAt: '2026-12-08T00:00:00.000Z',
  },
  {
    id: 'stu-seed-congsang',
    username: 'congsang',
    fullName: 'Bùi Công Sáng',
    role: 'student',
    grade: 2 as Grade,
    className: '2C',
    passwordHash:
      'f0cfe8a97570e77bd15e5ee10a4c5dc8:98f93a06aef1e29db4f175da8420b5ec466505f72ad6337a793e87a282243bae',
    stars: 0,
    badges: [],
    createdAt: '2026-12-08T00:00:00.000Z',
  },
  {
    id: 'stu-seed-phucnguyen',
    username: 'phucnguyen',
    fullName: 'Nguyễn Khắc Phúc Nguyên',
    role: 'student',
    grade: 1 as Grade,
    className: '1G',
    passwordHash:
      'e78046ec3ece1249d3cf50f5682c5f99:33bd10a3339d1afdb909b36aa8f397b22570b3bb632a4e55ebcb2ec0371f4b6a',
    stars: 0,
    badges: [],
    createdAt: '2026-12-08T00:00:00.000Z',
  },
  {
    id: 'stu-seed-lephong',
    username: 'lephong',
    fullName: 'Lê Văn Phong',
    role: 'student',
    grade: 1 as Grade,
    className: '1D',
    passwordHash:
      '7e12af127e332e9703d95b219f81c344:dc812e2f7bbf4a7ccaddc69ec190886132d10969116d1fe11e061528b5dfe5cf',
    stars: 0,
    badges: [],
    createdAt: '2026-12-08T00:00:00.000Z',
  },
  {
    id: 'stu-seed-anduyen',
    username: 'anduyen',
    fullName: 'Phạm An Duyên',
    role: 'student',
    grade: 3 as Grade,
    className: '3B',
    passwordHash:
      'b93a34bbf254161746f67a27ab7ff905:5675869ba1bf09631e1d02fdb2fa1b73984e78796e28bf0fa3d4b553c013ccdc',
    stars: 0,
    badges: [],
    createdAt: '2026-12-08T00:00:00.000Z',
  },
  {
    id: 'stu-seed-huyanh',
    username: 'huyanh',
    fullName: 'Lô Huy Anh',
    role: 'student',
    grade: 5 as Grade,
    className: '5E',
    passwordHash:
      '80fbd2f728819ea84338174ae7251077:ea6a78955c97546d150243735765f176dfcc14daf400d10790e654213543b7c0',
    stars: 0,
    badges: [],
    createdAt: '2026-12-08T00:00:00.000Z',
  },
];

export function buildSeedStudents(): SeedUserRecord[] {
  return DEFAULT_SEED_STUDENTS.map((student) => ({
    ...student,
    badges: [...student.badges],
  }));
}
