import { apiFetch } from './http';

export type ElectionLevel = 'DPR_RI' | 'DPRD_PROV' | 'DPRD_KABKOTA';

export interface KsnElectionEvent {
  id: string;
  nama: string;
  tahun: number;
  jenis: string;
  isActive: boolean;
  catatan?: string;
  createdBy?: string;
  createdAt?: string | null;
}

export interface KsnDapilArea {
  id?: string;
  dpd: string;
  dpc: string;
}

export interface KsnDapil {
  id: string;
  eventId: string;
  level: ElectionLevel;
  kodeDapil?: string;
  namaDapil: string;
  dpdInduk: string;
  kuotaKursi: number;
  urutan: number;
  areas: KsnDapilArea[];
}

export interface KsnTpsLocation {
  id: string;
  eventId: string;
  dpd: string;
  dpc: string;
  dprt: string;
  nomorTps: string;
  jenisTps: string;
  jumlahDpt: number;
  alamat?: string;
  isActive: boolean;
  submissionStatuses?: Record<string, string>;
  witnessNames?: string[];
}

export interface KsnParty {
  id: string;
  eventId: string;
  nomorUrut: number;
  namaPartai: string;
  singkatan: string;
  warnaHex: string;
  logoUrl?: string | null;
  isNasdem: boolean;
  isActive: boolean;
}

export interface KsnCandidate {
  id: string;
  eventId: string;
  dapilId: string;
  partyId: string;
  nomorUrut: number;
  namaCaleg: string;
  jenisKelamin: string;
  memberNik?: string;
  fotoUrl?: string | null;
  isActive: boolean;
  jumlahSuara?: number;
}

export interface KsnBallotParty extends KsnParty {
  partyVotes: number;
  totalPartyVotes: number;
  candidates: KsnCandidate[];
}

export interface KsnEvidencePhoto {
  id: string;
  submissionId: string;
  tpsId: string;
  level: ElectionLevel;
  tipeDokumen: string;
  halamanKe: number;
  imageUrl: string;
  catatan?: string;
  uploadedByNik?: string;
  uploadedByName?: string;
  createdAt?: string | null;
}

export interface KsnVoteAuditLog {
  id: string;
  targetType: string;
  targetLabel: string;
  oldValue?: string | null;
  newValue?: string | null;
  reason?: string;
  actorName?: string;
  createdAt?: string | null;
}

export interface KsnBallotResponse {
  tps: KsnTpsLocation;
  level: ElectionLevel;
  dapil: KsnDapil | null;
  submission: {
    id: string;
    status: string;
    penggunaHakPilih: number;
    suaraSah: number;
    suaraTidakSah: number;
    catatan?: string;
    submittedByName?: string;
    verifiedByName?: string;
    verifiedAt?: string | null;
    updatedAt?: string | null;
  } | null;
  parties: KsnBallotParty[];
  photos: KsnEvidencePhoto[];
  auditLogs: KsnVoteAuditLog[];
}

export interface KsnTrackingPartyTotal {
  partyId: string;
  nomorUrut: number;
  namaPartai: string;
  singkatan: string;
  warnaHex: string;
  isNasdem: boolean;
  partyOnlyVotes: number;
  candidateVotes: number;
  totalVotes: number;
  seats?: number;
}

export interface KsnTrackingItem {
  tpsId?: string;
  label: string;
  nomorTps?: string;
  jenisTps?: string;
  alamat?: string;
  dpd: string;
  dpc?: string | null;
  dprt?: string | null;
  totalTps: number;
  submittedTps: number;
  verifiedTps: number;
  status?: string;
  totalDpt: number;
  penggunaHakPilih: number;
  suaraSah: number;
  suaraTidakSah: number;
  nasdemVotes: number;
  photoCount: number;
  submittedByName?: string | null;
  verifiedByName?: string | null;
  partyVotes?: Record<string, number>;
}

export interface KsnTrackingResponse {
  childType: 'DPD' | 'DPC' | 'DPRT' | 'TPS';
  summary: {
    totalTps: number;
    submittedTps: number;
    verifiedTps: number;
    totalDpt: number;
    penggunaHakPilih: number;
    suaraSah: number;
    suaraTidakSah: number;
    nasdemVotes: number;
    partyTotals: KsnTrackingPartyTotal[];
  };
  items: KsnTrackingItem[];
}

export interface KsnDapilRecapResponse {
  dapil: {
    id: string;
    eventId: string;
    level: ElectionLevel;
    kodeDapil?: string;
    namaDapil: string;
    dpdInduk: string;
    kuotaKursi: number;
  };
  summary: {
    totalTps: number;
    submittedTps: number;
    verifiedTps: number;
    totalDpt: number;
    penggunaHakPilih: number;
    suaraSah: number;
    suaraTidakSah: number;
    nasdemVotes: number;
  };
  partyTotals: KsnTrackingPartyTotal[];
  candidateRanking: {
    candidateId: string;
    partyId: string;
    partySingkatan: string;
    partyNomorUrut: number;
    partyWarnaHex: string;
    isNasdem: boolean;
    nomorUrut: number;
    namaCaleg: string;
    jenisKelamin: string;
    totalVotes: number;
  }[];
}

export interface KsnPartyOverviewItem {
  id: string;
  nomorUrut: number;
  namaPartai: string;
  singkatan: string;
  warnaHex: string;
  logoUrl?: string | null;
  isNasdem: boolean;
  partyOnlyVotes: number;
  candidateVotes: number;
  totalVotes: number;
}

export interface KsnPartyOverviewResponse {
  level: string;
  totalParties: number;
  totalVotesAllParties: number;
  nasdemTotalVotes: number;
  totalTps: number;
  submittedBallots: number;
  parties: KsnPartyOverviewItem[];
}

export interface KsnDapilBallotSheetResponse {
  dapil: {
    id: string;
    eventId: string;
    level: ElectionLevel;
    namaDapil: string;
    dpdInduk: string;
    kuotaKursi: number;
    areas: KsnDapilArea[];
  };
  totalTps: number;
  submittedTps: number;
  parties: {
    id: string;
    nomorUrut: number;
    namaPartai: string;
    singkatan: string;
    warnaHex: string;
    logoUrl?: string | null;
    isNasdem: boolean;
    partyOnlyVotes: number;
    totalVotes: number;
    candidates: {
      id: string;
      nomorUrut: number;
      namaCaleg: string;
      jenisKelamin: string;
      totalVotes: number;
    }[];
  }[];
}

export interface KsnDapilOverviewItem {
  id: string;
  level: ElectionLevel;
  namaDapil: string;
  dpdInduk: string;
  kuotaKursi: number;
  areas: KsnDapilArea[];
  totalTps: number;
  submittedTps: number;
  verifiedTps: number;
  photoCount: number;
  suaraSah: number;
  nasdemVotes: number;
}

export interface KsnDapilTpsItem {
  id: string;
  nomorTps: string;
  jenisTps: string;
  jumlahDpt: number;
  alamat: string;
  dpd: string;
  dpc: string;
  dprt: string;
  status: string;
  suaraSah: number;
  suaraTidakSah: number;
  nasdemVotes: number;
  photoCount: number;
}

export interface KsnVillageSummaryItem {
  dprt: string;
  totalTps: number;
  submittedTps: number;
  suaraSah: number;
  nasdemVotes: number;
  photoCount: number;
}

export interface KsnSubdistrictTreeItem {
  dpc: string;
  totalDesa: number;
  totalTps: number;
  submittedTps: number;
  suaraSah: number;
  nasdemVotes: number;
  photoCount: number;
  villages: KsnVillageSummaryItem[];
}

export interface KsnDpdTreeItem {
  dpd: string;
  totalKecamatan: number;
  totalDesa: number;
  totalTps: number;
  submittedTps: number;
  suaraSah: number;
  nasdemVotes: number;
  photoCount: number;
  subdistricts: KsnSubdistrictTreeItem[];
}

export interface KsnDapilRegionTreeResponse {
  dapil: {
    id: string;
    level: ElectionLevel;
    namaDapil: string;
    dpdInduk: string;
    kuotaKursi: number;
    areas: KsnDapilArea[];
  };
  totalTps: number;
  submittedTps: number;
  suaraSah: number;
  nasdemVotes: number;
  totalKabKota: number;
  totalKecamatan: number;
  totalDesa: number;
  dpdList: KsnDpdTreeItem[];
}

export interface KsnVillageTpsResponse {
  dpd: string;
  dpc: string;
  dprt: string;
  tpsList: KsnDapilTpsItem[];
}

export interface KsnDummyStatus {
  eventId: string;
  totalTps: number;
  submittedTps: number;
  percent: number;
  done: boolean;
}

export interface KsnDummyTickResponse {
  processedTps: number;
  totalSubmittedTps: number;
  totalTps: number;
  percent: number;
  done: boolean;
  recentLocations: string[];
}

export interface KsnDapilTpsGroupedResponse {
  dapil: {
    id: string;
    level: ElectionLevel;
    namaDapil: string;
    dpdInduk: string;
    kuotaKursi: number;
    areas: KsnDapilArea[];
  };
  totalTps: number;
  submittedTps: number;
  suaraSah: number;
  nasdemVotes: number;
  villages: {
    dpd: string;
    dpc: string;
    dprt: string;
    totalTps: number;
    submittedTps: number;
    suaraSah: number;
    nasdemVotes: number;
    photoCount: number;
    tpsList: KsnDapilTpsItem[];
  }[];
}

export interface KsnWitness {
  id: string;
  eventId: string;
  tpsId?: string | null;
  memberNik?: string;
  namaLengkap: string;
  nomorHp?: string;
  dpd: string;
  dpc: string;
  dprt: string;
  tingkatKsn: string;
  jabatanKsn: string;
  nomorMandat?: string;
  statusBimtek: string;
  isActive: boolean;
}

export interface KsnMemberLookup {
  nik: string;
  nomorEkta: string;
  namaLengkap: string;
  nomorHp: string;
  dpd: string;
  dpc: string;
  dprt: string;
  jabatan: string;
}

const buildQuery = (params: Record<string, string | boolean | undefined>) => {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== '') qs.set(k, String(v));
  });
  const s = qs.toString();
  return s ? `?${s}` : '';
};

export const KsnService = {
  async getEvents(): Promise<KsnElectionEvent[]> {
    const res = await apiFetch<{ items: KsnElectionEvent[] }>('/ksn/events');
    return res.items || [];
  },

  async createEvent(payload: Partial<KsnElectionEvent>): Promise<KsnElectionEvent> {
    return apiFetch<KsnElectionEvent>('/ksn/events', {
      method: 'POST',
      body: payload,
    });
  },

  async updateEvent(id: string, payload: Partial<KsnElectionEvent>): Promise<KsnElectionEvent> {
    return apiFetch<KsnElectionEvent>(`/ksn/events/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: payload,
    });
  },

  async deleteEvent(id: string): Promise<void> {
    await apiFetch(`/ksn/events/${encodeURIComponent(id)}`, { method: 'DELETE' });
  },

  async getDapils(eventId?: string, level?: ElectionLevel | ''): Promise<KsnDapil[]> {
    const res = await apiFetch<{ items: KsnDapil[] }>(`/ksn/dapils${buildQuery({ eventId, level })}`);
    return res.items || [];
  },

  async createDapil(payload: Partial<KsnDapil>): Promise<KsnDapil> {
    return apiFetch<KsnDapil>('/ksn/dapils', {
      method: 'POST',
      body: payload,
    });
  },

  async updateDapil(id: string, payload: Partial<KsnDapil>): Promise<KsnDapil> {
    return apiFetch<KsnDapil>(`/ksn/dapils/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: payload,
    });
  },

  async deleteDapil(id: string): Promise<void> {
    await apiFetch(`/ksn/dapils/${encodeURIComponent(id)}`, { method: 'DELETE' });
  },

  async getTpsList(params: {
    eventId?: string;
    dpd?: string;
    dpc?: string;
    dprt?: string;
    search?: string;
  }): Promise<{ items: KsnTpsLocation[]; totalCount: number }> {
    return apiFetch(`/ksn/tps${buildQuery(params)}`);
  },

  async createTps(payload: Partial<KsnTpsLocation>): Promise<KsnTpsLocation> {
    return apiFetch<KsnTpsLocation>('/ksn/tps', {
      method: 'POST',
      body: payload,
    });
  },

  async generateTpsBatch(payload: {
    eventId: string;
    dpd: string;
    dpc: string;
    dprt: string;
    startNumber: number;
    endNumber: number;
    defaultDpt: number;
    jenisTps: string;
  }): Promise<{ createdCount: number; items: KsnTpsLocation[] }> {
    return apiFetch('/ksn/tps/generate', {
      method: 'POST',
      body: payload,
    });
  },

  async updateTps(id: string, payload: Partial<KsnTpsLocation>): Promise<KsnTpsLocation> {
    return apiFetch<KsnTpsLocation>(`/ksn/tps/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: payload,
    });
  },

  async deleteTps(id: string): Promise<void> {
    await apiFetch(`/ksn/tps/${encodeURIComponent(id)}`, { method: 'DELETE' });
  },

  async lookupMembers(q: string): Promise<KsnMemberLookup[]> {
    const res = await apiFetch<{ items: KsnMemberLookup[] }>(`/ksn/members-lookup${buildQuery({ q })}`);
    return res.items || [];
  },

  async getWitnesses(eventId?: string): Promise<KsnWitness[]> {
    const res = await apiFetch<{ items: KsnWitness[] }>(`/ksn/witnesses${buildQuery({ eventId })}`);
    return res.items || [];
  },

  async createWitness(payload: Partial<KsnWitness>): Promise<KsnWitness> {
    return apiFetch<KsnWitness>('/ksn/witnesses', {
      method: 'POST',
      body: payload,
    });
  },

  async updateWitness(id: string, payload: Partial<KsnWitness>): Promise<KsnWitness> {
    return apiFetch<KsnWitness>(`/ksn/witnesses/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: payload,
    });
  },

  async deleteWitness(id: string): Promise<void> {
    await apiFetch(`/ksn/witnesses/${encodeURIComponent(id)}`, { method: 'DELETE' });
  },

  async getParties(eventId?: string): Promise<KsnParty[]> {
    const res = await apiFetch<{ items: KsnParty[] }>(`/ksn/parties${buildQuery({ eventId })}`);
    return res.items || [];
  },

  async createParty(payload: Partial<KsnParty>): Promise<KsnParty> {
    return apiFetch<KsnParty>('/ksn/parties', {
      method: 'POST',
      body: payload,
    });
  },

  async updateParty(id: string, payload: Partial<KsnParty>): Promise<KsnParty> {
    return apiFetch<KsnParty>(`/ksn/parties/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: payload,
    });
  },

  async deleteParty(id: string): Promise<void> {
    await apiFetch(`/ksn/parties/${encodeURIComponent(id)}`, { method: 'DELETE' });
  },

  async getCandidates(params: { eventId?: string; dapilId?: string; partyId?: string }): Promise<KsnCandidate[]> {
    const res = await apiFetch<{ items: KsnCandidate[] }>(`/ksn/candidates${buildQuery(params)}`);
    return res.items || [];
  },

  async saveCandidatesBulk(payload: {
    eventId: string;
    dapilId: string;
    partyId: string;
    candidates: { id?: string; nomorUrut: number; namaCaleg: string; jenisKelamin: string; memberNik?: string }[];
  }): Promise<KsnCandidate[]> {
    const res = await apiFetch<{ items: KsnCandidate[] }>('/ksn/candidates/bulk', {
      method: 'POST',
      body: payload,
    });
    return res.items || [];
  },

  async getTpsBallot(tpsId: string, level: ElectionLevel): Promise<KsnBallotResponse> {
    return apiFetch<KsnBallotResponse>(`/ksn/tps/${encodeURIComponent(tpsId)}/ballot${buildQuery({ level })}`);
  },

  async saveTpsBallot(
    tpsId: string,
    payload: {
      level: ElectionLevel;
      dapilId?: string;
      penggunaHakPilih?: number;
      suaraSah?: number;
      suaraTidakSah: number;
      catatan?: string;
      status: 'DRAFT' | 'SUBMITTED' | 'VERIFIED';
      tweakReason?: string;
      partyVotes: { partyId: string; jumlahSuara: number }[];
      candidateVotes: { partyId: string; candidateId: string; jumlahSuara: number }[];
    }
  ): Promise<{ success: boolean; submissionId: string; changesRecorded: number }> {
    return apiFetch(`/ksn/tps/${encodeURIComponent(tpsId)}/ballot`, {
      method: 'POST',
      body: payload,
    });
  },

  async uploadTpsPhoto(
    tpsId: string,
    payload: { level: ElectionLevel; tipeDokumen: string; halamanKe: number; image: string; catatan?: string }
  ): Promise<KsnEvidencePhoto> {
    return apiFetch<KsnEvidencePhoto>(`/ksn/tps/${encodeURIComponent(tpsId)}/photos`, {
      method: 'POST',
      body: payload,
    });
  },

  async deleteTpsPhoto(photoId: string): Promise<void> {
    await apiFetch(`/ksn/photos/${encodeURIComponent(photoId)}`, { method: 'DELETE' });
  },

  async getTracking(params: {
    eventId: string;
    level: ElectionLevel;
    dpd?: string;
    dpc?: string;
    dprt?: string;
    verifiedOnly?: boolean;
  }): Promise<KsnTrackingResponse> {
    return apiFetch<KsnTrackingResponse>(`/ksn/tracking${buildQuery(params)}`);
  },

  async getDapilRecap(dapilId: string, verifiedOnly = false): Promise<KsnDapilRecapResponse> {
    return apiFetch<KsnDapilRecapResponse>(
      `/ksn/dapils/${encodeURIComponent(dapilId)}/recap${buildQuery({ verifiedOnly })}`
    );
  },

  async getCandidateTpsBreakdown(candidateId: string): Promise<{
    candidate: KsnCandidate;
    totalVotes: number;
    items: { tpsId: string; dpd: string; dpc: string; dprt: string; nomorTps: string; jumlahSuara: number; status: string }[];
  }> {
    return apiFetch(`/ksn/candidates/${encodeURIComponent(candidateId)}/tps-breakdown`);
  },

  async seedPemilu2024(): Promise<{
    eventId: string;
    eventName: string;
    createdEvent: boolean;
    partiesAdded: number;
    dapilsAdded: number;
    candidatesAdded: number;
    tpsAdded?: number;
    totalTps?: number;
  }> {
    return apiFetch('/ksn/seed-2024', { method: 'POST' });
  },

  async getReference2024(): Promise<{
    eventTitle: string;
    totalTpsSulut2024: number;
    totalDptSulut2024: number;
    dprRiSeats: { partai: string; singkatan: string; suaraSah: number; kursi: number; calegTerpilih: string[] }[];
    dprdProvSeats: { singkatan: string; kursi: number }[];
  }> {
    return apiFetch('/ksn/reference-2024');
  },

  async getPartyOverview(eventId: string, level: 'ALL' | ElectionLevel = 'ALL'): Promise<KsnPartyOverviewResponse> {
    return apiFetch<KsnPartyOverviewResponse>(`/ksn/party-overview${buildQuery({ eventId, level })}`);
  },

  async getDapilBallotSheet(dapilId: string): Promise<KsnDapilBallotSheetResponse> {
    return apiFetch<KsnDapilBallotSheetResponse>(`/ksn/dapils/${encodeURIComponent(dapilId)}/ballot-sheet`);
  },

  async getDapilsOverview(eventId: string, level: ElectionLevel, dpd?: string): Promise<KsnDapilOverviewItem[]> {
    const res = await apiFetch<{ items: KsnDapilOverviewItem[] }>(
      `/ksn/dapils-overview${buildQuery({ eventId, level, dpd })}`
    );
    return res.items || [];
  },

  async getDapilTpsGrouped(dapilId: string): Promise<KsnDapilTpsGroupedResponse> {
    return apiFetch<KsnDapilTpsGroupedResponse>(`/ksn/dapils/${encodeURIComponent(dapilId)}/tps-grouped`);
  },

  async getDapilRegionTree(dapilId: string): Promise<KsnDapilRegionTreeResponse> {
    return apiFetch<KsnDapilRegionTreeResponse>(`/ksn/dapils/${encodeURIComponent(dapilId)}/region-tree`);
  },

  async getDapilVillageTps(
    dapilId: string,
    dpd: string,
    dpc: string,
    dprt: string
  ): Promise<KsnVillageTpsResponse> {
    return apiFetch<KsnVillageTpsResponse>(
      `/ksn/dapils/${encodeURIComponent(dapilId)}/village-tps${buildQuery({ dpd, dpc, dprt })}`
    );
  },

  async setupDummyAndDefault(): Promise<{
    dummyEventId: string;
    dummyEventName: string;
    defaultEventId: string;
    defaultEventName: string;
    hidden2024Count: number;
    tpsAdded: number;
    totalTps: number;
    candidatesAdded: number;
  }> {
    return apiFetch('/ksn/dummy/setup', { method: 'POST' });
  },

  async getDummyStatus(eventId: string): Promise<KsnDummyStatus> {
    return apiFetch<KsnDummyStatus>(`/ksn/dummy/status${buildQuery({ eventId })}`);
  },

  async tickDummySimulation(eventId: string, batchSize = 120): Promise<KsnDummyTickResponse> {
    return apiFetch<KsnDummyTickResponse>('/ksn/dummy/tick', {
      method: 'POST',
      body: { eventId, batchSize },
    });
  },

  async resetDummySimulation(eventId: string): Promise<KsnDummyStatus> {
    return apiFetch<KsnDummyStatus>('/ksn/dummy/reset', {
      method: 'POST',
      body: { eventId },
    });
  },
};
