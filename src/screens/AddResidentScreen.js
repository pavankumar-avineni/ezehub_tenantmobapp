import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  Image,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import * as ImagePicker from 'expo-image-picker';
import api from '../services/api';
import { useTheme } from '../theme/ThemeContext';
import { logAction } from '../utils/logger';
import { apiErrorMessage, formatINR } from '../utils/format';

// These lists mirror the enums in the backend's createResidentSchema.
const GENDER_OPTIONS = ['MALE', 'FEMALE', 'OTHER'];
const FOOD_OPTIONS = ['VEGETARIAN', 'NON_VEGETARIAN', 'VEGAN', 'JAIN'];
const BLOOD_GROUPS = ['A_POSITIVE', 'A_NEGATIVE', 'B_POSITIVE', 'B_NEGATIVE', 'O_POSITIVE', 'O_NEGATIVE', 'AB_POSITIVE', 'AB_NEGATIVE'];
const BLOOD_LABELS = {
  A_POSITIVE: 'A+', A_NEGATIVE: 'A-', B_POSITIVE: 'B+', B_NEGATIVE: 'B-',
  O_POSITIVE: 'O+', O_NEGATIVE: 'O-', AB_POSITIVE: 'AB+', AB_NEGATIVE: 'AB-',
};
// The backend stores these as free text; the app offers the common choices.
const ID_PROOF_TYPES = ['AADHAAR', 'PAN', 'PASSPORT', 'DRIVING_LICENSE', 'VOTER_ID'];
const OCCUPATION_TYPES = ['WORKING', 'STUDENT', 'OTHER'];
const VEHICLE_TYPES = ['TWO_WHEELER', 'FOUR_WHEELER', 'BICYCLE', 'OTHER'];

const PHONE_RE = /^[6-9]\d{9}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Local calendar date as YYYY-MM-DD (toISOString would shift the day in IST).
const toLocalDate = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
// The backend validates dates with z.string().datetime(), so send a full ISO timestamp.
const toIsoDate = (yyyyMmDd) => (yyyyMmDd ? `${yyyyMmDd}T00:00:00.000Z` : undefined);
const fromLocalDate = (yyyyMmDd) => {
  const [y, m, d] = yyyyMmDd.split('-').map(Number);
  return new Date(y, m - 1, d);
};

const fileFromAsset = (asset, fallbackName) => {
  const ext = (asset.uri.split('.').pop() || 'jpg').toLowerCase();
  return {
    uri: asset.uri,
    name: asset.fileName || `${fallbackName}.${ext}`,
    type: asset.mimeType || `image/${ext === 'jpg' ? 'jpeg' : ext}`,
  };
};

function SectionHeader({ title, icon, colors }) {
  return (
    <View style={styles.sectionHeader}>
      <Ionicons name={icon} size={16} color={colors.primary} />
      <Text style={[styles.sectionTitle, { color: colors.primary }]}>{title}</Text>
    </View>
  );
}

function FormInput({ label, value, onChangeText, placeholder, keyboardType, required, multiline, error, maxLength, autoCapitalize, colors }) {
  return (
    <View style={styles.inputGroup}>
      <Text style={[styles.label, { color: colors.textSecondary }]}>
        {label}
        {required && <Text style={{ color: colors.danger }}> *</Text>}
      </Text>
      <TextInput
        style={[
          styles.input,
          multiline && styles.multiline,
          { backgroundColor: colors.surfaceElevated, borderColor: error ? colors.danger : colors.border, color: colors.textPrimary },
        ]}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder || label}
        placeholderTextColor={colors.textSecondary}
        keyboardType={keyboardType || 'default'}
        autoCapitalize={autoCapitalize}
        multiline={multiline}
        maxLength={maxLength}
      />
      {error ? <Text style={[styles.errorText, { color: colors.danger }]}>{error}</Text> : null}
    </View>
  );
}

function DateField({ label, value, onChange, required, error, colors, minDate, maxDate }) {
  const [show, setShow] = useState(false);
  const display = value
    ? fromLocalDate(value).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
    : '';
  return (
    <View style={styles.inputGroup}>
      <Text style={[styles.label, { color: colors.textSecondary }]}>
        {label}
        {required && <Text style={{ color: colors.danger }}> *</Text>}
      </Text>
      <TouchableOpacity
        style={[styles.input, styles.dateInput, { backgroundColor: colors.surfaceElevated, borderColor: error ? colors.danger : colors.border }]}
        onPress={() => setShow(true)}
      >
        <Text style={{ fontSize: 14, color: display ? colors.textPrimary : colors.textSecondary }}>{display || 'Select date'}</Text>
        <Ionicons name="calendar-outline" size={16} color={colors.textSecondary} />
      </TouchableOpacity>
      {error ? <Text style={[styles.errorText, { color: colors.danger }]}>{error}</Text> : null}
      {show && (
        <DateTimePicker
          value={value ? fromLocalDate(value) : maxDate && maxDate < new Date() ? maxDate : new Date()}
          mode="date"
          display={Platform.OS === 'ios' ? 'spinner' : 'default'}
          maximumDate={maxDate}
          minimumDate={minDate}
          onChange={(e, d) => {
            setShow(Platform.OS === 'ios');
            if (e.type !== 'dismissed' && d) onChange(toLocalDate(d));
          }}
        />
      )}
    </View>
  );
}

function ChipPicker({ label, options, selected, onSelect, required, error, colors, labels }) {
  return (
    <View style={styles.inputGroup}>
      <Text style={[styles.label, { color: colors.textSecondary }]}>
        {label}
        {required && <Text style={{ color: colors.danger }}> *</Text>}
      </Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        {options.map((opt) => {
          const isSelected = selected === opt;
          return (
            <TouchableOpacity
              key={opt}
              style={[
                styles.chip,
                { backgroundColor: colors.surfaceElevated, borderColor: colors.border },
                isSelected && { backgroundColor: colors.primary, borderColor: colors.primary },
              ]}
              onPress={() => onSelect(isSelected ? '' : opt)}
            >
              <Text style={[styles.chipText, { color: colors.textSecondary }, isSelected && { color: '#0A0A0A', fontWeight: '700' }]}>
                {labels?.[opt] || opt.replace(/_/g, ' ')}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
      {error ? <Text style={[styles.errorText, { color: colors.danger }]}>{error}</Text> : null}
    </View>
  );
}

// Dates come back as ISO timestamps; the form works with YYYY-MM-DD.
const isoToLocalDate = (iso) => (iso ? String(iso).slice(0, 10) : '');
const STUDENT_PREFIX = 'Student • ';

// Same screen is used to add a resident (no params) and to edit one (route.params.residentId).
export default function AddResidentScreen({ navigation, route }) {
  const residentId = route?.params?.residentId;
  const isEdit = Boolean(residentId);
  const { colors } = useTheme();
  const queryClient = useQueryClient();
  const [errors, setErrors] = useState({});

  // Photos are uploaded after the resident is created.
  const [profileImage, setProfileImage] = useState(null);
  const [idProofImages, setIdProofImages] = useState([]);

  // Personal
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phone, setPhone] = useState('');
  const [alternatePhone, setAlternatePhone] = useState('');
  const [email, setEmail] = useState('');
  const [gender, setGender] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [bloodGroup, setBloodGroup] = useState('');
  const [foodPreference, setFoodPreference] = useState('');

  // Bed assignment
  const [selectedBuilding, setSelectedBuilding] = useState('');
  const [selectedFloor, setSelectedFloor] = useState('');
  const [selectedRoom, setSelectedRoom] = useState('');
  const [selectedBed, setSelectedBed] = useState('');

  // Occupation
  const [occupationType, setOccupationType] = useState('');
  const [company, setCompany] = useState('');
  const [college, setCollege] = useState('');
  const [occupation, setOccupation] = useState('');

  // ID proof
  const [idProofType, setIdProofType] = useState('');
  const [idProofNumber, setIdProofNumber] = useState('');

  // Emergency contact
  const [emergencyName, setEmergencyName] = useState('');
  const [emergencyPhone, setEmergencyPhone] = useState('');
  const [emergencyRelation, setEmergencyRelation] = useState('');

  // Vehicle
  const [hasVehicle, setHasVehicle] = useState(false);
  const [vehicleType, setVehicleType] = useState('');
  const [vehicleNumber, setVehicleNumber] = useState('');
  const [vehicleModel, setVehicleModel] = useState('');
  const [parkingSlot, setParkingSlot] = useState('');

  // Payment
  const [depositAmount, setDepositAmount] = useState('');
  const [advanceRent, setAdvanceRent] = useState('');
  const [checkInDate, setCheckInDate] = useState(toLocalDate(new Date()));
  const [notes, setNotes] = useState('');

  // Edit mode: load the resident and fill the form once.
  const prefilled = useRef(false);
  const existingQ = useQuery({
    queryKey: ['resident-detail', residentId],
    queryFn: async () => (await api.get(`/tenant/residents/${residentId}`)).data.data,
    enabled: isEdit,
  });
  const existing = existingQ.data;

  useEffect(() => {
    navigation.setOptions({ title: isEdit ? 'Edit Resident' : 'Add Resident' });
  }, [isEdit, navigation]);

  useEffect(() => {
    if (!existing || prefilled.current) return;
    prefilled.current = true;
    const r = existing;
    setFirstName(r.firstName || '');
    setLastName(r.lastName || '');
    setPhone(r.phone || '');
    setAlternatePhone(r.alternatePhone || '');
    setEmail(r.email || '');
    setGender(r.gender || '');
    setDateOfBirth(isoToLocalDate(r.dateOfBirth));
    setBloodGroup(BLOOD_GROUPS.includes(r.bloodGroup) ? r.bloodGroup : '');
    setFoodPreference(FOOD_OPTIONS.includes(r.foodPreference) ? r.foodPreference : '');
    if (r.college) {
      setOccupationType('STUDENT');
      setCollege(r.college);
      const occ = r.occupation || '';
      setOccupation(occ === 'Student' ? '' : occ.startsWith(STUDENT_PREFIX) ? occ.slice(STUDENT_PREFIX.length) : occ);
    } else if (r.company) {
      setOccupationType('WORKING');
      setCompany(r.company);
      setOccupation(r.occupation || '');
    } else if (r.occupation) {
      setOccupationType('OTHER');
      setOccupation(r.occupation);
    }
    setIdProofType(r.idProofType || '');
    setIdProofNumber(r.idProofNumber || '');
    setEmergencyName(r.emergencyContact?.name || '');
    setEmergencyPhone(r.emergencyContact?.phone || '');
    setEmergencyRelation(r.emergencyContact?.relation || '');
    const vehicle = Array.isArray(r.vehicleDetails) ? r.vehicleDetails[0] : null;
    if (vehicle) {
      setHasVehicle(true);
      setVehicleType(vehicle.type || '');
      setVehicleNumber(vehicle.number || '');
      setVehicleModel(vehicle.model || '');
    }
    setParkingSlot(r.parkingSlot || '');
    setDepositAmount(Number(r.depositAmount) ? String(Number(r.depositAmount)) : '');
    setAdvanceRent(Number(r.advanceRent) ? String(Number(r.advanceRent)) : '');
    setCheckInDate(isoToLocalDate(r.checkInDate) || toLocalDate(new Date()));
    setNotes(r.notes || '');
  }, [existing]);

  // Building → floor → room → bed, all from the backend.
  const buildingsQ = useQuery({
    queryKey: ['buildings-list'],
    queryFn: async () => (await api.get('/tenant/buildings', { params: { limit: 100 } })).data,
  });
  const buildings = buildingsQ.data?.data || [];

  const floorsQ = useQuery({
    queryKey: ['floors', selectedBuilding],
    queryFn: async () => (await api.get('/tenant/floors', { params: { buildingId: selectedBuilding, limit: 100 } })).data,
    enabled: !!selectedBuilding,
  });
  const floors = floorsQ.data?.data || [];

  const roomsQ = useQuery({
    queryKey: ['rooms', selectedFloor],
    queryFn: async () => (await api.get('/tenant/rooms', { params: { floorId: selectedFloor, limit: 100 } })).data,
    enabled: !!selectedFloor,
  });
  const rooms = (roomsQ.data?.data || []).map((r) => ({ ...r, name: r.name || `Room ${r.number}` }));

  const bedsQ = useQuery({
    queryKey: ['beds', selectedRoom, 'AVAILABLE'],
    queryFn: async () =>
      (await api.get('/tenant/beds', { params: { roomId: selectedRoom, status: 'AVAILABLE', limit: 100 } })).data,
    enabled: !!selectedRoom,
  });
  const beds = (bedsQ.data?.data || []).map((b) => ({
    ...b,
    name: Number(b.rentAmount) > 0 ? `Bed ${b.label} • ${formatINR(b.rentAmount)}/mo` : `Bed ${b.label}`,
  }));
  const chosenBed = beds.find((b) => b.id === selectedBed);

  const selectBuilding = (id) => {
    setSelectedBuilding(id);
    setSelectedFloor('');
    setSelectedRoom('');
    setSelectedBed('');
  };
  const selectFloor = (id) => {
    setSelectedFloor(id);
    setSelectedRoom('');
    setSelectedBed('');
  };
  const selectRoom = (id) => {
    setSelectedRoom(id);
    setSelectedBed('');
  };

  const ensureMediaPermission = async () => {
    const { granted } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!granted) Alert.alert('Permission needed', 'Allow photo access in Settings to attach images.');
    return granted;
  };

  const pickProfileImage = async () => {
    if (!(await ensureMediaPermission())) return;
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.7,
      allowsEditing: true,
      aspect: [1, 1],
    });
    if (!result.canceled && result.assets?.[0]) setProfileImage(result.assets[0]);
  };

  const pickIdProof = async () => {
    if (!(await ensureMediaPermission())) return;
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsMultipleSelection: true,
      quality: 0.7,
    });
    if (!result.canceled && result.assets) setIdProofImages((prev) => [...prev, ...result.assets]);
  };

  const removeIdProof = (uri) => setIdProofImages((prev) => prev.filter((a) => a.uri !== uri));

  const validate = () => {
    const e = {};
    if (!firstName.trim()) e.firstName = 'First name is required';
    if (!lastName.trim()) e.lastName = 'Last name is required';
    if (!PHONE_RE.test(phone.trim())) e.phone = 'Enter a valid 10-digit mobile number';
    if (alternatePhone.trim() && !PHONE_RE.test(alternatePhone.trim())) e.alternatePhone = 'Enter a valid 10-digit mobile number';
    if (alternatePhone.trim() && alternatePhone.trim() === phone.trim()) e.alternatePhone = 'Must differ from the main phone';
    if (email.trim() && !EMAIL_RE.test(email.trim())) e.email = 'Invalid email address';
    if (!gender) e.gender = 'Select gender';
    if (!isEdit && !selectedBed) e.bed = 'Select building, floor, room and bed';
    if (occupationType === 'WORKING' && !company.trim()) e.company = 'Company name is required';
    if (occupationType === 'STUDENT' && !college.trim()) e.college = 'College name is required';
    if (idProofNumber.trim() && !idProofType) e.idProofType = 'Select the ID proof type';
    if (emergencyPhone.trim() && !PHONE_RE.test(emergencyPhone.trim())) e.emergencyPhone = 'Enter a valid 10-digit mobile number';
    if (emergencyPhone.trim() && emergencyPhone.trim() === phone.trim()) e.emergencyPhone = 'Must differ from the resident phone';
    if (hasVehicle && !vehicleType) e.vehicleType = 'Select vehicle type';
    if (hasVehicle && !vehicleNumber.trim()) e.vehicleNumber = 'Enter the registration number';
    if (depositAmount && !(Number(depositAmount) >= 0)) e.depositAmount = 'Enter a valid amount';
    if (advanceRent && !(Number(advanceRent) >= 0)) e.advanceRent = 'Enter a valid amount';
    if (!checkInDate) e.checkInDate = 'Select check-in date';

    setErrors(e);
    const messages = Object.values(e);
    if (messages.length) {
      Alert.alert('Please fix these fields', `• ${messages.join('\n• ')}`);
      return false;
    }
    return true;
  };

  // Body matches createResidentSchema exactly; unknown keys would be stripped by the backend.
  const buildBody = () => {
    const body = {
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      phone: phone.trim(),
      gender,
      bedId: selectedBed,
      depositAmount: depositAmount ? Number(depositAmount) : 0,
      advanceRent: advanceRent ? Number(advanceRent) : 0,
      checkInDate: toIsoDate(checkInDate),
    };
    if (alternatePhone.trim()) body.alternatePhone = alternatePhone.trim();
    if (email.trim()) body.email = email.trim().toLowerCase();
    if (dateOfBirth) body.dateOfBirth = toIsoDate(dateOfBirth);
    if (bloodGroup) body.bloodGroup = bloodGroup;
    if (foodPreference) body.foodPreference = foodPreference;
    if (occupationType === 'WORKING') {
      body.company = company.trim();
      if (occupation.trim()) body.occupation = occupation.trim();
    } else if (occupationType === 'STUDENT') {
      body.college = college.trim();
      body.occupation = occupation.trim() ? `Student • ${occupation.trim()}` : 'Student';
    } else if (occupationType === 'OTHER' && occupation.trim()) {
      body.occupation = occupation.trim();
    }
    if (idProofType) body.idProofType = idProofType;
    if (idProofNumber.trim()) body.idProofNumber = idProofNumber.trim().toUpperCase();
    if (emergencyName.trim() || emergencyPhone.trim()) {
      body.emergencyContact = {
        name: emergencyName.trim(),
        phone: emergencyPhone.trim(),
        relation: emergencyRelation.trim(),
      };
    }
    if (hasVehicle) {
      const vehicle = { type: vehicleType, number: vehicleNumber.trim().toUpperCase() };
      if (vehicleModel.trim()) vehicle.model = vehicleModel.trim();
      body.vehicleDetails = [vehicle];
      if (parkingSlot.trim()) body.parkingSlot = parkingSlot.trim();
    }
    if (notes.trim()) body.notes = notes.trim();
    return body;
  };

  // PUT /tenant/residents/:id writes the body straight to the database, so send only real
  // resident columns. Cleared text fields become null; JSON columns fall back to {} / [].
  // The bed is never changed here: moving beds must go through the backend's transfer flow.
  const buildUpdateBody = () => {
    const created = buildBody();
    const orNull = (v) => (v === undefined || v === '' ? null : v);
    return {
      firstName: created.firstName,
      lastName: created.lastName,
      phone: created.phone,
      gender: created.gender,
      alternatePhone: orNull(created.alternatePhone),
      email: orNull(created.email),
      dateOfBirth: orNull(created.dateOfBirth),
      bloodGroup: orNull(created.bloodGroup),
      foodPreference: orNull(created.foodPreference),
      occupation: orNull(created.occupation),
      company: orNull(created.company),
      college: orNull(created.college),
      idProofType: orNull(created.idProofType),
      idProofNumber: orNull(created.idProofNumber),
      emergencyContact: created.emergencyContact || {},
      vehicleDetails: created.vehicleDetails || [],
      parkingSlot: orNull(created.parkingSlot),
      depositAmount: created.depositAmount,
      advanceRent: created.advanceRent,
      checkInDate: created.checkInDate,
      notes: orNull(created.notes),
    };
  };

  const uploadDocument = async (residentId, asset, name, entityType) => {
    const fd = new FormData();
    fd.append('file', fileFromAsset(asset, name));
    fd.append('residentId', residentId);
    fd.append('entityType', entityType);
    fd.append('entityId', residentId);
    fd.append('name', name);
    const res = await api.post('/tenant/documents/upload', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
    return res.data.data;
  };

  // Uploads photos after the resident exists. Returns the labels of any that failed.
  const uploadAttachments = async (residentId) => {
    const failed = [];
    if (profileImage) {
      try {
        const doc = await uploadDocument(residentId, profileImage, 'Profile photo', 'resident_photo');
        await api.put(`/tenant/residents/${residentId}`, { profilePhoto: doc.url });
      } catch (err) {
        failed.push(`Profile photo (${apiErrorMessage(err)})`);
      }
    }
    for (let i = 0; i < idProofImages.length; i += 1) {
      try {
        await uploadDocument(residentId, idProofImages[i], `ID proof ${i + 1}`, 'resident_id_proof');
      } catch (err) {
        failed.push(`ID proof ${i + 1} (${apiErrorMessage(err)})`);
      }
    }
    return failed;
  };

  const createMutation = useMutation({
    mutationFn: async (body) => {
      const resident = (await api.post('/tenant/residents', body)).data.data;
      const failedUploads = await uploadAttachments(resident.id);
      return { resident, failedUploads };
    },
    onSuccess: ({ resident, failedUploads }) => {
      logAction?.('ADD_RESIDENT_SUCCESS', { id: resident.id });
      ['residents', 'beds', 'bed-map', 'building-stats', 'tenant-dashboard', 'rooms'].forEach((key) =>
        queryClient.invalidateQueries({ queryKey: [key] })
      );
      const name = `${resident.firstName} ${resident.lastName}`;
      const message = failedUploads.length
        ? `${name} was added, but these attachments could not be uploaded:\n• ${failedUploads.join('\n• ')}`
        : `${name} was added successfully.`;
      Alert.alert('Resident added', message, [
        { text: 'View Profile', onPress: () => navigation.replace('ResidentDetail', { id: resident.id }) },
      ]);
    },
    onError: (err) => {
      const fieldErrors = err.response?.data?.errors;
      const details = Array.isArray(fieldErrors) && fieldErrors.length
        ? `\n\n${fieldErrors.map((f) => `• ${f.field.replace(/^body\./, '')}: ${f.message}`).join('\n')}`
        : '';
      Alert.alert('Could not add resident', `${apiErrorMessage(err)}${details}`);
    },
  });

  const updateMutation = useMutation({
    mutationFn: async (body) => {
      const resident = (await api.put(`/tenant/residents/${residentId}`, body)).data.data;
      const failedUploads = await uploadAttachments(residentId);
      return { resident, failedUploads };
    },
    onSuccess: ({ resident, failedUploads }) => {
      logAction?.('EDIT_RESIDENT_SUCCESS', { id: residentId });
      ['residents', 'resident-detail', 'resident', 'tenant-dashboard'].forEach((key) =>
        queryClient.invalidateQueries({ queryKey: [key] })
      );
      const name = `${resident.firstName} ${resident.lastName}`;
      const message = failedUploads.length
        ? `${name} was updated, but these attachments could not be uploaded:\n• ${failedUploads.join('\n• ')}`
        : `${name} was updated.`;
      Alert.alert('Changes saved', message, [{ text: 'OK', onPress: () => navigation.goBack() }]);
    },
    onError: (err) => Alert.alert('Could not save changes', apiErrorMessage(err)),
  });

  const handleSubmit = () => {
    if (createMutation.isPending || updateMutation.isPending || !validate()) return;
    if (isEdit) updateMutation.mutate(buildUpdateBody());
    else createMutation.mutate(buildBody());
  };

  const renderChipList = (items, selectedId, onSelect) => (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled">
      {items.map((item) => {
        const active = selectedId === item.id;
        return (
          <TouchableOpacity
            key={item.id}
            style={[
              styles.chip,
              { backgroundColor: colors.surfaceElevated, borderColor: colors.border },
              active && { backgroundColor: colors.primary, borderColor: colors.primary },
            ]}
            onPress={() => onSelect(item.id)}
          >
            <Text style={[styles.chipText, { color: colors.textSecondary }, active && { color: '#0A0A0A', fontWeight: '700' }]}>
              {item.name}
            </Text>
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );

  const renderLevel = (label, q, items, selectedId, onSelect, emptyText) => (
    <>
      <Text style={[styles.label, { color: colors.textSecondary, marginTop: 12 }]}>
        {label} <Text style={{ color: colors.danger }}>*</Text>
      </Text>
      {q.isLoading ? (
        <ActivityIndicator color={colors.primary} style={{ alignSelf: 'flex-start' }} />
      ) : q.isError ? (
        <Text style={[styles.errorText, { color: colors.danger }]}>{apiErrorMessage(q.error)}</Text>
      ) : items.length === 0 ? (
        <Text style={[styles.hint, { color: colors.textSecondary }]}>{emptyText}</Text>
      ) : (
        renderChipList(items, selectedId, onSelect)
      )}
    </>
  );

  const submitting = createMutation.isPending || updateMutation.isPending;

  if (isEdit && existingQ.isLoading) {
    return (
      <View style={[styles.container, styles.centered, { backgroundColor: colors.background }]}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }
  if (isEdit && existingQ.isError) {
    return (
      <View style={[styles.container, styles.centered, { backgroundColor: colors.background }]}>
        <Text style={[styles.errorText, { color: colors.danger }]}>{apiErrorMessage(existingQ.error)}</Text>
      </View>
    );
  }

  const currentBed = existing?.bed;
  const currentBedLabel = currentBed
    ? [currentBed.room?.floor?.building?.name, currentBed.room?.floor?.name, currentBed.room?.name, `Bed ${currentBed.label}`]
        .filter(Boolean)
        .join(' → ')
    : 'No bed assigned';

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={{ padding: 16, paddingBottom: 44 }}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      <TouchableOpacity style={styles.photoSection} onPress={pickProfileImage} disabled={submitting}>
        {profileImage || existing?.profilePhoto ? (
          <Image
            source={{ uri: profileImage ? profileImage.uri : existing.profilePhoto }}
            style={[styles.photoCircle, { borderColor: colors.primary }]}
          />
        ) : (
          <View style={[styles.photoCircle, { borderColor: colors.primary, backgroundColor: colors.surface }]}>
            <Ionicons name="camera-outline" size={28} color={colors.primary} />
          </View>
        )}
        <Text style={[styles.photoLabel, { color: colors.primary }]}>
          {profileImage || existing?.profilePhoto ? 'Change Photo' : 'Add Photo'}
        </Text>
      </TouchableOpacity>

      <SectionHeader title="Personal Information" icon="person-outline" colors={colors} />
      <View style={[styles.section, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <View style={styles.row}>
          <View style={{ flex: 1 }}>
            <FormInput label="First Name" value={firstName} onChangeText={setFirstName} required error={errors.firstName} autoCapitalize="words" colors={colors} />
          </View>
          <View style={{ flex: 1 }}>
            <FormInput label="Last Name" value={lastName} onChangeText={setLastName} required error={errors.lastName} autoCapitalize="words" colors={colors} />
          </View>
        </View>
        <FormInput
          label="Phone"
          value={phone}
          onChangeText={(t) => setPhone(t.replace(/\D/g, ''))}
          placeholder="10-digit mobile number"
          keyboardType="phone-pad"
          required
          maxLength={10}
          error={errors.phone}
          colors={colors}
        />
        <FormInput
          label="Alternate Phone"
          value={alternatePhone}
          onChangeText={(t) => setAlternatePhone(t.replace(/\D/g, ''))}
          keyboardType="phone-pad"
          maxLength={10}
          error={errors.alternatePhone}
          colors={colors}
        />
        <FormInput label="Email" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" error={errors.email} colors={colors} />
        <ChipPicker label="Gender" options={GENDER_OPTIONS} selected={gender} onSelect={setGender} required error={errors.gender} colors={colors} />
        <DateField label="Date of Birth" value={dateOfBirth} onChange={setDateOfBirth} colors={colors} maxDate={new Date()} />
        <ChipPicker label="Blood Group" options={BLOOD_GROUPS} labels={BLOOD_LABELS} selected={bloodGroup} onSelect={setBloodGroup} colors={colors} />
        <ChipPicker label="Food Preference" options={FOOD_OPTIONS} selected={foodPreference} onSelect={setFoodPreference} colors={colors} />
      </View>

      <SectionHeader title="Bed Assignment" icon="bed-outline" colors={colors} />
      <View style={[styles.section, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        {isEdit ? (
          <>
            <Text style={[styles.label, { color: colors.textSecondary }]}>Current bed</Text>
            <Text style={[styles.currentBed, { color: colors.textPrimary }]}>{currentBedLabel}</Text>
            <Text style={[styles.hint, { color: colors.textSecondary, marginTop: 6 }]}>
              The bed can't be changed here. Use Check Out on the profile to free it.
            </Text>
          </>
        ) : (
          <>
            {errors.bed ? <Text style={[styles.errorText, { color: colors.danger, marginBottom: 4 }]}>{errors.bed}</Text> : null}
            {renderLevel('Building', buildingsQ, buildings, selectedBuilding, selectBuilding, 'No buildings found. Add one from the web portal first.')}
            {selectedBuilding ? renderLevel('Floor', floorsQ, floors, selectedFloor, selectFloor, 'No floors in this building.') : null}
            {selectedFloor ? renderLevel('Room', roomsQ, rooms, selectedRoom, selectRoom, 'No rooms on this floor.') : null}
            {selectedRoom ? renderLevel('Bed (vacant)', bedsQ, beds, selectedBed, setSelectedBed, 'No vacant beds in this room.') : null}
            {chosenBed && Number(chosenBed.rentAmount) > 0 ? (
              <Text style={[styles.hint, { color: colors.primary, marginTop: 10 }]}>
                Monthly rent for this bed: {formatINR(chosenBed.rentAmount)}
              </Text>
            ) : null}
          </>
        )}
      </View>

      <SectionHeader title="Occupation" icon="briefcase-outline" colors={colors} />
      <View style={[styles.section, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <ChipPicker label="Type" options={OCCUPATION_TYPES} selected={occupationType} onSelect={setOccupationType} colors={colors} />
        {occupationType === 'WORKING' && (
          <>
            <FormInput label="Company" value={company} onChangeText={setCompany} required error={errors.company} colors={colors} />
            <FormInput label="Designation" value={occupation} onChangeText={setOccupation} colors={colors} />
          </>
        )}
        {occupationType === 'STUDENT' && (
          <>
            <FormInput label="College / University" value={college} onChangeText={setCollege} required error={errors.college} colors={colors} />
            <FormInput label="Course" value={occupation} onChangeText={setOccupation} colors={colors} />
          </>
        )}
        {occupationType === 'OTHER' && <FormInput label="Description" value={occupation} onChangeText={setOccupation} colors={colors} />}
      </View>

      <SectionHeader title="ID Proof" icon="card-outline" colors={colors} />
      <View style={[styles.section, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <ChipPicker label="Type" options={ID_PROOF_TYPES} selected={idProofType} onSelect={setIdProofType} error={errors.idProofType} colors={colors} />
        <FormInput label="Number" value={idProofNumber} onChangeText={setIdProofNumber} autoCapitalize="characters" colors={colors} />
        <TouchableOpacity style={[styles.uploadBtn, { borderColor: colors.primary }]} onPress={pickIdProof} disabled={submitting}>
          <Ionicons name="cloud-upload-outline" size={18} color={colors.primary} />
          <Text style={[styles.uploadText, { color: colors.primary }]}>Attach ID Proof Images</Text>
        </TouchableOpacity>
        {idProofImages.length > 0 && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 10 }}>
            {idProofImages.map((a) => (
              <View key={a.uri} style={styles.thumbWrap}>
                <Image source={{ uri: a.uri }} style={styles.thumb} />
                <TouchableOpacity style={[styles.thumbRemove, { backgroundColor: colors.danger }]} onPress={() => removeIdProof(a.uri)}>
                  <Ionicons name="close" size={12} color="#fff" />
                </TouchableOpacity>
              </View>
            ))}
          </ScrollView>
        )}
      </View>

      <SectionHeader title="Emergency Contact" icon="call-outline" colors={colors} />
      <View style={[styles.section, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <FormInput label="Name" value={emergencyName} onChangeText={setEmergencyName} autoCapitalize="words" colors={colors} />
        <FormInput
          label="Phone"
          value={emergencyPhone}
          onChangeText={(t) => setEmergencyPhone(t.replace(/\D/g, ''))}
          keyboardType="phone-pad"
          maxLength={10}
          error={errors.emergencyPhone}
          colors={colors}
        />
        <FormInput label="Relation" value={emergencyRelation} onChangeText={setEmergencyRelation} colors={colors} />
      </View>

      <SectionHeader title="Vehicle" icon="car-outline" colors={colors} />
      <View style={[styles.section, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <View style={styles.toggleRow}>
          <Text style={[styles.label, { color: colors.textSecondary, marginBottom: 0 }]}>Has a vehicle?</Text>
          <TouchableOpacity
            style={[
              styles.toggleBtn,
              { backgroundColor: colors.surfaceElevated, borderColor: colors.border },
              hasVehicle && { backgroundColor: colors.primary, borderColor: colors.primary },
            ]}
            onPress={() => setHasVehicle(!hasVehicle)}
          >
            <Text style={[styles.toggleText, { color: hasVehicle ? '#0A0A0A' : colors.textSecondary }]}>{hasVehicle ? 'Yes' : 'No'}</Text>
          </TouchableOpacity>
        </View>
        {hasVehicle && (
          <>
            <ChipPicker label="Type" options={VEHICLE_TYPES} selected={vehicleType} onSelect={setVehicleType} required error={errors.vehicleType} colors={colors} />
            <FormInput label="Registration Number" value={vehicleNumber} onChangeText={setVehicleNumber} autoCapitalize="characters" required error={errors.vehicleNumber} colors={colors} />
            <FormInput label="Model" value={vehicleModel} onChangeText={setVehicleModel} colors={colors} />
            <FormInput label="Parking Slot" value={parkingSlot} onChangeText={setParkingSlot} colors={colors} />
          </>
        )}
      </View>

      <SectionHeader title="Check-in & Payment" icon="wallet-outline" colors={colors} />
      <View style={[styles.section, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <DateField label="Check-in Date" value={checkInDate} onChange={setCheckInDate} required error={errors.checkInDate} colors={colors} />
        <View style={styles.row}>
          <View style={{ flex: 1 }}>
            <FormInput label="Deposit (₹)" value={depositAmount} onChangeText={(t) => setDepositAmount(t.replace(/[^\d.]/g, ''))} keyboardType="numeric" error={errors.depositAmount} colors={colors} />
          </View>
          <View style={{ flex: 1 }}>
            <FormInput label="Advance Rent (₹)" value={advanceRent} onChangeText={(t) => setAdvanceRent(t.replace(/[^\d.]/g, ''))} keyboardType="numeric" error={errors.advanceRent} colors={colors} />
          </View>
        </View>
        <FormInput label="Notes" value={notes} onChangeText={setNotes} multiline colors={colors} />
      </View>

      <TouchableOpacity
        style={[styles.submitBtn, { backgroundColor: colors.primary, opacity: submitting ? 0.6 : 1 }]}
        onPress={handleSubmit}
        disabled={submitting}
      >
        {submitting ? <ActivityIndicator color="#0A0A0A" /> : <Ionicons name="checkmark-circle-outline" size={20} color="#0A0A0A" />}
        <Text style={styles.submitText}>{submitting ? 'Saving...' : isEdit ? 'Save Changes' : 'Add Resident'}</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  centered: { alignItems: 'center', justifyContent: 'center', padding: 24 },
  currentBed: { fontSize: 14, fontWeight: '700' },
  photoSection: { alignItems: 'center', marginBottom: 10 },
  photoCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 2,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  photoLabel: { fontSize: 12, fontWeight: '700', marginTop: 6 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 16, marginBottom: 6 },
  sectionTitle: { fontSize: 12, fontWeight: '800', textTransform: 'uppercase', letterSpacing: 0.5 },
  section: { borderRadius: 16, padding: 14, borderWidth: 1 },
  row: { flexDirection: 'row', gap: 8 },
  inputGroup: { marginBottom: 12 },
  label: { fontSize: 12, fontWeight: '600', marginBottom: 5 },
  hint: { fontSize: 12 },
  input: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14 },
  multiline: { minHeight: 72, textAlignVertical: 'top' },
  dateInput: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  errorText: { fontSize: 11, fontWeight: '600', marginTop: 3 },
  chip: { paddingHorizontal: 13, paddingVertical: 8, borderRadius: 16, marginRight: 6, borderWidth: 1 },
  chipText: { fontSize: 11, fontWeight: '600' },
  toggleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  toggleBtn: { paddingHorizontal: 16, paddingVertical: 7, borderRadius: 16, borderWidth: 1 },
  toggleText: { fontSize: 11, fontWeight: '700' },
  uploadBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderRadius: 12,
    padding: 12,
    justifyContent: 'center',
  },
  uploadText: { fontSize: 12, fontWeight: '700' },
  thumbWrap: { marginRight: 8 },
  thumb: { width: 64, height: 64, borderRadius: 10 },
  thumbRemove: {
    position: 'absolute',
    top: -4,
    right: -4,
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 14,
    padding: 15,
    marginTop: 18,
  },
  submitText: { color: '#0A0A0A', fontSize: 15, fontWeight: '800' },
});
