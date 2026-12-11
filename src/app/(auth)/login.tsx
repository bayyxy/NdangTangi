// src/app/(auth)/login.tsx
// Halaman Autentikasi (Daftar & Masuk) menggunakan Supabase Auth + SecureStore

import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { supabase } from '../../lib/supabase';
import { COLORS, RADIUS } from '../../constants/theme';

type FieldName = 'name' | 'nim' | 'email' | 'password';

export default function LoginScreen() {
  const [isRegistering, setIsRegistering] = useState(false);
  const [fullName, setFullName] = useState('');
  const [nim, setNim] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [focusedField, setFocusedField] = useState<FieldName | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const toggleMode = () => {
    setIsRegistering((prev) => !prev);
    setErrorMessage(null);
    setSuccessMessage(null);
  };

  const handleAuth = async () => {
    // [LOADING STATE] Cegah multiple submission saat request sedang berjalan
    if (loading) return;

    // [UX INPUT] Hapus spasi tak terlihat (.trim()) & validasi input sebelum dikirim
    const cleanEmail = email.trim().toLowerCase();
    const cleanPassword = password.trim();
    const cleanName = fullName.trim();
    const cleanNim = nim.trim();

    setErrorMessage(null);
    setSuccessMessage(null);

    if (!cleanEmail) {
      setErrorMessage('Alamat email wajib diisi.');
      return;
    }

    if (cleanPassword.length < 6) {
      setErrorMessage('Kata sandi minimal 6 karakter.');
      return;
    }

    if (isRegistering && !cleanName) {
      setErrorMessage('Nama lengkap wajib diisi saat mendaftar.');
      return;
    }

    // [LOADING STATE] Mulai loading
    setLoading(true);

    try {
      if (isRegistering) {
        // [SIGN UP] Daftar akun baru ke Supabase Auth beserta metadata Nama & NIM
        const { data, error } = await supabase.auth.signUp({
          email: cleanEmail,
          password: cleanPassword,
          options: {
            data: {
              full_name: cleanName,
              nim: cleanNim || '-',
              prodi: 'Teknik Informatika',
              semester: '5',
              university: 'Universitas Muhammadiyah Malang',
              role: 'student',
            },
          },
        });

        if (error) {
          setErrorMessage(error.message);
        } else if (data.session) {
          setSuccessMessage('Pendaftaran berhasil. Mengarahkan ke beranda...');
        } else {
          setSuccessMessage(
            'Akun berhasil dibuat. Periksa email verifikasi atau langsung masuk jika konfirmasi email dinonaktifkan.'
          );
          setIsRegistering(false);
        }
      } else {
        // [SIGN IN] Verifikasi kredensial email & password ke Supabase Auth
        const { error } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password: cleanPassword,
        });

        if (error) {
          setErrorMessage(error.message);
        }
      }
    } catch (err: unknown) {
      // [ERROR HANDLING] Tangani error runtime/jaringan agar aplikasi tidak crash
      const msg =
        err instanceof Error ? err.message : 'Terjadi gangguan jaringan. Coba lagi.';
      setErrorMessage(msg);
    } finally {
      // [LOADING STATE] Hentikan loading setelah proses selesai
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.brandHeader}>
          <View style={styles.brandRow}>
            <View style={styles.brandMark}>
              <Ionicons name="alarm-outline" size={20} color={COLORS.textOnAccent} />
            </View>
            <Text style={styles.brandName}>NdangTangi</Text>
          </View>
          <Text style={styles.appTitle}>
            {isRegistering ? 'Buat akun baru' : 'Masuk ke akunmu'}
          </Text>
          <Text style={styles.appSubtitle}>
            {isRegistering
              ? 'Simpan jadwal tugas dan progres harian ke akun cloud pribadimu.'
              : 'Lanjutkan pengelolaan alarm bangun pagi dan jadwal kuliah hari ini.'}
          </Text>
        </View>

        <View style={styles.card}>
          {isRegistering && (
            <>
              <View style={styles.fieldGroup}>
                <Text style={styles.label}>Nama lengkap</Text>
                <TextInput
                  style={[styles.input, focusedField === 'name' && styles.inputFocused]}
                  placeholder="Nama lengkap kamu"
                  placeholderTextColor={COLORS.textMuted}
                  value={fullName}
                  onChangeText={setFullName}
                  onFocus={() => setFocusedField('name')}
                  onBlur={() => setFocusedField(null)}
                  autoCapitalize="words"
                  editable={!loading}
                  accessibilityLabel="Nama lengkap"
                />
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.label}>NIM (opsional)</Text>
                <TextInput
                  style={[styles.input, focusedField === 'nim' && styles.inputFocused]}
                  placeholder="Nomor Induk Mahasiswa"
                  placeholderTextColor={COLORS.textMuted}
                  value={nim}
                  onChangeText={setNim}
                  onFocus={() => setFocusedField('nim')}
                  onBlur={() => setFocusedField(null)}
                  keyboardType="number-pad"
                  autoCapitalize="none"
                  autoCorrect={false}
                  editable={!loading}
                  accessibilityLabel="NIM opsional"
                />
              </View>
            </>
          )}

          {/* [UX INPUT - EMAIL] Keyboard email, tanpa auto-kapital & auto-koreksi */}
          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Alamat email</Text>
            <TextInput
              style={[styles.input, focusedField === 'email' && styles.inputFocused]}
              placeholder="email@example.com"
              placeholderTextColor={COLORS.textMuted}
              value={email}
              onChangeText={setEmail}
              onFocus={() => setFocusedField('email')}
              onBlur={() => setFocusedField(null)}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              textContentType="emailAddress"
              editable={!loading}
              accessibilityLabel="Alamat email"
            />
          </View>

          {/* [UX INPUT - PASSWORD] Masking secureTextEntry + tombol tampil/sembunyikan */}
          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Kata sandi</Text>
            <View
              style={[
                styles.passwordRow,
                focusedField === 'password' && styles.inputFocused,
              ]}
            >
              <TextInput
                style={styles.passwordInput}
                placeholder="Minimal 6 karakter"
                placeholderTextColor={COLORS.textMuted}
                value={password}
                onChangeText={setPassword}
                onFocus={() => setFocusedField('password')}
                onBlur={() => setFocusedField(null)}
                secureTextEntry={!showPassword}
                autoCapitalize="none"
                autoCorrect={false}
                textContentType={isRegistering ? 'newPassword' : 'password'}
                editable={!loading}
                accessibilityLabel="Kata sandi"
              />
              <TouchableOpacity
                style={styles.eyeButton}
                onPress={() => setShowPassword((prev) => !prev)}
                disabled={loading}
                accessibilityRole="button"
                accessibilityLabel={
                  showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'
                }
              >
                <Ionicons
                  name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                  size={20}
                  color={COLORS.textSecondary}
                />
              </TouchableOpacity>
            </View>
          </View>

          {/* [ERROR HANDLING UI] Menampilkan pesan error dari validasi / Supabase */}
          {errorMessage && (
            <View style={styles.errorBox} accessibilityRole="alert">
              <Ionicons name="alert-circle" size={18} color={COLORS.dangerText} />
              <Text style={styles.errorText}>{errorMessage}</Text>
            </View>
          )}

          {successMessage && (
            <View style={styles.successBox} accessibilityRole="alert">
              <Ionicons name="checkmark-circle" size={18} color={COLORS.success} />
              <Text style={styles.successText}>{successMessage}</Text>
            </View>
          )}

          {/* [LOADING STATE UI] Tombol dinonaktifkan & tampilkan spinner saat request berjalan */}
          <TouchableOpacity
            style={[styles.submitButton, loading && styles.submitButtonDisabled]}
            onPress={handleAuth}
            disabled={loading}
            activeOpacity={0.85}
            accessibilityRole="button"
            accessibilityLabel={isRegistering ? 'Daftar Akun' : 'Masuk ke Aplikasi'}
          >
            {loading ? (
              <ActivityIndicator size="small" color={COLORS.textOnAccent} />
            ) : (
              <Text style={styles.submitButtonText}>
                {isRegistering ? 'Daftar dan Masuk' : 'Masuk ke Akun'}
              </Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.switchModeBtn}
            onPress={toggleMode}
            disabled={loading}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel={isRegistering ? 'Pindah ke halaman masuk' : 'Pindah ke halaman daftar'}
          >
            <Text style={styles.switchModeText}>
              {isRegistering ? 'Sudah punya akun? ' : 'Belum punya akun? '}
              <Text style={styles.switchModeHighlight}>
                {isRegistering ? 'Masuk di sini' : 'Daftar di sini'}
              </Text>
            </Text>
          </TouchableOpacity>
        </View>

        <View style={styles.securityNote}>
          <Ionicons name="lock-closed-outline" size={14} color={COLORS.textMuted} />
          <Text style={styles.securityNoteText}>
            Sesi tersimpan terenkripsi dengan Expo SecureStore
          </Text>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 22,
    paddingVertical: 40,
  },
  brandHeader: {
    marginBottom: 24,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 16,
  },
  brandMark: {
    width: 34,
    height: 34,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandName: {
    color: COLORS.textPrimary,
    fontSize: 17,
    fontWeight: '900',
    letterSpacing: -0.3,
  },
  appTitle: {
    color: COLORS.textPrimary,
    fontSize: 28,
    fontWeight: '900',
    letterSpacing: -0.5,
  },
  appSubtitle: {
    color: COLORS.textSecondary,
    fontSize: 14,
    lineHeight: 21,
    marginTop: 6,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.xl,
    padding: 20,
  },
  fieldGroup: {
    marginBottom: 16,
  },
  label: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 8,
  },
  input: {
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.borderInteractive,
    borderRadius: RADIUS.md,
    paddingHorizontal: 14,
    minHeight: 48,
    color: COLORS.textPrimary,
    fontSize: 14,
  },
  inputFocused: {
    borderColor: COLORS.borderFocus,
    borderWidth: 1.5,
  },
  passwordRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.borderInteractive,
    borderRadius: RADIUS.md,
    minHeight: 48,
  },
  passwordInput: {
    flex: 1,
    paddingHorizontal: 14,
    minHeight: 46,
    color: COLORS.textPrimary,
    fontSize: 14,
  },
  eyeButton: {
    width: 46,
    height: 46,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.dangerSoft,
    borderWidth: 1,
    borderColor: COLORS.dangerBorder,
    borderRadius: RADIUS.sm,
    padding: 12,
    marginBottom: 16,
  },
  errorText: {
    flex: 1,
    color: COLORS.textPrimary,
    fontSize: 13,
    fontWeight: '600',
    lineHeight: 18,
  },
  successBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.successSoft,
    borderWidth: 1,
    borderColor: COLORS.successBorder,
    borderRadius: RADIUS.sm,
    padding: 12,
    marginBottom: 16,
  },
  successText: {
    flex: 1,
    color: COLORS.textPrimary,
    fontSize: 13,
    fontWeight: '600',
    lineHeight: 18,
  },
  submitButton: {
    backgroundColor: COLORS.accent,
    borderRadius: RADIUS.md,
    minHeight: 50,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  submitButtonDisabled: {
    opacity: 0.65,
  },
  submitButtonText: {
    color: COLORS.textOnAccent,
    fontSize: 15,
    fontWeight: '900',
    letterSpacing: 0.2,
  },
  switchModeBtn: {
    marginTop: 14,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  switchModeText: {
    color: COLORS.textSecondary,
    fontSize: 13,
    fontWeight: '500',
  },
  switchModeHighlight: {
    color: COLORS.accentText,
    fontWeight: '800',
  },
  securityNote: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 22,
  },
  securityNoteText: {
    color: COLORS.textMuted,
    fontSize: 12,
    fontWeight: '500',
  },
});
