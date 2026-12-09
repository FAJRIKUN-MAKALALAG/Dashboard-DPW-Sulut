import { AppUser, UserSession } from '../types';
import { mapApiUser } from './apiMappers';
import { apiFetch, ApiError, setToken, clearToken, getToken } from './http';

// Identitas Super Admin utama (hanya untuk menandai akun yang tidak boleh dihapus/dinonaktifkan di UI).
// Kredensial tidak lagi disimpan di frontend; autentikasi dilakukan oleh backend.
export const MASTER_SUPER_ADMIN: AppUser = {
  id: 'master-superadmin-01',
  memberNik: '7106030000000000',
  nomorEkta: 'KT-7106-2024-0001',
  username: 'SUPERADMINDPW',
  password: '',
  fullName: 'Super Administrator DPW NasDem ( FAJRIKUN )',
  role: 'SUPER_ADMIN',
  dpdAccess: 'ALL',
  dpcAccess: 'ALL',
  dprtAccess: 'ALL',
  jabatan: 'Super Administrator DPW Partai NasDem Sulut',
  isActive: true,
  createdAt: '2024-01-01T00:00:00Z',
};

export function isMasterSuperAdmin(
  user: Pick<AppUser, 'username' | 'memberNik' | 'role'>
): boolean {
  if ((user.role || '').trim().toUpperCase() !== 'SUPER_ADMIN') return false;
  const uname = (user.username || '').trim().toUpperCase();
  const nik = (user.memberNik || '').trim();
  return uname === MASTER_SUPER_ADMIN.username || nik === MASTER_SUPER_ADMIN.memberNik;
}

/** Password hanya dikirim bila diisi (kosong = tidak diubah). */
function toApiUserPayload(user: Partial<AppUser>): Record<string, any> {
  const payload: Record<string, any> = {};
  if (user.memberNik !== undefined) payload.memberNik = user.memberNik;
  if (user.nomorEkta !== undefined) payload.nomorEkta = user.nomorEkta;
  if (user.username !== undefined) payload.username = user.username.trim();
  if (user.password) payload.password = user.password.trim();
  if (user.fullName !== undefined) payload.fullName = user.fullName.trim();
  if (user.role !== undefined) payload.role = user.role;
  if (user.dpdAccess !== undefined) payload.dpdAccess = user.dpdAccess;
  if (user.dpcAccess !== undefined) payload.dpcAccess = user.dpcAccess;
  if (user.dprtAccess !== undefined) payload.dprtAccess = user.dprtAccess;
  if (user.jabatan !== undefined) payload.jabatan = user.jabatan;
  if (user.delegatedForKetuaNik !== undefined) payload.delegatedForKetuaNik = user.delegatedForKetuaNik;
  if (user.isActive !== undefined) payload.isActive = user.isActive;
  return payload;
}

export const UserService = {
  /** Daftar akun admin (khusus Super Admin di sisi server). */
  async getAll(): Promise<AppUser[]> {
    const res = await apiFetch<{ items: any[] }>('/users');
    return res.items.map(mapApiUser);
  },

  /** Membuat akun admin baru oleh Super Admin. */
  async create(user: Omit<AppUser, 'id' | 'createdAt' | 'updatedAt'>): Promise<AppUser> {
    const created = await apiFetch<any>('/users', { method: 'POST', body: toApiUserPayload(user) });
    return mapApiUser(created);
  },

  /** Memperbarui akun admin. */
  async update(id: string, updates: Partial<AppUser>): Promise<boolean> {
    await apiFetch(`/users/${encodeURIComponent(id)}`, { method: 'PUT', body: toApiUserPayload(updates) });
    return true;
  },

  /** Menghapus akun admin (Super Admin utama tidak dapat dihapus). */
  async delete(id: string, username: string): Promise<boolean> {
    if ((username || '').trim().toUpperCase() === MASTER_SUPER_ADMIN.username) {
      throw new Error('Akun Super Administrator Utama tidak boleh dihapus demi keamanan sistem.');
    }
    await apiFetch(`/users/${encodeURIComponent(id)}`, { method: 'DELETE' });
    return true;
  },

  /** Mengubah status aktif/non-aktif akun. */
  async toggleStatus(id: string, isActive: boolean): Promise<boolean> {
    return this.update(id, { isActive });
  },

  /** Login ke backend: NIK / E-KTA / Username + Password. Token JWT disimpan untuk request berikutnya. */
  async authenticate(
    loginInput: string,
    passwordInput: string
  ): Promise<{ success: boolean; session?: UserSession; message?: string }> {
    try {
      const res = await apiFetch<{ token: string; session: UserSession }>('/auth/login', {
        method: 'POST',
        auth: false,
        body: { username: loginInput.trim(), password: passwordInput.trim() },
      });
      setToken(res.token);
      return { success: true, session: res.session };
    } catch (err) {
      if (err instanceof ApiError) return { success: false, message: err.message };
      return { success: false, message: 'Terjadi kendala saat menghubungi server.' };
    }
  },

  /** Cek apakah NIK terdaftar sebagai pengurus untuk aktivasi akun mandiri (Opsi 1) */
  async checkPengurus(nik: string): Promise<{
    found: boolean;
    nik: string;
    nikAutoCorrectedFrom?: string | null;
    nomorEkta?: string;
    namaLengkap: string;
    jabatan: string;
    tingkatKepengurusan: string;
    dpd: string;
    dpc?: string;
    dprt?: string;
    verificationMethod?: 'PHONE_LAST4' | 'FULL_NAME';
    verificationPrompt?: string;
    hasCustomPassword: boolean;
    defaultPasswordHint: string;
  }> {
    return apiFetch('/auth/check-pengurus', {
      method: 'POST',
      auth: false,
      body: { nik: nik.trim() },
    });
  },

  /** Aktivasi akun atau buat kata sandi baru (wajib verifikasi identitas + opsional username kustom) */
  async activatePengurus(
    nik: string,
    newPassword: string,
    username?: string,
    verificationValue?: string
  ): Promise<{ success: boolean; session?: UserSession; message?: string }> {
    try {
      const body: Record<string, string> = {
        nik: nik.trim(),
        newPassword: newPassword.trim(),
      };
      if (username && username.trim()) {
        body.username = username.trim();
      }
      if (verificationValue && verificationValue.trim()) {
        body.verificationValue = verificationValue.trim();
      }
      const res = await apiFetch<{ token: string; session: UserSession; message: string }>(
        '/auth/activate-pengurus',
        {
          method: 'POST',
          auth: false,
          body,
        }
      );
      setToken(res.token);
      return { success: true, session: res.session, message: res.message };
    } catch (err: any) {
      if (err instanceof ApiError) return { success: false, message: err.message };
      return { success: false, message: err.message || 'Gagal mengaktivasi akun pengurus.' };
    }
  },

  /** Ubah username login akun sendiri agar tidak perlu mengetik NIK setiap login. */
  async changeUsername(
    username: string
  ): Promise<{ success: boolean; session?: UserSession; message: string }> {
    try {
      const res = await apiFetch<{ token: string; session: UserSession; message?: string }>(
        '/auth/change-username',
        {
          method: 'POST',
          body: { username: username.trim() },
        }
      );
      if (res.token) {
        setToken(res.token);
      }
      return {
        success: true,
        session: res.session,
        message: res.message || 'Username login berhasil diperbarui.',
      };
    } catch (err: any) {
      if (err instanceof ApiError) return { success: false, message: err.message };
      return { success: false, message: err.message || 'Gagal memperbarui username.' };
    }
  },

  /** Ubah kata sandi akun sendiri dengan verifikasi kata sandi lama. */
  async changePassword(
    oldPassword: string,
    newPassword: string,
    confirmPassword: string
  ): Promise<{ success: boolean; message: string }> {
    try {
      const res = await apiFetch<{ token?: string; message?: string }>('/auth/change-password', {
        method: 'POST',
        body: {
          oldPassword: oldPassword.trim(),
          newPassword: newPassword.trim(),
          confirmPassword: confirmPassword.trim(),
        },
      });
      if (res.token) {
        setToken(res.token);
      }
      return { success: true, message: res.message || 'Kata sandi berhasil diperbarui.' };
    } catch (err: any) {
      if (err instanceof ApiError) return { success: false, message: err.message };
      return { success: false, message: err.message || 'Gagal memperbarui kata sandi.' };
    }
  },

  /** Keluar: tandai offline di backend lalu hapus token sesi. */
  logout(): void {
    if (getToken()) {
      apiFetch('/auth/logout', { method: 'POST' }).catch(() => {
        /* abaikan bila sesi sudah expired atau jaringan offline */
      });
    }
    clearToken();
  },
};
