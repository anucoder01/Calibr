export type RoleMapping = Record<string, 'feature' | 'target' | 'prediction' | 'score' | 'protected' | 'id' | 'exclude'>;

export interface SampleDatasetPayload {
  data: any[];
  columns: string[];
  mapping: RoleMapping;
}

export const createSampleDataset = (): SampleDatasetPayload => {
  const columns = [
    'applicant_id',
    'age_group',
    'gender',
    'ethnicity',
    'annual_income',
    'credit_score',
    'debt_ratio',
    'loan_approved'
  ];
  const mapping: RoleMapping = {
    applicant_id: 'id',
    age_group: 'protected',
    gender: 'protected',
    ethnicity: 'protected',
    annual_income: 'feature',
    credit_score: 'feature',
    debt_ratio: 'feature',
    loan_approved: 'target'
  };

  const ageOptions = ['<25', '25-45', '46-60', '>60'];
  const genderOptions = ['Female', 'Male', 'Non-Binary'];
  const ethnicityOptions = ['Majority', 'Minority'];

  const data: any[] = [];
  for (let i = 1; i <= 240; i++) {
    const age = ageOptions[i % ageOptions.length];
    const gender = genderOptions[i % genderOptions.length];
    const ethnicity = ethnicityOptions[i % ethnicityOptions.length];
    const income = 35000 + ((i * 1234) % 85000);
    const score = 580 + ((i * 47) % 240);
    const debtRatio = Number((0.15 + ((i * 13) % 45) / 100).toFixed(2));
    
    // Simulated bias: lower approval for >60 or minority
    const approvalBias = (age === '>60' ? -0.2 : 0) + (ethnicity === 'Minority' ? -0.15 : 0.05);
    const baseScore = (score - 600) / 200 + (income - 40000) / 60000 + approvalBias;
    const approved = baseScore > 0.4 ? 1 : 0;

    data.push({
      applicant_id: `APP-${1000 + i}`,
      age_group: age,
      gender: gender,
      ethnicity: ethnicity,
      annual_income: income,
      credit_score: score,
      debt_ratio: debtRatio,
      loan_approved: approved
    });
  }

  return { data, columns, mapping };
};

