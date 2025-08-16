# Husky Git Hooks Setup

This project uses Husky to enforce code quality and Brazilian data validation standards before commits.

## Overview

The following checks are performed automatically:

### Pre-commit Hook

1. **Code Formatting** - Prettier formats all staged files
2. **Linting** - ESLint checks for code quality issues
3. **Type Checking** - TypeScript validates types
4. **Brazilian Data Validation** - Checks for:
   - Valid CPF/CNPJ formats
   - Proper phone number formatting
   - CEP validation
   - No hardcoded sensitive data

### Commit Message Hook

- Enforces conventional commit format
- Required format: `type(scope): subject`
- Minimum subject length: 10 characters
- Maximum subject length: 72 characters

## Commit Types

- `feat`: New feature
- `fix`: Bug fix
- `docs`: Documentation changes
- `style`: Code style changes (formatting, etc)
- `refactor`: Code refactoring
- `perf`: Performance improvements
- `test`: Test additions or updates
- `chore`: Build process or auxiliary tool changes
- `locale`: Brazilian Portuguese translations
- `a11y`: Accessibility improvements

## Brazilian Validators

Use the provided validators in `lib/brazilian-validators.ts`:

```typescript
import { validateCPF, formatCPF } from '@/lib/brazilian-validators'

// Validate CPF
if (validateCPF(cpf)) {
  const formatted = formatCPF(cpf) // Returns: XXX.XXX.XXX-XX
}
```

Available validators:

- `validateCPF()` / `formatCPF()`
- `validateCNPJ()` / `formatCNPJ()`
- `validateCEP()` / `formatCEP()`
- `validatePhone()` / `formatPhone()`
- `validateState()` - Validates Brazilian state abbreviations

## React Hook

Use the `useBrazilianValidation` hook for form validation:

```typescript
import { useBrazilianValidation } from '@/hooks/useBrazilianValidation'

function MyForm() {
  const { validateAndFormatCPF } = useBrazilianValidation()

  const handleCPFChange = (value: string) => {
    const result = validateAndFormatCPF(value)
    if (result.isValid) {
      // Use result.formatted
    } else {
      // Show result.error
    }
  }
}
```

## Manual Commands

```bash
# Run type checking
npm run type-check

# Format all files
npm run format

# Check formatting
npm run format:check

# Validate Brazilian data
npm run validate:br

# Run linting
npm run lint
```

## Bypassing Hooks (Emergency Only)

If you need to bypass hooks in an emergency:

```bash
git commit --no-verify -m "emergency: description"
```

**Note:** This should be used sparingly and the issues should be fixed in the next commit.

## Troubleshooting

### Hook not running

```bash
npx husky
```

### Permission denied error

```bash
chmod +x .husky/pre-commit
chmod +x .husky/commit-msg
```

### Validation script not found

```bash
chmod +x scripts/validate-brazilian-data.js
```
