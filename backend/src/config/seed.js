require('dotenv').config({ path: require('path').resolve(__dirname, '../../.env') });
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const User = require('../models/User');
const FarmerProfile = require('../models/FarmerProfile');
const Crop = require('../models/Crop');
const CropRegistration = require('../models/CropRegistration');
const ProcurementCentre = require('../models/ProcurementCentre');
const TimeSlot = require('../models/TimeSlot');
const Booking = require('../models/Booking');
const ProcurementRecord = require('../models/ProcurementRecord');
const PaymentRecord = require('../models/PaymentRecord');
const Notification = require('../models/Notification');
const AuditLog = require('../models/AuditLog');

const populateDemoData = async ({ clearExisting = true } = {}) => {
  if (clearExisting) {
    // Clear existing collections
    await Promise.all([
      User.deleteMany({}),
      FarmerProfile.deleteMany({}),
      Crop.deleteMany({}),
      CropRegistration.deleteMany({}),
      ProcurementCentre.deleteMany({}),
      TimeSlot.deleteMany({}),
      Booking.deleteMany({}),
      ProcurementRecord.deleteMany({}),
      PaymentRecord.deleteMany({}),
      Notification.deleteMany({}),
      AuditLog.deleteMany({})
    ]);
    console.log('[Seed] Cleared existing demo data.');
  }

  const salt = await bcrypt.genSalt(10);
  const demoPasswordHash = await bcrypt.hash('password123', salt);

    // 1. Create Crops
    const wheat = await Crop.create({
      name: 'Wheat (Rabi)',
      nameHindi: 'गेहूं (रबी)',
      namePunjabi: 'ਕਣਕ (ਹਾੜ੍ਹੀ)',
      season: 'RABI',
      mspPerQuintal: 2275,
      maxMoisturePercentage: 12.0,
      maxForeignMatterPercentage: 0.75,
      isActive: true
    });

    const paddy = await Crop.create({
      name: 'Paddy (Common - Kharif)',
      nameHindi: 'धान (सामान्य - खरीफ)',
      namePunjabi: 'ਝੋਨਾ (ਕਾਮਨ - ਸਾਉਣੀ)',
      season: 'KHARIF',
      mspPerQuintal: 2320,
      maxMoisturePercentage: 17.0,
      maxForeignMatterPercentage: 1.0,
      isActive: true
    });

    const mustard = await Crop.create({
      name: 'Mustard (Rabi)',
      nameHindi: 'सरसों (रबी)',
      namePunjabi: 'ਸਰ੍ਹੋਂ (ਹਾੜ੍ਹੀ)',
      season: 'RABI',
      mspPerQuintal: 5650,
      maxMoisturePercentage: 8.0,
      maxForeignMatterPercentage: 1.5,
      isActive: true
    });

    console.log('[Seed] Crops initialized: Wheat, Paddy, Mustard.');

    // 2. Create Procurement Centres
    const khannaCentre = await ProcurementCentre.create({
      name: 'Khanna Central Grain Mandi',
      code: 'MANDI-KHN-01',
      district: 'Ludhiana',
      state: 'Punjab',
      address: 'Grand Trunk Road, Khanna, District Ludhiana, Punjab 141401',
      coordinates: { lat: 30.7073, lng: 76.2166 },
      supportedCropIds: [wheat._id, paddy._id, mustard._id],
      openingHours: '08:00 AM - 06:00 PM',
      dailyCapacityQuintals: 3500,
      activeWeighbridges: 3,
      contactPhone: '+91-1628-220419',
      officerInCharge: 'Sh. Gurpreet Singh (Senior Mandi Inspector)'
    });

    const rajpuraCentre = await ProcurementCentre.create({
      name: 'Rajpura APMC Procurement Yard',
      code: 'MANDI-RJP-02',
      district: 'Patiala',
      state: 'Punjab',
      address: 'Near Old Bus Stand, Rajpura, District Patiala, Punjab 140401',
      coordinates: { lat: 30.4839, lng: 76.5939 },
      supportedCropIds: [wheat._id, paddy._id],
      openingHours: '08:30 AM - 05:30 PM',
      dailyCapacityQuintals: 2200,
      activeWeighbridges: 2,
      contactPhone: '+91-1762-242105',
      officerInCharge: 'Smt. Amandeep Kaur (Procurement Officer)'
    });

    const jagraonCentre = await ProcurementCentre.create({
      name: 'Jagraon Grain Procurement Sub-Yard',
      code: 'MANDI-JGN-03',
      facilityType: 'MANDI',
      district: 'Ludhiana',
      state: 'Punjab',
      address: 'Moga Road, Jagraon, District Ludhiana, Punjab 142026',
      coordinates: { lat: 30.7852, lng: 75.4744 },
      supportedCropIds: [wheat._id, mustard._id],
      openingHours: '08:00 AM - 06:00 PM',
      dailyCapacityQuintals: 1800,
      activeWeighbridges: 2,
      contactPhone: '+91-1624-222380',
      officerInCharge: 'Sh. Rajesh Kumar (Assistant Food Controller)'
    });

    // Demo Cool Storage Facilities for Map & Farmer Navigation
    const khannaCoolStorage = await ProcurementCentre.create({
      name: 'Khanna Agro Cool Storage (Demo)',
      code: 'COOL-KHN-01',
      facilityType: 'COOL_STORAGE',
      district: 'Ludhiana',
      state: 'Punjab',
      address: 'NH-44 Service Lane, Opp. Grain Market Gate 2, Khanna, Ludhiana, Punjab 141401',
      coordinates: { lat: 30.7138, lng: 76.2285 },
      supportedCropIds: [wheat._id, paddy._id, mustard._id],
      openingHours: '24 Hours (Cold Chain Access)',
      dailyCapacityQuintals: 5000,
      activeWeighbridges: 2,
      storageTemperatureRange: '2°C to 4°C (Controlled Atmosphere)',
      contactPhone: '+91-1628-224810',
      officerInCharge: 'Er. Harpreet Singh (Cold Chain Manager)'
    });

    const ludhianaCoolStorage = await ProcurementCentre.create({
      name: 'Ludhiana Kisan Cold Storage Hub (Demo)',
      code: 'COOL-LUD-02',
      facilityType: 'COOL_STORAGE',
      district: 'Ludhiana',
      state: 'Punjab',
      address: 'Gill Road Agro Logistics Park, Ludhiana, Punjab 141003',
      coordinates: { lat: 30.8746, lng: 75.8573 },
      supportedCropIds: [wheat._id, mustard._id],
      openingHours: '06:00 AM - 10:00 PM',
      dailyCapacityQuintals: 4200,
      activeWeighbridges: 1,
      storageTemperatureRange: '0°C to 4°C (Multi-Chamber Cold Storage)',
      contactPhone: '+91-161-2491102',
      officerInCharge: 'Smt. Navjot Kaur (Cold Storage Supervisor)'
    });

    console.log('[Seed] Procurement Centres & Demo Cool Storages initialized: Khanna, Rajpura, Jagraon, Cool Storages.');

    // 3. Create Users
    // Admin
    const adminUser = await User.create({
      name: 'Dr. Manmohan Singh (Joint Director Agriculture)',
      phone: '9999900000',
      email: 'admin.agri@punjab.gov.in',
      password: demoPasswordHash,
      role: 'ADMIN',
      preferredLanguage: 'en',
      isActive: true
    });

    // Officer
    const officerUser = await User.create({
      name: 'Sh. Gurpreet Singh (Procurement Officer)',
      phone: '9876500001',
      email: 'officer.khanna@punjab.gov.in',
      password: demoPasswordHash,
      role: 'OFFICER',
      preferredLanguage: 'pa',
      assignedCentreId: khannaCentre._id,
      isActive: true
    });

    // Farmer 1
    const farmer1 = await User.create({
      name: 'Sardar Harjit Singh',
      phone: '9876543210',
      email: 'harjit.farmer@example.com',
      password: demoPasswordHash,
      role: 'FARMER',
      preferredLanguage: 'pa',
      isActive: true
    });

    await FarmerProfile.create({
      userId: farmer1._id,
      aadhaarRef: 'XXXX-XXXX-9142',
      farmerIdRef: 'PB-LUD-2026-0814',
      village: 'Raikot Khurd',
      block: 'Raikot',
      district: 'Ludhiana',
      state: 'Punjab',
      landHoldingAcres: 8.5,
      bankAccountRef: 'A/C Ending in 6214 (Verified)',
      bankName: 'State Bank of India',
      ifsc: 'SBIN0001245',
      verificationStatus: 'VERIFIED'
    });

    // Farmer 2
    const farmer2 = await User.create({
      name: 'Smt. Balwinder Kaur',
      phone: '9812345678',
      email: 'balwinder.kaur@example.com',
      password: demoPasswordHash,
      role: 'FARMER',
      preferredLanguage: 'hi',
      isActive: true
    });

    await FarmerProfile.create({
      userId: farmer2._id,
      aadhaarRef: 'XXXX-XXXX-3829',
      farmerIdRef: 'PB-LUD-2026-1192',
      village: 'Samrala Kalan',
      block: 'Samrala',
      district: 'Ludhiana',
      state: 'Punjab',
      landHoldingAcres: 5.0,
      bankAccountRef: 'A/C Ending in 9931 (Verified)',
      bankName: 'Punjab National Bank',
      ifsc: 'PUNB0024900',
      verificationStatus: 'VERIFIED'
    });

    console.log('[Seed] Users created: Admin, Officer, Farmers (Harjit Singh & Balwinder Kaur).');

    // 4. Crop Registrations
    const regWheatHarjit = await CropRegistration.create({
      farmerId: farmer1._id,
      cropId: wheat._id,
      season: 'RABI',
      year: 2026,
      areaAcres: 6.0,
      expectedQuantityQuintals: 120,
      khasraNumber: 'KH-89/12//4',
      status: 'VERIFIED'
    });

    const regMustardHarjit = await CropRegistration.create({
      farmerId: farmer1._id,
      cropId: mustard._id,
      season: 'RABI',
      year: 2026,
      areaAcres: 2.5,
      expectedQuantityQuintals: 35,
      khasraNumber: 'KH-89/12//5',
      status: 'VERIFIED'
    });

    const regWheatBalwinder = await CropRegistration.create({
      farmerId: farmer2._id,
      cropId: wheat._id,
      season: 'RABI',
      year: 2026,
      areaAcres: 5.0,
      expectedQuantityQuintals: 95,
      khasraNumber: 'KH-42/08//1',
      status: 'VERIFIED'
    });

    console.log('[Seed] Crop Registrations seeded.');

    // 5. Generate Time Slots for today and next 4 days
    const slotTimes = [
      { start: '08:30 AM', end: '10:30 AM' },
      { start: '10:30 AM', end: '12:30 PM' },
      { start: '01:00 PM', end: '03:00 PM' },
      { start: '03:00 PM', end: '05:00 PM' }
    ];

    const allSlots = [];
    for (let dayOffset = 0; dayOffset <= 4; dayOffset++) {
      const d = new Date();
      d.setDate(d.getDate() + dayOffset);
      d.setHours(0, 0, 0, 0);

      for (const t of slotTimes) {
        // Khanna slots
        const s1 = await TimeSlot.create({
          centreId: khannaCentre._id,
          cropId: wheat._id,
          date: d,
          startTime: t.start,
          endTime: t.end,
          startAt: new Date(d.getTime() + (dayOffset === 0 ? 10 * 3600000 : 0)),
          endAt: new Date(d.getTime() + (dayOffset === 0 ? 12 * 3600000 : 0)),
          capacity: 12,
          bookedCount: dayOffset === 0 ? 2 : (dayOffset === 1 ? 4 : 0),
          status: 'OPEN'
        });
        allSlots.push(s1);

        // Rajpura slots
        const s2 = await TimeSlot.create({
          centreId: rajpuraCentre._id,
          cropId: wheat._id,
          date: d,
          startTime: t.start,
          endTime: t.end,
          startAt: d,
          endAt: d,
          capacity: 10,
          bookedCount: dayOffset === 0 ? 1 : 0,
          status: 'OPEN'
        });
        allSlots.push(s2);

        // Jagraon slots
        const s3 = await TimeSlot.create({
          centreId: jagraonCentre._id,
          cropId: mustard._id,
          date: d,
          startTime: t.start,
          endTime: t.end,
          startAt: d,
          endAt: d,
          capacity: 8,
          bookedCount: 0,
          status: 'OPEN'
        });
        allSlots.push(s3);
      }
    }

    console.log(`[Seed] Generated ${allSlots.length} time slots across 5 days.`);

    // 6. Create realistic Bookings across different states
    const todaySlot1 = allSlots[0]; // Khanna 08:30-10:30
    const todaySlot2 = allSlots[1]; // Khanna 10:30-12:30

    // Booking 1: CHECKED_IN (Waiting in queue for Harjit Singh)
    const bookingWaiting = await Booking.create({
      bookingRef: 'BK-2026-90412',
      tokenNumber: 'TK-002',
      farmerId: farmer1._id,
      cropRegistrationId: regWheatHarjit._id,
      centreId: khannaCentre._id,
      slotId: todaySlot1._id,
      vehicleType: 'TRACTOR_TROLLEY',
      vehicleNumber: 'PB-10-CZ-4581',
      estimatedQuantityQuintals: 70,
      status: 'CHECKED_IN',
      arrivalAt: new Date(Date.now() - 25 * 60000)
    });

    // Booking 2: IN_SERVICE (Currently on weighbridge)
    const bookingInService = await Booking.create({
      bookingRef: 'BK-2026-89104',
      tokenNumber: 'TK-001',
      farmerId: farmer2._id,
      cropRegistrationId: regWheatBalwinder._id,
      centreId: khannaCentre._id,
      slotId: todaySlot1._id,
      vehicleType: 'TRACTOR_TROLLEY',
      vehicleNumber: 'PB-10-BG-8842',
      estimatedQuantityQuintals: 85,
      status: 'IN_SERVICE',
      arrivalAt: new Date(Date.now() - 50 * 60000),
      serviceStartedAt: new Date(Date.now() - 15 * 60000)
    });

    // Booking 3: COMPLETED (Finalized earlier today with Procurement Record and Payment)
    const bookingCompleted = await Booking.create({
      bookingRef: 'BK-2026-78210',
      tokenNumber: 'TK-000',
      farmerId: farmer1._id,
      cropRegistrationId: regMustardHarjit._id,
      centreId: khannaCentre._id,
      slotId: todaySlot1._id,
      vehicleType: 'PICKUP',
      vehicleNumber: 'PB-10-DF-3319',
      estimatedQuantityQuintals: 30,
      status: 'COMPLETED',
      arrivalAt: new Date(Date.now() - 180 * 60000),
      serviceStartedAt: new Date(Date.now() - 140 * 60000),
      completedAt: new Date(Date.now() - 110 * 60000)
    });

    // Create Procurement Record for completed booking
    const procRecord = await ProcurementRecord.create({
      bookingId: bookingCompleted._id,
      receiptNumber: 'J-FORM-2026-48102',
      centreId: khannaCentre._id,
      officerId: officerUser._id,
      farmerId: farmer1._id,
      cropId: mustard._id,
      grossWeightKg: 5850,
      tareWeightKg: 2850,
      netWeightKg: 3000,
      moistureContentPercent: 7.2,
      foreignMatterPercent: 0.4,
      qualityGrade: 'GRADE_A',
      qualityStatus: 'ACCEPTED',
      acceptedQuantityKg: 3000,
      acceptedQuantityQuintals: 30.0,
      deductionKg: 0,
      mspPerQuintal: 5650,
      totalAmount: 30.0 * 5650, // 1,69,500 INR
      finalizedAt: new Date(Date.now() - 110 * 60000)
    });

    // Create Processed Payment for completed booking
    await PaymentRecord.create({
      bookingId: bookingCompleted._id,
      procurementRecordId: procRecord._id,
      farmerId: farmer1._id,
      amount: 169500,
      currency: 'INR',
      status: 'PROCESSED',
      reference: 'PFMS-DBT-2026-778912',
      bankAccountRef: 'A/C Ending in 6214 (Verified)',
      bankName: 'State Bank of India',
      ifsc: 'SBIN0001245',
      confirmedAt: new Date(Date.now() - 60 * 60000)
    });

    // 7. Seed Notifications
    await Notification.create([
      {
        userId: farmer1._id,
        type: 'QUEUE_ALERT',
        title: 'Check-In Acknowledged',
        message: 'You are checked in at Khanna Central Grain Mandi. Token: TK-002. Estimated wait: ~20 mins.',
        titleHi: 'चेक-इन स्वीकृत',
        messageHi: 'खन्ना केंद्रीय अनाज मंडी पर आपका चेक-इन हो गया है। टोकन: TK-002। अनुमानित प्रतीक्षा: ~20 मिनट।',
        titlePa: 'ਚੈੱਕ-ਇਨ ਸਵੀਕਾਰਿਆ ਗਿਆ',
        messagePa: 'ਖੰਨਾ ਕੇਂਦਰੀ ਅਨਾਜ ਮੰਡੀ ਵਿਖੇ ਤੁਹਾਡਾ ਚੈੱਕ-ਇਨ ਹੋ ਗਿਆ ਹੈ। ਟੋਕਨ: TK-002। ਅਨੁਮਾਨਿਤ ਸਮਾਂ: ~20 ਮਿੰਟ।'
      },
      {
        userId: farmer1._id,
        type: 'PAYMENT_PROCESSED',
        title: 'DBT Payment Deposited',
        message: 'Amount ₹1,69,500 successfully deposited into your SBI bank account. Ref: PFMS-DBT-2026-778912.',
        titleHi: 'डीबीटी भुगतान जमा हुआ',
        messageHi: 'राशि ₹1,69,500 आपके एसबीआई बैंक खाते में जमा कर दी गई है। संदर्भ: PFMS-DBT-2026-778912।',
        titlePa: 'ਡੀ.ਬੀ.ਟੀ. ਭੁਗਤਾਨ ਜਮ੍ਹਾਂ ਹੋਇਆ',
        messagePa: 'ਰਕਮ ₹1,69,500 ਤੁਹਾਡੇ ਐਸ.ਬੀ.ਆਈ. ਬੈਂਕ ਖਾਤੇ ਵਿੱਚ ਜਮ੍ਹਾਂ ਹੋ ਚੁੱਕੀ ਹੈ। ਰੈਫ਼ਰੈਂਸ: PFMS-DBT-2026-778912।'
      }
    ]);

    // 8. Seed Initial Audit Logs
    await AuditLog.create([
      {
        actorId: adminUser._id,
        actorRole: 'ADMIN',
        actorName: 'Dr. Manmohan Singh',
        action: 'SEASON_SCHEDULE_PUBLISHED',
        resourceType: 'ProcurementCentre',
        resourceId: khannaCentre._id.toString(),
        details: { district: 'Ludhiana', activeCrops: ['Wheat', 'Paddy', 'Mustard'] }
      },
      {
        actorId: officerUser._id,
        actorRole: 'OFFICER',
        actorName: 'Sh. Gurpreet Singh',
        action: 'WEIGHBRIDGE_CALIBRATED',
        resourceType: 'ProcurementCentre',
        resourceId: khannaCentre._id.toString(),
        details: { weighbridgesCertified: 3, certificationAuthority: 'Legal Metrology Dept' }
      }
    ]);

  console.log('[Seed] Database successfully populated with realistic demo dataset!');
  console.log('========================================================');
  console.log('DEMO ACCOUNTS READY FOR EVALUATION / PRESENTATION:');
  console.log('1. Farmer:  Phone: 9876543210  | Password: password123');
  console.log('2. Farmer:  Phone: 9812345678  | Password: password123');
  console.log('3. Officer: Phone: 9876500001  | Password: password123');
  console.log('4. Admin:   Phone: 9999900000  | Password: password123');
  console.log('========================================================');
};

const ensureSeeded = async () => {
  const userCount = await User.countDocuments();
  if (userCount === 0) {
    console.log('[Seed] No users found in database. Auto-seeding demo dataset...');
    await populateDemoData({ clearExisting: true });
  }
};

const seedData = async () => {
  try {
    const mongoUri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/farmer_procurement';
    await mongoose.connect(mongoUri);
    console.log('[Seed] Connected to MongoDB...');

    await populateDemoData({ clearExisting: true });

    process.exit(0);
  } catch (error) {
    console.error('[Seed Error]:', error);
    process.exit(1);
  }
};

if (require.main === module) {
  seedData();
}

module.exports = {
  populateDemoData,
  ensureSeeded,
  seedData
};
