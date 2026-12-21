export interface CampusRecord {
  id: string; institution: string; name: string; shortName: string;
  principles: string[]; slogan: string; instagram: string; national: boolean;
}
export interface PublicMember {
  id: number; name: string; branch: string; category: string; national: boolean;
  campusId?: string; email: string; instagram: string;
}
export interface DirectorySnapshot { version: 1; updatedAt: number; campuses: CampusRecord[]; members: PublicMember[] }
export interface DirectoryKV {
  get(key: string, type: 'json'): Promise<DirectorySnapshot | null>;
  put(key: string, value: string): Promise<void>;
}
export interface DirectoryEnv { LIGA_DIRECTORY?: DirectoryKV; LIGA_SYNC_KEY?: string; LIGA_WEBAPP_URL?: string }
export const DIRECTORY_KEY = 'public-directory-v1';

const text = (value: unknown, limit: number): string => {
  if (typeof value !== 'string' || value.length > limit || /[\u0000-\u0008]/.test(value)) throw new Error('Invalid text');
  return value.trim();
};
// Explicit projections ensure the edge index cannot accidentally retain phones,
// addresses, registration answers, credentials or raw spreadsheet rows.
export function projectDirectory(input: unknown): DirectorySnapshot {
  const data = input as Partial<DirectorySnapshot>;
  if (!data || !Array.isArray(data.campuses) || !Array.isArray(data.members) || data.campuses.length > 250 || data.members.length > 5000) throw new Error('Invalid directory');
  const ids = new Set<string>();
  const campuses = data.campuses.map(row => {
    const id = text(row.id, 70);
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id) || ids.has(id)) throw new Error('Invalid campus ID');
    ids.add(id);
    if (!Array.isArray(row.principles) || row.principles.length > 30) throw new Error('Invalid principles');
    return { id, institution: text(row.institution, 250), name: text(row.name, 250), shortName: text(row.shortName, 150), principles: row.principles.map(value => text(value, 250)), slogan: text(row.slogan, 1000), instagram: text(row.instagram, 100), national: row.national === true };
  });
  const memberIds = new Set<number>();
  const members = data.members.map(row => {
    if (!Number.isSafeInteger(row.id) || row.id < 1 || memberIds.has(row.id)) throw new Error('Invalid member ID');
    memberIds.add(row.id);
    const campusId = typeof row.campusId === 'string' ? text(row.campusId, 70) : '';
    if (campusId && !ids.has(campusId)) throw new Error('Unknown campus');
    return { id: row.id, name: text(row.name, 150), branch: text(row.branch, 250), category: text(row.category, 200), national: row.national === true, ...(campusId ? { campusId } : {}), email: text(row.email || '', 254), instagram: text(row.instagram || '', 100) };
  });
  return { version: 1, updatedAt: Date.now(), campuses, members };
}

export function searchDirectory(members: PublicMember[], query: string): PublicMember[] {
  const numeric = /^#?\d+$/.test(query);
  return members.filter(member => numeric ? member.id === Number(query.replace('#', '')) :
    member.name.toLocaleLowerCase('ms-MY').includes(query) || member.name.replace(/(^|\s)(?:binti|bin|a\s*\/\s*[lp])(?=\s|$)/gi, ' ').replace(/\s+/g, ' ').trim().toLocaleLowerCase('ms-MY').includes(query));
}
