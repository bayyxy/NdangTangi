// src/app/briefing/index.tsx
// Layar Utama Briefing Pagi & Cuaca GPS (Modul 3 API + Modul 5 expo-location)

import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { BriefingData } from '../../types/briefing';
import { getCompleteBriefing } from '../../services/briefingService';
import LoadingIndicator from '../../components/LoadingIndicator';
import ErrorMessage from '../../components/ErrorMessage';
import TipCard from '../../components/TipCard';
import { COLORS, RADIUS } from '../../constants/theme';

export default function BriefingScreen() {
  const [data, setData] = useState<BriefingData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadBriefingData = useCallback(async () => {
    try {
      setErrorMessage(null);
      const result = await getCompleteBriefing();
      setData(result);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Gagal menghubungi server API.';
      setErrorMessage(msg);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadBriefingData();
  }, [loadBriefingData]);

  const handleRefresh = () => {
    if (refreshing) return;
    setRefreshing(true);
    loadBriefingData();
  };

  const isGpsActive = data?.location.source === 'gps';

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.contentContainer}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={handleRefresh}
          tintColor={COLORS.accent}
          colors={[COLORS.accent]}
        />
      }
    >
      {/* Header Halaman */}
      <View style={styles.header}>
        <Text style={styles.pageTitle}>Briefing Kesiapan Pagi</Text>
        <Text style={styles.pageSubtitle}>
          Prakiraan cuaca berdasarkan lokasi GPS perangkat dan rekomendasi sebelum berangkat kuliah
        </Text>
        <Text style={styles.timeTag}>
          {data ? `Diperbarui pukul ${data.fetchedAt}` : 'Mendeteksi lokasi & server cuaca...'}
        </Text>
      </View>

      {/* Konten Utama: Loading, Error, atau Data */}
      {loading ? (
        <LoadingIndicator message="Membaca GPS perangkat dan memuat cuaca Open-Meteo..." />
      ) : errorMessage ? (
        <ErrorMessage message={errorMessage} onRetry={loadBriefingData} />
      ) : data ? (
        <>
          {/* 1. KARTU CUACA REAL-TIME (EXPO-LOCATION + OPEN-METEO API) */}
          <View style={styles.weatherCard}>
            <View style={styles.cardHeaderRow}>
              <View style={styles.locationBlock}>
                <View style={styles.tagRow}>
                  <Text style={styles.sectionTag}>SENSOR CUACA & GPS</Text>
                  <View
                    style={[
                      styles.gpsBadge,
                      isGpsActive ? styles.gpsBadgeActive : styles.gpsBadgeFallback,
                    ]}
                  >
                    <Ionicons
                      name={isGpsActive ? 'navigate' : 'location-outline'}
                      size={11}
                      color={isGpsActive ? COLORS.success : COLORS.warning}
                    />
                    <Text
                      style={[
                        styles.gpsBadgeText,
                        { color: isGpsActive ? COLORS.success : COLORS.warning },
                      ]}
                    >
                      {isGpsActive ? 'GPS AKTIF' : 'LOKASI DEFAULT'}
                    </Text>
                  </View>
                </View>

                <Text style={styles.locationTitle}>{data.location.locationName}</Text>
                <Text style={styles.coordsText}>
                  {data.location.latitude.toFixed(4)}, {data.location.longitude.toFixed(4)}
                </Text>
              </View>

              <View style={styles.weatherCodeBadge}>
                <Text style={styles.weatherCodeText}>{data.weather.conditionLabel}</Text>
              </View>
            </View>

            {data.location.permissionDenied && (
              <View style={styles.permissionBanner}>
                <Ionicons name="alert-circle-outline" size={16} color={COLORS.warning} />
                <Text style={styles.permissionBannerText}>
                  Izin lokasi ditolak. Menggunakan koordinat default Kampus III UMM. Aktifkan izin
                  lokasi di pengaturan HP lalu tekan Perbarui Lokasi GPS.
                </Text>
              </View>
            )}

            <View style={styles.weatherMainRow}>
              <Text style={styles.tempText}>{data.weather.temperature}°C</Text>
              <View style={styles.weatherStats}>
                <View style={styles.statItem}>
                  <Text style={styles.statLabel}>KELEMBABAN</Text>
                  <Text style={styles.statValue}>{data.weather.humidity}%</Text>
                </View>
                <View style={styles.statItem}>
                  <Text style={styles.statLabel}>KECEPATAN ANGIN</Text>
                  <Text style={styles.statValue}>{data.weather.windSpeed} km/h</Text>
                </View>
              </View>
            </View>

            <View style={styles.adviceBox}>
              <Text style={styles.adviceLabel}>SARAN PERSIAPAN BERANGKAT</Text>
              <Text style={styles.adviceText}>{data.weather.campusAdvice}</Text>
            </View>

            <TouchableOpacity
              style={[styles.gpsRefreshBtn, refreshing && styles.gpsRefreshBtnDisabled]}
              onPress={handleRefresh}
              disabled={refreshing}
              activeOpacity={0.85}
              accessibilityRole="button"
              accessibilityLabel="Perbarui lokasi GPS dan cuaca"
            >
              {refreshing ? (
                <ActivityIndicator size="small" color={COLORS.accentText} />
              ) : (
                <>
                  <Ionicons name="locate-outline" size={17} color={COLORS.accentText} />
                  <Text style={styles.gpsRefreshBtnText}>Perbarui Lokasi GPS</Text>
                </>
              )}
            </TouchableOpacity>
          </View>

          {/* 2. KARTU MOTIVASI HARIAN (DUMMYJSON QUOTE API) */}
          <View style={styles.quoteCard}>
            <Text style={styles.sectionTag}>MOTIVASI HARIAN DUMMYJSON API</Text>
            <Text style={styles.quoteText}>{`"${data.quote.quote}"`}</Text>
            <Text style={styles.quoteAuthor}>Penulis: {data.quote.author}</Text>
          </View>

          {/* 3. DAFTAR PANDUAN & TIPS KAMPUS (DYNAMIC ROUTE DEMO) */}
          <View style={styles.tipsSection}>
            <View style={styles.tipsHeaderRow}>
              <Text style={styles.sectionTag}>PANDUAN & AKSI KESIAPAN KULIAH</Text>
              <Text style={styles.tipsCount}>{data.tips.length} Artikel</Text>
            </View>
            <Text style={styles.tipsSub}>
              Ketuk salah satu kartu di bawah untuk membaca langkah persiapan lengkap.
            </Text>

            {data.tips.map((tip) => (
              <TipCard key={tip.id} tip={tip} />
            ))}
          </View>
        </>
      ) : null}

      {/* Tombol Kembali ke Alarm */}
      <TouchableOpacity
        style={styles.backButton}
        onPress={() => router.back()}
        activeOpacity={0.8}
        accessibilityRole="button"
        accessibilityLabel="Kembali ke Manajemen Alarm"
      >
        <Ionicons name="arrow-back" size={16} color={COLORS.accentText} />
        <Text style={styles.backButtonText}>KEMBALI KE MENU ALARM</Text>
      </TouchableOpacity>

      {/* Identitas Mahasiswa */}
      <View style={styles.footer}>
        <Text style={styles.footerName}>Bayu Adi Nugroho</Text>
        <Text style={styles.footerNim}>NIM: 202410370110193</Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  contentContainer: {
    padding: 16,
    paddingBottom: 40,
  },
  header: {
    marginBottom: 16,
  },
  timeTag: {
    color: COLORS.textMuted,
    fontSize: 12,
    fontWeight: '600',
    marginTop: 6,
  },
  pageTitle: {
    color: COLORS.textPrimary,
    fontSize: 24,
    fontWeight: '900',
  },
  pageSubtitle: {
    color: COLORS.textSecondary,
    fontSize: 13,
    marginTop: 4,
    lineHeight: 19,
  },
  sectionTag: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.accentText,
    letterSpacing: 0.6,
  },
  weatherCard: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.lg,
    padding: 18,
    marginBottom: 14,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 10,
    marginBottom: 12,
  },
  locationBlock: {
    flex: 1,
    gap: 4,
  },
  tagRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  gpsBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: RADIUS.xs,
    borderWidth: 1,
  },
  gpsBadgeActive: {
    backgroundColor: COLORS.successSoft,
    borderColor: COLORS.successBorder,
  },
  gpsBadgeFallback: {
    backgroundColor: COLORS.warningSoft,
    borderColor: COLORS.warningBorder,
  },
  gpsBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  locationTitle: {
    color: COLORS.textPrimary,
    fontSize: 15,
    fontWeight: '800',
  },
  coordsText: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  weatherCodeBadge: {
    backgroundColor: COLORS.surfaceElevated,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.xs,
    borderWidth: 1,
    borderColor: COLORS.borderInteractive,
  },
  weatherCodeText: {
    color: COLORS.accentText,
    fontSize: 11,
    fontWeight: '700',
  },
  permissionBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: COLORS.warningSoft,
    borderWidth: 1,
    borderColor: COLORS.warningBorder,
    borderRadius: RADIUS.sm,
    padding: 10,
    marginBottom: 12,
  },
  permissionBannerText: {
    flex: 1,
    color: COLORS.textPrimary,
    fontSize: 12,
    lineHeight: 17,
  },
  weatherMainRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    marginBottom: 12,
  },
  tempText: {
    color: COLORS.textPrimary,
    fontSize: 48,
    fontWeight: '900',
    letterSpacing: -1,
    fontVariant: ['tabular-nums'],
  },
  weatherStats: {
    gap: 6,
  },
  statItem: {
    alignItems: 'flex-end',
  },
  statLabel: {
    color: COLORS.textMuted,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.7,
  },
  statValue: {
    color: COLORS.textPrimary,
    fontSize: 14,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  adviceBox: {
    backgroundColor: COLORS.surfaceRecessed,
    borderRadius: RADIUS.sm,
    padding: 12,
    borderLeftWidth: 3,
    borderLeftColor: COLORS.accent,
  },
  adviceLabel: {
    color: COLORS.textMuted,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.8,
    marginBottom: 3,
  },
  adviceText: {
    color: COLORS.textSecondary,
    fontSize: 13,
    lineHeight: 19,
  },
  gpsRefreshBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 12,
    minHeight: 44,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.accentSoft,
    borderWidth: 1,
    borderColor: COLORS.accentBorder,
  },
  gpsRefreshBtnDisabled: {
    opacity: 0.65,
  },
  gpsRefreshBtnText: {
    color: COLORS.accentText,
    fontSize: 13,
    fontWeight: '800',
  },
  quoteCard: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.lg,
    padding: 16,
    marginBottom: 16,
  },
  quoteText: {
    color: COLORS.textPrimary,
    fontSize: 14,
    fontWeight: '600',
    fontStyle: 'italic',
    lineHeight: 21,
    marginVertical: 8,
  },
  quoteAuthor: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '700',
  },
  tipsSection: {
    marginTop: 4,
  },
  tipsHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  tipsCount: {
    color: COLORS.textMuted,
    fontSize: 12,
    fontWeight: '700',
  },
  tipsSub: {
    color: COLORS.textSecondary,
    fontSize: 12,
    marginBottom: 12,
    marginTop: 3,
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.borderInteractive,
    borderRadius: RADIUS.md,
    minHeight: 48,
    marginVertical: 14,
  },
  backButtonText: {
    color: COLORS.accentText,
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 0.8,
  },
  footer: {
    alignItems: 'center',
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderSubtle,
  },
  footerName: {
    color: COLORS.textPrimary,
    fontSize: 12,
    fontWeight: '800',
  },
  footerNim: {
    color: COLORS.accentText,
    fontSize: 12,
    fontWeight: '700',
    marginTop: 2,
  },
});
