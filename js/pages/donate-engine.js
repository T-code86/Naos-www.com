import { getSupabaseClient, invokeEdgeFunction } from '../supabase-client.js';
import { fetchVerifiedFundraisingSummary } from '../services/content-service.js';
import { SITE_CONFIG } from '../site-config.js';

export const NAOS_CURRENCIES = [
  { code: 'NGN', flag: '🇳🇬', name: 'Nigerian Naira', paystack: true },
  { code: 'GHS', flag: '🇬🇭', name: 'Ghanaian Cedi', paystack: true },
  { code: 'KES', flag: '🇰🇪', name: 'Kenyan Shilling', paystack: true },
  { code: 'ZAR', flag: '🇿🇦', name: 'South African Rand', paystack: true },
  { code: 'USD', flag: '🇺🇸', name: 'US Dollar', paystack: false },
  { code: 'GBP', flag: '🇬🇧', name: 'British Pound', paystack: false },
  { code: 'EUR', flag: '🇪🇺', name: 'Euro', paystack: false },
  { code: 'CAD', flag: '🇨🇦', name: 'Canadian Dollar', paystack: false },
  { code: 'UGX', flag: '🇺🇬', name: 'Ugandan Shilling', paystack: false },
  { code: 'TZS', flag: '🇹🇿', name: 'Tanzanian Shilling', paystack: false },
  { code: 'RWF', flag: '🇷🇼', name: 'Rwandan Franc', paystack: false },
  { code: 'XOF', flag: '🇸🇳', name: 'West African CFA Franc', paystack: false },
  { code: 'XAF', flag: '🇨🇲', name: 'Central African CFA Franc', paystack: false },
  { code: 'EGP', flag: '🇪🇬', name: 'Egyptian Pound', paystack: false },
  { code: 'MAD', flag: '🇲🇦', name: 'Moroccan Dirham', paystack: false },
  { code: 'DZD', flag: '🇩🇿', name: 'Algerian Dinar', paystack: false },
  { code: 'TND', flag: '🇹🇳', name: 'Tunisian Dinar', paystack: false },
  { code: 'BWP', flag: '🇧🇼', name: 'Botswana Pula', paystack: false },
  { code: 'ZMW', flag: '🇿🇲', name: 'Zambian Kwacha', paystack: false },
  { code: 'MWK', flag: '🇲🇼', name: 'Malawian Kwacha', paystack: false },
  { code: 'MUR', flag: '🇲🇺', name: 'Mauritian Rupee', paystack: false },
  { code: 'ETB', flag: '🇪🇹', name: 'Ethiopian Birr', paystack: false },
  { code: 'AOA', flag: '🇦🇴', name: 'Angolan Kwanza', paystack: false },
  { code: 'NAD', flag: '🇳🇦', name: 'Namibian Dollar', paystack: false },
  { code: 'SZL', flag: '🇸🇿', name: 'Eswatini Lilangeni', paystack: false },
  { code: 'LSL', flag: '🇱🇸', name: 'Lesotho Loti', paystack: false },
  { code: 'GMD', flag: '🇬🇲', name: 'Gambian Dalasi', paystack: false },
  { code: 'SLL', flag: '🇸🇱', name: 'Sierra Leonean Leone', paystack: false },
  { code: 'LRD', flag: '🇱🇷', name: 'Liberian Dollar', paystack: false },
  { code: 'SOS', flag: '🇸🇴', name: 'Somali Shilling', paystack: false },
  { code: 'SDG', flag: '🇸🇩', name: 'Sudanese Pound', paystack: false },
  { code: 'SSP', flag: '🇸🇸', name: 'South Sudanese Pound', paystack: false },
  { code: 'CDF', flag: '🇨🇩', name: 'Congolese Franc', paystack: false },
  { code: 'MGA', flag: '🇲🇬', name: 'Malagasy Ariary', paystack: false },
  { code: 'CVE', flag: '🇨🇻', name: 'Cape Verdean Escudo', paystack: false },
  { code: 'KMF', flag: '🇰🇲', name: 'Comorian Franc', paystack: false },
  { code: 'DJF', flag: '🇩🇯', name: 'Djiboutian Franc', paystack: false },
  { code: 'ERN', flag: '🇪🇷', name: 'Eritrean Nakfa', paystack: false },
  { code: 'STN', flag: '🇸🇹', name: 'São Tomé and Príncipe Dobra', paystack: false },
  { code: 'MRU', flag: '🇲🇷', name: 'Mauritanian Ouguiya', paystack: false },
  { code: 'BIF', flag: '🇧🇮', name: 'Burundian Franc', paystack: false },
  { code: 'GNF', flag: '🇬🇳', name: 'Guinean Franc', paystack: false },
  { code: 'SCR', flag: '🇸🇨', name: 'Seychellois Rupee', paystack: false },
  { code: 'LYD', flag: '🇱🇾', name: 'Libyan Dinar', paystack: false },
  { code: 'MZN', flag: '🇲🇿', name: 'Mozambican Metical', paystack: false }
];

const ALLOWED_RECEIPT_MIME = new Set(['image/jpeg', 'image/png', 'application/pdf']);
const MAX_RECEIPT_BYTES = 5 * 1024 * 1024;

function formatNgn(val) {
  return `₦${Number(val || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export async function initDonationEngine() {
  const currencySelect = document.getElementById('currencySelect');
  const currencySearch = document.getElementById('currencySearch');
  const amountInput = document.getElementById('donAmountInput');
  const purposeSelect = document.getElementById('donPurpose');
  const donorNameInput = document.getElementById('donorName');
  const donorEmailInput = document.getElementById('donorEmail');
  const donorPhoneInput = document.getElementById('donorPhone');
  const donorCountryInput = document.getElementById('donorCountry');
  const donorNoteInput = document.getElementById('donorNote');
  const donorAnonInput = document.getElementById('donorAnonymous');
  const donorConsentInput = document.getElementById('donorConsent');
  const receiptFileInput = document.getElementById('receiptFile');
  const receiptRefInput = document.getElementById('receiptRef');
  const receiptDateInput = document.getElementById('receiptDate');
  const feedbackEl = document.getElementById('donateActionFeedback');

  if (!currencySelect || !amountInput) return;

  const bankNameEl = document.getElementById('donationBankName');
  const bankAccountCard = document.querySelector('.donation-bank-account');
  const bankAccountNameEl = document.getElementById('donationBankAccountName');
  const bankAccountNumberEl = document.getElementById('donationBankAccountNumber');
  const bankStatusEl = document.getElementById('donationBankStatus');
  const bankConfig = SITE_CONFIG.donationBank || {};
  const bankName = String(bankConfig.bankName || '').trim();
  const bankAccountName = String(bankConfig.accountName || '').trim();
  const bankAccountNumber = String(bankConfig.accountNumber || '').trim();
  const bankIsConfigured = Boolean(bankName && bankAccountName && bankAccountNumber);
  bankAccountCard?.classList.toggle('is-unconfigured', !bankIsConfigured);
  if (bankNameEl) bankNameEl.textContent = bankName || '';
  if (bankAccountNameEl) bankAccountNameEl.textContent = bankAccountName || 'Not provided';
  if (bankAccountNumberEl) bankAccountNumberEl.textContent = bankAccountNumber || 'Not provided';
  if (bankStatusEl) {
    bankStatusEl.textContent = bankIsConfigured
      ? 'Confirm the account name and number before you transfer.'
      : 'Official account details have not been added. Do not transfer until confirmed details appear here.';
  }

  let selectedMethod = 'card';
  let activeRateInfo = { code: 'NGN', available: true, rateToNgn: 1, provider: 'NGN_BASE', fetchedAt: new Date().toISOString() };

  function presetValue(button, code) {
    return Number(code === 'USD' && button.dataset.presetUsd ? button.dataset.presetUsd : button.dataset.preset);
  }

  function updateCurrencyControls() {
    const code = currencySelect.value || 'NGN';
    const symbol = code === 'NGN' ? '₦' : code === 'USD' ? '$' : code;
    const symbolEl = document.getElementById('donationCurrencySymbol');
    if (symbolEl) symbolEl.textContent = symbol;

    document.querySelectorAll('[data-donation-currency]').forEach((button) => {
      const active = button.dataset.donationCurrency === code;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-pressed', String(active));
    });

    document.querySelectorAll('[data-preset]').forEach((button) => {
      const value = presetValue(button, code);
      const active = Number(amountInput.value) === value;
      const formatted = value.toLocaleString();
      const label = code === 'NGN' ? `₦${formatted}` : code === 'USD' ? `$${formatted}` : `${formatted} ${code}`;
      button.textContent = label;
      button.classList.toggle('is-selected', active);
      button.setAttribute('aria-pressed', String(active));
    });
  }

  const summary = await fetchVerifiedFundraisingSummary();
  if (summary) {
    const totalEl = document.getElementById('verifiedRaisedTotal');
    const countEl = document.getElementById('verifiedDonorsCount');
    if (totalEl) totalEl.textContent = formatNgn(summary.verifiedTotalNgn);
    if (countEl) countEl.textContent = String(summary.verifiedDonorCount);
  }

  const sb = getSupabaseClient();
  if (sb && purposeSelect) {
    const { data: campaigns } = await sb.from('donation_campaigns').select('id, title, target_amount_ngn').eq('is_active', true);
    if (Array.isArray(campaigns) && campaigns.length > 0) {
      purposeSelect.innerHTML = campaigns.map((c) => `<option value="${c.title}" data-campaign-id="${c.id}">${c.title}</option>`).join('');
    }
  }

  function populateCurrencyOptions(filterText = '', preferredCode = null) {
    const q = filterText.trim().toLowerCase();
    const currentCode = preferredCode || currencySelect.value || 'NGN';
    const matches = NAOS_CURRENCIES.filter((c) => !q || c.code.toLowerCase().includes(q) || c.name.toLowerCase().includes(q));
    const list = matches.length ? matches : NAOS_CURRENCIES;
    currencySelect.innerHTML = list.map((c) => `<option value="${c.code}">${c.flag} ${c.code} – ${c.name}</option>`).join('');
    if (list.some((c) => c.code === currentCode)) currencySelect.value = currentCode;
  }

  function updateSummaryPanel() {
    const code = currencySelect.value || 'NGN';
    const currObj = NAOS_CURRENCIES.find((c) => c.code === code) || NAOS_CURRENCIES[0];
    const amount = Math.max(0, Number(amountInput.value || 0));
    updateCurrencyControls();

    document.getElementById('fxSelectedCurrency').textContent = `${currObj.flag} ${currObj.code} – ${currObj.name}`;
    document.getElementById('fxOriginalAmount').textContent = `${amount.toLocaleString()} ${currObj.code}`;
    document.getElementById('sumPurpose').textContent = purposeSelect?.value || 'General Support';
    document.getElementById('sumAmount').textContent = `${amount.toLocaleString()} ${currObj.code}`;

    const isAnon = Boolean(donorAnonInput?.checked);
    const dName = donorNameInput?.value.trim() || '';
    document.getElementById('sumDonor').textContent = isAnon ? 'Anonymous Donor' : dName || '—';
    document.getElementById('sumMethod').textContent = selectedMethod === 'card' ? 'Card / Online Checkout' : 'Bank Transfer + Receipt Upload';

    const providerHintEl = document.getElementById('providerSupportHint');
    if (providerHintEl) {
      providerHintEl.textContent =
        code === 'NGN'
          ? 'NGN is NAOS’s base currency. Payment options depend on live gateway and bank configuration.'
          : currObj.paystack
          ? `${code} may be accepted by Paystack when the account is configured for that currency.`
          : `${code} needs a configured exchange rate and payment method; check the NGN equivalent before donating.`;
    }

    const ngnValEl = document.getElementById('fxNgnValue');
    const rateLineEl = document.getElementById('fxRateLine');
    const tsEl = document.getElementById('fxTimestamp');

    if (code === 'NGN') {
      if (ngnValEl) ngnValEl.textContent = formatNgn(amount);
      if (rateLineEl) rateLineEl.textContent = '1 NGN = ₦1.00 (Primary accounting currency)';
      if (tsEl) tsEl.textContent = 'Base accounting currency';
      return;
    }

    if (activeRateInfo.code === code && activeRateInfo.available && Number(activeRateInfo.rateToNgn) > 0) {
      if (ngnValEl) ngnValEl.textContent = `≈ ${formatNgn(amount * Number(activeRateInfo.rateToNgn))} (Indicative)`;
      if (rateLineEl) rateLineEl.textContent = `1 ${code} = ${formatNgn(activeRateInfo.rateToNgn)} (${activeRateInfo.provider})`;
      if (tsEl) tsEl.textContent = String(activeRateInfo.fetchedAt);
    } else {
      if (ngnValEl) ngnValEl.textContent = 'Live rate unavailable — indicative NGN conversion not displayed';
      if (rateLineEl) rateLineEl.textContent = `1 ${code} = Unavailable`;
      if (tsEl) tsEl.textContent = 'No verified exchange rate available';
    }
  }

  async function refreshRateForSelectedCurrency() {
    const code = currencySelect.value || 'NGN';
    if (code === 'NGN') {
      activeRateInfo = { code: 'NGN', available: true, rateToNgn: 1, provider: 'NGN_BASE', fetchedAt: new Date().toISOString() };
      updateSummaryPanel();
      return;
    }
    const res = await invokeEdgeFunction('get-exchange-rates', { method: 'GET', query: `currency=${encodeURIComponent(code)}` });
    if (res.ok && res.data?.available && Number(res.data.rate_to_ngn) > 0) {
      activeRateInfo = {
        code,
        available: true,
        rateToNgn: Number(res.data.rate_to_ngn),
        provider: String(res.data.provider || 'configured_fx_provider'),
        fetchedAt: String(res.data.fetched_at || new Date().toISOString()),
      };
    } else {
      activeRateInfo = { code, available: false, rateToNgn: null, provider: '', fetchedAt: '' };
    }
    updateSummaryPanel();
  }

  if (receiptRefInput && !receiptRefInput.value) {
    receiptRefInput.value = 'NAOS-TRF-' + Date.now().toString(36).toUpperCase();
  }

  const urlAmount = new URLSearchParams(window.location.search).get('amount');
  if (urlAmount && Number(urlAmount) > 0) amountInput.value = String(Number(urlAmount));

  document.querySelectorAll('[data-preset]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const preset = btn.getAttribute('data-preset');
      if (preset === 'custom') {
        amountInput.value = '';
        amountInput.focus();
      } else {
        amountInput.value = String(presetValue(btn, currencySelect.value || 'NGN'));
      }
      updateSummaryPanel();
    });
  });

  document.querySelectorAll('[data-donation-currency]').forEach((button) => {
    button.addEventListener('click', () => {
      const nextCode = button.dataset.donationCurrency;
      if (!nextCode || nextCode === currencySelect.value) return;
      const previousAmount = Number(amountInput.value);
      const matchingPreset = [...document.querySelectorAll('[data-preset]')]
        .find((presetButton) => presetValue(presetButton, currencySelect.value || 'NGN') === previousAmount);
      populateCurrencyOptions('', nextCode);
      currencySelect.value = nextCode;
      if (matchingPreset) amountInput.value = String(presetValue(matchingPreset, nextCode));
      currencySelect.dispatchEvent(new Event('change', { bubbles: true }));
    });
  });

  document.querySelectorAll('[data-method]').forEach((card) => {
    card.addEventListener('click', () => {
      document.querySelectorAll('[data-method]').forEach((c) => {
        c.classList.remove('is-selected');
        c.setAttribute('aria-pressed', 'false');
      });
      card.classList.add('is-selected');
      card.setAttribute('aria-pressed', 'true');
      selectedMethod = card.getAttribute('data-method') || 'card';
      const bankBox = document.getElementById('bankTransferBox');
      const proceedBtn = document.getElementById('proceedDonationBtn');
      if (bankBox) bankBox.style.display = selectedMethod === 'bank_transfer' ? 'block' : 'none';
      if (proceedBtn) proceedBtn.textContent = selectedMethod === 'card' ? 'Continue to Payment' : 'Submit Transfer Receipt';
      updateSummaryPanel();
    });
  });

  receiptFileInput?.addEventListener('change', () => {
    const previewEl = document.getElementById('receiptPreviewName');
    const file = receiptFileInput.files?.[0];
    if (!file) return;
    if (!ALLOWED_RECEIPT_MIME.has(file.type) || file.size <= 0 || file.size > MAX_RECEIPT_BYTES) {
      if (previewEl) previewEl.textContent = 'Invalid file. Please upload JPG, PNG, or PDF under 5MB.';
      receiptFileInput.value = '';
      return;
    }
    if (previewEl) previewEl.textContent = `Ready to upload: ${file.name} (${(file.size / 1024).toFixed(1)} KB)`;
  });

  currencySearch?.addEventListener('input', (e) => {
    populateCurrencyOptions(e.target.value);
    updateCurrencyControls();
    refreshRateForSelectedCurrency();
  });
  currencySelect.addEventListener('change', () => {
    updateCurrencyControls();
    refreshRateForSelectedCurrency();
  });
  [amountInput, purposeSelect, donorNameInput, donorAnonInput].forEach((el) => {
    el?.addEventListener('input', updateSummaryPanel);
    el?.addEventListener('change', updateSummaryPanel);
  });

  document.getElementById('reviewDonationBtn')?.addEventListener('click', () => {
    updateSummaryPanel();
    document.getElementById('donationSummaryCard')?.scrollIntoView({ behavior: 'smooth' });
  });
  document.getElementById('editDetailsBtn')?.addEventListener('click', () => {
    document.getElementById('donate-workspace')?.scrollIntoView({ behavior: 'smooth' });
  });

  document.getElementById('proceedDonationBtn')?.addEventListener('click', async () => {
    if (!feedbackEl) return;
    const donorName = donorNameInput?.value.trim() || '';
    const donorEmail = donorEmailInput?.value.trim() || '';
    const donorCountry = donorCountryInput?.value.trim() || '';
    const consentGiven = Boolean(donorConsentInput?.checked);
    const currency = currencySelect.value || 'NGN';
    const amount = Number(amountInput.value || 0);

    if (!donorName || !donorEmail || !donorCountry || !consentGiven || !Number.isFinite(amount) || amount <= 0) {
      feedbackEl.textContent = 'Please complete your donor details, valid amount, and consent checkbox.';
      return;
    }

    const bankLogoEl = document.getElementById('donationBankLogo');
    const bankLogoUrl = String(bankConfig.logoUrl || '').trim();

    if (bankLogoEl) {
      if (bankLogoUrl && bankIsConfigured) {
        bankLogoEl.src = bankLogoUrl;
        bankLogoEl.alt = `${bankName} logo`;
        bankLogoEl.hidden = false;
      } else {
        bankLogoEl.removeAttribute('src');
        bankLogoEl.hidden = true;
      }
    }
    if (selectedMethod === 'bank_transfer') {
      const file = receiptFileInput?.files?.[0];
      if (!file) {
        feedbackEl.textContent = 'Please attach your bank transfer receipt (JPG, PNG, or PDF, max 5MB).';
        return;
      }
      const formData = new FormData();
      formData.append('donor_name', donorName);
      formData.append('donor_email', donorEmail);
      formData.append('donor_country', donorCountry);
      formData.append('anonymous', String(Boolean(donorAnonInput?.checked)));
      formData.append('consent_given', 'true');
      formData.append('currency', currency);
      formData.append('amount', String(amount));
      formData.append('payment_reference', receiptRefInput?.value || '');
      if (receiptDateInput?.value) formData.append('transfer_date', receiptDateInput.value);
      formData.append('receipt', file);

      const res = await invokeEdgeFunction('submit-bank-transfer-receipt', { method: 'POST', body: formData });
      if (res.ok && res.data?.reference) {
        window.location.href = `donation-pending.html?ref=${encodeURIComponent(res.data.reference)}`;
      } else if (res.unconfigured) {
        feedbackEl.textContent = 'Bank transfer receipts are not connected in this preview. Configure Supabase before submitting a receipt.';
      } else {
        feedbackEl.textContent = res.error || 'Could not submit receipt.';
      }
      return;
    }

    const res = await invokeEdgeFunction('initialize-payment', {
      method: 'POST',
      body: {
        donor_name: donorName,
        donor_email: donorEmail,
        donor_phone: donorPhoneInput?.value.trim() || null,
        donor_country: donorCountry,
        donor_note: donorNoteInput?.value.trim() || null,
        anonymous: Boolean(donorAnonInput?.checked),
        consent_given: true,
        currency,
        amount,
      },
    });
    

    if (res.ok && res.data?.authorization_url) {
      window.location.href = res.data.authorization_url;
    } else if (res.unconfigured) {
      feedbackEl.textContent = 'Donation form validated in preview mode. Configure Supabase & Edge Functions for live checkout.';
    } else if (res.ok) {
      feedbackEl.textContent = 'The payment gateway is not fully configured. No payment was started.';
    } else {
      feedbackEl.textContent = res.error || 'Payment initialization pending server gateway configuration.';
    }
  });

  populateCurrencyOptions();
  await refreshRateForSelectedCurrency();
}
