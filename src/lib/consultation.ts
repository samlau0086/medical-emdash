export const serviceOptions = [
  "Dental & Oral Care",
  "Health Checkup",
  "Traditional Chinese Medicine",
  "Ophthalmology",
  "Reproductive Medicine",
  "Innovative Medicine",
  "Wellness & Cultural Experiences",
  "Other"
];

export const stayOptions = [
  "1–3 days",
  "4–7 days",
  "8–14 days",
  "15–30 days",
  "More than 30 days",
  "Not decided yet"
];

export const purposeOptions = [
  "Medical Trip",
  "Health Checkup",
  "Medical & Wellness Trip",
  "Wellness & Cultural Retreat",
  "Other",
  "Not decided yet"
];

export function validateInquiry(form: FormData) {
  const read = (key: string) => String(form.get(key) ?? "").trim();
  const email = read("email").toLowerCase();
  const service = read("service");
  const stay = read("stay");
  const purpose = read("purpose");
  const message = read("message");
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { error: "Enter a valid email address." } as const;
  }
  if ((service && !serviceOptions.includes(service)) ||
      (stay && !stayOptions.includes(stay)) ||
      (purpose && !purposeOptions.includes(purpose))) {
    return { error: "Select a valid service, stay duration and trip purpose." } as const;
  }
  if (message.length > 2000) {
    return { error: "Keep your description within 2,000 characters." } as const;
  }
  if (read("email_consent") !== "yes") {
    return { error: "Please agree to be contacted by email before submitting." } as const;
  }
  return { value: { email, service, stay, purpose, message } } as const;
}
