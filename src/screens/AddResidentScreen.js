// C:\ezehub\src\screens\AddResidentScreen.js
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
  Platform,
  Image,
} from 'react-native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import * as ImagePicker from 'expo-image-picker';
import api from '../services/api';
import { useTheme } from '../theme/ThemeContext';
import { logAction } from '../utils/logger';

const GENDER_OPTIONS = ['MALE', 'FEMALE', 'OTHER'];
const FOOD_OPTIONS = ['VEG', 'NON_VEG', 'VEGAN'];
const BLOOD_GROUPS = [
  'A_POSITIVE',
  'A_NEGATIVE',
  'B_POSITIVE',
  'B_NEGATIVE',
  'O_POSITIVE',
  'O_NEGATIVE',
  'AB_POSITIVE',
  'AB_NEGATIVE',
];
const ID_PROOF_TYPES = ['AADHAAR', 'PAN', 'PASSPORT', 'DRIVING_LICENSE', 'VOTER_ID'];
const OCCUPATION_TYPES = ['WORKING', 'STUDENT', 'OTHER'];
const VEHICLE_TYPES = ['TWO_WHEELER', 'FOUR_WHEELER', 'BICYCLE', 'OTHER'];

// Fallback property hierarchy when backend has no buildings seeded yet
const LOCAL_HIERARCHY = {
  buildings: [
    { id: 'block-a', name: 'Block A • Porur' },
    { id: 'block-b', name: 'Block B • Guindy' },
  ],
  floors: {
    'block-a': [
      { id: 'a-f0', name: 'Ground Floor' },
      { id: 'a-f1', name: 'First Floor' },
      { id: 'a-f2', name: 'Second Floor' },
    ],
    'block-b': [
      { id: 'b-f1', name: 'First Floor' },
      { id: 'b-f2', name: 'Second Floor' },
      { id: 'b-f3', name: 'Third Floor' },
    ],
  },
  rooms: {
    'a-f0': [{ id: 'A-001', name: 'Room A-001' }, { id: 'A-002', name: 'Room A-002' }],
    'a-f1': [{ id: 'A-101', name: 'Room A-101' }, { id: 'A-102', name: 'Room A-102' }],
    'a-f2': [{ id: 'A-201', name: 'Room A-201' }, { id: 'A-202', name: 'Room A-202' }],
    'b-f1': [{ id: 'B-101', name: 'Room B-101' }, { id: 'B-102', name: 'Room B-102' }],
    'b-f2': [{ id: 'B-201', name: 'Room B-201' }, { id: 'B-202', name: 'Room B-202' }],
    'b-f3': [{ id: 'B-301', name: 'Room B-301' }, { id: 'B-302', name: 'Room B-302' }],
  },
  beds: [
    { id: 'B1', label: 'Bed B1 (Vacant)', status: 'AVAILABLE' },
    { id: 'B2', label: 'Bed B2 (Vacant)', status: 'AVAILABLE' },
    { id: 'B3', label: 'Bed B3 (Vacant)', status: 'AVAILABLE' },
  ],
};

function SectionHeader({ title, icon, colors }) {
  return (
    <View style={styles.sectionHeader}>
      <Ionicons name={icon} size={16} color={colors.primary} />
      <Text style={[styles.sectionTitle, { color: colors.primary }]}>{title}</Text>
    </View>
  );
}

function FormInput({
  label,
  value,
  onChangeText,
  placeholder,
  keyboardType,
  required,
  multiline,
  error,
  maxLength,
  colors,
}) {
  return (
    <View style={styles.inputGroup}>
      <Text style={[styles.label, { color: colors.textSecondary }]}>
        {label}
        {required && <Text style={{ color: colors.danger }}> *</Text>}
      </Text>
      <TextInput
        style={[
          styles.input,
          {
            backgroundColor: colors.surfaceElevated,
            borderColor: error ? colors.danger : colors.border,
            color: colors.textPrimary,
          },
        ]}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder || label}
        placeholderTextColor={colors.textSecondary}
        keyboardType={keyboardType || 'default'}
        multiline={multiline}
        numberOfLines={multiline ? 3 : 1}
        maxLength={maxLength}
      />
      {error && <Text style={[styles.errorText, { color: colors.danger }]}>{error}</Text>}
    </View>
  );
}

function DateField({ label, value, onChange, required, error, colors, minDate, maxDate }) {
  const [show, setShow] = useState(false);
  const display = value
    ? new Date(value).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
    : '';
  return (
    <View style={styles.inputGroup}>
      <Text style={[styles.label, { color: colors.textSecondary }]}>
        {label}
        {required && <Text style={{ color: colors.danger }}> *</Text>}
      </Text>
      <TouchableOpacity
        style={[
          styles.input,
          styles.dateInput,
          {
            backgroundColor: colors.surfaceElevated,
            borderColor: error ? colors.danger : colors.border,
          },
        ]}
        onPress={() => setShow(true)}
      >
        <Text style={[{ fontSize: 14 }, display ? { color: colors.textPrimary } : { color: colors.textSecondary }]}>
          {display || 'Select date'}
        </Text>
        <Ionicons name="calendar-outline" size={16} color={colors.textSecondary} />
      </TouchableOpacity>
      {error && <Text style={[styles.errorText, { color: colors.danger }]}>{error}</Text>}
      {show && (
        <DateTimePicker
          value={value ? new Date(value) : new Date()}
          mode="date"
          display={Platform.OS === 'ios' ? 'spinner' : 'default'}
          maximumDate={maxDate}
          minimumDate={minDate}
          onChange={(e, d) => {
            setShow(Platform.OS === 'ios');
            if (e.type !== 'dismissed' && d) onChange(d.toISOString().split('T')[0]);
          }}
        />
      )}
    </View>
  );
}

function ChipPicker({ label, options, selected, onSelect, required, error, colors }) {
  return (
    <View style={styles.inputGroup}>
      <Text style={[styles.label, { color: colors.textSecondary }]}>
        {label}
        {required && <Text style={{ color: colors.danger }}> *</Text>}
      </Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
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
              <Text
                style={[
                  styles.chipText,
                  { color: colors.textSecondary },
                  isSelected && { color: '#090D16', fontWeight: '700' },
                ]}
              >
                {opt.replace(/_/g, ' ')}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
      {error && <Text style={[styles.errorText, { color: colors.danger }]}>{error}</Text>}
    </View>
  );
}

export default function AddResidentScreen({ navigation, route }) {
  const { colors } = useTheme();
  const queryClient = useQueryClient();
  const [errors, setErrors] = useState({});
  const [profileImage, setProfileImage] = useState(null);

  // Personal fields
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [gender, setGender] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [bloodGroup, setBloodGroup] = useState('');
  const [foodPreference, setFoodPreference] = useState('');
  const [identificationMark, setIdentificationMark] = useState('');

  // Bed Assignment fields (supports prefill from BedMapScreen)
  const [selectedBuilding, setSelectedBuilding] = useState('block-a');
  const [selectedFloor, setSelectedFloor] = useState('a-f1');
  const [selectedRoom, setSelectedRoom] = useState(route?.params?.prefillRoom || 'A-101');
  const [selectedBed, setSelectedBed] = useState(route?.params?.prefillBed || 'B3');

  // Occupation
  const [occupationType, setOccupationType] = useState('');
  const [company, setCompany] = useState('');
  const [college, setCollege] = useState('');
  const [occupation, setOccupation] = useState('');

  // ID Proof
  const [idProofType, setIdProofType] = useState('');
  const [idProofNumber, setIdProofNumber] = useState('');
  const [idProofImages, setIdProofImages] = useState([]);

  // Emergency Contact
  const [emergencyName, setEmergencyName] = useState('');
  const [emergencyPhone, setEmergencyPhone] = useState('');
  const [emergencyRelation, setEmergencyRelation] = useState('');

  // Vehicle
  const [hasVehicle, setHasVehicle] = useState(false);
  const [vehicleType, setVehicleType] = useState('');
  const [vehicleNumber, setVehicleNumber] = useState('');
  const [vehicleModel, setVehicleModel] = useState('');

  // Payment
  const [depositAmount, setDepositAmount] = useState('');
  const [advanceRent, setAdvanceRent] = useState('');
  const [checkInDate, setCheckInDate] = useState(new Date().toISOString().split('T')[0]);
  const [notes, setNotes] = useState('');

  const pickProfileImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.7,
      allowsEditing: true,
      aspect: [1, 1],
    });
    if (!result.canceled && result.assets?.[0]) setProfileImage(result.assets[0].uri);
  };

  const pickIdProof = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsMultipleSelection: true,
      quality: 0.7,
    });
    if (!result.canceled && result.assets) {
      setIdProofImages([...idProofImages, ...result.assets.map((a) => a.uri)]);
    }
  };

  // Location APIs with automatic fallback to local blocks so selection never dead-ends
  const { data: buildingsData } = useQuery({
    queryKey: ['buildings-list'],
    queryFn: async () => (await api.get('/tenant/buildings', { params: { limit: 100 } })).data,
  });
  const apiBuildings = buildingsData?.data || [];
  const buildings = apiBuildings.length > 0 ? apiBuildings : LOCAL_HIERARCHY.buildings;

  const { data: floorsData, isLoading: floorsLoading } = useQuery({
    queryKey: ['floors', selectedBuilding],
    queryFn: async () => {
      try {
        return (await api.get(`/tenant/buildings/${selectedBuilding}/floors`, { params: { limit: 100 } })).data;
      } catch {
        return (await api.get('/tenant/floors', { params: { buildingId: selectedBuilding, limit: 100 } })).data;
      }
    },
    enabled: !!selectedBuilding && apiBuildings.length > 0,
  });
  const apiFloors = floorsData?.data || [];
  const floors =
    apiBuildings.length > 0
      ? apiFloors
      : LOCAL_HIERARCHY.floors[selectedBuilding] || LOCAL_HIERARCHY.floors['block-a'];

  const { data: roomsData, isLoading: roomsLoading } = useQuery({
    queryKey: ['rooms', selectedFloor],
    queryFn: async () => {
      try {
        return (await api.get(`/tenant/floors/${selectedFloor}/rooms`, { params: { limit: 100 } })).data;
      } catch {
        return (await api.get('/tenant/rooms', { params: { floorId: selectedFloor, limit: 100 } })).data;
      }
    },
    enabled: !!selectedFloor && apiBuildings.length > 0,
  });
  const apiRooms = roomsData?.data || [];
  const rooms =
    apiBuildings.length > 0
      ? apiRooms
      : LOCAL_HIERARCHY.rooms[selectedFloor] || LOCAL_HIERARCHY.rooms['a-f1'];

  const { data: bedsData, isLoading: bedsLoading } = useQuery({
    queryKey: ['beds', selectedRoom],
    queryFn: async () => {
      try {
        return (await api.get(`/tenant/rooms/${selectedRoom}/beds`, { params: { limit: 100 } })).data;
      } catch {
        return (await api.get('/tenant/beds', { params: { roomId: selectedRoom, limit: 100 } })).data;
      }
    },
    enabled: !!selectedRoom && apiBuildings.length > 0,
  });
  const apiBeds = (bedsData?.data || []).filter((b) => b.status !== 'OCCUPIED');
  const beds = apiBuildings.length > 0 ? apiBeds : LOCAL_HIERARCHY.beds;

  useEffect(() => {
    if (apiBuildings.length > 0) {
      setSelectedFloor('');
      setSelectedRoom('');
      setSelectedBed('');
    }
  }, [selectedBuilding]);

  const validate = () => {
    const e = {};
    const missingLabels = [];

    if (!firstName.trim()) {
      e.firstName = 'First name is required';
      missingLabels.push('First Name');
    }
    if (!lastName.trim()) {
      e.lastName = 'Last name is required';
      missingLabels.push('Last Name');
    }
    if (!phone.trim()) {
      e.phone = '10-digit mobile number is required';
      missingLabels.push('Phone Number');
    } else if (!/^[6-9]\d{9}$/.test(phone.trim())) {
      e.phone = 'Enter a valid 10-digit Indian mobile number';
      missingLabels.push('Valid 10-digit Phone');
    }
    if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      e.email = 'Invalid email format';
      missingLabels.push('Valid Email');
    }
    if (!gender) {
      e.gender = 'Select gender';
      missingLabels.push('Gender');
    }
    if (!dateOfBirth) {
      e.dateOfBirth = 'Select date of birth';
      missingLabels.push('Date of Birth');
    }
    if (!selectedBed) {
      e.bed = 'Select Building → Floor → Room → Bed';
      missingLabels.push('Bed Assignment');
    }
    if (!occupationType) {
      e.occupationType = 'Select occupation type';
      missingLabels.push('Occupation Type');
    }
    if (occupationType === 'WORKING' && !company.trim()) {
      e.company = 'Company name is required';
      missingLabels.push('Company');
    }
    if (occupationType === 'STUDENT' && !college.trim()) {
      e.college = 'College name is required';
      missingLabels.push('College / University');
    }
    if (emergencyPhone.trim() && emergencyPhone.trim() === phone.trim()) {
      e.emergencyPhone = 'Cannot match resident phone';
      missingLabels.push('Emergency Phone (must differ)');
    }
    if (hasVehicle && !vehicleType) {
      e.vehicleType = 'Select vehicle type';
      missingLabels.push('Vehicle Type');
    }
    if (hasVehicle && !vehicleNumber.trim()) {
      e.vehicleNumber = 'Enter vehicle registration number';
      missingLabels.push('Vehicle Number');
    }
    if (!checkInDate) {
      e.checkInDate = 'Select check-in date';
      missingLabels.push('Check-in Date');
    }

    setErrors(e);
    if (missingLabels.length > 0) {
      Alert.alert(
        'Missing Required Fields',
        `Please complete:\n• ${missingLabels.join('\n• ')}`
      );
      return false;
    }
    return true;
  };

  const createMutation = useMutation({
    mutationFn: async (formData) =>
      (await api.post('/tenant/residents', formData, { headers: { 'Content-Type': 'multipart/form-data' } })).data,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['residents'] });
      logAction?.('ADD_RESIDENT_SUCCESS', { name: `${firstName} ${lastName}`, room: selectedRoom, bed: selectedBed });
      Alert.alert('Success', 'Resident added successfully!', [{ text: 'OK', onPress: () => navigation.goBack() }]);
    },
    onError: (err) => {
      const msg = err.response?.data?.message || 'Failed to add resident on server';
      Alert.alert('Server Error', msg);
    },
  });

  const handleSubmit = () => {
    if (!validate()) return;
    const fd = new FormData();
    fd.append('firstName', firstName.trim());
    fd.append('lastName', lastName.trim());
    fd.append('phone', phone.trim());
    if (email.trim()) fd.append('email', email.trim());
    fd.append('gender', gender);
    fd.append('dateOfBirth', dateOfBirth);
    if (bloodGroup) fd.append('bloodGroup', bloodGroup);
    if (foodPreference) fd.append('foodPreference', foodPreference);
    if (identificationMark.trim()) fd.append('identificationMark', identificationMark.trim());
    fd.append('bedId', selectedBed);
    fd.append('occupationType', occupationType);
    if (occupation.trim()) fd.append('occupation', occupation.trim());
    if (company.trim()) fd.append('company', company.trim());
    if (college.trim()) fd.append('college', college.trim());
    if (idProofType) fd.append('idProofType', idProofType);
    if (idProofNumber.trim()) fd.append('idProofNumber', idProofNumber.trim());
    if (emergencyName.trim()) fd.append('emergencyContact[name]', emergencyName.trim());
    if (emergencyPhone.trim()) fd.append('emergencyContact[phone]', emergencyPhone.trim());
    if (emergencyRelation.trim()) fd.append('emergencyContact[relation]', emergencyRelation.trim());
    fd.append('hasVehicle', String(hasVehicle));
    if (hasVehicle) {
      fd.append('vehicle[type]', vehicleType);
      fd.append('vehicle[number]', vehicleNumber.trim());
      if (vehicleModel.trim()) fd.append('vehicle[model]', vehicleModel.trim());
    }
    if (depositAmount) fd.append('depositAmount', depositAmount);
    if (advanceRent) fd.append('advanceRent', advanceRent);
    fd.append('checkInDate', checkInDate);
    if (notes.trim()) fd.append('notes', notes.trim());
    if (profileImage) {
      const ext = profileImage.split('.').pop();
      fd.append('profileImage', { uri: profileImage, name: `profile.${ext}`, type: `image/${ext}` });
    }
    idProofImages.forEach((uri, i) => {
      const ext = uri.split('.').pop();
      fd.append('idProofDocuments', { uri, name: `id_${i}.${ext}`, type: `image/${ext}` });
    });
    createMutation.mutate(fd);
  };

  const renderChipList = (items, selectedId, onSelect, labelKey = 'name') => (
    <ScrollView horizontal showsHorizontalScrollIndicator={false}>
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
            <Text
              style={[
                styles.chipText,
                { color: colors.textSecondary },
                active && { color: '#090D16', fontWeight: '700' },
              ]}
            >
              {item[labelKey]}
            </Text>
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={{ padding: 16, paddingBottom: 44 }}
      showsVerticalScrollIndicator={false}
    >
      {/* Profile Photo */}
      <TouchableOpacity style={styles.photoSection} onPress={pickProfileImage}>
        {profileImage ? (
          <Image source={{ uri: profileImage }} style={[styles.photoCircle, { borderColor: colors.primary }]} />
        ) : (
          <View style={[styles.photoCircle, { borderColor: colors.primary, backgroundColor: colors.surface }]}>
            <Ionicons name="camera-outline" size={28} color={colors.primary} />
          </View>
        )}
        <Text style={[styles.photoLabel, { color: colors.primary }]}>Add Photo</Text>
      </TouchableOpacity>

      {/* Personal Information */}
      <SectionHeader title="Personal Information" icon="person-outline" colors={colors} />
      <View style={[styles.section, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <View style={styles.row}>
          <View style={{ flex: 1 }}>
            <FormInput label="First Name" value={firstName} onChangeText={setFirstName} required error={errors.firstName} colors={colors} />
          </View>
          <View style={{ flex: 1 }}>
            <FormInput label="Last Name" value={lastName} onChangeText={setLastName} required error={errors.lastName} colors={colors} />
          </View>
        </View>
        <FormInput
          label="Phone"
          value={phone}
          onChangeText={setPhone}
          placeholder="9876543210"
          keyboardType="phone-pad"
          required
          maxLength={10}
          error={errors.phone}
          colors={colors}
        />
        <FormInput label="Email" value={email} onChangeText={setEmail} keyboardType="email-address" error={errors.email} colors={colors} />
        <ChipPicker label="Gender" options={GENDER_OPTIONS} selected={gender} onSelect={setGender} required error={errors.gender} colors={colors} />
        <DateField label="Date of Birth" value={dateOfBirth} onChange={setDateOfBirth} required error={errors.dateOfBirth} colors={colors} maxDate={new Date()} />
        <ChipPicker label="Blood Group" options={BLOOD_GROUPS} selected={bloodGroup} onSelect={setBloodGroup} colors={colors} />
        <ChipPicker label="Food Preference" options={FOOD_OPTIONS} selected={foodPreference} onSelect={setFoodPreference} colors={colors} />
        <FormInput label="Identification Mark" value={identificationMark} onChangeText={setIdentificationMark} placeholder="e.g. Mole on left cheek" colors={colors} />
      </View>

      {/* Bed Assignment */}
      <SectionHeader title="Bed Assignment" icon="bed-outline" colors={colors} />
      <View style={[styles.section, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        {errors.bed && <Text style={[styles.errorText, { color: colors.danger, marginBottom: 8 }]}>{errors.bed}</Text>}
        <Text style={[styles.label, { color: colors.textSecondary }]}>Building *</Text>
        {renderChipList(buildings, selectedBuilding, (id) => {
          setSelectedBuilding(id);
          if (apiBuildings.length === 0) {
            const firstFloor = (LOCAL_HIERARCHY.floors[id] || [])[0]?.id || '';
            const firstRoom = (LOCAL_HIERARCHY.rooms[firstFloor] || [])[0]?.id || '';
            setSelectedFloor(firstFloor);
            setSelectedRoom(firstRoom);
            setSelectedBed('B3');
          }
        })}

        {selectedBuilding ? (
          <>
            <Text style={[styles.label, { color: colors.textSecondary, marginTop: 12 }]}>
              Floor *{floorsLoading && ' (loading...)'}
            </Text>
            {renderChipList(floors, selectedFloor, (id) => {
              setSelectedFloor(id);
              if (apiBuildings.length === 0) {
                const firstRoom = (LOCAL_HIERARCHY.rooms[id] || [])[0]?.id || '';
                setSelectedRoom(firstRoom);
                setSelectedBed('B3');
              }
            })}
          </>
        ) : null}

        {selectedFloor ? (
          <>
            <Text style={[styles.label, { color: colors.textSecondary, marginTop: 12 }]}>
              Room *{roomsLoading && ' (loading...)'}
            </Text>
            {renderChipList(rooms, selectedRoom, setSelectedRoom)}
          </>
        ) : null}

        {selectedRoom ? (
          <>
            <Text style={[styles.label, { color: colors.textSecondary, marginTop: 12 }]}>
              Bed (available) *{bedsLoading && ' (loading...)'}
            </Text>
            {renderChipList(beds, selectedBed, setSelectedBed, 'label')}
          </>
        ) : null}
      </View>

      {/* Occupation */}
      <SectionHeader title="Occupation" icon="briefcase-outline" colors={colors} />
      <View style={[styles.section, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <ChipPicker label="Type" options={OCCUPATION_TYPES} selected={occupationType} onSelect={setOccupationType} required error={errors.occupationType} colors={colors} />
        {occupationType === 'WORKING' && <FormInput label="Company" value={company} onChangeText={setCompany} required error={errors.company} colors={colors} />}
        {occupationType === 'WORKING' && <FormInput label="Designation" value={occupation} onChangeText={setOccupation} colors={colors} />}
        {occupationType === 'STUDENT' && <FormInput label="College / University" value={college} onChangeText={setCollege} required error={errors.college} colors={colors} />}
        {occupationType === 'STUDENT' && <FormInput label="Course" value={occupation} onChangeText={setOccupation} colors={colors} />}
        {occupationType === 'OTHER' && <FormInput label="Description" value={occupation} onChangeText={setOccupation} colors={colors} />}
      </View>

      {/* ID Proof */}
      <SectionHeader title="ID Proof" icon="card-outline" colors={colors} />
      <View style={[styles.section, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <ChipPicker label="Type" options={ID_PROOF_TYPES} selected={idProofType} onSelect={setIdProofType} colors={colors} />
        <FormInput label="Number" value={idProofNumber} onChangeText={setIdProofNumber} colors={colors} />
        <TouchableOpacity style={[styles.uploadBtn, { borderColor: colors.primary }]} onPress={pickIdProof}>
          <Ionicons name="cloud-upload-outline" size={18} color={colors.primary} />
          <Text style={[styles.uploadText, { color: colors.primary }]}>Upload ID Proof Images</Text>
        </TouchableOpacity>
        {idProofImages.length > 0 && (
          <Text style={{ fontSize: 11, marginTop: 6, color: colors.textSecondary }}>
            {idProofImages.length} file(s) selected
          </Text>
        )}
      </View>

      {/* Emergency Contact */}
      <SectionHeader title="Emergency Contact" icon="call-outline" colors={colors} />
      <View style={[styles.section, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <FormInput label="Name" value={emergencyName} onChangeText={setEmergencyName} colors={colors} />
        <FormInput label="Phone" value={emergencyPhone} onChangeText={setEmergencyPhone} keyboardType="phone-pad" maxLength={10} error={errors.emergencyPhone} colors={colors} />
        <FormInput label="Relation" value={emergencyRelation} onChangeText={setEmergencyRelation} placeholder="Father, Mother, Spouse" colors={colors} />
      </View>

      {/* Vehicle */}
      <SectionHeader title="Vehicle" icon="car-outline" colors={colors} />
      <View style={[styles.section, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <View style={styles.toggleRow}>
          <Text style={[styles.label, { color: colors.textSecondary }]}>Has vehicle?</Text>
          <TouchableOpacity
            style={[
              styles.toggleBtn,
              { backgroundColor: colors.surfaceElevated, borderColor: colors.border },
              hasVehicle && { backgroundColor: colors.primary, borderColor: colors.primary },
            ]}
            onPress={() => setHasVehicle(!hasVehicle)}
          >
            <Text style={[styles.toggleText, { color: colors.textSecondary }, hasVehicle && { color: '#090D16', fontWeight: '800' }]}>
              {hasVehicle ? 'YES' : 'NO'}
            </Text>
          </TouchableOpacity>
        </View>
        {hasVehicle && (
          <>
            <ChipPicker label="Type" options={VEHICLE_TYPES} selected={vehicleType} onSelect={setVehicleType} required error={errors.vehicleType} colors={colors} />
            <FormInput label="Vehicle Number" value={vehicleNumber} onChangeText={setVehicleNumber} required placeholder="TN 01 AB 1234" error={errors.vehicleNumber} colors={colors} />
            <FormInput label="Model" value={vehicleModel} onChangeText={setVehicleModel} placeholder="Honda Activa" colors={colors} />
          </>
        )}
      </View>

      {/* Payment */}
      <SectionHeader title="Payment" icon="wallet-outline" colors={colors} />
      <View style={[styles.section, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <FormInput label="Deposit (₹)" value={depositAmount} onChangeText={setDepositAmount} keyboardType="numeric" colors={colors} />
        <FormInput label="Advance Rent (₹)" value={advanceRent} onChangeText={setAdvanceRent} keyboardType="numeric" colors={colors} />
        <DateField label="Check-in Date" value={checkInDate} onChange={setCheckInDate} required error={errors.checkInDate} colors={colors} />
      </View>

      {/* Notes */}
      <SectionHeader title="Notes" icon="document-text-outline" colors={colors} />
      <View style={[styles.section, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <FormInput label="Additional Notes" value={notes} onChangeText={setNotes} multiline placeholder="Any info..." colors={colors} />
      </View>

      {/* Submit */}
      <TouchableOpacity
        style={[styles.submitBtn, { backgroundColor: colors.primary }]}
        onPress={handleSubmit}
        disabled={createMutation.isPending}
      >
        {createMutation.isPending ? (
          <ActivityIndicator color="#090D16" />
        ) : (
          <>
            <Ionicons name="checkmark-circle-outline" size={18} color="#090D16" />
            <Text style={styles.submitText}>Add Resident</Text>
          </>
        )}
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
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
  input: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14 },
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
  submitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 14,
    padding: 15,
    marginTop: 18,
  },
  submitText: { color: '#090D16', fontSize: 15, fontWeight: '800' },
});