// Display-only formatting: the registered legal name stays intact in the sheet.
export function memberDisplayName(name: string): string {
  return name.replace(/(^|\s)(?:binti|bin|a\s*\/\s*[lp])(?=\s|$)/gi, ' ').replace(/\s+/g, ' ').trim()
    .toLocaleLowerCase('ms-MY').replace(/(^|[^\p{L}\p{M}])(\p{L})/gu, (_match, prefix: string, letter: string) => prefix + letter.toLocaleUpperCase('ms-MY'));
}

export function memberCategoryLabel(category: string, language: 'MY' | 'EN'): string {
  if (language === 'MY') return category;
  const roles: Record<string, string> = {
    ahli: 'Member', alumni: 'Alumni', presiden: 'President', 'timbalan presiden': 'Deputy President',
    'naib presiden': 'Vice President', setiausaha: 'Secretary', 'timbalan setiausaha': 'Deputy Secretary',
    'penolong setiausaha': 'Assistant Secretary', bendahari: 'Treasurer', 'timbalan bendahari': 'Deputy Treasurer',
    'penolong bendahari': 'Assistant Treasurer', pengerusi: 'Chairperson', 'timbalan pengerusi': 'Deputy Chairperson',
    penyelaras: 'Coordinator', 'ahli jawatankuasa': 'Committee Member', exco: 'Executive Committee Member',
  };
  return roles[category.trim().toLowerCase()] || category;
}

export function instagramProfile(value: string): string | undefined {
  let username = value.trim().replace(/^@/, '');
  if (/^https?:\/\//i.test(username)) {
    try {
      const url = new URL(username);
      if (!['instagram.com', 'www.instagram.com'].includes(url.hostname.toLowerCase())) return;
      username = url.pathname.replace(/^\/|\/$/g, '');
    } catch { return; }
  }
  if (!/^[a-z0-9_](?:[a-z0-9._]{0,28}[a-z0-9_])?$/i.test(username) || username.includes('..')) return;
  return `https://www.instagram.com/${username.toLowerCase()}/`;
}

export function emailDraft(value: string): string | undefined {
  const email = value.trim();
  if (!/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(email) || /[?&#]/.test(email)) return;
  return `mailto:${encodeURIComponent(email)}`;
}

export function matchesMemberQuery(member: { id: number; name: string }, query: string): boolean {
  query = query.trim().toLocaleLowerCase('ms-MY');
  return /^#?\d+$/.test(query)
    ? member.id === Number(query.replace('#', ''))
    : member.name.toLocaleLowerCase('ms-MY').includes(query) || memberDisplayName(member.name).toLocaleLowerCase('ms-MY').includes(query);
}
