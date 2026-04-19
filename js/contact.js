'use strict';

// ── EmailJS config ────────────────────────────────────────────────────────────
// 1. Go to https://www.emailjs.com/ and create a free account
// 2. Add a Gmail service → copy the Service ID below
// 3. Create a template (use the variables below) → copy Template ID
// 4. Copy your Public Key from Account > API Keys
const EMAILJS_PUBLIC_KEY  = 'N7CqrrD5dM-cs1wyM';
const EMAILJS_SERVICE_ID  = 'service_w3vxq8d';
const EMAILJS_TEMPLATE_ID = 'template_yqo43os';

// ── Modal open / close ────────────────────────────────────────────────────────
function openContactModal() {
  const modal = document.getElementById('contact-modal');
  if (!modal) return;
  modal.classList.add('open');
  document.body.style.overflow = 'hidden';
  // reset form
  modal.querySelector('form').reset();
  showStep(1);
  clearErrors();
  hideSuccess();
}

function closeContactModal() {
  const modal = document.getElementById('contact-modal');
  if (!modal) return;
  modal.classList.remove('open');
  document.body.style.overflow = '';
}

// ── Field definitions ─────────────────────────────────────────────────────────
const FIELDS = [
  { id: 'cf-name',        label: 'Full Name',             type: 'text',     required: true  },
  { id: 'cf-email',       label: 'Email Address',         type: 'email',    required: true  },
  { id: 'cf-company',     label: 'Company / Brand',       type: 'text',     required: true  },
  { id: 'cf-project-type',label: 'Type of Project',       type: 'select',   required: true,
    options: ['Creative Marketing', 'Brand Identity & Design', 'Photo Production',
              'Video Production', 'Digital / Physical Media', 'Full Service', 'Other'] },
  { id: 'cf-description', label: 'Project Description',   type: 'textarea', required: true,
    placeholder: 'Tell us about the project — goals, deliverables, vision...' },
  { id: 'cf-timeline',    label: 'Timeline / Deadline',   type: 'text',     required: true,
    placeholder: 'e.g. Launch by June 2025, 8-week turnaround...' },
  { id: 'cf-budget',      label: 'Budget Range',          type: 'select',   required: true,
    options: ['Under $2,500', '$2,500 – $5,000', '$5,000 – $10,000',
              '$10,000 – $25,000', '$25,000+', 'Let\'s discuss'] },
  { id: 'cf-notes',       label: 'Anything Else?',        type: 'textarea', required: false,
    placeholder: 'References, constraints, how you found us...' },
];

// ── Validate ──────────────────────────────────────────────────────────────────
function validateAll() {
  let valid = true;
  clearErrors();
  FIELDS.forEach(f => {
    if (!f.required) return;
    const el = document.getElementById(f.id);
    if (!el) return;
    const val = el.value.trim();
    if (!val) {
      showError(el, 'This field is required.');
      valid = false;
    } else if (f.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val)) {
      showError(el, 'Please enter a valid email address.');
      valid = false;
    }
  });
  return valid;
}

function showError(el, msg) {
  el.classList.add('cf-error');
  const err = el.parentElement.querySelector('.cf-error-msg');
  if (err) err.textContent = msg;
}

function clearErrors() {
  document.querySelectorAll('.cf-error').forEach(el => el.classList.remove('cf-error'));
  document.querySelectorAll('.cf-error-msg').forEach(el => el.textContent = '');
}

// ── Submit ────────────────────────────────────────────────────────────────────
async function submitContactForm(e) {
  e.preventDefault();
  if (!validateAll()) return;

  const btn = document.getElementById('cf-submit');
  btn.disabled = true;
  btn.textContent = 'SENDING...';

  const get = id => (document.getElementById(id) || {}).value || '';

  const formData = {
    from_name:    get('cf-name'),
    from_email:   get('cf-email'),
    company:      get('cf-company'),
    project_type: get('cf-project-type'),
    description:  get('cf-description'),
    timeline:     get('cf-timeline'),
    budget:       get('cf-budget'),
    notes:        get('cf-notes') || 'N/A',
  };

  // Get AI summary — fire and don't block if the server is unreachable
  let ai_summary = '';
  try {
    const r = await fetch('http://localhost:3001/api/contact/summarize', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(formData),
    });
    const data = await r.json();
    ai_summary = data.summary || '';
  } catch (_) {
    // analytics server not running — send without summary, no problem
  }

  const templateParams = {
    ...formData,
    to_email:  'newyorkzoology@gmail.com',
    ai_summary: ai_summary || '(AI summary unavailable — analytics server offline)',
  };

  try {
    await emailjs.send(EMAILJS_SERVICE_ID, EMAILJS_TEMPLATE_ID, templateParams, EMAILJS_PUBLIC_KEY);
    // Fire GA4 conversion event
    if (typeof gtag === 'function') {
      gtag('event', 'contact_form_submit', {
        event_category: 'lead',
        project_type:   get('cf-project-type'),
        budget_range:   get('cf-budget'),
      });
    }
    showSuccess();
  } catch (err) {
    btn.disabled = false;
    btn.textContent = 'SUBMIT';
    const errBox = document.getElementById('cf-submit-error');
    if (errBox) errBox.textContent = 'Something went wrong. Please email us directly at newyorkzoology@gmail.com';
  }
}

function showSuccess() {
  document.getElementById('cf-form-wrap').style.display = 'none';
  document.getElementById('cf-success').style.display = 'flex';
}

function hideSuccess() {
  const s = document.getElementById('cf-success');
  const f = document.getElementById('cf-form-wrap');
  if (s) s.style.display = 'none';
  if (f) f.style.display = '';
}

// ── Step UI (optional progress feel) ─────────────────────────────────────────
function showStep(n) {
  // no multi-step needed — single scrollable form
}

// ── Build modal HTML ──────────────────────────────────────────────────────────
function buildModal() {
  if (document.getElementById('contact-modal')) return;

  function fieldHTML(f) {
    let input = '';
    if (f.type === 'select') {
      const opts = f.options.map(o => `<option value="${o}">${o}</option>`).join('');
      input = `<select id="${f.id}" name="${f.id}"${f.required ? ' required' : ''}><option value="" disabled selected>Select one</option>${opts}</select>`;
    } else if (f.type === 'textarea') {
      input = `<textarea id="${f.id}" name="${f.id}" rows="3" placeholder="${f.placeholder || ''}"${f.required ? ' required' : ''}></textarea>`;
    } else {
      input = `<input type="${f.type}" id="${f.id}" name="${f.id}" placeholder="${f.placeholder || ''}"${f.required ? ' required' : ''} />`;
    }
    const req = f.required ? '<span class="cf-req">*</span>' : '';
    return `
      <div class="cf-field">
        <label for="${f.id}">${f.label}${req}</label>
        ${input}
        <span class="cf-error-msg"></span>
      </div>`;
  }

  const modal = document.createElement('div');
  modal.id = 'contact-modal';
  modal.setAttribute('role', 'dialog');
  modal.setAttribute('aria-modal', 'true');
  modal.setAttribute('aria-label', 'Contact Form');
  modal.innerHTML = `
    <div class="cf-backdrop"></div>
    <div class="cf-panel">
      <button class="cf-close" aria-label="Close">&times;</button>
      <div id="cf-form-wrap">
        <div class="cf-header">
          <h2>LET'S WORK</h2>
          <p>Fill out the form below and we'll be in touch.</p>
        </div>
        <form id="cf-form" novalidate>
          ${FIELDS.map(fieldHTML).join('')}
          <p class="cf-required-note">* Required fields</p>
          <button type="submit" id="cf-submit">SUBMIT</button>
          <p id="cf-submit-error" class="cf-submit-error"></p>
        </form>
      </div>
      <div id="cf-success" style="display:none;">
        <div class="cf-success-inner">
          <h2>RECEIVED.</h2>
          <p>Thanks for reaching out. We'll review your project and get back to you shortly.</p>
          <button class="cf-close-success">CLOSE</button>
        </div>
      </div>
    </div>`;

  document.body.appendChild(modal);

  // events
  modal.querySelector('.cf-backdrop').addEventListener('click', closeContactModal);
  modal.querySelector('.cf-close').addEventListener('click', closeContactModal);
  modal.querySelector('.cf-close-success').addEventListener('click', closeContactModal);
  modal.querySelector('#cf-form').addEventListener('submit', submitContactForm);

  // clear error on input
  FIELDS.forEach(f => {
    const el = document.getElementById(f.id);
    if (el) el.addEventListener('input', () => {
      el.classList.remove('cf-error');
      const err = el.parentElement.querySelector('.cf-error-msg');
      if (err) err.textContent = '';
    });
  });
}

// ── Wire up "WORK WITH US" email link ─────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  buildModal();

  document.querySelectorAll('a[href^="mailto:"]').forEach(link => {
    link.addEventListener('click', e => {
      e.preventDefault();
      openContactModal();
    });
  });
});
