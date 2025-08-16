#!/usr/bin/env node

const fs = require('fs')
const path = require('path')

const RED = '\x1b[31m'
const GREEN = '\x1b[32m'
const YELLOW = '\x1b[33m'
const RESET = '\x1b[0m'

// Patterns to search for potential Brazilian data
const patterns = {
  cpf: /\b\d{3}\.?\d{3}\.?\d{3}-?\d{2}\b/g,
  cnpj: /\b\d{2}\.?\d{3}\.?\d{3}\/?\d{4}-?\d{2}\b/g,
  cep: /\b\d{5}-?\d{3}\b/g,
  phone: /\b\(?\d{2}\)?\s?\d{4,5}-?\d{4}\b/g,
}

// Files to check
const filesToCheck = ['app', 'components', 'lib', 'contexts']

let hasErrors = false
const warnings = []

function validateFile(filePath) {
  if (
    !filePath.endsWith('.ts') &&
    !filePath.endsWith('.tsx') &&
    !filePath.endsWith('.js') &&
    !filePath.endsWith('.jsx')
  ) {
    return
  }

  const content = fs.readFileSync(filePath, 'utf8')
  const lines = content.split('\n')

  lines.forEach((line, index) => {
    // Skip comments and imports
    if (line.trim().startsWith('//') || line.trim().startsWith('*') || line.includes('import')) {
      return
    }

    // Check for hardcoded test data that might be invalid
    Object.entries(patterns).forEach(([type, pattern]) => {
      const matches = line.match(pattern)
      if (matches) {
        matches.forEach((match) => {
          // Check if it's in a validation function (allowed)
          if (line.includes('validate') || line.includes('format')) {
            return
          }

          // Check if it's a placeholder or example
          if (
            match.includes('XXX') ||
            match.includes('000.000.000-00') ||
            match.includes('11.111.111/1111-11')
          ) {
            warnings.push({
              file: filePath,
              line: index + 1,
              type,
              value: match,
              message: 'Found placeholder/example data',
            })
          }
        })
      }
    })

    // Check for sensitive data patterns
    if (line.match(/\b(senha|password|secret|token|apikey|api_key)\s*[:=]\s*["'][\w\d]+["']/i)) {
      if (!line.includes('process.env') && !line.includes('import')) {
        hasErrors = true
        console.log(
          `${RED}❌ Error: Potential hardcoded sensitive data in ${filePath}:${index + 1}${RESET}`
        )
      }
    }
  })
}

function scanDirectory(dir) {
  if (!fs.existsSync(dir)) {
    return
  }

  const files = fs.readdirSync(dir)

  files.forEach((file) => {
    const filePath = path.join(dir, file)
    const stat = fs.statSync(filePath)

    if (stat.isDirectory() && !file.startsWith('.') && file !== 'node_modules') {
      scanDirectory(filePath)
    } else if (stat.isFile()) {
      validateFile(filePath)
    }
  })
}

// Main execution
console.log(`${YELLOW}🔍 Scanning for Brazilian data validation issues...${RESET}`)

filesToCheck.forEach((dir) => {
  const fullPath = path.join(process.cwd(), dir)
  scanDirectory(fullPath)
})

// Report warnings
if (warnings.length > 0) {
  console.log(`\n${YELLOW}⚠️  Warnings found:${RESET}`)
  warnings.forEach((warning) => {
    console.log(
      `  ${warning.file}:${warning.line} - ${warning.type}: "${warning.value}" (${warning.message})`
    )
  })
}

// Check for validation usage
const validatorsPath = path.join(process.cwd(), 'lib', 'brazilian-validators.ts')
if (fs.existsSync(validatorsPath)) {
  console.log(`${GREEN}✓ Brazilian validators found${RESET}`)
} else {
  console.log(
    `${YELLOW}⚠️  Brazilian validators not found. Consider using lib/brazilian-validators.ts${RESET}`
  )
}

if (hasErrors) {
  console.log(`\n${RED}❌ Validation failed! Please fix the errors above.${RESET}`)
  process.exit(1)
} else {
  console.log(`${GREEN}✓ Brazilian data validation passed${RESET}`)
  process.exit(0)
}
