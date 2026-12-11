// src/components/BiometricLockScreen.tsx
// Layar pengunci biometrik penuh saat kunci perangkat aktif

import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, RADIUS } from '../constants/theme';

interface BiometricLockScreenProps {
  userEmail?: string;
  biometricLabel: string;
  authenticating: boolean;
  errorMessage: string | null;
  onUnlock: () => void;
  onSignOutFallback: () => void;
}

export default function BiometricLockScreen({
  userEmail,
  biometricLabel,
  authenticating,
  errorMessage,
  onUnlock,
  onSignOutFallback,
}: BiometricLockScreenProps) {
  const autoPrompted = useRef(false);

  useEffect(() => {
    if (!autoPrompted.current) {
      autoPrompted.current = true;
      onUnlock();
    }
  }, [onUnlock]);

  return (
    <View style={styles.overlay} accessibilityViewIsModal>
      <View style={styles.card}>
        <View style={styles.iconWrap}>
          <Ionicons name="finger-print-outline" size={38} color={COLORS.accentText} />
        </View>

        <Text style={styles.title}>NdangTangi Terkunci</Text>
        <Text style={styles.subtitle}>
          Verifikasi menggunakan {biometricLabel} untuk mengakses jadwal dan alarm Anda.
        </Text>

        {userEmail ? (
          <View style={styles.accountPill}>
            <Ionicons name="shield-checkmark-outline" size={14} color={COLORS.success} />
            <Text style={styles.accountText} numberOfLines={1}>
              {userEmail}
            </Text>
          </View>
        ) : null}

        {errorMessage ? (
          <View style={styles.errorBox}>
            <Ionicons name="alert-circle-outline" size={16} color={COLORS.dangerText} />
            <Text style={styles.errorText}>{errorMessage}</Text>
          </View>
        ) : null}

        <TouchableOpacity
          style={[styles.unlockBtn, authenticating && styles.unlockBtnDisabled]}
          onPress={onUnlock}
          disabled={authenticating}
          activeOpacity={0.85}
          accessibilityRole="button"
          accessibilityLabel={`Buka aplikasi dengan ${biometricLabel}`}
        >
          {authenticating ? (
            <ActivityIndicator size="small" color={COLORS.textOnAccent} />
          ) : (
            <>
              <Ionicons name="lock-open-outline" size={18} color={COLORS.textOnAccent} />
              <Text style={styles.unlockBtnText}>Buka dengan {biometricLabel}</Text>
            </>
          )}
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.fallbackBtn}
          onPress={onSignOutFallback}
          disabled={authenticating}
          activeOpacity={0.8}
          accessibilityRole="button"
          accessibilityLabel="Keluar dan login ulang dengan email"
        >
          <Text style={styles.fallbackBtnText}>Keluar & Login Ulang</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: COLORS.bg,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
    zIndex: 999,
  },
  card: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.xl,
    padding: 24,
    alignItems: 'center',
  },
  iconWrap: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: COLORS.accentSoft,
    borderWidth: 1,
    borderColor: COLORS.accentBorder,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  title: {
    color: COLORS.textPrimary,
    fontSize: 22,
    fontWeight: '900',
    textAlign: 'center',
  },
  subtitle: {
    color: COLORS.textSecondary,
    fontSize: 13,
    lineHeight: 20,
    textAlign: 'center',
    marginTop: 6,
  },
  accountPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.surfaceRecessed,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.sm,
    paddingHorizontal: 12,
    paddingVertical: 7,
    marginTop: 16,
    maxWidth: '100%',
  },
  accountText: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '600',
    flexShrink: 1,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    width: '100%',
    backgroundColor: COLORS.dangerSoft,
    borderWidth: 1,
    borderColor: COLORS.dangerBorder,
    borderRadius: RADIUS.sm,
    padding: 10,
    marginTop: 14,
  },
  errorText: {
    flex: 1,
    color: COLORS.dangerText,
    fontSize: 12,
    fontWeight: '600',
    lineHeight: 17,
  },
  unlockBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    width: '100%',
    minHeight: 50,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.accent,
    marginTop: 20,
  },
  unlockBtnDisabled: {
    opacity: 0.7,
  },
  unlockBtnText: {
    color: COLORS.textOnAccent,
    fontSize: 14,
    fontWeight: '900',
  },
  fallbackBtn: {
    marginTop: 12,
    minHeight: 44,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.borderInteractive,
    backgroundColor: COLORS.surfaceRecessed,
  },
  fallbackBtnText: {
    color: COLORS.textSecondary,
    fontSize: 13,
    fontWeight: '700',
  },
});
