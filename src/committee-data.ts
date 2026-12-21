import snapshot from '../data/committee.json';
import campusSnapshot from '../data/campuses.json';

export type CommitteeMember = { name: string; role: string; image?: string };
export type DirectoryLogos = { default?: string; black?: string; white?: string };
export type Campus = { id: string; institution: string; name: string; shortName: string; principles: string[]; slogan: string; instagram: string; national: boolean; logo?: string; logos?: DirectoryLogos };
export type Branch = { id: string; name: string; shortName: string; instagram?: string; logo?: string; logos?: DirectoryLogos; members: CommitteeMember[]; principles?: string[]; slogan?: string };
export type CommitteeSnapshot = { version: number; status: string; national: CommitteeMember[]; nationalLogos?: DirectoryLogos; chapters: Branch[]; campuses?: Campus[] };

// This file is updated only by a complete, successful private Drive sync.
// No Drive credentials, folder IDs or file IDs are shipped to the browser.
const directory: CommitteeSnapshot = snapshot;
export const nationalCommittee = directory.national;
export const nationalLogos = directory.nationalLogos || {};
export const branches = directory.chapters;
export const campuses: Campus[] = campusSnapshot.campuses.map(campus => {
  const images = directory.campuses?.find(record => record.id === campus.id) || branches.find(branch => branch.id === campus.id);
  return { ...campus, ...(images?.logo ? { logo: images.logo } : {}), ...(images?.logos ? { logos: images.logos } : {}) };
});
export const committeePending = directory.status !== 'ready';
