// A made-up company. Shares and pay are invented to look plausible. They are not market figures.
// A share says how common something is compared with the others: 40 is twice as common as 20.

// localPay is what a country pays, in its own currency, for a job that pays one dollar in the United States.
export const countryShares = [
  { country: 'India', share: 40, localPay: 16 },
  { country: 'United States', share: 25, localPay: 1 },
  { country: 'United Kingdom', share: 12, localPay: 0.5 },
  { country: 'Germany', share: 10, localPay: 0.55 },
  { country: 'Singapore', share: 8, localPay: 0.7 },
  { country: 'Japan', share: 5, localPay: 65 },
]

// usualPay is in dollars a year, in the United States.
export const jobs = [
  { jobTitle: 'Software Engineer', department: 'Engineering', share: 200, usualPay: 110_000 },
  { jobTitle: 'Senior Software Engineer', department: 'Engineering', share: 120, usualPay: 150_000 },
  { jobTitle: 'Engineering Manager', department: 'Engineering', share: 30, usualPay: 180_000 },
  { jobTitle: 'Support Specialist', department: 'Customer Support', share: 160, usualPay: 50_000 },
  { jobTitle: 'Support Team Lead', department: 'Customer Support', share: 25, usualPay: 70_000 },
  { jobTitle: 'Sales Representative', department: 'Sales', share: 130, usualPay: 60_000 },
  { jobTitle: 'Account Manager', department: 'Sales', share: 60, usualPay: 80_000 },
  { jobTitle: 'Sales Manager', department: 'Sales', share: 20, usualPay: 120_000 },
  { jobTitle: 'Operations Coordinator', department: 'Operations', share: 100, usualPay: 55_000 },
  { jobTitle: 'Operations Manager', department: 'Operations', share: 20, usualPay: 100_000 },
  { jobTitle: 'Accountant', department: 'Finance', share: 60, usualPay: 75_000 },
  { jobTitle: 'Financial Analyst', department: 'Finance', share: 30, usualPay: 85_000 },
  { jobTitle: 'HR Specialist', department: 'People', share: 25, usualPay: 65_000 },
  { jobTitle: 'Recruiter', department: 'People', share: 15, usualPay: 60_000 },
  // So rare that some countries have fewer than 5, too few to compare.
  { jobTitle: 'Legal Counsel', department: 'Legal', share: 2, usualPay: 160_000 },
]
