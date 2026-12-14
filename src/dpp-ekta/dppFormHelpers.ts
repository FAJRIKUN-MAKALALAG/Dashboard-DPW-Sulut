import { Member } from '../types';
import { SULUT_REGIONS } from '../data/sulutRegions';
import { decodeIndonesianNik } from '../utils/nikDecoder';
import { dppEktaService } from './dppEktaService';

export function computeEktaStats(members: Member[]) {
  let registered = 0;
  let unregistered = 0;
  members.forEach((m) => {
    if (dppEktaService.hasOfficialDppEkta(m)) registered++;
    else unregistered++;
  });
  return { total: members.length, registered, unregistered };
}

export function filterMembersForEktaPicker(
  members: Member[],
  searchQuery: string,
  ektaFilter: 'ALL' | 'UNREGISTERED' | 'REGISTERED'
): Member[] {
  const q = searchQuery.trim().toLowerCase();
  return members
    .filter((m) => {
      const hasEkta = dppEktaService.hasOfficialDppEkta(m);
      if (ektaFilter === 'REGISTERED' && !hasEkta) return false;
      if (ektaFilter === 'UNREGISTERED' && hasEkta) return false;
      if (!q) return true;
      return (
        (m.namaLengkap || '').toLowerCase().includes(q) ||
        (m.nik || '').toLowerCase().includes(q) ||
        (m.nomorEKTA || '').toLowerCase().includes(q) ||
        (m.dpd || '').toLowerCase().includes(q) ||
        (m.dpc || '').toLowerCase().includes(q)
      );
    })
    .slice(0, 60);
}

export function mapMemberToDppFormValues(fullMember: Member) {
  const cleanNikVal = (fullMember.nik || '').replace(/[^0-9]/g, '');
  const decoded = decodeIndonesianNik(cleanNikVal);
  return {
    nik: cleanNikVal,
    namaLengkap: fullMember.namaLengkap || '',
    tempatLahir: fullMember.tempatLahir || '',
    golonganDarah: (fullMember as any).golonganDarah || '',
    tanggalLahir: fullMember.tanggalLahir || decoded.tanggalLahir || '1990-01-01',
    jenisKelamin: (
      fullMember.jenisKelamin === 'Perempuan' || decoded.jenisKelamin === 'Perempuan'
        ? 'Perempuan'
        : 'Laki-laki'
    ) as 'Laki-laki' | 'Perempuan',
    agama: fullMember.agama || 'Kristen Protestan',
    pekerjaan: fullMember.pekerjaan || 'Wiraswasta',
    dpd: fullMember.dpd || SULUT_REGIONS[0].name,
    dpc: fullMember.dpc && fullMember.dpc !== '-' ? fullMember.dpc : '',
    dprt: fullMember.dprt && fullMember.dprt !== '-' ? fullMember.dprt : '',
    alamatLengkap:
      fullMember.alamatLengkap ||
      `Kel/Desa ${fullMember.dprt || 'Umum'}, Kec. ${fullMember.dpc || 'Umum'}, ${fullMember.dpd}`,
    nomorHP: fullMember.nomorHP && fullMember.nomorHP !== '-' ? fullMember.nomorHP : '',
    email: fullMember.email || '',
    fotoKtpUrl: fullMember.fotoKtpUrl || '',
    fotoProfilUrl: fullMember.fotoProfilUrl || '',
  };
}
