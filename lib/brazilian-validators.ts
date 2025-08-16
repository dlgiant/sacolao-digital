/**
 * Brazilian Data Validators
 * Validation functions for CPF, CNPJ, CEP, and Phone numbers
 */

/**
 * Validates Brazilian CPF (Cadastro de Pessoas Físicas)
 */
export function validateCPF(cpf: string): boolean {
  // Remove non-numeric characters
  cpf = cpf.replace(/[^\d]/g, '')

  // CPF must have 11 digits
  if (cpf.length !== 11) return false

  // Check for known invalid patterns
  if (/^(\d)\1{10}$/.test(cpf)) return false

  // Validate check digits
  let sum = 0
  let remainder

  // First check digit
  for (let i = 1; i <= 9; i++) {
    sum += parseInt(cpf.substring(i - 1, i)) * (11 - i)
  }
  remainder = (sum * 10) % 11
  if (remainder === 10 || remainder === 11) remainder = 0
  if (remainder !== parseInt(cpf.substring(9, 10))) return false

  // Second check digit
  sum = 0
  for (let i = 1; i <= 10; i++) {
    sum += parseInt(cpf.substring(i - 1, i)) * (12 - i)
  }
  remainder = (sum * 10) % 11
  if (remainder === 10 || remainder === 11) remainder = 0
  if (remainder !== parseInt(cpf.substring(10, 11))) return false

  return true
}

/**
 * Validates Brazilian CNPJ (Cadastro Nacional da Pessoa Jurídica)
 */
export function validateCNPJ(cnpj: string): boolean {
  // Remove non-numeric characters
  cnpj = cnpj.replace(/[^\d]/g, '')

  // CNPJ must have 14 digits
  if (cnpj.length !== 14) return false

  // Check for known invalid patterns
  if (/^(\d)\1{13}$/.test(cnpj)) return false

  // Validate check digits
  let length = cnpj.length - 2
  let numbers = cnpj.substring(0, length)
  const digits = cnpj.substring(length)
  let sum = 0
  let pos = length - 7

  // First check digit
  for (let i = length; i >= 1; i--) {
    sum += parseInt(numbers.charAt(length - i)) * pos--
    if (pos < 2) pos = 9
  }
  let result = sum % 11 < 2 ? 0 : 11 - (sum % 11)
  if (result !== parseInt(digits.charAt(0))) return false

  // Second check digit
  length = length + 1
  numbers = cnpj.substring(0, length)
  sum = 0
  pos = length - 7
  for (let i = length; i >= 1; i--) {
    sum += parseInt(numbers.charAt(length - i)) * pos--
    if (pos < 2) pos = 9
  }
  result = sum % 11 < 2 ? 0 : 11 - (sum % 11)
  if (result !== parseInt(digits.charAt(1))) return false

  return true
}

/**
 * Validates Brazilian CEP (Código de Endereçamento Postal)
 */
export function validateCEP(cep: string): boolean {
  // Remove non-numeric characters
  cep = cep.replace(/[^\d]/g, '')

  // CEP must have 8 digits
  if (cep.length !== 8) return false

  // Check for invalid patterns
  if (/^00000000$/.test(cep)) return false

  return true
}

/**
 * Validates Brazilian phone numbers (mobile and landline)
 */
export function validatePhone(phone: string): boolean {
  // Remove non-numeric characters
  phone = phone.replace(/[^\d]/g, '')

  // Brazilian phone numbers have 10 or 11 digits
  if (phone.length !== 10 && phone.length !== 11) return false

  // Check for valid area codes (11-99)
  const areaCode = parseInt(phone.substring(0, 2))
  if (areaCode < 11 || areaCode > 99) return false

  // Mobile numbers (11 digits) must start with 9
  if (phone.length === 11 && phone.charAt(2) !== '9') return false

  // Landline numbers (10 digits) must start with 2-5
  if (phone.length === 10) {
    const firstDigit = parseInt(phone.charAt(2))
    if (firstDigit < 2 || firstDigit > 5) return false
  }

  return true
}

/**
 * Formats CPF for display
 */
export function formatCPF(cpf: string): string {
  cpf = cpf.replace(/[^\d]/g, '')
  return cpf.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4')
}

/**
 * Formats CNPJ for display
 */
export function formatCNPJ(cnpj: string): string {
  cnpj = cnpj.replace(/[^\d]/g, '')
  return cnpj.replace(/(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/, '$1.$2.$3/$4-$5')
}

/**
 * Formats CEP for display
 */
export function formatCEP(cep: string): string {
  cep = cep.replace(/[^\d]/g, '')
  return cep.replace(/(\d{5})(\d{3})/, '$1-$2')
}

/**
 * Formats phone for display
 */
export function formatPhone(phone: string): string {
  phone = phone.replace(/[^\d]/g, '')
  if (phone.length === 11) {
    return phone.replace(/(\d{2})(\d{5})(\d{4})/, '($1) $2-$3')
  } else if (phone.length === 10) {
    return phone.replace(/(\d{2})(\d{4})(\d{4})/, '($1) $2-$3')
  }
  return phone
}

/**
 * Validates Brazilian state abbreviation
 */
export function validateState(state: string): boolean {
  const validStates = [
    'AC',
    'AL',
    'AP',
    'AM',
    'BA',
    'CE',
    'DF',
    'ES',
    'GO',
    'MA',
    'MT',
    'MS',
    'MG',
    'PA',
    'PB',
    'PR',
    'PE',
    'PI',
    'RJ',
    'RN',
    'RS',
    'RO',
    'RR',
    'SC',
    'SP',
    'SE',
    'TO',
  ]
  return validStates.includes(state.toUpperCase())
}
