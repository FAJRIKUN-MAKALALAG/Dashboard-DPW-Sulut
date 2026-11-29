import { useEffect, useMemo, useState } from 'react';
import { UserSession } from '../types';
import { SULUT_REGIONS } from '../data/sulutRegions';
import { isDpcMatch, isDpdMatch, isDprtMatch } from '../utils/structureReadinessUtils';
import { isDpcScopedRole, isDprtScopedRole, isGlobalTerritoryRole } from '../utils/permissionUtils';

export function useDppTerritoryScope(session?: UserSession) {
  const isGlobal = !session || isGlobalTerritoryRole(session.role);

  const rawUserDpd = session?.dpdAccess && session.dpdAccess !== 'ALL' ? session.dpdAccess : '';
  const matchedSessionDpdRegion = useMemo(
    () => (rawUserDpd ? SULUT_REGIONS.find((r) => isDpdMatch(r.name, rawUserDpd)) || null : null),
    [rawUserDpd]
  );
  const isDpdLocked = !isGlobal && Boolean(rawUserDpd);
  const lockedDpdName = isDpdLocked ? matchedSessionDpdRegion?.name || rawUserDpd : '';

  const rawUserDpc =
    session?.dpcAccess &&
    session.dpcAccess !== 'ALL' &&
    session.dpcAccess !== 'Umum (DPD)' &&
    session.dpcAccess !== '-'
      ? session.dpcAccess
      : '';
  const isDpcLocked =
    !isGlobal &&
    Boolean(session && (isDpcScopedRole(session.role) || isDprtScopedRole(session.role))) &&
    Boolean(rawUserDpc);
  const matchedSessionSubdistrict = useMemo(() => {
    if (!rawUserDpc || !matchedSessionDpdRegion) return null;
    return matchedSessionDpdRegion.subdistricts.find((s) => isDpcMatch(s.name, rawUserDpc)) || null;
  }, [rawUserDpc, matchedSessionDpdRegion]);
  const lockedDpcName = isDpcLocked ? matchedSessionSubdistrict?.name || rawUserDpc : '';

  const rawUserDprt =
    session?.dprtAccess &&
    session.dprtAccess !== 'ALL' &&
    session.dprtAccess !== 'Pusat/Umum' &&
    session.dprtAccess !== '-'
      ? session.dprtAccess
      : '';
  const isDprtLocked =
    !isGlobal && Boolean(session && isDprtScopedRole(session.role)) && Boolean(rawUserDprt);
  const matchedSessionVillage = useMemo(() => {
    if (!rawUserDprt || !matchedSessionSubdistrict) return null;
    return matchedSessionSubdistrict.villages.find((v) => isDprtMatch(v, rawUserDprt)) || null;
  }, [rawUserDprt, matchedSessionSubdistrict]);
  const lockedDprtName = isDprtLocked ? matchedSessionVillage || rawUserDprt : '';

  const [dpd, setDpd] = useState(isDpdLocked ? lockedDpdName : SULUT_REGIONS[0].name);
  const [dpc, setDpc] = useState(
    isDpcLocked
      ? lockedDpcName
      : (matchedSessionDpdRegion || SULUT_REGIONS[0]).subdistricts[0]?.name || ''
  );
  const [dprt, setDprt] = useState(isDprtLocked ? lockedDprtName : '');

  useEffect(() => {
    if (isDpdLocked && lockedDpdName) setDpd(lockedDpdName);
  }, [isDpdLocked, lockedDpdName]);

  useEffect(() => {
    if (isDpcLocked && lockedDpcName) setDpc(lockedDpcName);
  }, [isDpcLocked, lockedDpcName]);

  useEffect(() => {
    if (isDprtLocked && lockedDprtName) setDprt(lockedDprtName);
  }, [isDprtLocked, lockedDprtName]);

  const currentRegion = useMemo(
    () => SULUT_REGIONS.find((r) => isDpdMatch(r.name, dpd)) || SULUT_REGIONS[0],
    [dpd]
  );
  const availableSubdistricts = currentRegion ? currentRegion.subdistricts : [];
  const currentSubdistrict = useMemo(
    () => availableSubdistricts.find((s) => isDpcMatch(s.name, dpc)) || availableSubdistricts[0] || null,
    [availableSubdistricts, dpc]
  );
  const availableVillages = currentSubdistrict ? currentSubdistrict.villages : [];

  const validateLockedTerritory = (effectiveDpd: string, effectiveDpc: string, effectiveDprt: string): string | null => {
    if (isDpdLocked && !isDpdMatch(effectiveDpd, lockedDpdName)) {
      return `Hak Akses Dibatasi: Akun Anda hanya berwenang untuk wilayah ${lockedDpdName}.`;
    }
    if (isDpcLocked && !isDpcMatch(effectiveDpc, lockedDpcName)) {
      return `Hak Akses Dibatasi: Akun Anda hanya berwenang untuk kecamatan ${lockedDpcName}.`;
    }
    if (isDprtLocked && !isDprtMatch(effectiveDprt, lockedDprtName)) {
      return `Hak Akses Dibatasi: Akun Anda hanya berwenang untuk kelurahan/desa ${lockedDprtName}.`;
    }
    return null;
  };

  return {
    dpd,
    setDpd,
    dpc,
    setDpc,
    dprt,
    setDprt,
    isDpdLocked,
    lockedDpdName,
    isDpcLocked,
    lockedDpcName,
    isDprtLocked,
    lockedDprtName,
    availableSubdistricts,
    currentSubdistrict,
    availableVillages,
    validateLockedTerritory,
  };
}
