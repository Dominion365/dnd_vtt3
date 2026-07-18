export const BASE_RESERVATION_RATE = 0.10;

const clampRate = (rate) => Math.max(0, Math.min(0.25, Number(rate) || 0));

const appliesToMerchant = (effect, merchantId, factionId) => {
  const merchants = effect?.merchantIds || effect?.merchants;
  const factions = effect?.factionIds || effect?.factions;
  if (Array.isArray(merchants) && merchants.length > 0 && !merchants.includes(merchantId)) return false;
  if (Array.isArray(factions) && factions.length > 0 && !factions.includes(factionId)) return false;
  return true;
};

export const calculateReservationTerms = ({ unitPrice, quantity = 1, heat = 0, factionStanding = 0, priceModifier = 1, merchantId, factionId, effects = [] }) => {
  const lockedUnitPrice = Math.max(0, Math.floor(Number(unitPrice) || 0));
  const reservedQuantity = Math.max(1, Math.floor(Number(quantity) || 1));
  const totalPrice = lockedUnitPrice * reservedQuantity;
  const adjustments = [];
  let rate = BASE_RESERVATION_RATE;

  if (heat >= 90) { rate -= 0.05; adjustments.push({ label: 'Arena icon — exceptional Heat', rate: -0.05 }); }
  else if (heat >= 60) { rate -= 0.03; adjustments.push({ label: 'Recognized champion — high Heat', rate: -0.03 }); }
  else if (heat >= 35) { rate -= 0.01; adjustments.push({ label: 'Known face — rising Heat', rate: -0.01 }); }
  else if (heat < 10) { rate += 0.02; adjustments.push({ label: 'Unproven customer', rate: 0.02 }); }

  if (factionStanding >= 80) { rate = 0; adjustments.push({ label: 'Faction champion — deposit waived', waived: true }); }
  else if (factionStanding >= 50) { rate -= 0.04; adjustments.push({ label: 'Respected by the merchant faction', rate: -0.04 }); }
  else if (factionStanding >= 25) { rate -= 0.02; adjustments.push({ label: 'Faction goodwill', rate: -0.02 }); }
  else if (factionStanding < 0) { rate += 0.05; adjustments.push({ label: 'Faction distrust', rate: 0.05 }); }

  if (priceModifier <= 0.85) { rate -= 0.02; adjustments.push({ label: 'Favorable merchant relationship', rate: -0.02 }); }
  else if (priceModifier >= 1.1) { rate += 0.02; adjustments.push({ label: 'Strained merchant relationship', rate: 0.02 }); }

  effects.filter(effect => appliesToMerchant(effect, merchantId, factionId)).forEach(effect => {
    const waived = effect?.reservationDepositWaived === true || effect?.merchantDepositWaived === true;
    const modifier = Number(effect?.reservationDepositRateModifier ?? effect?.merchantDepositRateModifier);
    if (waived) {
      rate = 0;
      adjustments.push({ label: effect.name || effect.label || 'Special favor — deposit waived', waived: true });
    } else if (Number.isFinite(modifier) && modifier !== 0) {
      rate += modifier;
      adjustments.push({ label: effect.name || effect.label || 'Special merchant terms', rate: modifier });
    }
  });

  rate = clampRate(rate);
  const deposit = rate === 0 || totalPrice === 0 ? 0 : Math.max(1, Math.ceil(totalPrice * rate));
  return { lockedUnitPrice, reservedQuantity, totalPrice, rate, deposit, balance: totalPrice - deposit, adjustments };
};

export const applyReservationBarter = (terms, { roll, modifier, dc = 13 }) => {
  const total = roll + modifier;
  let rateChange = 0;
  let message = '';
  if (roll === 20) { rateChange = -terms.rate; message = 'The merchant laughs, impressed, and waives the deposit entirely.'; }
  else if (roll === 1) { rateChange = 0.05; message = 'The pitch lands badly. The merchant demands stronger earnest money.'; }
  else if (total >= dc + 5) { rateChange = -0.05; message = 'A masterful argument earns much easier terms.'; }
  else if (total >= dc) { rateChange = -0.03; message = 'The merchant relents and lowers the downpayment.'; }
  else { rateChange = 0.02; message = 'The merchant is unconvinced and raises the downpayment slightly.'; }

  const rate = clampRate(terms.rate + rateChange);
  const deposit = rate === 0 || terms.totalPrice === 0 ? 0 : Math.max(1, Math.ceil(terms.totalPrice * rate));
  return {
    ...terms, rate, deposit, balance: terms.totalPrice - deposit,
    adjustments: [...terms.adjustments, { label: roll === 20 ? 'Barter — deposit waived' : roll === 1 ? 'Barter mishap' : total >= dc ? 'Successful barter' : 'Failed barter', rate: rateChange, waived: rate === 0 }],
    barter: { roll, modifier, total, dc, success: total >= dc || roll === 20, message }
  };
};

export const getDepositCreditForPurchase = (slot, purchaseQuantity) => {
  const availableQuantity = Math.max(1, Math.floor(Number(slot?.reservedQuantity ?? slot?.item?.quantity) || 1));
  const quantity = Math.max(1, Math.min(availableQuantity, Math.floor(Number(purchaseQuantity) || 1)));
  const creditRemaining = Math.max(0, Math.floor(Number(slot?.depositPaid) || 0));
  const creditApplied = quantity === availableQuantity ? creditRemaining : Math.floor(creditRemaining * quantity / availableQuantity);
  const grossPrice = Math.max(0, Number(slot?.reservedPrice) || 0) * quantity;
  return { creditApplied, creditRemaining: creditRemaining - creditApplied, grossPrice, dueNow: Math.max(0, grossPrice - creditApplied) };
};
