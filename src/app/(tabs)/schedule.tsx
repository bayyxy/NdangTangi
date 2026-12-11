// src/app/(tabs)/schedule.tsx
// Jadwal Kuliah Mingguan

import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  Modal,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useScheduleStore } from '../../store/scheduleStore';
import { DAY_KEYS, DAY_LABELS, DayKey } from '../../types/schedule';
import { COLORS, HIT_SLOP, RADIUS } from '../../constants/theme';

type ModalField = 'courseName' | 'room' | 'lecturer' | 'startTime' | 'endTime';

export default function ScheduleScreen() {
  const { courses, isLoaded, loadSchedule, addCourse, removeCourse } = useScheduleStore();
  const [activeDay, setActiveDay] = useState<DayKey>(() => {
    const days: DayKey[] = ['sen', 'sel', 'rab', 'kam', 'jum', 'sab'];
    const jsDay = new Date().getDay();
    return days[jsDay === 0 ? 0 : jsDay - 1] ?? 'sen';
  });
  const [showModal, setShowModal] = useState(false);
  const [focusedField, setFocusedField] = useState<ModalField | null>(null);
  const [form, setForm] = useState({
    courseName: '',
    room: '',
    lecturer: '',
    startTime: '',
    endTime: '',
    day: activeDay as DayKey,
  });

  useEffect(() => {
    loadSchedule();
  }, [loadSchedule]);

  const todayCourses = courses
    .filter((c) => c.day === activeDay)
    .sort((a, b) => a.startTime.localeCompare(b.startTime));

  const openModal = () => {
    setForm((f) => ({ ...f, day: activeDay }));
    setShowModal(true);
  };

  const handleAdd = async () => {
    if (!form.courseName.trim() || !form.startTime.trim() || !form.endTime.trim()) {
      Alert.alert('Lengkapi Form', 'Nama mata kuliah, jam mulai, dan jam selesai wajib diisi.');
      return;
    }
    await addCourse({
      courseName: form.courseName.trim(),
      room: form.room.trim(),
      lecturer: form.lecturer.trim(),
      startTime: form.startTime.trim(),
      endTime: form.endTime.trim(),
      day: form.day,
    });
    setShowModal(false);
    setFocusedField(null);
    setForm({
      courseName: '',
      room: '',
      lecturer: '',
      startTime: '',
      endTime: '',
      day: activeDay,
    });
  };

  const handleDelete = (id: string, name: string) => {
    Alert.alert('Hapus Jadwal', `Hapus "${name}" dari jadwal kuliah?`, [
      { text: 'Batal', style: 'cancel' },
      { text: 'Hapus', style: 'destructive', onPress: () => removeCourse(id) },
    ]);
  };

  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.headerBlock}>
          <Text style={styles.pageTitle}>Jadwal Kuliah</Text>
          <Text style={styles.pageSubtitle}>
            Informatika UMM • {todayCourses.length} mata kuliah pada {DAY_LABELS[activeDay]}
          </Text>
        </View>

        {/* Pemilih Hari */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.dayTabsScroll}
          contentContainerStyle={styles.dayTabs}
        >
          {DAY_KEYS.map((day) => {
            const count = courses.filter((c) => c.day === day).length;
            const active = activeDay === day;
            return (
              <TouchableOpacity
                key={day}
                style={[styles.dayTab, active && styles.dayTabActive]}
                onPress={() => setActiveDay(day)}
                activeOpacity={0.8}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
                accessibilityLabel={`${DAY_LABELS[day]}, ${count} mata kuliah`}
              >
                <Text style={[styles.dayTabText, active && styles.dayTabTextActive]}>
                  {DAY_LABELS[day]}
                </Text>
                {count > 0 && (
                  <View style={[styles.dayBadge, active && styles.dayBadgeActive]}>
                    <Text style={[styles.dayBadgeText, active && styles.dayBadgeTextActive]}>
                      {count}
                    </Text>
                  </View>
                )}
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Daftar Mata Kuliah */}
        <View style={styles.courseList}>
          {!isLoaded ? (
            <View style={styles.emptyBox}>
              <ActivityIndicator size="small" color={COLORS.accentText} />
              <Text style={styles.loadingText}>Memuat jadwal kuliah...</Text>
            </View>
          ) : todayCourses.length === 0 ? (
            <View style={styles.emptyBox}>
              <Text style={styles.emptyTitle}>Tidak ada kuliah di hari {DAY_LABELS[activeDay]}</Text>
              <Text style={styles.emptySub}>
                Tambahkan jadwal mata kuliah untuk {DAY_LABELS[activeDay]} menggunakan tombol di bawah.
              </Text>
              <TouchableOpacity
                style={styles.emptyCtaBtn}
                onPress={openModal}
                activeOpacity={0.85}
                accessibilityRole="button"
                accessibilityLabel={`Tambah mata kuliah hari ${DAY_LABELS[activeDay]}`}
              >
                <Text style={styles.emptyCtaText}>Tambah Mata Kuliah</Text>
              </TouchableOpacity>
            </View>
          ) : (
            todayCourses.map((course) => (
              <View
                key={course.id}
                style={[styles.courseCard, { borderLeftColor: course.color }]}
              >
                <View style={styles.courseTimeCol}>
                  <Text style={styles.courseStart}>{course.startTime}</Text>
                  <Text style={styles.courseEnd}>{course.endTime}</Text>
                </View>
                <View style={styles.courseDivider} />
                <View style={styles.courseInfo}>
                  <Text style={styles.courseName} numberOfLines={2}>
                    {course.courseName}
                  </Text>
                  {course.room ? (
                    <View style={styles.metaRow}>
                      <Ionicons
                        name="location-outline"
                        size={13}
                        color={COLORS.textSecondary}
                      />
                      <Text style={styles.courseMeta} numberOfLines={1}>
                        {course.room}
                      </Text>
                    </View>
                  ) : null}
                  {course.lecturer ? (
                    <View style={styles.metaRow}>
                      <Ionicons
                        name="person-outline"
                        size={13}
                        color={COLORS.textSecondary}
                      />
                      <Text style={styles.courseMeta} numberOfLines={1}>
                        {course.lecturer}
                      </Text>
                    </View>
                  ) : null}
                  {course.credits ? (
                    <View style={styles.creditBadge}>
                      <Text style={styles.creditText}>{course.credits} SKS</Text>
                    </View>
                  ) : null}
                </View>

                <TouchableOpacity
                  style={styles.deleteIconBtn}
                  onPress={() => handleDelete(course.id, course.courseName)}
                  hitSlop={HIT_SLOP}
                  activeOpacity={0.7}
                  accessibilityRole="button"
                  accessibilityLabel={`Hapus mata kuliah ${course.courseName}`}
                >
                  <Ionicons name="trash-outline" size={18} color={COLORS.textMuted} />
                </TouchableOpacity>
              </View>
            ))
          )}
        </View>
      </ScrollView>

      {/* Tombol Tambah Melayang */}
      <TouchableOpacity
        style={styles.fab}
        onPress={openModal}
        activeOpacity={0.85}
        accessibilityRole="button"
        accessibilityLabel="Tambah jadwal kuliah baru"
      >
        <Ionicons name="add" size={18} color={COLORS.textOnAccent} />
        <Text style={styles.fabText}>Tambah Jadwal</Text>
      </TouchableOpacity>

      {/* Modal Tambah Mata Kuliah */}
      <Modal
        visible={showModal}
        animationType="slide"
        transparent
        onRequestClose={() => setShowModal(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.modalOverlay}
        >
          <View style={styles.modalSheet}>
            <View style={styles.modalHeaderRow}>
              <Text style={styles.modalTitle}>Tambah Jadwal Kuliah</Text>
              <TouchableOpacity
                style={styles.modalCloseBtn}
                onPress={() => setShowModal(false)}
                accessibilityRole="button"
                accessibilityLabel="Tutup formulir tambah jadwal"
              >
                <Ionicons name="close" size={22} color={COLORS.textSecondary} />
              </TouchableOpacity>
            </View>

            <Text style={styles.fieldLabel}>Hari kuliah</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.miniDayScroll}
              contentContainerStyle={styles.miniDayRow}
            >
              {DAY_KEYS.map((d) => {
                const selected = form.day === d;
                return (
                  <TouchableOpacity
                    key={d}
                    style={[styles.miniDayTab, selected && styles.miniDayTabActive]}
                    onPress={() => setForm((f) => ({ ...f, day: d }))}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                  >
                    <Text
                      style={[
                        styles.miniDayText,
                        selected && styles.miniDayTextActive,
                      ]}
                    >
                      {DAY_LABELS[d]}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            <Text style={styles.fieldLabel}>Nama mata kuliah *</Text>
            <TextInput
              style={[styles.input, focusedField === 'courseName' && styles.inputFocused]}
              placeholder="Contoh: Pemrograman Mobile"
              placeholderTextColor={COLORS.textMuted}
              value={form.courseName}
              onChangeText={(v) => setForm((f) => ({ ...f, courseName: v }))}
              onFocus={() => setFocusedField('courseName')}
              onBlur={() => setFocusedField(null)}
            />

            <Text style={styles.fieldLabel}>Ruangan</Text>
            <TextInput
              style={[styles.input, focusedField === 'room' && styles.inputFocused]}
              placeholder="Contoh: GKB 1-204"
              placeholderTextColor={COLORS.textMuted}
              value={form.room}
              onChangeText={(v) => setForm((f) => ({ ...f, room: v }))}
              onFocus={() => setFocusedField('room')}
              onBlur={() => setFocusedField(null)}
            />

            <Text style={styles.fieldLabel}>Nama dosen</Text>
            <TextInput
              style={[styles.input, focusedField === 'lecturer' && styles.inputFocused]}
              placeholder="Nama dosen pengampu"
              placeholderTextColor={COLORS.textMuted}
              value={form.lecturer}
              onChangeText={(v) => setForm((f) => ({ ...f, lecturer: v }))}
              onFocus={() => setFocusedField('lecturer')}
              onBlur={() => setFocusedField(null)}
            />

            <View style={styles.timeRow}>
              <View style={styles.timeFieldCol}>
                <Text style={styles.fieldLabel}>Jam mulai *</Text>
                <TextInput
                  style={[styles.input, focusedField === 'startTime' && styles.inputFocused]}
                  placeholder="07:00"
                  placeholderTextColor={COLORS.textMuted}
                  value={form.startTime}
                  onChangeText={(v) => setForm((f) => ({ ...f, startTime: v }))}
                  onFocus={() => setFocusedField('startTime')}
                  onBlur={() => setFocusedField(null)}
                />
              </View>
              <View style={styles.timeFieldCol}>
                <Text style={styles.fieldLabel}>Jam selesai *</Text>
                <TextInput
                  style={[styles.input, focusedField === 'endTime' && styles.inputFocused]}
                  placeholder="08:40"
                  placeholderTextColor={COLORS.textMuted}
                  value={form.endTime}
                  onChangeText={(v) => setForm((f) => ({ ...f, endTime: v }))}
                  onFocus={() => setFocusedField('endTime')}
                  onBlur={() => setFocusedField(null)}
                />
              </View>
            </View>

            <View style={styles.modalBtns}>
              <TouchableOpacity
                style={styles.cancelBtn}
                onPress={() => setShowModal(false)}
                accessibilityRole="button"
                accessibilityLabel="Batal"
              >
                <Text style={styles.cancelBtnText}>Batal</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.saveBtn}
                onPress={handleAdd}
                accessibilityRole="button"
                accessibilityLabel="Simpan jadwal kuliah"
              >
                <Text style={styles.saveBtnText}>Simpan</Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.bg },
  content: { padding: 20, paddingTop: 56, paddingBottom: 112 },
  headerBlock: { marginBottom: 20 },
  pageTitle: { color: COLORS.textPrimary, fontSize: 26, fontWeight: '900' },
  pageSubtitle: {
    color: COLORS.textSecondary,
    fontSize: 13,
    fontWeight: '500',
    marginTop: 4,
  },
  dayTabsScroll: { marginBottom: 20 },
  dayTabs: { flexDirection: 'row', gap: 8 },
  dayTab: {
    paddingHorizontal: 14,
    minHeight: 44,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  dayTabActive: {
    backgroundColor: COLORS.accent,
    borderColor: COLORS.accent,
  },
  dayTabText: { color: COLORS.textSecondary, fontSize: 13, fontWeight: '700' },
  dayTabTextActive: { color: COLORS.textOnAccent, fontWeight: '800' },
  dayBadge: {
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    paddingHorizontal: 5,
    backgroundColor: COLORS.surfaceRecessed,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayBadgeActive: { backgroundColor: 'rgba(11, 12, 16, 0.2)' },
  dayBadgeText: { color: COLORS.textSecondary, fontSize: 11, fontWeight: '800' },
  dayBadgeTextActive: { color: COLORS.textOnAccent },
  courseList: { gap: 12 },
  emptyBox: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.lg,
    padding: 24,
    alignItems: 'center',
  },
  loadingText: { color: COLORS.textSecondary, fontSize: 13, marginTop: 12 },
  emptyTitle: { color: COLORS.textPrimary, fontSize: 15, fontWeight: '800', textAlign: 'center' },
  emptySub: {
    color: COLORS.textSecondary,
    fontSize: 13,
    textAlign: 'center',
    marginTop: 6,
    marginBottom: 16,
    lineHeight: 19,
  },
  emptyCtaBtn: {
    backgroundColor: COLORS.accent,
    borderRadius: RADIUS.md,
    paddingHorizontal: 18,
    minHeight: 44,
    justifyContent: 'center',
  },
  emptyCtaText: { color: COLORS.textOnAccent, fontSize: 13, fontWeight: '800' },
  courseCard: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.lg,
    paddingLeft: 14,
    paddingRight: 8,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'flex-start',
    borderLeftWidth: 4,
  },
  courseTimeCol: { width: 54, alignItems: 'flex-start', paddingTop: 2 },
  courseStart: {
    color: COLORS.textPrimary,
    fontSize: 14,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  courseEnd: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '600',
    marginTop: 2,
    fontVariant: ['tabular-nums'],
  },
  courseDivider: {
    width: 1,
    alignSelf: 'stretch',
    backgroundColor: COLORS.border,
    marginHorizontal: 12,
  },
  courseInfo: { flex: 1 },
  courseName: { color: COLORS.textPrimary, fontSize: 15, fontWeight: '800', marginBottom: 6 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 3 },
  courseMeta: { color: COLORS.textSecondary, fontSize: 12, fontWeight: '500', flex: 1 },
  creditBadge: {
    marginTop: 8,
    alignSelf: 'flex-start',
    backgroundColor: COLORS.surfaceRecessed,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.xs,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  creditText: { color: COLORS.accentText, fontSize: 11, fontWeight: '800' },
  deleteIconBtn: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fab: {
    position: 'absolute',
    bottom: 20,
    right: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.accent,
    borderRadius: RADIUS.md,
    paddingHorizontal: 18,
    minHeight: 48,
    elevation: 4,
  },
  fabText: { color: COLORS.textOnAccent, fontSize: 14, fontWeight: '900' },
  modalOverlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.68)' },
  modalSheet: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: RADIUS.xl,
    borderTopRightRadius: RADIUS.xl,
    borderTopWidth: 1,
    borderColor: COLORS.border,
    padding: 22,
    paddingBottom: 34,
  },
  modalHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  modalTitle: { color: COLORS.textPrimary, fontSize: 18, fontWeight: '900' },
  modalCloseBtn: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fieldLabel: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 6,
  },
  miniDayScroll: { marginBottom: 14 },
  miniDayRow: { flexDirection: 'row', gap: 8 },
  miniDayTab: {
    paddingHorizontal: 12,
    minHeight: 40,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.surfaceRecessed,
    borderWidth: 1,
    borderColor: COLORS.border,
    justifyContent: 'center',
  },
  miniDayTabActive: {
    backgroundColor: COLORS.accent,
    borderColor: COLORS.accent,
  },
  miniDayText: { color: COLORS.textSecondary, fontSize: 12, fontWeight: '700' },
  miniDayTextActive: { color: COLORS.textOnAccent, fontWeight: '800' },
  input: {
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.borderInteractive,
    borderRadius: RADIUS.sm,
    paddingHorizontal: 14,
    minHeight: 46,
    color: COLORS.textPrimary,
    fontSize: 14,
    marginBottom: 12,
  },
  inputFocused: {
    borderColor: COLORS.borderFocus,
    borderWidth: 1.5,
  },
  timeRow: { flexDirection: 'row', gap: 10 },
  timeFieldCol: { flex: 1 },
  modalBtns: { flexDirection: 'row', gap: 12, marginTop: 8 },
  cancelBtn: {
    flex: 1,
    backgroundColor: COLORS.surfaceRecessed,
    borderWidth: 1,
    borderColor: COLORS.borderInteractive,
    borderRadius: RADIUS.md,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelBtnText: { color: COLORS.textSecondary, fontSize: 14, fontWeight: '700' },
  saveBtn: {
    flex: 1,
    backgroundColor: COLORS.accent,
    borderRadius: RADIUS.md,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveBtnText: { color: COLORS.textOnAccent, fontSize: 14, fontWeight: '900' },
});
