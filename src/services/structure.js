// Buildings, floors, rooms and beds: request bodies shaped to the backend validators, plus
// safe deletes. The backend's delete endpoints only soft-delete the record itself, so deleting
// a parent here first removes its children (beds → rooms → floors) to keep bed counts and
// occupancy correct, and refuses when anyone still lives in the affected beds.
import api from './api';

const trimOrUndefined = (v) => {
  const t = String(v ?? '').trim();
  return t ? t : undefined;
};
const toAmenities = (text) =>
  String(text || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

// ---------- Buildings ----------

// createBuildingSchema: buildingTypeId, name (2-100), code (2-20), address (min 5), city, state,
// pincode (6 digits or empty), amenities[].
export function buildingBody(form) {
  const body = {
    buildingTypeId: form.buildingTypeId,
    name: form.name.trim(),
    code: form.code.trim().toUpperCase(),
    address: form.address.trim(),
    amenities: toAmenities(form.amenities),
  };
  const city = trimOrUndefined(form.city);
  const state = trimOrUndefined(form.state);
  const pincode = trimOrUndefined(form.pincode);
  if (city) body.city = city;
  if (state) body.state = state;
  if (pincode) body.pincode = pincode;
  return body;
}

// PUT /buildings/:id writes the body straight to the database: send only building columns,
// and clear optional text with null.
export function buildingUpdateBody(form) {
  const b = buildingBody(form);
  return { ...b, city: b.city ?? null, state: b.state ?? null, pincode: b.pincode ?? null };
}

export function validateBuilding(form) {
  const e = {};
  if (!form.buildingTypeId) e.buildingTypeId = 'Select a building type';
  if (form.name.trim().length < 2) e.name = 'Name must be at least 2 characters';
  else if (form.name.trim().length > 100) e.name = 'Name must be at most 100 characters';
  const code = form.code.trim();
  if (code.length < 2 || code.length > 20) e.code = 'Code must be 2 to 20 characters';
  else if (!/^[A-Za-z0-9_-]+$/.test(code)) e.code = 'Use letters, numbers, - or _ only';
  if (form.address.trim().length < 5) e.address = 'Address must be at least 5 characters';
  if (form.pincode.trim() && !/^\d{6}$/.test(form.pincode.trim())) e.pincode = 'Pincode must be 6 digits';
  return e;
}

// ---------- Floors ----------

export function validateFloor(form) {
  const e = {};
  if (!form.name.trim()) e.name = 'Floor name is required';
  if (!/^\d+$/.test(String(form.number).trim())) e.number = 'Floor number must be 0 or more';
  return e;
}
export const floorBody = (form, buildingId) => ({
  ...(buildingId ? { buildingId } : {}),
  name: form.name.trim(),
  number: parseInt(String(form.number).trim(), 10),
});

// ---------- Rooms ----------

export function validateRoom(form) {
  const e = {};
  if (!form.name.trim()) e.name = 'Room name is required';
  if (!form.number.trim()) e.number = 'Room number is required';
  if (!/^\d+$/.test(String(form.capacity).trim()) || parseInt(form.capacity, 10) < 1) e.capacity = 'Capacity must be at least 1';
  else if (parseInt(form.capacity, 10) > 20) e.capacity = 'Capacity can be at most 20';
  if (String(form.rentAmount).trim() && !(Number(form.rentAmount) >= 0)) e.rentAmount = 'Enter a valid amount';
  return e;
}
export function roomBody(form, floorId) {
  const body = {
    ...(floorId ? { floorId } : {}),
    name: form.name.trim(),
    number: form.number.trim().toUpperCase(),
    capacity: parseInt(form.capacity, 10),
    rentAmount: String(form.rentAmount).trim() ? Number(form.rentAmount) : 0,
    amenities: toAmenities(form.amenities),
  };
  const type = trimOrUndefined(form.type);
  if (type) body.type = type;
  else if (!floorId) body.type = null; // update: clear the type
  return body;
}

// ---------- Beds ----------

// Status a bed can be set to by hand. OCCUPIED is set only by assigning a resident.
export const MANUAL_BED_STATUSES = ['AVAILABLE', 'MAINTENANCE', 'RESERVED'];

export function validateBed(form) {
  const e = {};
  if (!form.label.trim()) e.label = 'Bed label is required';
  if (String(form.rentAmount).trim() && !(Number(form.rentAmount) >= 0)) e.rentAmount = 'Enter a valid amount';
  return e;
}
export function bedBody(form, roomId) {
  const body = {
    ...(roomId ? { roomId } : {}),
    label: form.label.trim().toUpperCase(),
    rentAmount: String(form.rentAmount).trim() ? Number(form.rentAmount) : 0,
  };
  if (!roomId && form.status) body.status = form.status; // update only
  return body;
}

// ---------- Requests ----------

export const createBuilding = async (body) => (await api.post('/tenant/buildings', body)).data.data;
export const updateBuilding = async (id, body) => (await api.put(`/tenant/buildings/${id}`, body)).data.data;
export const createFloor = async (body) => (await api.post('/tenant/floors', body)).data.data;
export const updateFloor = async (id, body) => (await api.put(`/tenant/floors/${id}`, body)).data.data;
export const createRoom = async (body) => (await api.post('/tenant/rooms', body)).data.data;
export const updateRoom = async (id, body) => (await api.put(`/tenant/rooms/${id}`, body)).data.data;
export const createBed = async (body) => (await api.post('/tenant/beds', body)).data.data;
export const updateBed = async (id, body) => (await api.put(`/tenant/beds/${id}`, body)).data.data;

// Creates beds B1..Bn for a new room, using the room's rent for each bed.
export async function createBedsForRoom(room, count) {
  const failed = [];
  for (let i = 1; i <= count; i += 1) {
    try {
      await createBed({ roomId: room.id, label: `B${i}`, rentAmount: Number(room.rentAmount) || 0 });
    } catch (_) {
      failed.push(`B${i}`);
    }
  }
  return failed;
}

// ---------- Safe deletes ----------

const isOccupied = (bed) => bed.status === 'OCCUPIED' || (bed.residents && bed.residents.length > 0);

const deleteBed = (id) => api.delete(`/tenant/beds/${id}`);
const deleteRoomOnly = (id) => api.delete(`/tenant/rooms/${id}`);
const deleteFloorOnly = (id) => api.delete(`/tenant/floors/${id}`);
const deleteBuildingOnly = (id) => api.delete(`/tenant/buildings/${id}`);

async function deleteRoomTree(room) {
  for (const bed of room.beds || []) await deleteBed(bed.id);
  await deleteRoomOnly(room.id);
}

// Plans are computed from fresh data so the confirmation shows exactly what will be removed.
export async function planRoomDelete(roomId) {
  const room = (await api.get(`/tenant/rooms/${roomId}`)).data.data;
  const beds = room.beds || [];
  return { room, beds: beds.length, occupied: beds.filter(isOccupied).length };
}
export async function deleteRoom(roomId) {
  const { room, occupied } = await planRoomDelete(roomId);
  if (occupied) throw new Error(`${occupied} bed(s) in this room are occupied. Check out those residents first.`);
  await deleteRoomTree(room);
}

export async function planFloorDelete(floorId) {
  const floor = (await api.get(`/tenant/floors/${floorId}`)).data.data;
  const rooms = floor.rooms || [];
  const beds = rooms.flatMap((r) => r.beds || []);
  return { floor, rooms: rooms.length, beds: beds.length, occupied: beds.filter(isOccupied).length };
}
export async function deleteFloor(floorId) {
  const { floor, occupied } = await planFloorDelete(floorId);
  if (occupied) throw new Error(`${occupied} bed(s) on this floor are occupied. Check out those residents first.`);
  for (const room of floor.rooms || []) await deleteRoomTree(room);
  await deleteFloorOnly(floor.id);
}

// The bed map is the one call that returns a building's whole floor → room → bed tree.
export async function planBuildingDelete(buildingId) {
  const floors = (await api.get(`/tenant/bed-map/${buildingId}`)).data.data || [];
  const rooms = floors.flatMap((f) => f.rooms || []);
  const beds = rooms.flatMap((r) => r.beds || []);
  return {
    tree: floors,
    floors: floors.length,
    rooms: rooms.length,
    beds: beds.length,
    occupied: beds.filter((b) => b.status === 'OCCUPIED' || b.resident).length,
  };
}
export async function deleteBuilding(buildingId) {
  const { tree, occupied } = await planBuildingDelete(buildingId);
  if (occupied) throw new Error(`${occupied} bed(s) in this building are occupied. Check out those residents first.`);
  for (const floor of tree) {
    for (const room of floor.rooms || []) await deleteRoomTree(room);
    await deleteFloorOnly(floor.id);
  }
  await deleteBuildingOnly(buildingId);
}

export async function deleteSingleBed(bed) {
  if (isOccupied(bed)) throw new Error('This bed is occupied. Check out the resident first.');
  await deleteBed(bed.id);
}

// Every query that shows structure or occupancy.
export const STRUCTURE_QUERY_KEYS = [
  'buildings-list',
  'building-stats',
  'bed-map',
  'floor-detail',
  'room-detail',
  'floors',
  'rooms',
  'beds',
  'tenant-dashboard',
];
export const refreshStructure = (queryClient) =>
  STRUCTURE_QUERY_KEYS.forEach((key) => queryClient.invalidateQueries({ queryKey: [key] }));
