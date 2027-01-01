// A made-up company. A share says how common something is compared with the others: 40 is twice as common as 20.

export const countryShares = [
  { country: 'India', share: 40 },
  { country: 'United States', share: 25 },
  { country: 'United Kingdom', share: 12 },
  { country: 'Germany', share: 10 },
  { country: 'Singapore', share: 8 },
  { country: 'Japan', share: 5 },
]

export const jobs = [
  { jobTitle: 'Software Engineer', department: 'Engineering', share: 200 },
  { jobTitle: 'Senior Software Engineer', department: 'Engineering', share: 120 },
  { jobTitle: 'Engineering Manager', department: 'Engineering', share: 30 },
  { jobTitle: 'Support Specialist', department: 'Customer Support', share: 160 },
  { jobTitle: 'Support Team Lead', department: 'Customer Support', share: 25 },
  { jobTitle: 'Sales Representative', department: 'Sales', share: 130 },
  { jobTitle: 'Account Manager', department: 'Sales', share: 60 },
  { jobTitle: 'Sales Manager', department: 'Sales', share: 20 },
  { jobTitle: 'Operations Coordinator', department: 'Operations', share: 100 },
  { jobTitle: 'Operations Manager', department: 'Operations', share: 20 },
  { jobTitle: 'Accountant', department: 'Finance', share: 60 },
  { jobTitle: 'Financial Analyst', department: 'Finance', share: 30 },
  { jobTitle: 'HR Specialist', department: 'People', share: 25 },
  { jobTitle: 'Recruiter', department: 'People', share: 15 },
  // So rare that some countries have fewer than 5, too few to compare.
  { jobTitle: 'Legal Counsel', department: 'Legal', share: 2 },
]
