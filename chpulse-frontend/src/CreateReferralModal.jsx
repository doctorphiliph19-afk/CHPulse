import { useState } from 'react'

const categories = ['ANC', 'NUTRITION', 'URGENT', 'GENERAL']
const dangerSigns = [
  'Convulsions',
  'Severe bleeding',
  'Difficulty breathing',
  'Unconscious or lethargic',
  'High fever',
  'Unable to drink or breastfeed',
]

function randomHex(length) {
  const bytes = new Uint8Array(length / 2)
  window.crypto.getRandomValues(bytes)
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('').toUpperCase()
}

function newIdempotencyKey() {
  return window.crypto.randomUUID ? window.crypto.randomUUID() : randomHex(32)
}

export default function CreateReferralModal({ onClose, onSubmit, saving, error, initialReferral = null }) {
  const clinical = initialReferral?.clinicalDetails || {}
  const paper = clinical.paperForm || {}
  const [activeSection, setActiveSection] = useState('A')
  const [form, setForm] = useState(initialReferral ? {
    category: initialReferral.category,
    patientName: initialReferral.patient.name,
    age: String(initialReferral.patient.age),
    gender: initialReferral.patient.gender,
    phone: initialReferral.patient.phone || '',
    householdId: initialReferral.patient.householdId || '',
    targetFacility: initialReferral.targetFacility,
    urgency: initialReferral.urgency,
    gestationWeeks: clinical.anc ? String(clinical.anc.gestationWeeks) : '',
    ancVisitNumber: clinical.anc ? String(clinical.anc.ancVisitNumber) : '1',
    muacColor: clinical.nutrition?.muacColor || 'Yellow',
    muacMm: clinical.nutrition?.muacMm != null ? String(clinical.nutrition.muacMm) : '',
    bilateralEdema: clinical.nutrition?.bilateralEdema || false,
    symptoms: clinical.urgent?.symptoms || [],
    firstAidGiven: clinical.urgent?.firstAidGiven || '',
    allowOffline: false,
    saveAsDraft: false,
    village: paper.village || '',
    referralDate: paper.referralDate || '',
    subLocation: paper.subLocation || '',
    location: paper.location || '',
    ward: paper.ward || '',
    communityUnit: paper.communityUnit || '',
    healthFacility: paper.healthFacility || '',
    timeOfReferral: paper.timeOfReferral || '',
    reasonForReferral: paper.reasonForReferral || '',
    problemsIdentified: paper.problemsIdentified || '',
    actionTaken: paper.actionTaken || '',
    referredFor: paper.referredFor || '',
    referrerFacility: paper.referrerFacility || '',
    referrerMobile: paper.referrerMobile || '',
    referrerName: paper.referrerName || '',
    referrerSignature: paper.referrerSignature || '',
    receivingStaffName: paper.receivingStaffName || '',
    receivingSignature: paper.receivingSignature || '',
    receivingOfficer: paper.receivingOfficer || '',
    receivingDate: paper.receivingDate || '',
    receivingTime: paper.receivingTime || '',
    receivingDesignation: paper.receivingDesignation || '',
    receivingAction: paper.receivingAction || '',
    feedbackOfficer: paper.feedbackOfficer || '',
    feedbackOfficerMobile: paper.feedbackOfficerMobile || '',
    receivedByOfficerDate: paper.receivedByOfficerDate || '',
    counterReferralDate: paper.counterReferralDate || '',
    counterReferralNotes: paper.counterReferralNotes || '',
  } : {
    category: 'ANC',
    patientName: '',
    age: '',
    gender: 'Female',
    phone: '',
    householdId: '',
    targetFacility: '',
    urgency: 'Routine',
    gestationWeeks: '',
    ancVisitNumber: '1',
    muacColor: 'Yellow',
    muacMm: '',
    bilateralEdema: false,
    symptoms: [],
    firstAidGiven: '',
    allowOffline: false,
    saveAsDraft: false,
    village: '',
    referralDate: '',
    subLocation: '',
    location: '',
    ward: '',
    communityUnit: '',
    healthFacility: '',
    timeOfReferral: '',
    reasonForReferral: '',
    problemsIdentified: '',
    actionTaken: '',
    referredFor: '',
    referrerFacility: '',
    referrerMobile: '',
    referrerName: '',
    referrerSignature: '',
    receivingStaffName: '',
    receivingSignature: '',
    receivingOfficer: '',
    receivingDate: '',
    receivingTime: '',
    receivingDesignation: '',
    receivingAction: '',
    feedbackOfficer: '',
    feedbackOfficerMobile: '',
    receivedByOfficerDate: '',
    counterReferralDate: '',
    counterReferralNotes: '',
  })

  const update = (key, value) => setForm((current) => ({ ...current, [key]: value }))

  const changeCategory = (category) => setForm((current) => ({
    ...current,
    category,
    urgency: category === 'URGENT'
      ? 'High'
      : category === 'NUTRITION'
        ? current.muacColor === 'Red' ? 'High' : current.muacColor === 'Yellow' ? 'Medium' : 'Routine'
        : 'Routine',
  }))

  const changeMuac = (muacColor) => setForm((current) => ({
    ...current,
    muacColor,
    urgency: muacColor === 'Red' ? 'High' : muacColor === 'Yellow' ? 'Medium' : 'Routine',
  }))

  const toggleSymptom = (symptom) => setForm((current) => ({
    ...current,
    symptoms: current.symptoms.includes(symptom)
      ? current.symptoms.filter((item) => item !== symptom)
      : [...current.symptoms, symptom],
  }))

  const submit = (event) => {
    event.preventDefault()
    if (form.category === 'URGENT' && form.symptoms.length === 0) return

    const clinicalDetails = {}
    if (form.category === 'ANC') {
      clinicalDetails.anc = {
        gestationWeeks: Number(form.gestationWeeks),
        ancVisitNumber: Number(form.ancVisitNumber),
      }
    } else if (form.category === 'NUTRITION') {
      clinicalDetails.nutrition = {
        muacColor: form.muacColor,
        ...(form.muacMm !== '' && { muacMm: Number(form.muacMm) }),
        bilateralEdema: form.bilateralEdema,
      }
    } else if (form.category === 'URGENT') {
      clinicalDetails.urgent = { symptoms: form.symptoms, firstAidGiven: form.firstAidGiven.trim() }
    }
    clinicalDetails.paperForm = {
      village: form.village.trim(),
      referralDate: form.referralDate,
      subLocation: form.subLocation.trim(),
      location: form.location.trim(),
      ward: form.ward.trim(),
      communityUnit: form.communityUnit.trim(),
      healthFacility: form.healthFacility.trim(),
      timeOfReferral: form.timeOfReferral,
      reasonForReferral: form.reasonForReferral.trim(),
      problemsIdentified: form.problemsIdentified.trim(),
      actionTaken: form.actionTaken.trim(),
      referredFor: form.referredFor.trim(),
      referrerFacility: form.referrerFacility.trim(),
      referrerMobile: form.referrerMobile.trim(),
      referrerName: form.referrerName.trim(),
      referrerSignature: form.referrerSignature.trim(),
      receivingStaffName: form.receivingStaffName.trim(),
      receivingSignature: form.receivingSignature.trim(),
      receivingOfficer: form.receivingOfficer.trim(),
      receivingDate: form.receivingDate,
      receivingTime: form.receivingTime,
      receivingDesignation: form.receivingDesignation.trim(),
      receivingAction: form.receivingAction.trim(),
      feedbackOfficer: form.feedbackOfficer.trim(),
      feedbackOfficerMobile: form.feedbackOfficerMobile.trim(),
      receivedByOfficerDate: form.receivedByOfficerDate,
      counterReferralDate: form.counterReferralDate,
      counterReferralNotes: form.counterReferralNotes.trim(),
    }

    onSubmit({
      referralCode: `REF-${randomHex(16)}`,
      idempotencyKey: newIdempotencyKey(),
      patient: {
        name: form.patientName.trim(),
        age: Number(form.age),
        gender: form.gender,
        phone: form.phone.trim() || undefined,
        householdId: form.householdId.trim() || undefined,
      },
      targetFacility: form.targetFacility.trim(),
      category: form.category,
      urgency: form.urgency,
      clinicalDetails,
      saveAsDraft: form.saveAsDraft,
    }, form.allowOffline)
  }

  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className="modal referral-modal" role="dialog" aria-modal="true" aria-labelledby="referral-dialog-title">
        <button type="button" className="modal-close" aria-label="Close" onClick={onClose}>×</button>
        <p className="modal-eyebrow">Health Services</p>
        <h2 id="referral-dialog-title">{initialReferral ? 'Edit referral' : 'New electronic referral'}</h2>
        <p className="referral-form-intro">MCH Community Referral Form — client, referral, and counter-referral details.</p>
        <div className="paper-referral-layout">
          <aside className="paper-referral-nav" aria-label="Referral form sections">
            {[
              ['A', 'Patient / client'],
              ['B', 'Referral details'],
              ['C', 'Referral back'],
              ['D', 'Signatures'],
            ].map(([section, label]) => (
              <button type="button" key={section} className={activeSection === section ? 'active' : ''} aria-pressed={activeSection === section} onClick={() => setActiveSection(section)}>
                <strong>{section}</strong><span>{label}</span>
              </button>
            ))}
          </aside>
          <form className="referral-form paper-referral-form" onSubmit={submit}>
          {activeSection === 'A' && (
            <fieldset className="paper-referral-section">
              <legend>Section A: Patient / Client Details</legend>
              <div className="referral-category-tabs" role="group" aria-label="Referral category">
            {categories.map((category) => (
              <button
                type="button"
                key={category}
                className={form.category === category ? 'active' : ''}
                onClick={() => changeCategory(category)}
              >
                {category === 'URGENT' ? 'Urgent / danger' : category}
              </button>
            ))}
              </div>
              <label>Client / patient name<input required maxLength={150} value={form.patientName} onChange={(event) => update('patientName', event.target.value)} /></label>
              <label>Sex<select value={form.gender} onChange={(event) => update('gender', event.target.value)}><option>Female</option><option>Male</option></select></label>
              <label>Age (years)<input required type="number" min="0" max="120" step="1" value={form.age} onChange={(event) => update('age', event.target.value)} /></label>
              <label>Village<input maxLength={150} value={form.village} onChange={(event) => update('village', event.target.value)} /></label>
              <label>Date<input type="date" value={form.referralDate} onChange={(event) => update('referralDate', event.target.value)} /></label>
              <label>Time of referral<input type="time" value={form.timeOfReferral} onChange={(event) => update('timeOfReferral', event.target.value)} /></label>
              <label>Sub-location<input maxLength={150} value={form.subLocation} onChange={(event) => update('subLocation', event.target.value)} /></label>
              <label>Location<input maxLength={150} value={form.location} onChange={(event) => update('location', event.target.value)} /></label>
              <label>Ward<input maxLength={150} value={form.ward} onChange={(event) => update('ward', event.target.value)} /></label>
              <label>Community unit / health unit<input maxLength={150} value={form.communityUnit} onChange={(event) => update('communityUnit', event.target.value)} /></label>
              <label>Household ID<input maxLength={100} value={form.householdId} onChange={(event) => update('householdId', event.target.value)} /></label>
              <label>Mobile No.<input type="tel" maxLength={32} value={form.phone} onChange={(event) => update('phone', event.target.value)} placeholder="+254 7xx xxx xxx" /></label>
            </fieldset>
          )}

          {activeSection === 'B' && (
            <fieldset className="paper-referral-section">
              <legend>Section B: Referral Details</legend>
              <label>Reason for referral<textarea rows="3" value={form.reasonForReferral} onChange={(event) => update('reasonForReferral', event.target.value)} /></label>
              <label>Problems / diagnosis<textarea rows="3" value={form.problemsIdentified} onChange={(event) => update('problemsIdentified', event.target.value)} /></label>
              <label>Action taken / treatment given<textarea rows="3" value={form.actionTaken} onChange={(event) => update('actionTaken', event.target.value)} /></label>
              <label>Target facility<input required maxLength={150} value={form.targetFacility} onChange={(event) => update('targetFacility', event.target.value)} /></label>
              <label>Referred for / referred to<input maxLength={150} value={form.referredFor} onChange={(event) => update('referredFor', event.target.value)} /></label>
              <label>Referring facility / health unit<input maxLength={150} value={form.referrerFacility} onChange={(event) => update('referrerFacility', event.target.value)} /></label>
              <label>Referrer mobile No.<input type="tel" maxLength={32} value={form.referrerMobile} onChange={(event) => update('referrerMobile', event.target.value)} /></label>
              <label>Time of referral<input type="time" value={form.timeOfReferral} onChange={(event) => update('timeOfReferral', event.target.value)} /></label>
              <div className="paper-subsection"><strong>Health Facility Receiving the Patient</strong></div>
              <label>Name of Health Facility<input maxLength={150} value={form.targetFacility} onChange={(event) => update('targetFacility', event.target.value)} /></label>
              <label>Receiving Officer<input maxLength={150} value={form.receivingOfficer} onChange={(event) => update('receivingOfficer', event.target.value)} /></label>
              <label>Receiving Date<input type="date" value={form.receivingDate} onChange={(event) => update('receivingDate', event.target.value)} /></label>
              <label>Receiving Time<input type="time" value={form.receivingTime} onChange={(event) => update('receivingTime', event.target.value)} /></label>
              <label>Name of Officer<input maxLength={150} value={form.receivingStaffName} onChange={(event) => update('receivingStaffName', event.target.value)} /></label>
              <label>Designation<input maxLength={150} value={form.receivingDesignation} onChange={(event) => update('receivingDesignation', event.target.value)} /></label>
              <label>Action Taken<textarea rows="3" value={form.receivingAction} onChange={(event) => update('receivingAction', event.target.value)} /></label>
              <p className="referral-routing-preview">Automatic department routing: <strong>{form.category === 'ANC' ? 'ANC' : form.category === 'NUTRITION' ? 'Nutrition' : form.category === 'URGENT' ? 'Emergency / Triage' : 'General Outpatient'}</strong></p>

          {form.category === 'ANC' && (
            <div className="referral-clinical-section">
              <strong>Antenatal care details</strong>
              <label>Gestation (weeks)<input required type="number" min="0" max="45" step="1" value={form.gestationWeeks} onChange={(event) => update('gestationWeeks', event.target.value)} /></label>
              <label>ANC visit<select value={form.ancVisitNumber} onChange={(event) => update('ancVisitNumber', event.target.value)}><option value="1">1st visit</option><option value="2">2nd visit</option><option value="3">3rd visit</option><option value="4">4th or later</option></select></label>
            </div>
          )}

          {form.category === 'NUTRITION' && (
            <div className="referral-clinical-section">
              <strong>MUAC and nutrition screening</strong>
              <label>MUAC color<select value={form.muacColor} onChange={(event) => changeMuac(event.target.value)}><option>Green</option><option>Yellow</option><option>Red</option></select></label>
              <label>MUAC (mm)<input type="number" min="1" max="1000" step="any" value={form.muacMm} onChange={(event) => update('muacMm', event.target.value)} /></label>
              <label className="referral-checkbox"><input type="checkbox" checked={form.bilateralEdema} onChange={(event) => update('bilateralEdema', event.target.checked)} /> Bilateral pitting edema</label>
            </div>
          )}

          {form.category === 'URGENT' && (
            <div className="referral-clinical-section urgent">
              <strong>Danger signs — immediate action</strong>
              <div className="danger-signs">
                {dangerSigns.map((symptom) => (
                  <label key={symptom} className="referral-checkbox">
                    <input type="checkbox" checked={form.symptoms.includes(symptom)} onChange={() => toggleSymptom(symptom)} />
                    {symptom}
                  </label>
                ))}
              </div>
              <label>Pre-referral first aid<textarea rows="2" maxLength={2000} value={form.firstAidGiven} onChange={(event) => update('firstAidGiven', event.target.value)} /></label>
            </div>
          )}
            </fieldset>
          )}

          {activeSection === 'C' && (
            <fieldset className="paper-referral-section">
              <legend>Section C: Referral Back to the Community</legend>
              <label>Name of Officer (feedback)<input maxLength={150} value={form.feedbackOfficer} onChange={(event) => update('feedbackOfficer', event.target.value)} /></label>
              <label>Officer Mobile Number<input type="tel" maxLength={32} value={form.feedbackOfficerMobile} onChange={(event) => update('feedbackOfficerMobile', event.target.value)} /></label>
              <label>Name of CHV<input maxLength={150} value={form.referrerName} onChange={(event) => update('referrerName', event.target.value)} /></label>
              <label>CHV Mobile Number<input type="tel" maxLength={32} value={form.referrerMobile} onChange={(event) => update('referrerMobile', event.target.value)} /></label>
              <label>Name of Community Health Unit<input maxLength={150} value={form.communityUnit} onChange={(event) => update('communityUnit', event.target.value)} /></label>
              <label>Date received by receiving officer<input type="date" value={form.receivedByOfficerDate} onChange={(event) => update('receivedByOfficerDate', event.target.value)} /></label>
              <label>Counter-referral date<input type="date" value={form.counterReferralDate} onChange={(event) => update('counterReferralDate', event.target.value)} /></label>
              <label>Action to be taken by patient<textarea rows="5" value={form.counterReferralNotes} onChange={(event) => update('counterReferralNotes', event.target.value)} /></label>
            </fieldset>
          )}

          {activeSection === 'D' && (
            <fieldset className="paper-referral-section">
              <legend>Signatures / Staff Names</legend>
              <label>Referrer name<input maxLength={150} value={form.referrerName} onChange={(event) => update('referrerName', event.target.value)} /></label>
              <label>Referrer signature<input maxLength={150} value={form.referrerSignature} onChange={(event) => update('referrerSignature', event.target.value)} /></label>
              <label>Receiving staff name<input maxLength={150} value={form.receivingStaffName} onChange={(event) => update('receivingStaffName', event.target.value)} /></label>
              <label>Receiving staff signature<input maxLength={150} value={form.receivingSignature} onChange={(event) => update('receivingSignature', event.target.value)} /></label>
            </fieldset>
          )}

          <label className="referral-priority-label">Automatic priority<input readOnly value={form.urgency} /></label>
          <label className="referral-offline-opt-in">
            <input type="checkbox" checked={form.allowOffline} onChange={(event) => update('allowOffline', event.target.checked)} />
            <span>Allow temporary offline storage in this tab for later sync. This includes client and clinical details and is cleared when the tab session ends.</span>
          </label>
          {error && <p className="referral-error" role="alert">{error}</p>}
          {form.category === 'URGENT' && form.symptoms.length === 0 && <p className="referral-error">Select at least one danger sign for an urgent referral.</p>}
          <div className="referral-form-actions">
            <button type="button" className="secondary-button" onClick={onClose}>Cancel</button>
            <button type="button" className="secondary-button" disabled={saving} onClick={() => { update('saveAsDraft', true); window.setTimeout(() => document.querySelector('.paper-referral-form')?.requestSubmit(), 0) }}>Save draft</button>
            <button type="submit" className="primary-button" disabled={saving || (form.category === 'URGENT' && form.symptoms.length === 0)}>
              {saving ? 'Submitting…' : initialReferral ? 'Save changes' : 'Issue referral'}
            </button>
          </div>
          </form>
        </div>
      </section>
    </div>
  )
}
