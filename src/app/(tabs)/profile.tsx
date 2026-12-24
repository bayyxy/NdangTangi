// src/app/(tabs)/profile.tsx
// Profil Mahasiswa, Info Sesi Supabase & Tombol Keluar (Sign Out)

import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  ActivityIndicator,
  Switch,
  Image,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as DocumentPicker from 'expo-document-picker';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useAuth } from '../../context/AuthContext';
import { supabase } from '../../lib/supabase';
import { useTaskStore } from '../../store/taskStore';
import { useAlarmStore } from '../../store/alarmStore';
import { COLORS, HIT_SLOP, RADIUS } from '../../constants/theme';
import {
  BiometricCapabilities,
  authenticateWithBiometrics,
  getBiometricCapabilities,
  getBiometricLockEnabled,
  setBiometricLockEnabled,
} from '../../services/biometricService';

const PROFILE_KEY = '@ndangtangi_profile_v1';
const PROFILE_PHOTO_KEY = '@ndangtangi_profile_photo_v1';

interface Profile {
  name: string;
  nim: string;
  prodi: string;
  semester: string;
  university: string;
}

const DEFAULT_PROFILE: Profile = {
  name: 'Bayu Adi Nugroho',
  nim: '202410370110193',
  prodi: 'Teknik Informatika',
  semester: '5',
  university: 'Universitas Muhammadiyah Malang',
};

function getInitials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'NT';
  return parts
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();
}

interface InfoFieldProps {
  label: string;
  value: string;
  draftValue: string;
  editMode: boolean;
  isFocused: boolean;
  onFocus: () => void;
  onBlur: () => void;
  onChangeText: (text: string) => void;
}

function InfoField({
  label,
  value,
  draftValue,
  editMode,
  isFocused,
  onFocus,
  onBlur,
  onChangeText,
}: InfoFieldProps) {
  return (
    <View style={styles.fieldRow}>
      <Text style={styles.fieldLabel}>{label}</Text>
      {editMode ? (
        <TextInput
          style={[styles.fieldInput, isFocused && styles.fieldInputFocused]}
          value={draftValue}
          onChangeText={onChangeText}
          onFocus={onFocus}
          onBlur={onBlur}
          placeholderTextColor={COLORS.textMuted}
          accessibilityLabel={label}
        />
      ) : (
        <Text style={styles.fieldValue}>{value || '-'}</Text>
      )}
    </View>
  );
}

export default function ProfileScreen() {
  const { user, signOut } = useAuth();
  const { tasks, clearTasks } = useTaskStore();
  const { alarms } = useAlarmStore();

  const [profile, setProfile] = useState<Profile>(DEFAULT_PROFILE);
  const [editMode, setEditMode] = useState(false);
  const [draft, setDraft] = useState<Profile>(DEFAULT_PROFILE);
  const [focusedField, setFocusedField] = useState<keyof Profile | null>(null);
  const [savingProfile, setSavingProfile] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [pickingPhoto, setPickingPhoto] = useState(false);

  // State Native Device Access: Biometrik (expo-local-authentication)
  const [bioCap, setBioCap] = useState<BiometricCapabilities | null>(null);
  const [biometricLockOn, setBiometricLockOn] = useState(false);
  const [bioBusy, setBioBusy] = useState(false);
  const [bioStatusMsg, setBioStatusMsg] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    AsyncStorage.getItem(PROFILE_PHOTO_KEY).then((uri) => {
      if (uri) setPhotoUri(uri);
    });
  }, []);

  const handlePickPhoto = async () => {
    if (pickingPhoto) return;
    setPickingPhoto(true);
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: 'image/*',
        copyToCacheDirectory: true,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const uri = result.assets[0].uri;
        await AsyncStorage.setItem(PROFILE_PHOTO_KEY, uri);
        setPhotoUri(uri);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Gagal memilih foto profil.';
      Alert.alert('Error', msg);
    } finally {
      setPickingPhoto(false);
    }
  };

  const handleRemovePhoto = async () => {
    await AsyncStorage.removeItem(PROFILE_PHOTO_KEY);
    setPhotoUri(null);
  };

  useEffect(() => {
    let mounted = true;
    Promise.all([getBiometricCapabilities(), getBiometricLockEnabled()]).then(([cap, enabled]) => {
      if (!mounted) return;
      setBioCap(cap);
      setBiometricLockOn(enabled);
    });
    return () => {
      mounted = false;
    };
  }, []);

  const handleToggleBiometricLock = async (nextValue: boolean) => {
    if (bioBusy) return;
    if (nextValue && bioCap && (!bioCap.hasHardware || !bioCap.isEnrolled)) {
      Alert.alert(
        'Biometrik Belum Siap',
        'Perangkat ini tidak memiliki sensor biometrik atau belum mendaftarkan Sidik Jari / Face ID di pengaturan HP.'
      );
      return;
    }

    setBioBusy(true);
    setBioStatusMsg(null);
    try {
      const prompt = nextValue
        ? 'Verifikasi biometrik untuk mengaktifkan kunci aplikasi'
        : 'Verifikasi biometrik untuk menonaktifkan kunci aplikasi';
      const result = await authenticateWithBiometrics(prompt);
      if (result.success) {
        await setBiometricLockEnabled(nextValue);
        setBiometricLockOn(nextValue);
        setBioStatusMsg({
          ok: true,
          text: nextValue
            ? 'Kunci biometrik aktif. Aplikasi akan meminta verifikasi saat dibuka kembali.'
            : 'Kunci biometrik berhasil dinonaktifkan.',
        });
      } else {
        setBioStatusMsg({ ok: false, text: result.message });
      }
    } finally {
      setBioBusy(false);
    }
  };

  const handleTestBiometric = async () => {
    if (bioBusy) return;
    setBioBusy(true);
    setBioStatusMsg(null);
    try {
      const result = await authenticateWithBiometrics(
        'Uji verifikasi biometrik perangkat pada NdangTangi'
      );
      setBioStatusMsg({ ok: result.success, text: result.message });
    } finally {
      setBioBusy(false);
    }
  };

  useEffect(() => {
    const meta = user?.user_metadata;
    if (meta && (meta.full_name || meta.nim)) {
      const fromCloud: Profile = {
        name: String(meta.full_name || user?.email?.split('@')[0] || DEFAULT_PROFILE.name),
        nim: String(meta.nim || DEFAULT_PROFILE.nim),
        prodi: String(meta.prodi || DEFAULT_PROFILE.prodi),
        semester: String(meta.semester || DEFAULT_PROFILE.semester),
        university: String(meta.university || DEFAULT_PROFILE.university),
      };
      setProfile(fromCloud);
      setDraft(fromCloud);
      return;
    }

    AsyncStorage.getItem(PROFILE_KEY).then((val) => {
      if (val) {
        const p = JSON.parse(val) as Profile;
        setProfile(p);
        setDraft(p);
      }
    });
  }, [user]);

  const handleSave = async () => {
    if (savingProfile) return;
    if (!draft.name.trim() || !draft.nim.trim()) {
      Alert.alert('Lengkapi Data', 'Nama dan NIM wajib diisi.');
      return;
    }

    setSavingProfile(true);
    try {
      const cleaned: Profile = {
        name: draft.name.trim(),
        nim: draft.nim.trim(),
        prodi: draft.prodi.trim() || DEFAULT_PROFILE.prodi,
        semester: draft.semester.trim() || DEFAULT_PROFILE.semester,
        university: draft.university.trim() || DEFAULT_PROFILE.university,
      };

      await AsyncStorage.setItem(PROFILE_KEY, JSON.stringify(cleaned));

      if (user) {
        const { error } = await supabase.auth.updateUser({
          data: {
            full_name: cleaned.name,
            nim: cleaned.nim,
            prodi: cleaned.prodi,
            semester: cleaned.semester,
            university: cleaned.university,
          },
        });
        if (error) {
          Alert.alert(
            'Info Sinkronisasi',
            `Tersimpan lokal, gagal update cloud: ${error.message}`
          );
        }
      }

      setProfile(cleaned);
      setDraft(cleaned);
      setEditMode(false);
    } finally {
      setSavingProfile(false);
    }
  };

  const handleCancel = () => {
    setDraft(profile);
    setEditMode(false);
    setFocusedField(null);
  };

  const handleSignOut = () => {
    Alert.alert(
      'Keluar dari Akun',
      'Sesi JWT di SecureStore akan dihapus dan aplikasi akan terkunci kembali.',
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Keluar',
          style: 'destructive',
          onPress: async () => {
            setSigningOut(true);
            try {
              clearTasks();
              await signOut();
            } catch (err: unknown) {
              const msg = err instanceof Error ? err.message : 'Gagal keluar dari akun.';
              Alert.alert('Error', msg);
            } finally {
              setSigningOut(false);
            }
          },
        },
      ]
    );
  };

  const totalTasks = tasks.length;
  const doneTasks = tasks.filter((t) => t.completed).length;
  const activeAlarms = alarms.filter((a) => a.enabled).length;

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      {/* Avatar & Identitas */}
      <View style={styles.avatarSection}>
        <TouchableOpacity
          style={styles.avatarWrap}
          onPress={handlePickPhoto}
          disabled={pickingPhoto}
          activeOpacity={0.85}
          accessibilityRole="button"
          accessibilityLabel="Pilih foto profil dari dokumen"
        >
          <View style={styles.avatar}>
            {photoUri ? (
              <Image source={{ uri: photoUri }} style={styles.avatarImage} />
            ) : (
              <Text style={styles.avatarText}>{getInitials(profile.name)}</Text>
            )}
          </View>
          <View style={styles.avatarBadge}>
            {pickingPhoto ? (
              <ActivityIndicator size="small" color={COLORS.textPrimary} />
            ) : (
              <Ionicons name="camera-outline" size={14} color={COLORS.textPrimary} />
            )}
          </View>
        </TouchableOpacity>

        <View style={styles.photoActionsRow}>
          <TouchableOpacity
            style={styles.photoActionBtn}
            onPress={handlePickPhoto}
            disabled={pickingPhoto}
            activeOpacity={0.8}
          >
            <Ionicons name="document-attach-outline" size={14} color={COLORS.accentText} />
            <Text style={styles.photoActionText}>
              {photoUri ? 'Ganti Foto' : 'Pilih Foto Profil'}
            </Text>
          </TouchableOpacity>

          {photoUri ? (
            <TouchableOpacity
              style={styles.photoRemoveBtn}
              onPress={handleRemovePhoto}
              activeOpacity={0.8}
            >
              <Text style={styles.photoRemoveText}>Hapus</Text>
            </TouchableOpacity>
          ) : null}
        </View>

        <Text style={styles.profileName}>{profile.name}</Text>
        <Text style={styles.profileSub}>
          {profile.prodi} • Semester {profile.semester}
        </Text>
        <Text style={styles.profileUni}>{profile.university}</Text>
      </View>

      {/* Ringkasan Cepat */}
      <View style={styles.quickStats}>
        <View style={styles.statItem}>
          <Text style={[styles.statNum, { color: COLORS.success }]}>{doneTasks}</Text>
          <Text style={styles.statLbl}>Tugas selesai</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statItem}>
          <Text style={[styles.statNum, { color: COLORS.warning }]}>
            {totalTasks - doneTasks}
          </Text>
          <Text style={styles.statLbl}>Belum selesai</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statItem}>
          <Text style={[styles.statNum, { color: COLORS.accentText }]}>{activeAlarms}</Text>
          <Text style={styles.statLbl}>Alarm aktif</Text>
        </View>
      </View>

      {/* Kartu Akun Cloud & Sesi Aman */}
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <Text style={styles.cardTitle}>Akun Cloud & Sesi</Text>
          <View style={styles.sessionBadge}>
            <View style={styles.sessionDot} />
            <Text style={styles.sessionBadgeText}>Aktif</Text>
          </View>
        </View>

        <View style={styles.infoList}>
          <View style={styles.infoListRow}>
            <Text style={styles.infoListLabel}>Email</Text>
            <Text style={styles.infoListValue} numberOfLines={1}>
              {user?.email ?? '-'}
            </Text>
          </View>
          <View style={styles.infoListRow}>
            <Text style={styles.infoListLabel}>User UID</Text>
            <Text style={styles.infoListValueMono} numberOfLines={1}>
              {user?.id ? `${user.id.slice(0, 18)}...` : '-'}
            </Text>
          </View>
          <View style={styles.infoListRow}>
            <Text style={styles.infoListLabel}>Penyimpanan</Text>
            <Text style={styles.infoListValue}>Expo SecureStore (JWT)</Text>
          </View>
        </View>
      

        <TouchableOpacity
          style={[styles.signOutBtn, signingOut && styles.signOutBtnDisabled]}
          onPress={handleSignOut}
          disabled={signingOut}
          activeOpacity={0.85}
          accessibilityRole="button"
          accessibilityLabel="Keluar dan kunci akun"
        >
          {signingOut ? (
            <ActivityIndicator size="small" color={COLORS.textPrimary} />
          ) : (
            <>
              <Ionicons name="log-out-outline" size={18} color={COLORS.textPrimary} />
              <Text style={styles.signOutBtnText}>Keluar & Kunci Akun</Text>
            </>
          )}
        </TouchableOpacity>
      </View>

      {/* Kartu Keamanan Biometrik (expo-local-authentication) */}
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <Text style={styles.cardTitle}>Keamanan Biometrik Perangkat</Text>
          <View
            style={[
              styles.bioBadge,
              bioCap?.hasHardware && bioCap?.isEnrolled
                ? styles.bioBadgeReady
                : styles.bioBadgeWarn,
            ]}
          >
            <Ionicons
              name="finger-print-outline"
              size={12}
              color={
                bioCap?.hasHardware && bioCap?.isEnrolled ? COLORS.success : COLORS.warning
              }
            />
            <Text
              style={[
                styles.bioBadgeText,
                {
                  color:
                    bioCap?.hasHardware && bioCap?.isEnrolled ? COLORS.success : COLORS.warning,
                },
              ]}
            >
              {!bioCap
                ? 'Memeriksa'
                : bioCap.hasHardware && bioCap.isEnrolled
                  ? 'Siap'
                  : 'Belum Siap'}
            </Text>
          </View>
        </View>

        <View style={styles.infoList}>
          <View style={styles.infoListRow}>
            <Text style={styles.infoListLabel}>Sensor Hardware</Text>
            <Text style={styles.infoListValue}>
              {!bioCap ? '...' : bioCap.hasHardware ? 'Tersedia' : 'Tidak Tersedia'}
            </Text>
          </View>
          <View style={styles.infoListRow}>
            <Text style={styles.infoListLabel}>Status Pendaftaran</Text>
            <Text style={styles.infoListValue}>
              {!bioCap ? '...' : bioCap.isEnrolled ? 'Terdaftar di Perangkat' : 'Belum Terdaftar'}
            </Text>
          </View>
          <View style={styles.infoListRow}>
            <Text style={styles.infoListLabel}>Metode Didukung</Text>
            <Text style={styles.infoListValue}>
              {bioCap ? bioCap.primaryLabel : '...'}
            </Text>
          </View>
        </View>

        <View style={styles.bioSwitchRow}>
          <View style={styles.bioSwitchCopy}>
            <Text style={styles.bioSwitchTitle}>Kunci Aplikasi Saat Dibuka</Text>
            <Text style={styles.bioSwitchSub}>
              Minta verifikasi biometrik atau sandi HP saat membuka ulang aplikasi.
            </Text>
          </View>
          <Switch
            value={biometricLockOn}
            onValueChange={handleToggleBiometricLock}
            disabled={bioBusy || !bioCap}
            trackColor={{ false: COLORS.borderInteractive, true: COLORS.accent }}
            thumbColor={COLORS.textPrimary}
            accessibilityLabel="Aktifkan kunci aplikasi dengan biometrik"
          />
        </View>

        {bioStatusMsg ? (
          <View
            style={[
              styles.bioFeedbackBox,
              bioStatusMsg.ok ? styles.bioFeedbackOk : styles.bioFeedbackErr,
            ]}
          >
            <Ionicons
              name={bioStatusMsg.ok ? 'checkmark-circle-outline' : 'alert-circle-outline'}
              size={16}
              color={bioStatusMsg.ok ? COLORS.success : COLORS.dangerText}
            />
            <Text
              style={[
                styles.bioFeedbackText,
                { color: bioStatusMsg.ok ? COLORS.success : COLORS.dangerText },
              ]}
            >
              {bioStatusMsg.text}
            </Text>
          </View>
        ) : null}

        <TouchableOpacity
          style={[styles.bioTestBtn, bioBusy && styles.signOutBtnDisabled]}
          onPress={handleTestBiometric}
          disabled={bioBusy}
          activeOpacity={0.85}
          accessibilityRole="button"
          accessibilityLabel="Uji verifikasi biometrik perangkat"
        >
          {bioBusy ? (
            <ActivityIndicator size="small" color={COLORS.accentText} />
          ) : (
            <>
              <Ionicons name="finger-print-outline" size={18} color={COLORS.accentText} />
              <Text style={styles.bioTestBtnText}>Uji Verifikasi Biometrik</Text>
            </>
          )}
        </TouchableOpacity>
      </View>

      {/* Kartu Pusat Push Notification (Modul 6) */}
      <TouchableOpacity
        style={styles.card}
        onPress={() => router.push('/notifications')}
        activeOpacity={0.85}
        accessibilityRole="button"
        accessibilityLabel="Buka Pusat Push Notification dan Token Perangkat"
      >
        <View style={styles.cardHeader}>
          <Text style={styles.cardTitle}>Push Notification &amp; Token</Text>
          <Ionicons name="chevron-forward" size={18} color={COLORS.accentText} />
        </View>
        <Text style={styles.bioSwitchSub}>
          Kelola pengingat lokal, ambil ExponentPushToken perangkat, dan uji deep-linking notifikasi.
        </Text>
      </TouchableOpacity>

      {/* Data Mahasiswa */}
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <Text style={styles.cardTitle}>Data Mahasiswa</Text>
          {!editMode ? (
            <TouchableOpacity
              style={styles.editBtn}
              onPress={() => setEditMode(true)}
              hitSlop={HIT_SLOP}
              accessibilityRole="button"
              accessibilityLabel="Edit data mahasiswa"
            >
              <Ionicons name="create-outline" size={14} color={COLORS.accentText} />
              <Text style={styles.editBtnText}>Edit</Text>
            </TouchableOpacity>
          ) : (
            <View style={styles.editActions}>
              <TouchableOpacity
                style={styles.cancelEditBtn}
                onPress={handleCancel}
                disabled={savingProfile}
                accessibilityRole="button"
                accessibilityLabel="Batalkan edit profil"
              >
                <Text style={styles.cancelEditText}>Batal</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.saveEditBtn}
                onPress={handleSave}
                disabled={savingProfile}
                accessibilityRole="button"
                accessibilityLabel="Simpan perubahan profil"
              >
                {savingProfile ? (
                  <ActivityIndicator size="small" color={COLORS.textOnAccent} />
                ) : (
                  <Text style={styles.saveEditText}>Simpan</Text>
                )}
              </TouchableOpacity>
            </View>
          )}
        </View>
        <InfoField
          label="Nama Lengkap"
          value={profile.name}
          draftValue={draft.name}
          editMode={editMode}
          isFocused={focusedField === 'name'}
          onFocus={() => setFocusedField('name')}
          onBlur={() => setFocusedField(null)}
          onChangeText={(v) => setDraft((d) => ({ ...d, name: v }))}
        />
        <InfoField
          label="NIM"
          value={profile.nim}
          draftValue={draft.nim}
          editMode={editMode}
          isFocused={focusedField === 'nim'}
          onFocus={() => setFocusedField('nim')}
          onBlur={() => setFocusedField(null)}
          onChangeText={(v) => setDraft((d) => ({ ...d, nim: v }))}
        />
        <InfoField
          label="Program Studi"
          value={profile.prodi}
          draftValue={draft.prodi}
          editMode={editMode}
          isFocused={focusedField === 'prodi'}
          onFocus={() => setFocusedField('prodi')}
          onBlur={() => setFocusedField(null)}
          onChangeText={(v) => setDraft((d) => ({ ...d, prodi: v }))}
        />
        <InfoField
          label="Semester"
          value={profile.semester}
          draftValue={draft.semester}
          editMode={editMode}
          isFocused={focusedField === 'semester'}
          onFocus={() => setFocusedField('semester')}
          onBlur={() => setFocusedField(null)}
          onChangeText={(v) => setDraft((d) => ({ ...d, semester: v }))}
        />
        <InfoField
          label="Universitas"
          value={profile.university}
          draftValue={draft.university}
          editMode={editMode}
          isFocused={focusedField === 'university'}
          onFocus={() => setFocusedField('university')}
          onBlur={() => setFocusedField(null)}
          onChangeText={(v) => setDraft((d) => ({ ...d, university: v }))}
        />
      </View>

      {/* Identitas Footer */}
      <View style={styles.footer}>
        <Text style={styles.footerName}>{profile.name}</Text>
        <Text style={styles.footerNim}>NIM: {profile.nim}</Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.bg },
  content: { padding: 20, paddingTop: 56, paddingBottom: 40 },
  avatarSection: { alignItems: 'center', marginBottom: 24 },
  avatarWrap: {
    position: 'relative',
    marginBottom: 10,
  },
  avatar: {
    width: 84,
    height: 84,
    borderRadius: 42,
    backgroundColor: COLORS.accent,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarImage: {
    width: '100%',
    height: '100%',
  },
  avatarBadge: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 2,
    borderColor: COLORS.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  photoActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.accentSoft,
    borderWidth: 1,
    borderColor: COLORS.accentBorder,
    borderRadius: RADIUS.sm,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  photoActionText: {
    color: COLORS.accentText,
    fontSize: 12,
    fontWeight: '700',
  },
  photoRemoveBtn: {
    backgroundColor: COLORS.surfaceRecessed,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.sm,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  photoRemoveText: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '700',
  },
  avatarText: {
    color: COLORS.textOnAccent,
    fontSize: 26,
    fontWeight: '900',
    letterSpacing: 1,
  },
  profileName: {
    color: COLORS.textPrimary,
    fontSize: 21,
    fontWeight: '900',
    textAlign: 'center',
  },
  profileSub: {
    color: COLORS.accentText,
    fontSize: 13,
    fontWeight: '700',
    marginTop: 4,
  },
  profileUni: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '500',
    marginTop: 2,
  },
  quickStats: {
    flexDirection: 'row',
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.lg,
    padding: 16,
    marginBottom: 18,
  },
  statItem: { flex: 1, alignItems: 'center' },
  statNum: { fontSize: 24, fontWeight: '900', fontVariant: ['tabular-nums'] },
  statLbl: {
    color: COLORS.textSecondary,
    fontSize: 11,
    fontWeight: '600',
    marginTop: 3,
    textAlign: 'center',
  },
  statDivider: { width: 1, backgroundColor: COLORS.border, marginHorizontal: 4 },
  card: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.lg,
    padding: 18,
    marginBottom: 16,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  cardTitle: {
    color: COLORS.textPrimary,
    fontSize: 14,
    fontWeight: '800',
  },
  sessionBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.successSoft,
    borderWidth: 1,
    borderColor: COLORS.successBorder,
    borderRadius: RADIUS.xs,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  sessionDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: COLORS.success },
  sessionBadgeText: {
    color: COLORS.success,
    fontSize: 11,
    fontWeight: '800',
  },
  signOutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.danger,
    borderRadius: RADIUS.md,
    minHeight: 48,
    marginTop: 18,
  },
  signOutBtnDisabled: { opacity: 0.65 },
  signOutBtnText: {
    color: COLORS.textPrimary,
    fontSize: 14,
    fontWeight: '800',
  },
  bioBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderWidth: 1,
    borderRadius: RADIUS.xs,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  bioBadgeReady: {
    backgroundColor: COLORS.successSoft,
    borderColor: COLORS.successBorder,
  },
  bioBadgeWarn: {
    backgroundColor: COLORS.warningSoft,
    borderColor: COLORS.warningBorder,
  },
  bioBadgeText: {
    fontSize: 11,
    fontWeight: '800',
  },
  bioSwitchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginTop: 16,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderSubtle,
  },
  bioSwitchCopy: {
    flex: 1,
  },
  bioSwitchTitle: {
    color: COLORS.textPrimary,
    fontSize: 13,
    fontWeight: '800',
  },
  bioSwitchSub: {
    color: COLORS.textSecondary,
    fontSize: 12,
    lineHeight: 17,
    marginTop: 2,
  },
  bioFeedbackBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    borderWidth: 1,
    borderRadius: RADIUS.sm,
    padding: 10,
    marginTop: 12,
  },
  bioFeedbackOk: {
    backgroundColor: COLORS.successSoft,
    borderColor: COLORS.successBorder,
  },
  bioFeedbackErr: {
    backgroundColor: COLORS.dangerSoft,
    borderColor: COLORS.dangerBorder,
  },
  bioFeedbackText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    lineHeight: 17,
  },
  bioTestBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.accentSoft,
    borderWidth: 1,
    borderColor: COLORS.accentBorder,
    borderRadius: RADIUS.md,
    minHeight: 46,
    marginTop: 14,
  },
  bioTestBtnText: {
    color: COLORS.accentText,
    fontSize: 13,
    fontWeight: '800',
  },
  editBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.accentSoft,
    borderWidth: 1,
    borderColor: COLORS.accentBorder,
    borderRadius: RADIUS.sm,
    paddingHorizontal: 12,
    minHeight: 40,
  },
  editBtnText: { color: COLORS.accentText, fontSize: 12, fontWeight: '800' },
  editActions: { flexDirection: 'row', gap: 8 },
  cancelEditBtn: {
    backgroundColor: COLORS.surfaceRecessed,
    borderWidth: 1,
    borderColor: COLORS.borderInteractive,
    borderRadius: RADIUS.sm,
    paddingHorizontal: 12,
    minHeight: 40,
    justifyContent: 'center',
  },
  cancelEditText: { color: COLORS.textSecondary, fontSize: 12, fontWeight: '700' },
  saveEditBtn: {
    backgroundColor: COLORS.accent,
    borderRadius: RADIUS.sm,
    paddingHorizontal: 14,
    minHeight: 40,
    minWidth: 68,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveEditText: { color: COLORS.textOnAccent, fontSize: 12, fontWeight: '800' },
  fieldRow: {
    paddingVertical: 11,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderSubtle,
  },
  fieldLabel: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '700',
    marginBottom: 4,
  },
  fieldValue: { color: COLORS.textPrimary, fontSize: 14, fontWeight: '600' },
  fieldInput: {
    backgroundColor: COLORS.surfaceRecessed,
    borderWidth: 1,
    borderColor: COLORS.borderInteractive,
    borderRadius: RADIUS.sm,
    paddingHorizontal: 12,
    minHeight: 44,
    color: COLORS.textPrimary,
    fontSize: 14,
  },
  fieldInputFocused: {
    borderColor: COLORS.borderFocus,
    borderWidth: 1.5,
  },
  infoList: { gap: 11 },
  infoListRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
  },
  infoListLabel: { color: COLORS.textMuted, fontSize: 12, fontWeight: '600' },
  infoListValue: {
    color: COLORS.textPrimary,
    fontSize: 13,
    fontWeight: '700',
    flexShrink: 1,
    textAlign: 'right',
  },
  infoListValueMono: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '600',
    flexShrink: 1,
    textAlign: 'right',
  },
  footer: {
    alignItems: 'center',
    marginTop: 20,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderSubtle,
  },
  footerName: { color: COLORS.textPrimary, fontSize: 12, fontWeight: '800' },
  footerNim: { color: COLORS.accentText, fontSize: 12, fontWeight: '700', marginTop: 2 },
});
