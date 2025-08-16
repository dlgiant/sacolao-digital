import { useState, useCallback } from 'react'
import {
  validateCPF,
  validateCNPJ,
  validateCEP,
  validatePhone,
  validateState,
  formatCPF,
  formatCNPJ,
  formatCEP,
  formatPhone,
} from '@/lib/brazilian-validators'

interface ValidationResult {
  isValid: boolean
  formatted: string
  error?: string
}

export function useBrazilianValidation() {
  const [cpfValidation, setCpfValidation] = useState<ValidationResult | null>(null)
  const [cnpjValidation, setCnpjValidation] = useState<ValidationResult | null>(null)
  const [cepValidation, setCepValidation] = useState<ValidationResult | null>(null)
  const [phoneValidation, setPhoneValidation] = useState<ValidationResult | null>(null)

  const validateAndFormatCPF = useCallback((value: string) => {
    const isValid = validateCPF(value)
    const result: ValidationResult = {
      isValid,
      formatted: isValid ? formatCPF(value) : value,
      error: isValid ? undefined : 'CPF inválido',
    }
    setCpfValidation(result)
    return result
  }, [])

  const validateAndFormatCNPJ = useCallback((value: string) => {
    const isValid = validateCNPJ(value)
    const result: ValidationResult = {
      isValid,
      formatted: isValid ? formatCNPJ(value) : value,
      error: isValid ? undefined : 'CNPJ inválido',
    }
    setCnpjValidation(result)
    return result
  }, [])

  const validateAndFormatCEP = useCallback((value: string) => {
    const isValid = validateCEP(value)
    const result: ValidationResult = {
      isValid,
      formatted: isValid ? formatCEP(value) : value,
      error: isValid ? undefined : 'CEP inválido',
    }
    setCepValidation(result)
    return result
  }, [])

  const validateAndFormatPhone = useCallback((value: string) => {
    const isValid = validatePhone(value)
    const result: ValidationResult = {
      isValid,
      formatted: isValid ? formatPhone(value) : value,
      error: isValid ? undefined : 'Telefone inválido',
    }
    setPhoneValidation(result)
    return result
  }, [])

  const validateStateAbbreviation = useCallback((state: string) => {
    return validateState(state)
  }, [])

  const clearValidations = useCallback(() => {
    setCpfValidation(null)
    setCnpjValidation(null)
    setCepValidation(null)
    setPhoneValidation(null)
  }, [])

  return {
    // Validation functions
    validateAndFormatCPF,
    validateAndFormatCNPJ,
    validateAndFormatCEP,
    validateAndFormatPhone,
    validateStateAbbreviation,

    // Current validation states
    cpfValidation,
    cnpjValidation,
    cepValidation,
    phoneValidation,

    // Utility functions
    clearValidations,

    // Direct format functions (without validation)
    formatCPF,
    formatCNPJ,
    formatCEP,
    formatPhone,
  }
}
