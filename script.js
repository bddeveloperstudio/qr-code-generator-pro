document.addEventListener('DOMContentLoaded', () => {
  const tabBtns = document.querySelectorAll('.tab-btn');
  const tabContents = document.querySelectorAll('.tab-content');
  const resultContainer = document.getElementById('resultContainer');
  const finalLinkInput = document.getElementById('finalLink');
  const testLinkBtn = document.getElementById('testLinkBtn');
  const copyStatus = document.getElementById('copyStatus');

  const contactTypeSelect = document.getElementById('contactType');
  const telField = document.getElementById('telField');
  const mailFields = document.getElementById('mailFields');

  const qrBox = document.getElementById('qrResultBox');
  const qrContainer = document.getElementById('qrcode');
  const qrBgInput = document.getElementById('qrBg');

  // Tab switching with ARIA state sync
  tabBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      tabBtns.forEach((b) => {
        b.classList.remove('active');
        b.setAttribute('aria-selected', 'false');
      });
      tabContents.forEach((c) => c.classList.remove('active'));

      btn.classList.add('active');
      btn.setAttribute('aria-selected', 'true');

      const targetId = btn.getAttribute('data-tab');
      const targetPanel = document.getElementById(targetId);
      if (targetPanel) {
        targetPanel.classList.add('active');
      }

      resultContainer.classList.add('hidden');
      copyStatus.textContent = '';
    });
  });

  function showResult(safeUrl) {
    finalLinkInput.value = safeUrl;
    testLinkBtn.href = safeUrl;
    resultContainer.classList.remove('hidden');
    copyStatus.textContent = '';
  }

  // 1. WhatsApp Direct Link Generator (8-15 digits)
  function generateWhatsApp() {
    const rawPhone = document.getElementById('waPhone').value.trim();
    const message = document.getElementById('waMsg').value.trim();
    const cleanPhone = rawPhone.replace(/[^0-9]/g, '');

    if (!/^[1-9]\d{7,14}$/.test(cleanPhone)) {
      alert('সঠিক আন্তর্জাতিক ফোন নম্বর দিন (৮–১৫ ডিজিট, কান্ট্রি কোডসহ, যেমন: 8801712345678)');
      return;
    }

    let waUrl = `https://wa.me/${cleanPhone}`;
    if (message) {
      const safeMsg = message.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '');
      waUrl += `?text=${encodeURIComponent(safeMsg)}`;
    }

    showResult(waUrl);
  }

  // 2. QR Code Generator
  function generateQR() {
    const text = document.getElementById('qrText').value.trim();
    const colorDark = document.getElementById('qrColor').value;
    const colorLight = qrBgInput.value;

    if (!text) {
      alert('QR কোড তৈরির জন্য কোনো লিংক বা টেক্সট লিখুন!');
      return;
    }

    if (typeof QRCode === 'undefined') {
      alert('QR কোড লাইব্রেরি লোড হয়নি। পেজ রিফ্রেশ করে আবার চেষ্টা করুন।');
      return;
    }

    qrContainer.replaceChildren();
    qrContainer.style.backgroundColor = colorLight;
    qrBox.classList.remove('hidden');

    new QRCode(qrContainer, {
      text: text,
      width: 200,
      height: 200,
      colorDark: colorDark,
      colorLight: colorLight,
      correctLevel: QRCode.CorrectLevel.H
    });
  }

  // 3. Download QR Code (PNG data URL verified)
  function downloadQR() {
    const img = qrContainer.querySelector('img');
    const canvas = qrContainer.querySelector('canvas');

    let dataUrl = '';
    if (canvas && typeof canvas.toDataURL === 'function') {
      dataUrl = canvas.toDataURL('image/png');
    } else if (img && img.src) {
      dataUrl = img.src;
    }

    if (!/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(dataUrl)) {
      alert('বৈধ PNG QR কোড পাওয়া যায়নি। আগে QR Code তৈরি করুন।');
      return;
    }

    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = 'BD-Developer-QRCode.png';
    document.body.appendChild(link);
    link.click();
    link.remove();
  }

  // 4. UTM Campaign Link Builder (upgrades to https:)
  function generateUTM() {
    let rawUrl = document.getElementById('utmUrl').value.trim();
    const source = document.getElementById('utmSource').value.trim();
    const medium = document.getElementById('utmMedium').value.trim();
    const campaignName = document.getElementById('utmName').value.trim();

    if (!rawUrl || !source || !medium) {
      alert('দয়া করে Website URL, Source এবং Medium পূরণ করুন!');
      return;
    }

    if (/^(javascript|data|vbscript):/i.test(rawUrl)) {
      alert('অবৈধ URL স্কিম ব্যবহার করা যাবে না!');
      return;
    }

    if (!/^https?:\/\//i.test(rawUrl)) {
      rawUrl = 'https://' + rawUrl;
    }

    try {
      const urlObj = new URL(rawUrl);
      if (urlObj.protocol !== 'http:' && urlObj.protocol !== 'https:') {
        alert('শুধুমাত্র HTTP অথবা HTTPS ওয়েবসাইট লিংক সমর্থিত।');
        return;
      }

      if (urlObj.protocol === 'http:') {
        urlObj.protocol = 'https:';
      }

      urlObj.searchParams.set('utm_source', source);
      urlObj.searchParams.set('utm_medium', medium);
      if (campaignName) {
        urlObj.searchParams.set('utm_campaign', campaignName);
      }

      showResult(urlObj.toString());
    } catch {
      alert('সঠিক ওয়েবসাইট URL দিন (যেমন: https://example.com/offer)');
    }
  }

  // 5. Direct Call & Email Link Generator (strict validation + CRLF block)
  function toggleContactFields() {
    const isTel = contactTypeSelect.value === 'tel';
    telField.classList.toggle('hidden', !isTel);
    mailFields.classList.toggle('hidden', isTel);
    resultContainer.classList.add('hidden');
    copyStatus.textContent = '';
  }

  function generateContactLink() {
    if (contactTypeSelect.value === 'tel') {
      const rawPhone = document.getElementById('callNumber').value.trim();
      const safePhone = rawPhone.replace(/[^0-9+\-() ]/g, '').trim();

      if (!/^[+]?[0-9\-() ]{6,20}$/.test(safePhone) || !/[0-9]{6,}/.test(safePhone)) {
        alert('অবৈধ ফোন নম্বর! শুধুমাত্র বৈধ সংখ্যা ও +, -, () ব্যবহার করুন।');
        return;
      }

      const normalizedTel = safePhone.replace(/\s+/g, '');
      showResult(`tel:${normalizedTel}`);
      return;
    }

    const email = document.getElementById('mailTo').value.trim();
    const rawSubject = document.getElementById('mailSub').value.trim();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      alert('অবৈধ ইমেইল অ্যাড্রেস!');
      return;
    }

    const safeSubject = rawSubject.replace(/[\r\n\u0000-\u001F\u007F]/g, ' ').trim();
    let mailtoUrl = `mailto:${email}`;
    if (safeSubject) {
      mailtoUrl += `?subject=${encodeURIComponent(safeSubject)}`;
    }

    showResult(mailtoUrl);
  }

  // 6. Copy to Clipboard with fallback
  function fallbackCopy(text) {
    const tempInput = document.createElement('input');
    tempInput.value = text;
    tempInput.setAttribute('readonly', '');
    tempInput.style.position = 'fixed';
    tempInput.style.opacity = '0';
    document.body.appendChild(tempInput);
    tempInput.select();
    tempInput.setSelectionRange(0, text.length);

    let copied = false;
    try {
      copied = document.execCommand('copy');
    } catch {
      copied = false;
    }

    tempInput.remove();
    return copied;
  }

  function copyLink() {
    const val = finalLinkInput.value;
    if (!val) return;

    const onSuccess = () => {
      copyStatus.textContent = '✅ লিংক কপি হয়েছে!';
    };

    const onFallback = () => {
      if (fallbackCopy(val)) {
        onSuccess();
      } else {
        copyStatus.textContent = '⚠️ অটো-কপি ব্যর্থ হয়েছে; লিংকটি সিলেক্ট করে ম্যানুয়ালি কপি করুন।';
      }
    };

    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(val).then(onSuccess).catch(onFallback);
    } else {
      onFallback();
    }
  }

  // 7. Modals + Escape key support
  function openModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
      modal.classList.add('open');
    }
  }

  function closeAllModals() {
    document.querySelectorAll('.modal.open').forEach((modal) => {
      modal.classList.remove('open');
    });
  }

  document.querySelectorAll('[data-modal]').forEach((trigger) => {
    trigger.addEventListener('click', () => {
      openModal(trigger.getAttribute('data-modal'));
    });
  });

  document.querySelectorAll('[data-close]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetId = btn.getAttribute('data-close');
      const modal = document.getElementById(targetId);
      if (modal) {
        modal.classList.remove('open');
      }
    });
  });

  document.querySelectorAll('.modal').forEach((modal) => {
    modal.addEventListener('click', (event) => {
      if (event.target === modal) {
        modal.classList.remove('open');
      }
    });
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      closeAllModals();
    }
  });

  // Event listeners
  document.getElementById('btnWa').addEventListener('click', generateWhatsApp);
  document.getElementById('btnQr').addEventListener('click', generateQR);
  document.getElementById('btnQrDownload').addEventListener('click', downloadQR);
  document.getElementById('btnUtm').addEventListener('click', generateUTM);
  contactTypeSelect.addEventListener('change', toggleContactFields);
  document.getElementById('btnContact').addEventListener('click', generateContactLink);
  document.getElementById('btnCopy').addEventListener('click', copyLink);
});