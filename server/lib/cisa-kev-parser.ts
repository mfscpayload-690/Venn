export interface CISAExploitedVuln {
  cveId: string;
  vendorProject: string;
  product: string;
  vulnerabilityName: string;
  dateAdded: Date;
  shortDescription: string;
  requiredAction: string;
  dueDate: Date;
  knownRansomwareCampaignUse: string;
}

export function parseCISAKEVFeed(jsonResponse: any): CISAExploitedVuln[] {
  const vulnerabilities = jsonResponse?.vulnerabilities || [];
  const results: CISAExploitedVuln[] = [];

  for (const item of vulnerabilities) {
    if (!item.cveID) continue;

    results.push({
      cveId: item.cveID,
      vendorProject: item.vendorProject || '',
      product: item.product || '',
      vulnerabilityName: item.vulnerabilityName || '',
      dateAdded: new Date(item.dateAdded || Date.now()),
      shortDescription: item.shortDescription || '',
      requiredAction: item.requiredAction || '',
      dueDate: new Date(item.dueDate || Date.now()),
      knownRansomwareCampaignUse: item.knownRansomwareCampaignUse || 'Unknown',
    });
  }

  return results;
}
