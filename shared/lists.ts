// The choices HR has in the app. The page and the server use the same lists, so they always agree.

/** Every country, with the currency that its salaries are paid in. */
export const countries: Record<string, string> = {
  Germany: 'EUR',
  India: 'INR',
  Japan: 'JPY',
  Singapore: 'SGD',
  'United Kingdom': 'GBP',
  'United States': 'USD',
}

export const departments = ['Customer Support', 'Engineering', 'Finance', 'Legal', 'Operations', 'People', 'Sales']

export const jobTitles = [
  'Account Manager',
  'Accountant',
  'Engineering Manager',
  'Financial Analyst',
  'HR Specialist',
  'Legal Counsel',
  'Operations Coordinator',
  'Operations Manager',
  'Recruiter',
  'Sales Manager',
  'Sales Representative',
  'Senior Software Engineer',
  'Software Engineer',
  'Support Specialist',
  'Support Team Lead',
]
