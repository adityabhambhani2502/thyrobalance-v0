const CLINIC_NAME = "ThyroBalance Clinic";
const CLINIC_PHONE = "(555) 123-4567";

function buildReminderMessage(patientName: string, recheckDate: string): string {
  return (
    `Hi ${patientName}, this is a reminder that your next thyroid consultation ` +
    `is due on ${recheckDate}. Please contact ${CLINIC_NAME} at ${CLINIC_PHONE} ` +
    `to schedule your appointment. Thank you!`
  );
}

function buildReminderSubject(patientName: string, recheckDate: string): string {
  return `Reminder: Thyroid Consultation Due on ${recheckDate}`;
}

export function sendReminderEmail(
  patientEmail: string,
  patientName: string,
  recheckDate: string
): void {
  const subject = encodeURIComponent(buildReminderSubject(patientName, recheckDate));
  const body = encodeURIComponent(buildReminderMessage(patientName, recheckDate));
  window.open(`mailto:${patientEmail}?subject=${subject}&body=${body}`, "_blank");
}

export function sendReminderSMS(
  patientPhone: string,
  patientName: string,
  recheckDate: string
): void {
  const body = encodeURIComponent(buildReminderMessage(patientName, recheckDate));
  window.open(`sms:${patientPhone}?body=${body}`, "_blank");
}

export function sendReminderBoth(
  patientEmail: string,
  patientPhone: string,
  patientName: string,
  recheckDate: string
): void {
  if (patientEmail) {
    sendReminderEmail(patientEmail, patientName, recheckDate);
  }
  if (patientPhone) {
    setTimeout(() => {
      sendReminderSMS(patientPhone, patientName, recheckDate);
    }, 500);
  }
}
