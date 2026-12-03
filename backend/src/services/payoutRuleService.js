/**
 * Payout Rule Engine for Crop Procurement & J-Form Certification
 * Evaluates weight bounds, moisture/foreign-matter slabs, grade pricing multipliers,
 * and rejection thresholds using Crop master parameters.
 */

const VALID_GRADES = ['GRADE_A', 'FAQ', 'UNDER_SIZED', 'REJECTED'];

const GRADE_MULTIPLIERS = {
  GRADE_A: 1.0,
  FAQ: 1.0,
  UNDER_SIZED: 0.95,
  REJECTED: 0
};

const round2 = (value) => Math.round((Number(value) + Number.EPSILON) * 100) / 100;

const createHttpError = (message, statusCode = 400, code = 'INVALID_INPUT') => {
  const err = new Error(message);
  err.statusCode = statusCode;
  err.code = code;
  return err;
};

const parseRequiredNumber = (value, fieldName) => {
  if (value === undefined || value === null || value === '') {
    throw createHttpError(`${fieldName} is required.`, 400, 'INVALID_INPUT');
  }
  const num = Number(value);
  if (!Number.isFinite(num)) {
    throw createHttpError(`${fieldName} must be a valid finite number.`, 400, 'INVALID_INPUT');
  }
  return num;
};

const calculateProcurementPayout = ({
  grossWeightKg,
  tareWeightKg,
  moistureContentPercent = 11.5,
  foreignMatterPercent = 0.4,
  qualityGrade = 'GRADE_A',
  manualDeductionKg = 0,
  deductionReason,
  rejectionReason,
  crop
}) => {
  const gross = parseRequiredNumber(grossWeightKg, 'Gross weight');
  const tare = parseRequiredNumber(tareWeightKg, 'Tare weight');

  if (gross <= 0 || tare < 0 || gross <= tare) {
    throw createHttpError(
      'Gross weight must be greater than tare weight (and tare weight cannot be negative).',
      400,
      'INVALID_WEIGHT'
    );
  }

  const moisture =
    moistureContentPercent === undefined || moistureContentPercent === null || moistureContentPercent === ''
      ? 11.5
      : parseRequiredNumber(moistureContentPercent, 'Moisture content (%)');
  const foreignMatter =
    foreignMatterPercent === undefined || foreignMatterPercent === null || foreignMatterPercent === ''
      ? 0.4
      : parseRequiredNumber(foreignMatterPercent, 'Foreign matter (%)');
  const manualCut =
    manualDeductionKg === undefined || manualDeductionKg === null || manualDeductionKg === ''
      ? 0
      : parseRequiredNumber(manualDeductionKg, 'Manual deduction (kg)');

  if (moisture < 0 || moisture > 100) {
    throw createHttpError('Moisture content must be between 0% and 100%.', 400, 'INVALID_QUALITY_METRIC');
  }
  if (foreignMatter < 0 || foreignMatter > 100) {
    throw createHttpError('Foreign matter must be between 0% and 100%.', 400, 'INVALID_QUALITY_METRIC');
  }
  if (manualCut < 0) {
    throw createHttpError('Deduction weight cannot be negative.', 400, 'INVALID_WEIGHT');
  }

  const normalizedGrade = VALID_GRADES.includes(qualityGrade) ? qualityGrade : 'GRADE_A';

  const netWeightKg = round2(gross - tare);
  const mspPerQuintal = Number(crop?.mspPerQuintal || 2275);
  const maxMoisture = Number(crop?.maxMoisturePercentage ?? 12.0);
  const maxForeignMatter = Number(crop?.maxForeignMatterPercentage ?? 0.75);

  const grossValueBeforeDeductions = Math.round((netWeightKg / 100) * mspPerQuintal);

  // Hard Rejection Checks
  const hardMoistureRejectLimit = round2(maxMoisture + 3.0);
  const hardForeignRejectLimit = round2(maxForeignMatter * 2.0);
  const autoRejectReasons = [];

  if (normalizedGrade === 'REJECTED') {
    autoRejectReasons.push('Quality grade marked REJECTED by inspector');
  }
  if (moisture > hardMoistureRejectLimit) {
    autoRejectReasons.push(
      `Moisture ${moisture}% exceeds hard rejection limit of ${hardMoistureRejectLimit}%`
    );
  }
  if (foreignMatter > hardForeignRejectLimit) {
    autoRejectReasons.push(
      `Foreign matter ${foreignMatter}% exceeds hard rejection limit of ${hardForeignRejectLimit}%`
    );
  }

  if (autoRejectReasons.length > 0) {
    return {
      grossWeightKg: gross,
      tareWeightKg: tare,
      netWeightKg,
      moistureContentPercent: moisture,
      foreignMatterPercent: foreignMatter,
      qualityGrade: normalizedGrade === 'REJECTED' ? 'REJECTED' : normalizedGrade,
      qualityStatus: 'REJECTED',
      acceptedQuantityKg: 0,
      acceptedQuantityQuintals: 0,
      deductionKg: netWeightKg,
      deductionReason: deductionReason || autoRejectReasons.join('; '),
      rejectionReason: rejectionReason || autoRejectReasons.join('; '),
      mspPerQuintal,
      totalAmount: 0,
      payoutBreakdown: {
        grossValueBeforeDeductions,
        moistureDeductionKg: 0,
        foreignMatterDeductionKg: 0,
        manualDeductionKg: manualCut,
        gradeMultiplier: 0,
        effectiveRatePerQuintal: 0,
        totalDeductionValue: grossValueBeforeDeductions
      }
    };
  }

  // Rule-based moisture & foreign-matter weight deduction slabs
  const moistureDeductionKg =
    moisture > maxMoisture
      ? round2(netWeightKg * ((moisture - maxMoisture) / 100))
      : 0;

  const foreignMatterDeductionKg =
    foreignMatter > maxForeignMatter
      ? round2(netWeightKg * ((foreignMatter - maxForeignMatter) / 100))
      : 0;

  const totalDeductionKg = Math.min(
    netWeightKg,
    round2(moistureDeductionKg + foreignMatterDeductionKg + manualCut)
  );

  const acceptedQuantityKg = Math.max(0, round2(netWeightKg - totalDeductionKg));
  const acceptedQuantityQuintals = round2(acceptedQuantityKg / 100);

  const gradeMultiplier = GRADE_MULTIPLIERS[normalizedGrade] ?? 1.0;
  const effectiveRatePerQuintal = round2(mspPerQuintal * gradeMultiplier);
  const totalAmount = Math.round(acceptedQuantityQuintals * effectiveRatePerQuintal);
  const totalDeductionValue = Math.max(0, grossValueBeforeDeductions - totalAmount);

  const qualityStatus =
    totalDeductionKg > 0 || gradeMultiplier < 1.0 ? 'PARTIALLY_ACCEPTED' : 'ACCEPTED';

  const autoNotes = [];
  if (moistureDeductionKg > 0) {
    autoNotes.push(`Moisture slab cut: ${moistureDeductionKg} kg (${moisture}% > ${maxMoisture}%)`);
  }
  if (foreignMatterDeductionKg > 0) {
    autoNotes.push(
      `Foreign matter slab cut: ${foreignMatterDeductionKg} kg (${foreignMatter}% > ${maxForeignMatter}%)`
    );
  }
  if (manualCut > 0) {
    autoNotes.push(`Officer deduction: ${manualCut} kg${deductionReason ? ` (${deductionReason})` : ''}`);
  }
  if (gradeMultiplier < 1.0) {
    autoNotes.push(`Grade ${normalizedGrade} rate multiplier: ${gradeMultiplier * 100}% MSP`);
  }

  return {
    grossWeightKg: gross,
    tareWeightKg: tare,
    netWeightKg,
    moistureContentPercent: moisture,
    foreignMatterPercent: foreignMatter,
    qualityGrade: normalizedGrade,
    qualityStatus,
    acceptedQuantityKg,
    acceptedQuantityQuintals,
    deductionKg: totalDeductionKg,
    deductionReason: autoNotes.length > 0 ? autoNotes.join('; ') : deductionReason,
    rejectionReason: undefined,
    mspPerQuintal,
    totalAmount,
    payoutBreakdown: {
      grossValueBeforeDeductions,
      moistureDeductionKg,
      foreignMatterDeductionKg,
      manualDeductionKg: manualCut,
      gradeMultiplier,
      effectiveRatePerQuintal,
      totalDeductionValue
    }
  };
};

module.exports = {
  calculateProcurementPayout,
  VALID_GRADES,
  GRADE_MULTIPLIERS
};
