import ModernAlert from '@/components/ModernAlert';
import Colors from '@/constants/Colors';
import { database, Pet } from '@/lib/database';
import { scheduleReminderNotification } from '@/lib/notifications';
import { Ionicons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import { Picker } from '@react-native-picker/picker';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Button,
  InputAccessoryView,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

type RecurrenceUnit = 'hours' | 'days' | 'weeks' | 'years';

const CATEGORIES_EN = [
  'Medical',
  'Vet Visits',
  'Hygiene',
  'Cleaning',
  'Activities',
  'Food',
  'Other',
];

const SUBCATEGORIES_EN = ['Other'];

const RECURRENCE_UNITS_EN: { label: string; value: RecurrenceUnit }[] = [
  { label: 'hours', value: 'hours' },
  { label: 'days', value: 'days' },
  { label: 'weeks', value: 'weeks' },
  { label: 'years', value: 'years' },
];

export default function CreateReminderScreen() {
  const { t } = useTranslation();
  const [category, setCategory] = useState(CATEGORIES_EN[0]);
  const [subcategory, setSubcategory] = useState(SUBCATEGORIES_EN[0]);
  const [title, setTitle] = useState('');
  const [notes, setNotes] = useState('');
  const [type, setType] = useState<'one-time' | 'recurring'>('one-time');
  const [petId, setPetId] = useState('');
  const [pets, setPets] = useState<Pet[]>([]);

  const [date, setDate] = useState(new Date());
  const [time, setTime] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);

  // UI States for iOS Custom Pickers
  const [showCategoryPicker, setShowCategoryPicker] = useState(false);
  const [showSubcategoryPicker, setShowSubcategoryPicker] = useState(false);
  const [showPetPicker, setShowPetPicker] = useState(false);
  const [showTypePicker, setShowTypePicker] = useState(false);
  const [showUnitPicker, setShowUnitPicker] = useState(false);

  const [notifyBefore, setNotifyBefore] = useState('15');

  const [endDate, setEndDate] = useState(
    new Date(Date.now() + 3600 * 1000 * 24 * 30)
  );
  const [showEndDatePicker, setShowEndDatePicker] = useState(false);
  const [recurrenceInterval, setRecurrenceInterval] = useState('1');
  const [recurrenceUnit, setRecurrenceUnit] =
    useState<RecurrenceUnit>('days');
  const [alertConfig, setAlertConfig] = useState<{
    visible: boolean;
    title: string;
    message: string;
    type: 'success' | 'error' | 'info';
    onClose?: () => void;
  }>({
    visible: false,
    title: '',
    message: '',
    type: 'success',
  });

  const insets = useSafeAreaInsets();
  const scrollViewRef = React.useRef<ScrollView>(null);
  const colorScheme = 'light';
  const styles = getStyles(colorScheme);
  const tintColor = Colors.light.tint;
  const placeholderColor = '#8E8E93';
  const pickerColor = '#1A1A1A';

  const isSelectedDateToday = () => {
    const today = new Date();
    return (
      date.getDate() === today.getDate() &&
      date.getMonth() === today.getMonth() &&
      date.getFullYear() === today.getFullYear()
    );
  };

  useEffect(() => {
    (async () => {
      try {
        const data = await database.getPets();
        setPets(data);
        if (data.length > 0) {
          setPetId(data[0].id);
        }
      } catch (error) {
        setAlertConfig({
          visible: true,
          title: t('common.error'),
          message: t('common.error_load'),
          type: 'error',
        });
      }
    })();
  }, []);

  const handleSave = async () => {
    const reminderTitle = title.trim();
    if (!reminderTitle || !petId) {
      setAlertConfig({
        visible: true,
        title: t('common.missing_info'),
        message: t('reminders.validation_msg'),
        type: 'error',
      });
      return;
    }

    const combined = new Date(
      date.getFullYear(),
      date.getMonth(),
      date.getDate(),
      time.getHours(),
      time.getMinutes()
    );

    // Ensure seconds are zeroed out
    combined.setSeconds(0);
    combined.setMilliseconds(0);

    if (combined < new Date()) {
      setAlertConfig({
        visible: true,
        title: t('reminders.invalid_date'),
        message: t('reminders.past_date_msg'),
        type: 'error',
      });
      return;
    }

    const profile = await database.getProfile();
    if (!profile) return;

    const newReminder: any = {
      user_id: profile.id,
      category: category,
      subcategory: category !== 'Other' ? subcategory : null,
      title: reminderTitle,
      notes: notes || null,
      type: type,
      pet_id: petId,
      start_datetime: combined.toISOString(),
      status: 'pending',
    };

    if (type === 'one-time') {
      const notifyMinutes = parseInt(notifyBefore, 10);
      if (isNaN(notifyMinutes) || notifyMinutes < 1 || notifyMinutes > 59) {
        setAlertConfig({
          visible: true,
          title: t('common.invalid_input'),
          message: t('reminders.notify_error'),
          type: 'error',
        });
        return;
      }
      newReminder.notify_before_minutes = notifyMinutes;

      const notificationTime = new Date(
        combined.getTime() - notifyMinutes * 60000
      );
      // Pre-check removed to allow fallback logic in notifications.ts (e.g. notify at event time instead)
      // if (notificationTime < new Date()) ...
    }

    if (type === 'recurring') {
      if (endDate <= combined) {
        setAlertConfig({
          visible: true,
          title: t('reminders.invalid_end_date'),
          message: t('reminders.end_date_error'),
          type: 'error',
        });
        return;
      }
      const interval = parseInt(recurrenceInterval, 10);
      if (isNaN(interval) || interval < 1) {
        setAlertConfig({
          visible: true,
          title: t('common.invalid_input'),
          message: t('reminders.interval_error'),
          type: 'error',
        });
        return;
      }
      newReminder.end_datetime = endDate.toISOString();
      newReminder.recurrence_interval = interval;
      newReminder.recurrence_type = recurrenceUnit;
    }

    try {
      const data = await database.saveReminder(newReminder);
      const petName = pets.find((p) => p.id === petId)?.nombre || 'your pet';
      const notificationId = await scheduleReminderNotification(data as any, petName);

      if (notificationId) {
        await database.saveReminder({
          ...data,
          notification_id: notificationId,
        } as any);
      }

      setAlertConfig({
        visible: true,
        title: t('common.success'),
        message: t('reminders.create_success'),
        type: 'success',
        onClose: () => router.replace('/(app)/(tabs)/reminders'),
      });
    } catch (error: any) {
      setAlertConfig({
        visible: true,
        title: t('common.error'),
        message: error.message,
        type: 'error',
      });
    }
  };

  const getCategoryLabel = (cat: string) => {
    // Simple mapping or fallback
    const key = 'reminders.categories.' + cat.toLowerCase().replace(' ', '_');
    // If translation exists it returns it, else checks fallback. 
    // i18next usually returns key if missing, so we should be careful.
    // But we can just use defaults matching English.
    return t(key, cat);
  };

  return (
    <View style={styles.mainContainer}>
      <View style={[styles.header, { height: 100 + insets.top }]}>
        <LinearGradient
          colors={[tintColor, '#2E8B57']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={styles.headerBg}
        />
        <View style={[styles.headerContent, { paddingTop: insets.top + 10 }]}>
          <Pressable onPress={() => router.back()} style={styles.backButton}>
            <Ionicons name="chevron-back" size={28} color="white" />
          </Pressable>
          <Text style={styles.headerTitle}>{t('reminders.create_title')}</Text>
          <View style={{ width: 28 }} />
        </View>
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior="padding"
        keyboardVerticalOffset={100 + insets.top}
      >
        <ScrollView
          ref={scrollViewRef}
          style={styles.container}
          contentContainerStyle={[styles.scrollContent, { alignItems: 'center' }]} // Centered for tablets
          keyboardShouldPersistTaps="handled"
        >
          <View style={{ width: '100%', maxWidth: 600 }}>
            {/* Accessory View for iOS Numeric Keyboards */}
            {Platform.OS === 'ios' && (
              <InputAccessoryView nativeID="doneAccessory">
                <View style={styles.accessory}>
                  <Button onPress={() => Keyboard.dismiss()} title={t('common.done', 'Done')} />
                </View>
              </InputAccessoryView>
            )}

            <Text style={styles.label}>{t('reminders.category_label', 'Category *')}</Text>
            {Platform.OS === 'ios' ? (
              <>
                <Pressable
                  style={styles.input}
                  onPress={() => setShowCategoryPicker(true)}
                >
                  <Text style={{ fontSize: 16, color: '#1A1A1A' }}>
                    {getCategoryLabel(category)}
                  </Text>
                </Pressable>
                <Modal
                  animationType="slide"
                  transparent={true}
                  visible={showCategoryPicker}
                  onRequestClose={() => setShowCategoryPicker(false)}
                >
                  <View style={styles.modalOverlay}>
                    <View style={[styles.modalContent, { backgroundColor: 'white' }]}>
                      <View style={styles.modalHeader}>
                        <Pressable
                          onPress={() => setShowCategoryPicker(false)}
                          style={{ padding: 10 }}
                          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                        >
                          <Text style={{ color: tintColor, fontSize: 16, fontWeight: 'bold' }}>{t('common.ok')}</Text>
                        </Pressable>
                      </View>
                      <Picker
                        selectedValue={category}
                        onValueChange={(val) => setCategory(val)}
                        style={{ width: '100%', height: 200 }}
                      >
                        {CATEGORIES_EN.map((cat) => (
                          <Picker.Item key={cat} label={getCategoryLabel(cat)} value={cat} />
                        ))}
                      </Picker>
                    </View>
                  </View>
                </Modal>
              </>
            ) : (
              <View style={styles.pickerContainer}>
                <Picker
                  selectedValue={category}
                  onValueChange={(val) => setCategory(val)}
                  style={styles.picker}
                  dropdownIconColor={pickerColor}>
                  {CATEGORIES_EN.map((cat) => (
                    <Picker.Item key={cat} label={getCategoryLabel(cat)} value={cat} />
                  ))}
                </Picker>
              </View>
            )}

            {category !== 'Other' && (
              <>
                <Text style={styles.label}>{t('reminders.subcategory_label', 'Subcategory *')}</Text>
                {Platform.OS === 'ios' ? (
                  <>
                    <Pressable
                      style={styles.input}
                      onPress={() => setShowSubcategoryPicker(true)}
                    >
                      <Text style={{ fontSize: 16, color: '#1A1A1A' }}>
                        {subcategory}
                      </Text>
                    </Pressable>
                    <Modal
                      animationType="slide"
                      transparent={true}
                      visible={showSubcategoryPicker}
                      onRequestClose={() => setShowSubcategoryPicker(false)}
                    >
                      <View style={styles.modalOverlay}>
                        <View style={[styles.modalContent, { backgroundColor: 'white' }]}>
                          <View style={styles.modalHeader}>
                            <Pressable
                              onPress={() => setShowSubcategoryPicker(false)}
                              style={{ padding: 10 }}
                              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                            >
                              <Text style={{ color: tintColor, fontSize: 16, fontWeight: 'bold' }}>{t('common.ok')}</Text>
                            </Pressable>
                          </View>
                          <Picker
                            selectedValue={subcategory}
                            onValueChange={(val) => setSubcategory(val)}
                            style={{ width: '100%', height: 200 }}
                          >
                            {SUBCATEGORIES_EN.map((subcat) => (
                              <Picker.Item key={subcat} label={subcat} value={subcat} />
                            ))}
                          </Picker>
                        </View>
                      </View>
                    </Modal>
                  </>
                ) : (
                  <View style={styles.pickerContainer}>
                    <Picker
                      selectedValue={subcategory}
                      onValueChange={(val) => setSubcategory(val)}
                      style={styles.picker}
                      dropdownIconColor={pickerColor}>
                      {SUBCATEGORIES_EN.map((subcat) => (
                        <Picker.Item key={subcat} label={subcat} value={subcat} />
                      ))}
                    </Picker>
                  </View>
                )}
              </>
            )}

            <Text style={styles.label}>{t('reminders.title_label')} *</Text>
            <TextInput
              style={styles.input}
              placeholder={t('reminders.title_ph', 'E.g., Give heart medicine')}
              placeholderTextColor={placeholderColor}
              value={title}
              onChangeText={setTitle}
            />

            <Text style={styles.label}>{t('reminders.pet_label')} *</Text>
            {Platform.OS === 'ios' ? (
              <>
                <Pressable
                  style={styles.input}
                  onPress={() => setShowPetPicker(true)}
                >
                  <Text style={{ fontSize: 16, color: petId ? '#1A1A1A' : placeholderColor }}>
                    {petId && pets.find(p => p.id === petId)?.nombre || t('reminders.select_pet', 'Select a pet')}
                  </Text>
                </Pressable>
                <Modal
                  animationType="slide"
                  transparent={true}
                  visible={showPetPicker}
                  onRequestClose={() => setShowPetPicker(false)}
                >
                  <View style={styles.modalOverlay}>
                    <View style={[styles.modalContent, { backgroundColor: 'white' }]}>
                      <View style={styles.modalHeader}>
                        <Pressable
                          onPress={() => setShowPetPicker(false)}
                          style={{ padding: 10 }}
                          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                        >
                          <Text style={{ color: tintColor, fontSize: 16, fontWeight: 'bold' }}>{t('common.ok')}</Text>
                        </Pressable>
                      </View>
                      <Picker
                        selectedValue={petId}
                        onValueChange={(val) => setPetId(val)}
                        style={{ width: '100%', height: 200 }}
                      >
                        <Picker.Item label={t('reminders.select_pet', 'Select a pet')} value="" />
                        {pets.map((p) => (
                          <Picker.Item key={p.id} label={p.nombre} value={p.id} />
                        ))}
                      </Picker>
                    </View>
                  </View>
                </Modal>
              </>
            ) : (
              <View style={styles.pickerContainer}>
                <Picker
                  selectedValue={petId}
                  onValueChange={(val) => setPetId(val)}
                  style={styles.picker}
                  dropdownIconColor={pickerColor}>
                  <Picker.Item label={t('reminders.select_pet', 'Select a pet')} value="" />
                  {pets.map((p) => (
                    <Picker.Item key={p.id} label={p.nombre} value={p.id} />
                  ))}
                </Picker>
              </View>
            )}

            <Text style={styles.label}>{t('reminders.type_label', 'Type *')}</Text>
            {Platform.OS === 'ios' ? (
              <>
                <Pressable
                  style={styles.input}
                  onPress={() => setShowTypePicker(true)}
                >
                  <Text style={{ fontSize: 16, color: '#1A1A1A' }}>
                    {type === 'one-time' ? t('reminders.types.one-time') : t('reminders.types.recurring', 'Recurring')}
                  </Text>
                </Pressable>
                <Modal
                  animationType="slide"
                  transparent={true}
                  visible={showTypePicker}
                  onRequestClose={() => setShowTypePicker(false)}
                >
                  <View style={styles.modalOverlay}>
                    <View style={[styles.modalContent, { backgroundColor: 'white' }]}>
                      <View style={styles.modalHeader}>
                        <Pressable
                          onPress={() => setShowTypePicker(false)}
                          style={{ padding: 10 }}
                          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                        >
                          <Text style={{ color: tintColor, fontSize: 16, fontWeight: 'bold' }}>{t('common.ok')}</Text>
                        </Pressable>
                      </View>
                      <Picker
                        selectedValue={type}
                        onValueChange={(val) => setType(val as 'one-time' | 'recurring')}
                        style={{ width: '100%', height: 200 }}
                      >
                        <Picker.Item label={t('reminders.types.one-time')} value="one-time" />
                        <Picker.Item label={t('reminders.types.recurring', 'Recurring')} value="recurring" />
                      </Picker>
                    </View>
                  </View>
                </Modal>
              </>
            ) : (
              <View style={styles.pickerContainer}>
                <Picker
                  selectedValue={type}
                  onValueChange={(val) => setType(val as 'one-time' | 'recurring')}
                  style={styles.picker}
                  dropdownIconColor={pickerColor}>
                  <Picker.Item label={t('reminders.types.one-time')} value="one-time" />
                  <Picker.Item label={t('reminders.types.recurring', 'Recurring')} value="recurring" />
                </Picker>
              </View>
            )}

            <Text style={styles.label}>{t('reminders.date_time')} *</Text>
            <Pressable
              style={styles.input}
              onPress={() => setShowDatePicker(true)}>
              <Text style={styles.dateText}>{date.toDateString()}</Text>
            </Pressable>
            {Platform.OS === 'ios' ? (
              <Modal
                animationType="slide"
                transparent={true}
                visible={showDatePicker}
                onRequestClose={() => setShowDatePicker(false)}
              >
                <View style={styles.modalOverlay}>
                  <View style={[styles.modalContent, { backgroundColor: 'white' }]}>
                    <View style={styles.modalHeader}>
                      <Pressable onPress={() => {
                        // Logic for date validation on OK can be added here if needed, 
                        // but current onChange updates state immediately which is fine for modern UX
                        setShowDatePicker(false);
                        // Trigger the logic that was in onChange to update Time if needed
                        const today = new Date();
                        const isNewDateToday =
                          date.getDate() === today.getDate() &&
                          date.getMonth() === today.getMonth() &&
                          date.getFullYear() === today.getFullYear();

                        const newCombinedDateTime = new Date(
                          date.getFullYear(),
                          date.getMonth(),
                          date.getDate(),
                          time.getHours(),
                          time.getMinutes()
                        );

                        if (isNewDateToday && newCombinedDateTime < today) {
                          setTime(today);
                        }
                      }}>
                        <Text style={{ color: tintColor, fontSize: 16, fontWeight: 'bold' }}>{t('common.ok')}</Text>
                      </Pressable>
                    </View>
                    <DateTimePicker
                      value={date}
                      mode="date"
                      display="spinner"
                      minimumDate={new Date()}
                      onChange={(event, selectedDate) => {
                        if (selectedDate) setDate(selectedDate);
                      }}
                      style={{ height: 200 }}
                      textColor="black"
                    />
                  </View>
                </View>
              </Modal>
            ) : (
              showDatePicker && (
                <DateTimePicker
                  value={date}
                  mode="date"
                  display="default"
                  minimumDate={new Date()}
                  onChange={(event, selectedDate) => {
                    setShowDatePicker(false);
                    if (selectedDate) {
                      setDate(selectedDate);
                      const today = new Date();
                      const isNewDateToday =
                        selectedDate.getDate() === today.getDate() &&
                        selectedDate.getMonth() === today.getMonth() &&
                        selectedDate.getFullYear() === today.getFullYear();

                      const newCombinedDateTime = new Date(
                        selectedDate.getFullYear(),
                        selectedDate.getMonth(),
                        selectedDate.getDate(),
                        time.getHours(),
                        time.getMinutes()
                      );

                      if (isNewDateToday && newCombinedDateTime < today) {
                        setTime(today);
                      }
                    }
                  }}
                />
              )
            )}

            <Text style={styles.label}>{t('reminders.start_time')} *</Text>
            <Pressable
              style={styles.input}
              onPress={() => setShowTimePicker(true)}>
              <Text style={styles.dateText}>
                {time.toLocaleTimeString([], {
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </Text>
            </Pressable>
            {Platform.OS === 'ios' ? (
              <Modal
                animationType="slide"
                transparent={true}
                visible={showTimePicker}
                onRequestClose={() => setShowTimePicker(false)}
              >
                <View style={styles.modalOverlay}>
                  <View style={[styles.modalContent, { backgroundColor: 'white' }]}>
                    <View style={styles.modalHeader}>
                      <Pressable onPress={() => {
                        setShowTimePicker(false);
                        // Validation logic
                        const now = new Date();
                        if (isSelectedDateToday() && time < now) {
                          setTime(now);
                          setAlertConfig({
                            visible: true,
                            title: t('common.error'),
                            message: t('reminders.time_past_error'),
                            type: 'error',
                          });
                        }
                      }}>
                        <Text style={{ color: tintColor, fontSize: 16, fontWeight: 'bold' }}>{t('common.ok')}</Text>
                      </Pressable>
                    </View>
                    <DateTimePicker
                      value={time}
                      mode="time"
                      display="spinner"
                      minimumDate={isSelectedDateToday() ? new Date() : undefined}
                      onChange={(event, selectedTime) => {
                        if (selectedTime) setTime(selectedTime);
                      }}
                      style={{ height: 200 }}
                      textColor="black"
                    />
                  </View>
                </View>
              </Modal>
            ) : (
              showTimePicker && (
                <DateTimePicker
                  value={time}
                  mode="time"
                  display="default"
                  minimumDate={isSelectedDateToday() ? new Date() : undefined}
                  onChange={(event, selectedTime) => {
                    setShowTimePicker(false);
                    if (selectedTime) {
                      const now = new Date();
                      if (isSelectedDateToday() && selectedTime < now) {
                        setTime(now);
                        setAlertConfig({
                          visible: true,
                          title: t('common.error'),
                          message: t('reminders.time_past_error'),
                          type: 'error',
                        });
                      } else {
                        setTime(selectedTime);
                      }
                    }
                  }}
                />
              )
            )}

            {type === 'one-time' && (
              <>
                <Text style={styles.label}>{t('reminders.notify_before', 'Notify Before (minutes)')}</Text>
                <TextInput
                  style={styles.input}
                  value={notifyBefore}
                  onChangeText={setNotifyBefore}
                  placeholder="15"
                  placeholderTextColor={placeholderColor}
                  keyboardType="number-pad"
                  inputAccessoryViewID="doneAccessory"
                  returnKeyType="done"
                  onSubmitEditing={() => Keyboard.dismiss()}
                />
              </>
            )}

            {type === 'recurring' && (
              <>
                <Text style={styles.label}>{t('reminders.repeat')}</Text>
                <View style={styles.repeatRow}>
                  <TextInput
                    style={[styles.input, styles.repeatInput]}
                    keyboardType="number-pad"
                    inputAccessoryViewID="doneAccessory"
                    value={recurrenceInterval}
                    onChangeText={setRecurrenceInterval}
                    placeholder="1"
                    placeholderTextColor={placeholderColor}
                    returnKeyType="done"
                    onSubmitEditing={() => Keyboard.dismiss()}
                  />
                  {Platform.OS === 'ios' ? (
                    <>
                      <Pressable
                        style={[styles.input, { flex: 0.6, marginLeft: 8 }]}
                        onPress={() => setShowUnitPicker(true)}
                      >
                        <Text style={{ fontSize: 16 }}>{t('reminders.units.' + recurrenceUnit, recurrenceUnit)}</Text>
                      </Pressable>
                      <Modal
                        animationType="slide"
                        transparent={true}
                        visible={showUnitPicker}
                        onRequestClose={() => setShowUnitPicker(false)}
                      >
                        <View style={styles.modalOverlay}>
                          <View style={[styles.modalContent, { backgroundColor: 'white' }]}>
                            <View style={styles.modalHeader}>
                              <Pressable
                                onPress={() => setShowUnitPicker(false)}
                                style={{ padding: 10 }}
                                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                              >
                                <Text style={{ color: tintColor, fontSize: 16, fontWeight: 'bold' }}>{t('common.ok')}</Text>
                              </Pressable>
                            </View>
                            <Picker
                              selectedValue={recurrenceUnit}
                              onValueChange={(val) => setRecurrenceUnit(val)}
                              style={{ width: '100%', height: 200 }}
                            >
                              {RECURRENCE_UNITS_EN.map((unit) => (
                                <Picker.Item
                                  key={unit.value}
                                  label={t('reminders.units.' + unit.value, unit.label)}
                                  value={unit.value}
                                />
                              ))}
                            </Picker>
                          </View>
                        </View>
                      </Modal>
                    </>
                  ) : (
                    <View
                      style={[
                        styles.pickerContainer,
                        { flex: 1, marginLeft: 8 },
                      ]}>
                      <Picker
                        selectedValue={recurrenceUnit}
                        onValueChange={(val) => setRecurrenceUnit(val)}
                        style={styles.picker}
                        dropdownIconColor={pickerColor}>
                        {RECURRENCE_UNITS_EN.map((unit) => (
                          <Picker.Item
                            key={unit.value}
                            label={t('reminders.units.' + unit.value, unit.label)}
                            value={unit.value}
                          />
                        ))}
                      </Picker>
                    </View>
                  )}
                </View>

                <Text style={styles.label}>{t('reminders.end_date', 'End Date *')}</Text>
                <Pressable
                  style={styles.input}
                  onPress={() => setShowEndDatePicker(true)}>
                  <Text style={styles.dateText}>{endDate.toDateString()}</Text>
                </Pressable>
                {Platform.OS === 'ios' ? (
                  <Modal
                    animationType="slide"
                    transparent={true}
                    visible={showEndDatePicker}
                    onRequestClose={() => setShowEndDatePicker(false)}
                  >
                    <View style={styles.modalOverlay}>
                      <View style={[styles.modalContent, { backgroundColor: 'white' }]}>
                        <View style={styles.modalHeader}>
                          <Pressable
                            onPress={() => setShowEndDatePicker(false)}
                            style={{ padding: 10 }}
                            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                          >
                            <Text style={{ color: tintColor, fontSize: 16, fontWeight: 'bold' }}>{t('common.ok')}</Text>
                          </Pressable>
                        </View>
                        <DateTimePicker
                          value={endDate}
                          mode="date"
                          display="spinner"
                          minimumDate={date}
                          onChange={(event, selectedDate) => {
                            if (selectedDate) setEndDate(selectedDate);
                          }}
                          style={{ height: 200 }}
                          textColor="black"
                        />
                      </View>
                    </View>
                  </Modal>
                ) : (
                  showEndDatePicker && (
                    <DateTimePicker
                      value={endDate}
                      mode="date"
                      display="default"
                      minimumDate={date}
                      onChange={(event, selectedDate) => {
                        setShowEndDatePicker(false);
                        if (selectedDate) setEndDate(selectedDate);
                      }}
                    />
                  )
                )}
              </>
            )}

            <Text style={styles.label}>{t('reminders.notes')}</Text>
            <TextInput
              style={[styles.input, { height: 80 }]}
              placeholder={t('reminders.notes_ph', "E.g., 'give 1 pill with food'")}
              placeholderTextColor={placeholderColor}
              value={notes}
              onChangeText={setNotes}
              multiline
            />

            <Pressable style={styles.button} onPress={handleSave}>
              <Text style={styles.buttonText}>{t('reminders.save')}</Text>
            </Pressable>

            {/* Spacer for floating tab bar - Reduced to avoid "ghost footer" feel while still allowing scroll */}
            <View style={{ height: 150 }} />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      <ModernAlert
        visible={alertConfig.visible}
        title={alertConfig.title}
        message={alertConfig.message}
        type={alertConfig.type}
        onClose={() => {
          if (alertConfig.onClose) {
            alertConfig.onClose();
          }
          setAlertConfig((prev) => ({ ...prev, visible: false }));
        }}
      />
    </View>
  );
}

// --- Estilos (sin cambios en los nombres) ---
const getStyles = (theme: 'light' | 'dark') =>
  StyleSheet.create({
    mainContainer: {
      flex: 1,
      backgroundColor: '#F8F9FA',
    },
    header: {
      justifyContent: 'center',
    },
    headerBg: {
      ...StyleSheet.absoluteFillObject,
      borderBottomLeftRadius: 30,
      borderBottomRightRadius: 30,
    },
    headerContent: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingHorizontal: 20,
    },
    headerTitle: {
      fontSize: 22,
      fontWeight: 'bold',
      color: 'white',
    },
    backButton: {
      padding: 5,
    },
    container: {
      flex: 1,
    },
    scrollContent: {
      padding: 25,
    },
    label: {
      fontSize: 16,
      fontWeight: '600',
      marginBottom: 8,
      marginTop: 15,
      color: '#444',
    },
    input: {
      backgroundColor: 'white',
      borderRadius: 18,
      paddingHorizontal: 16,
      paddingVertical: 14,
      fontSize: 16,
      color: '#1A1A1A',
      marginBottom: 15,
      borderWidth: 1,
      borderColor: 'rgba(0,0,0,0.05)',
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.02,
      shadowRadius: 5,
      elevation: 1,
      minHeight: 55,
      justifyContent: 'center',
    },
    dateText: {
      color: '#1A1A1A',
      fontSize: 16,
    },
    pickerContainer: {
      backgroundColor: 'white',
      borderRadius: 18,
      marginBottom: 15,
      borderWidth: 1,
      borderColor: 'rgba(0,0,0,0.05)',
      overflow: 'hidden',
    },
    picker: {
      color: '#1A1A1A',
      height: 55,
    },
    repeatRow: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: 12,
    },
    repeatInput: {
      flex: 0.4,
      textAlign: 'center',
      marginBottom: 0,
    },
    button: {
      backgroundColor: Colors.light.tint,
      borderRadius: 20,
      paddingVertical: 18,
      alignItems: 'center',
      marginTop: 30,
      shadowColor: Colors.light.tint,
      shadowOffset: { width: 0, height: 10 },
      shadowOpacity: 0.2,
      shadowRadius: 15,
      elevation: 5,
    },
    buttonText: {
      color: 'white',
      fontWeight: 'bold',
      fontSize: 18,
    },
    modalOverlay: {
      flex: 1,
      backgroundColor: 'rgba(0,0,0,0.2)', // Much subtler dim
      justifyContent: 'flex-end',
    },
    modalContent: {
      paddingBottom: 40,
      borderTopLeftRadius: 24,
      borderTopRightRadius: 24,
      shadowColor: "#000",
      shadowOffset: {
        width: 0,
        height: -4,
      },
      shadowOpacity: 0.1,
      shadowRadius: 4,
      elevation: 5,
    },
    modalHeader: {
      alignItems: 'flex-end',
      padding: 15,
      borderBottomWidth: 1,
      borderBottomColor: '#eee',
    },
    accessory: {
      width: '100%',
      height: 44,
      flexDirection: 'row',
      justifyContent: 'flex-end',
      alignItems: 'center',
      backgroundColor: '#f1f1f1',
      paddingHorizontal: 10,
      borderTopWidth: 1,
      borderTopColor: '#dedede'
    }
  });