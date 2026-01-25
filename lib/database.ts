import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Crypto from 'expo-crypto';
import { supabase } from './supabase';

const KEYS = {
    PROFILE: 'petid_profile',
    PETS: 'petid_pets',
    REMINDERS: 'petid_reminders',
    ACTIVITIES: 'petid_activities',
    WEIGHTS: 'petid_weights',
    VACCINATIONS: 'petid_vaccinations',
};

export type Pet = {
    id: string; // Internal local ID or UUID from Supabase
    nombre: string;
    especie: 'Cat' | 'Dog';
    notas: string | null;
    numero_chip: string | null;
    genero: 'Male' | 'Female' | null;
    fecha_nacimiento: string | null;
    foto_url: string | null;
    owner_id?: string | null;
    share_code?: string | null;
    is_synced?: boolean;
};

export type Reminder = {
    id: string;
    title: string;
    notes?: string | null;
    category?: string | null;
    subcategory?: string | null;
    start_datetime: string;
    end_datetime?: string | null;
    pet_id: string | null;
    type: 'one-time' | 'recurring';
    status: 'pending' | 'completed' | 'cancelled';
    notify_before_minutes?: number | null;
    recurrence_interval?: number | null;
    recurrence_type?: 'hours' | 'days' | 'weeks' | 'years' | null;
    notification_id?: string | null;
    supabase_id?: string | null;
};

export type Activity = {
    id: string;
    pet_id: string;
    user_id: string;
    type: 'Appointment' | 'Flea Bath' | 'Food' | 'Grooming' | 'Medication' | 'Surgery' | 'Tick removal' | 'Treatment' | 'Vomiting' | 'Walk' | 'Deworming' | 'Other';
    date: string;
    notes: string | null;

    user_name?: string; // Cache for display
    is_synced?: boolean;
};

export type Weight = {
    id: string;
    pet_id: string;
    weight: number;
    unit: 'kg' | 'lb';

    date: string;
    is_synced?: boolean;
};

export type Vaccination = {
    id: string;
    pet_id: string;
    name: string;
    date: string;
    next_due_date: string | null;

    notes: string | null;
    is_synced?: boolean;
};

export type Profile = {
    id: string; // RevenueCat App User ID
    name: string;
    last_name?: string | null;
    phone_number?: string | null;
    contact_email?: string | null;
    street_address?: string | null;
    city?: string | null;
    state?: string | null;
    zip_code?: string | null;
    emergency_contact_name?: string | null;
    emergency_contact_phone?: string | null;
    foto_url: string | null;
    revenuecat_id: string | null;
};

// --- Helper Functions ---
const getData = async <T>(key: string): Promise<T[]> => {
    try {
        const jsonValue = await AsyncStorage.getItem(key);
        return jsonValue != null ? JSON.parse(jsonValue) : [];
    } catch (e) {
        console.error(`Error reading ${key}:`, e);
        return [];
    }
};

const storeData = async <T>(key: string, value: T[]): Promise<void> => {
    try {
        const jsonValue = JSON.stringify(value);
        await AsyncStorage.setItem(key, jsonValue);
    } catch (e) {
        console.error(`Error saving ${key}:`, e);
    }
};

// --- API ---

export const database = {
    // Profiles
    async getProfile(): Promise<Profile | null> {
        const value = await AsyncStorage.getItem(KEYS.PROFILE);
        return value != null ? JSON.parse(value) : null;
    },

    async saveProfile(profile: Profile): Promise<void> {
        await AsyncStorage.setItem(KEYS.PROFILE, JSON.stringify(profile));
        // Sync to Supabase
        try {
            await supabase.schema('petid').from('profiles').upsert({
                id: profile.id,
                name: profile.name,
                last_name: profile.last_name,
                phone_number: profile.phone_number,
                contact_email: profile.contact_email,
                emergency_contact_name: profile.emergency_contact_name,
                emergency_contact_phone: profile.emergency_contact_phone,
                foto_url: profile.foto_url,
                updated_at: new Date().toISOString()
            });
        } catch (error) {
            console.error('Error syncing profile:', error);
        }
    },

    // Pets
    async getPets(refreshFromCloud: boolean = false): Promise<Pet[]> {
        const localPets = await getData<Pet>(KEYS.PETS);
        const profile = await this.getProfile();

        if (!profile) return localPets;

        // Filter local pets to only those belonging to or shared with this user
        // Note: For now, we assume if it's in the local storage of this device, it's relevant,
        // but we filter by owner_id or caregiver status if possible.
        // A better way is to sync from Supabase.

        if (refreshFromCloud) {
            try {
                // 1. Get pets where user is owner
                const { data: ownedPets } = await supabase
                    .schema('petid')
                    .from('pets')
                    .select('*')
                    .eq('owner_id', profile.id);

                // 2. Get pets where user is caregiver
                const { data: sharedPets } = await supabase
                    .schema('petid')
                    .from('caregivers')
                    .select('pets (*)')
                    .eq('user_id', profile.id);

                const cloudPets: any[] = [...(ownedPets || [])];
                if (sharedPets) {
                    sharedPets.forEach((item: any) => {
                        if (item.pets && !cloudPets.find(p => p.id === item.pets.id)) {
                            cloudPets.push(item.pets);
                        }
                    });
                }

                if (cloudPets.length > 0) {
                    // Update local storage with cloud data
                    const mergedPets = [...localPets];
                    cloudPets.forEach(cp => {
                        const idx = mergedPets.findIndex(lp => lp.id === cp.id);
                        const transformed: Pet = {
                            id: cp.id,
                            nombre: cp.nombre,
                            especie: cp.especie,
                            notas: cp.notas,
                            numero_chip: cp.numero_chip,
                            genero: cp.genero,
                            fecha_nacimiento: cp.fecha_nacimiento,
                            foto_url: cp.foto_url,
                            owner_id: cp.owner_id,
                            share_code: cp.share_code,
                            is_synced: true
                        };
                        if (idx >= 0) {
                            mergedPets[idx] = transformed;
                        } else {
                            mergedPets.push(transformed);
                        }
                    });
                    await storeData(KEYS.PETS, mergedPets);
                    return mergedPets.filter(p => !p.owner_id || p.owner_id === profile.id || cloudPets.find(cp => cp.id === p.id));
                }
            } catch (error) {
                console.error('Error refreshing pets from cloud:', error);
            }
        }

        return localPets.filter(p => !p.owner_id || p.owner_id === profile.id || p.is_synced);
    },

    async getPetById(id: string): Promise<Pet | undefined> {
        const pets = await this.getPets();
        return pets.find((p: Pet) => p.id === id);
    },

    async savePet(pet: Omit<Pet, 'id'> & { id?: string }, skipSync: boolean = false): Promise<Pet> {
        const pets = await getData<Pet>(KEYS.PETS);
        const profile = await this.getProfile();

        const newPet = {
            ...pet,
            id: pet.id || Crypto.randomUUID(),
            owner_id: pet.owner_id || profile?.id || null,
            is_synced: false,
        } as Pet;

        const index = pets.findIndex((p) => p.id === newPet.id);
        if (index >= 0) {
            pets[index] = newPet;
        } else {
            pets.push(newPet);
        }

        await storeData(KEYS.PETS, pets);

        // Sync to Supabase
        if (!skipSync && newPet.owner_id) {
            try {
                const { data, error } = await supabase.schema('petid').from('pets').upsert({
                    id: /^[0-9a-f]{8}-[0-9a-f]{4}-[0-5][0-9a-f]{3}-[089ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(newPet.id) ? newPet.id : undefined,
                    nombre: newPet.nombre,
                    especie: newPet.especie,
                    notas: newPet.notas,
                    numero_chip: newPet.numero_chip,
                    genero: newPet.genero,
                    fecha_nacimiento: newPet.fecha_nacimiento,
                    foto_url: newPet.foto_url,
                    owner_id: newPet.owner_id,
                    updated_at: new Date().toISOString()
                }).select().single();

                if (data) {
                    // Since we used a UUID locally (v4) and Supabase uses UUIDs, they should match defined ID or we update if server assigned.
                    // If we didn't send an ID (unlikely with new logic), we update.
                    // But now we SHOULD send the ID.

                    const oldId = newPet.id;
                    // If server returned a different ID for some reason (rare if we send UUID), update it.
                    // Or if we just want to confirm sync.
                    newPet.id = data.id;
                    newPet.share_code = data.share_code;
                    newPet.is_synced = true;

                    const updatedPets = pets.map(p => p.id === oldId ? newPet : p);
                    await storeData(KEYS.PETS, updatedPets);

                    // Update reminders pointing to the old ID if it changed (shouldn't with UUID v4)
                    if (oldId !== data.id) {
                        const reminders = await getData<Reminder>(KEYS.REMINDERS);
                        const updatedReminders = reminders.map(r => r.pet_id === oldId ? { ...r, pet_id: data.id } : r);
                        await storeData(KEYS.REMINDERS, updatedReminders);
                    }
                }
            } catch (error) {
                console.error('Error syncing pet:', error);
            }
        }

        return newPet;
    },

    async deletePet(id: string): Promise<void> {
        const pets = await getData<Pet>(KEYS.PETS);
        const filteredPets = pets.filter((p) => p.id !== id);
        await storeData(KEYS.PETS, filteredPets);

        // Delete from Supabase if UUID
        if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-5][0-9a-f]{3}-[089ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) {
            try {
                await supabase.schema('petid').from('pets').delete().eq('id', id);
            } catch (error) {
                console.error('Error deleting pet from cloud:', error);
            }
        }

        // Also delete associated reminders
        const reminders = await getData<Reminder>(KEYS.REMINDERS);
        const filteredReminders = reminders.filter((r) => r.pet_id !== id);
        await storeData(KEYS.REMINDERS, filteredReminders);
    },

    // Reminders
    async getReminders(): Promise<(Reminder & { pets: { nombre: string } | null })[]> {
        const reminders = await getData<Reminder>(KEYS.REMINDERS);
        const pets = await getData<Pet>(KEYS.PETS);

        return reminders.map((r) => ({
            ...r,
            pets: r.pet_id ? { nombre: pets.find((p) => p.id === r.pet_id)?.nombre || 'Unknown' } : null,
        }));
    },

    async saveReminder(reminder: Omit<Reminder, 'id'> & { id?: string }, skipSync: boolean = false): Promise<Reminder> {
        const reminders = await getData<Reminder>(KEYS.REMINDERS);
        const newReminder = {
            ...reminder,
            ...reminder,
            id: reminder.id || Crypto.randomUUID(),
        } as Reminder;

        const index = reminders.findIndex((r) => r.id === newReminder.id);
        if (index >= 0) {
            reminders[index] = newReminder;
        } else {
            reminders.push(newReminder);
        }

        await storeData(KEYS.REMINDERS, reminders);

        // Sync to Supabase
        if (!skipSync && newReminder.pet_id && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-5][0-9a-f]{3}-[089ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(newReminder.pet_id)) {
            try {
                const { data, error } = await supabase.schema('petid').from('reminders').upsert({
                    id: newReminder.supabase_id || undefined,
                    pet_id: newReminder.pet_id,
                    title: newReminder.title,
                    notes: newReminder.notes,
                    category: newReminder.category,
                    subcategory: newReminder.subcategory,
                    type: newReminder.type,
                    status: newReminder.status,
                    start_datetime: newReminder.start_datetime,
                    end_datetime: newReminder.end_datetime,
                    notify_before_minutes: newReminder.notify_before_minutes,
                    recurrence_interval: newReminder.recurrence_interval,
                    recurrence_type: newReminder.recurrence_type,
                    local_id: newReminder.id,
                    updated_at: new Date().toISOString()
                }).select().single();

                if (data && !newReminder.supabase_id) {
                    newReminder.supabase_id = data.id;
                    const updatedReminders = reminders.map(r => r.id === newReminder.id ? newReminder : r);
                    await storeData(KEYS.REMINDERS, updatedReminders);
                }
            } catch (error) {
                console.error('Error syncing reminder:', error);
            }
        }

        return newReminder;
    },

    async deleteReminder(id: string): Promise<void> {
        const reminders = await getData<Reminder>(KEYS.REMINDERS);
        const reminder = reminders.find(r => r.id === id);
        const filteredReminders = reminders.filter((r) => r.id !== id);
        await storeData(KEYS.REMINDERS, filteredReminders);

        if (reminder?.supabase_id) {
            try {
                await supabase.schema('petid').from('reminders').delete().eq('id', reminder.supabase_id);
            } catch (error) {
                console.error('Error deleting reminder from cloud:', error);
            }
        }
    },

    // --- Collaboration & Sharing ---
    async joinPetByCode(code: string): Promise<Pet | null> {
        try {
            const profile = await this.getProfile();
            if (!profile) throw new Error('Profile not found');

            // 1. Find pet by code in Supabase
            const { data: petData, error: petError } = await supabase
                .schema('petid')
                .from('pets')
                .select('*')
                .eq('share_code', code.toUpperCase())
                .single();

            if (petError || !petData) return null;

            // 2. Add current user as caregiver in Supabase
            await supabase.schema('petid').from('caregivers').upsert({
                pet_id: petData.id,
                user_id: profile.id,
                role: 'caregiver'
            });

            // 3. Save pet locally
            const pets = await this.getPets();
            const existingIndex = pets.findIndex(p => p.id === petData.id);

            const newPet: Pet = {
                id: petData.id,
                nombre: petData.nombre,
                especie: petData.especie,
                notas: petData.notas,
                numero_chip: petData.numero_chip,
                genero: petData.genero,
                fecha_nacimiento: petData.fecha_nacimiento,
                foto_url: petData.foto_url,
                owner_id: petData.owner_id,
                share_code: petData.share_code,
                is_synced: true
            };

            if (existingIndex >= 0) {
                pets[existingIndex] = newPet;
            } else {
                pets.push(newPet);
            }
            await storeData(KEYS.PETS, pets);

            // 4. Fetch and save reminders for this pet
            const { data: remindersData } = await supabase
                .schema('petid')
                .from('reminders')
                .select('*')
                .eq('pet_id', petData.id);

            if (remindersData) {
                const localReminders = await getData<Reminder>(KEYS.REMINDERS);
                remindersData.forEach((r: any) => {
                    const exists = localReminders.find(lr => lr.supabase_id === r.id);
                    if (!exists) {
                        localReminders.push({
                            id: Math.random().toString(36).substr(2, 9),
                            supabase_id: r.id,
                            pet_id: r.pet_id,
                            title: r.title,
                            notes: r.notes,
                            category: r.category,
                            subcategory: r.subcategory,
                            type: r.type,
                            status: r.status,
                            start_datetime: r.start_datetime,
                            end_datetime: r.end_datetime,
                            notify_before_minutes: r.notify_before_minutes,
                            recurrence_interval: r.recurrence_interval,
                            recurrence_type: r.recurrence_type,
                        });
                    }
                });
                await storeData(KEYS.REMINDERS, localReminders);
            }

            // 5. Fetch and save records (newly added)
            const [activitiesSync, weightsSync, vaccinationsSync] = await Promise.all([
                supabase.schema('petid').from('activities').select('*').eq('pet_id', petData.id),
                supabase.schema('petid').from('weights').select('*').eq('pet_id', petData.id),
                supabase.schema('petid').from('vaccinations').select('*').eq('pet_id', petData.id),
            ]);

            if (activitiesSync.data) {
                const allActivities = await getData<Activity>(KEYS.ACTIVITIES);
                const filtered = allActivities.filter(a => a.pet_id !== petData.id);
                const merged = filtered.concat(activitiesSync.data.map(r => ({
                    id: r.id, pet_id: r.pet_id, user_id: r.user_id, type: r.type, date: r.date, notes: r.notes, user_name: r.user_name
                })));
                await storeData(KEYS.ACTIVITIES, merged);
            }

            if (weightsSync.data) {
                const allWeights = await getData<Weight>(KEYS.WEIGHTS);
                const filtered = allWeights.filter(w => w.pet_id !== petData.id);
                const merged = filtered.concat(weightsSync.data.map(r => ({
                    id: r.id, pet_id: r.pet_id, weight: r.weight, unit: r.unit, date: r.date
                })));
                await storeData(KEYS.WEIGHTS, merged);
            }

            if (vaccinationsSync.data) {
                const allVaccines = await getData<Vaccination>(KEYS.VACCINATIONS);
                const filtered = allVaccines.filter(v => v.pet_id !== petData.id);
                const merged = filtered.concat(vaccinationsSync.data.map(r => ({
                    id: r.id, pet_id: r.pet_id, name: r.name, date: r.date, next_due_date: r.next_due_date, notes: r.notes
                })));
                await storeData(KEYS.VACCINATIONS, merged);
            }

            return newPet;
        } catch (error) {
            console.error('Error joining pet:', error);
            return null;
        }
    },

    // --- New Record Types ---

    // Activities
    async getActivities(petId: string, refreshFromCloud: boolean = true): Promise<Activity[]> {
        let all = await getData<Activity>(KEYS.ACTIVITIES);

        if (refreshFromCloud) {
            try {
                const { data } = await supabase.schema('petid').from('activities').select('*').eq('pet_id', petId);
                if (data) {
                    const cloudRecords = data.map(r => ({
                        id: r.id,
                        pet_id: r.pet_id,
                        user_id: r.user_id,
                        type: r.type,
                        date: r.date,
                        notes: r.notes,
                        user_name: r.user_name,
                        is_synced: true
                    } as Activity));

                    // Merge logic:
                    // 1. Keep records for OTHER pets intact.
                    // 2. For THIS pet, keep only records that look like local (non-UUID) IDs which haven't been synced yet.
                    // 3. Add all cloud records.

                    const otherPetsData = all.filter(a => a.pet_id !== petId);

                    // Keep records that are explicitly marked as NOT synced or don't have is_synced property (legacy/offline created)
                    // But with UUIDs we must rely on is_synced flag.
                    const localUnsyncedData = all.filter(a =>
                        a.pet_id === petId && a.is_synced === false
                    );

                    all = [...otherPetsData, ...cloudRecords, ...localUnsyncedData];
                    await storeData(KEYS.ACTIVITIES, all);
                }
            } catch (e) { console.error('Error fetching activities:', e); }
        }

        return all.filter(a => a.pet_id === petId).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    },

    async saveActivity(activity: Omit<Activity, 'id'>): Promise<Activity> {
        const all = await getData<Activity>(KEYS.ACTIVITIES);

        // Push to Supabase first to get real ID if possible, or just generate local
        try {
            const newId = Crypto.randomUUID(); // Generate UUID upfront
            const { data } = await supabase.schema('petid').from('activities').insert({
                id: newId, // Use the generated UUID
                pet_id: activity.pet_id,
                user_id: activity.user_id,
                type: activity.type,
                date: activity.date,
                notes: activity.notes,
                user_name: activity.user_name
            }).select().single();

            if (data) {
                const newRecord = { ...activity, id: data.id, is_synced: true } as Activity;
                all.push(newRecord);
                await storeData(KEYS.ACTIVITIES, all);
                return newRecord;
            }
        } catch (e) { console.error('Error syncing activity:', e); }

        // Fallback to local if offline
        const newRecord = {
            ...activity,
            id: Crypto.randomUUID(),
            is_synced: false,
        } as Activity;
        all.push(newRecord);
        await storeData(KEYS.ACTIVITIES, all);
        return newRecord;
    },

    // Weights
    async getWeights(petId: string, refreshFromCloud: boolean = true): Promise<Weight[]> {
        let all = await getData<Weight>(KEYS.WEIGHTS);

        if (refreshFromCloud) {
            try {
                const { data } = await supabase.schema('petid').from('weights').select('*').eq('pet_id', petId);
                if (data) {
                    const cloudRecords = data.map(r => ({
                        id: r.id,
                        pet_id: r.pet_id,
                        weight: r.weight,
                        unit: r.unit,
                        date: r.date,
                        is_synced: true
                    } as Weight));
                    const otherPetsData = all.filter(w => w.pet_id !== petId);
                    const localUnsyncedData = all.filter(w =>
                        w.pet_id === petId && w.is_synced === false
                    );

                    all = [...otherPetsData, ...cloudRecords, ...localUnsyncedData];
                    await storeData(KEYS.WEIGHTS, all);
                }
            } catch (e) { console.error('Error fetching weights:', e); }
        }

        return all.filter(w => w.pet_id === petId).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    },

    async saveWeight(weight: Omit<Weight, 'id'>): Promise<Weight> {
        const all = await getData<Weight>(KEYS.WEIGHTS);

        try {
            const newId = Crypto.randomUUID(); // Generate UUID upfront
            const { data } = await supabase.schema('petid').from('weights').insert({
                id: newId, // Use the generated UUID
                pet_id: weight.pet_id,
                weight: weight.weight,
                unit: weight.unit,
                date: weight.date
            }).select().single();

            if (data) {
                const newRecord = { ...weight, id: data.id, is_synced: true } as Weight;
                all.push(newRecord);
                await storeData(KEYS.WEIGHTS, all);
                return newRecord;
            }
        } catch (e) { console.error('Error syncing weight:', e); }

        const newRecord = {
            ...weight,
            id: Crypto.randomUUID(),
            is_synced: false,
        } as Weight;
        all.push(newRecord);
        await storeData(KEYS.WEIGHTS, all);
        return newRecord;
    },

    // Vaccinations
    async getVaccinations(petId: string, refreshFromCloud: boolean = true): Promise<Vaccination[]> {
        let all = await getData<Vaccination>(KEYS.VACCINATIONS);

        if (refreshFromCloud) {
            try {
                const { data } = await supabase.schema('petid').from('vaccinations').select('*').eq('pet_id', petId);
                if (data) {
                    const cloudRecords = data.map(r => ({
                        id: r.id,
                        pet_id: r.pet_id,
                        name: r.name,
                        date: r.date,
                        next_due_date: r.next_due_date,
                        notes: r.notes,
                        is_synced: true
                    } as Vaccination));
                    const otherPetsData = all.filter(v => v.pet_id !== petId);
                    const localUnsyncedData = all.filter(v =>
                        v.pet_id === petId && v.is_synced === false
                    );

                    all = [...otherPetsData, ...cloudRecords, ...localUnsyncedData];
                    await storeData(KEYS.VACCINATIONS, all);
                }
            } catch (e) { console.error('Error fetching vaccinations:', e); }
        }

        return all.filter(v => v.pet_id === petId).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    },

    async saveVaccination(vacc: Omit<Vaccination, 'id'>): Promise<Vaccination> {
        const all = await getData<Vaccination>(KEYS.VACCINATIONS);

        try {
            const { data } = await supabase.schema('petid').from('vaccinations').insert({
                pet_id: vacc.pet_id,
                name: vacc.name,
                date: vacc.date,
                next_due_date: vacc.next_due_date,
                notes: vacc.notes
            }).select().single();

            if (data) {
                const newRecord = { ...vacc, id: data.id, is_synced: true } as Vaccination;
                all.push(newRecord);
                await storeData(KEYS.VACCINATIONS, all);
                return newRecord;
            }
        } catch (e) { console.error('Error syncing vaccination:', e); }

        const newRecord = {
            ...vacc,
            id: Crypto.randomUUID(),
            is_synced: false,
        } as Vaccination;
        all.push(newRecord);
        await storeData(KEYS.VACCINATIONS, all);
        return newRecord;
    },

    // Caregivers
    async getCaregivers(petId: string): Promise<any[]> {
        try {
            const { data } = await supabase
                .schema('petid')
                .from('caregivers')
                .select('role, profiles (name, last_name, foto_url)')
                .eq('pet_id', petId);
            return data || [];
        } catch (e) {
            console.error('Error getting caregivers:', e);
            return [];
        }
    },
    async deleteAllData(): Promise<void> {
        try {
            const profile = await this.getProfile();
            if (profile) {
                // Delete cloud data
                // We attempt to clean up related data first
                const pets = await this.getPets();
                for (const pet of pets) {
                    if (pet.owner_id === profile.id) {
                        // Delete related records
                        await supabase.schema('petid').from('reminders').delete().eq('pet_id', pet.id);
                        await supabase.schema('petid').from('activities').delete().eq('pet_id', pet.id);
                        await supabase.schema('petid').from('weights').delete().eq('pet_id', pet.id);
                        await supabase.schema('petid').from('vaccinations').delete().eq('pet_id', pet.id);

                        // Delete pet
                        await supabase.schema('petid').from('pets').delete().eq('id', pet.id);
                    }
                }

                // Delete Profile
                await supabase.schema('petid').from('profiles').delete().eq('id', profile.id);
            }

            // Delete Local Data
            await AsyncStorage.multiRemove([
                KEYS.PROFILE,
                KEYS.PETS,
                KEYS.REMINDERS,
                KEYS.ACTIVITIES,
                KEYS.WEIGHTS,
                KEYS.VACCINATIONS
            ]);

        } catch (e) {
            console.error("Error deleting account:", e);
            // Fallback: clear these keys anyway
            await AsyncStorage.multiRemove([
                KEYS.PROFILE,
                KEYS.PETS,
                KEYS.REMINDERS,
                KEYS.ACTIVITIES,
                KEYS.WEIGHTS,
                KEYS.VACCINATIONS
            ]);
        }
    }
};

