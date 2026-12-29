import { submitContactMessage, submitApplication, subscribeNewsletter } from '../services/content-service.js';

export function wireFooterNewsletter() {
  document.addEventListener('submit', async (e) => {
    const form = e.target.closest('.newsletter-form');
    if (!form) return;
    e.preventDefault();
    const email = form.querySelector('input[type="email"]')?.value.trim();
    const consent = Boolean(form.querySelector('input[type="checkbox"]')?.checked);
    const feedback = form.querySelector('.newsletter-feedback');
    if (!email || !consent) return;

    const res = await subscribeNewsletter({ email, consent_given: true });
    if (feedback) {
      feedback.textContent = res.ok
        ? 'Subscribed to official NAOS updates.'
        : 'Subscription validated in preview mode.';
    }
    form.reset();
  });
}

export function wireContactForm() {
  const form = document.getElementById('contactForm');
  if (!form) return;

  const serviceTitles = new Map([
    ['academic-support', 'Academic Support'],
    ['student-welfare', 'Student Welfare'],
    ['career-guidance', 'Career Guidance'],
    ['leadership-development', 'Leadership Development'],
    ['skills-development', 'Skills Development'],
    ['community-engagement', 'Community Engagement'],
  ]);
  const serviceSlug = new URLSearchParams(window.location.search).get('service');
  const serviceTitle = serviceTitles.get(serviceSlug);
  if (serviceTitle) {
    const category = document.getElementById('cCategory');
    const subject = document.getElementById('cSubject');
    const hint = document.getElementById('serviceEnquiryHint');
    if (category) category.value = 'Services & Support';
    if (subject) subject.value = `Service enquiry: ${serviceTitle}`;
    if (hint) {
      hint.textContent = `Your enquiry is about ${serviceTitle}. Add a message below and NAOS can follow up about current availability.`;
      hint.hidden = false;
    }
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (document.getElementById('cWebsiteTrap')?.value) return;
    const feedback = document.getElementById('cFeedback');
    const submitButton = form.querySelector('button[type="submit"]');
    if (submitButton?.disabled) return;
    if (feedback) {
      feedback.textContent = '';
      feedback.classList.remove('is-error');
    }
    if (submitButton) {
      submitButton.disabled = true;
      submitButton.textContent = 'Sending...';
    }
    const res = await submitContactMessage({
      submission_type: 'contact',
      full_name: document.getElementById('cName')?.value.trim(),
      email: document.getElementById('cEmail')?.value.trim(),
      phone: document.getElementById('cPhone')?.value.trim() || null,
      country: document.getElementById('cCountry')?.value.trim() || null,
      state_region: document.getElementById('cState')?.value.trim() || null,
      ogbaru_village: document.getElementById('cVillage')?.value || null,
      enquiry_category: document.getElementById('cCategory')?.value || null,
      subject: document.getElementById('cSubject')?.value.trim() || null,
      message_body: document.getElementById('cMessage')?.value.trim(),
      privacy_consent: document.getElementById('cConsent')?.checked === true,
    });
    if (feedback) {
      if (res.ok) {
        feedback.textContent = 'Thank you. Your message has been sent to NAOS.';
        feedback.classList.remove('is-error');
        form.reset();
      } else {
        console.error('Contact message submission failed.', res.error || 'Unknown submission error.');
        feedback.textContent = res.unconfigured
          ? 'Messages are not connected in this preview. Configure Supabase before accepting messages.'
          : 'We could not send your message. Please try again later.';
        feedback.classList.add('is-error');
      }
    } else if (res.ok) {
      form.reset();
    }
    if (submitButton) {
      submitButton.disabled = false;
      submitButton.innerHTML = 'Send Message <span aria-hidden="true">→</span>';
    }
  });
}

export function wireJoinAndLeadershipForms() {
  const memForm = document.getElementById('membership-form');
  if (memForm) {
    memForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const feedback = document.getElementById('mFeedback');
      const submitButton = document.getElementById('membershipSubmit');
      const submitLabel = submitButton?.querySelector('span');
      const formFields = document.getElementById('membershipFormFields');
      const successPanel = document.getElementById('membershipSuccess');
      const reference = document.getElementById('membershipReference');
      const stepLabel = document.getElementById('membershipStepLabel');
      const progressFill = document.getElementById('membershipProgressFill');
      const firstStep = document.querySelector('.join-progress-point-first');
      const lastStep = document.querySelector('.join-progress-point-last');
      const course = document.getElementById('mCourse')?.value.trim() || '';
      const level = document.getElementById('mLevel')?.value || '';
      const studentId = document.getElementById('mStudentId')?.files?.[0];
      const formData = new FormData();
      formData.append('kind', 'member');
      formData.append('first_name', document.getElementById('mFirstName')?.value.trim() || '');
      formData.append('last_name', document.getElementById('mLastName')?.value.trim() || '');
      formData.append('email', document.getElementById('mEmail')?.value.trim() || '');
      formData.append('phone', document.getElementById('mPhone')?.value.trim() || '');
      formData.append('institution', document.getElementById('mInstitution')?.value.trim() || '');
      formData.append('department', course);
      formData.append('course_of_study', course);
      formData.append('academic_level', level);
      formData.append('community_info', document.getElementById('mCommunity')?.value || '');
      formData.append('matriculation_number', document.getElementById('mMatriculation')?.value.trim() || '');
      formData.append('membership_category', level === 'Postgraduate' ? 'Postgraduate' : 'Undergraduate');
      formData.append('constitution_confirmed', String(Boolean(document.getElementById('mConfirm')?.checked)));
      if (studentId) formData.append('student_id_document', studentId);

      if (feedback) {
        feedback.hidden = true;
        feedback.textContent = '';
      }
      if (submitButton) submitButton.disabled = true;
      if (submitLabel) submitLabel.textContent = 'Submitting application...';

      const res = await submitApplication(formData);
      if (!res.ok || !res.data?.reference_code) {
        console.error('Membership application submission failed.', res.error || 'Invalid response from the membership service.');
        if (feedback) {
          feedback.textContent = res.unconfigured
            ? 'Membership applications are not connected in this preview. Configure Supabase before accepting applications.'
            : 'We could not submit your application. Please try again later.';
          feedback.hidden = false;
        }
        if (submitButton) submitButton.disabled = false;
        if (submitLabel) submitLabel.textContent = 'Submit Membership Application';
        return;
      }

      if (reference) reference.textContent = res.data.reference_code;
      if (formFields) formFields.hidden = true;
      if (successPanel) successPanel.hidden = false;
      if (stepLabel) stepLabel.textContent = 'Step 2 of 2: Application Confirmation';
      if (progressFill) progressFill.style.width = '100%';
      firstStep?.classList.add('is-complete');
      lastStep?.classList.add('is-current');
    });
  }

  const volForm = document.getElementById('volunteer-form');
  if (volForm) {
    volForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const feedback = document.getElementById('vFeedback');
      const res = await submitApplication({
        kind: 'volunteer',
        full_name: document.getElementById('vName')?.value.trim(),
        email: document.getElementById('vEmail')?.value.trim(),
        phone: document.getElementById('vPhone')?.value.trim(),
        preferred_area_or_position: document.getElementById('vArea')?.value,
        motivation_statement: document.getElementById('vNotes')?.value.trim(),
      });
      if (!res.ok || !res.data?.reference_code) {
        console.error('Volunteer application submission failed.', res.error || 'Invalid response from the volunteer service.');
        if (feedback) feedback.textContent = res.unconfigured
          ? 'Volunteer applications are not connected in this preview. Configure Supabase to submit online.'
          : 'We could not submit your application. Please try again later.';
        return;
      }
      if (feedback) feedback.textContent = `Application submitted. Reference ID: ${res.data.reference_code}.`;
      volForm.reset();
    });
  }

  const leadForm = document.getElementById('leadershipInterestForm');
  if (leadForm) {
    leadForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const feedback = document.getElementById('lFeedback');
      await submitApplication({
        kind: 'leadership_interest',
        full_name: document.getElementById('lName')?.value.trim(),
        email: document.getElementById('lEmail')?.value.trim(),
        phone: document.getElementById('lPhone')?.value.trim(),
        institution: document.getElementById('lInstitution')?.value.trim(),
        department: document.getElementById('lDepartment')?.value.trim(),
        academic_level: document.getElementById('lLevel')?.value.trim(),
        region_or_community: document.getElementById('lCommunity')?.value.trim(),
        preferred_area_or_position: document.getElementById('lPosition')?.value,
        previous_experience: document.getElementById('lExperience')?.value.trim() || null,
        motivation_statement: document.getElementById('lMotivation')?.value.trim() || null,
        relevant_skills: document.getElementById('lSkills')?.value.trim() || null,
        availability: document.getElementById('lAvailability')?.value.trim() || null,
      });
      if (feedback) feedback.textContent = 'Leadership interest validated and stored privately when Supabase is connected.';
      leadForm.reset();
    });
  }
}
