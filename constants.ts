
export const STORAGE_KEY = 'smart_qr_employees_v9_stable';

/**
 * Public KV store for real-time synchronization.
 * Using a fresh v9 bucket to bypass potential network-level blocks.
 */
export const SYNC_URL = 'https://kvdb.io/A4m8P1q3Z9k2X5r7t0N6/master_employee_db_v9';

export const EXCEL_HEADERS = {
  EMPLOYEE_ID: 'Empoyee_ID', 
  EMPLOYEE_NAME: 'Employee_Name',
  MEAL_TYPE: 'Meal_Type',
  COMPANY_NAME: 'Company_Name',
  CAMP_ALLOCATION: 'Camp_Allocation',
  ACCESS_CARD: 'Access_Card',
  CARD_NUMBER: 'Card_Number'
};
